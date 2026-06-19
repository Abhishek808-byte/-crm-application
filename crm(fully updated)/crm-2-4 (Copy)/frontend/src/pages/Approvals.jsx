import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, CheckCircle, XCircle, Clock, User, AlertCircle, ChevronDown, ChevronRight, Copy, Check } from 'lucide-react'
import { AiKruiseApi } from '../api/AiKruise.api'
import { C } from '../lib/constants'

// ── Detect task type ──────────────────────────────────────────────────────────
function getTaskType(task) {
  const wf = (task.workflow_name || '').toLowerCase()
  const title = (task.title || '').toLowerCase()
  if (wf.includes('content') || title.includes('content') || title.includes('social')) return 'content_gen'
  return 'lead_review'
}

// ── Try to extract JSON from a mixed text+JSON message ────────────────────────
function extractJSON(message = '') {
  const match = message.match(/\{[\s\S]*\}/)
  if (!match) return null
  try { return JSON.parse(match[0]) } catch { return null }
}

// ── Parse lead-review message (key:value format) ──────────────────────────────
function parseLeadMessage(message = '') {
  if (!message) return { fields: [] }
  const flat = message.replace(/\n/g, ' ').replace(/\s{2,}/g, ' ').trim()
  const KEYS = ['Name', 'Company', 'Title', 'Industry', 'AI Score', 'Tier', 'ICP Match', 'Reasoning']
  const fields = []
  let remaining = flat
  for (let i = 0; i < KEYS.length; i++) {
    const key = KEYS[i]; const nextKey = KEYS[i + 1]
    const keyPattern = new RegExp(`${key}:\\s*`, 'i')
    const nextPattern = nextKey ? new RegExp(`${nextKey}:\\s*`, 'i') : null
    const startMatch = remaining.match(keyPattern)
    if (!startMatch) continue
    const startIdx = remaining.indexOf(startMatch[0]) + startMatch[0].length
    const afterKey = remaining.slice(startIdx)
    let value = ''
    if (nextPattern) {
      const nextMatch = afterKey.match(nextPattern)
      value = nextMatch ? afterKey.slice(0, afterKey.indexOf(nextMatch[0])).trim() : afterKey.trim()
    } else {
      const footerMatch = afterKey.match(/Please\s+/i)
      value = footerMatch ? afterKey.slice(0, afterKey.indexOf(footerMatch[0])).trim() : afterKey.trim()
    }
    value = value.replace(/[.,;]+$/, '').trim()
    if (value) fields.push({ key, value })
    const consumed = startMatch[0] + value
    const idx = remaining.indexOf(consumed)
    if (idx !== -1) remaining = remaining.slice(idx + consumed.length)
  }
  return { fields }
}

// ── Content Section Block ─────────────────────────────────────────────────────
function ContentBlock({ icon, label, children, accent = '#0EA5E9' }) {
  const [open, setOpen] = useState(true)
  return (
    <div style={{ border: `1px solid ${accent}20`, borderLeft: `3px solid ${accent}`, borderRadius: 8, overflow: 'hidden', marginBottom: 10 }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: accent + '08', cursor: 'pointer' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 14 }}>{icon}</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: .5 }}>{label}</span>
        </div>
        <span style={{ color: C.muted }}>{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</span>
      </div>
      {open && <div style={{ padding: '10px 14px', background: '#fff' }}>{children}</div>}
    </div>
  )
}

// ── Content Generation task body ──────────────────────────────────────────────
function ContentGenBody({ data, rawMessage }) {
  const [copied, setCopied] = useState('')
  const copy = (key, text) => {
    navigator.clipboard.writeText(text).then(() => { setCopied(key); setTimeout(() => setCopied(''), 2000) })
  }

  if (!data) {
    return (
      <div style={{ background: '#F9FAFB', borderRadius: 8, padding: '12px 14px', fontSize: 13, color: C.sub, lineHeight: 1.65, whiteSpace: 'pre-line' }}>
        {rawMessage}
      </div>
    )
  }

  const CopyBtn = ({ k, text }) => (
    <button
      onClick={() => copy(k, text)}
      style={{ padding: '2px 8px', borderRadius: 5, border: '1px solid #E5E7EB', background: copied === k ? '#ECFDF5' : '#fff', color: copied === k ? '#059669' : C.muted, fontSize: 10.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3, marginLeft: 6 }}>
      {copied === k ? <><Check size={9} /> Copied</> : <><Copy size={9} /> Copy</>}
    </button>
  )

  const Field = ({ label, value }) => (
    <div style={{ marginBottom: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 13, color: C.text, lineHeight: 1.6 }}>{value}</div>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {/* Summary header */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 20px', background: '#F9FAFB', borderRadius: 8, padding: '12px 14px', marginBottom: 8 }}>
        {data.topic && <Field label="Topic" value={data.topic} />}
        {data.content_angle && <Field label="Content Angle" value={data.content_angle} />}
        {data.brand_name && <Field label="Brand" value={data.brand_name} />}
        {data.target_audience && <Field label="Target Audience" value={data.target_audience} />}
      </div>

      {/* Instagram */}
      {data.instagram && (
        <ContentBlock icon="📸" label="Instagram" accent="#E1306C">
          {data.instagram.caption && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5 }}>Caption</span>
                <CopyBtn k="ig_caption" text={data.instagram.caption} />
              </div>
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, background: '#FDF2F8', borderRadius: 6, padding: '8px 10px' }}>
                {data.instagram.caption}
              </div>
            </div>
          )}
          {data.instagram.hashtags?.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, marginBottom: 6 }}>Hashtags</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {data.instagram.hashtags.map((h, i) => (
                  <span key={i} style={{ fontSize: 11.5, background: '#FDF2F8', color: '#9D174D', padding: '2px 8px', borderRadius: 20, fontWeight: 500 }}>{h}</span>
                ))}
              </div>
            </div>
          )}
          {data.instagram.image_prompt && (
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, marginBottom: 4 }}>Image Prompt</div>
              <div style={{ fontSize: 12, color: C.sub, fontStyle: 'italic', lineHeight: 1.6, background: '#F9FAFB', borderRadius: 6, padding: '6px 10px' }}>
                {data.instagram.image_prompt}
              </div>
            </div>
          )}
        </ContentBlock>
      )}

      {/* LinkedIn */}
      {data.linkedin && (
        <ContentBlock icon="💼" label="LinkedIn" accent="#0077B5">
          {typeof data.linkedin === 'string' ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }}>
                <CopyBtn k="linkedin" text={data.linkedin} />
              </div>
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{data.linkedin}</div>
            </div>
          ) : (
            <>
              {data.linkedin.post && (
                <div style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5 }}>Post</span>
                    <CopyBtn k="li_post" text={data.linkedin.post} />
                  </div>
                  <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{data.linkedin.post}</div>
                </div>
              )}
              {data.linkedin.hashtags?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {data.linkedin.hashtags.map((h, i) => (
                    <span key={i} style={{ fontSize: 11.5, background: '#EFF6FF', color: '#0077B5', padding: '2px 8px', borderRadius: 20 }}>{h}</span>
                  ))}
                </div>
              )}
            </>
          )}
        </ContentBlock>
      )}

      {/* Carousel Slides */}
      {data.carousel_slides?.length > 0 && (
        <ContentBlock icon="🎠" label={`Carousel (${data.carousel_slides.length} slides)`} accent="#7C3AED">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.carousel_slides.map((slide, i) => (
              <div key={i} style={{ background: '#F5F3FF', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#7C3AED', marginBottom: 4 }}>Slide {slide.slide || i + 1}{slide.title ? ` — ${slide.title}` : ''}</div>
                <div style={{ fontSize: 13, color: C.text, lineHeight: 1.65 }}>{slide.content || slide.text || ''}</div>
              </div>
            ))}
          </div>
        </ContentBlock>
      )}

      {/* Blog Summary */}
      {data.blog_summary && (
        <ContentBlock icon="📰" label="Blog Summary" accent="#059669">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}>
            <CopyBtn k="blog" text={data.blog_summary} />
          </div>
          <div style={{ fontSize: 13, color: C.text, lineHeight: 1.75 }}>{data.blog_summary}</div>
        </ContentBlock>
      )}

      {/* Twitter / X */}
      {(data.twitter || data.tweet) && (
        <ContentBlock icon="𝕏" label="Twitter / X" accent="#111827">
          <div style={{ fontSize: 13, color: C.text, lineHeight: 1.65 }}>{data.twitter || data.tweet}</div>
        </ContentBlock>
      )}

      {/* CTA */}
      {data.cta && (
        <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 14 }}>🎯</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: .5, marginBottom: 2 }}>Call to Action</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{data.cta}</div>
          </div>
          <CopyBtn k="cta" text={data.cta} />
        </div>
      )}

      {/* Keywords */}
      {data.keywords?.length > 0 && (
        <div style={{ marginTop: 4 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, marginBottom: 6 }}>Keywords</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {data.keywords.map((k, i) => (
              <span key={i} style={{ fontSize: 11.5, background: '#F3F4F6', color: C.sub, padding: '2px 9px', borderRadius: 20, border: '1px solid #E5E7EB' }}>{k}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Lead Review task body ─────────────────────────────────────────────────────
function LeadReviewBody({ task }) {
  const { fields } = parseLeadMessage(task.task_payload?.message || '')
  const scoreField     = fields.find(f => f.key === 'AI Score')
  const scoreNum       = scoreField ? parseInt(scoreField.value) : null
  const scoreColor     = scoreNum >= 75 ? '#059669' : scoreNum >= 50 ? '#D97706' : '#DC2626'
  const icpField       = fields.find(f => f.key === 'ICP Match')
  const icpTrue        = icpField?.value?.toLowerCase() === 'true'
  const tierField      = fields.find(f => f.key === 'Tier')
  const reasoningField = fields.find(f => f.key === 'Reasoning')
  const leadFields     = fields.filter(f => ['Name', 'Company', 'Title', 'Industry'].includes(f.key))

  if (fields.length === 0) {
    return (
      <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.65, whiteSpace: 'pre-line', background: '#F9FAFB', borderRadius: 8, padding: '12px 14px' }}>
        {task.task_payload?.message || '(no message)'}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', gap: 20 }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {leadFields.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px' }}>
            {leadFields.map(({ key, value }) => (
              <div key={key}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, marginBottom: 2 }}>{key}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{value || '—'}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {scoreField && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#fff', border: `1.5px solid ${scoreColor}`, borderRadius: 8, padding: '6px 12px' }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: scoreColor, textTransform: 'uppercase', letterSpacing: .5 }}>AI Score</span>
              <span style={{ fontSize: 20, fontWeight: 800, color: scoreColor, lineHeight: 1 }}>{scoreNum ?? '—'}</span>
              <span style={{ fontSize: 10, color: scoreColor, opacity: .7 }}>/100</span>
            </div>
          )}
          {tierField?.value && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#FFFBEB', border: '1.5px solid #D97706', borderRadius: 8, padding: '6px 12px' }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#92400E', textTransform: 'uppercase', letterSpacing: .5 }}>Tier</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#D97706' }}>{tierField.value}</span>
            </div>
          )}
          {icpField && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: icpTrue ? '#ECFDF5' : '#FEF2F2', border: `1.5px solid ${icpTrue ? '#059669' : '#DC2626'}`, borderRadius: 8, padding: '6px 12px' }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: icpTrue ? '#065F46' : '#991B1B', textTransform: 'uppercase', letterSpacing: .5 }}>ICP Match</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: icpTrue ? '#059669' : '#DC2626' }}>{icpTrue ? 'Yes' : 'No'}</span>
            </div>
          )}
        </div>
      </div>
      {reasoningField?.value && (
        <div style={{ flex: 1, background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 8, padding: '12px 14px' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, marginBottom: 6 }}>AI Reasoning</div>
          <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.65 }}>{reasoningField.value}</div>
        </div>
      )}
    </div>
  )
}

// ── Single task card ──────────────────────────────────────────────────────────
function ApprovalCard({ task, onDecision, deciding }) {
  const [comment, setComment]   = useState('')
  const [expanded, setExpanded] = useState(true)

  const taskType = getTaskType(task)
  const isContentGen = taskType === 'content_gen'

  const allowed = task.task_payload?.allowed_decisions || ['approve', 'reject']
  const labels  = task.task_payload?.decision_labels || {}
  const label   = (d) => labels[d] || (d.charAt(0).toUpperCase() + d.slice(1))

  // For content gen: extract JSON from message
  const rawMessage  = task.task_payload?.message || ''
  const contentData = isContentGen ? extractJSON(rawMessage) : null

  // Accent colour and icon by type
  const accentColor = isContentGen ? '#0EA5E9' : '#DB2777'
  const headerIcon  = isContentGen ? '📝' : null

  // Header title
  const headerTitle = task.title || (isContentGen ? 'Content Review' : 'Lead Review')

  return (
    <div style={{
      background: '#fff',
      border: `1px solid ${accentColor}20`,
      borderLeft: `4px solid ${accentColor}`,
      borderRadius: 12, overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(0,0,0,.06)', transition: 'box-shadow .15s',
    }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,.08)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,.06)'}
    >
      {/* Header */}
      <div style={{ padding: '13px 18px', borderBottom: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 38, height: 38, borderRadius: '50%', background: `linear-gradient(135deg, ${accentColor}, ${accentColor}99)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: headerIcon ? 18 : 13, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
          {headerIcon || headerTitle.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {headerTitle}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: C.muted, fontFamily: 'monospace' }}>#{task.task_id?.slice(0, 16)}</span>
            {task.workflow_name && (
              <span style={{ fontSize: 11, color: accentColor, background: accentColor + '12', padding: '1px 7px', borderRadius: 20, fontWeight: 600 }}>
                {task.workflow_name}
              </span>
            )}
            {task.created_at && (
              <span style={{ fontSize: 11, color: C.muted, display: 'flex', alignItems: 'center', gap: 3 }}>
                <Clock size={10} /> {new Date(task.created_at).toLocaleString()}
              </span>
            )}
          </div>
        </div>
        <button onClick={() => setExpanded(e => !e)}
          style={{ padding: 6, borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', cursor: 'pointer', display: 'flex', color: C.muted }}>
          {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </button>
      </div>

      {expanded && (
        <div style={{ padding: '16px 18px' }}>
          {/* Task-type-specific body */}
          {isContentGen
            ? <ContentGenBody data={contentData} rawMessage={rawMessage} />
            : <LeadReviewBody task={task} />
          }

          {/* Comment + Decision buttons */}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #F3F4F6' }}>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Add a note for this decision (optional)…"
              rows={2}
              style={{ width: '100%', padding: '8px 12px', fontSize: 12.5, borderRadius: 8, border: '1.5px solid #E5E7EB', background: '#F9FAFB', fontFamily: 'inherit', outline: 'none', resize: 'none', boxSizing: 'border-box', marginBottom: 12, transition: 'border-color .15s' }}
              onFocus={e => e.target.style.borderColor = accentColor}
              onBlur={e => e.target.style.borderColor = '#E5E7EB'}
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {allowed.map(decision => {
                const isApprove = decision === 'approve'
                const isReject  = decision === 'reject'
                const bg = isApprove ? '#059669' : isReject ? '#DC2626' : '#D97706'
                return (
                  <button key={decision} disabled={deciding}
                    onClick={() => onDecision(task.task_id, decision, comment)}
                    style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: deciding ? '#D1D5DB' : bg, color: '#fff', fontSize: 13, fontWeight: 600, cursor: deciding ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: deciding ? 'none' : `0 1px 4px ${bg}40`, transition: 'opacity .15s' }}
                    onMouseEnter={e => { if (!deciding) e.currentTarget.style.opacity = '.88' }}
                    onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                    {deciding
                      ? <span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin .7s linear infinite' }} />
                      : isApprove ? <CheckCircle size={14} />
                      : isReject  ? <XCircle size={14} />
                      : null}
                    {label(decision)}
                  </button>
                )
              })}
              {task.created_at && (
                <span style={{ marginLeft: 'auto', fontSize: 11, color: C.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={10} /> {new Date(task.created_at).toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Approvals page ────────────────────────────────────────────────────────────
export function ApprovalsPage({ onCountChange }) {
  const [tasks, setTasks]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [deciding, setDeciding] = useState(false)
  const [toast, setToast]       = useState(null)

  const isConfigured = Boolean(
    import.meta.env.VITE_AIKRUISE_WORKFLOW_ID && import.meta.env.VITE_AIKRUISE_JWT &&
    !import.meta.env.VITE_AIKRUISE_WORKFLOW_ID.startsWith('REPLACE')
  )

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 3500)
  }

  const loadTasks = useCallback(async () => {
    if (!isConfigured) { setLoading(false); return }
    try {
      const data = await AiKruiseApi.pendingTasks()
      const items = data.items || []
      setTasks(items); onCountChange?.(items.length)
    } catch (e) { showToast(e.message, 'error') }
    finally { setLoading(false) }
  }, [isConfigured, onCountChange])

  useEffect(() => { loadTasks() }, [loadTasks])
  useEffect(() => {
    if (!isConfigured) return
    const interval = setInterval(() => loadTasks(), 15000)
    return () => clearInterval(interval)
  }, [isConfigured, loadTasks])

  const handleDecision = async (taskId, decision, comment) => {
    setDeciding(true)
    try {
      await AiKruiseApi.completeTask(taskId, decision, comment)
      showToast(`Decision "${decision}" submitted`)
      await loadTasks()
    } catch (e) { showToast(e.message, 'error') }
    finally { setDeciding(false) }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '14px 28px 12px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #FDF2F8, #FCE7F3)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #FBCFE8' }}>
              <User size={16} color="#DB2777" />
            </div>
            <div>
              <h1 style={{ fontSize: 17, fontWeight: 700, color: C.text, margin: 0 }}>Approvals</h1>
              <p style={{ fontSize: 12, color: C.muted, margin: '2px 0 0' }}>Human review tasks from AI workflow runs</p>
            </div>
            {tasks.length > 0 && (
              <span style={{ fontSize: 11, fontWeight: 700, color: '#DB2777', background: '#FDF2F8', padding: '3px 10px', borderRadius: 20, border: '1px solid #FBCFE8' }}>
                {tasks.length} pending
              </span>
            )}
          </div>
          <button onClick={loadTasks}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', fontSize: 12.5, fontWeight: 500, color: C.muted, cursor: 'pointer' }}
            onMouseEnter={e => e.currentTarget.style.background = '#F9FAFB'}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
        {!isConfigured && (
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: '#D97706', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8, padding: '7px 12px' }}>
            <AlertCircle size={13} />
            Set <code style={{ fontSize: 11 }}>VITE_AIKRUISE_WORKFLOW_ID</code> and <code style={{ fontSize: 11 }}>VITE_AIKRUISE_JWT</code> to activate.
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 300, gap: 14 }}>
            <span style={{ width: 32, height: 32, border: '3px solid #E5E7EB', borderTopColor: '#DB2777', borderRadius: '50%', display: 'inline-block', animation: 'spin .8s linear infinite' }} />
            <span style={{ fontSize: 13, color: C.muted }}>Loading pending approvals…</span>
          </div>
        ) : !isConfigured ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: C.muted }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <AlertCircle size={24} color="#D1D5DB" />
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: C.sub, marginBottom: 6 }}>AI Kruise not connected</div>
            <div style={{ fontSize: 13 }}>Configure your environment variables to view pending approvals.</div>
          </div>
        ) : tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <CheckCircle size={24} color="#059669" />
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: C.sub, marginBottom: 6 }}>All caught up!</div>
            <div style={{ fontSize: 13, color: C.muted }}>No pending approvals. Refresh to check for new ones.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 900 }}>
            {tasks.map(t => (
              <ApprovalCard key={t.task_id} task={t} onDecision={handleDecision} deciding={deciding} />
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: toast.type === 'error' ? '#DC2626' : '#059669', color: '#fff', padding: '10px 22px', borderRadius: 10, fontSize: 13, fontWeight: 600, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,.18)', animation: 'fadeUp .2s ease', whiteSpace: 'nowrap' }}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
