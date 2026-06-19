import { useState, useEffect, useRef, useCallback } from 'react'
import {
  C, SEED_NOTIFS, SEED_LEADS, API_BASE, GLOBAL_CSS, DEFAULT_WORKFLOW,
  STEP_LABELS, PROMPT_TEMPLATES, STAGE_CONFIG, NAV_ITEMS
} from './lib/constants'
import { getAuthToken, getAuthOrgId, clearAuth } from './lib/tokenStore'
import { WorkflowEngine, runBackendAgent, nextStage } from './lib/utils'
import { LeadsApi } from './api/Leads.api'
import { WorkflowApi } from './api/Workflow.api'

// Layout & Navigation
import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'

// Pages
import { HomePage } from './pages/Home'
import ContactPage from './pages/Contacts'
import { TasksPage } from './pages/Tasks'
import AutomationPage from './pages/Automation'
import { AnalyticsPage } from './pages/Analytics'
import CalendarPage from './pages/Calendar'
import { SettingsPage } from './pages/Settings'
import ProfilePage, { PlaceholderPage } from './pages/Profile'
import { MarketingPage } from './pages/Marketing'
import { ContentHubPage } from './pages/ContentHub'
import { ApprovalsPage } from './pages/Approvals'
import { AdminPage } from './pages/Admin'
import { AuthPage } from './pages/Auth'
import { StagePage } from './components/contacts/StagePage'

// Panels & Detail Views
import DetailPanel from './components/panels/DetailPanel'
import Account360Panel from './components/panels/Account360Panel'
import NotificationsPanel from './components/panels/NotificationsPanel'
import ContactListPanel from './components/panels/ContactListPanel'
import RecordDetailView from './components/panels/RecordDetailView'

// Modals
import AddLeadModal from './components/modals/AddLeadModal'
import BulkFollowUpModal from './components/modals/BulkFollowUpModal'
import BulkRescheduleModal from './components/modals/BulkRescheduleModal'
import BulkOnePagerModal from './components/modals/BulkOnePagerModal'

// Toasts
import ToastStack from './components/toasts/ToastStack'

const artifactKey = s => s === 'icp_scoring' ? 'icp_txt' : s === 'news_enrichment' ? 'news_txt' : 'email_draft_txt'

function CRMApp({ onLogout, authUser }) {
  const [leads, setLeads] = useState([])
  const [leadsLoading, setLeadsLoading] = useState(true)
  const [active, setActive] = useState(() => localStorage.getItem('lf_active') || 'home')
  const [products, setProducts] = useState([])
  const [account360, setAccount360] = useState(null) // { company, domain, accountId } → opens panel
  const [selected, setSelected] = useState(null)
  const [toasts, setToasts] = useState([])
  const [col, setCol] = useState(false)
  const [notifs, setNotifs] = useState([])
  const [showNotifs, setShowNotifs] = useState(false)
  const [showAddLead, setShowAddLead] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const [execState, setExecState] = useState({})
  const execRef = useRef({})
  const [actionModal, setActionModal] = useState(null)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('lf_api_key') || '')
  const [workflow] = useState(new WorkflowEngine(DEFAULT_WORKFLOW))
  const [backendUp, setBackendUp] = useState(false)
  const [slimSidebar, setSlimSidebar] = useState(false)
  const [contactDetailLead, setContactDetailLead] = useState(null)
  const [initialGraphLeadId, setInitialGraphLeadId] = useState(null)
  const [contactsView, setContactsView] = useState('list')
  const [pendingApprovals, setPendingApprovals] = useState(0)

  const showLeadOnGraph = (lead) => {
    setInitialGraphLeadId(lead.id || lead._mid);
    setContactsView('graph');
    setActive('contact');
    setContactDetailLead(null);
    setSlimSidebar(false);
  };

  useEffect(() => { if (apiKey) localStorage.setItem('lf_api_key', apiKey) }, [apiKey])
  useEffect(() => { localStorage.setItem('lf_active', active) }, [active])
  useEffect(() => { if (active !== 'contact') { setSlimSidebar(false); setContactDetailLead(null) } }, [active])

  // ── Toast helpers ────────────────────────────────────────────────────────────
  const addToast = useCallback((msg, type = 'info', id, extra = {}) => {
    const tid = id || ('t_' + Date.now())
    setToasts(ts => {
      // Update existing toast by id (progress updates)
      if (ts.find(t => t.id === tid)) return ts.map(t => t.id === tid ? { ...t, msg, ...extra } : t)
      const t = { id: tid, msg, type, ...extra }
      // Auto-dismiss transient toasts
      if (type === 'success') setTimeout(() => setToasts(ts => ts.filter(x => x.id !== tid)), 3000)
      if (type === 'info') setTimeout(() => setToasts(ts => ts.filter(x => x.id !== tid)), 1500)
      // Cap non-progress at 2 — evict oldest transient when over limit
      const transient = ts.filter(x => x.type !== 'progress')
      if (transient.length >= 2) {
        const oldest = transient[0]
        return [...ts.filter(x => x.id !== oldest.id), t]
      }
      return [...ts, t]
    })
    return tid
  }, [])
  const dismissToast = useCallback(id => setToasts(ts => ts.filter(t => t.id !== id)), [])

  // ── Backend sync ─────────────────────────────────────────────────────────────
  useEffect(() => {
    LeadsApi.list()
      .then(data => {
        const rows = Array.isArray(data) ? data : []
        const VALID_STAGES = new Set(['crm', 'icp', 'qualification', 'email_review', 'response', 'demo', 'won', 'disqualified'])
        const mapped = rows.map(d => ({
          id: d._id, _mid: d._id,
          leadRef: d.leadRef || '',   // e.g. KH-00001
          stage: VALID_STAGES.has(d.status) ? d.status : 'crm',
          // Core schema fields
          name: d.name || '', title: d.title || '', company: d.company || '',
          domain: d.domain || (d.company ? d.company.toLowerCase().replace(/\s+/g, '') + '.com' : ''),
          email: d.email || '', phone: d.phone || '', location: d.location || '',
          industry: d.industry || '', source: d.source || '', avatar: d.avatar || '',
          icp: d.score || 0,
          // Pipeline extras (from composed lead — LeadDealIntelligence)
          employees: d.employees || '', funding: d.funding || '', intent: d.intent || 'Medium',
          tags: d.tags || [], lastActivity: '—',
          demoDate: d.demoDate || '', dealValue: d.dealValue || '',
          closeDate: d.closeDate || '', disqualifyReason: d.disqualifyReason || '',
          notes: d.notes || [], followUps: [],
          // AI workflow text
          icp_txt: d.aiOutputs?.icpText || d.manualWorkflow?.icpText || '',
          news_txt: d.aiOutputs?.newsText || d.manualWorkflow?.newsText || '',
          email_draft_txt: d.aiOutputs?.emailDraftText || d.manualWorkflow?.bodyText || '',
          reply: '',
          selected: false,
          activities: d.activities || [],
          enrichment: d.enrichment || null,
          productInterests: d.productInterests || [],
          decisionMakerType: d.decisionMakerType || 'unknown',
          relationshipTags: d.relationshipTags || [],
          accountId: d.accountId || null,
        }))
        setLeads(mapped)
        setBackendUp(true)
      })
      .catch(() => {
        setLeads(SEED_LEADS)
        addToast('Backend offline — showing demo data', 'info')
      })
      .finally(() => setLeadsLoading(false))

    // Load products catalog
    fetch(`${API_BASE}/products`)
      .then(r => r.json()).then(d => setProducts(Array.isArray(d) ? d : []))
      .catch(() => {})

    // Load real notifications from MongoDB
    fetch(`${API_BASE}/notifications/`)
      .then(r => r.json())
      .then(d => Array.isArray(d) && setNotifs(d))
      .catch(() => {})
  }, [addToast])

  // ── Lead actions ─────────────────────────────────────────────────────────────
  const addLead = useCallback(lead => setLeads(ls => [lead, ...ls]), [])

  const deleteLead = useCallback(leadId => {
    setLeads(ls => ls.filter(l => l.id !== leadId))
    if (selected?.id === leadId) setSelected(null)
    // persist delete to backend
    const lead = leads.find(l => l.id === leadId)
    if (lead?._mid) LeadsApi.delete(lead._mid).catch(() => {})
  }, [leads, selected])

  const updateLead = useCallback(updated => {
    setLeads(ls => ls.map(l => l.id === updated.id ? updated : l))
    if (selected?.id === updated.id) setSelected(updated)
    // persist to MongoDB if this lead came from backend
    if (updated._mid) {
      const { id: _id, _mid, selected: _s, enrichment: _e, ...body } = updated
      LeadsApi.patch(_mid, { ...body, status: body.stage, score: body.icp }).catch(() => {})
    }
  }, [selected])

  const onAction = useCallback((id, action, reason = '') => {
    setLeads(ls => ls.map(l => {
      if (l.id !== id) return l
      let updated = l
      if (action === 'approve') updated = { ...l, stage: nextStage(l.stage), selected: false }
      if (action === 'reject') updated = { ...l, stage: 'disqualified', disqualifyReason: reason, selected: false }
      if (action === 'reconsider') updated = { ...l, stage: 'crm', disqualifyReason: '', selected: false }
      // sync to backend
      if (updated !== l && l._mid) {
        LeadsApi.patch(l._mid, { status: updated.stage, disqualifyReason: updated.disqualifyReason || '' }).catch(() => {})
        if (action === 'approve' && l.stage === 'email_review') {
          const draft = l.email_draft_txt || ''
          const subject = draft.match(/^SUBJECT:\s*(.*)$/im)?.[1]?.trim() || l.emailSubject || ''
          const body = draft.split(/BODY:\s*/i)[1]?.trim() || l.emailDraft || ''
          WorkflowApi.send(l._mid, { subject, body, promptKey: 'email_draft', aiGenerated: true }).catch(() => {})
        }
      }
      return updated
    }))
    if (selected?.id === id) setSelected(null)
  }, [selected])

  const onToggleSel = useCallback(id => {
    setLeads(ls => ls.map(l => l.id === id ? { ...l, selected: !l.selected } : l))
  }, [])

  // ── Backend ICP social enrichment (streams from Playwright scraper) ───────────
  const runIcpEnrich = useCallback(async (lead, opts = {}) => {
    const { inlineLeadId = null, force = false } = opts
    if (!force && lead.enrichment?.icpContext) {
      if (inlineLeadId) {
        setExecState(s => ({
          ...s, [inlineLeadId]: {
            ...s[inlineLeadId],
            liveOutput: [
              `━━━ CACHED SCRAPED DATA FOR ${lead.name.toUpperCase()} ━━━`,
              `(Re-run ICP to scrape fresh data)`,
              ``,
              lead.enrichment.icpContext,
            ].join('\n'),
          }
        }))
      }
      return lead
    }
    if (!lead._mid) {
      addToast('Lead not in backend yet — seed the DB first', 'error')
      return lead
    }
    const tid = 'enrich_' + lead._mid
    const SCRAPER_META = {
      google:           { label: 'Google',          emoji: '🔍', phase: 'COMPANY INTELLIGENCE' },
      linkedin_company: { label: 'LinkedIn Company', emoji: '🔗', phase: 'COMPANY INTELLIGENCE' },
      crunchbase:       { label: 'Crunchbase',       emoji: '💰', phase: 'COMPANY INTELLIGENCE' },
      news:             { label: 'News',             emoji: '📰', phase: 'COMPANY INTELLIGENCE' },
      linkedin_person:  { label: 'LinkedIn Person',  emoji: '👤', phase: 'PERSON SIGNALS' },
      twitter:          { label: 'Twitter/X',        emoji: '🐦', phase: 'PERSON SIGNALS' },
      facebook:         { label: 'Facebook',         emoji: '📘', phase: 'PERSON SIGNALS' },
      instagram:        { label: 'Instagram',        emoji: '📸', phase: 'PERSON SIGNALS' },
    }
    const stepList = Object.entries(SCRAPER_META).map(([id, m]) => ({ id, done: false, active: false, label: m.label }))

    const setInline = txt => {
      if (!inlineLeadId) return
      setExecState(s => ({ ...s, [inlineLeadId]: { ...s[inlineLeadId], liveOutput: txt } }))
    }
    const appendInline = line => {
      if (!inlineLeadId) return
      setExecState(s => ({
        ...s, [inlineLeadId]: {
          ...s[inlineLeadId],
          liveOutput: [s[inlineLeadId]?.liveOutput, line].filter(x => x !== undefined).join('\n'),
        }
      }))
    }

    setInline([
      `━━━ SCRAPING SOCIAL MEDIA FOR: ${lead.name} @ ${lead.company} ━━━`,
      `Inputs: name="${lead.name}"  company="${lead.company}"  website="${lead.domain || '(auto-detect)'}"`,
      `All other details will be discovered from social media…`,
      ``,
      `━━━ PHASE 1: COMPANY INTELLIGENCE ━━━`,
    ].join('\n'))

    addToast(`Scraping ${lead.name}…`, 'progress', tid, {
      dismissible: false,
      steps: stepList.map(s => ({ id: s.id, done: false, active: false })),
      leadName: lead.name, leadCompany: lead.company,
    })

    const doneSet = new Set()
    let currentPhase = 'COMPANY INTELLIGENCE'

    try {
      const res = await LeadsApi.enrich(lead._mid)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split('\n'); buf = lines.pop()
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const evt = JSON.parse(line.slice(6))
            if (evt.type === 'step' && evt.step) {
              const meta = SCRAPER_META[evt.step] || { label: evt.step, emoji: '•', phase: '' }
              // Phase header when switching from company to person
              if (meta.phase === 'PERSON SIGNALS' && currentPhase !== 'PERSON SIGNALS') {
                currentPhase = 'PERSON SIGNALS'
                appendInline(`\n━━━ PHASE 2: PERSON SIGNALS ━━━`)
              }
              if (evt.status === 'running') {
                appendInline(evt.message || `${meta.emoji} ${meta.label}: searching…`)
              }
              if (evt.status === 'done') {
                doneSet.add(evt.step)
                const foundMark = evt.found ? '✓' : '✗'
                appendInline(`${foundMark} ${meta.label}${evt.found ? '' : ' — not found'}`)
                if (evt.lines?.length) {
                  evt.lines.forEach(l => appendInline(l))
                }
              }
              setToasts(ts => ts.map(t => t.id !== tid ? t : {
                ...t,
                steps: t.steps?.map(s => ({
                  ...s,
                  done: doneSet.has(s.id),
                  active: evt.status === 'running' && s.id === evt.step,
                })),
              }))
            }
            if (evt.type === 'done' && evt.enrichment) {
              const enrichedLead = { ...lead, enrichment: evt.enrichment }
              updateLead(enrichedLead)
              if (inlineLeadId) {
                const scrapedBlock = [
                  ``,
                  `━━━ SCRAPING COMPLETE — FULL SOCIAL CONTEXT ━━━`,
                  evt.enrichment.icpContext || '(no context built)',
                ].join('\n')
                // Store scraped context so AI prompt step can prepend it
                execRef.current[inlineLeadId] = { ...execRef.current[inlineLeadId], lead: enrichedLead, scrapedCtx: scrapedBlock }
                appendInline(scrapedBlock)
              }
              dismissToast(tid)
              addToast(`✓ ${lead.name} — social data scraped`, 'success')
              return enrichedLead
            }
            if (evt.type === 'error') {
              dismissToast(tid)
              addToast(`Enrichment failed: ${evt.message}`, 'error')
              appendInline(`✗ Error: ${evt.message}`)
            }
          } catch (_) { }
        }
      }
    } catch (err) {
      dismissToast(tid)
      addToast(`Enrichment error: ${err.message}`, 'error')
      appendInline(`✗ Error: ${err.message}`)
    }
    return lead
  }, [addToast, dismissToast, updateLead])

  // ── Workflow runner ──────────────────────────────────────────────────────────
  const handleRunBatch = useCallback(async (ids, startStepId, opts = {}) => {
    const { maxSteps = Infinity } = opts
    const toastId = 'batch_' + Date.now()
    const stepIds = ['icp_scoring', 'news_enrichment', 'email_draft']
    const single = maxSteps === 1
    const firstLead = leads.find(x => x.id === ids[0])
    addToast(single
      ? `Running ${STEP_LABELS[startStepId] || startStepId}…`
      : `Starting workflow for ${ids.length} lead${ids.length > 1 ? 's' : ''}…`,
      'progress', toastId, {
      dismissible: false,
      steps: stepIds.map(s => ({ id: s, done: false, active: false })),
      progress: (!single && ids.length > 1) ? { label: `0 of ${ids.length} leads`, pct: 0 } : null,
      leadName: ids.length === 1 ? (firstLead?.name || '') : '',
      leadCompany: ids.length === 1 ? (firstLead?.company || '') : '',
    })
    setLeads(ls => ls.map(l => ids.includes(l.id) ? { ...l } : l))
    for (let li = 0; li < ids.length; li++) {
      const id = ids[li]
      const getLead = () => { const l = leads.find(x => x.id === id); return execRef.current[id] ? { ...l, ...execRef.current[id].lead } : l }
      let lead = getLead()
      if (!lead?._mid) {
        addToast(`${lead?.name || 'Lead'} is not saved in MongoDB yet`, 'error')
        continue
      }
      let stepId = startStepId
      let stepsRun = 0
      while (stepId && stepId !== 'done') {
        if (stepsRun >= maxSteps) break
        const step = workflow.getStep(stepId)
        if (!step) break
        if (step.type === 'human_review') {
          setExecState(s => ({ ...s, [id]: { ...s[id], awaitingReview: true, running: false } }))
          addToast(`${lead.name} is ready for human review`, 'info')
          break
        }
        setExecState(s => ({ ...s, [id]: { ...s[id], running: true, currentStep: STEP_LABELS[stepId] || stepId, liveOutput: '' } }))
        setToasts(ts => ts.map(t => t.id === toastId ? {
          ...t,
          msg: `Running ${STEP_LABELS[stepId]} for ${lead.name}…`,
          steps: stepIds.map(s => ({ id: s, done: stepIds.indexOf(s) < stepIds.indexOf(stepId), active: s === stepId })),
          progress: (!single && ids.length > 1) ? { label: `${li + 1} of ${ids.length} leads`, pct: Math.round(((li + 0.5) / ids.length) * 100) } : null,
        } : t))
        const tmpl = PROMPT_TEMPLATES[stepId]
        if (!tmpl) { stepId = step.on_success; stepsRun++; continue }
        let output = ''
        let promptShown = false
        try {
          await runBackendAgent(lead._mid, stepId, chunk => {
            output += chunk
            const base = execRef.current[id]?.promptBlock || ''
            setExecState(s => ({ ...s, [id]: { ...s[id], liveOutput: base + (base ? '\n\n' : '') + `━━━ AI RESPONSE ━━━\n` + output } }))
          }, evt => {
            if (evt.type === 'prompt') {
              const scrapedCtx = execRef.current[id]?.scrapedCtx || ''
              const block = [
                scrapedCtx ? scrapedCtx + '\n' : '',
                `━━━ PROMPT SENT TO AI [${(evt.stepId || stepId).toUpperCase()}] ━━━`,
                evt.text,
              ].filter(Boolean).join('\n')
              promptShown = true
              execRef.current[id] = { ...execRef.current[id], promptBlock: block }
              setExecState(s => ({ ...s, [id]: { ...s[id], promptBlock: block, liveOutput: block } }))
            }
            if (evt.type === 'progress' || evt.type === 'enrichment') {
              const msg = evt.message || (evt.step && evt.status ? `${evt.step}: ${evt.status}` : '')
              if (msg) setExecState(s => ({
                ...s, [id]: { ...s[id], liveOutput: [s[id]?.liveOutput, msg].filter(Boolean).join('\n') }
              }))
            }
          })
        } catch (err) {
          addToast(`Error: ${err.message}`, 'error')
          setExecState(s => ({ ...s, [id]: { ...s[id], running: false, error: err.message } }))
          setToasts(ts => ts.filter(t => t.id !== toastId))
          return
        }
        const key = step.output_key
        const updated = { ...lead, [key]: output }
        setLeads(ls => ls.map(l => l.id === id ? updated : l))
        execRef.current[id] = { ...execRef.current[id], lead: updated }
        if (updated._mid) {
          const outputPatch =
            key === 'icp_txt' ? { 'aiOutputs.icpText': output } :
              key === 'news_txt' ? { 'aiOutputs.newsText': output } :
                key === 'email_draft_txt' ? { 'aiOutputs.emailDraftText': output } : null
          if (outputPatch) {
            LeadsApi.patch(updated._mid, outputPatch).catch(() => {})
          }
        }
        lead = updated
        stepsRun++
        stepId = step.on_success
      }
      const finalOutput = single ? (lead[artifactKey(startStepId)] || '') : (lead.email_draft_txt || lead.news_txt || lead.icp_txt || '')
      setExecState(s => ({ ...s, [id]: { ...s[id], running: false, done: !single, liveOutput: finalOutput } }))
      if (!single) setToasts(ts => ts.map(t => t.id === toastId ? {
        ...t,
        progress: ids.length > 1 ? { label: `${li + 1} of ${ids.length} leads`, pct: Math.round(((li + 1) / ids.length) * 100) } : null,
      } : t))
    }
    setToasts(ts => ts.map(t => t.id === toastId ? {
      ...t,
      type: 'success',
      msg: single ? `${STEP_LABELS[startStepId]} complete` : `Workflow complete for ${ids.length} lead${ids.length > 1 ? 's' : ''}`,
      steps: stepIds.map(s => ({ id: s, done: true, active: false })),
      dismissible: true,
    } : t))
    if (!single) setNotifs(ns => [{ id: 'n_' + Date.now(), text: `Workflow complete — ${ids.length} lead${ids.length > 1 ? 's' : ''} processed`, lead: null, read: false, ts: 'just now' }, ...ns])
  }, [leads, workflow, addToast])

  // ── Search filter ────────────────────────────────────────────────────────────
  const filteredLeads = searchQ
    ? leads.filter(l => [l.name, l.company, l.email, l.title, l.industry].join(' ').toLowerCase().includes(searchQ.toLowerCase()))
    : leads

  // ── Shared props ─────────────────────────────────────────────────────────────
  const shared = {
    leads: filteredLeads,
    onSelect: setSelected,
    onAction,
    onUpdate: updateLead,
    onToggleSel,
    execState,
    onRunBatch: handleRunBatch,
    setActionModal,
  }

  // ── Page router ──────────────────────────────────────────────────────────────
  const renderPage = () => {
    if (active === 'home')     return <HomePage leads={filteredLeads} setActive={setActive} />
    if (active === 'contact' && contactDetailLead) return (
      <RecordDetailView
        key={contactDetailLead.id}
        lead={contactDetailLead}
        onBack={() => { setContactDetailLead(null); setSlimSidebar(false) }}
        backLabel="Contacts"
        onUpdate={updated => { updateLead(updated); setContactDetailLead(updated) }}
        onRunBatch={handleRunBatch}
        onShowGraph={showLeadOnGraph}
      />
    )
    if (active === 'contact')  return <ContactPage {...shared} onAdd={() => setShowAddLead(true)} products={products} setProducts={setProducts} onOpenAccount360={setAccount360} onAction={onAction} onUpdate={updateLead} onDelete={deleteLead} onOpenProfile={l => { setContactDetailLead(l); setSlimSidebar(true) }} view={contactsView} setView={setContactsView} initialGraphLeadId={initialGraphLeadId} setInitialGraphLeadId={setInitialGraphLeadId} />
    if (active === 'tasks')      return <TasksPage leads={filteredLeads} onSelect={setSelected} execState={execState} onRunBatch={handleRunBatch} onUpdate={updateLead} onEnrich={runIcpEnrich} onAdd={() => setShowAddLead(true)} apiKey={apiKey} />
    if (active === 'automation') return <AutomationPage leads={filteredLeads} execState={execState} onRunBatch={handleRunBatch} onUpdate={updateLead} onEnrich={runIcpEnrich} onAdd={() => setShowAddLead(true)} apiKey={apiKey} />
    if (active === 'approvals')   return <ApprovalsPage onCountChange={setPendingApprovals} />
    if (active === 'admin')       return <AdminPage />
    if (active === 'analytics')  return <AnalyticsPage leads={filteredLeads} />
    if (active === 'marketing')      return <MarketingPage />
    if (active === 'mkt_campaigns')  return <MarketingPage defaultTab="campaigns" />
    if (active === 'mkt_icp')        return <MarketingPage defaultTab="icp" />
    if (active === 'mkt_content')    return <MarketingPage defaultTab="content" />
    if (active === 'mkt_calendar')   return <MarketingPage defaultTab="calendar" />
    if (active === 'mkt_timeline')   return <MarketingPage defaultTab="timeline" />
    if (active === 'content')        return <ContentHubPage />
    if (active === 'calendar') return <CalendarPage leads={filteredLeads} />
    if (active === 'settings') return <SettingsPage onNavigate={setActive} />
    if (active === 'profile')  return <ProfilePage onNavigate={setActive} />
    if (STAGE_CONFIG[active]) return <StagePage key={active} stageKey={active} {...shared}
      products={products} setProducts={setProducts}
      onOpenAccount360={setAccount360} />
    return <PlaceholderPage title={NAV_ITEMS.find(n => n.key === active)?.label || active} />
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_CSS }} />
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        <Sidebar authUser={authUser} active={active} setActive={k => { setActive(k); setSearchQ(''); setContactDetailLead(null); setSlimSidebar(false) }} col={col} leads={leads} slim={slimSidebar && !col} pendingApprovals={pendingApprovals} />
        {active === 'contact' && contactDetailLead && !col && (
          <ContactListPanel
            leads={filteredLeads}
            selectedId={contactDetailLead.id}
            onSelect={l => setContactDetailLead(l)}
          />
        )}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
          <Topbar
            authUser={authUser}
            searchQ={searchQ} setSearchQ={setSearchQ}
            filteredCount={filteredLeads.length} totalCount={leads.length}
            onAddLead={() => setShowAddLead(true)}
            notifs={notifs} showNotifs={showNotifs} setShowNotifs={v => {
              setShowNotifs(v)
              if (v) fetch(`${API_BASE}/notifications/`).then(r=>r.json()).then(d=>Array.isArray(d)&&setNotifs(d)).catch(()=>{})
            }}
            col={col} setCol={setCol} backendUp={backendUp}
            onNavigate={setActive}
            onLogout={onLogout}
          />
          <div className="erp-content-bg" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
            {renderPage()}
          </div>
        </div>
      </div>

      {/* Detail panel — all stages */}
      {selected && (
        <DetailPanel
          lead={selected} onClose={() => setSelected(null)}
          onAction={onAction} onUpdate={updateLead} execState={execState}
          onEnrich={runIcpEnrich} onRunBatch={handleRunBatch} products={products}
          onOpen360={info => { setSelected(null); setAccount360(info) }}
          leads={leads}
        />
      )}

      {/* Account 360° Panel */}
      {account360 && (
        <Account360Panel
          info={account360} leads={leads} products={products}
          onClose={() => setAccount360(null)} onUpdate={updateLead}
        />
      )}

      {/* Notifications */}
      {showNotifs && (
        <NotificationsPanel
          notifs={notifs} onClose={() => setShowNotifs(false)}
          onRead={() => setNotifs(ns => ns.map(n => ({ ...n, read: true })))}
          onLeadOpen={id => { const l = leads.find(x => x.id === id); if (l) setSelected(l); setShowNotifs(false) }}
        />
      )}

      {/* Add lead modal */}
      {showAddLead && (
        <AddLeadModal
          onClose={() => setShowAddLead(false)}
          onAdd={lead => { setLeads(ls => [lead, ...ls]); setShowAddLead(false) }}
        />
      )}

      {/* Bulk action modals */}
      {actionModal?.type === 'followup' && (
        <BulkFollowUpModal leads={actionModal.leads} onClose={() => setActionModal(null)} onUpdate={updateLead} />
      )}
      {actionModal?.type === 'reschedule' && (
        <BulkRescheduleModal leads={actionModal.leads} onClose={() => setActionModal(null)} onUpdate={updateLead} />
      )}
      {actionModal?.type === 'onepager' && (
        <BulkOnePagerModal leads={actionModal.leads} onClose={() => setActionModal(null)} />
      )}

      {/* Toast stack */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  )
}

function decodeJwt(token) {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(b64 + '='.repeat((4 - b64.length % 4) % 4)))
  } catch { return {} }
}

function isJwtExpired(token) {
  const payload = decodeJwt(token)
  return !!(payload.exp && Date.now() / 1000 > payload.exp)
}

export default function App() {
  const [authUser, setAuthUser] = useState(() => {
    try {
      const user  = JSON.parse(localStorage.getItem('lf_auth_user') || 'null')
      const token = getAuthToken()
      if (!user || !token || isJwtExpired(token)) {
        clearAuth()
        return null
      }
      return user
    } catch { return null }
  })
  useEffect(() => {
    const handler = () => {
      try {
        const user = JSON.parse(localStorage.getItem('lf_auth_user') || 'null')
        if (user) setAuthUser(user)
      } catch {}
    }
    window.addEventListener('lf-auth-updated', handler)
    return () => window.removeEventListener('lf-auth-updated', handler)
  }, [])

  const handleAuthSuccess = (user) => {
    localStorage.setItem('lf_auth_user', JSON.stringify(user))
    setAuthUser(user)
  }
  const handleLogout = async () => {
    const AUTH_BASE = import.meta.env.VITE_AUTH_BASE || 'http://localhost:8002'
    const token = getAuthToken()
    const orgId  = getAuthOrgId()
    try {
      await fetch(`${AUTH_BASE}/api/auth/email/logout`, {
        method: 'POST',
        headers: {
          'Content-Type':     'application/json',
          'Application-Name': import.meta.env.VITE_IAM_APP_NAME || 'revyn',
          'org_id':           orgId,
          'Authorization':    `Bearer ${token}`,
        },
      })
    } catch (_) {}
    clearAuth()
    setAuthUser(null)
  }
  if (!authUser) return <AuthPage onAuthSuccess={handleAuthSuccess} />
  return <CRMApp onLogout={handleLogout} authUser={authUser} />
}
