import { useState } from 'react'
import { Hash } from 'lucide-react'
import {
  C, SC, INTEREST_LEVEL_COLOR, INTEREST_STAGE_ICON, DM_META
} from '../../lib/constants'
import { avatarColor, initials } from '../../lib/utils'

export function Av({ name = '?', size = 32, ring, src }) {
  const bg = avatarColor(name)
  if (src) return (
    <img src={src} alt={name} style={{
      width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0,
      outline: ring ? `2.5px solid ${ring}` : 'none', outlineOffset: 1,
    }} onError={e => { e.target.style.display = 'none' }}/>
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

export function Badge({ children, color = C.primary, bg, style: sx = {} }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px',
      borderRadius: 999, fontSize: 12, fontWeight: 500,
      background: bg || color + '14', color,
      border: `1px solid ${color}25`, ...sx
    }}>
      {children}
    </span>
  )
}

export function DmBadge({ type = 'unknown', size = 'sm' }) {
  const m = DM_META[type] || DM_META.unknown
  if (size === 'xs') return (
    <span title={m.label} style={{ fontSize:9.5, fontWeight:700, padding:'1px 5px', borderRadius:6,
      background:m.bg, color:m.color, flexShrink:0 }}>{m.short}</span>
  )
  return (
    <span style={{ fontSize:10.5, fontWeight:600, padding:'2px 7px', borderRadius:8,
      background:m.bg, color:m.color, border:`1px solid ${m.color}30`, flexShrink:0 }}>{m.label}</span>
  )
}

export function ProductChip({ interest, onRemove }) {
  const name = interest.productId?.name || interest.name || '—'
  const color = INTEREST_LEVEL_COLOR[interest.level] || '#6B7280'
  const icon  = INTEREST_STAGE_ICON[interest.stage] || '○'
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'3px 8px',
      borderRadius:20, background:color+'15', border:`1px solid ${color}30`, fontSize:11, fontWeight:500 }}>
      <span style={{ color }}>{icon}</span>
      <span style={{ color:'#374151' }}>{name}</span>
      {onRemove && <span onClick={onRemove} style={{ cursor:'pointer', color:'#9CA3AF', fontSize:12, lineHeight:1 }}>×</span>}
    </span>
  )
}

export function StagePill({ stage }) {
  const s = SC[stage] || SC.crm
  const labels = { crm: 'CRM Ingestion', icp: 'ICP Engine', qualification: 'Qualified', email_review: 'Outreach', response: 'Responded', demo: 'Demo', won: 'Won', disqualified: 'Disqualified' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px',
      borderRadius: 6, fontSize: 11, fontWeight: 600,
      background: s.bg, color: s.color, border: `1px solid ${s.border || s.color + '30'}`,
      whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
      {labels[stage] || stage}
    </span>
  )
}

export function Ring({ score = 0, size = 48 }) {
  const r = 16, stroke = 3, circ = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, score)) / 100
  const color = score >= 80 ? C.green : score >= 60 ? C.primary : C.amber
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <circle cx={20} cy={20} r={r} fill="none" stroke="#f0f0f0" strokeWidth={stroke} />
      <circle cx={20} cy={20} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
        strokeLinecap="round" transform="rotate(-90 20 20)" />
      <text x={20} y={20} textAnchor="middle" dominantBaseline="middle"
        fontSize={10} fontWeight={700} fill={color} fontFamily="DM Sans,sans-serif">
        {score}
      </text>
    </svg>
  )
}

export function Btn({ children, variant = 'default', size = 'md', onClick, disabled, style: sx = {} }) {
  const [hov, setHov] = useState(false)
  const base = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    border: 'none', borderRadius: 10, cursor: disabled ? 'not-allowed' : 'pointer', fontWeight: 500,
    fontFamily: 'inherit', transition: 'all .14s ease', flexShrink: 0, opacity: disabled ? 0.5 : 1,
    letterSpacing: '-0.01em', lineHeight: 1,
  }
  const sizes = {
    xs: { height: 28,  padding: '0 10px', fontSize: 12,   borderRadius: 7 },
    sm: { height: 34,  padding: '0 14px', fontSize: 13,   borderRadius: 9 },
    md: { height: 40,  padding: '0 18px', fontSize: 14,   borderRadius: 10 },
  }
  const V = {
    default: { background: hov ? C.bg : '#fff', color: C.sub, border: `1px solid ${hov ? C.border : C.border}`, boxShadow: C.shadow },
    primary: { background: hov ? C.primaryHover : C.primary, color: '#fff', boxShadow: hov ? '0 4px 14px rgba(37,99,235,.30)' : '0 1px 3px rgba(37,99,235,.20)', border: 'none' },
    green:   { background: hov ? '#16A34A' : C.green,  color: '#fff', boxShadow: hov ? '0 4px 12px rgba(34,197,94,.28)' : 'none', border: 'none' },
    blue:    { background: hov ? '#1D4ED8' : C.blue,   color: '#fff', boxShadow: hov ? '0 4px 12px rgba(37,99,235,.28)' : 'none', border: 'none' },
    red:     { background: hov ? '#DC2626' : C.red,    color: '#fff', boxShadow: hov ? '0 4px 12px rgba(239,68,68,.28)' : 'none', border: 'none' },
    amber:   { background: hov ? '#D97706' : C.amber,  color: '#fff', boxShadow: 'none', border: 'none' },
    ghost:   { background: hov ? C.bg : 'transparent', color: hov ? C.text : C.muted, border: `1px solid ${hov ? C.border : 'transparent'}` },
    purple:  { background: hov ? '#6D28D9' : C.purple, color: '#fff', boxShadow: hov ? '0 4px 12px rgba(124,58,237,.28)' : 'none', border: 'none' },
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

export function Inp({ label, value, onChange, placeholder, type = 'text', style: sx = {} }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {label && <label style={{ fontSize: 12, fontWeight: 500, color: C.sub, letterSpacing: 0 }}>{label}</label>}
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{
          height: 40, padding: '0 12px', borderRadius: 10, border: `1px solid ${C.border}`,
          fontSize: 14, color: C.text, outline: 'none', background: '#fff',
          transition: 'border-color .15s, box-shadow .15s', boxSizing: 'border-box', ...sx
        }} />
    </div>
  )
}

export function Txa({ label, value, onChange, placeholder, rows = 4, style: sx = {} }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {label && <label style={{ fontSize: 12, fontWeight: 500, color: C.sub, letterSpacing: 0 }}>{label}</label>}
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
        style={{
          padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.border}`,
          fontSize: 14, color: C.text, outline: 'none', resize: 'vertical', background: '#fff',
          transition: 'border-color .15s, box-shadow .15s', boxSizing: 'border-box', ...sx
        }} />
    </div>
  )
}

export function SB({ title, children, action, style: sx = {} }) {
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', boxShadow: C.shadow, ...sx }}>
      {(title || action) && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 16px', borderBottom: `1px solid ${C.borderLight}`,
        }}>
          {title && <span style={{ fontSize: 13, fontWeight: 700, color: C.text, letterSpacing: '-.01em' }}>{title}</span>}
          {action}
        </div>
      )}
      <div style={{ padding: '14px 16px' }}>{children}</div>
    </div>
  )
}

export function St({ value, label, subtitle, color = C.primary, style: sx = {} }) {
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 20px', boxShadow: C.shadow, ...sx }}>
      <div style={{ fontSize: 26, fontWeight: 700, color, letterSpacing: -1 }}>{value}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginTop: 2 }}>{label}</div>
      {subtitle && <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>{subtitle}</div>}
    </div>
  )
}

export function PH({ title, subtitle, action, style: sx = {} }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, ...sx }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: '-.03em', margin: 0 }}>{title}</h1>
        {subtitle && <p style={{ fontSize: 14, color: C.muted, marginTop: 4, margin: '4px 0 0' }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function ES({ icon, message }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '56px 24px', color: C.light
    }}>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: C.borderLight, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
        {icon || <Hash size={22} strokeWidth={1.5} color={C.lighter} />}
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 500, color: C.muted }}>{message}</div>
    </div>
  )
}
