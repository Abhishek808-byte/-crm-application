import { useState, useEffect, useRef } from 'react'
import { C, SC } from '../constants'
import { initials, avatarColor } from '../utils'

// ─── Avatar ───────────────────────────────────────────────────────────────────
export function Av({ name = '?', size = 32, ring, src }) {
  const bg = avatarColor(name)
  if (src) return (
    <img src={src} alt={name} style={{
      width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0,
      outline: ring ? `2.5px solid ${ring}` : 'none', outlineOffset: 1,
    }} onError={e => { e.target.style.display = 'none' }} />
  )
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', background: bg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: size * 0.38, fontWeight: 700, flexShrink: 0,
      outline: ring ? `2.5px solid ${ring}` : 'none', outlineOffset: 1,
    }}>
      {initials(name)}
    </div>
  )
}

// ─── Badge ────────────────────────────────────────────────────────────────────
export function Badge({ children, color = '#6366F1', bg, style: sx = {} }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px',
      borderRadius: 20, fontSize: 11, fontWeight: 600,
      background: bg || color + '18', color, ...sx
    }}>
      {children}
    </span>
  )
}

// ─── Decision Maker Badge ─────────────────────────────────────────────────────
const DM_META = {
  decision_maker: { label: 'Decision Maker', color: '#6366F1', bg: '#EEF2FF', short: 'DM' },
  influencer:     { label: 'Influencer',     color: '#0EA5E9', bg: '#F0F9FF', short: 'INF' },
  champion:       { label: 'Champion',       color: '#10B981', bg: '#ECFDF5', short: 'CHP' },
  end_user:       { label: 'End User',       color: '#F59E0B', bg: '#FFFBEB', short: 'USR' },
  blocker:        { label: 'Blocker',        color: '#EF4444', bg: '#FEF2F2', short: 'BLK' },
  unknown:        { label: 'Unknown',        color: '#9CA3AF', bg: '#F3F4F6', short: '?' },
}
export function DmBadge({ type = 'unknown', size = 'sm' }) {
  const m = DM_META[type] || DM_META.unknown
  if (size === 'xs') return (
    <span title={m.label} style={{ fontSize: 9.5, fontWeight: 700, padding: '1px 5px', borderRadius: 6, background: m.bg, color: m.color, flexShrink: 0 }}>{m.short}</span>
  )
  return (
    <span style={{ fontSize: 10.5, fontWeight: 600, padding: '2px 7px', borderRadius: 8, background: m.bg, color: m.color, border: `1px solid ${m.color}30`, flexShrink: 0 }}>{m.label}</span>
  )
}

// ─── Product Interest Chip ────────────────────────────────────────────────────
const INTEREST_LEVEL_COLOR = { high: '#10B981', medium: '#6366F1', low: '#9CA3AF' }
const INTEREST_STAGE_ICON  = { aware: '○', interested: '◎', evaluating: '◑', negotiating: '●', closed: '✓', not_interested: '✕' }
export function ProductChip({ interest, onRemove }) {
  const name  = interest.productId?.name || interest.name || '—'
  const color = INTEREST_LEVEL_COLOR[interest.level] || '#6B7280'
  const icon  = INTEREST_STAGE_ICON[interest.stage]  || '○'
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 20, background: color + '15', border: `1px solid ${color}30`, fontSize: 11, fontWeight: 500 }}>
      <span style={{ color }}>{icon}</span>
      <span style={{ color: '#374151' }}>{name}</span>
      {onRemove && <span onClick={onRemove} style={{ cursor: 'pointer', color: '#9CA3AF', fontSize: 12, lineHeight: 1 }}>×</span>}
    </span>
  )
}

// ─── Stage Pill ───────────────────────────────────────────────────────────────
export function StagePill({ stage }) {
  const s = SC[stage] || SC.crm
  const labels = { crm: 'CRM', icp: 'ICP', qualification: 'Qualified', email_review: 'Email', response: 'Responded', demo: 'Demo', won: 'Won', disqualified: 'Disqualified' }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: s.bg, color: s.color }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
      {labels[stage] || stage}
    </span>
  )
}

// ─── Score Ring ───────────────────────────────────────────────────────────────
export function Ring({ score = 0, size = 48 }) {
  const r = 16, stroke = 3, circ = 2 * Math.PI * r
  const pct   = Math.max(0, Math.min(100, score)) / 100
  const color = score >= 80 ? C.green : score >= 60 ? C.primary : C.amber
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <circle cx={20} cy={20} r={r} fill="none" stroke="#f0f0f0" strokeWidth={stroke} />
      <circle cx={20} cy={20} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
        strokeLinecap="round" transform="rotate(-90 20 20)" />
      <text x={20} y={20} textAnchor="middle" dominantBaseline="middle" fontSize={10} fontWeight={700} fill={color} fontFamily="DM Sans,sans-serif">{score}</text>
    </svg>
  )
}

// ─── Button ───────────────────────────────────────────────────────────────────
export function Btn({ children, variant = 'default', size = 'md', onClick, disabled, style: sx = {} }) {
  const [hov, setHov] = useState(false)
  const base = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5,
    border: 'none', borderRadius: 8, cursor: disabled ? 'not-allowed' : 'pointer', fontWeight: 600,
    fontFamily: 'inherit', transition: 'all .14s ease', flexShrink: 0, opacity: disabled ? 0.5 : 1,
    letterSpacing: '-.01em', lineHeight: 1,
  }
  const sizes = {
    xs: { padding: '3px 9px',  fontSize: 11,   borderRadius: 6 },
    sm: { padding: '5px 12px', fontSize: 12,   borderRadius: 7 },
    md: { padding: '8px 16px', fontSize: 13.5, borderRadius: 8 },
  }
  const V = {
    default: { background: hov ? '#F4F4F5' : '#fff', color: C.text, border: '1px solid ' + (hov ? '#D1D5DB' : '#E5E7EB'), boxShadow: hov ? C.shadow : '0 1px 2px rgba(0,0,0,.04)' },
    primary: { background: hov ? '#4F46E5' : C.primary, color: '#fff', boxShadow: hov ? '0 3px 10px rgba(99,102,241,.38)' : '0 1px 4px rgba(99,102,241,.22)' },
    green:   { background: hov ? '#059669' : C.green,   color: '#fff', boxShadow: hov ? '0 3px 10px rgba(16,185,129,.35)' : 'none' },
    blue:    { background: hov ? '#2563EB' : C.blue,    color: '#fff', boxShadow: hov ? '0 3px 10px rgba(59,130,246,.35)' : 'none' },
    red:     { background: hov ? '#DC2626' : C.red,     color: '#fff', boxShadow: hov ? '0 3px 10px rgba(239,68,68,.35)'  : 'none' },
    amber:   { background: hov ? '#D97706' : C.amber,   color: '#fff', boxShadow: 'none' },
    ghost:   { background: hov ? '#F3F4F6' : 'transparent', color: hov ? C.text : C.muted, border: '1px solid transparent' },
    purple:  { background: hov ? '#7C3AED' : C.purple,  color: '#fff', boxShadow: hov ? '0 3px 10px rgba(139,92,246,.35)' : 'none' },
  }
  return (
    <button onClick={disabled ? undefined : onClick}
      onMouseEnter={() => !disabled && setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ ...base, ...sizes[size], ...V[variant], ...sx }}>
      {children}
    </button>
  )
}

// ─── Input ────────────────────────────────────────────────────────────────────
export function Inp({ label, value, onChange, placeholder, type = 'text', style: sx = {} }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {label && <label style={{ fontSize: 12, fontWeight: 600, color: C.muted, letterSpacing: .3 }}>{label}</label>}
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13.5, color: C.text, outline: 'none', background: '#fff', ...sx }} />
    </div>
  )
}

// ─── Textarea ─────────────────────────────────────────────────────────────────
export function Txa({ label, value, onChange, placeholder, rows = 4, style: sx = {} }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {label && <label style={{ fontSize: 12, fontWeight: 600, color: C.muted, letterSpacing: .3 }}>{label}</label>}
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
        style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13.5, color: C.text, outline: 'none', resize: 'vertical', background: '#fff', ...sx }} />
    </div>
  )
}

// ─── Section Block ────────────────────────────────────────────────────────────
export function SB({ title, children, action, style: sx = {} }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, overflow: 'hidden', ...sx }}>
      {(title || action) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #f5f5f5' }}>
          {title && <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{title}</span>}
          {action}
        </div>
      )}
      <div style={{ padding: '14px 16px' }}>{children}</div>
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
export function St({ value, label, subtitle, color = C.primary, style: sx = {} }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '16px 20px', ...sx }}>
      <div style={{ fontSize: 26, fontWeight: 700, color, letterSpacing: -1 }}>{value}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginTop: 2 }}>{label}</div>
      {subtitle && <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>{subtitle}</div>}
    </div>
  )
}

// ─── Page Header ─────────────────────────────────────────────────────────────
export function PH({ title, subtitle, action, style: sx = {} }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, ...sx }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: -.4 }}>{title}</h1>
        {subtitle && <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────
export function ES({ icon = '◎', message }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px', color: C.light }}>
      <div style={{ fontSize: 36, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 13.5, fontWeight: 500 }}>{message}</div>
    </div>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ title, onClose, children, width = 480 }) {
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, width, maxWidth: 'calc(100vw - 32px)', maxHeight: '85vh', overflow: 'auto', animation: 'scaleIn .18s ease both', boxShadow: '0 20px 60px rgba(0,0,0,.18)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #f0f0f0', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>{title}</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: C.muted, lineHeight: 1, padding: '2px 6px', borderRadius: 6 }}>×</button>
        </div>
        <div style={{ padding: '20px' }}>{children}</div>
      </div>
    </div>
  )
}

// ─── Step Tracker ─────────────────────────────────────────────────────────────
const STEP_LABELS = { icp_scoring: 'ICP Scoring', news_enrichment: 'News Enrichment', email_draft: 'Email Draft', email_review_step: 'Email Review', qualification: 'Qualification' }
export function StepTrack({ steps }) {
  const done    = steps.filter(s => s.done).length
  const gaps    = steps.length - 1
  const linePct = gaps > 0 ? Math.min(100, (done / gaps) * 100) : 0
  return (
    <div>
      <div style={{ position: 'relative', height: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, height: 2, background: '#272736', borderRadius: 1 }} />
        <div style={{ position: 'absolute', left: 0, height: 2, background: '#10B981', borderRadius: 1, width: `${linePct}%`, transition: 'width .45s ease' }} />
        {steps.map(s => (
          <div key={s.id} style={{ width: s.active ? 13 : 10, height: s.active ? 13 : 10, borderRadius: '50%', zIndex: 1, background: s.done ? '#10B981' : s.active ? '#6366F1' : '#272736', border: s.active ? '2.5px solid #818cf8' : '2px solid transparent', boxShadow: s.active ? '0 0 0 3px rgba(99,102,241,.28)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .3s', flexShrink: 0, position: 'relative' }}>
            {s.done   && <span style={{ fontSize: 6, color: '#fff', fontWeight: 900 }}>✓</span>}
            {s.active && <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'rgba(255,255,255,.9)', animation: 'blink 1s infinite', display: 'block' }} />}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
        {steps.map((s, i) => (
          <span key={s.id} style={{ fontSize: 9, color: s.done ? '#34d399' : s.active ? '#818cf8' : '#4b5563', fontWeight: s.active ? 700 : 400, textAlign: i === 0 ? 'left' : i === steps.length - 1 ? 'right' : 'center', flex: 1 }}>
            {STEP_LABELS[s.id]?.split(' ')[0] || s.id}
          </span>
        ))}
      </div>
    </div>
  )
}

// ─── Toast ────────────────────────────────────────────────────────────────────
export function ToastItem({ toast, onDismiss }) {
  const isProgress = toast.type === 'progress'
  const isSuccess  = toast.type === 'success'
  const isError    = toast.type === 'error'
  const steps      = toast.steps || []
  const activeStep = steps.find(s => s.active)
  const doneCount  = steps.filter(s => s.done).length
  const bg     = isError ? '#180a0a' : isSuccess ? '#0a140e' : '#17171f'
  const border = isError ? '#4a1a1a' : isSuccess ? '#1e4030' : '#27273a'
  return (
    <div style={{ background: bg, borderRadius: 14, padding: '14px 16px', boxShadow: '0 12px 40px rgba(0,0,0,.55)', marginBottom: 8, width: 340, animation: 'fadeUp .18s ease both', border: `1px solid ${border}` }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: steps.length ? 10 : 0 }}>
        <div style={{ flexShrink: 0 }}>
          {isProgress && <div style={{ width: 15, height: 15, border: `2px solid ${C.primary}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />}
          {isSuccess  && <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'rgba(16,185,129,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ color: '#34d399', fontSize: 10, fontWeight: 900 }}>✓</span></div>}
          {isError    && <span style={{ color: C.red, fontSize: 15, fontWeight: 700 }}>✕</span>}
          {toast.type === 'info' && <span style={{ color: '#60a5fa', fontSize: 13 }}>ℹ</span>}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          {toast.leadName && <div style={{ fontSize: 10.5, color: '#4b5563', fontWeight: 500, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{toast.leadName}{toast.leadCompany ? ` · ${toast.leadCompany}` : ''}</div>}
          <div style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 600, lineHeight: 1.35 }}>
            {isProgress && activeStep ? <span>{STEP_LABELS[activeStep.id] || activeStep.id}<span style={{ color: '#4b5563', fontWeight: 400 }}> running…</span></span> : toast.msg}
          </div>
          {isProgress && steps.length > 0 && <div style={{ fontSize: 10, color: '#374151', marginTop: 3 }}>Step {doneCount + 1} of {steps.length}</div>}
        </div>
        {(!isProgress || toast.dismissible) && <button onClick={() => onDismiss(toast.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4b5563', fontSize: 17, lineHeight: 1, padding: '0 2px', flexShrink: 0, marginTop: -2 }}>×</button>}
      </div>
      {steps.length > 0 && <StepTrack steps={steps} />}
      {toast.progress != null && (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 10, color: '#4b5563' }}>{toast.progress.label}</span>
            <span style={{ fontSize: 10, color: '#4b5563' }}>{toast.progress.pct}%</span>
          </div>
          <div style={{ height: 2, background: '#272736', borderRadius: 1 }}>
            <div style={{ height: '100%', background: 'linear-gradient(90deg,#6366F1,#8B5CF6)', borderRadius: 1, width: `${toast.progress.pct}%`, transition: 'width .35s ease' }} />
          </div>
        </div>
      )}
    </div>
  )
}

export function ToastStack({ toasts, onDismiss }) {
  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 500, display: 'flex', flexDirection: 'column-reverse', alignItems: 'flex-end', pointerEvents: 'none' }}>
      {toasts.map(t => <div key={t.id} style={{ pointerEvents: 'all' }}><ToastItem toast={t} onDismiss={onDismiss} /></div>)}
    </div>
  )
}

// ─── Notifications Panel ──────────────────────────────────────────────────────
export function NotificationsPanel({ notifs, onClose, onRead, onLeadOpen }) {
  return (
    <div style={{ position: 'fixed', top: 52, right: 16, width: 340, background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, boxShadow: '0 8px 32px rgba(0,0,0,.12)', zIndex: 200, animation: 'fadeUp .15s ease both' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #f5f5f5' }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>Notifications</span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={onRead} style={{ fontSize: 11.5, color: C.primary, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Mark all read</button>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: 18, lineHeight: 1 }}>×</button>
        </div>
      </div>
      {notifs.length === 0 ? <ES icon='🔔' message='No notifications' /> : (
        notifs.map(n => (
          <div key={n.id} onClick={() => { n.lead && onLeadOpen(n.lead); onClose() }}
            style={{ padding: '11px 16px', borderBottom: '1px solid #f9f9f9', cursor: n.lead ? 'pointer' : 'default', background: n.read ? '#fff' : '#f5f5ff', transition: 'background .15s' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              {!n.read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: C.primary, marginTop: 4, flexShrink: 0 }} />}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12.5, color: C.text, lineHeight: 1.45 }}>{n.text}</div>
                <div style={{ fontSize: 11, color: C.light, marginTop: 3 }}>{n.ts}</div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
