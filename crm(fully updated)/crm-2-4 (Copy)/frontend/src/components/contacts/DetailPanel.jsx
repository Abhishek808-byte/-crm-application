import { useState, useRef, useEffect, useCallback } from 'react'
import { X, Mail, Phone, Globe, Building2, Calendar, Target, Zap, TrendingUp, Star, Send, Clock, FileText, ChevronDown, ChevronRight, ArrowLeft, Hash, Activity, User, Package, RefreshCw, Check, AlertCircle, Info } from 'lucide-react'
import { C, SC, STAGE_CONFIG, STAGES_ORDER, DEFAULT_WORKFLOW, PROMPT_TEMPLATES } from '../../shared/constants'
import { Av, Badge, StagePill, Ring, Btn, Inp, Txa, SB, St, Modal, DmBadge, ProductChip, StepTrack } from '../../shared/components/index'
import { nextStage, sourceQualified, leadWithPromptContext, runBackendAgent, WorkflowEngine } from '../../shared/utils'
import { completenessScore, confidenceLevel, emailQualScore, classifyReply, DisqualifyReasonModal } from './StageHelpers'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8001/api'

const DM_META = {
  decision_maker: { label:'Decision Maker', color:'#6366F1', bg:'#EEF2FF', short:'DM' },
  influencer:     { label:'Influencer',     color:'#0EA5E9', bg:'#F0F9FF', short:'INF' },
  champion:       { label:'Champion',       color:'#10B981', bg:'#ECFDF5', short:'CHP' },
  end_user:       { label:'End User',       color:'#F59E0B', bg:'#FFFBEB', short:'USR' },
  blocker:        { label:'Blocker',        color:'#EF4444', bg:'#FEF2F2', short:'BLK' },
  unknown:        { label:'Unknown',        color:'#9CA3AF', bg:'#F3F4F6', short:'?' },
}

const INTEREST_LEVEL_COLOR = { high:'#10B981', medium:'#6366F1', low:'#9CA3AF' }

const EMAIL_TEMPLATES = [
  {
    label: 'Pain-point opener', subject: 'Quick question about [COMPANY]',
    body: 'Hi [NAME],\n\nI noticed [COMPANY] has been scaling rapidly. Teams at your stage typically hit a wall with [specific pain].\n\nWe helped [Reference company] solve this in 6 weeks — happy to share how.\n\nWorth a 15-min chat?'
  },
  {
    label: 'News hook', subject: 'Saw [COMPANY]\'s recent announcement',
    body: 'Hi [NAME],\n\nCongrats on the recent news — impressive momentum.\n\nOne thing we see at this stage: [insight relevant to their growth].\n\nWe helped [Reference] navigate exactly this. Worth a quick call?'
  },
  {
    label: 'Referral', subject: '[REFERENCE] suggested I reach out',
    body: 'Hi [NAME],\n\n[Reference] thought you\'d find value in what we\'re building.\n\nWe help [persona] at [stage] companies do [outcome] in [timeframe].\n\nOpen to a quick 15 minutes?'
  },
  {
    label: 'ROI-first', subject: 'How [Reference] 3x\'d [metric] in 60 days',
    body: 'Hi [NAME],\n\nQuick one — [Reference] used our platform to [specific outcome] in [timeframe].\n\nGiven [COMPANY]\'s focus on [area], I think we could do something similar.\n\nWant to see the playbook?'
  },
  {
    label: 'Direct ask', subject: '15 minutes — [COMPANY] + [SENDER]',
    body: 'Hi [NAME],\n\n[COMPANY] is on my radar — specifically the work you\'re doing on [specific thing].\n\nWe\'re helping [persona] do [outcome]. I think there\'s a fit.\n\nDo you have 15 minutes this week?'
  },
]

const REJECT_REASONS = [
  'Not a fit for our ICP', 'Budget constraints', 'Already using a competitor',
  'Wrong timing — check back next quarter', 'No response after 3 attempts',
  'Requested to be removed', 'Company too small', 'Company too large', 'Other',
]

export function DetailPanel({ lead, onClose, onAction, onUpdate, execState, onEnrich, onRunBatch, products = [], onOpen360, leads = [] }) {
  const [tab, setTab] = useState('overview')
  const [note, setNote] = useState('')
  const [emailSubj, setEmailSubj] = useState(lead.emailSubject || '')
  const [emailBody, setEmailBody] = useState(lead.email_draft_txt?.split('BODY:\n')[1] || lead.emailDraft || '')
  const [sending, setSending] = useState(false)
  const [emailProvider, setEmailProvider] = useState('outlook')
  const [showReject, setShowReject] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [showDemoModal, setShowDemoModal] = useState(false)
  const [showDealModal, setShowDealModal] = useState(false)
  const [demoDate, setDemoDate] = useState(lead.demoDate || '')
  const [dealValue, setDealValue] = useState(lead.dealValue || '')
  const [showFollowUp, setShowFollowUp] = useState(false)
  const [followUpDate, setFollowUpDate] = useState('')
  const [followUpNote, setFollowUpNote] = useState('')
  const [quickReply, setQuickReply] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const [savingInterest, setSavingInterest] = useState(false)
  const [savingTag, setSavingTag] = useState(false)
  const [editingContact, setEditingContact] = useState(false)
  const [contactForm, setContactForm] = useState({
    name: lead.name || '', company: lead.company || '', title: lead.title || '',
    email: lead.email || '', phone: lead.phone || '', location: lead.location || '',
    industry: lead.industry || '', domain: lead.domain || '',
    source: lead.source || '', avatar: lead.avatar || '',
  })
  const [savingContact, setSavingContact] = useState(false)
  const [dbEmails, setDbEmails] = useState([])
  const [loadingEmails, setLoadingEmails] = useState(false)
  const [editingDraftId, setEditingDraftId] = useState(null)
  const [draftEdits, setDraftEdits] = useState({})
  const [sendingEmailId, setSendingEmailId] = useState(null)
  const [showEnrichCtx, setShowEnrichCtx] = useState(false)
  const [showNewProductForm, setShowNewProductForm] = useState(false)
  const [newProductForm, setNewProductForm] = useState({ name: '', category: '', price: '' })
  const [productTagSearch, setProductTagSearch] = useState({ pid: null, q: '' })
  const [editingCatalogId, setEditingCatalogId] = useState(null)
  const [catalogEdits, setCatalogEdits] = useState({})

  const cfg = STAGE_CONFIG[lead.stage] || STAGE_CONFIG.crm
  const es = execState[lead.id] || {}

  // Fetch real emails from DB whenever email tab opens
  useEffect(() => {
    if (tab !== 'email' || !lead._mid) return
    setLoadingEmails(true)
    fetch(`${API_BASE}/emails?leadId=${lead._mid}`)
      .then(r => r.json())
      .then(d => setDbEmails(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setLoadingEmails(false))
  }, [tab, lead._mid])

  useEffect(() => {
    const h = e => {
      if (e.key === 'Escape') { onClose(); return }
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return
      if (e.key === 'a' || e.key === 'A') handleApprove()
      if (e.key === 'r' || e.key === 'R') setShowReject(true)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [lead])

  async function saveContact() {
    setSavingContact(true)
    const updated = { ...lead, ...contactForm }
    onUpdate(updated)
    if (lead._mid) {
      await fetch(`${API_BASE}/leads/${lead._mid}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      }).catch(() => {})
    }
    setSavingContact(false)
    setEditingContact(false)
  }

  function handleApprove() {
    if (lead.stage === 'response') { setShowDemoModal(true); return }
    if (lead.stage === 'demo') { setShowDealModal(true); return }
    onAction(lead.id, 'approve')
    onClose()
  }
  function handleReject() {
    if (!rejectReason) return
    onAction(lead.id, 'reject', rejectReason)
    setShowReject(false)
    onClose()
  }
  async function handleAddNote() {
    if (!note.trim()) return
    const updated = { ...lead, notes: [{ id: Date.now(), text: note, ts: 'just now' }, ...lead.notes] }
    onUpdate(updated)
    setNote('')
    if (lead._mid) {
      fetch(`${API_BASE}/leads/${lead._mid}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ $push: { notes: { text: note.trim(), addedBy: 'user' } } })
      }).catch(() => { })
    }
  }
  function applyTemplate(tmpl) {
    const subj = tmpl.subject.replace('[NAME]', lead.name.split(' ')[0]).replace('[COMPANY]', lead.company).replace('[SENDER]', 'Yash')
    const body = tmpl.body.replace(/\[NAME\]/g, lead.name.split(' ')[0]).replace(/\[COMPANY\]/g, lead.company).replace(/\[SENDER\]/g, 'Yash').replace(/\[REFERENCE\]/g, 'PostHog')
    setEmailSubj(subj); setEmailBody(body)
  }
  async function handleSend() {
    setSending(true)
    try {
      if (lead._mid) {
        const r = await fetch(`${API_BASE}/emails`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            leadId: lead._mid, type: 'draft', subject: emailSubj, body: emailBody,
            to: lead.email, status: 'draft', aiGenerated: false
          })
        })
        if (r.ok) {
          const doc = await r.json()
          await fetch(`${API_BASE}/emails/${doc._id}/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider: emailProvider })
          })
        }
      } else {
        await new Promise(r => setTimeout(r, 900))
      }
    } catch (_) { }
    onUpdate({ ...lead, emailSubject: emailSubj, emailDraft: emailBody, lastActivity: 'just now' })
    setSending(false)
  }

  const hasIcp = !!(lead.icp_txt || lead.aiOutputs?.icpText)
  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'icp', label: hasIcp ? '◉ ICP' : 'ICP' },
    { key: 'products', label: `Products${(lead.productInterests||[]).length ? ` (${lead.productInterests.length})` : ''}` },
    { key: 'email', label: 'Email' },
    ...(lead.reply ? [{ key: 'response', label: 'Response' }] : []),
    { key: 'notes', label: `Notes ${lead.notes.length > 0 ? `(${lead.notes.length})` : ''}` },
    { key: 'activity', label: 'Activity' },
  ]

  const RELATIONSHIP_TAG_OPTIONS = ['Well-wisher','Promoted','Interested','Champion','Advocate','Evaluating','Blocker','Neutral']

  async function toggleRelationshipTag(tag) {
    const current = lead.relationshipTags || []
    const updated = current.includes(tag) ? current.filter(t=>t!==tag) : [...current, tag]
    onUpdate({ ...lead, relationshipTags: updated })
    if (lead._mid) {
      setSavingTag(true)
      try {
        await fetch(`${API_BASE}/leads/${lead._mid}`, {
          method:'PATCH', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ relationshipTags: updated })
        })
      } finally { setSavingTag(false) }
    }
  }

  async function changeDmType(type) {
    onUpdate({ ...lead, decisionMakerType: type })
    if (lead._mid) {
      fetch(`${API_BASE}/leads/${lead._mid}`, {
        method:'PATCH', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ decisionMakerType: type })
      }).catch(()=>{})
    }
  }

  async function addProductInterest(product) {
    setSavingInterest(true)
    try {
      if (lead._mid) {
        await fetch(`${API_BASE}/products/interests`, {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ leadId:lead._mid, productId:product._id, level:'medium', stage:'interested' })
        })
      }
      const pi = { productId:product, level:'medium', stage:'interested' }
      onUpdate({ ...lead, productInterests:[...(lead.productInterests||[]), pi] })
    } finally { setSavingInterest(false) }
  }

  async function removeProductInterest(pi) {
    if (lead._mid && pi.productId?._id) {
      fetch(`${API_BASE}/products/interests/${lead._mid}/${pi.productId._id}`, { method:'DELETE' }).catch(()=>{})
    }
    onUpdate({ ...lead, productInterests:(lead.productInterests||[]).filter(p=>p!==pi) })
  }

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.15)', zIndex: 150 }}
        onClick={onClose} />
      <div style={{
        position: 'fixed', top: 0, right: 0, width: 490, height: '100vh',
        background: '#fff', boxShadow: '-8px 0 40px rgba(0,0,0,.12)',
        display: 'flex', flexDirection: 'column', zIndex: 160, animation: 'slideIn .22s ease both'
      }}>

        {/* Header */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #f0f0f0', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <StagePill stage={lead.stage} />
            <div style={{ display: 'flex', gap: 8 }}>
              {onOpen360 && (
                <Btn size="xs" variant="default" onClick={() => onOpen360({ company: lead.company, domain: lead.domain || '' })}>◎ Account 360°</Btn>
              )}
              <Btn size="xs" variant="purple" onClick={() => setTab('icp')}>◉ ICP</Btn>
              <Btn size="xs" variant="default" onClick={() => setShowFollowUp(true)}>⏰ Follow-up</Btn>
              <button onClick={onClose} style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 20, color: C.muted, lineHeight: 1
              }}>×</button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <Av name={lead.name} size={44} ring={cfg?.color} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: C.text, letterSpacing: -.3 }}>{lead.name}</div>
              <div style={{ fontSize: 13, color: C.muted }}>{lead.title} · {lead.company}</div>
              <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                {lead.tags.map(t => <Badge key={t}>{t}</Badge>)}
              </div>
            </div>
            <Ring score={lead.icp} size={52} />
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
            <a href={`mailto:${lead.email}`} style={{ fontSize: 12, color: C.primary, textDecoration: 'none', fontWeight: 500 }}>✉ Email</a>
            {lead.phone && <a href={`tel:${lead.phone}`} style={{ fontSize: 12, color: C.primary, textDecoration: 'none', fontWeight: 500 }}>📞 Call</a>}
            <a href={`https://${lead.domain}`} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: C.primary, textDecoration: 'none', fontWeight: 500 }}>🌐 Website</a>
          </div>
        </div>

        {/* Key shortcut hint */}
        {!showReject && (
          <div style={{
            padding: '6px 20px', background: '#f8f8fc', borderBottom: '1px solid #f0f0f0',
            display: 'flex', gap: 14, flexShrink: 0
          }}>
            {[['A', 'Approve'], ['R', 'Reject'], ['Esc', 'Close']].map(([k, l]) => (
              <span key={k} style={{ fontSize: 11, color: C.muted }}>
                <kbd style={{
                  background: '#fff', border: '1px solid #e5e7eb', borderRadius: 4,
                  padding: '1px 5px', fontSize: 10, fontWeight: 700, marginRight: 4
                }}>{k}</kbd>{l}
              </span>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #f0f0f0', flexShrink: 0, paddingLeft: 4 }}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{
                padding: '10px 14px', background: 'none', border: 'none',
                borderBottom: tab === t.key ? `2px solid ${C.primary}` : '2px solid transparent',
                cursor: 'pointer', fontSize: 13, fontWeight: tab === t.key ? 600 : 400,
                color: tab === t.key ? C.primary : C.muted
              }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px' }}>
          {tab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Decision Maker Type */}
              <SB title="Persona & Relationship">
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                    <span style={{ fontSize:12, color:C.muted, fontWeight:500, minWidth:80 }}>DM Type</span>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                      {Object.entries(DM_META).filter(([k])=>k!=='unknown').map(([k,m]) => (
                        <button key={k} onClick={()=>changeDmType(k)} style={{
                          padding:'3px 10px', borderRadius:20, border:`1.5px solid ${lead.decisionMakerType===k?m.color:m.color+'40'}`,
                          background:lead.decisionMakerType===k?m.bg:'transparent', color:m.color,
                          fontSize:11, fontWeight:600, cursor:'pointer'
                        }}>{m.short}</button>
                      ))}
                    </div>
                  </div>
                  <div style={{ borderTop:'1px solid #f0f0f0', paddingTop:10 }}>
                    <div style={{ fontSize:11, fontWeight:700, color:C.muted, letterSpacing:.3, marginBottom:8 }}>RELATIONSHIP TAGS</div>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                      {RELATIONSHIP_TAG_OPTIONS.map(t => {
                        const active = (lead.relationshipTags||[]).includes(t)
                        return (
                          <button key={t} onClick={()=>toggleRelationshipTag(t)} style={{
                            padding:'3px 10px', borderRadius:20, border:`1.5px solid ${active?C.primary:C.border}`,
                            background:active?C.primary+'18':'transparent', color:active?C.primary:C.muted,
                            fontSize:11, fontWeight:600, cursor:'pointer', transition:'all .12s'
                          }}>{t}</button>
                        )
                      })}
                    </div>
                    {savingTag && <div style={{ fontSize:11, color:C.muted, marginTop:6 }}>Saving…</div>}
                  </div>
                </div>
              </SB>
              <SB title="Contact" action={
                editingContact
                  ? <div style={{ display:'flex', gap:6 }}>
                      <Btn size="xs" variant="primary" disabled={savingContact} onClick={saveContact}>{savingContact?'Saving…':'Save'}</Btn>
                      <Btn size="xs" variant="default" onClick={()=>setEditingContact(false)}>Cancel</Btn>
                    </div>
                  : <Btn size="xs" variant="default" onClick={()=>setEditingContact(true)}>✎ Edit</Btn>
              }>
                {editingContact ? (
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    {[
                      ['Name', 'name','text'], ['Company','company','text'], ['Title','title','text'],
                      ['Email','email','email'], ['Phone','phone','tel'], ['Location','location','text'],
                      ['Industry','industry','text'], ['Domain','domain','text'],
                      ['Source','source','text'], ['Avatar URL','avatar','url'],
                    ].map(([label,key,type]) => (
                      <div key={key} style={{ display:'flex', alignItems:'center', gap:8, borderBottom:'1px solid #f5f5f5', paddingBottom:7 }}>
                        <span style={{ width:90, fontSize:12, color:C.muted, fontWeight:500, flexShrink:0 }}>{label}</span>
                        <input type={type} value={contactForm[key]||''} onChange={e=>setContactForm(f=>({...f,[key]:e.target.value}))}
                          style={{ flex:1, padding:'4px 8px', border:'1px solid #e5e7eb', borderRadius:6,
                            fontSize:12.5, outline:'none', background:'#f9fafb', fontFamily:'inherit' }}/>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[['Email', lead.email], ['Phone', lead.phone || '—'], ['Location', lead.location], ['Industry', lead.industry], ['Source', lead.source], ['Domain', lead.domain]].map(([l, v]) => (
                      <div key={l} style={{
                        display: 'flex', justifyContent: 'space-between',
                        fontSize: 13, borderBottom: '1px solid #f5f5f5', paddingBottom: 6
                      }}>
                        <span style={{ color: C.muted, fontWeight: 500 }}>{l}</span>
                        <span style={{ color: C.text, fontWeight: 500 }}>{v || '—'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </SB>
              <SB title="Company signals">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {[['Industry', lead.industry], ['Employees', lead.employees], ['Funding', lead.funding], ['Intent', lead.intent]].map(([l, v]) => (
                    <div key={l} style={{ background: '#f9f9fb', borderRadius: 8, padding: '10px 12px' }}>
                      <div style={{ fontSize: 10.5, color: C.muted, fontWeight: 600, letterSpacing: .3, marginBottom: 3 }}>{l}</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: C.text }}>{v}</div>
                    </div>
                  ))}
                </div>
              </SB>
              {lead.news_txt && (
                <SB title="News signal">
                  <div style={{
                    background: '#FFFBEB', borderRadius: 8, padding: 12,
                    fontSize: 12.5, color: '#92400E', lineHeight: 1.6, whiteSpace: 'pre-wrap'
                  }}>
                    {lead.news_txt.split('\n').slice(0, 4).join('\n')}
                  </div>
                </SB>
              )}
              {lead.demoDate && (
                <SB title="Demo booked">
                  <div style={{
                    background: '#EFF6FF', borderRadius: 8, padding: 12,
                    display: 'flex', alignItems: 'center', gap: 10
                  }}>
                    <span style={{ fontSize: 24 }}>📅</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: C.blue }}>{lead.demoDate}</div>
                      {lead.dealValue && <div style={{ fontSize: 12, color: C.muted }}>Est. deal: {lead.dealValue}</div>}
                    </div>
                  </div>
                </SB>
              )}
              {lead.disqualifyReason && (
                <SB title="Disqualified">
                  <div style={{
                    background: '#FEF2F2', borderRadius: 8, padding: 12, display: 'flex',
                    alignItems: 'center', justifyContent: 'space-between', gap: 10
                  }}>
                    <span style={{ fontSize: 13, color: C.red }}>{lead.disqualifyReason}</span>
                    <Btn size="xs" variant="default" onClick={() => onAction(lead.id, 'reconsider')}>Reconsider</Btn>
                  </div>
                </SB>
              )}
            </div>
          )}

          {tab === 'icp' && (() => {
            const esLocal = execState[lead.id] || {}
            const isRunning = !!esLocal.running
            const icpRaw = lead.icp_txt || lead.aiOutputs?.icpText || ''
            const newsRaw = lead.news_txt || lead.aiOutputs?.newsText || ''
            const parseIcp = txt => {
              const line = lbl => { const m = txt?.match(new RegExp(`^${lbl}:\\s*(.*)$`,'im')); return m?.[1]?.trim()||'' }
              return { score: Number(line('SCORE'))||0, fitLevel: line('FIT_LEVEL'), companyFit: line('COMPANY_FIT'), personaFit: line('PERSONA_FIT'), keySignals: line('KEY_SIGNALS'), recommendation: line('RECOMMENDATION') }
            }
            const parseNews = txt => {
              const line = lbl => { const m = txt?.match(new RegExp(`^${lbl}:\\s*(.*)$`,'im')); return m?.[1]?.trim()||'' }
              return { companyNews: line('COMPANY_NEWS'), growthSignals: line('GROWTH_SIGNALS'), painPoints: line('PAIN_POINTS'), conversationStarter: line('CONVERSATION_STARTER') }
            }
            const icp = parseIcp(icpRaw)
            const news = parseNews(newsRaw)
            const score = icp.score || lead.icp || lead.score || 0
            const fitColor = f => !f ? C.muted : /excellent/i.test(f) ? C.green : /strong/i.test(f) ? C.green : /moderate/i.test(f) ? C.amber : /weak/i.test(f) ? C.red : /disq/i.test(f) ? C.red : /high/i.test(f) ? C.green : /medium/i.test(f) ? C.amber : C.red
            const scoreColor = score >= 75 ? C.green : score >= 55 ? C.amber : C.red
            const signals = (icp.keySignals||'').split(/,\s*|\n|•/).map(s=>s.replace(/^[•\-*\s]+/,'')).filter(Boolean)
            const enrichSteps = [
              {id:'google',label:'Google'},{id:'linkedin_company',label:'LinkedIn Co.'},{id:'crunchbase',label:'Crunchbase'},
              {id:'news',label:'News'},{id:'linkedin_person',label:'LinkedIn Person'},{id:'twitter',label:'Twitter/X'},
              {id:'facebook',label:'Facebook'},{id:'instagram',label:'Instagram'},
            ]
            const hasEnrichment = !!(lead.enrichment?.icpContext)
            const liveOutput = esLocal.liveOutput || ''
            const isEnriching = isRunning && liveOutput.includes('Scraping')
            const isScoringStream = isRunning && !isEnriching

            async function runFullIcp() {
              if (!lead._mid) return
              const enriched = await onEnrich(lead, { inlineLeadId: lead.id, force: false })
              await onRunBatch([lead.id], 'icp_scoring', { maxSteps: 1 })
            }

            return (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>

                {/* Action bar */}
                <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px', background: isRunning ? '#f0f9ff' : hasIcp ? '#f0fdf4' : '#f8f8fc', borderRadius:10, border:`1px solid ${isRunning ? C.cyan+'40' : hasIcp ? C.green+'30' : '#e5e7eb'}` }}>
                  <div style={{ flex:1 }}>
                    {isRunning ? (
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <div style={{ width:12, height:12, border:`2px solid ${C.primary}`, borderTopColor:'transparent', borderRadius:'50%', animation:'spin .8s linear infinite', flexShrink:0 }}/>
                        <span style={{ fontSize:13, fontWeight:600, color:C.primary }}>{esLocal.currentStep || 'Running…'}</span>
                      </div>
                    ) : hasIcp ? (
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <span style={{ fontSize:20, fontWeight:800, color:scoreColor }}>{score}</span>
                        <span style={{ fontSize:12, fontWeight:700, padding:'2px 10px', borderRadius:20, background:fitColor(icp.fitLevel)+'18', color:fitColor(icp.fitLevel) }}>{icp.fitLevel||'Scored'}</span>
                      </div>
                    ) : (
                      <span style={{ fontSize:13, color:C.muted }}>No ICP analysis yet for this lead</span>
                    )}
                  </div>
                  {!isRunning && (
                    <Btn size="sm" variant="primary" disabled={!lead._mid} onClick={runFullIcp}>
                      {hasIcp ? '↺ Re-run ICP' : '▶ Run ICP'}
                    </Btn>
                  )}
                </div>

                {/* Live output during run / stored context when idle */}
                {(isRunning && liveOutput) || lead.enrichment?.icpContext ? (
                  <div style={{ background:'#0f172a', borderRadius:8, overflow:'hidden' }}>
                    {/* header bar */}
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 12px', borderBottom:'1px solid #1e293b', cursor: !isRunning ? 'pointer' : 'default' }}
                      onClick={() => !isRunning && setShowEnrichCtx(v=>!v)}>
                      <span style={{ fontSize:11, fontWeight:600, color:'#94a3b8', fontFamily:'monospace' }}>
                        {isRunning ? '● LIVE OUTPUT' : '◉ SCRAPED CONTEXT'}
                      </span>
                      {!isRunning && <span style={{ fontSize:10, color:'#475569' }}>{showEnrichCtx ? '▲ collapse' : '▼ expand'}</span>}
                    </div>
                    {/* content */}
                    {(isRunning || showEnrichCtx) && (
                      <div style={{ padding:'10px 12px', maxHeight:220, overflowY:'auto' }}>
                        {isRunning ? (
                          <>
                            {liveOutput.split('\n').map((l,i) => (
                              <div key={i} style={{ fontSize:11.5, fontFamily:'monospace', lineHeight:1.6,
                                color: l.startsWith('✓')||/complete|finished/i.test(l) ? '#4ade80' : /error|fail/i.test(l) ? '#f87171' : /^===/.test(l) ? '#e2e8f0' : /^Name:|^Role:|^Location:|^Industry:|^Director|^Co-Dir|^Signal/i.test(l) ? '#93c5fd' : '#94a3b8'
                              }}>{l||' '}</div>
                            ))}
                            <div style={{ fontSize:11, fontFamily:'monospace', color:'#fbbf24', animation:'blink 1.2s ease infinite' }}>▌</div>
                          </>
                        ) : (
                          (lead.enrichment?.icpContext||'').split('\n').map((l,i) => (
                            <div key={i} style={{ fontSize:11.5, fontFamily:'monospace', lineHeight:1.6,
                              color: /^===/.test(l) ? '#e2e8f0' : /^Name:|^Role:|^Location:|^Industry:|^Director|^Co-Dir|^Signal|^Overview|^Product/i.test(l) ? '#93c5fd' : /^•/.test(l) ? '#86efac' : '#94a3b8'
                            }}>{l||' '}</div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Enrichment step dots */}
                {(isRunning || hasEnrichment) && (
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6, padding:'10px 12px', background:'#f8f8fc', borderRadius:8 }}>
                    {enrichSteps.map(s => {
                      const done = hasEnrichment || (liveOutput.toLowerCase().includes(s.label.toLowerCase()) && liveOutput.toLowerCase().includes('finished'))
                      const active = isRunning && liveOutput.toLowerCase().includes('starting ' + s.label.toLowerCase())
                      return (
                        <div key={s.id} style={{ display:'flex', alignItems:'center', gap:4, fontSize:11.5, color: done ? C.green : active ? C.primary : C.muted, fontWeight: active||done ? 600 : 400 }}>
                          {done ? '✓' : active ? '⟳' : '○'} {s.label}
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* ICP results */}
                {hasIcp && !isRunning && (
                  <>
                    {/* Score + fit header */}
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                      <div style={{ padding:'14px', background:scoreColor+'0d', borderRadius:10, border:`1px solid ${scoreColor}25`, textAlign:'center' }}>
                        <div style={{ fontSize:36, fontWeight:800, color:scoreColor, lineHeight:1 }}>{score}</div>
                        <div style={{ fontSize:11, color:C.muted, marginTop:4, fontWeight:600, letterSpacing:.4 }}>ICP SCORE</div>
                      </div>
                      <div style={{ padding:'14px', background:fitColor(icp.fitLevel)+'0d', borderRadius:10, border:`1px solid ${fitColor(icp.fitLevel)}25`, textAlign:'center', display:'flex', flexDirection:'column', justifyContent:'center' }}>
                        <div style={{ fontSize:15, fontWeight:700, color:fitColor(icp.fitLevel) }}>{icp.fitLevel||'—'}</div>
                        <div style={{ fontSize:11, color:C.muted, marginTop:4, fontWeight:600, letterSpacing:.4 }}>FIT LEVEL</div>
                      </div>
                    </div>

                    {/* Company fit */}
                    {icp.companyFit && (
                      <div style={{ padding:'12px 14px', background:'#f9fafb', borderRadius:8 }}>
                        <div style={{ fontSize:10, fontWeight:700, color:C.muted, letterSpacing:.5, marginBottom:5 }}>COMPANY FIT</div>
                        <div style={{ fontSize:13, color:C.text, lineHeight:1.55 }}>{icp.companyFit}</div>
                      </div>
                    )}

                    {/* Persona fit */}
                    {icp.personaFit && (
                      <div style={{ padding:'12px 14px', background:'#f9fafb', borderRadius:8 }}>
                        <div style={{ fontSize:10, fontWeight:700, color:C.muted, letterSpacing:.5, marginBottom:5 }}>PERSONA FIT</div>
                        <div style={{ fontSize:13, color:C.text, lineHeight:1.55 }}>{icp.personaFit}</div>
                      </div>
                    )}

                    {/* Key signals */}
                    {signals.length > 0 && (
                      <div style={{ padding:'12px 14px', background:'#f0f9ff', borderRadius:8 }}>
                        <div style={{ fontSize:10, fontWeight:700, color:C.cyan, letterSpacing:.5, marginBottom:6 }}>KEY SIGNALS</div>
                        <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                          {signals.map((s,i) => (
                            <div key={i} style={{ display:'flex', gap:8, alignItems:'flex-start' }}>
                              <span style={{ color:scoreColor, fontSize:11, flexShrink:0, marginTop:2 }}>●</span>
                              <span style={{ fontSize:13, color:C.text, lineHeight:1.45 }}>{s}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recommendation */}
                    {icp.recommendation && (
                      <div style={{ padding:'12px 14px', background:scoreColor+'0a', borderRadius:8, border:`1px solid ${scoreColor}20` }}>
                        <div style={{ fontSize:10, fontWeight:700, color:scoreColor, letterSpacing:.5, marginBottom:5 }}>RECOMMENDATION</div>
                        <div style={{ fontSize:13, color:C.text, fontWeight:500, lineHeight:1.5 }}>{icp.recommendation}</div>
                      </div>
                    )}

                    {/* News signals (if available) */}
                    {news.conversationStarter && (
                      <div style={{ padding:'12px 14px', background:'#fefce8', borderRadius:8, border:'1px solid #fef08a' }}>
                        <div style={{ fontSize:10, fontWeight:700, color:C.amber, letterSpacing:.5, marginBottom:5 }}>CONVERSATION STARTER</div>
                        <div style={{ fontSize:13, color:C.text, lineHeight:1.5, fontStyle:'italic' }}>"{news.conversationStarter}"</div>
                      </div>
                    )}
                    {news.painPoints && (
                      <div style={{ padding:'12px 14px', background:'#f9fafb', borderRadius:8 }}>
                        <div style={{ fontSize:10, fontWeight:700, color:C.muted, letterSpacing:.5, marginBottom:5 }}>PAIN POINTS</div>
                        <div style={{ fontSize:13, color:C.text, lineHeight:1.55 }}>{news.painPoints}</div>
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display:'flex', gap:8, paddingTop:4 }}>
                      <Btn variant="primary" size="sm" onClick={() => { onAction(lead.id,'qualify'); onClose() }}>✓ Qualify</Btn>
                      <Btn variant="default" size="sm" onClick={() => onRunBatch([lead.id],'news_enrichment',{maxSteps:1})}>◎ Get news</Btn>
                      <Btn variant="default" size="sm" onClick={() => onRunBatch([lead.id],'email_draft',{maxSteps:1})}>✉ Draft email</Btn>
                      <Btn variant="ghost" size="sm" onClick={() => onAction(lead.id,'disqualify')}>✕ Reject</Btn>
                    </div>
                  </>
                )}

                {/* Empty state */}
                {!hasIcp && !isRunning && (
                  <div style={{ textAlign:'center', padding:'40px 20px', color:C.muted }}>
                    <div style={{ fontSize:36, marginBottom:10 }}>◎</div>
                    <div style={{ fontSize:14, fontWeight:600, color:C.text, marginBottom:6 }}>No ICP analysis yet</div>
                    <div style={{ fontSize:13, lineHeight:1.5, marginBottom:16 }}>Click <strong>Run ICP</strong> to scrape all social media and score this lead against your ICP criteria.</div>
                    <div style={{ display:'flex', justifyContent:'center', gap:8, flexWrap:'wrap', fontSize:12, color:C.muted }}>
                      {enrichSteps.map(s => <span key={s.id} style={{ padding:'2px 8px', background:'#f0f0f0', borderRadius:20 }}>{s.label}</span>)}
                    </div>
                    <div style={{ marginTop:8, fontSize:12, color:C.muted }}>→ GPT-4o ICP Score</div>
                  </div>
                )}

              </div>
            )
          })()}

          {tab === 'products' && (() => {
            const interests = lead.productInterests || []

            async function saveNewProduct() {
              if (!newProductForm.name.trim()) return
              setSavingInterest(true)
              try {
                const r = await fetch(`${API_BASE}/products`, {
                  method:'POST', headers:{'Content-Type':'application/json'},
                  body: JSON.stringify({ name:newProductForm.name.trim(), category:newProductForm.category, price:newProductForm.price, isActive:true })
                })
                if (r.ok) {
                  const prod = await r.json()
                  setShowNewProductForm(false)
                  setNewProductForm({ name:'', category:'', price:'' })
                  await addProductInterest(prod)
                }
              } finally { setSavingInterest(false) }
            }

            async function saveCatalogEdit(prod) {
              const edits = catalogEdits[prod._id] || {}
              await fetch(`${API_BASE}/products/${prod._id}`, {
                method:'PATCH', headers:{'Content-Type':'application/json'},
                body: JSON.stringify(edits)
              }).catch(()=>{})
              setEditingCatalogId(null)
              setCatalogEdits(e => { const n={...e}; delete n[prod._id]; return n })
            }

            async function tagOtherLead(otherLead, prod) {
              if (!otherLead._mid) return
              await fetch(`${API_BASE}/products/interests`, {
                method:'POST', headers:{'Content-Type':'application/json'},
                body: JSON.stringify({ leadId:otherLead._mid, productId:prod._id, level:'medium', stage:'interested' })
              }).catch(()=>{})
              setProductTagSearch({ pid:null, q:'' })
            }

            return (
              <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

                {/* ── Tagged product interests ── */}
                <SB title={`Tagged products (${interests.length})`}>
                  {interests.length === 0 ? (
                    <div style={{ fontSize:12.5, color:C.muted, textAlign:'center', padding:'12px 0' }}>No products tagged yet</div>
                  ) : (
                    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                      {interests.map((pi,i) => {
                        const prod = pi.productId || {}
                        const levelColor = INTEREST_LEVEL_COLOR[pi.level] || C.muted
                        const updateInterest = async (field, value) => {
                          const updated = interests.map((p,j) => j===i ? {...p,[field]:value} : p)
                          onUpdate({ ...lead, productInterests: updated })
                          if (lead._mid && prod._id) {
                            fetch(`${API_BASE}/products/interests`, {
                              method:'POST', headers:{'Content-Type':'application/json'},
                              body: JSON.stringify({ leadId:lead._mid, productId:prod._id, [field]:value })
                            }).catch(()=>{})
                          }
                        }
                        const sel = (field, opts, current) => (
                          <select value={current||''} onChange={e=>updateInterest(field,e.target.value)}
                            style={{ padding:'4px 7px', borderRadius:8, border:'1px solid #e5e7eb', fontSize:11.5, fontWeight:600, background:'#fff', cursor:'pointer', color:field==='level'?levelColor:C.text, outline:'none' }}>
                            {opts.map(o=><option key={o} value={o}>{o}</option>)}
                          </select>
                        )
                        const isTagging = productTagSearch.pid === `interest_${i}`
                        return (
                          <div key={i} style={{ background:'#f9fafb', borderRadius:10, border:'1px solid #f0f0f0', overflow:'hidden' }}>
                            <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px' }}>
                              <div style={{ flex:1, minWidth:0 }}>
                                <div style={{ fontSize:13, fontWeight:600, color:C.text }}>{prod.name||'—'}</div>
                                {prod.category && <div style={{ fontSize:11, color:C.muted }}>{prod.category}{prod.price?` · ${prod.price}`:''}</div>}
                              </div>
                              <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                                {sel('level', ['high','medium','low'], pi.level)}
                                {sel('stage', ['aware','interested','evaluating','negotiating','closed','not_interested'], pi.stage)}
                              </div>
                              <button onClick={()=>removeProductInterest(pi)} style={{ background:'none', border:'none', cursor:'pointer', color:C.muted, fontSize:16, lineHeight:1, flexShrink:0 }}>×</button>
                            </div>
                            {/* Tag other people to this product */}
                            <div style={{ borderTop:'1px solid #f0f0f0', padding:'8px 12px', background:'#fff' }}>
                              <div style={{ fontSize:11, color:C.muted, fontWeight:600, textTransform:'uppercase', letterSpacing:.3, marginBottom:6 }}>Also interested</div>
                              {isTagging ? (
                                <div>
                                  <input value={productTagSearch.q} onChange={e => setProductTagSearch(s => ({...s, q:e.target.value}))}
                                    placeholder="Search leads & contacts…" autoFocus
                                    style={{ width:'100%', padding:'6px 10px', border:'1.5px solid #6366F1', borderRadius:7, fontSize:12.5, outline:'none', boxSizing:'border-box' }} />
                                  {productTagSearch.q.trim() && (() => {
                                    const matches = leads.filter(l => l.id !== lead.id && `${l.name} ${l.company}`.toLowerCase().includes(productTagSearch.q.toLowerCase())).slice(0,6)
                                    return matches.length > 0 ? (
                                      <div style={{ marginTop:4, background:'#fff', border:'1px solid #e5e7eb', borderRadius:8, maxHeight:150, overflowY:'auto', boxShadow:'0 4px 12px #0000000e' }}>
                                        {matches.map(l => (
                                          <div key={l.id} onClick={() => tagOtherLead(l, prod)}
                                            style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 10px', cursor:'pointer', borderBottom:'1px solid #f9f9f9' }}
                                            onMouseEnter={e=>e.currentTarget.style.background='#f5f5ff'}
                                            onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                                            <Av name={l.name} size={24} />
                                            <div>
                                              <div style={{ fontSize:12.5, fontWeight:600, color:C.text }}>{l.name}</div>
                                              <div style={{ fontSize:11, color:C.muted }}>{l.title}{l.company?` · ${l.company}`:''}</div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : <div style={{ marginTop:4, fontSize:12, color:C.muted }}>No matches</div>
                                  })()}
                                  <button onClick={() => setProductTagSearch({ pid:null, q:'' })} style={{ marginTop:4, background:'none', border:'none', cursor:'pointer', fontSize:12, color:C.muted }}>Cancel</button>
                                </div>
                              ) : (
                                <button onClick={() => setProductTagSearch({ pid:`interest_${i}`, q:'' })}
                                  style={{ padding:'3px 10px', background:'none', border:'1px dashed #d1d5db', borderRadius:20, cursor:'pointer', fontSize:12, color:C.muted, display:'inline-flex', alignItems:'center', gap:4 }}>
                                  + Tag person
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </SB>

                {/* ── Product catalog — tag or create ── */}
                <SB title="Product catalog">
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    {products
                      .filter(p => !interests.some(pi => (pi.productId?._id||String(pi.productId)) === String(p._id)))
                      .map(p => {
                        const isEdit = editingCatalogId === p._id
                        const edits = catalogEdits[p._id] || {}
                        const cf = (field) => ({
                          value: edits[field] ?? p[field] ?? '',
                          onChange: e => setCatalogEdits(c => ({...c, [p._id]: {...(c[p._id]||{}), [field]: e.target.value}})),
                          style: { padding:'4px 8px', border:'1.5px solid #6366F1', borderRadius:6, fontSize:12.5, outline:'none', background:'#f5f5ff', width:'100%', boxSizing:'border-box' },
                        })
                        return (
                          <div key={p._id} style={{ background:'#fff', borderRadius:8, border:'1px solid #f0f0f0', padding:'9px 12px' }}>
                            {isEdit ? (
                              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                                <input placeholder="Product name" {...cf('name')} />
                                <div style={{ display:'flex', gap:6 }}>
                                  <input placeholder="Category" {...cf('category')} style={{...cf('category').style, flex:1}} />
                                  <input placeholder="Price (e.g. $99/mo)" {...cf('price')} style={{...cf('price').style, flex:1}} />
                                </div>
                                <div style={{ display:'flex', gap:6, justifyContent:'flex-end' }}>
                                  <Btn size="xs" variant="default" onClick={() => { setEditingCatalogId(null); setCatalogEdits(c => {const n={...c}; delete n[p._id]; return n}) }}>Cancel</Btn>
                                  <Btn size="xs" variant="primary" onClick={() => saveCatalogEdit(p)}>Save</Btn>
                                </div>
                              </div>
                            ) : (
                              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                                <div style={{ flex:1, minWidth:0 }}>
                                  <div style={{ fontSize:12.5, fontWeight:600, color:C.text }}>{p.name}</div>
                                  <div style={{ fontSize:11, color:C.muted }}>{p.category}{p.price?` · ${p.price}`:''}</div>
                                </div>
                                <button onClick={() => { setEditingCatalogId(p._id); setCatalogEdits(c => ({...c, [p._id]: {name:p.name, category:p.category||'', price:p.price||''}})) }}
                                  style={{ background:'none', border:'none', cursor:'pointer', fontSize:13, color:'#6366F1', padding:'0 4px' }}>✎</button>
                                <Btn size="xs" variant="primary" disabled={savingInterest} onClick={() => addProductInterest(p)}>+ Tag</Btn>
                              </div>
                            )}
                          </div>
                        )
                      })
                    }

                    {/* Create new product */}
                    {showNewProductForm ? (
                      <div style={{ background:'#f9fafb', borderRadius:8, border:'1.5px solid #6366F1', padding:'10px 12px', display:'flex', flexDirection:'column', gap:7 }}>
                        <div style={{ fontSize:12.5, fontWeight:700, color:C.text }}>New product</div>
                        <input value={newProductForm.name} onChange={e => setNewProductForm(f => ({...f, name:e.target.value}))}
                          placeholder="Product name *"
                          style={{ padding:'6px 9px', border:'1.5px solid #e5e7eb', borderRadius:7, fontSize:12.5, outline:'none', width:'100%', boxSizing:'border-box' }}
                          onFocus={e=>e.target.style.borderColor='#6366F1'} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                        <div style={{ display:'flex', gap:6 }}>
                          <input value={newProductForm.category} onChange={e => setNewProductForm(f => ({...f, category:e.target.value}))}
                            placeholder="Category"
                            style={{ flex:1, padding:'6px 9px', border:'1.5px solid #e5e7eb', borderRadius:7, fontSize:12.5, outline:'none', boxSizing:'border-box' }}
                            onFocus={e=>e.target.style.borderColor='#6366F1'} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                          <input value={newProductForm.price} onChange={e => setNewProductForm(f => ({...f, price:e.target.value}))}
                            placeholder="Price"
                            style={{ flex:1, padding:'6px 9px', border:'1.5px solid #e5e7eb', borderRadius:7, fontSize:12.5, outline:'none', boxSizing:'border-box' }}
                            onFocus={e=>e.target.style.borderColor='#6366F1'} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                        </div>
                        <div style={{ display:'flex', gap:6, justifyContent:'flex-end' }}>
                          <Btn size="xs" variant="default" onClick={() => { setShowNewProductForm(false); setNewProductForm({ name:'', category:'', price:'' }) }}>Cancel</Btn>
                          <Btn size="xs" variant="primary" disabled={savingInterest || !newProductForm.name.trim()} onClick={saveNewProduct}>Create & Tag</Btn>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => setShowNewProductForm(true)}
                        style={{ padding:'8px 12px', background:'none', border:'1.5px dashed #d1d5db', borderRadius:8, cursor:'pointer', fontSize:12.5, color:C.muted, display:'flex', alignItems:'center', gap:6, width:'100%', justifyContent:'center' }}
                        onMouseEnter={e=>{e.currentTarget.style.borderColor='#6366F1'; e.currentTarget.style.color='#6366F1'}}
                        onMouseLeave={e=>{e.currentTarget.style.borderColor='#d1d5db'; e.currentTarget.style.color=C.muted}}>
                        + New product
                      </button>
                    )}
                  </div>
                </SB>
              </div>
            )
          })()}

          {tab === 'email' && (() => {
            // group DB emails by type
            const aiDrafts   = dbEmails.filter(e => e.type === 'draft')
            const sentEmails = dbEmails.filter(e => e.type === 'sent')
            const followUps  = dbEmails.filter(e => e.type === 'followup')
            const replies    = dbEmails.filter(e => e.type === 'reply')

            const statusColor = s => s === 'sent' ? C.green : s === 'draft' ? C.amber : s === 'replied' ? C.primary : s === 'opened' ? C.cyan : C.muted
            const statusLabel = s => s === 'sent' ? 'Sent' : s === 'draft' ? 'Draft' : s === 'replied' ? 'Replied' : s === 'opened' ? 'Opened' : s === 'delivered' ? 'Delivered' : s

            async function sendDraft(em) {
              setSendingEmailId(em._id)
              try {
                const r = await fetch(`${API_BASE}/emails/${em._id}/send`, {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ to: lead.email, provider: emailProvider })
                })
                if (r.ok) {
                  const updated = await r.json()
                  setDbEmails(es => es.map(e => e._id === em._id ? { ...e, ...updated } : e))
                  onUpdate({ ...lead, status: lead.status === 'icp' || lead.status === 'qualification' ? 'email_review' : lead.status })
                }
              } catch (_) {}
              setSendingEmailId(null)
            }

            async function saveDraftEdit(em) {
              const edits = draftEdits[em._id] || {}
              try {
                const r = await fetch(`${API_BASE}/emails/${em._id}`, {
                  method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ subject: edits.subject ?? em.subject, body: edits.body ?? em.body })
                })
                if (r.ok) {
                  const updated = await r.json()
                  setDbEmails(es => es.map(e => e._id === em._id ? { ...e, ...updated } : e))
                }
              } catch (_) {}
              setEditingDraftId(null)
            }

            async function sendNew() {
              if (!emailSubj.trim() && !emailBody.trim()) return
              setSending(true)
              try {
                const cr = await fetch(`${API_BASE}/emails`, {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ leadId: lead._mid, type: 'draft', subject: emailSubj, body: emailBody, to: lead.email, aiGenerated: false, createdBy: 'user' })
                })
                if (cr.ok) {
                  const doc = await cr.json()
                  const sr = await fetch(`${API_BASE}/emails/${doc._id}/send`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ to: lead.email, provider: emailProvider })
                  })
                  if (sr.ok) {
                    const sent = await sr.json()
                    setDbEmails(es => [sent, ...es])
                    setEmailSubj(''); setEmailBody('')
                    onUpdate({ ...lead, lastActivity: 'just now' })
                  }
                }
              } catch (_) {}
              setSending(false)
            }

            const EmailCard = ({ em }) => {
              const isEditing = editingDraftId === em._id
              const edits = draftEdits[em._id] || {}
              const isSending = sendingEmailId === em._id
              return (
                <div style={{ border:'1px solid #f0f0f0', borderRadius:10, overflow:'hidden', background:'#fff' }}>
                  {/* Header */}
                  <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:'#fafafa', borderBottom:'1px solid #f0f0f0' }}>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13, fontWeight:600, color:C.text, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                        {em.subject || '(no subject)'}
                      </div>
                      <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                        {em.aiGenerated ? '🤖 AI generated' : '✍ Manual'} · {em.type}
                        {em.sentAt && ` · Sent ${new Date(em.sentAt).toLocaleDateString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}`}
                        {em.createdAt && !em.sentAt && ` · ${new Date(em.createdAt).toLocaleDateString('en-US',{month:'short',day:'numeric'})}`}
                      </div>
                    </div>
                    <span style={{ fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:20, background:statusColor(em.status)+'18', color:statusColor(em.status) }}>
                      {statusLabel(em.status)}
                    </span>
                  </div>
                  {/* Body */}
                  <div style={{ padding:'10px 14px' }}>
                    {isEditing ? (
                      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                        <input value={edits.subject ?? em.subject} onChange={e => setDraftEdits(d => ({...d,[em._id]:{...d[em._id],subject:e.target.value}}))}
                          style={{ padding:'7px 10px', borderRadius:7, border:'1px solid #e5e7eb', fontSize:13, width:'100%', outline:'none' }} placeholder="Subject"/>
                        <textarea value={edits.body ?? em.body} onChange={e => setDraftEdits(d => ({...d,[em._id]:{...d[em._id],body:e.target.value}}))}
                          rows={8} style={{ padding:'8px 10px', borderRadius:7, border:'1px solid #e5e7eb', fontSize:12.5, width:'100%', resize:'vertical', outline:'none', fontFamily:'inherit', lineHeight:1.6 }}/>
                        <div style={{ display:'flex', gap:6 }}>
                          <Btn size="xs" variant="primary" onClick={() => saveDraftEdit(em)}>Save</Btn>
                          <Btn size="xs" variant="default" onClick={() => setEditingDraftId(null)}>Cancel</Btn>
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize:12.5, color:C.text, lineHeight:1.6, whiteSpace:'pre-wrap', maxHeight:160, overflowY:'auto' }}>{em.body || '(empty)'}</div>
                    )}
                  </div>
                  {/* Actions — only for drafts */}
                  {em.type === 'draft' && !isEditing && (
                    <div style={{ display:'flex', gap:6, padding:'8px 14px', borderTop:'1px solid #f0f0f0', background:'#fafafa' }}>
                      <Btn size="xs" variant="primary" disabled={isSending} onClick={() => sendDraft(em)}>
                        {isSending ? 'Sending…' : '✉ Send'}
                      </Btn>
                      <Btn size="xs" variant="default" onClick={() => { setEditingDraftId(em._id); setDraftEdits(d => ({...d,[em._id]:{subject:em.subject,body:em.body}})) }}>✎ Edit</Btn>
                      <select value={emailProvider} onChange={e => setEmailProvider(e.target.value)}
                        style={{ padding:'3px 8px', borderRadius:6, border:'1px solid #e5e7eb', fontSize:11.5, color:C.text, background:'#fff', cursor:'pointer', marginLeft:'auto' }}>
                        <option value="outlook">Outlook</option>
                        <option value="gmail">Gmail</option>
                        <option value="mock">Mock</option>
                      </select>
                    </div>
                  )}
                  {/* Reply text if available */}
                  {em.replyText && (
                    <div style={{ padding:'10px 14px', borderTop:'1px solid #f0f0f0', background:'#f0f9ff' }}>
                      <div style={{ fontSize:10, fontWeight:700, color:C.cyan, letterSpacing:.4, marginBottom:4 }}>REPLY RECEIVED</div>
                      <div style={{ fontSize:12.5, color:C.text, lineHeight:1.5, fontStyle:'italic' }}>"{em.replyText}"</div>
                    </div>
                  )}
                </div>
              )
            }

            return (
              <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

                {/* Loading */}
                {loadingEmails && <div style={{ textAlign:'center', padding:20, color:C.muted, fontSize:13 }}>Loading emails…</div>}

                {/* AI Drafts */}
                {aiDrafts.length > 0 && (
                  <div>
                    <div style={{ fontSize:11, fontWeight:700, color:C.amber, letterSpacing:.5, marginBottom:8, textTransform:'uppercase' }}>AI Drafts ({aiDrafts.length})</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                      {aiDrafts.map(em => <EmailCard key={em._id} em={em}/>)}
                    </div>
                  </div>
                )}

                {/* Sent history */}
                {sentEmails.length > 0 && (
                  <div>
                    <div style={{ fontSize:11, fontWeight:700, color:C.green, letterSpacing:.5, marginBottom:8, textTransform:'uppercase' }}>Sent ({sentEmails.length})</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                      {sentEmails.map(em => <EmailCard key={em._id} em={em}/>)}
                    </div>
                  </div>
                )}

                {/* Follow-ups */}
                {followUps.length > 0 && (
                  <div>
                    <div style={{ fontSize:11, fontWeight:700, color:C.primary, letterSpacing:.5, marginBottom:8, textTransform:'uppercase' }}>Follow-ups ({followUps.length})</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                      {followUps.map(em => <EmailCard key={em._id} em={em}/>)}
                    </div>
                  </div>
                )}

                {/* Replies received */}
                {replies.length > 0 && (
                  <div>
                    <div style={{ fontSize:11, fontWeight:700, color:C.cyan, letterSpacing:.5, marginBottom:8, textTransform:'uppercase' }}>Replies received ({replies.length})</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                      {replies.map(em => <EmailCard key={em._id} em={em}/>)}
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {!loadingEmails && dbEmails.length === 0 && (
                  <div style={{ textAlign:'center', padding:'20px 0', color:C.muted }}>
                    <div style={{ fontSize:28, marginBottom:8 }}>✉</div>
                    <div style={{ fontSize:13, fontWeight:600, color:C.text, marginBottom:4 }}>No emails yet</div>
                    <div style={{ fontSize:12.5, marginBottom:12 }}>Go to the ICP tab → click <strong>Draft email</strong> to generate an AI email, or compose one below.</div>
                  </div>
                )}

                {/* Compose new */}
                <div style={{ borderTop:'1px solid #f0f0f0', paddingTop:14 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:C.muted, letterSpacing:.5, marginBottom:10, textTransform:'uppercase' }}>Compose new</div>
                  <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:10 }}>
                    {EMAIL_TEMPLATES.map(t => (
                      <button key={t.label} onClick={() => applyTemplate(t)}
                        style={{ padding:'3px 10px', borderRadius:20, border:'1px solid #e5e7eb', background:'#fff', fontSize:11.5, cursor:'pointer', color:C.muted }}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    <Inp label="Subject" value={emailSubj} onChange={setEmailSubj} placeholder="Email subject…"/>
                    <Txa label="Body" value={emailBody} onChange={setEmailBody} placeholder="Email body…" rows={7} style={{ fontFamily:'monospace', fontSize:12.5, lineHeight:1.6 }}/>
                    <div style={{ display:'flex', gap:8 }}>
                      <select value={emailProvider} onChange={e => setEmailProvider(e.target.value)}
                        style={{ padding:'7px 10px', borderRadius:8, border:'1px solid #e5e7eb', fontSize:12.5, color:C.text, background:'#fff', cursor:'pointer', flexShrink:0 }}>
                        <option value="outlook">Outlook</option>
                        <option value="gmail">Gmail</option>
                        <option value="mock">Mock (test)</option>
                      </select>
                      <Btn variant="primary" onClick={sendNew} disabled={sending || (!emailSubj.trim() && !emailBody.trim())} style={{ flex:1 }}>
                        {sending ? 'Sending…' : '✉ Send'}
                      </Btn>
                    </div>
                  </div>
                </div>

              </div>
            )
          })()}

          {tab === 'response' && lead.reply && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <SB title="Their reply">
                <div style={{
                  background: '#f0f9ff', borderRadius: 8, padding: 12,
                  fontSize: 13, color: C.text, lineHeight: 1.6, fontStyle: 'italic'
                }}>
                  "{lead.reply}"
                </div>
              </SB>
              <SB title="AI intent assessment">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Badge color={C.green} bg="#ECFDF5">✓ Positive intent</Badge>
                  <Badge color={C.primary} bg="#EEF2FF">Demo interest</Badge>
                </div>
                <p style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.55 }}>
                  Contact shows clear buying intent. Recommends booking a product demo within 48 hours while intent is high.
                </p>
              </SB>
              <Txa label="Quick reply" placeholder="Type a reply…" value={quickReply} onChange={setQuickReply} rows={4} />
              <Btn variant="primary" disabled={!quickReply.trim() || sendingReply} onClick={async () => {
                setSendingReply(true)
                if (lead._mid) {
                  try {
                    const r = await fetch(`${API_BASE}/emails`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        leadId: lead._mid, type: 'reply', subject: 'Re: outreach',
                        body: quickReply, to: lead.email, status: 'sent', sentAt: new Date(), aiGenerated: false
                      })
                    })
                    if (r.ok) {
                      const doc = await r.json()
                      await fetch(`${API_BASE}/emails/${doc._id}/send`, { method: 'POST' })
                    }
                  } catch (_) { }
                } else { await new Promise(r => setTimeout(r, 600)) }
                onUpdate({ ...lead, lastActivity: 'just now' })
                setQuickReply('')
                setSendingReply(false)
              }}>
                {sendingReply ? 'Sending…' : '✉ Send reply'}
              </Btn>
            </div>
          )}

          {tab === 'notes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={note} onChange={e => setNote(e.target.value)}
                  placeholder="Add a note…" onKeyDown={e => e.key === 'Enter' && handleAddNote()}
                  style={{
                    flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
                    fontSize: 13, outline: 'none'
                  }} />
                <Btn variant="primary" size="sm" onClick={handleAddNote}>Add</Btn>
              </div>
              {lead.notes.length === 0 ? <div style={{ textAlign:'center', padding:'20px 0', color:C.muted }}>📝 No notes yet</div> : (
                lead.notes.map((n, i) => (
                  <div key={n._id || n.id || i} style={{
                    padding: '10px 14px', background: '#f9f9fb',
                    borderRadius: 8, borderLeft: `3px solid ${C.primary}`
                  }}>
                    <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>{n.text}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>
                      {n.ts || (n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—')}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'activity' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {[
                { label: 'Lead created', detail: `Added from ${lead.source || 'manual'}`, ts: lead.lastActivity, color: C.muted },
                ...(lead.icp_txt ? [{ label: 'ICP scored', detail: `Score: ${lead.icp}/100`, ts: 'recently', color: C.primary }] : []),
                ...(lead.news_txt ? [{ label: 'News enriched', detail: 'Company signals found', ts: 'recently', color: C.cyan }] : []),
                ...(lead.email_draft_txt ? [{ label: 'Email drafted', detail: 'AI email ready for review', ts: 'recently', color: C.amber }] : []),
                ...(lead.reply ? [{ label: 'Reply received', detail: 'Contact responded', ts: 'recently', color: C.green }] : []),
                ...(lead.demoDate ? [{ label: 'Demo booked', detail: lead.demoDate, ts: 'recently', color: C.blue }] : []),
                ...lead.notes.map(n => ({
                  label: 'Note added', detail: n.text.slice(0, 60),
                  ts: n.ts || (n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''), color: C.purple
                })),
                ...((lead.activities || []).map(a => {
                  const typeColor = {
                    icp_scored: C.primary, enriched: C.cyan, email_drafted: C.amber,
                    email_sent: C.green, reply_received: C.green, demo_booked: C.blue, won: C.green, note_added: C.purple
                  }
                  return {
                    label: a.label || a.type, detail: a.detail || '',
                    ts: a.createdAt ? new Date(a.createdAt).toLocaleDateString() : '',
                    color: typeColor[a.type] || C.muted
                  }
                })),
              ].map((e, i) => (
                <div key={i} style={{
                  display: 'flex', gap: 12, paddingBottom: 14,
                  borderLeft: `2px solid ${e.color}20`, paddingLeft: 14, marginLeft: 6, position: 'relative'
                }}>
                  <div style={{
                    position: 'absolute', left: -5, top: 4, width: 8, height: 8,
                    borderRadius: '50%', background: e.color, border: '2px solid #fff'
                  }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{e.label}</div>
                    <div style={{ fontSize: 12, color: C.muted }}>{e.detail}</div>
                    <div style={{ fontSize: 11, color: C.light, marginTop: 2 }}>{e.ts}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer actions */}
        {!showReject && (
          <div style={{
            padding: '14px 20px', borderTop: '1px solid #f0f0f0',
            display: 'flex', gap: 10, flexShrink: 0
          }}>
            <Btn variant="default" onClick={() => setShowReject(true)}
              style={{ color: C.red, borderColor: '#fca5a5' }}>✕ Reject</Btn>
            <Btn variant="primary" style={{ flex: 1 }} onClick={handleApprove}>
              {lead.stage === 'response' ? '📅 Book demo' : lead.stage === 'demo' ? '✓ Mark as won' : '✓ Approve'}
            </Btn>
          </div>
        )}
        {showReject && (
          <div style={{ padding: '14px 20px', borderTop: '1px solid #f0f0f0', flexShrink: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: C.text }}>Reason for rejection</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10, maxHeight: 180, overflowY: 'auto' }}>
              {REJECT_REASONS.map(r => (
                <label key={r} style={{
                  display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
                  padding: '6px 10px', borderRadius: 8, background: rejectReason === r ? '#FEF2F2' : '#f9f9fb'
                }}>
                  <input type="radio" name="reject" checked={rejectReason === r} onChange={() => setRejectReason(r)} />
                  <span style={{ fontSize: 13, color: C.text }}>{r}</span>
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn variant="default" onClick={() => setShowReject(false)}>Cancel</Btn>
              <Btn variant="red" style={{ flex: 1 }} onClick={handleReject} disabled={!rejectReason}>Confirm reject</Btn>
            </div>
          </div>
        )}
      </div>

      {/* Demo booking modal */}
      {showDemoModal && (
        <Modal title="Book demo" onClose={() => setShowDemoModal(false)} width={400}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Inp label="Demo date" type="date" value={demoDate} onChange={setDemoDate} />
            <Inp label="Estimated deal value" value={dealValue} onChange={setDealValue} placeholder="e.g. $48,000" />
            <Btn variant="blue" onClick={() => {
              onUpdate({ ...lead, demoDate, dealValue })
              onAction(lead.id, 'approve')
              setShowDemoModal(false); onClose()
            }}>Confirm demo</Btn>
          </div>
        </Modal>
      )}
      {/* Deal close modal */}
      {showDealModal && (
        <Modal title="Close deal" onClose={() => setShowDealModal(false)} width={400}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Inp label="Final deal value" value={dealValue} onChange={setDealValue} placeholder="e.g. $72,000" />
            <Inp label="Close date" type="date" value={lead.closeDate || ''} onChange={v => onUpdate({ ...lead, closeDate: v })} />
            <Btn variant="green" onClick={() => {
              onUpdate({ ...lead, dealValue })
              onAction(lead.id, 'approve')
              setShowDealModal(false); onClose()
            }}>🎉 Mark as won</Btn>
          </div>
        </Modal>
      )}
      {/* Follow-up modal */}
      {showFollowUp && (
        <Modal title="Schedule follow-up" onClose={() => setShowFollowUp(false)} width={400}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Inp label="Follow-up date" type="date" value={followUpDate} onChange={setFollowUpDate} />
            <Txa label="Note (optional)" value={followUpNote} onChange={setFollowUpNote} rows={3}
              placeholder="What to follow up on…" />
            <Btn variant="primary" disabled={!followUpDate} onClick={() => {
              const fu = { id: Date.now(), date: followUpDate, note: followUpNote, sent: false }
              onUpdate({ ...lead, followUps: [...(lead.followUps || []), fu], lastActivity: 'just now' })
              if (lead._mid) {
                fetch(`${API_BASE}/leads/${lead._mid}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    $push: {
                      activities: {
                        type: 'followup_scheduled',
                        label: 'Follow-up scheduled', detail: `${followUpDate}${followUpNote ? ' — ' + followUpNote : ''}`
                      }
                    }
                  })
                }).catch(() => { })
              }
              setShowFollowUp(false); setFollowUpDate(''); setFollowUpNote('')
            }}>⏰ Schedule</Btn>
          </div>
        </Modal>
      )}
    </>
  )
}
