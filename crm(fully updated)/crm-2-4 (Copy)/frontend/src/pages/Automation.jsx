import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, X, Play, Users, Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, Trash2, Download } from 'lucide-react'
import { WorkflowDashboard } from '../components/workflow/WorkflowDashboard'
import { AiKruiseApi } from '../api/AiKruise.api'
import {
  C, SC, DEFAULT_WORKFLOW, STEP_LABELS, API_BASE, PROMPT_TEMPLATES,
} from '../lib/constants'
import { WorkflowEngine, leadWithPromptContext } from '../lib/utils'
import { Btn, Av, Badge, StagePill, Ring, Inp, Txa, SB, St, PH, ES, DmBadge, ProductChip } from '../components/common/Atoms'

const artifactKey = s => s === 'icp_scoring' ? 'icp_txt' : s === 'news_enrichment' ? 'news_txt' : 'email_draft_txt'
const EXEC_STEPS = ['icp_scoring', 'news_enrichment', 'email_draft', 'email_review_step']
const STEP_DESCS = {
  icp_scoring: 'Score lead fit using AI against ICP criteria',
  news_enrichment: 'Find recent signals and news for personalization',
  email_draft: 'Draft a personalized outreach email',
  email_review_step: 'Review and approve the generated email draft',
}
const PIPELINE_STAGES = [
  { id: 'icp_scoring',       label: 'ICP Score',   icon: '◉', color: '#8B5CF6', desc: 'Scrape social + score fit against ICP' },
  { id: 'news_enrichment',   label: 'News',        icon: '◎', color: '#06B6D4', desc: 'Find recent signals & company news' },
  { id: 'email_draft',       label: 'Email Draft', icon: '✉', color: '#F59E0B', desc: 'Draft personalized outreach email' },
  { id: 'email_review_step', label: 'Review',      icon: '⏳', color: '#F97316', desc: 'Human review — edit & approve' },
  { id: 'send',              label: 'Send',        icon: '↑', color: '#10B981', desc: 'Send via Outlook / Gmail' },
  { id: 'followup',          label: 'Follow-ups',  icon: '↺', color: '#6366F1', desc: 'Schedule and track follow-up emails' },
]

function StepExecutorInline({ lead, stepId, execState, onRunBatch, onUpdate, apiKey, onStepSelect }) {
  const es = execState[lead.id] || {}
  const [editing, setEditing] = useState(false)
  const [editVal, setEditVal] = useState('')
  const wf = new WorkflowEngine(DEFAULT_WORKFLOW)

  const isHumanReview = stepId === 'email_review_step'
  const stepIndex = EXEC_STEPS.indexOf(stepId) + 1
  const savedOutput = isHumanReview ? '' : (lead[artifactKey(stepId)] || '')
  const liveOutput = es.liveOutput || ''
  const displayOutput = es.running ? liveOutput : (liveOutput || savedOutput)
  const isDone = !!savedOutput
  const isLive = es.running
  const promptLead = leadWithPromptContext(lead)
  const nextStep = wf.getNextStep(stepId)
  const canRun = isLive || isHumanReview || !lead._mid
  const runLabel = stepId === 'icp_scoring' ? 'Run ICP' : `Run ${STEP_LABELS[stepId] || 'step'}`

  function handleSaveAdvance() {
    const val = editing ? editVal : displayOutput
    onUpdate({ ...lead, [artifactKey(stepId)]: val })
    setEditing(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>

      {/* Step header */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #E5E7EB', flexShrink: 0, background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', letterSpacing: -.3, margin: 0 }}>
                {STEP_LABELS[stepId] || stepId}
              </h2>
              {isLive && (
                <div style={{
                  width: 14, height: 14, border: `2px solid ${C.primary}`, borderTopColor: 'transparent',
                  borderRadius: '50%', animation: 'spin .8s linear infinite'
                }} />
              )}
            </div>
            <p style={{ fontSize: 12.5, color: '#6B7280', margin: 0 }}>{STEP_DESCS[stepId] || ''}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {!isHumanReview && (
              <>
                <Btn size="sm" variant="primary"
                  onClick={() => onRunBatch([lead.id], stepId, { maxSteps: 1 })}
                  disabled={canRun}>
                  ▶ {runLabel}
                </Btn>
                <Btn size="sm" variant="default"
                  onClick={() => onRunBatch([lead.id], stepId)}
                  disabled={canRun}>
                  ▶ Run flow
                </Btn>
              </>
            )}
            <span style={{
              background: '#EFF6FF', color: '#2563EB', fontSize: 11, fontWeight: 700,
              padding: '3px 10px', borderRadius: 20, whiteSpace: 'nowrap'
            }}>
              Step {stepIndex}/4
            </span>
          </div>
        </div>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>

        {/* PROMPT section (agent steps only) */}
        {!isHumanReview && PROMPT_TEMPLATES[stepId] && (
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: '#9CA3AF', letterSpacing: .7, textTransform: 'uppercase' }}>
                Prompt
              </span>
              <span style={{
                fontSize: 10.5, background: '#f0f9ff', color: C.cyan, fontWeight: 600,
                padding: '2px 8px', borderRadius: 10, border: `1px solid ${C.cyan}30`
              }}>
                variables resolved
              </span>
            </div>
            <div style={{
              background: '#F9FAFB', borderRadius: 8, padding: '12px 14px',
              border: '1px solid #E5E7EB', fontFamily: 'monospace', fontSize: 11.5, color: '#4a5568',
              lineHeight: 1.65, whiteSpace: 'pre-wrap', maxHeight: 140, overflowY: 'auto'
            }}>
              {wf.resolvePrompt(PROMPT_TEMPLATES[stepId], promptLead)}
            </div>
          </div>
        )}

        {/* Human review panel */}
        {isHumanReview && (
          <div style={{ padding: '20px', flex: 1 }}>
            <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 10, padding: '16px', marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#92400E', marginBottom: 4 }}>⏳ Awaiting human review</div>
              <p style={{ fontSize: 12.5, color: '#92400E', lineHeight: 1.55, margin: 0 }}>
                Review the AI-generated email draft, then approve or request revision.
              </p>
            </div>
            {lead.email_draft_txt && (
              <div>
                <div style={{
                  fontSize: 10.5, fontWeight: 700, color: '#9CA3AF', letterSpacing: .5,
                  textTransform: 'uppercase', marginBottom: 8
                }}>Email Draft</div>
                <div style={{
                  background: '#F9FAFB', borderRadius: 8, padding: '14px', border: '1px solid #E5E7EB',
                  fontSize: 12.5, color: C.text, lineHeight: 1.7, whiteSpace: 'pre-wrap'
                }}>
                  {lead.email_draft_txt}
                </div>
              </div>
            )}
          </div>
        )}

        {/* OUTPUT section */}
        {!isHumanReview && (
          <div style={{ flex: 1, background: '#111827', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '11px 16px', borderBottom: '1px solid rgba(255,255,255,.07)', flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#4B5563', letterSpacing: .7, textTransform: 'uppercase' }}>
                  Output
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{
                    width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
                    background: isLive ? C.green : isDone ? C.green : '#374151',
                    animation: isLive ? 'blink 1s infinite' : 'none'
                  }} />
                  <span style={{
                    fontSize: 10, fontWeight: 600,
                    color: isLive ? C.green : isDone ? '#34d399' : '#4b5563'
                  }}>
                    {isLive ? 'LIVE' : isDone ? 'DONE' : 'WAITING'}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {displayOutput && !isLive && (
                  <button onClick={() => { setEditing(e => !e); setEditVal(displayOutput) }}
                    style={{
                      padding: '3px 9px', borderRadius: 6, border: '1px solid rgba(255,255,255,.1)',
                      background: 'transparent', color: '#94a3b8', fontSize: 11, cursor: 'pointer'
                    }}>
                    {editing ? 'Cancel' : 'Edit'}
                  </button>
                )}
                {!isLive && (
                  <>
                    <Btn size="sm" variant="default"
                      onClick={() => onRunBatch([lead.id], stepId, { maxSteps: 1 })}
                      disabled={!lead._mid}
                      style={{ fontSize: 11, background: 'rgba(255,255,255,.07)', color: '#94a3b8', border: '1px solid rgba(255,255,255,.12)' }}>
                      ▶ This step
                    </Btn>
                    <Btn size="sm" variant="primary"
                      onClick={() => onRunBatch([lead.id], stepId)}
                      disabled={!lead._mid}
                      style={{ fontSize: 11 }}>
                      ▶ Run all →
                    </Btn>
                  </>
                )}
              </div>
            </div>
            <div style={{ flex: 1, padding: '14px 16px', overflowY: 'auto' }}>
              {editing ? (
                <textarea value={editVal} onChange={e => setEditVal(e.target.value)}
                  style={{
                    width: '100%', height: '100%', minHeight: 200, background: 'transparent',
                    border: '1px solid rgba(255,255,255,.12)', borderRadius: 6, padding: '10px',
                    fontFamily: 'monospace', fontSize: 12, color: '#e2e8f0', lineHeight: 1.7,
                    resize: 'none', outline: 'none'
                  }} />
              ) : (
                <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#c9d5e8', lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>
                  {displayOutput || <span style={{ color: '#374151', fontStyle: 'italic' }}>Waiting…</span>}
                  {isLive && <span style={{ animation: 'blink 1s infinite', color: '#60a5fa', fontWeight: 700 }}>▌</span>}
                </div>
              )}
            </div>
            {isLive && (
              <div style={{
                padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,.05)',
                fontSize: 11.5, color: '#4B5563', flexShrink: 0
              }}>Running…</div>
            )}
          </div>
        )}
        {!isHumanReview && isDone && !isLive && nextStep && nextStep.id !== 'done' && (
          <div style={{
            padding: '14px 20px', borderTop: '1px solid #E5E7EB', background: '#F0F7FF',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexShrink: 0
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>Ready for {STEP_LABELS[nextStep.id] || nextStep.id}</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>Continue this lead through the workflow when you are ready.</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <Btn size="sm" variant="default" onClick={() => onStepSelect?.(nextStep.id)}>View next</Btn>
              <Btn size="sm" variant="primary" disabled={!lead._mid}
                onClick={() => onRunBatch([lead.id], nextStep.id, { maxSteps: 1 })}>
                ▶ Run next
              </Btn>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      {(displayOutput || editing) && !isLive && !isHumanReview && (
        <div style={{
          padding: '12px 18px', borderTop: '1px solid #E5E7EB', background: '#fff',
          display: 'flex', gap: 8, justifyContent: 'flex-end', flexShrink: 0
        }}>
          <Btn size="sm" variant="default" onClick={() => { setEditing(false); setEditVal('') }}>Discard</Btn>
          <Btn size="sm" variant="primary" onClick={handleSaveAdvance}>Save & advance →</Btn>
        </div>
      )}
    </div>
  )
}

function StepExecutorPage({ leads, execState, onRunBatch, onUpdate, onEnrich, onAdd, apiKey }) {
  const [selLead, setSelLead] = useState(null)
  const [selStep, setSelStep] = useState('icp_scoring')
  const [searchQ, setSearchQ] = useState('')
  const [emailDraft, setEmailDraft] = useState({ subject: '', body: '' })
  const [emailProvider, setEmailProvider] = useState('outlook')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [sentEmail, setSentEmail] = useState(null)
  const [dbEmails, setDbEmails] = useState([])
  const [followUpNote, setFollowUpNote] = useState('')
  const [schedulingFU, setSchedulingFU] = useState(false)

  const runnable = leads.filter(l => !['won', 'disqualified'].includes(l.stage))
  const filtered = searchQ
    ? runnable.filter(l => [l.name, l.company].join(' ').toLowerCase().includes(searchQ.toLowerCase()))
    : runnable
  const current = selLead ? (leads.find(l => l.id === selLead.id) || selLead) : null
  const es = current ? (execState[current.id] || {}) : {}

  // Auto-select first lead when leads load
  useEffect(() => {
    if (!selLead && runnable.length > 0) setSelLead(runnable[0])
  }, [leads.length])

  useEffect(() => {
    if (!current?._mid || !['email_review_step','send','followup'].includes(selStep)) return
    fetch(`${API_BASE}/emails?leadId=${current._mid}`)
      .then(r => r.json())
      .then(d => {
        const arr = Array.isArray(d) ? d : []
        setDbEmails(arr)
        const draft = arr.find(e => e.type === 'draft' || e.status === 'draft')
        if (draft) setEmailDraft({ subject: draft.subject || '', body: draft.body || '' })
        const sent = arr.find(e => e.type === 'sent' || e.status === 'sent')
        if (sent) setSentEmail(sent)
      })
      .catch(() => {})
  }, [current?._mid, selStep])

  useEffect(() => {
    if (selStep !== 'email_draft' || !current) return
    const raw = current.email_draft_txt || current.aiOutputs?.emailDraftText || ''
    if (raw) {
      const subj = raw.match(/^SUBJECT:\s*(.*)$/im)?.[1]?.trim() || ''
      const body = raw.split(/BODY:\s*/i)[1]?.trim() || raw
      setEmailDraft({ subject: subj, body })
    }
  }, [selStep, current?.id])

  function selectLead(l) {
    setSelLead(l)
    setSelStep('icp_scoring')
    setSentEmail(null)
    setDbEmails([])
  }

  async function runIcp() {
    if (!current?._mid) return
    await onEnrich(current, { inlineLeadId: current.id, force: false })
    await onRunBatch([current.id], 'icp_scoring', { maxSteps: 1 })
  }

  async function runNews() {
    if (!current?._mid) return
    await onRunBatch([current.id], 'news_enrichment', { maxSteps: 1 })
  }

  async function runEmailDraft() {
    if (!current?._mid) return
    await onRunBatch([current.id], 'email_draft', { maxSteps: 1 })
  }

  async function handleSend() {
    if (!current?._mid) return
    setSendingEmail(true)
    try {
      await fetch(`${API_BASE}/workflow/${current._mid}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjectText: emailDraft.subject, bodyText: emailDraft.body })
      })
      await fetch(`${API_BASE}/workflow/${current._mid}/sent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: emailDraft.subject, body: emailDraft.body, provider: emailProvider, aiGenerated: true, promptKey: 'email_draft' })
      })
      setSentEmail({ subject: emailDraft.subject, body: emailDraft.body, sentAt: new Date().toISOString() })
      onUpdate({ ...current, status: 'contacted' })
      setSelStep('followup')
    } catch (_) {}
    setSendingEmail(false)
  }

  async function handleScheduleFollowUp() {
    if (!current?._mid) return
    setSchedulingFU(true)
    try {
      const fuBody = followUpNote || `Hi {{lead.name}},\n\nJust following up on my previous email. Would love to connect.\n\nBest,\nShwetha`
      const res = await fetch(`${API_BASE}/emails`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: current._mid, type: 'followup', status: 'draft', subject: `Follow-up: ${emailDraft.subject}`, body: fuBody, to: current.email || '', aiGenerated: false })
      })
      if (res.ok) {
        const newFU = await res.json()
        setDbEmails(prev => [...prev, newFU])
        setFollowUpNote('')
      }
    } catch (_) {}
    setSchedulingFU(false)
  }

  return (
    <div style={{ padding: '14px 24px 16px', flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>

      {/* Sub-header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>Step Executor</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 1 }}>
            Select a lead to execute and review each workflow step interactively
          </div>
        </div>
        <Btn variant="primary" size="sm" onClick={() => onAdd?.()}>+ New Contact</Btn>
      </div>

      {/* Two-panel layout */}
      <div style={{
        display: 'flex', flex: 1, minHeight: 0,
        background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12,
        overflow: 'hidden',
      }}>

        {/* ── Left: Lead list ─────────────────────────────────────────────── */}
        <div style={{
          width: 280, flexShrink: 0, borderRight: '1px solid #E5E7EB',
          display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#FFFFFF',
        }}>
          {/* Search */}
          <div style={{ padding: '12px 12px 10px', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', pointerEvents: 'none' }} />
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)}
                placeholder="Search leads..."
                style={{
                  width: '100%', padding: '8px 10px 8px 30px', borderRadius: 8,
                  border: '1.5px solid transparent', background: '#F3F4F6', fontSize: 12.5,
                  outline: 'none', color: '#111827', boxSizing: 'border-box', transition: 'border-color .15s'
                }}
                onFocus={e => { e.target.style.borderColor = '#2563EB'; e.target.style.background = '#fff' }}
                onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.background = '#F3F4F6' }}
              />
            </div>
          </div>

          {/* Lead items */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filtered.map(l => {
              const isSel = current?.id === l.id
              const es = execState[l.id] || {}
              const isLive = es.running
              const lastDoneStep = EXEC_STEPS.reduce((last, step) => l[artifactKey(step)] ? step : last, null)
              const pct = lastDoneStep ? Math.round(((EXEC_STEPS.indexOf(lastDoneStep) + 1) / 4) * 100) : 0

              return (
                <div key={l.id} onClick={() => selectLead(l)}
                  onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = '#F9FAFB' }}
                  onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = '#FFFFFF' }}
                  style={{
                    padding: '11px 14px', borderBottom: '1px solid #F3F4F6', cursor: 'pointer',
                    background: isSel ? '#EFF6FF' : '#FFFFFF',
                    borderLeft: isSel ? '3px solid #2563EB' : '3px solid transparent',
                    transition: 'background .1s',
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                    <Av name={l.name} size={28} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {l.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {l.company}
                      </div>
                    </div>
                    {isLive ? (
                      <div style={{ width: 10, height: 10, border: '2px solid #2563EB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .8s linear infinite', flexShrink: 0 }} />
                    ) : pct === 100 ? (
                      <span style={{ fontSize: 10, background: '#ECFDF5', color: '#059669', padding: '2px 7px', borderRadius: 20, fontWeight: 700, flexShrink: 0 }}>✓</span>
                    ) : pct > 0 ? (
                      <span style={{ fontSize: 10, background: '#FFFBEB', color: '#D97706', padding: '2px 7px', borderRadius: 20, fontWeight: 700, flexShrink: 0 }}>{pct}%</span>
                    ) : (
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#D1D5DB', flexShrink: 0 }} />
                    )}
                  </div>
                  <div style={{ height: 3, background: '#E5E7EB', borderRadius: 2, overflow: 'hidden', marginLeft: 37 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: pct === 100 ? '#059669' : '#2563EB', transition: 'width .3s', borderRadius: 2 }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Right: Step flow execution ────────────────────────────────── */}
        {current ? (
          <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

            {/* Step selection column */}
            <div style={{ width: 190, borderRight: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', background: '#F9FAFB', flexShrink: 0 }}>
              <div style={{ padding: '12px 14px', fontSize: 10, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .9, borderBottom: '1px solid #E5E7EB' }}>
                Steps
              </div>
              <div style={{ flex: 1, padding: '8px 8px', overflowY: 'auto' }}>
                {PIPELINE_STAGES.map(stage => {
                  const active = selStep === stage.id
                  const isDone = stage.id === 'send'
                    ? current.stage === 'contacted' || ['response','demo','won'].includes(current.stage)
                    : stage.id === 'followup'
                    ? current.stage === 'contacted' || ['response','demo','won'].includes(current.stage)
                    : !!current[artifactKey(stage.id)]
                  const color = active ? stage.color : isDone ? stage.color : '#9CA3AF'
                  const isLive = es.running && es.currentStep?.toLowerCase().includes(stage.label.toLowerCase())

                  return (
                    <div key={stage.id} onClick={() => { setSentEmail(null); setSelStep(stage.id) }}
                      style={{
                        padding: '9px 11px', borderRadius: 8, cursor: 'pointer', marginBottom: 2,
                        background: active ? '#fff' : 'transparent',
                        boxShadow: active ? '0 1px 3px rgba(0,0,0,.06)' : 'none',
                        border: active ? '1px solid #E5E7EB' : '1px solid transparent',
                        display: 'flex', alignItems: 'center', gap: 8, transition: 'all .15s'
                      }}>
                      <span style={{ fontSize: 13, color, fontWeight: 700, width: 16, textAlign: 'center', flexShrink: 0 }}>
                        {stage.icon}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: active ? 700 : 500, color: active ? '#111827' : '#6B7280', display: 'flex', alignItems: 'center', gap: 4 }}>
                          {stage.label}
                          {isLive && (
                            <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: C.green, animation: 'blink 1s infinite' }} />
                          )}
                        </div>
                      </div>
                      {isDone && !isLive && <span style={{ fontSize: 10, color: '#059669', fontWeight: 700 }}>✓</span>}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Step view */}
            <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {selStep === 'icp_scoring' && (
                <StepExecutorInline lead={current} stepId="icp_scoring" execState={execState} onRunBatch={onRunBatch} onUpdate={onUpdate} apiKey={apiKey} onStepSelect={setSelStep} />
              )}
              {selStep === 'news_enrichment' && (
                <StepExecutorInline lead={current} stepId="news_enrichment" execState={execState} onRunBatch={onRunBatch} onUpdate={onUpdate} apiKey={apiKey} onStepSelect={setSelStep} />
              )}
              {selStep === 'email_draft' && (
                <StepExecutorInline lead={current} stepId="email_draft" execState={execState} onRunBatch={onRunBatch} onUpdate={onUpdate} apiKey={apiKey} onStepSelect={setSelStep} />
              )}
              {selStep === 'email_review_step' && (
                <StepExecutorInline lead={current} stepId="email_review_step" execState={execState} onRunBatch={onRunBatch} onUpdate={onUpdate} apiKey={apiKey} onStepSelect={setSelStep} />
              )}

              {selStep === 'send' && (
                <div style={{ padding: '24px', overflowY: 'auto', height: '100%', boxSizing: 'border-box' }}>
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 4 }}>Send via Outlook / Gmail</h2>
                  <p style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 20 }}>Select email provider, verify subject and body, then send outreach email</p>
                  <div style={{ background: '#F9FAFB', borderRadius: 12, border: '1px solid #E5E7EB', padding: '18px', display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 18 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5, display: 'block', marginBottom: 4 }}>Recipients</label>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{current.name} &lt;{current.email}&gt;</div>
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5, display: 'block', marginBottom: 4 }}>Subject line</label>
                      <input value={emailDraft.subject} onChange={e => setEmailDraft(prev => ({ ...prev, subject: e.target.value }))}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #E5E7EB', borderRadius: 8, fontSize: 13, color: '#111827', outline: 'none', background: '#fff' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5, display: 'block', marginBottom: 4 }}>Email body</label>
                      <textarea value={emailDraft.body} onChange={e => setEmailDraft(prev => ({ ...prev, body: e.target.value }))} rows={8}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #E5E7EB', borderRadius: 8, fontSize: 13, color: '#111827', outline: 'none', background: '#fff', lineHeight: 1.6, resize: 'vertical' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
                    <span style={{ fontSize: 12.5, color: '#166534', lineHeight: 1.5 }}>When you click <strong>Send Email</strong>, this draft is dispatched and the lead moves to <strong>Contacted</strong> stage.</span>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <select value={emailProvider} onChange={e => setEmailProvider(e.target.value)}
                      style={{ padding: '8px 12px', border: '1px solid #E5E7EB', borderRadius: 8, fontSize: 12.5, color: '#374151', background: '#fff', cursor: 'pointer', outline: 'none' }}>
                      <option value="outlook">Outlook</option>
                      <option value="gmail">Gmail</option>
                      <option value="mock">Mock Sandbox</option>
                    </select>
                    <Btn variant="primary" disabled={sendingEmail || !emailDraft.subject || !emailDraft.body} onClick={handleSend}>
                      {sendingEmail ? 'Sending…' : 'Send Outreach Email'}
                    </Btn>
                  </div>
                </div>
              )}

              {selStep === 'followup' && (
                <div style={{ padding: '24px', overflowY: 'auto', height: '100%', boxSizing: 'border-box' }}>
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 4 }}>↺ Schedule Follow-up</h2>
                  <p style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 20 }}>Configure automatic follow-up sequence if lead does not reply</p>
                  {sentEmail && (
                    <div style={{ background: '#F9FAFB', borderRadius: 12, border: '1px solid #E5E7EB', padding: '14px 16px', marginBottom: 18 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.green, textTransform: 'uppercase', letterSpacing: .5, marginBottom: 8 }}>✓ Outreach email sent successfully</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 2 }}>{sentEmail.subject}</div>
                      <div style={{ fontSize: 11, color: '#6B7280' }}>Sent at: {sentEmail.sentAt ? new Date(sentEmail.sentAt).toLocaleString() : 'just now'}</div>
                    </div>
                  )}
                  <div style={{ border: '1px solid #E5E7EB', borderRadius: 12, overflow: 'hidden', marginBottom: 20 }}>
                    <div style={{ background: '#F9FAFB', padding: '10px 14px', borderBottom: '1px solid #E5E7EB', fontSize: 12, fontWeight: 700, color: '#111827' }}>Sequence History</div>
                    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {dbEmails.length === 0 ? (
                        <div style={{ fontSize: 12.5, color: '#9CA3AF', fontStyle: 'italic', textAlign: 'center', padding: '10px 0' }}>No scheduled follow-up draft found</div>
                      ) : dbEmails.map((email, i) => (
                        <div key={i} style={{ padding: '10px 12px', background: '#F9FAFB', borderRadius: 8, border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#111827' }}>{email.subject}</div>
                            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>Type: {email.type} · Status: {email.status}</div>
                          </div>
                          <span style={{ fontSize: 11.5, color: C.primary, fontWeight: 600, background: '#EFF6FF', padding: '2px 8px', borderRadius: 10 }}>Scheduled</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ background: '#fafafa', border: '1.5px dashed #D1D5DB', borderRadius: 12, padding: '16px', boxSizing: 'border-box' }}>
                    <label style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5, display: 'block', marginBottom: 8 }}>Schedule follow-up email</label>
                    <textarea value={followUpNote} onChange={e => setFollowUpNote(e.target.value)} placeholder={`Hi ${current.name.split(' ')[0]},\n\nJust following up on my previous email. Would love to connect.\n\nBest,\nShwetha`} rows={4}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #E5E7EB', borderRadius: 8, fontSize: 13, color: '#111827', outline: 'none', background: '#fff', lineHeight: 1.5, resize: 'none', marginBottom: 12 }} />
                    <Btn variant="primary" size="sm" disabled={schedulingFU} onClick={handleScheduleFollowUp}>
                      {schedulingFU ? 'Scheduling…' : 'Schedule follow-up'}
                    </Btn>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ── Empty state ────────────────────────────────────────────────── */
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <div style={{
              border: '2px dashed #E5E7EB', borderRadius: 16, background: '#FAFAFA',
              padding: '52px 44px', textAlign: 'center', maxWidth: 360,
            }}>
              <div style={{
                width: 64, height: 64, borderRadius: 16, background: '#F3F4F6',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 18px',
              }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
                Select a lead to begin
              </div>
              <div style={{ fontSize: 13, color: '#9CA3AF', lineHeight: 1.6 }}>
                Choose a lead from the list to run AI workflow steps interactively
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ManualWorkflowPage({ leads, onUpdate }) {
  const [searchQ, setSearchQ] = useState('')
  const [selLead, setSelLead] = useState(null)
  const [selStep, setSelStep] = useState(0)
  const [icpText, setIcpText] = useState('')
  const [newsText, setNewsText] = useState('')
  const [emailSubj, setEmailSubj] = useState('')
  const [emailBody, setEmailBody] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [emailProvider, setEmailProvider] = useState('outlook')

  const runnable = leads.filter(l => !['won', 'disqualified'].includes(l.stage))
  const filtered = searchQ
    ? runnable.filter(l => [l.name, l.company].join(' ').toLowerCase().includes(searchQ.toLowerCase()))
    : runnable

  // Auto-select first lead when leads load
  useEffect(() => {
    if (!selLead && runnable.length > 0) selectLead(runnable[0])
  }, [leads.length])

  function selectLead(l) {
    setSelLead(l)
    setIcpText(l.icp_txt || '')
    setNewsText(l.news_txt || '')
    const draft = l.email_draft_txt || ''
    setEmailSubj(draft ? draft.split('\n')[0].replace('SUBJECT: ', '') : '')
    setEmailBody(draft ? draft.split('BODY:\n')[1] || '' : '')
    setSent(false); setSelStep(0)
  }

  const step0Done = !!icpText.trim()
  const step1Done = !!newsText.trim()
  const step2Done = !!emailBody.trim()

  async function handleSend() {
    setSending(true)
    try {
      if (selLead._mid) {
        await fetch(`${API_BASE}/workflow/${selLead._mid}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subjectText: emailSubj, bodyText: emailBody, icpText, newsText })
        })
        await fetch(`${API_BASE}/workflow/${selLead._mid}/sent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject: emailSubj, body: emailBody, promptKey: 'email_draft', aiGenerated: false, provider: emailProvider })
        })
      } else {
        await new Promise(r => setTimeout(r, 1200))
      }
    } catch (_) { }
    setSending(false); setSent(true)
    if (selLead) onUpdate({
      ...selLead,
      icp_txt: icpText, news_txt: newsText,
      email_draft_txt: `SUBJECT: ${emailSubj}\nBODY:\n${emailBody}`,
      lastActivity: 'just now'
    })
  }

  const STEP_TABS = [
    { label: 'ICP Profile', color: C.purple, done: step0Done },
    { label: 'News & Signals', color: C.cyan, done: step1Done },
    { label: 'Email Draft', color: C.amber, done: step2Done },
  ]

  return (
    <div style={{ padding: '14px 24px 16px', flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>

      {/* Sub-header */}
      <div style={{ flexShrink: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>Manual Workflow</div>
        <div style={{ fontSize: 12, color: '#6B7280', marginTop: 1 }}>
          Write each stage manually with full context at every step
        </div>
      </div>

      <div style={{
        display: 'flex', flex: 1, minHeight: 0,
        background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12,
        overflow: 'hidden',
      }}>

        {/* ── Left: Lead list ─────────────────────────────────────────────── */}
        <div style={{
          width: 280, flexShrink: 0, borderRight: '1px solid #E5E7EB',
          display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#FFFFFF',
        }}>
          <div style={{ padding: '12px 12px 10px', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', pointerEvents: 'none' }} />
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)}
                placeholder="Search leads..."
                style={{
                  width: '100%', padding: '8px 10px 8px 30px', borderRadius: 8,
                  border: '1.5px solid transparent', background: '#F3F4F6', fontSize: 12.5,
                  outline: 'none', color: '#111827', boxSizing: 'border-box', transition: 'border-color .15s'
                }}
                onFocus={e => { e.target.style.borderColor = '#2563EB'; e.target.style.background = '#fff' }}
                onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.background = '#F3F4F6' }}
              />
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filtered.map(l => {
              const isSel = selLead?.id === l.id
              const d0 = !!l.icp_txt, d1 = !!l.news_txt, d2 = !!l.email_draft_txt
              return (
                <div key={l.id} onClick={() => selectLead(l)}
                  onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = '#F9FAFB' }}
                  onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = '#FFFFFF' }}
                  style={{
                    padding: '11px 14px', borderBottom: '1px solid #F3F4F6', cursor: 'pointer',
                    background: isSel ? '#EFF6FF' : '#FFFFFF',
                    borderLeft: isSel ? '3px solid #2563EB' : '3px solid transparent',
                    transition: 'background .1s',
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                    <Av name={l.name} size={28} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {l.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {l.company}
                      </div>
                    </div>
                    {(d0 && d1 && d2) ? (
                      <span style={{ fontSize: 10, color: '#059669', fontWeight: 700, background: '#ECFDF5', padding: '2px 7px', borderRadius: 20, flexShrink: 0 }}>✓</span>
                    ) : (d0 || d1 || d2) ? (
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#D97706', flexShrink: 0 }} />
                    ) : (
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#D1D5DB', flexShrink: 0 }} />
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 4, paddingLeft: 37 }}>
                    {[{ c: C.purple, done: d0 }, { c: C.cyan, done: d1 }, { c: C.amber, done: d2 }].map((dot, i) => (
                      <div key={i} style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: dot.done ? dot.c : '#E5E7EB',
                        border: `1px solid ${dot.done ? dot.c : '#D1D5DB'}`
                      }} />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Right: Workflow ──────────────────────────────────────────────── */}
        {selLead ? (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            {/* Lead header */}
            <div style={{
              padding: '14px 20px', borderBottom: '1px solid #E5E7EB',
              display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0, background: '#fff',
            }}>
              <Av name={selLead.name} size={36} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>{selLead.name}</div>
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 1 }}>{selLead.title} · {selLead.company}</div>
              </div>
              <StagePill stage={selLead.stage} />
            </div>

            {/* Step tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', background: '#F9FAFB', flexShrink: 0 }}>
              {STEP_TABS.map((tab, i) => {
                const active = selStep === i
                const locked = i === 1 ? !step0Done : i === 2 ? !step1Done : false
                return (
                  <div key={i} onClick={locked ? undefined : () => setSelStep(i)}
                    style={{
                      flex: 1, padding: '11px 8px', textAlign: 'center',
                      cursor: locked ? 'not-allowed' : 'pointer', opacity: locked ? .45 : 1,
                      borderBottom: active ? `2.5px solid ${tab.color}` : '2.5px solid transparent',
                      background: active ? '#fff' : 'transparent', transition: 'background .15s'
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      {tab.done ? (
                        <span style={{ fontSize: 11, color: tab.color, fontWeight: 700 }}>✓</span>
                      ) : locked ? (
                        <span style={{ fontSize: 11, color: '#D1D5DB' }}>—</span>
                      ) : (
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: tab.color, display: 'inline-block' }} />
                      )}
                      <span style={{
                        fontSize: 12.5, fontWeight: active ? 700 : 500,
                        color: active ? tab.color : tab.done ? tab.color : '#6B7280'
                      }}>{tab.label}</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Step content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>

              {selStep === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>ICP Profile</h3>
                      <p style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>Define the ideal customer profile assessment for this lead</p>
                    </div>
                    <Btn size="sm" variant="default" onClick={() => {
                      setIcpText(`SCORE: ${selLead.icp}\nFIT_LEVEL: ${selLead.icp >= 80 ? 'HIGH FIT' : selLead.icp >= 65 ? 'MEDIUM FIT' : 'LOW FIT'}\nCOMPANY_FIT: ${selLead.company} is a ${selLead.industry} company with ${selLead.employees} employees.\nPERSONA_FIT: ${selLead.title} is a primary decision maker in this domain.\nKEY_SIGNALS:\n• ${selLead.funding} funding stage\n• ${selLead.intent} intent level\n• ${selLead.industry} industry alignment\nRECOMMENDATION: ${selLead.icp >= 80 ? 'High priority — initiate outreach within 24 hours.' : selLead.icp >= 65 ? 'Good match — reach out this week.' : 'Nurture and qualify further before outreach.'}`)
                    }}>↓ Pre-fill from lead</Btn>
                  </div>
                  <div>
                    <textarea value={icpText} onChange={e => setIcpText(e.target.value)}
                      placeholder={'SCORE: 85\nFIT_LEVEL: HIGH FIT\nCOMPANY_FIT: ...\nPERSONA_FIT: ...\nKEY_SIGNALS:\n• ...\nRECOMMENDATION: ...'}
                      rows={12}
                      style={{
                        width: '100%', padding: '12px', borderRadius: 8, border: '1px solid #E5E7EB',
                        fontFamily: 'monospace', fontSize: 12, color: '#111827', outline: 'none', resize: 'vertical',
                        lineHeight: 1.7, background: '#F9FAFB'
                      }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                      <span style={{ fontSize: 11, color: '#9CA3AF' }}>
                        {icpText.split(/\s+/).filter(Boolean).length} words · {icpText.length} chars
                      </span>
                      <button onClick={() => setIcpText('')}
                        style={{ fontSize: 11, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer' }}>Clear</button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Btn size="sm" variant="primary" disabled={!step0Done}
                      onClick={() => {
                        onUpdate({ ...selLead, icp_txt: icpText })
                        if (selLead._mid) fetch(`${API_BASE}/workflow/${selLead._mid}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ icpText })
                        }).catch(() => { })
                        setSelStep(1)
                      }}>
                      Save & next →
                    </Btn>
                  </div>
                </div>
              )}

              {selStep === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {icpText && (
                    <div style={{ background: '#0a0a12', borderRadius: 10, padding: '12px 14px' }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, color: C.purple, letterSpacing: .9, textTransform: 'uppercase', marginBottom: 6 }}>ICP Context</div>
                      <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#7c8a9b', lineHeight: 1.7, whiteSpace: 'pre-wrap', maxHeight: 110, overflowY: 'auto' }}>{icpText}</div>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>News & Signals</h3>
                      <p style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>Research recent company news and buying signals</p>
                    </div>
                    <Btn size="sm" variant="default" onClick={() => {
                      setNewsText(`COMPANY_NEWS: ${selLead.company} has been actively growing in the ${selLead.industry} space with strong momentum.\nGROWTH_SIGNALS:\n• ${selLead.funding} funding demonstrates investor confidence\n• ${selLead.employees} employees indicates scale-up phase\n• ${selLead.intent} intent signals active evaluation\nPAIN_POINTS:\n• Scaling operations and tooling\n• Consolidating fragmented workflows\n• Maintaining quality during growth\nCONVERSATION_STARTER: Given ${selLead.company}'s growth trajectory, a timely conversation about their ${selLead.industry.toLowerCase()} tooling stack could be highly relevant right now.`)
                    }}>↓ Pre-fill from lead</Btn>
                  </div>
                  <div>
                    <textarea value={newsText} onChange={e => setNewsText(e.target.value)}
                      placeholder={'COMPANY_NEWS: ...\nGROWTH_SIGNALS:\n• ...\nPAIN_POINTS:\n• ...\nCONVERSATION_STARTER: ...'}
                      rows={12}
                      style={{
                        width: '100%', padding: '12px', borderRadius: 8, border: '1px solid #E5E7EB',
                        fontFamily: 'monospace', fontSize: 12, color: '#111827', outline: 'none', resize: 'vertical',
                        lineHeight: 1.7, background: '#F9FAFB'
                      }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                      <span style={{ fontSize: 11, color: '#9CA3AF' }}>
                        {newsText.split(/\s+/).filter(Boolean).length} words · {newsText.length} chars
                      </span>
                      <button onClick={() => setNewsText('')}
                        style={{ fontSize: 11, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer' }}>Clear</button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <Btn size="sm" variant="default" onClick={() => setSelStep(0)}>← Back</Btn>
                    <Btn size="sm" variant="primary" disabled={!step1Done}
                      onClick={() => {
                        onUpdate({ ...selLead, news_txt: newsText })
                        if (selLead._mid) fetch(`${API_BASE}/workflow/${selLead._mid}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ newsText })
                        }).catch(() => { })
                        setSelStep(2)
                      }}>
                      Save & next →
                    </Btn>
                  </div>
                </div>
              )}

              {selStep === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {icpText && (
                    <div style={{ background: '#0a0a12', borderRadius: 10, padding: '12px 14px' }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, color: C.purple, letterSpacing: .9, textTransform: 'uppercase', marginBottom: 6 }}>ICP Context</div>
                      <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#7c8a9b', lineHeight: 1.6, whiteSpace: 'pre-wrap', maxHeight: 72, overflowY: 'auto' }}>
                        {icpText.split('\n').slice(0, 4).join('\n')}
                      </div>
                    </div>
                  )}
                  {newsText && (
                    <div style={{ background: '#06100d', borderRadius: 10, padding: '12px 14px', border: '1px solid rgba(14,165,233,.18)' }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, color: C.cyan, letterSpacing: .9, textTransform: 'uppercase', marginBottom: 6 }}>News Signals</div>
                      <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#4d8080', lineHeight: 1.6, whiteSpace: 'pre-wrap', maxHeight: 72, overflowY: 'auto' }}>
                        {newsText.split('\n').slice(0, 4).join('\n')}
                      </div>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Email Draft</h3>
                      <p style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>Write a personalized outreach email</p>
                    </div>
                    <Btn size="sm" variant="default" onClick={() => {
                      setEmailSubj(`Quick question about ${selLead.company}`)
                      setEmailBody(`Hi ${selLead.name.split(' ')[0]},\n\nI noticed ${selLead.company} has been expanding rapidly in the ${selLead.industry} space. Teams at your stage often hit a wall with tooling and operational complexity.\n\nWe've helped similar companies close that gap quickly — usually within 6 weeks.\n\nWorth a 15-min chat?\n\nBest,\nYash`)
                    }}>↓ Pre-fill from lead</Btn>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B7280', letterSpacing: .3, display: 'block', marginBottom: 4 }}>Subject line</label>
                      <input value={emailSubj} onChange={e => setEmailSubj(e.target.value)}
                        placeholder="Subject line…"
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E5E7EB', fontSize: 13, color: '#111827', outline: 'none', background: '#F9FAFB' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B7280', letterSpacing: .3, display: 'block', marginBottom: 4 }}>Email body</label>
                      <textarea value={emailBody} onChange={e => setEmailBody(e.target.value)}
                        placeholder="Write your email here…" rows={10}
                        style={{ width: '100%', padding: '12px', borderRadius: 8, border: '1px solid #E5E7EB', fontSize: 13, color: '#111827', outline: 'none', resize: 'vertical', lineHeight: 1.7, background: '#F9FAFB' }} />
                    </div>
                  </div>

                  {/* Send panel */}
                  <div style={{ background: '#F0F7FF', border: '1px solid #BFDBFE', borderRadius: 12, padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#2563EB' }}>Ready to Send</div>
                    <div style={{ background: '#fff', borderRadius: 8, padding: '12px 14px', border: '1px solid #E5E7EB' }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: '#111827', marginBottom: 3 }}>
                        To: {selLead.name} &lt;{selLead.email}&gt;
                      </div>
                      <div style={{ fontSize: 12.5, color: '#111827', marginBottom: 6 }}>
                        Subject: {emailSubj || '(no subject)'}
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', lineHeight: 1.5, whiteSpace: 'pre-line', maxHeight: 72, overflowY: 'auto' }}>
                        {emailBody.slice(0, 200)}{emailBody.length > 200 ? '…' : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <Btn size="sm" variant="default" onClick={() => setSelStep(1)}>← Back</Btn>
                      <div style={{ flex: 1 }} />
                      {!sent && (
                        <select value={emailProvider} onChange={e => setEmailProvider(e.target.value)}
                          style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #E5E7EB', fontSize: 12.5, color: '#374151', background: '#fff', cursor: 'pointer' }}>
                          <option value="outlook">Outlook</option>
                          <option value="gmail">Gmail</option>
                          <option value="mock">Mock (test)</option>
                        </select>
                      )}
                      {sent ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', borderRadius: 8, background: '#ECFDF5', color: C.green, fontSize: 13, fontWeight: 600 }}>
                          ✓ Email sent!
                          <button onClick={() => setSent(false)}
                            style={{ fontSize: 11, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer', marginLeft: 2 }}>Resend</button>
                        </div>
                      ) : (
                        <Btn variant="primary"
                          disabled={!emailSubj.trim() || !emailBody.trim() || sending}
                          onClick={handleSend}>
                          {sending ? <><span style={{
                            display: 'inline-block', width: 12, height: 12,
                            border: '2px solid #fff', borderTopColor: 'transparent',
                            borderRadius: '50%', animation: 'spin .7s linear infinite'
                          }} /> Sending…</> : 'Send Email'}
                        </Btn>
                      )}
                    </div>
                    {sent && (
                      <div style={{ fontSize: 11.5, color: '#6B7280', textAlign: 'center' }}>
                        Sent to {selLead.email} ·{' '}
                        <span style={{ color: C.primary, cursor: 'pointer' }}>View in inbox</span>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Btn size="sm" variant="default" onClick={() => {
                      onUpdate({ ...selLead, icp_txt: icpText, news_txt: newsText, email_draft_txt: `SUBJECT: ${emailSubj}\nBODY:\n${emailBody}` })
                      if (selLead._mid) fetch(`${API_BASE}/workflow/${selLead._mid}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ icpText, newsText, subjectText: emailSubj, bodyText: emailBody })
                      }).catch(() => { })
                    }}>
                      Save draft
                    </Btn>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ── Empty state ────────────────────────────────────────────────── */
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <div style={{
              border: '2px dashed #E5E7EB', borderRadius: 16, background: '#FAFAFA',
              padding: '52px 44px', textAlign: 'center', maxWidth: 360,
            }}>
              <div style={{
                width: 64, height: 64, borderRadius: 16, background: '#F3F4F6',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 30, margin: '0 auto 18px',
              }}>
                ✍
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
                Select a lead to begin
              </div>
              <div style={{ fontSize: 13, color: '#9CA3AF', lineHeight: 1.6 }}>
                Choose a lead from the list to start the manual workflow
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Workflow flow cards shown on the Flows tab ────────────────────────────────
const WORKFLOW_FLOWS = [
  {
    id: 'lead_to_email',
    name: 'Keehoo Lead-to-Email AI Workflow',
    desc: 'Score, enrich, and send personalised outreach emails to your leads — end to end, powered by AI.',
    color: '#4F46E5', bg: '#EEF2FF',
    steps: ['Import contacts', 'Score ICP fit', 'Enrich signals', 'Draft email', 'Review & send'],
    active: true,
  },
  {
    id: 'content_gen',
    name: 'Content Generation',
    desc: 'Generate personalised outreach content, one-pagers, and sales assets for each lead.',
    color: '#0EA5E9', bg: '#F0F9FF',
    steps: ['Select template', 'Personalise with AI', 'Review'],
    active: true,
  },
  {
    id: 'news_enrichment',
    name: 'News Enrichment',
    desc: 'Enrich contacts with the latest company news, funding rounds, and growth signals.',
    color: '#0891B2', bg: '#ECFEFF',
    steps: ['Identify companies', 'Scrape news', 'Extract signals'],
    active: false,
  },
  {
    id: 'email_response',
    name: 'Email Response',
    desc: 'AI-powered response drafts for incoming replies, routed to the right pipeline stage.',
    color: '#F59E0B', bg: '#FFFBEB',
    steps: ['Detect intent', 'Draft response', 'Review'],
    active: false,
  },
  {
    id: 'marketing_auto',
    name: 'Marketing Automation',
    desc: 'Run targeted campaigns, generate content, and automate contact nurturing.',
    color: '#10B981', bg: '#ECFDF5',
    steps: ['Campaign', 'Content', 'Automation'],
    active: false,
  },
  {
    id: 'contact_auto',
    name: 'Contact Automation',
    desc: 'Automate contact ingestion, de-duplication, enrichment, and stage routing.',
    color: '#EF4444', bg: '#FEF2F2',
    steps: ['Import', 'Deduplicate', 'Enrich', 'Route to stage'],
    active: false,
  },
]

// ── Column alias map for auto-detection ──────────────────────────────────────
const FIELD_ALIASES = {
  lead_name:     ['name', 'full name', 'fullname', 'contact name', 'lead name', 'lead_name', 'first name', 'firstname', 'contact'],
  lead_email:    ['email', 'email address', 'emailaddress', 'e-mail', 'lead_email', 'email id'],
  lead_company:  ['company', 'company name', 'companyname', 'organization', 'account', 'employer', 'lead_company', 'org'],
  lead_title:    ['title', 'job title', 'jobtitle', 'position', 'role', 'designation', 'lead_title'],
  lead_industry: ['industry', 'sector', 'vertical', 'lead_industry'],
  lead_source:   ['source', 'lead source', 'leadsource', 'channel', 'lead_source', 'origin'],
  lead_ref:      ['ref', 'lead ref', 'leadref', 'lead_ref', 'id', 'lead id', 'leadid', 'reference', 'lead ref no'],
}

function detectColumnMap(headers) {
  const map = {}
  headers.forEach((h, idx) => {
    const norm = (h || '').toLowerCase().replace(/[^a-z0-9\s_]/g, '').trim()
    Object.entries(FIELD_ALIASES).forEach(([field, aliases]) => {
      if (map[field] === undefined && aliases.some(a => norm === a || norm.includes(a))) {
        map[field] = idx
      }
    })
  })
  return map
}

function parseCSVText(text) {
  const parseRow = (line) => {
    const cols = []; let cur = ''; let inQ = false
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '"') { if (inQ && line[i+1] === '"') { cur += '"'; i++ } else inQ = !inQ }
      else if (line[i] === ',' && !inQ) { cols.push(cur.trim()); cur = '' }
      else cur += line[i]
    }
    cols.push(cur.trim()); return cols
  }
  const lines = text.trim().split(/\r?\n/).filter(l => l.trim())
  if (lines.length < 2) throw new Error('File needs at least 1 header row and 1 data row.')
  const headers = parseRow(lines[0])
  const map = detectColumnMap(headers)
  if (map.lead_name === undefined && map.lead_email === undefined)
    throw new Error('Could not detect Name or Email columns. Check your file headers.')
  const rows = lines.slice(1).map((line, i) => {
    const cols = parseRow(line)
    const get = (f) => map[f] !== undefined ? (cols[map[f]] || '').replace(/^"|"$/g, '') : ''
    return {
      id: `up_${i}_${Date.now()}`,
      leadRef: get('lead_ref'), name: get('lead_name'), email: get('lead_email'),
      company: get('lead_company'), title: get('lead_title'),
      industry: get('lead_industry'), source: get('lead_source') || 'Upload',
      _isUploaded: true,
    }
  }).filter(l => (l.name || l.email).trim())
  if (!rows.length) throw new Error('No valid rows found after parsing.')
  return { rows, headers, map }
}

// ── CSV template download ─────────────────────────────────────────────────────
function downloadTemplate() {
  const header = 'lead_ref,lead_name,lead_email,lead_company,lead_title,lead_industry,lead_source'
  const example = 'KH-00001,Jane Smith,jane@acme.com,Acme Corp,VP Sales,SaaS,LinkedIn'
  const blob = new Blob([header + '\n' + example], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)
  const a    = Object.assign(document.createElement('a'), { href: url, download: 'leads_template.csv' })
  a.click(); URL.revokeObjectURL(url)
}

// ── Lead row (shared between CRM + Upload tabs) ───────────────────────────────
function LeadRow({ lead, selected, onToggle, isUploaded }) {
  const isSel    = selected.has(lead.id)
  const initials = (lead.name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const STAGE_COLOR = { crm: '#2563EB', icp: '#4F46E5', qualification: '#0891B2', email_review: '#D97706', response: '#059669', demo: '#1D4ED8' }
  const stageColor   = STAGE_COLOR[lead.stage] || '#6B7280'

  return (
    <label
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '11px 24px',
        borderBottom: '1px solid #F3F4F6', cursor: 'pointer',
        background: isSel ? '#EEF2FF' : '#fff', transition: 'background .1s',
      }}
      onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = '#F9FAFB' }}
      onMouseLeave={e => { e.currentTarget.style.background = isSel ? '#EEF2FF' : '#fff' }}
    >
      <input type="checkbox" checked={isSel} onChange={() => onToggle(lead.id)}
        style={{ width: 15, height: 15, accentColor: '#4F46E5', cursor: 'pointer', flexShrink: 0 }} />
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: isSel ? '#4F46E5' : (isUploaded ? '#10B981' : '#E5E7EB'), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12.5, fontWeight: 700, color: isSel || isUploaded ? '#fff' : '#6B7280', flexShrink: 0, transition: 'background .15s' }}>
        {initials}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {lead.name || <span style={{ color: '#9CA3AF', fontStyle: 'italic' }}>No name</span>}
        </div>
        <div style={{ fontSize: 11.5, color: '#6B7280', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {lead.title && <span>{lead.title} · </span>}{lead.company}
          {lead.email && <span style={{ color: '#9CA3AF' }}> · {lead.email}</span>}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
        {lead.industry && (
          <span style={{ fontSize: 10.5, fontWeight: 600, color: '#0891B2', background: '#ECFEFF', padding: '2px 7px', borderRadius: 6 }}>
            {lead.industry}
          </span>
        )}
        {isUploaded ? (
          <span style={{ fontSize: 10.5, fontWeight: 600, color: '#059669', background: '#ECFDF5', padding: '2px 7px', borderRadius: 6 }}>
            {lead.source || 'Upload'}
          </span>
        ) : (
          <span style={{ fontSize: 10.5, fontWeight: 600, color: stageColor, background: stageColor + '15', padding: '2px 7px', borderRadius: 6 }}>
            {lead.stage}
          </span>
        )}
      </div>
    </label>
  )
}

// ── Content Generation Modal ──────────────────────────────────────────────────
// States: 'form' → 'generating' → 'result'
// INPUT SCHEMA: topic, brand_name, industry, target_audience

const CONTENT_GEN_FIELDS = [
  { key: 'topic',           label: 'Topic',           placeholder: 'e.g. AI-powered sales automation for mid-market SaaS',    desc: 'The main subject or theme for the content',                  required: true,  multiline: false },
  { key: 'brand_name',      label: 'Brand Name',      placeholder: 'e.g. Keehoo AI',                                          desc: 'The name of the brand for which the content is generated',    required: true,  multiline: false },
  { key: 'industry',        label: 'Industry',        placeholder: 'e.g. SaaS, Fintech, Healthcare',                           desc: 'The industry or sector the brand operates in',                required: true,  multiline: false },
  { key: 'target_audience', label: 'Target Audience', placeholder: 'e.g. VP of Sales at Series B startups (50–200 employees)', desc: 'The specific audience the content is intended for',           required: true,  multiline: true  },
]

function ContentGenModal({ isConfigured, onClose }) {
  const [view, setView]         = useState('form')   // 'form' | 'generating' | 'result'
  const [form, setForm]         = useState({ topic: '', brand_name: '', industry: '', target_audience: '' })
  const [instanceId, setInstance] = useState(null)
  const [statusMsg, setStatus]  = useState('Starting workflow…')
  const [result, setResult]     = useState(null)     // { content, runId, completedAt }
  const [error, setError]       = useState('')
  const [copied, setCopied]     = useState(false)
  const pollRef                 = useRef(null)

  const isValid = CONTENT_GEN_FIELDS.every(f => !f.required || form[f.key].trim())
  const set     = (key, val) => setForm(p => ({ ...p, [key]: val }))

  // ── Polling ──────────────────────────────────────────────────────────────────
  const stopPoll = () => { if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null } }

  useEffect(() => () => stopPoll(), [])

  // Extract the best content string from whatever AI Kruise returns
  const extractContent = (detail, steps) => {
    // 1. Check context keys — exhaustive list of common output field names
    const ctx = detail?.context || detail?.output || detail?.result || detail?.data || {}
    const KNOWN_KEYS = [
      'content', 'generated_content', 'output', 'result', 'text',
      'body', 'article', 'copy', 'draft', 'response', 'message',
      'blog_post', 'email', 'post', 'linkedin_post', 'caption', 'script',
      'generated_text', 'ai_output', 'final_output', 'completion',
    ]
    for (const k of KNOWN_KEYS) {
      if (ctx[k] && typeof ctx[k] === 'string' && ctx[k].length > 30) return ctx[k]
    }

    // 2. Largest string value in context (likely to be the generated content)
    const strEntries = Object.entries(ctx)
      .filter(([, v]) => typeof v === 'string' && v.length > 50)
      .sort(([, a], [, b]) => b.length - a.length)
    if (strEntries.length > 0) return strEntries[0][1]

    // 3. Step outcomes — try each completed step (last to first)
    const stepsArr = steps?.steps || []
    for (const step of [...stepsArr].reverse()) {
      if (!step.outcome) continue
      const o = step.outcome
      if (typeof o === 'string' && o.length > 30) return o
      if (typeof o === 'object') {
        // look inside the outcome object
        for (const k of KNOWN_KEYS) {
          if (o[k] && typeof o[k] === 'string' && o[k].length > 30) return o[k]
        }
        const inner = Object.values(o).find(v => typeof v === 'string' && v.length > 50)
        if (inner) return inner
        return JSON.stringify(o, null, 2)
      }
    }

    // 4. Fallback: dump the whole context as JSON so user can see what came back
    if (Object.keys(ctx).length > 0) return JSON.stringify(ctx, null, 2)
    return null
  }

  const fetchResult = async (instId) => {
    try {
      const [detail, steps] = await Promise.all([
        AiKruiseApi.instanceDetail(instId).catch(() => ({})),
        AiKruiseApi.instanceSteps(instId).catch(() => ({})),
      ])
      console.log('[ContentGen] instanceDetail:', detail)
      console.log('[ContentGen] instanceSteps:', steps)

      const content = extractContent(detail, steps)
      setResult({
        content: content || 'Workflow completed — no text output was found in the response.',
        runId: instId,
        raw: detail,
      })
      setView('result')
    } catch (e) {
      console.error('[ContentGen] fetch result error:', e)
      setResult({ content: `Workflow completed. Could not fetch output: ${e.message}`, runId: instId })
      setView('result')
    }
  }

  const DONE_STATUSES = new Set(['completed', 'finished', 'done', 'success', 'succeeded'])
  const FAIL_STATUSES = new Set(['failed', 'error', 'cancelled', 'canceled'])

  const startPolling = (instId) => {
    stopPoll()
    let attempts = 0
    pollRef.current = setInterval(async () => {
      attempts++
      try {
        const status = await AiKruiseApi.instanceStatus(instId)
        const s = (status.status || '').toLowerCase().trim()
        console.log('[ContentGen] poll status:', s, status)

        setStatus(
          status.current_node_label
            ? `Step: ${status.current_node_label}`
            : `Status: ${status.status || 'running'}…`
        )

        if (DONE_STATUSES.has(s)) {
          stopPoll(); await fetchResult(instId)
        } else if (FAIL_STATUSES.has(s)) {
          stopPoll()
          setError(`Workflow ${s}. Open the History panel to see details.`)
          setView('form')
        } else if (attempts > 90) {       // 90 × 4s = 6 minutes max
          stopPoll()
          // Try to fetch whatever result exists rather than giving up
          await fetchResult(instId)
        }
      } catch (e) {
        console.error('[ContentGen] poll error:', e)
      }
    }, 4000)
  }

  // ── Submit ───────────────────────────────────────────────────────────────────
  const handleRun = async () => {
    if (!isValid) return
    setError(''); setView('generating'); setStatus('Starting workflow…')
    try {
      const res = await AiKruiseApi.startContentGenWorkflow([], '', '', form)
      const instId = res.instance_id || res.instanceId
      setInstance(instId)
      if (instId) {
        setStatus('Workflow running — generating your content…')
        startPolling(instId)
      } else {
        setError('Workflow started but no instance ID returned.')
        setView('form')
      }
    } catch (e) {
      setError(e.message || 'Failed to start workflow.')
      setView('form')
    }
  }

  const [showRaw, setShowRaw] = useState(false)

  const handleCopy = (text) => {
    const t = text || result?.content
    if (!t) return
    navigator.clipboard.writeText(t).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    })
  }

  const handleReset = () => { setView('form'); setResult(null); setInstance(null); setError(''); setShowRaw(false) }

  const handleManualFetch = async () => {
    if (!instanceId) return
    setStatus('Fetching result…')
    await fetchResult(instanceId)
  }

  return (
    <>
      <div onClick={view === 'generating' ? undefined : onClose}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 2000 }} />

      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: view === 'result' ? 700 : 580,
        maxHeight: '90vh', background: '#fff', borderRadius: 16,
        zIndex: 2001, display: 'flex', flexDirection: 'column',
        boxShadow: '0 24px 80px rgba(0,0,0,.22)', animation: 'scaleIn .18s ease',
        transition: 'width .3s ease',
      }}>

        {/* ── Header ── */}
        <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#F0F9FF', border: '1px solid #BAE6FD', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>
                {view === 'result' ? '✨' : '📝'}
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>
                  {view === 'form' ? 'Generate Content' : view === 'generating' ? 'Generating…' : 'Generated Content'}
                </div>
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 1 }}>
                  {view === 'form' ? 'Fill in the details — AI will generate your content' :
                   view === 'generating' ? statusMsg :
                   `Run ID: ${instanceId?.slice(0, 20) || '—'}`}
                </div>
              </div>
            </div>
            {view !== 'generating' && (
              <button onClick={onClose} style={{ padding: 7, borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', cursor: 'pointer', display: 'flex', color: '#6B7280' }}>
                <X size={14} />
              </button>
            )}
          </div>

          {/* Tab indicator when result is ready */}
          {view === 'result' && (
            <div style={{ display: 'flex', gap: 4, marginTop: 12 }}>
              {['Output'].map(t => (
                <span key={t} style={{ padding: '5px 14px', borderRadius: 20, background: '#0EA5E9', color: '#fff', fontSize: 12, fontWeight: 600 }}>
                  {t}
                </span>
              ))}
              <button
                onClick={handleReset}
                style={{ padding: '5px 14px', borderRadius: 20, background: '#F3F4F6', color: '#6B7280', fontSize: 12, fontWeight: 500, border: 'none', cursor: 'pointer' }}>
                ← New Request
              </button>
            </div>
          )}
        </div>

        {/* ── Body ── */}
        <div style={{ flex: 1, overflowY: 'auto' }}>

          {/* Form view */}
          {view === 'form' && (
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {CONTENT_GEN_FIELDS.map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{f.label}</span>
                    {f.required && <span style={{ color: '#0EA5E9', marginLeft: 3 }}>*</span>}
                  </label>
                  <div style={{ fontSize: 11.5, color: '#9CA3AF', marginBottom: 6 }}>{f.desc}</div>
                  {f.multiline ? (
                    <textarea value={form[f.key]} onChange={e => set(f.key, e.target.value)}
                      placeholder={f.placeholder} rows={3}
                      style={{ width: '100%', padding: '9px 12px', fontSize: 13, borderRadius: 8, border: `1.5px solid ${form[f.key].trim() ? '#0EA5E9' : '#E5E7EB'}`, fontFamily: 'inherit', outline: 'none', resize: 'vertical', boxSizing: 'border-box', lineHeight: 1.55, color: '#111827', transition: 'border-color .15s' }}
                      onFocus={e => e.target.style.borderColor = '#0EA5E9'}
                      onBlur={e => { e.target.style.borderColor = form[f.key].trim() ? '#0EA5E9' : '#E5E7EB' }} />
                  ) : (
                    <input autoFocus={f.key === 'topic'} value={form[f.key]}
                      onChange={e => set(f.key, e.target.value)}
                      placeholder={f.placeholder}
                      onKeyDown={e => e.key === 'Enter' && isValid && handleRun()}
                      style={{ width: '100%', padding: '9px 12px', fontSize: 13, borderRadius: 8, border: `1.5px solid ${form[f.key].trim() ? '#0EA5E9' : '#E5E7EB'}`, outline: 'none', boxSizing: 'border-box', color: '#111827', transition: 'border-color .15s' }}
                      onFocus={e => e.target.style.borderColor = '#0EA5E9'}
                      onBlur={e => { e.target.style.borderColor = form[f.key].trim() ? '#0EA5E9' : '#E5E7EB' }} />
                  )}
                </div>
              ))}
              {!isConfigured && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: '#D97706', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8, padding: '8px 12px' }}>
                  AI Kruise not configured — set env vars to run live.
                </div>
              )}
            </div>
          )}

          {/* Generating view */}
          {view === 'generating' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px', gap: 18, minHeight: 260 }}>
              <div style={{ position: 'relative', width: 72, height: 72 }}>
                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '4px solid #E0F2FE' }} />
                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '4px solid transparent', borderTopColor: '#0EA5E9', animation: 'spin .8s linear infinite' }} />
                <div style={{ position: 'absolute', inset: 10, borderRadius: '50%', background: '#F0F9FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>📝</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 6 }}>AI is generating your content</div>
                <div style={{ fontSize: 13, color: '#6B7280', maxWidth: 360, lineHeight: 1.55 }}>{statusMsg}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                {[form.topic && `📌 ${form.topic.slice(0, 28)}…`, form.brand_name && `🏢 ${form.brand_name}`, form.industry && `🏭 ${form.industry}`]
                  .filter(Boolean).map((chip, i) => (
                  <span key={i} style={{ fontSize: 11.5, background: '#F0F9FF', color: '#0EA5E9', padding: '3px 10px', borderRadius: 20, fontWeight: 500, border: '1px solid #BAE6FD' }}>{chip}</span>
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: '#9CA3AF' }}>Usually takes 30–90 seconds…</div>
              {/* Manual fetch — useful if workflow already completed in AI Kruise */}
              {instanceId && (
                <button
                  onClick={handleManualFetch}
                  style={{ marginTop: 4, padding: '7px 18px', borderRadius: 8, border: '1px solid #BAE6FD', background: '#F0F9FF', color: '#0EA5E9', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                  Already done? Fetch result now →
                </button>
              )}
            </div>
          )}

          {/* Result view */}
          {view === 'result' && result && (
            <div style={{ padding: '16px 24px' }}>
              {/* Toolbar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: .5, flex: 1 }}>
                  AI Generated Output
                </div>
                <button
                  onClick={() => setShowRaw(r => !r)}
                  style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #E5E7EB', background: showRaw ? '#F3F4F6' : '#fff', color: '#6B7280', fontSize: 11.5, fontWeight: 500, cursor: 'pointer' }}>
                  {showRaw ? 'Show Output' : 'Raw API Response'}
                </button>
                <button
                  onClick={() => handleCopy()}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 6, border: '1px solid #E5E7EB', background: copied ? '#ECFDF5' : '#fff', color: copied ? '#059669' : '#6B7280', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', transition: 'all .15s' }}>
                  {copied ? '✓ Copied!' : '📋 Copy'}
                </button>
              </div>

              {/* Main content */}
              <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 10, padding: '14px 16px', minHeight: 200, maxHeight: 440, overflowY: 'auto' }}>
                <pre style={{ margin: 0, fontFamily: 'inherit', fontSize: 13, color: '#111827', lineHeight: 1.7, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {showRaw
                    ? JSON.stringify(result.raw || {}, null, 2)
                    : result.content}
                </pre>
              </div>

              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#059669', display: 'inline-block' }} />
                <span style={{ fontSize: 11.5, color: '#9CA3AF' }}>Workflow completed · Run ID: {result.runId?.slice(0, 20)}</span>
                {result.runId && (
                  <button
                    onClick={() => handleCopy(result.runId)}
                    style={{ fontSize: 11, color: '#9CA3AF', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
                    copy ID
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div style={{ padding: '8px 24px', background: '#FEF2F2', color: '#DC2626', fontSize: 12, borderTop: '1px solid #FECACA', flexShrink: 0 }}>
            {error}
          </div>
        )}

        {/* Footer */}
        {view !== 'generating' && (
          <div style={{ padding: '14px 24px', borderTop: '1px solid #E5E7EB', display: 'flex', justifyContent: 'flex-end', gap: 10, background: '#FAFAFA', flexShrink: 0 }}>
            {view === 'form' ? (
              <>
                <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', color: '#374151', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button
                  disabled={!isValid || !isConfigured}
                  onClick={handleRun}
                  style={{ padding: '8px 22px', borderRadius: 8, border: 'none', background: !isValid || !isConfigured ? '#D1D5DB' : '#0EA5E9', color: '#fff', fontSize: 13, fontWeight: 600, cursor: !isValid || !isConfigured ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: isValid && isConfigured ? '0 1px 6px rgba(14,165,233,.35)' : 'none' }}>
                  <Play size={13} /> Generate Content
                </button>
              </>
            ) : (
              <>
                <button onClick={handleReset} style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', color: '#374151', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
                  Generate Another
                </button>
                <button onClick={onClose} style={{ padding: '8px 22px', borderRadius: 8, border: 'none', background: '#0EA5E9', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', boxShadow: '0 1px 6px rgba(14,165,233,.35)' }}>
                  Done
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}

// ── Lead Picker Modal ─────────────────────────────────────────────────────────
function LeadPickerModal({ leads, isConfigured, onClose, onSuccess }) {
  const [tab, setTab]             = useState('crm')      // 'crm' | 'upload'
  const [search, setSearch]       = useState('')
  const [selected, setSelected]   = useState(new Set())  // shared across both tabs
  const [running, setRunning]     = useState(false)
  const [runError, setRunError]   = useState('')
  // Upload state
  const [uploadedLeads, setUploadedLeads] = useState([])
  const [fileName, setFileName]           = useState('')
  const [parseError, setParseError]       = useState('')
  const [parsing, setParsing]             = useState(false)
  const [isDragging, setIsDragging]       = useState(false)
  const [detectedCols, setDetectedCols]   = useState(null)
  const fileInputRef = useRef(null)

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const toggle = (id) =>
    setSelected(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })

  const currentList = tab === 'crm'
    ? leads.filter(l => [l.name, l.company, l.title, l.industry].join(' ').toLowerCase().includes(search.toLowerCase()))
    : uploadedLeads.filter(l => [l.name, l.company, l.title, l.industry, l.email].join(' ').toLowerCase().includes(search.toLowerCase()))

  const allVisible  = currentList.length > 0 && currentList.every(l => selected.has(l.id))
  const someVisible = currentList.some(l => selected.has(l.id))
  const checkboxRef = useRef(null)

  useEffect(() => {
    if (checkboxRef.current) checkboxRef.current.indeterminate = someVisible && !allVisible
  }, [someVisible, allVisible])

  const toggleAll = () => {
    if (allVisible) setSelected(p => { const s = new Set(p); currentList.forEach(l => s.delete(l.id)); return s })
    else            setSelected(p => { const s = new Set(p); currentList.forEach(l => s.add(l.id)); return s })
  }

  // ── File parsing ─────────────────────────────────────────────────────────────
  const processFile = async (file) => {
    if (!file) return
    const MAX_MB = 10
    if (file.size > MAX_MB * 1024 * 1024) { setParseError(`File too large. Max ${MAX_MB}MB.`); return }
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['csv', 'xlsx', 'xls', 'xlsm'].includes(ext)) {
      setParseError('Unsupported file. Please upload CSV, XLSX, or XLS.'); return
    }
    setParsing(true); setParseError(''); setUploadedLeads([]); setFileName(file.name); setDetectedCols(null)
    try {
      let csvText = ''
      if (ext === 'csv') {
        csvText = await file.text()
      } else {
        const XLSX = await import('xlsx')
        const buf  = await file.arrayBuffer()
        const wb   = XLSX.read(buf, { type: 'buffer' })
        csvText    = XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]])
      }
      const { rows, headers, map } = parseCSVText(csvText)
      setUploadedLeads(rows)
      setDetectedCols({ headers, map })
      // Auto-select all parsed rows
      setSelected(prev => { const s = new Set(prev); rows.forEach(r => s.add(r.id)); return s })
      setTab('upload')
    } catch (e) {
      setParseError(e.message)
    } finally {
      setParsing(false)
    }
  }

  const clearUpload = () => {
    setUploadedLeads([]); setFileName(''); setParseError(''); setDetectedCols(null)
    setSelected(prev => {
      const s = new Set(prev)
      uploadedLeads.forEach(l => s.delete(l.id))
      return s
    })
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // ── Run ───────────────────────────────────────────────────────────────────────
  const handleRun = async () => {
    const pickedCRM      = leads.filter(l => selected.has(l.id))
    const pickedUploaded = uploadedLeads.filter(l => selected.has(l.id))
    if (!pickedCRM.length && !pickedUploaded.length) return

    setRunning(true); setRunError('')
    try {
      let savedUploaded = pickedUploaded

      // 1. Save uploaded leads to MongoDB (with dedup)
      if (pickedUploaded.length > 0) {
        const res = await fetch(`${API_BASE}/leads/bulk`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pickedUploaded.map(l => ({
            name: l.name, email: l.email, company: l.company,
            title: l.title, industry: l.industry, source: l.source || 'Upload',
            leadRef: l.leadRef || '',
          }))),
        })
        if (!res.ok) throw new Error(`Save failed: ${res.status}`)
        const result = await res.json()
        // Use the saved docs (they have proper _id + leadRef from MongoDB)
        savedUploaded = result.created.map(d => ({
          id:       d._id || d.id,
          _mid:     d._id || d.id,
          leadRef:  d.leadRef || '',
          name:     d.name || '',
          email:    d.email || '',
          company:  d.company || '',
          title:    d.title || '',
          industry: d.industry || '',
          source:   d.source || 'Upload',
        }))
        // Also include duplicates (already in DB, fetch their data from result)
        if (result.duplicates?.length) {
          setRunError(`Note: ${result.duplicates.length} duplicate email(s) skipped — already in CRM.`)
        }
      }

      // 2. Send all to AI Kruise
      const allToSend = [...pickedCRM, ...savedUploaded]
      if (allToSend.length > 0) await AiKruiseApi.startWorkflow(allToSend)
      onSuccess()
    } catch (e) {
      setRunError(e.message || 'Failed to start workflow.')
      setRunning(false)
    }
  }

  // ── Drag & drop ───────────────────────────────────────────────────────────────
  const onDrop = (e) => {
    e.preventDefault(); setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  const colLabel = (field) => field.replace('lead_', '').replace('_', ' ')

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 2000 }} />

      {/* Modal */}
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 700, maxHeight: '86vh', background: '#fff', borderRadius: 16,
        zIndex: 2001, display: 'flex', flexDirection: 'column',
        boxShadow: '0 24px 80px rgba(0,0,0,.22)',
        animation: 'scaleIn .18s ease',
      }}>

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div style={{ padding: '18px 24px 0', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Play size={15} color="#4F46E5" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Run Workflow</div>
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 1 }}>
                  Select from CRM contacts or upload a file — sent as a batch
                </div>
              </div>
            </div>
            <button onClick={onClose} style={{ padding: 7, borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', cursor: 'pointer', display: 'flex', color: '#6B7280' }}>
              <X size={14} />
            </button>
          </div>

          {/* ── Tab bar ──────────────────────────────────────────────────────── */}
          <div style={{ display: 'flex', gap: 0 }}>
            {[
              { k: 'crm',    label: 'CRM Contacts', count: leads.length },
              { k: 'upload', label: 'Upload File',  count: uploadedLeads.length },
            ].map(t => (
              <button key={t.k} onClick={() => setTab(t.k)} style={{
                padding: '9px 18px', fontSize: 13, fontWeight: tab === t.k ? 700 : 500,
                color: tab === t.k ? '#4F46E5' : '#6B7280', background: 'none', border: 'none',
                borderBottom: tab === t.k ? '2.5px solid #4F46E5' : '2.5px solid transparent',
                cursor: 'pointer', marginBottom: -1, transition: 'all .13s',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                {t.k === 'upload' && <Upload size={13} />}
                {t.label}
                {t.count > 0 && (
                  <span style={{ fontSize: 10.5, fontWeight: 700, background: tab === t.k ? '#EEF2FF' : '#F3F4F6', color: tab === t.k ? '#4F46E5' : '#9CA3AF', padding: '1px 7px', borderRadius: 20 }}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── CRM tab: search + select-all bar ─────────────────────────────── */}
        {tab === 'crm' && (
          <div style={{ flexShrink: 0 }}>
            <div style={{ padding: '12px 24px 10px' }}>
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', pointerEvents: 'none' }} />
                <input autoFocus value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search by name, company or industry…"
                  style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: 8, border: '1.5px solid #E5E7EB', fontSize: 12.5, outline: 'none', color: '#111827', boxSizing: 'border-box', transition: 'border-color .15s' }}
                  onFocus={e => e.target.style.borderColor = '#4F46E5'}
                  onBlur={e => e.target.style.borderColor = '#E5E7EB'} />
              </div>
            </div>
            <div style={{ padding: '8px 24px', borderBottom: '1px solid #F3F4F6', background: '#F9FAFB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', userSelect: 'none' }}>
                <input type="checkbox" ref={checkboxRef} checked={allVisible} onChange={toggleAll}
                  style={{ width: 15, height: 15, accentColor: '#4F46E5', cursor: 'pointer' }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#374151' }}>Select all visible ({currentList.length})</span>
              </label>
              {selected.size > 0 && (
                <span style={{ fontSize: 11.5, color: '#4F46E5', fontWeight: 700, background: '#EEF2FF', padding: '2px 10px', borderRadius: 20 }}>
                  {selected.size} selected
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── Upload tab: file zone + column detection ──────────────────────── */}
        {tab === 'upload' && (
          <div style={{ padding: '16px 24px', borderBottom: '1px solid #F3F4F6', flexShrink: 0 }}>
            {!fileName ? (
              /* Drop zone */
              <div
                onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${isDragging ? '#4F46E5' : '#D1D5DB'}`,
                  borderRadius: 12, padding: '28px 20px', textAlign: 'center',
                  background: isDragging ? '#EEF2FF' : '#FAFAFA',
                  cursor: 'pointer', transition: 'all .15s',
                }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: isDragging ? '#EEF2FF' : '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                  <Upload size={22} color={isDragging ? '#4F46E5' : '#9CA3AF'} />
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: isDragging ? '#4F46E5' : '#374151', marginBottom: 4 }}>
                  {isDragging ? 'Drop your file here' : 'Drag & drop or click to upload'}
                </div>
                <div style={{ fontSize: 12, color: '#9CA3AF', marginBottom: 12 }}>
                  Supports CSV, XLSX, XLS · Max 10 MB
                </div>
                <button
                  onClick={e => { e.stopPropagation(); downloadTemplate() }}
                  style={{ fontSize: 11.5, color: '#4F46E5', background: 'none', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'underline' }}>
                  <Download size={11} /> Download CSV template
                </button>
                <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls,.xlsm" style={{ display: 'none' }}
                  onChange={e => { const f = e.target.files[0]; if (f) processFile(f) }} />
              </div>
            ) : (
              /* File loaded: show info + column map */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {/* File pill */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 10, padding: '10px 14px' }}>
                  <FileSpreadsheet size={18} color="#059669" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fileName}</div>
                    <div style={{ fontSize: 11.5, color: '#059669' }}>
                      {uploadedLeads.length} lead{uploadedLeads.length !== 1 ? 's' : ''} parsed successfully
                    </div>
                  </div>
                  <button onClick={clearUpload} style={{ padding: 5, borderRadius: 6, border: 'none', background: 'transparent', cursor: 'pointer', color: '#6B7280', display: 'flex' }}>
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Column detection badges */}
                {detectedCols && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {Object.entries(FIELD_ALIASES).map(([field]) => {
                      const found = detectedCols.map[field] !== undefined
                      return (
                        <span key={field} style={{
                          fontSize: 10.5, fontWeight: 600, padding: '3px 9px', borderRadius: 20,
                          color: found ? '#059669' : '#9CA3AF',
                          background: found ? '#ECFDF5' : '#F9FAFB',
                          border: `1px solid ${found ? '#A7F3D0' : '#E5E7EB'}`,
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                        }}>
                          {found ? <CheckCircle2 size={10} /> : <AlertTriangle size={10} />}
                          {colLabel(field)}
                        </span>
                      )
                    })}
                  </div>
                )}

                {/* Search for uploaded leads */}
                <div style={{ position: 'relative' }}>
                  <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', pointerEvents: 'none' }} />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Filter uploaded leads…"
                    style={{ width: '100%', padding: '7px 10px 7px 30px', borderRadius: 8, border: '1.5px solid #E5E7EB', fontSize: 12.5, outline: 'none', boxSizing: 'border-box', transition: 'border-color .15s' }}
                    onFocus={e => e.target.style.borderColor = '#4F46E5'}
                    onBlur={e => e.target.style.borderColor = '#E5E7EB'} />
                </div>

                {/* Upload select-all bar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 2 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', userSelect: 'none' }}>
                    <input type="checkbox" ref={checkboxRef} checked={allVisible} onChange={toggleAll}
                      style={{ width: 15, height: 15, accentColor: '#4F46E5', cursor: 'pointer' }} />
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: '#374151' }}>Select all ({currentList.length})</span>
                  </label>
                  {selected.size > 0 && (
                    <span style={{ fontSize: 11.5, color: '#4F46E5', fontWeight: 700, background: '#EEF2FF', padding: '2px 10px', borderRadius: 20 }}>
                      {selected.size} selected
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Parse error */}
            {parseError && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: '#DC2626', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '8px 12px' }}>
                <AlertTriangle size={13} /> {parseError}
              </div>
            )}
            {parsing && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#6B7280' }}>
                <span style={{ width: 14, height: 14, border: '2px solid #E5E7EB', borderTopColor: '#4F46E5', borderRadius: '50%', display: 'inline-block', animation: 'spin .7s linear infinite' }} />
                Parsing file…
              </div>
            )}
          </div>
        )}

        {/* ── Lead list ──────────────────────────────────────────────────────── */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {tab === 'upload' && !fileName ? null
          : currentList.length === 0 ? (
            <div style={{ padding: '36px 24px', textAlign: 'center', color: '#9CA3AF' }}>
              <Users size={26} style={{ marginBottom: 10, opacity: .35 }} />
              <div style={{ fontSize: 13 }}>
                {tab === 'upload' ? 'No leads from file match your filter.' : 'No leads match your search.'}
              </div>
            </div>
          ) : currentList.map(l => (
            <LeadRow key={l.id} lead={l} selected={selected} onToggle={toggle} isUploaded={!!l._isUploaded} />
          ))}
        </div>

        {/* Run error */}
        {runError && (
          <div style={{ padding: '8px 24px', background: '#FEF2F2', color: '#DC2626', fontSize: 12, borderTop: '1px solid #FECACA', flexShrink: 0 }}>
            {runError}
          </div>
        )}

        {/* ── Footer ─────────────────────────────────────────────────────────── */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: 10, background: '#FAFAFA', flexShrink: 0 }}>
          {!isConfigured && (
            <span style={{ fontSize: 11.5, color: '#D97706' }}>AI Kruise not configured — set env vars.</span>
          )}
          <div style={{ flex: 1 }}>
            {selected.size > 0 && (
              <span style={{ fontSize: 12, color: '#6B7280' }}>
                <strong style={{ color: '#111827' }}>{selected.size}</strong> lead{selected.size > 1 ? 's' : ''} selected
                {leads.filter(l => selected.has(l.id)).length > 0 && uploadedLeads.filter(l => selected.has(l.id)).length > 0 && (
                  <span style={{ color: '#9CA3AF' }}> · {leads.filter(l => selected.has(l.id)).length} CRM + {uploadedLeads.filter(l => selected.has(l.id)).length} uploaded</span>
                )}
              </span>
            )}
          </div>
          <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', color: '#374151', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
            Cancel
          </button>
          <button
            disabled={selected.size === 0 || running || !isConfigured}
            onClick={handleRun}
            style={{
              padding: '8px 22px', borderRadius: 8, border: 'none',
              background: selected.size === 0 || !isConfigured ? '#D1D5DB' : '#4F46E5',
              color: '#fff', fontSize: 13, fontWeight: 600,
              cursor: selected.size === 0 || running || !isConfigured ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', gap: 7,
              boxShadow: selected.size > 0 && isConfigured ? '0 1px 6px rgba(79,70,229,.35)' : 'none',
            }}>
            {running
              ? <><span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin .7s linear infinite' }} /> Starting…</>
              : <><Play size={13} /> {selected.size > 0 ? `Run for ${selected.size} lead${selected.size > 1 ? 's' : ''}` : 'Select leads'}</>
            }
          </button>
        </div>
      </div>
    </>
  )
}

// ── Flows tab ─────────────────────────────────────────────────────────────────
function FlowsTab({ leads, execState, onRunBatch, onUpdate, onEnrich, onAdd, apiKey }) {
  const [showDashboard, setShowDashboard]             = useState(false)
  const [dashboardConfig, setDashboardConfig]         = useState({})   // { workflowId, workflowTitle }
  const [showLeadPickerModal, setShowLeadPickerModal] = useState(false)
  const [showContentGenModal, setShowContentGenModal] = useState(false)

  const openDashboard = (cfg = {}) => { setDashboardConfig(cfg); setShowDashboard(true) }
  const isConfigured = Boolean(
    import.meta.env.VITE_AIKRUISE_WORKFLOW_ID && import.meta.env.VITE_AIKRUISE_JWT &&
    !import.meta.env.VITE_AIKRUISE_WORKFLOW_ID.startsWith('REPLACE')
  )

  const runnable  = leads.filter(l => !['won', 'disqualified'].includes(l.stage))
  const processed = runnable.filter(l => l.icp_txt).length
  const emailed   = runnable.filter(l => l.email_draft_txt).length
  const liveCount = Object.values(execState).filter(es => es.running).length

  const C_LOCAL = { text: '#111827', muted: '#6B7280', border: '#E5E7EB', bg: '#F9FAFB', primary: '#4F46E5' }

  return (
    <div style={{ padding: '28px 32px', overflowY: 'auto', flex: 1 }}>
      {showLeadPickerModal && (
        <LeadPickerModal
          leads={runnable}
          isConfigured={isConfigured}
          onClose={() => setShowLeadPickerModal(false)}
          onSuccess={() => { setShowLeadPickerModal(false); openDashboard() }}
        />
      )}
      {showContentGenModal && (
        <ContentGenModal
          leads={runnable}
          isConfigured={isConfigured}
          onClose={() => setShowContentGenModal(false)}
          onSuccess={() => { setShowContentGenModal(false); openDashboard({ workflowId: import.meta.env.VITE_AIKRUISE_CONTENTGEN_WORKFLOW_ID, workflowTitle: 'Content Generation' }) }}
        />
      )}
      {showDashboard && (
        <WorkflowDashboard
          onClose={() => { setShowDashboard(false); setDashboardConfig({}) }}
          workflowId={dashboardConfig.workflowId || null}
          workflowTitle={dashboardConfig.workflowTitle || 'Keehoo Lead-to-Email AI Workflow'}
        />
      )}
      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 28 }}>
        {[
          { label: 'Active Flows',     value: WORKFLOW_FLOWS.filter(f => f.active).length, color: '#4F46E5' },
          { label: 'Leads Processed',  value: processed,   color: '#2563EB' },
          { label: 'Emails Generated', value: emailed,     color: '#F59E0B' },
          { label: 'Needs Review',     value: liveCount,   color: '#EF4444' },
        ].map(k => (
          <div key={k.label} style={{ background: '#fff', border: `1px solid ${C_LOCAL.border}`, borderRadius: 12, padding: '18px 20px', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C_LOCAL.muted, textTransform: 'uppercase', letterSpacing: .6, marginBottom: 8 }}>{k.label}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: k.color, lineHeight: 1 }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Flow cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
        {WORKFLOW_FLOWS.map(flow => {
          const cardBorder = flow.active ? `1px solid ${flow.color}30` : `1px solid ${C_LOCAL.border}`
          const cardShadow = flow.active ? '0 2px 12px rgba(0,0,0,.08)' : '0 1px 3px rgba(0,0,0,.06)'
          const cardBorderTop = flow.active ? `3px solid ${flow.color}` : cardBorder
          return (
            <div key={flow.id} style={{
            background: '#fff',
            border: cardBorder,
            borderTop: cardBorderTop,
            borderRadius: 14,
            padding: '18px 20px',
            boxShadow: cardShadow,
            display: 'flex', flexDirection: 'column', gap: 12,
            transition: 'box-shadow .15s, transform .15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,.1)'; e.currentTarget.style.transform = 'translateY(-1px)' }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = cardShadow; e.currentTarget.style.transform = 'translateY(0)' }}>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: flow.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: `1px solid ${flow.color}20` }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={flow.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: C_LOCAL.text, lineHeight: 1.3 }}>{flow.name}</div>
                <div style={{ marginTop: 5 }}>
                  {flow.active ? (
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#059669', background: '#ECFDF5', padding: '2px 8px', borderRadius: 20, display: 'inline-flex', alignItems: 'center', gap: 4, border: '1px solid #A7F3D028' }}>
                      <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#059669', animation: 'pulse-dot 1.5s ease infinite' }} />
                      Active
                    </span>
                  ) : (
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#9CA3AF', background: '#F3F4F6', padding: '2px 8px', borderRadius: 20, display: 'inline-block' }}>
                      Draft
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div style={{ fontSize: 12.5, color: C_LOCAL.muted, lineHeight: 1.55 }}>{flow.desc}</div>

            {/* Step flow pills with arrows */}
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
              {flow.steps.map((s, i) => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: flow.color, background: flow.bg, padding: '3px 9px', borderRadius: 6, border: `1px solid ${flow.color}20`, whiteSpace: 'nowrap' }}>{s}</span>
                  {i < flow.steps.length - 1 && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                  )}
                </div>
              ))}
            </div>

            {/* Action buttons */}
            {flow.id === 'lead_to_email' && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <button
                  onClick={() => setShowLeadPickerModal(true)}
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: flow.color, color: '#fff', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, boxShadow: `0 1px 4px ${flow.color}40` }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '.88'}
                  onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  Run now
                </button>
                <button
                  onClick={() => openDashboard()}
                  style={{ padding: '8px 14px', borderRadius: 8, border: `1.5px solid ${flow.color}`, background: 'transparent', color: flow.color, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                  onMouseEnter={e => e.currentTarget.style.background = flow.bg}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  History
                </button>
                <button onClick={() => {}}
                  style={{ padding: '8px 14px', borderRadius: 8, border: `1px solid ${C_LOCAL.border}`, background: '#fff', color: C_LOCAL.muted, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#F9FAFB'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                  Configure
                </button>
              </div>
            )}
            {flow.id === 'content_gen' && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <button
                  onClick={() => setShowContentGenModal(true)}
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: flow.color, color: '#fff', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, boxShadow: `0 1px 4px ${flow.color}40` }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '.88'}
                  onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  Run now
                </button>
                <button
                  onClick={() => openDashboard({ workflowId: import.meta.env.VITE_AIKRUISE_CONTENTGEN_WORKFLOW_ID, workflowTitle: 'Content Generation' })}
                  style={{ padding: '8px 14px', borderRadius: 8, border: `1.5px solid ${flow.color}`, background: 'transparent', color: flow.color, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                  onMouseEnter={e => e.currentTarget.style.background = flow.bg}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  History
                </button>
              </div>
            )}
            {flow.id !== 'lead_to_email' && flow.id !== 'content_gen' && (
              <div style={{ marginTop: 4 }}>
                <button onClick={() => {}} style={{ padding: '7px 14px', borderRadius: 8, border: `1px solid ${C_LOCAL.border}`, background: '#fff', color: '#9CA3AF', fontSize: 12, fontWeight: 500, cursor: 'not-allowed', opacity: .7 }}>
                  Coming Soon
                </button>
              </div>
            )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function AutomationPage({ leads, execState, onRunBatch, onUpdate, onEnrich, onAdd, apiKey }) {
  const [pipelineTab, setPipelineTab] = useState('flows')

  const runnable  = leads.filter(l => !['won', 'disqualified'].includes(l.stage))
  const completed = runnable.filter(l => l.icp_txt && l.news_txt && l.email_draft_txt).length
  const liveCount = Object.values(execState).filter(es => es.running).length

  const TABS = [
    { key: 'flows',    label: 'Flows'         },
    { key: 'executor', label: 'Step Executor'  },
    { key: 'manual',   label: 'Manual Flow'    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── Page header ────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '10px 28px 0', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0, letterSpacing: '-.01em' }}>
              Workflow
            </h1>
            <p style={{ fontSize: 12, color: '#6B7280', margin: '2px 0 0' }}>
              Configure and run AI-powered sales workflows
            </p>
          </div>
          {/* Stat chips */}
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { value: runnable.length, label: 'Total leads', color: '#111827' },
              { value: liveCount,       label: 'Running now', color: '#2563EB' },
              { value: completed,       label: 'Completed',   color: '#059669' },
            ].map(chip => (
              <div key={chip.label} style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 8, padding: '6px 14px', textAlign: 'center', minWidth: 72 }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: chip.color, lineHeight: 1 }}>{chip.value}</div>
                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2, whiteSpace: 'nowrap' }}>{chip.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Tab bar ─────────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', gap: 2, marginBottom: -1 }}>
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setPipelineTab(tab.key)}
              style={{
                padding: '9px 18px', fontSize: 13,
                fontWeight: pipelineTab === tab.key ? 600 : 500,
                border: 'none', background: 'none', cursor: 'pointer',
                borderBottom: pipelineTab === tab.key ? '2px solid #2563EB' : '2px solid transparent',
                color: pipelineTab === tab.key ? '#2563EB' : '#6B7280',
                transition: 'color .15s',
              }}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {pipelineTab === 'flows' && (
          <FlowsTab leads={leads} execState={execState} onRunBatch={onRunBatch} onUpdate={onUpdate} onEnrich={onEnrich} onAdd={onAdd} apiKey={apiKey} />
        )}
        {pipelineTab === 'executor' && (
          <StepExecutorPage leads={leads} execState={execState} onRunBatch={onRunBatch} onUpdate={onUpdate} onEnrich={onEnrich} onAdd={onAdd} apiKey={apiKey} />
        )}
        {pipelineTab === 'manual' && (
          <ManualWorkflowPage leads={leads} onUpdate={onUpdate} />
        )}
      </div>
    </div>
  )
}
