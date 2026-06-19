import { useState } from 'react'
import { C } from '../../lib/constants'
import Modal from '../common/Modal'
import { SB, St } from '../common/Atoms'

// ─── StagePage constants ──────────────────────────────────────────────────────
export const PAGE_SIZE = 8
export const DISQ_REASONS = ['Wrong industry', 'Company too small', 'Low intent signal', 'Duplicate lead', 'Bad contact data', 'Competitor / partner', 'Budget misalignment', 'Wrong persona', 'Other']
export const DISQ_TAGS = ['Wrong industry', 'Too small', 'Bad data', 'Duplicate', 'Low intent', 'Wrong persona']
export const DISCARD_REASONS = ['Wrong signal used', 'Tone too salesy', 'Too generic', 'Wrong contact', 'Outdated info', 'Other']

// ─── Stage helper utilities ───────────────────────────────────────────────────
export function completenessScore(lead) {
  const fields = ['name', 'title', 'company', 'domain', 'email', 'employees', 'funding', 'industry', 'intent']
  return Math.round(fields.filter(f => lead[f] && lead[f] !== '').length / fields.length * 100)
}

export function confidenceLevel(source) {
  if (!source) return { label: 'Unknown', color: C.muted }
  const s = source.toLowerCase()
  if (s.includes('domain') || s.includes('enrich')) return { label: 'High', color: C.green }
  if (s.includes('visitor')) return { label: 'Medium', color: C.amber }
  return { label: 'Variable', color: C.blue }
}

export function emailQualScore(lead) {
  const draft = lead.email_draft_txt || ''
  if (!draft) return 0
  let s = 20
  if (/saw|congrats|announcement|news|launch|expansion|hiring/i.test(draft)) s += 25
  if (draft.split(/\s+/).length < 150) s += 20
  if (/15.min|chat|call|worth|quick/i.test(draft)) s += 20
  if (!/(buy now|limited time|offer|discount)/i.test(draft)) s += 15
  return Math.min(100, s)
}

export function classifyReply(text) {
  if (!text) return null
  const t = text.toLowerCase()
  if (/let's|yes|excited|love to|happy to|interested|set up/i.test(t))
    return { sentiment: 'Positive', color: C.green, intent: 'Demo request', urgency: 'High', nextAction: 'Book demo now' }
  if (/q2|later|heads down|not now|not right/i.test(t))
    return { sentiment: 'Neutral', color: C.amber, intent: 'Not now', urgency: 'Low', nextAction: 'Follow up in 2 weeks' }
  if (/unsubscribe|remove|stop|no thanks/i.test(t))
    return { sentiment: 'Negative', color: C.red, intent: 'Unsubscribe', urgency: 'Low', nextAction: 'Remove' }
  return { sentiment: 'Neutral', color: C.amber, intent: 'More info', urgency: 'Medium', nextAction: 'Send one-pager' }
}

// ─── Disqualify / Discard Reason Modal ───────────────────────────────────────
export function DisqualifyReasonModal({ lead, mode = 'disqualify', onConfirm, onClose }) {
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [showNote, setShowNote] = useState(false)
  const reasons = mode === 'discard' ? DISCARD_REASONS : DISQ_REASONS
  const tags = mode === 'discard' ? [] : DISQ_TAGS
  return (
    <Modal title={`${mode === 'discard' ? 'Discard email' : 'Reject lead'}: ${lead?.name || ''}`} onClose={onClose} width={480}>
      <div style={{ padding: '4px 0' }}>
        {tags.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 8, letterSpacing: .4 }}>QUICK TAGS</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {tags.map(t => (
                <button key={t} onClick={() => setReason(t)} style={{
                  padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: 'pointer',
                  border: `1px solid ${reason === t ? C.red : '#e5e7eb'}`,
                  background: reason === t ? '#FEF2F2' : '#fff', color: reason === t ? C.red : C.text
                }}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 8, letterSpacing: .4 }}>REASON</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {reasons.map(r => (
              <label key={r} style={{
                display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
                padding: '7px 10px', borderRadius: 8,
                background: reason === r ? '#FEF2F2' : '#f9f9f9',
                border: `1px solid ${reason === r ? C.red + '40' : 'transparent'}`
              }}>
                <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} style={{ accentColor: C.red }} />
                <span style={{ fontSize: 13, color: C.text }}>{r}</span>
              </label>
            ))}
          </div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <button onClick={() => setShowNote(n => !n)} style={{
            fontSize: 12, color: C.primary, background: 'none', border: 'none', cursor: 'pointer', padding: 0
          }}>
            {showNote ? '▲' : '▼'} Feedback for data team (optional)
          </button>
          {showNote && (
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={3}
              placeholder="e.g. Company pivoted to B2C, headcount differs from scraped data..."
              style={{
                width: '100%', marginTop: 8, padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb',
                fontSize: 12.5, resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box'
              }} />
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onClose} style={{ flex: 1, padding: '9px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 13 }}>Cancel</button>
          <button onClick={() => reason && onConfirm(reason + (note ? ` — ${note}` : ''))} disabled={!reason}
            style={{
              flex: 1, padding: '9px', borderRadius: 8, border: 'none',
              background: reason ? C.red : '#e5e7eb', color: reason ? '#fff' : C.muted,
              cursor: reason ? 'pointer' : 'not-allowed', fontSize: 13, fontWeight: 600
            }}>
            {mode === 'discard' ? 'Discard email' : 'Reject lead'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Batch Import Controls (CRM) ─────────────────────────────────────────────
const SOURCE_MOCK = [
  { name: 'visitor.iq', qualRate: 68, lastBatch: '2h ago', status: 'Active' },
  { name: 'MongoDB', qualRate: 41, lastBatch: '1d ago', status: 'Active' },
  { name: 'Domain enrich', qualRate: 79, lastBatch: '3h ago', status: 'Active' },
]

function SourceQualityModal({ source, onClose }) {
  const [paused, setPaused] = useState(false)
  const reasons = [{ reason: 'Wrong industry', count: 32 }, { reason: 'Company too small', count: 24 }, { reason: 'Low intent signal', count: 20 }]
  const maxC = 32
  return (
    <Modal title={`Source: ${source.name}`} onClose={onClose} width={500}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 16 }}>
        <St value="247" label="Imported" color={C.primary} /><St value="168" label="Qualified" color={C.green} /><St value="79" label="Rejected" color={C.red} />
      </div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 8, letterSpacing: .4 }}>TOP REJECTION REASONS</div>
        {reasons.map(r => (
          <div key={r.reason} style={{ marginBottom: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
              <span style={{ fontSize: 12.5 }}>{r.reason}</span><span style={{ fontSize: 12, color: C.muted }}>{r.count}%</span>
            </div>
            <div style={{ height: 6, background: '#f0f0f0', borderRadius: 3 }}>
              <div style={{ height: '100%', width: `${(r.count / maxC) * 100}%`, background: C.red, borderRadius: 3 }} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: '#f9f9f9', borderRadius: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 500 }}>Pause this source</span>
        <button onClick={() => setPaused(p => !p)} style={{
          width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
          background: paused ? C.red : '#d1d5db', transition: 'background .2s', position: 'relative', padding: 0
        }}>
          <span style={{
            position: 'absolute', top: 3, left: paused ? 22 : 3, width: 18, height: 18,
            borderRadius: '50%', background: '#fff', transition: 'left .2s', display: 'block'
          }} />
        </button>
      </div>
    </Modal>
  )
}

export function BatchImportControls({ queueTotal = 847, released = 100 }) {
  const [dailyLimit, setDailyLimit] = useState(100)
  const [batchSize, setBatchSize] = useState(50)
  const [releaseTime, setReleaseTime] = useState('09:00')
  const [showSource, setShowSource] = useState(null)
  const pct = Math.min(100, Math.round(released / (released + queueTotal) * 100))
  const sel = { padding: '6px 8px', borderRadius: 6, border: '1px solid #e5e7eb', fontSize: 13, width: '100%' }
  return (
    <SB title="Import Controls" style={{ marginBottom: 16 }}
      action={<button style={{ fontSize: 12, color: C.primary, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Configure</button>}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 16 }}>
        <div><div style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, marginBottom: 4, letterSpacing: .4 }}>DAILY LIMIT</div>
          <select value={dailyLimit} onChange={e => setDailyLimit(+e.target.value)} style={sel}>
            {[50, 100, 200, 500].map(v => <option key={v}>{v}</option>)}</select></div>
        <div><div style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, marginBottom: 4, letterSpacing: .4 }}>BATCH SIZE</div>
          <select value={batchSize} onChange={e => setBatchSize(+e.target.value)} style={sel}>
            {[50, 100, 200].map(v => <option key={v}>{v}</option>)}</select></div>
        <div><div style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, marginBottom: 4, letterSpacing: .4 }}>RELEASE TIME</div>
          <select value={releaseTime} onChange={e => setReleaseTime(e.target.value)} style={sel}>
            {['06:00', '07:00', '08:00', '09:00', '10:00', '12:00'].map(v => <option key={v}>{v}</option>)}</select></div>
        <div><div style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, marginBottom: 4, letterSpacing: .4 }}>QUEUE</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: C.text }}>{queueTotal.toLocaleString()}</div>
          <div style={{ fontSize: 11, color: C.muted }}>waiting</div></div>
      </div>
      <div style={{ marginBottom: 14 }}>
        <div style={{ height: 7, background: '#f0f0f0', borderRadius: 4, marginBottom: 5 }}>
          <div style={{ height: '100%', width: `${pct}%`, background: C.primary, borderRadius: 4, transition: 'width .4s' }} />
        </div>
        <div style={{ fontSize: 12, color: C.muted }}><b style={{ color: C.text }}>{released}</b> releasing today · <b style={{ color: C.text }}>{queueTotal}</b> in queue · <b style={{ color: C.text }}>{Math.max(0, queueTotal - released)}</b> tomorrow</div>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ borderBottom: '1px solid #f0f0f0' }}>
          {['Source', 'Qual rate', 'Last batch', 'Status'].map(h => <th key={h} style={{ padding: '4px 8px', textAlign: 'left', fontSize: 10.5, color: C.muted, fontWeight: 700, letterSpacing: .3 }}>{h}</th>)}
        </tr></thead>
        <tbody>
          {SOURCE_MOCK.map(s => {
            const w = s.qualRate < 35 ? 'critical' : s.qualRate < 50 ? 'warn' : 'ok'
            return (
              <tr key={s.name} onClick={() => setShowSource(s)} style={{ borderBottom: '1px solid #f9f9f9', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                onMouseLeave={e => e.currentTarget.style.background = ''}>
                <td style={{ padding: '7px 8px', fontWeight: 500 }}>{s.name}</td>
                <td style={{ padding: '7px 8px' }}>
                  <span style={{ fontWeight: 700, color: w === 'ok' ? C.green : w === 'warn' ? C.amber : C.red }}>{s.qualRate}%{w === 'critical' ? ' ⚠⚠' : w === 'warn' ? ' ⚠' : ''}</span>
                  {w === 'critical' && <div style={{ fontSize: 10, color: C.red }}>Consider pausing</div>}
                </td>
                <td style={{ padding: '7px 8px', color: C.muted, fontSize: 12 }}>{s.lastBatch}</td>
                <td style={{ padding: '7px 8px' }}><span style={{ fontSize: 11, color: C.green }}>● {s.status}</span></td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {showSource && <SourceQualityModal source={showSource} onClose={() => setShowSource(null)} />}
    </SB>
  )
}

// ─── Qualification Rate Banner ────────────────────────────────────────────────
export function QualRateBanner() {
  const [paused, setPaused] = useState(false)
  const mock = { total: 100, reviewed: 43, qualified: 28, rejected: 15, source: 'visitor.iq batch #4' }
  const rate = Math.round(mock.qualified / mock.reviewed * 100)
  const status = rate >= 60 ? 'healthy' : rate >= 40 ? 'warning' : 'critical'
  const bg = status === 'healthy' ? '#ECFDF5' : status === 'warning' ? '#FFFBEB' : '#FEF2F2'
  const cl = status === 'healthy' ? C.green : status === 'warning' ? C.amber : C.red
  const pct = Math.round(mock.reviewed / mock.total * 100)
  return (
    <div style={{ background: bg, border: `1px solid ${cl}30`, borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: cl, letterSpacing: .5 }}>BATCH PROGRESS</span>
        <span style={{ fontSize: 12, color: C.muted }}>Source: {mock.source}</span>
      </div>
      <div style={{ display: 'flex', gap: 28, marginBottom: 10 }}>
        <div><span style={{ fontSize: 20, fontWeight: 700, color: C.text }}>{mock.reviewed}</span><span style={{ fontSize: 12, color: C.muted, marginLeft: 5 }}>Reviewed</span></div>
        <div><span style={{ fontSize: 20, fontWeight: 700, color: C.green }}>{mock.qualified}</span><span style={{ fontSize: 12, color: C.muted, marginLeft: 5 }}>Qualified ({rate}%)</span></div>
        <div><span style={{ fontSize: 20, fontWeight: 700, color: C.red }}>{mock.rejected}</span><span style={{ fontSize: 12, color: C.muted, marginLeft: 5 }}>Rejected</span></div>
      </div>
      <div style={{ height: 6, background: `${cl}20`, borderRadius: 3, marginBottom: 8 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: cl, borderRadius: 3, transition: 'width .4s' }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 12, color: cl, fontWeight: 500 }}>
          {status === 'healthy' ? '● Rate is healthy (>50%)' : status === 'warning' ? '⚠ Rate dropping — review source quality' : '⚠ High rejection rate — consider pausing this batch'}
        </span>
        {status === 'critical' && !paused && (
          <button onClick={() => setPaused(true)} style={{ padding: '5px 12px', borderRadius: 6, border: `1px solid ${C.red}`, background: '#fff', color: C.red, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>Pause batch</button>
        )}
        {paused && <span style={{ fontSize: 12, color: C.muted }}>● Batch paused</span>}
      </div>
    </div>
  )
}

// ─── Reviewer Assignment Panel ────────────────────────────────────────────────
export function ReviewerPanel() {
  const reviewers = [
    { name: 'You', assigned: 30, done: 24, qualRate: 75 },
    { name: 'Priya K.', assigned: 30, done: 18, qualRate: 67 },
    { name: 'Ravi M.', assigned: 40, done: 12, qualRate: 50 },
  ]
  const [showReassign, setShowReassign] = useState(false)
  const [hover, setHover] = useState(null)
  return (
    <div style={{ width: 204, flexShrink: 0 }}>
      <SB title="Batch Assignment">
        <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 12 }}>Batch #4 · 100 leads</div>
        {reviewers.map(r => (
          <div key={r.name} style={{
            marginBottom: 14, cursor: 'pointer', padding: '4px 0', borderRadius: 6,
            background: hover === r.name ? '#f9f9f9' : 'transparent'
          }}
            onMouseEnter={() => setHover(r.name)} onMouseLeave={() => setHover(null)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>{r.name}</span>
              <span style={{ fontSize: 11, color: C.muted }}>{r.assigned} leads</span>
            </div>
            <div style={{ height: 5, background: '#f0f0f0', borderRadius: 3, marginBottom: 3 }}>
              <div style={{
                height: '100%', borderRadius: 3,
                width: `${Math.round(r.done / r.assigned * 100)}%`,
                background: r.qualRate >= 60 ? C.green : r.qualRate >= 40 ? C.amber : C.red
              }} />
            </div>
            <div style={{ fontSize: 11, color: C.muted }}>{r.done} done · <span style={{ color: r.qualRate >= 60 ? C.green : r.qualRate >= 40 ? C.amber : C.red, fontWeight: 600 }}>{r.qualRate}% qual</span></div>
          </div>
        ))}
        <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 10, marginTop: 4 }}>
          <button onClick={() => setShowReassign(true)} style={{
            width: '100%', padding: '7px', borderRadius: 7,
            border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 12.5, fontWeight: 500
          }}>
            Reassign
          </button>
        </div>
      </SB>
      {showReassign && (
        <Modal title="Reassign leads" onClose={() => setShowReassign(false)} width={400}>
          <div style={{ padding: '4px 0' }}>
            <p style={{ fontSize: 13, color: C.muted, marginBottom: 16 }}>Move unreviewed leads from one reviewer to another.</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, alignItems: 'center', marginBottom: 16 }}>
              <select style={{ padding: '7px 8px', borderRadius: 7, border: '1px solid #e5e7eb', fontSize: 13 }}>
                {reviewers.map(r => <option key={r.name}>{r.name} ({r.assigned - r.done} remaining)</option>)}
              </select>
              <span style={{ color: C.muted }}>→</span>
              <select style={{ padding: '7px 8px', borderRadius: 7, border: '1px solid #e5e7eb', fontSize: 13 }}>
                {reviewers.map(r => <option key={r.name}>{r.name}</option>)}
              </select>
            </div>
            <button onClick={() => setShowReassign(false)} style={{
              width: '100%', padding: '9px', borderRadius: 8,
              border: 'none', background: C.primary, color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600
            }}>
              Confirm reassignment
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ─── Email quality score bar ──────────────────────────────────────────────────
export function EmailQualBar({ lead }) {
  const score = emailQualScore(lead)
  const draft = lead.email_draft_txt || ''
  const hasSignal = /saw|congrats|announcement|news|launch/i.test(draft)
  const wordCount = draft.split(/\s+/).length
  const color = score >= 75 ? C.green : score >= 50 ? C.amber : C.red
  return (
    <div style={{ padding: '0 8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
        <div style={{ flex: 1, height: 4, background: '#f0f0f0', borderRadius: 2 }}>
          <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 2, transition: 'width .4s' }} />
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, color, flexShrink: 0 }}>{score}/100</span>
      </div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {hasSignal && <span style={{ fontSize: 10, background: '#ECFDF5', color: C.green, padding: '1px 5px', borderRadius: 3 }}>Signal ✓</span>}
        {wordCount > 0 && wordCount < 150 && <span style={{ fontSize: 10, background: '#EEF2FF', color: C.primary, padding: '1px 5px', borderRadius: 3 }}>Length ✓</span>}
        {!hasSignal && <span style={{ fontSize: 10, background: '#FEF2F2', color: C.red, padding: '1px 5px', borderRadius: 3 }}>No signal</span>}
      </div>
    </div>
  )
}

// ─── Reply classification badge ───────────────────────────────────────────────
export function ReplyBadges({ lead }) {
  const c = classifyReply(lead.reply)
  if (!c) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '0 8px' }}>
      {[
        { label: c.sentiment, color: c.color },
        { label: c.intent, color: C.blue },
        { label: c.urgency + ' urgency', color: c.urgency === 'High' ? C.red : c.urgency === 'Low' ? C.muted : C.amber },
      ].map(p => (
        <span key={p.label} style={{
          fontSize: 10.5, fontWeight: 600, padding: '2px 7px', borderRadius: 10,
          background: p.color + '18', color: p.color, whiteSpace: 'nowrap'
        }}>{p.label}</span>
      ))}
    </div>
  )
}

// ─── Non-reply tracker ────────────────────────────────────────────────────────
const MOCK_NO_REPLY = [
  { name: 'Derek Stone', company: 'Maze', title: 'Head of Product', sentDays: 18, step: 'Initial outreach' },
  { name: 'Lin Yu', company: 'Cal.com', title: 'CTO', sentDays: 11, step: 'Follow-up #1' },
  { name: 'Maria C.', company: 'Lago', title: 'VP Eng', sentDays: 5, step: 'Initial outreach' },
]

export function NonReplyTracker() {
  return (
    <SB title="No reply yet" style={{ marginTop: 20 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ borderBottom: '1px solid #f0f0f0' }}>
          {['Lead', 'Sent', 'Days since', 'Sequence step', 'Action'].map(h => (
            <th key={h} style={{ padding: '5px 10px', textAlign: 'left', fontSize: 10.5, color: C.muted, fontWeight: 700, letterSpacing: .3 }}>{h}</th>
          ))}
        </tr></thead>
        <tbody>
          {MOCK_NO_REPLY.map(r => {
            const risk = r.sentDays > 14 ? 'critical' : r.sentDays >= 7 ? 'warn' : 'ok'
            return (
              <tr key={r.name} style={{ borderBottom: '1px solid #f9f9f9' }}>
                <td style={{ padding: '8px 10px' }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{r.name}</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{r.title} · {r.company}</div>
                </td>
                <td style={{ padding: '8px 10px', color: C.muted, fontSize: 12 }}>—</td>
                <td style={{ padding: '8px 10px' }}>
                  <span style={{
                    fontSize: 12, fontWeight: 600,
                    color: risk === 'critical' ? C.red : risk === 'warn' ? C.amber : C.muted
                  }}>
                    {r.sentDays}d {risk === 'warn' ? '· Follow up' : risk === 'critical' ? '· At risk' : ''}
                  </span>
                </td>
                <td style={{ padding: '8px 10px', color: C.muted, fontSize: 12 }}>{r.step}</td>
                <td style={{ padding: '8px 10px' }}>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button style={{ padding: '3px 8px', fontSize: 11, borderRadius: 5, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer' }}>Follow-up</button>
                    {risk === 'critical' && <button style={{ padding: '3px 8px', fontSize: 11, borderRadius: 5, border: `1px solid ${C.red}40`, background: '#FEF2F2', color: C.red, cursor: 'pointer' }}>Mark cold</button>}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </SB>
  )
}

// ─── End-of-Batch Report (Demo stage) ────────────────────────────────────────
const MOCK_BATCH_REPORT = {
  id: 4, source: 'visitor.iq', date: 'May 22',
  funnel: [{ l: 'Imported', n: 100 }, { l: 'Qualified', n: 43 }, { l: 'Emailed', n: 28 }, { l: 'Replied', n: 9 }, { l: 'Demo', n: 3 }],
  reasons: [{ r: 'Wrong industry', p: 32 }, { r: 'Too small', p: 24 }, { r: 'Low intent', p: 20 }, { r: 'Duplicate', p: 12 }, { r: 'Other', p: 12 }],
  sources: [
    { name: 'visitor.iq', imported: 247, qualified: 168, emailed: 89, replied: 22, won: 4, qualPct: 68, convPct: 1.6 },
    { name: 'MongoDB', imported: 89, qualified: 37, emailed: 18, replied: 4, won: 1, qualPct: 42, convPct: 1.1 },
    { name: 'Domain enrich', imported: 41, qualified: 35, emailed: 28, replied: 11, won: 3, qualPct: 85, convPct: 7.3 },
  ],
}

export function EndOfBatchReport() {
  const r = MOCK_BATCH_REPORT
  const maxF = r.funnel[0].n
  const exportReport = () => {
    const lines = [
      `LEADFLOW BATCH REPORT`, `Batch #${r.id} · ${r.source} · ${r.date}`, `Generated: ${new Date().toISOString()}`, ``,
      `FUNNEL`, `─────────────────────────────────────────`,
      ...r.funnel.map(f => `${f.l}: ${f.n}`), ``,
      `REJECTION REASONS`, `─────────────────────────────────────────`,
      ...r.reasons.map(x => `${x.r}: ${x.p}%`), ``,
      `RECOMMENDATION: Improve industry filter on visitor.iq source`,
    ]
    const b = new Blob([lines.join('\n')], { type: 'text/plain' })
    const u = URL.createObjectURL(b)
    const a = document.createElement('a'); a.href = u; a.download = `batch-${r.id}-report.txt`; a.click(); URL.revokeObjectURL(u)
  }
  return (
    <SB title={`Batch #${r.id} Report · ${r.source} · Completed ${r.date}`} style={{ marginBottom: 20 }}
      action={<button onClick={exportReport} style={{ fontSize: 12, color: C.primary, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Export</button>}>
      {/* Funnel */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, marginBottom: 14 }}>
        {r.funnel.map((f, i) => (
          <div key={f.l} style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: i === 0 ? C.primary : i === r.funnel.length - 1 ? C.green : C.text }}>{f.n}</div>
            <div style={{ height: 5, background: C.primary, opacity: .15 + (.85 * (f.n / maxF)), borderRadius: 3, margin: '3px 0' }} />
            <div style={{ fontSize: 10.5, color: C.muted }}>{f.l}</div>
            {i < r.funnel.length - 1 && <div style={{ fontSize: 10, color: C.muted }}>↓</div>}
          </div>
        ))}
      </div>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 14 }}>Conversion: {((r.funnel[r.funnel.length - 1].n / r.funnel[0].n) * 100).toFixed(0)}% end-to-end</div>
      {/* Rejection reasons */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 8, letterSpacing: .4 }}>TOP REJECTION REASONS</div>
        {r.reasons.map(x => (
          <div key={x.r} style={{ marginBottom: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
              <span style={{ fontSize: 12.5 }}>{x.r}</span><span style={{ fontSize: 12, color: C.muted }}>{x.p}%</span>
            </div>
            <div style={{ height: 5, background: '#f0f0f0', borderRadius: 3 }}>
              <div style={{ height: '100%', width: `${x.p}%`, background: C.red, borderRadius: 3 }} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ padding: '10px 12px', background: '#F0FDF4', borderRadius: 8, fontSize: 12.5, color: C.green, fontWeight: 500 }}>
        Recommendation: Improve industry filter on visitor.iq source
      </div>
    </SB>
  )
}

export function SourceAttributionTable() {
  const r = MOCK_BATCH_REPORT
  const best = r.sources.reduce((a, b) => b.convPct > a.convPct ? b : a)
  const worst = r.sources.reduce((a, b) => b.qualPct < a.qualPct ? b : a)
  const exportFeedback = () => {
    const lines = [
      `LEADFLOW FEEDBACK EXPORT`, `Batch #${r.id} · ${r.source} · ${r.date}`, `Generated: ${new Date().toISOString()}`, ``,
      `REJECTED LEADS`, `─────────────────────────────────────────`,
      `Lead: Arjun Rao | TechCorp\nReason: Wrong industry (Logistics — not target ICP)\nReviewer: You | ${r.date}\nFeedback: Company pivoted to B2C last year`, ``,
      `Lead: James Liu | Orbiton\nReason: Company too small (8 employees — below 50 threshold)\nReviewer: Ravi M. | ${r.date}\nFeedback: LinkedIn headcount differs from scraped data`, ``,
      `RECOMMENDATIONS FOR DATA TEAM`, `─────────────────────────────────────────`,
      `1. visitor.iq: Add industry exclusion filter (Logistics, Retail, Hardware)`,
      `2. visitor.iq: Enforce minimum employee count of 50 at scrape level`,
      `3. MongoDB: Verify headcount against LinkedIn before import`,
    ]
    const b = new Blob([lines.join('\n')], { type: 'text/plain' })
    const u = URL.createObjectURL(b)
    const a = document.createElement('a'); a.href = u; a.download = `feedback-export-batch-${r.id}.txt`; a.click(); URL.revokeObjectURL(u)
  }
  return (
    <SB title="Source Attribution" style={{ marginBottom: 20 }}
      action={<button onClick={exportFeedback} style={{ fontSize: 12, color: C.primary, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Export feedback file</button>}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ borderBottom: '1px solid #f0f0f0' }}>
          {['Source', 'Imported', 'Qualified', 'Emailed', 'Replied', 'Won', 'Qual%', 'Conv%'].map(h => (
            <th key={h} style={{ padding: '5px 8px', textAlign: 'left', fontSize: 10.5, color: C.muted, fontWeight: 700, letterSpacing: .3 }}>{h}</th>
          ))}
        </tr></thead>
        <tbody>
          {r.sources.map(s => {
            const isBest = s === best, isWorst = s === worst && s.qualPct < 60
            return (
              <tr key={s.name} style={{ borderBottom: '1px solid #f9f9f9', background: isBest ? '#F0FDF4' : isWorst ? '#FEF2F2' : '' }}>
                <td style={{ padding: '8px 8px', fontWeight: 500 }}>
                  {s.name} {isBest && <span style={{ fontSize: 11, color: C.green }}>★</span>}{isWorst && <span style={{ fontSize: 11, color: C.red }}>⚠</span>}
                </td>
                <td style={{ padding: '8px 8px', color: C.muted }}>{s.imported}</td>
                <td style={{ padding: '8px 8px', color: C.green }}>{s.qualified}</td>
                <td style={{ padding: '8px 8px', color: C.muted }}>{s.emailed}</td>
                <td style={{ padding: '8px 8px', color: C.muted }}>{s.replied}</td>
                <td style={{ padding: '8px 8px', fontWeight: 600 }}>{s.won}</td>
                <td style={{ padding: '8px 8px' }}>
                  <span style={{ fontWeight: 700, color: s.qualPct >= 60 ? C.green : s.qualPct >= 40 ? C.amber : C.red }}>{s.qualPct}%</span>
                </td>
                <td style={{ padding: '8px 8px' }}>
                  <span style={{ fontWeight: 700, color: s.convPct >= 5 ? C.green : s.convPct >= 2 ? C.blue : C.muted }}>{s.convPct}%</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </SB>
  )
}

// ─── Template Performance Panel (email_review) ───────────────────────────────
const TEMPLATE_PERF = [
  { name: 'APAC expansion', used: 12, replyRate: 31, trend: '↑' },
  { name: 'Post-funding', used: 8, replyRate: 24, trend: '→' },
  { name: 'Product launch', used: 5, replyRate: 18, trend: '↓' },
  { name: 'Award recognition', used: 3, replyRate: 40, trend: '↑' },
  { name: 'Hiring signal', used: 6, replyRate: 22, trend: '→' },
]

export function TemplatePerformancePanel() {
  const best = TEMPLATE_PERF.reduce((a, b) => b.replyRate > a.replyRate ? b : a)
  return (
    <SB title="Template Performance" style={{ marginBottom: 16 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ borderBottom: '1px solid #f0f0f0' }}>
          {['Template', 'Used', 'Reply rate', 'Trend'].map(h => (
            <th key={h} style={{ padding: '4px 8px', textAlign: 'left', fontSize: 10.5, color: C.muted, fontWeight: 700, letterSpacing: .3 }}>{h}</th>
          ))}
        </tr></thead>
        <tbody>
          {TEMPLATE_PERF.map(t => {
            const isBest = t === best, isLow = t.replyRate < 20
            return (
              <tr key={t.name} style={{ borderBottom: '1px solid #f9f9f9', background: isBest ? '#F0FDF4' : '' }}>
                <td style={{ padding: '7px 8px', fontWeight: isBest ? 600 : 400 }}>{t.name}{isBest && ' ★'}</td>
                <td style={{ padding: '7px 8px', color: C.muted }}>{t.used}</td>
                <td style={{ padding: '7px 8px' }}>
                  <span style={{ fontWeight: 600, color: t.replyRate >= 30 ? C.green : isLow ? C.amber : C.blue }}>{t.replyRate}%</span>
                  {isLow && <span style={{ fontSize: 10, color: C.amber, marginLeft: 4 }}>Low</span>}
                </td>
                <td style={{ padding: '7px 8px', color: t.trend === '↑' ? C.green : t.trend === '↓' ? C.amber : C.muted, fontSize: 16 }}>{t.trend}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </SB>
  )
}
