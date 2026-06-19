import { useState } from 'react'
import { Users, Search } from 'lucide-react'
import { C } from '../../lib/constants'
import { Av } from '../common/Atoms'
import { stageGroup } from '../../lib/utils'

export default function ContactListPanel({ leads, selectedId, onSelect }) {
  const [search, setSearch] = useState('')
  const filtered = leads.filter(l =>
    !search || `${l.name} ${l.company} ${l.email}`.toLowerCase().includes(search.toLowerCase())
  )
  return (
    <div style={{
      width: 256, background: '#fff', borderRight: `1px solid ${C.border}`,
      display: 'flex', flexDirection: 'column', flexShrink: 0,
      height: '100%', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '14px 12px 10px', borderBottom: `1px solid ${C.borderLight}`, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 9 }}>
          <Users size={14} strokeWidth={1.8} color={C.muted} />
          <span style={{ fontSize: 13, fontWeight: 700, color: C.text, letterSpacing: '-.01em' }}>Contacts</span>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: C.light, background: C.borderLight, padding: '1px 7px', borderRadius: 10 }}>{leads.length}</span>
        </div>
        <div style={{ position: 'relative' }}>
          <Search size={12} color={C.light} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search contacts…"
            style={{ width: '100%', padding: '7px 8px 7px 28px', borderRadius: 7, border: `1.5px solid ${C.border}`, fontSize: 12.5, outline: 'none', background: C.bg, boxSizing: 'border-box', transition: 'border-color .15s, background .15s' }}
            onFocus={e => { e.target.style.borderColor = C.primary; e.target.style.background = '#fff' }}
            onBlur={e => { e.target.style.borderColor = C.border; e.target.style.background = C.bg }} />
        </div>
      </div>
      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
        {filtered.length === 0 && (
          <div style={{ padding: '28px 14px', textAlign: 'center', color: C.light, fontSize: 12.5 }}>No contacts found</div>
        )}
        {filtered.map(l => {
          const isSelected = l.id === selectedId
          const sg = stageGroup(l.stage)
          return (
            <div key={l.id} onClick={() => onSelect(l)}
              style={{
                display: 'flex', alignItems: 'center', gap: 9, padding: '9px 12px',
                cursor: 'pointer', transition: 'background .1s',
                background: isSelected ? C.primaryBg : 'transparent',
                borderLeft: isSelected ? `3px solid ${C.primary}` : '3px solid transparent',
              }}
              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = C.borderLight }}
              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}>
              <Av name={l.name} size={32} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: isSelected ? 600 : 500, color: isSelected ? C.primary : C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.name}</div>
                <div style={{ fontSize: 11.5, color: C.light, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>{l.company}</div>
              </div>
              <span style={{ fontSize: 10, fontWeight: 600, color: sg.color, background: sg.bg, padding: '2px 6px', borderRadius: 6, flexShrink: 0, border: `1px solid ${sg.color}25`, whiteSpace: 'nowrap' }}>{sg.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
