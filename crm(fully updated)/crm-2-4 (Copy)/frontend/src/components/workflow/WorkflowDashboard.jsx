import { useState, useEffect, useCallback } from 'react'
import { X, Play, RefreshCw, CheckCircle, Clock, ChevronDown, ChevronRight, User, Zap, AlertCircle, Mail, Copy, Check } from 'lucide-react'
import { C } from '../../lib/constants'
import { AiKruiseApi } from '../../api/AiKruise.api'
import { LeadsApi } from '../../api/Leads.api'

// ── Status metadata ───────────────────────────────────────────────────────────
const STATUS_META = {
  pending:   { color: '#9CA3AF', bg: '#F9FAFB', label: 'Pending'   },
  running:   { color: '#2563EB', bg: '#EFF6FF', label: 'Running'   },
  completed: { color: '#059669', bg: '#ECFDF5', label: 'Completed' },
  approved:  { color: '#059669', bg: '#ECFDF5', label: 'Approved'  },
  rejected:  { color: '#DC2626', bg: '#FEE2E2', label: 'Rejected'  },
  failed:    { color: '#DC2626', bg: '#FEE2E2', label: 'Failed'    },
  hold:      { color: '#D97706', bg: '#FFFBEB', label: 'On Hold'   },
  skipped:   { color: '#9CA3AF', bg: '#F9FAFB', label: 'Skipped'   },
  paused:    { color: '#D97706', bg: '#FFFBEB', label: 'Paused'    },
}

// ── Business-friendly step type labels ────────────────────────────────────────
const STEP_TYPE_META = {
  start:      { label: 'Trigger',     color: '#4F46E5', bg: '#EEF2FF' },
  end:        { label: 'Complete',    color: '#059669', bg: '#ECFDF5' },
  group:      { label: 'Automation',  color: '#0891B2', bg: '#ECFEFF' },
  human_task: { label: 'Approval',    color: '#DB2777', bg: '#FDF2F8' },
  hitl:       { label: 'Approval',    color: '#DB2777', bg: '#FDF2F8' },
  agent:      { label: 'AI Agent',    color: '#7C3AED', bg: '#EDE9FE' },
  tool:       { label: 'Integration', color: '#D97706', bg: '#FFFBEB' },
  standard:   { label: 'Action',      color: '#6366F1', bg: '#EEF2FF' },
}

// ── Business-friendly overrides for technical step names ─────────────────────
const STEP_NAME_MAP = {
  'loop over items':               'Process Each Lead',
  'receive crm contacts':          'Sync CRM Contacts',
  'reviews lead':                  'Qualify Lead',
  'generated personalized email':  'Draft Outreach Email',
  'email sent and updated crm':    'Send Email & Update Record',
}

const businessLabel = (label = '') =>
  STEP_NAME_MAP[(label || '').toLowerCase().trim()] || label

const ACTIVE_STATUSES = ['running', 'paused', 'waiting', 'waiting_for_input']

// ── Shared atoms ──────────────────────────────────────────────────────────────
function StatusPill({ status }) {
  const m = STATUS_META[status?.toLowerCase()] || STATUS_META.pending
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20,
      color: m.color, background: m.bg, whiteSpace: 'nowrap',
      border: `1px solid ${m.color}28`,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: m.color, flexShrink: 0 }} />
      {m.label}
    </span>
  )
}

function TypeBadge({ type }) {
  const key = (type || '').toLowerCase()
  const meta = STEP_TYPE_META[key] || { label: type || 'Step', color: '#6B7280', bg: '#F3F4F6' }
  return (
    <span style={{
      fontSize: 10.5, fontWeight: 600, color: meta.color, background: meta.bg,
      padding: '2px 8px', borderRadius: 6, whiteSpace: 'nowrap',
    }}>
      {meta.label}
    </span>
  )
}

function Spinner({ size = 18, color = C.primary }) {
  return (
    <span style={{
      width: size, height: size,
      border: `2.5px solid ${C.borderLight}`, borderTopColor: color,
      borderRadius: '50%', display: 'inline-block',
      animation: 'spin .8s linear infinite', flexShrink: 0,
    }} />
  )
}

// ── Progress bar ──────────────────────────────────────────────────────────────
function ProgressBar({ pct, label }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: C.muted, marginBottom: 6 }}>
        <span>{label || 'Progress'}</span>
        <span style={{ fontWeight: 700 }}>{pct ?? 0}%</span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: '#E5E7EB', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct ?? 0}%`, borderRadius: 99,
          background: 'linear-gradient(90deg, #4F46E5, #7C3AED)',
          transition: 'width .4s ease',
        }} />
      </div>
    </div>
  )
}

// ── Vertical timeline step row (Pipeline tab) ─────────────────────────────────
function TimelineStepRow({ step, index, isLast }) {
  const [open, setOpen] = useState(false)
  const status = step.status || 'pending'
  const meta   = STATUS_META[status.toLowerCase()] || STATUS_META.pending
  const isRunning = status === 'running'

  return (
    <div style={{ display: 'flex', gap: 14 }}>
      {/* Left: numbered circle + connector line */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, width: 32 }}>
        <div style={{
          width: 32, height: 32, borderRadius: '50%',
          background: meta.bg, border: `2px solid ${meta.color}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 12, fontWeight: 700, color: meta.color, flexShrink: 0,
        }}>
          {isRunning ? <Spinner size={14} color={meta.color} /> : index + 1}
        </div>
        {!isLast && (
          <div style={{ width: 2, flex: 1, background: '#E5E7EB', minHeight: 20, marginTop: 4, marginBottom: 4 }} />
        )}
      </div>

      {/* Right: step content */}
      <div style={{ flex: 1, paddingBottom: isLast ? 4 : 20, minWidth: 0 }}>
        <div
          style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, cursor: step.outcome ? 'pointer' : 'default' }}
          onClick={() => step.outcome && setOpen(o => !o)}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: C.text }}>{businessLabel(step.label)}</span>
              {step.outcome && (
                <span style={{ color: C.muted }}>{open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <TypeBadge type={step.type} />
              {step.comment && (
                <span style={{ fontSize: 11, color: C.muted }}>· {step.comment}</span>
              )}
            </div>
          </div>
          <StatusPill status={status} />
        </div>
        {open && step.outcome && (
          <div style={{ marginTop: 8, background: '#F9FAFB', borderRadius: 8, border: '1px solid #E5E7EB', padding: '10px 12px' }}>
            <pre style={{ fontSize: 11.5, color: C.sub, lineHeight: 1.7, whiteSpace: 'pre-wrap', margin: 0, fontFamily: 'inherit', maxHeight: 160, overflowY: 'auto' }}>
              {typeof step.outcome === 'string' ? step.outcome : JSON.stringify(step.outcome, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Run detail step row (compact, inside the run detail panel) ────────────────
function RunStepRow({ step, index }) {
  const [open, setOpen] = useState(false)
  const status = step.status || 'pending'
  const meta   = STATUS_META[status.toLowerCase()] || STATUS_META.pending
  const isRunning = status === 'running'

  return (
    <>
      <tr
        onClick={() => step.outcome && setOpen(o => !o)}
        style={{ borderBottom: `1px solid ${C.borderLight}`, cursor: step.outcome ? 'pointer' : 'default' }}
        onMouseEnter={e => e.currentTarget.style.background = '#F9FAFB'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
        <td style={{ padding: '10px 14px', fontSize: 12, color: C.muted, width: 32 }}>{index + 1}.</td>
        <td style={{ padding: '10px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{businessLabel(step.label)}</span>
            {isRunning && <Spinner size={11} color={meta.color} />}
            {step.outcome && (
              <span style={{ color: C.muted, marginLeft: 2 }}>{open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
            )}
          </div>
        </td>
        <td style={{ padding: '10px 14px' }}><TypeBadge type={step.type} /></td>
        <td style={{ padding: '10px 14px' }}><StatusPill status={status} /></td>
        <td style={{ padding: '10px 14px', fontSize: 12, color: C.muted }}>
          {step.comment ? <span title={step.comment} style={{ cursor: 'help' }}>💬</span> : '—'}
        </td>
      </tr>
      {open && step.outcome && (
        <tr style={{ background: '#F9FAFB' }}>
          <td colSpan={5} style={{ padding: '0 14px 12px 44px' }}>
            <pre style={{ fontSize: 11.5, color: C.sub, lineHeight: 1.7, whiteSpace: 'pre-wrap', margin: 0, fontFamily: 'inherit', maxHeight: 180, overflowY: 'auto' }}>
              {typeof step.outcome === 'string' ? step.outcome : JSON.stringify(step.outcome, null, 2)}
            </pre>
          </td>
        </tr>
      )}
    </>
  )
}

// ── Extract enriched leads from the task payload ──────────────────────────────
// The real enriched data lives in summary_data.enriched_leads (set by AI Kruise)
function extractEnrichedLeads(payload = {}) {
  const sd = payload.summary_data || {}
  if (Array.isArray(sd.enriched_leads) && sd.enriched_leads.length > 0)
    return sd.enriched_leads
  if (Array.isArray(payload.enriched_leads) && payload.enriched_leads.length > 0)
    return payload.enriched_leads
  // Fallback: plain leads list (no enrichment data yet)
  const plain =
    sd.leads || sd.inputs?.leads ||
    payload.leads || payload.inputs?.leads || []
  return Array.isArray(plain) ? plain : []
}

// ── Normalise the agent enrichment block (field names vary across runs) ────────
function normaliseAgent(agent = {}) {
  return {
    score:      agent.score ?? agent.lead_score ?? null,
    icpFit:     agent.is_ICP_fit ?? agent.ICP_fit ?? agent.icp_fit ?? null,
    recommendation: agent.outreach_recommendation || '',
    context:    agent.company_context || '',
    reasoning:  agent.reasoning || '',
  }
}

const RECOMMENDATION_META = {
  high_priority: { label: 'High Priority', bg: '#ECFDF5', color: '#059669', border: '#6EE7B7' },
  follow_up:     { label: 'Follow Up',     bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' },
  nurture:       { label: 'Nurture',       bg: '#FFFBEB', color: '#D97706', border: '#FDE68A' },
  disqualify:    { label: 'Disqualify',    bg: '#FEF2F2', color: '#DC2626', border: '#FECACA' },
}

// ── Single enriched lead card ─────────────────────────────────────────────────
function EnrichedLeadCard({ lead }) {
  const [open, setOpen] = useState(false)

  const agent    = normaliseAgent(lead.lead_data_enrichment_agent || {})
  const name     = lead.lead_name    || lead.name    || lead.lead_ref || '—'
  const title    = lead.lead_title   || lead.title   || ''
  const company  = lead.lead_company || lead.company || ''
  const email    = lead.lead_email   || lead.email   || ''
  const industry = lead.lead_industry || lead.industry || ''
  const source   = lead.lead_source  || lead.source  || ''
  const ref      = lead.lead_ref     || lead.leadRef || ''

  const { score, icpFit, recommendation, context, reasoning } = agent
  const hasEnrichment = score !== null || icpFit !== null || reasoning

  const scoreColor = score == null ? '#9CA3AF'
    : score >= 75 ? '#059669' : score >= 50 ? '#D97706' : '#DC2626'

  const recMeta = RECOMMENDATION_META[recommendation] || null
  const initials = name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'

  return (
    <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 10, overflow: 'hidden', marginBottom: 8, boxShadow: '0 1px 3px rgba(0,0,0,.04)' }}>

      {/* ── Row ── */}
      <div
        onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', cursor: 'pointer', transition: 'background .1s' }}
        onMouseEnter={e => e.currentTarget.style.background = '#F9FAFB'}
        onMouseLeave={e => e.currentTarget.style.background = '#fff'}>

        {/* Avatar */}
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12.5, fontWeight: 700, color: '#4F46E5', flexShrink: 0 }}>
          {initials}
        </div>

        {/* Name + subtitle */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
          <div style={{ fontSize: 11.5, color: '#6B7280', marginTop: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {title}{title && company ? ' · ' : ''}{company}
          </div>
        </div>

        {/* Right badges */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
          {ref && <span style={{ fontSize: 9.5, color: '#9CA3AF', fontFamily: 'monospace' }}>{ref}</span>}
          {industry && (
            <span style={{ fontSize: 10.5, background: '#ECFEFF', color: '#0891B2', padding: '2px 8px', borderRadius: 6, fontWeight: 600 }}>{industry}</span>
          )}
          {icpFit != null && (
            <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: icpFit ? '#ECFDF5' : '#FEF2F2', color: icpFit ? '#059669' : '#DC2626' }}>
              ICP: {icpFit ? 'Yes' : 'No'}
            </span>
          )}
          {recMeta && (
            <span style={{ fontSize: 10.5, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: recMeta.bg, color: recMeta.color, border: `1px solid ${recMeta.border}` }}>
              {recMeta.label}
            </span>
          )}
          {/* AI Score badge — always shown */}
          <div style={{ border: `2px solid ${scoreColor}`, borderRadius: 8, padding: '2px 10px', textAlign: 'center', background: scoreColor + '12', minWidth: 52 }}>
            <div style={{ fontSize: 8, fontWeight: 700, color: scoreColor, textTransform: 'uppercase', letterSpacing: .4 }}>AI Score</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: scoreColor, lineHeight: 1.1 }}>{score ?? '—'}</div>
          </div>
          <span style={{ color: '#9CA3AF' }}>{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</span>
        </div>
      </div>

      {/* ── Expanded detail ── */}
      {open && (
        <div style={{ borderTop: '1px solid #F3F4F6', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>

          {/* Identity grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 20px' }}>
            {[
              { label: 'Email',    value: email   },
              { label: 'Source',   value: source  },
              { label: 'Industry', value: industry },
              { label: 'Lead Ref', value: ref     },
            ].filter(f => f.value).map(f => (
              <div key={f.label}>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5, marginBottom: 2 }}>{f.label}</div>
                <div style={{ fontSize: 12.5, color: '#374151', fontWeight: 500 }}>{f.value}</div>
              </div>
            ))}
          </div>

          {!hasEnrichment && (
            <div style={{ fontSize: 12.5, color: '#9CA3AF', fontStyle: 'italic' }}>No AI enrichment data for this lead.</div>
          )}

          {/* Company context */}
          {context && (
            <div>
              <div style={{ fontSize: 9.5, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5, marginBottom: 5 }}>Company Context</div>
              <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.65, background: '#F5F3FF', borderRadius: 8, padding: '10px 12px', border: '1px solid #DDD6FE' }}>
                {context}
              </div>
            </div>
          )}

          {/* AI Reasoning */}
          {reasoning && (
            <div>
              <div style={{ fontSize: 9.5, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5, marginBottom: 5 }}>AI Reasoning</div>
              <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, background: '#F9FAFB', borderRadius: 8, padding: '10px 12px', border: '1px solid #E5E7EB' }}>
                {reasoning}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Human task approval card ──────────────────────────────────────────────────
function HumanTaskCard({ task, onDecision, deciding }) {
  const [comment, setComment] = useState('')

  const payload    = task.task_payload || {}
  const allowed    = payload.allowed_decisions || ['approve', 'reject']
  const labels     = payload.decision_labels  || {}
  const label      = (d) => labels[d] || (d.charAt(0).toUpperCase() + d.slice(1))
  const btnColor   = { approve: '#059669', reject: '#DC2626' }

  const enrichedLeads = extractEnrichedLeads(payload)
  const leadCount     = enrichedLeads.length

  // Summary stats from enrichment data
  const scored   = enrichedLeads.filter(l => normaliseAgent(l.lead_data_enrichment_agent).score != null)
  const avgScore = scored.length
    ? Math.round(scored.reduce((s, l) => s + normaliseAgent(l.lead_data_enrichment_agent).score, 0) / scored.length)
    : null
  const highPriority = enrichedLeads.filter(l => normaliseAgent(l.lead_data_enrichment_agent).recommendation === 'high_priority').length
  const icpMatched   = enrichedLeads.filter(l => normaliseAgent(l.lead_data_enrichment_agent).icpFit === true).length

  return (
    <div style={{ border: '1px solid #E5E7EB', borderRadius: 14, background: '#fff', marginBottom: 16, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,.06)' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 18px', borderBottom: '1px solid #F3F4F6', background: '#FAFAFA' }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <User size={16} color="#D97706" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: '#111827' }}>{task.title || 'Awaiting Approval'}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#D97706', background: '#FEF3C7', padding: '1px 8px', borderRadius: 20 }}>Awaiting Approval</span>
            {task.workflow_name && <span style={{ fontSize: 11, color: '#9CA3AF' }}>{task.workflow_name}</span>}
          </div>
        </div>
        {task.created_at && (
          <span style={{ fontSize: 11, color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
            <Clock size={10} /> {new Date(task.created_at).toLocaleString()}
          </span>
        )}
      </div>

      <div style={{ padding: '16px 18px' }}>

        {/* ── Instruction ── */}
        {payload.message && (
          <div style={{ fontSize: 13, color: '#374151', lineHeight: 1.6, marginBottom: 16, padding: '10px 14px', background: '#F9FAFB', borderRadius: 8, border: '1px solid #E5E7EB' }}>
            {payload.message}
          </div>
        )}

        {/* ── Summary stat pills ── */}
        {leadCount > 0 && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            <div style={{ padding: '6px 14px', background: '#EEF2FF', borderRadius: 8, border: '1px solid #C7D2FE' }}>
              <div style={{ fontSize: 9.5, fontWeight: 700, color: '#4F46E5', textTransform: 'uppercase', letterSpacing: .5 }}>Total Leads</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#4F46E5', lineHeight: 1.2 }}>{leadCount}</div>
            </div>
            {avgScore != null && (
              <div style={{ padding: '6px 14px', background: '#ECFDF5', borderRadius: 8, border: '1px solid #6EE7B7' }}>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: .5 }}>Avg AI Score</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#059669', lineHeight: 1.2 }}>{avgScore}</div>
              </div>
            )}
            {highPriority > 0 && (
              <div style={{ padding: '6px 14px', background: '#F0FDF4', borderRadius: 8, border: '1px solid #BBF7D0' }}>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: '#16A34A', textTransform: 'uppercase', letterSpacing: .5 }}>High Priority</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#16A34A', lineHeight: 1.2 }}>{highPriority}</div>
              </div>
            )}
            {icpMatched > 0 && (
              <div style={{ padding: '6px 14px', background: '#EFF6FF', borderRadius: 8, border: '1px solid #BFDBFE' }}>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', letterSpacing: .5 }}>ICP Match</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#2563EB', lineHeight: 1.2 }}>{icpMatched}</div>
              </div>
            )}
          </div>
        )}

        {/* ── Lead cards ── */}
        {enrichedLeads.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: .6, marginBottom: 10 }}>
              Leads to Review — click any row to expand AI analysis
            </div>
            {enrichedLeads.map((lead, i) => <EnrichedLeadCard key={lead.lead_ref || i} lead={lead} />)}
          </div>
        )}

        {/* ── Comment ── */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: .5, marginBottom: 6 }}>
            Comment (optional)
          </div>
          <textarea
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder="Add a note for this decision…"
            rows={3}
            style={{ width: '100%', padding: '10px 12px', fontSize: 13, borderRadius: 8, border: '1.5px solid #E5E7EB', background: '#F9FAFB', fontFamily: 'inherit', outline: 'none', resize: 'none', boxSizing: 'border-box', lineHeight: 1.55, transition: 'border-color .15s', color: '#111827' }}
            onFocus={e => { e.target.style.borderColor = '#D97706'; e.target.style.background = '#fff' }}
            onBlur={e => { e.target.style.borderColor = '#E5E7EB'; e.target.style.background = '#F9FAFB' }}
          />
        </div>

        {/* ── Decision buttons ── */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {allowed.map(decision => (
            <button key={decision} disabled={deciding}
              onClick={() => onDecision(task.task_id, decision, comment)}
              style={{
                padding: '10px 28px', borderRadius: 8, border: 'none',
                color: '#fff', fontSize: 13.5, fontWeight: 700,
                cursor: deciding ? 'not-allowed' : 'pointer',
                background: deciding ? '#D1D5DB' : (btnColor[decision] || '#D97706'),
                display: 'flex', alignItems: 'center', gap: 7,
                boxShadow: deciding ? 'none' : `0 2px 6px ${(btnColor[decision] || '#D97706')}40`,
                transition: 'opacity .15s',
              }}
              onMouseEnter={e => { if (!deciding) e.currentTarget.style.opacity = '.88' }}
              onMouseLeave={e => { e.currentTarget.style.opacity = '1' }}>
              {deciding ? <Spinner size={13} color="#fff" />
                : decision === 'approve' ? <CheckCircle size={15} />
                : null}
              {label(decision)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Run card (Run History list item) ─────────────────────────────────────────
function RunCard({ run, onSelect, selected }) {
  const isLive   = ACTIVE_STATUSES.includes(run.status?.toLowerCase())
  const statusM  = STATUS_META[run.status?.toLowerCase()] || STATUS_META.pending
  const accentColor = selected ? C.primary : isLive ? '#2563EB' : statusM.color

  return (
    <div
      onClick={() => onSelect(run)}
      style={{
        borderRadius: 10,
        border: `1px solid ${selected ? C.primary : C.border}`,
        borderLeft: `4px solid ${accentColor}`,
        background: selected ? C.primaryBg : '#fff',
        cursor: 'pointer', marginBottom: 6, transition: 'all .12s',
        boxShadow: selected ? '0 2px 8px rgba(37,99,235,.1)' : '0 1px 3px rgba(0,0,0,.04)',
        overflow: 'hidden',
      }}>
      <div style={{ padding: '10px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            {isLive && (
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#2563EB', display: 'inline-block', animation: 'pulse-dot 1.5s ease infinite', flexShrink: 0 }} />
            )}
            <span style={{ fontSize: 12.5, fontWeight: 700, color: selected ? C.primary : C.text, fontFamily: 'monospace' }}>
              {run.correlation_id || run.instance_id?.slice(0, 16) || '—'}
            </span>
          </div>
          <StatusPill status={run.status} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.muted }}>
          <Clock size={10} />
          <span>{run.started_at ? new Date(run.started_at).toLocaleString() : '—'}</span>
        </div>
      </div>
    </div>
  )
}

// ── Collapsible output section ────────────────────────────────────────────────
function OutputSection({ label, content, color, copied, setCopied }) {
  const [open, setOpen] = useState(true)
  const key = label + content.slice(0, 20)

  const handleCopy = () => {
    navigator.clipboard.writeText(content).then(() => {
      setCopied(key); setTimeout(() => setCopied(''), 2000)
    })
  }

  return (
    <div style={{ border: `1px solid ${color}28`, borderLeft: `3px solid ${color}`, borderRadius: 10, overflow: 'hidden' }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: color + '08', cursor: 'pointer' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: .5 }}>{label}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={e => { e.stopPropagation(); handleCopy() }}
            style={{ padding: '3px 8px', borderRadius: 6, border: `1px solid ${color}30`, background: copied === key ? '#ECFDF5' : '#fff', color: copied === key ? '#059669' : color, fontSize: 10.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
            {copied === key ? <><Check size={10} /> Copied</> : <><Copy size={10} /> Copy</>}
          </button>
          <span style={{ color: C.muted }}>{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</span>
        </div>
      </div>
      {open && (
        <div style={{ padding: '10px 14px', background: '#fff' }}>
          <pre style={{ margin: 0, fontFamily: 'inherit', fontSize: 12.5, color: C.sub, lineHeight: 1.7, whiteSpace: 'pre-wrap', maxHeight: 220, overflowY: 'auto' }}>
            {content}
          </pre>
        </div>
      )}
    </div>
  )
}

// ── Main panel ────────────────────────────────────────────────────────────────
export function WorkflowDashboard({ onClose, triggerLead = null, workflowId = null, workflowTitle = 'Keehoo Lead-to-Email AI Workflow' }) {
  const [view, setView]               = useState('runs')
  const [runs, setRuns]               = useState([])
  const [selectedRun, setSelectedRun] = useState(null)
  const [liveSteps, setLiveSteps]     = useState([])
  const [loadingSteps, setLoadingSteps] = useState(false)
  const [tasks, setTasks]             = useState([])
  const [loadingRuns, setLoadingRuns] = useState(false)
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [starting, setStarting]       = useState(false)
  const [deciding, setDeciding]       = useState(false)
  const [toast, setToast]             = useState(null)
  const [leadData, setLeadData]       = useState(null)   // lead doc fetched by correlation_id
  const [loadingLead, setLoadingLead] = useState(false)
  const [copied, setCopied]           = useState('')
  const [isConfigured]                = useState(
    Boolean(import.meta.env.VITE_AIKRUISE_WORKFLOW_ID && import.meta.env.VITE_AIKRUISE_JWT &&
      !import.meta.env.VITE_AIKRUISE_WORKFLOW_ID.startsWith('REPLACE'))
  )

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  // ── Data loaders ─────────────────────────────────────────────────────────
  const loadRuns = useCallback(async () => {
    if (!isConfigured) return
    setLoadingRuns(true)
    try {
      const data = await AiKruiseApi.workflowRuns(1, 20, workflowId)
      setRuns(data.instances || data.items || [])
    } catch (e) { showToast(e.message, 'error') }
    finally { setLoadingRuns(false) }
  }, [isConfigured, workflowId])

  const loadTasks = useCallback(async () => {
    if (!isConfigured) return
    setLoadingTasks(true)
    try {
      const data = await AiKruiseApi.pendingTasks('Admin', workflowId)
      setTasks(data.items || [])
    } catch (e) { showToast(e.message, 'error') }
    finally { setLoadingTasks(false) }
  }, [isConfigured, workflowId])

  const loadSteps = useCallback(async (instanceId) => {
    if (!isConfigured || !instanceId) return
    setLoadingSteps(true)
    try {
      const data = await AiKruiseApi.instanceSteps(instanceId)
      setLiveSteps(data.steps || [])
    } catch { setLiveSteps([]) }
    finally { setLoadingSteps(false) }
  }, [isConfigured])

  useEffect(() => { loadRuns(); loadTasks() }, [loadRuns, loadTasks])

  useEffect(() => {
    if (!isConfigured) return
    const interval = setInterval(() => loadTasks(), 10000)
    return () => clearInterval(interval)
  }, [isConfigured, loadTasks])

  useEffect(() => {
    if (selectedRun?.instance_id) loadSteps(selectedRun.instance_id)
    else setLiveSteps([])
  }, [selectedRun?.instance_id, loadSteps])

  // Fetch lead document by correlation_id (= leadRef e.g. KH-00005)
  useEffect(() => {
    const ref = selectedRun?.correlation_id
    if (!ref || ref.includes('-run-') || ref.startsWith('batch')) {
      setLeadData(null); return
    }
    setLoadingLead(true)
    LeadsApi.getByRef(ref)
      .then(d => setLeadData(d))
      .catch(() => setLeadData(null))
      .finally(() => setLoadingLead(false))
  }, [selectedRun?.correlation_id])

  // Live polling while run is active
  useEffect(() => {
    if (!isConfigured || !selectedRun) return
    if (!ACTIVE_STATUSES.includes(selectedRun.status?.toLowerCase())) return
    const interval = setInterval(async () => {
      try {
        const fresh = await AiKruiseApi.instanceStatus(selectedRun.instance_id)
        setSelectedRun(prev => ({ ...prev, ...fresh }))
        setRuns(prev => prev.map(r => r.instance_id === fresh.instance_id ? { ...r, status: fresh.status } : r))
        const stepData = await AiKruiseApi.instanceSteps(selectedRun.instance_id)
        setLiveSteps(stepData.steps || [])
        if (!ACTIVE_STATUSES.includes(fresh.status?.toLowerCase())) loadTasks()
      } catch { /* silent */ }
    }, 5000)
    return () => clearInterval(interval)
  }, [isConfigured, selectedRun?.instance_id, selectedRun?.status, loadTasks])

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleStartWorkflow = async (lead) => {
    if (!isConfigured) return
    setStarting(true)
    try {
      const res = await AiKruiseApi.startWorkflow(lead)
      showToast(`Workflow started — ${res.instance_id?.slice(0, 16)}`)
      await loadRuns()
      setSelectedRun({ instance_id: res.instance_id, status: res.status || 'running', correlation_id: lead.leadRef || lead._id })
      setView('runs')
    } catch (e) { showToast(e.message, 'error') }
    finally { setStarting(false) }
  }

  const handleDecision = async (taskId, decision, comment) => {
    setDeciding(true)
    try {
      await AiKruiseApi.completeTask(taskId, decision, comment)
      showToast(`Decision "${decision}" submitted`)
      await loadTasks()
      await loadRuns()
      if (selectedRun?.instance_id) loadSteps(selectedRun.instance_id)
    } catch (e) { showToast(e.message, 'error') }
    finally { setDeciding(false) }
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const isRunLive = ACTIVE_STATUSES.includes(selectedRun?.status?.toLowerCase())

  const TABS = [
    { k: 'runs',  l: 'Run History',  count: runs.length  },
    { k: 'steps', l: 'Pipeline',     count: null },
    { k: 'tasks', l: 'Approvals',    count: tasks.length, alert: tasks.length > 0 },
  ]

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.3)', zIndex: 1000 }} />

      {/* Panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: 800,
        background: '#fff', zIndex: 1001,
        display: 'flex', flexDirection: 'column',
        boxShadow: '-12px 0 48px rgba(0,0,0,.12)',
        animation: 'slideIn .22s ease',
      }}>

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div style={{ flexShrink: 0, background: '#fff', borderBottom: `1px solid ${C.border}` }}>
          {/* Title row */}
          <div style={{ padding: '16px 24px 14px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <Zap size={16} color="#4F46E5" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.text, lineHeight: 1.3 }}>
                  {workflowTitle}
                </div>
                <div style={{ fontSize: 11.5, color: C.muted, marginTop: 1 }}>
                  AI Kruise · {import.meta.env.VITE_AIKRUISE_BASE || ''}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              {triggerLead && (
                <button
                  disabled={starting || !isConfigured}
                  onClick={() => handleStartWorkflow(triggerLead)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', borderRadius: 8, border: 'none',
                    background: isConfigured ? '#4F46E5' : C.lighter,
                    color: '#fff', fontSize: 12.5, fontWeight: 600,
                    cursor: isConfigured ? 'pointer' : 'not-allowed',
                    boxShadow: isConfigured ? '0 1px 4px rgba(79,70,229,.3)' : 'none',
                  }}>
                  {starting ? <Spinner size={13} color="#fff" /> : <Play size={13} />}
                  Run for {triggerLead.name || 'this lead'}
                </button>
              )}
              <button
                onClick={() => { loadRuns(); loadTasks() }}
                title="Refresh"
                style={{ padding: 8, borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', cursor: 'pointer', display: 'flex', color: C.muted, transition: 'background .1s' }}
                onMouseEnter={e => e.currentTarget.style.background = C.bg}
                onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                <RefreshCw size={14} />
              </button>
              <button
                onClick={onClose}
                title="Close"
                style={{ padding: 8, borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', cursor: 'pointer', display: 'flex', color: C.muted, transition: 'background .1s' }}
                onMouseEnter={e => e.currentTarget.style.background = C.bg}
                onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                <X size={14} />
              </button>
            </div>
          </div>

          {!isConfigured && (
            <div style={{ margin: '0 24px 12px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#D97706', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8, padding: '6px 10px' }}>
              <AlertCircle size={13} />
              Set <code style={{ fontSize: 11 }}>VITE_AIKRUISE_WORKFLOW_ID</code> and <code style={{ fontSize: 11 }}>VITE_AIKRUISE_JWT</code> in <code style={{ fontSize: 11 }}>.env</code> to activate live data.
            </div>
          )}

          {/* Tab bar */}
          <div style={{ display: 'flex', paddingLeft: 24, borderTop: `1px solid ${C.borderLight}`, gap: 0 }}>
            {TABS.map(t => (
              <button
                key={t.k}
                onClick={() => setView(t.k)}
                style={{
                  padding: '10px 20px', fontSize: 13,
                  fontWeight: view === t.k ? 700 : 500,
                  color: view === t.k ? '#4F46E5' : C.muted,
                  background: 'none', border: 'none',
                  borderBottom: view === t.k ? '2.5px solid #4F46E5' : '2.5px solid transparent',
                  cursor: 'pointer', marginBottom: -1, transition: 'all .13s',
                  display: 'flex', alignItems: 'center', gap: 7,
                }}>
                {t.l}
                {t.count != null && t.count > 0 && (
                  <span style={{
                    fontSize: 10.5, fontWeight: 700,
                    background: t.alert
                      ? (view === t.k ? '#DB2777' : '#FEE2E2')
                      : (view === t.k ? '#EEF2FF' : '#F3F4F6'),
                    color: t.alert
                      ? (view === t.k ? '#fff' : '#DB2777')
                      : (view === t.k ? '#4F46E5' : C.muted),
                    padding: '1px 7px', borderRadius: 20,
                    minWidth: 20, textAlign: 'center',
                  }}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Body ────────────────────────────────────────────────────────── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>

          {/* ── Run History ──────────────────────────────────────────────── */}
          {view === 'runs' && (
            <div style={{ display: 'flex', gap: 16 }}>
              {/* Run list */}
              <div style={{ width: 260, flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .6 }}>Recent Runs</div>
                  {loadingRuns && <Spinner size={13} />}
                </div>
                {!loadingRuns && runs.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '32px 12px', color: C.muted, fontSize: 13 }}>
                    <Clock size={24} color={C.lighter} style={{ display: 'block', margin: '0 auto 10px' }} />
                    {isConfigured ? 'No runs yet.' : 'Connect AI Kruise to see runs.'}
                  </div>
                )}
                {runs.map(r => (
                  <RunCard key={r.instance_id} run={r} selected={selectedRun?.instance_id === r.instance_id} onSelect={setSelectedRun} />
                ))}
              </div>

              {/* Run detail */}
              <div style={{ flex: 1, minWidth: 0 }}>
                {!selectedRun ? (
                  <div style={{ textAlign: 'center', padding: '60px 0', color: C.muted }}>
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                      <Zap size={20} color={C.lighter} />
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.sub, marginBottom: 4 }}>No run selected</div>
                    <div style={{ fontSize: 12 }}>Select a run from the list to see details.</div>
                  </div>
                ) : (
                  <>
                    {isRunLive && (
                      <ProgressBar
                        pct={selectedRun.progress ?? 0}
                        label={selectedRun.current_node_label ? `Currently: ${selectedRun.current_node_label}` : 'In progress…'}
                      />
                    )}

                    {/* Run metadata */}
                    <div style={{ background: C.bg, borderRadius: 12, border: `1px solid ${C.border}`, padding: '14px 16px', marginBottom: 16 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px', fontSize: 12.5 }}>
                        {[
                          { label: 'Instance ID',    value: <span style={{ fontFamily: 'monospace', fontSize: 11.5 }}>{selectedRun.instance_id}</span> },
                          { label: 'Correlation ID', value: selectedRun.correlation_id || '—' },
                          { label: 'Status',         value: <StatusPill status={selectedRun.status} /> },
                          { label: 'Current Step',   value: selectedRun.current_node_label ? businessLabel(selectedRun.current_node_label) : '—' },
                          { label: 'Started',        value: selectedRun.started_at ? new Date(selectedRun.started_at).toLocaleString() : '—' },
                          { label: 'Completed',      value: selectedRun.completed_at ? new Date(selectedRun.completed_at).toLocaleString() : '—' },
                        ].map(f => (
                          <div key={f.label}>
                            <div style={{ fontSize: 10.5, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, marginBottom: 3 }}>{f.label}</div>
                            <div style={{ fontSize: 12.5, color: C.text }}>{f.value}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Step results */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .6 }}>Step Results</div>
                      {isRunLive && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#2563EB' }}>
                          <Spinner size={11} color="#2563EB" /> Live
                        </div>
                      )}
                    </div>

                    {loadingSteps ? (
                      <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}><Spinner /></div>
                    ) : liveSteps.length > 0 ? (
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, background: '#fff', borderRadius: 10, overflow: 'hidden', border: `1px solid ${C.border}` }}>
                        <thead>
                          <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                            {['#', 'Step Name', 'Stage Type', 'Status', 'Note'].map(h => (
                              <th key={h} style={{ padding: '8px 14px', textAlign: 'left', fontSize: 10.5, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {liveSteps.map((s, i) => <RunStepRow key={s.id || i} step={s} index={i} />)}
                        </tbody>
                      </table>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '20px 0', color: C.muted, fontSize: 13 }}>No step data available.</div>
                    )}

                    {/* ── Lead AI Outputs & Email ───────────────────────── */}
                    {(loadingLead || leadData) && (
                      <div style={{ marginTop: 20 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .6, marginBottom: 10 }}>
                          Lead Results — {selectedRun.correlation_id}
                        </div>

                        {loadingLead ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: C.muted, padding: '12px 0' }}>
                            <Spinner size={14} /> Loading lead data…
                          </div>
                        ) : leadData && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                            {/* Lead summary row */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: C.bg, borderRadius: 10, padding: '12px 14px', border: `1px solid ${C.border}` }}>
                              <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#4F46E5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                                {(leadData.name || '?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{leadData.name}</div>
                                <div style={{ fontSize: 12, color: C.muted }}>{leadData.title && `${leadData.title} · `}{leadData.company}</div>
                              </div>
                              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                                {leadData.score > 0 && (
                                  <div style={{ background: leadData.score >= 75 ? '#ECFDF5' : leadData.score >= 50 ? '#FFFBEB' : '#FEF2F2', border: `1.5px solid ${leadData.score >= 75 ? '#059669' : leadData.score >= 50 ? '#D97706' : '#DC2626'}`, borderRadius: 8, padding: '4px 10px', textAlign: 'center' }}>
                                    <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .4 }}>AI Score</div>
                                    <div style={{ fontSize: 16, fontWeight: 800, color: leadData.score >= 75 ? '#059669' : leadData.score >= 50 ? '#D97706' : '#DC2626', lineHeight: 1 }}>{leadData.score}</div>
                                  </div>
                                )}
                                {leadData.aiWorkflow?.tier && (
                                  <div style={{ background: '#FFFBEB', border: '1.5px solid #D97706', borderRadius: 8, padding: '4px 10px', textAlign: 'center' }}>
                                    <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .4 }}>Tier</div>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: '#D97706', lineHeight: 1.3 }}>{leadData.aiWorkflow.tier}</div>
                                  </div>
                                )}
                                <StatusPill status={leadData.status} />
                              </div>
                            </div>

                            {/* ICP Analysis */}
                            {leadData.aiOutputs?.icpText && (
                              <OutputSection
                                label="ICP Analysis"
                                content={leadData.aiOutputs.icpText}
                                color="#4F46E5"
                                copied={copied} setCopied={setCopied}
                              />
                            )}

                            {/* News & Signals */}
                            {leadData.aiOutputs?.newsText && (
                              <OutputSection
                                label="News & Signals"
                                content={leadData.aiOutputs.newsText}
                                color="#0891B2"
                                copied={copied} setCopied={setCopied}
                              />
                            )}

                            {/* Email Draft */}
                            {leadData.aiOutputs?.emailDraftText && (
                              <OutputSection
                                label="Email Draft"
                                content={leadData.aiOutputs.emailDraftText}
                                color="#D97706"
                                copied={copied} setCopied={setCopied}
                              />
                            )}

                            {/* Sent Emails */}
                            {leadData.emails?.length > 0 && (
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                  <Mail size={12} color="#059669" />
                                  <span style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5 }}>Emails Sent ({leadData.emails.filter(e => e.status === 'sent' || e.type === 'sent').length})</span>
                                </div>
                                {leadData.emails.filter(e => e.status === 'sent' || e.type === 'sent').map(email => (
                                  <div key={email.id} style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 10, padding: '12px 14px', marginBottom: 8 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                                      <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>{email.subject || '(no subject)'}</div>
                                      <span style={{ fontSize: 10, color: '#059669', fontWeight: 600, background: '#DCFCE7', padding: '2px 8px', borderRadius: 20 }}>Sent</span>
                                    </div>
                                    {email.to && <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>To: {email.to}</div>}
                                    {email.sentAt && <div style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>Sent at: {new Date(email.sentAt).toLocaleString()}</div>}
                                    <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.65, whiteSpace: 'pre-wrap', maxHeight: 160, overflowY: 'auto' }}>
                                      {email.body}
                                    </div>
                                  </div>
                                ))}
                                {leadData.emails.filter(e => e.status === 'sent' || e.type === 'sent').length === 0 && (
                                  <div style={{ fontSize: 12, color: C.muted, fontStyle: 'italic' }}>No emails sent yet for this lead.</div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── Pipeline (workflow steps timeline) ───────────────────────── */}
          {view === 'steps' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 2 }}>
                    {liveSteps.length > 0
                      ? `Workflow Pipeline · ${liveSteps.length} steps`
                      : 'Workflow Pipeline'}
                  </div>
                  {!selectedRun && (
                    <div style={{ fontSize: 12, color: C.muted }}>Select a run from Run History to load live step statuses.</div>
                  )}
                </div>
                {isRunLive && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#2563EB', background: '#EFF6FF', padding: '5px 10px', borderRadius: 20, fontWeight: 600 }}>
                    <Spinner size={11} color="#2563EB" /> Live
                  </div>
                )}
              </div>

              {loadingSteps ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><Spinner /></div>
              ) : liveSteps.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: C.muted }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                    <Zap size={22} color={C.lighter} />
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.sub, marginBottom: 4 }}>No pipeline data yet</div>
                  <div style={{ fontSize: 12 }}>Select a run in Run History to see live step statuses.</div>
                </div>
              ) : (
                <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${C.border}`, padding: '20px 20px 16px' }}>
                  {liveSteps.map((s, i) => (
                    <TimelineStepRow key={s.id || i} step={s} index={i} isLast={i === liveSteps.length - 1} />
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── Approvals (pending human tasks) ──────────────────────────── */}
          {view === 'tasks' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 2 }}>Pending Approvals</div>
                  <div style={{ fontSize: 12, color: C.muted }}>Human review tasks waiting for a decision · Role: Admin</div>
                </div>
                <button
                  onClick={loadTasks}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 500, color: C.muted, background: '#fff', border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 12px', cursor: 'pointer' }}>
                  <RefreshCw size={12} /> Refresh
                </button>
              </div>

              {loadingTasks ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><Spinner /></div>
              ) : tasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: C.muted }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                    <CheckCircle size={22} color="#059669" />
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.sub, marginBottom: 4 }}>All clear</div>
                  <div style={{ fontSize: 12 }}>No approvals pending right now.</div>
                </div>
              ) : (
                tasks.map(t => (
                  <HumanTaskCard key={t.task_id} task={t} onDecision={handleDecision} deciding={deciding} />
                ))
              )}
            </>
          )}
        </div>

        {/* Toast */}
        {toast && (
          <div style={{
            position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)',
            background: toast.type === 'error' ? '#DC2626' : '#059669',
            color: '#fff', padding: '10px 20px', borderRadius: 10, fontSize: 13, fontWeight: 600,
            boxShadow: '0 4px 16px rgba(0,0,0,.18)', zIndex: 10, animation: 'fadeUp .2s ease',
            whiteSpace: 'nowrap',
          }}>
            {toast.msg}
          </div>
        )}
      </div>
    </>
  )
}
