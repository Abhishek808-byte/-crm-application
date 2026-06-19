import { useState } from 'react'
import { Globe, Mail, Phone, Calendar, Target, Building2 } from 'lucide-react'
import { C, SC, API_BASE } from '../../shared/constants'
import { Av, Badge, StagePill, Ring, Btn, Inp, Txa, SB, Modal, DmBadge, ProductChip } from '../../shared/components/index'
import { completenessScore, confidenceLevel } from './StageHelpers'

export function CrmContactModal({ lead, onClose, onUpdate }) {
  const [form, setForm] = useState({
    name: lead.name || '',
    title: lead.title || '',
    company: lead.company || '',
    email: lead.email || '',
    phone: lead.phone || '',
    location: lead.location || '',
    industry: lead.industry || '',
    domain: lead.domain || '',
    avatar: lead.avatar || '',
    source: lead.source || '',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); setSaved(false) }

  async function handleSave() {
    setSaving(true)
    const updated = { ...lead, ...form }
    onUpdate(updated)
    if (lead._mid) {
      await fetch(`${API_BASE}/leads/${lead._mid}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      }).catch(() => { })
    }
    setSaving(false); setSaved(true)
    setTimeout(onClose, 600)
  }

  const Field = ({ label, children }) => (
    <div style={{
      display: 'flex', alignItems: 'center', padding: '9px 0',
      borderBottom: '1px solid #f3f4f6', gap: 0
    }}>
      <div style={{ width: 160, fontSize: 12.5, color: '#6b7280', fontWeight: 500, flexShrink: 0 }}>{label}</div>
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  )
  const inputStyle = {
    width: '100%', border: 'none', outline: 'none', fontSize: 13,
    color: '#111827', background: 'transparent', padding: '2px 4px', borderRadius: 4
  }
  const editStyle = {
    ...inputStyle, background: '#f9fafb', border: '1px solid #e5e7eb',
    padding: '4px 8px', borderRadius: 6
  }

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.3)', zIndex: 200 }}
        onClick={onClose} />
      <div style={{
        position: 'fixed', top: '50%', left: '50%',
        transform: 'translate(-50%,-50%)',
        width: 660, maxHeight: '88vh', background: '#fff', borderRadius: 14,
        boxShadow: '0 20px 60px rgba(0,0,0,.18)', zIndex: 210,
        display: 'flex', flexDirection: 'column', overflow: 'hidden'
      }}>

        {/* Modal header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 20px', borderBottom: '1px solid #f0f0f0', flexShrink: 0
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Contact</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{
              fontSize: 11, color: '#9ca3af', fontWeight: 600,
              background: '#f3f4f6', padding: '2px 8px', borderRadius: 10
            }}>
              #{lead._mid?.slice(-6).toUpperCase() || 'LOCAL'}
            </div>
            <button onClick={onClose}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 20, color: '#9ca3af', lineHeight: 1, padding: '0 4px'
              }}>×</button>
          </div>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left sidebar */}
          <div style={{
            width: 140, borderRight: '1px solid #f0f0f0', padding: '20px 12px',
            display: 'flex', flexDirection: 'column', gap: 2, flexShrink: 0, background: '#fafafa'
          }}>
            {/* Avatar */}
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              marginBottom: 16, gap: 8
            }}>
              <Av name={form.name} size={52} src={form.avatar || undefined} />
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: 12, fontWeight: 700, color: '#111827',
                  lineHeight: 1.3, wordBreak: 'break-word'
                }}>{form.name}</div>
              </div>
            </div>
            {[['👤', 'Profile'], ['🗑️', 'Delete']].map(([icon, label]) => (
              <button key={label}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px',
                  borderRadius: 7, border: 'none', background: label === 'Profile' ? '#ede9fe' : 'transparent',
                  cursor: 'pointer', fontSize: 12.5, fontWeight: label === 'Profile' ? 600 : 400,
                  color: label === 'Delete' ? '#EF4444' : label === 'Profile' ? '#7C3AED' : '#374151',
                  textAlign: 'left', width: '100%'
                }}>
                <span>{icon}</span>{label}
              </button>
            ))}
          </div>

          {/* Main content */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px 20px' }}>
            {/* Name row */}
            <div style={{ padding: '18px 0 4px', marginBottom: 4 }}>
              <input value={form.name} onChange={e => set('name', e.target.value)}
                style={{
                  fontSize: 20, fontWeight: 700, color: '#111827', border: 'none',
                  outline: 'none', width: '100%', background: 'transparent'
                }}
                placeholder="Full name" />
              <input value={form.title} onChange={e => set('title', e.target.value)}
                style={{
                  fontSize: 13, color: '#6b7280', border: 'none', outline: 'none',
                  width: '100%', background: 'transparent', marginTop: 2
                }}
                placeholder="Title…" />
            </div>

            {/* Fields */}
            <Field label="Company">
              <input value={form.company} onChange={e => set('company', e.target.value)}
                style={editStyle} placeholder="Company name" />
            </Field>
            <Field label="Title">
              <input value={form.title} onChange={e => set('title', e.target.value)}
                style={editStyle} placeholder="Designation" />
            </Field>
            <Field label="Email">
              <input value={form.email} onChange={e => set('email', e.target.value)}
                style={editStyle} placeholder="email@company.com" />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={e => set('phone', e.target.value)}
                style={editStyle} placeholder="+1 (555) 000-0000" />
            </Field>
            <Field label="Location">
              <input value={form.location} onChange={e => set('location', e.target.value)}
                style={editStyle} placeholder="City, Country" />
            </Field>
            <Field label="Industry">
              <input value={form.industry} onChange={e => set('industry', e.target.value)}
                style={editStyle} placeholder="e.g. SaaS, Fintech" />
            </Field>
            <Field label="Domain">
              <input value={form.domain} onChange={e => set('domain', e.target.value)}
                style={editStyle} placeholder="company.com" />
            </Field>
            <Field label="Source">
              <input value={form.source} onChange={e => set('source', e.target.value)}
                style={editStyle} placeholder="visitor.iq, LinkedIn…" />
            </Field>
            <Field label="Avatar URL">
              <input value={form.avatar} onChange={e => set('avatar', e.target.value)}
                style={editStyle} placeholder="https://…/photo.jpg" />
            </Field>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '12px 20px', borderTop: '1px solid #f0f0f0',
          display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, background: '#fafafa'
        }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '3px 10px', borderRadius: 20,
            background: '#8B5CF620', border: '1px solid #8B5CF640'
          }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#8B5CF6', display: 'inline-block' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#8B5CF6' }}>{form.company || 'Lead'}</span>
          </div>
          <div style={{ flex: 1 }} />
          <Btn size="sm" variant="default" onClick={onClose}>Cancel</Btn>
          <Btn size="sm" variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save changes'}
          </Btn>
        </div>
      </div>
    </>
  )
}
