import { useState, useRef, useEffect } from 'react'
import { C } from '../constants'
import { Av, Btn } from './index'

const NAV_ITEMS = [
  { key: 'home',       label: 'Home',             icon: '⊞', group: 'main' },
  { key: 'contact',    label: 'Contact',           icon: '◉', group: 'main' },
  { key: 'tasks',      label: 'Tasks',             icon: '✓', group: 'main' },
  { key: 'automation', label: 'Automation',        icon: '▷', group: 'main' },
  { key: 'analytics',  label: 'Analytics/Reports', icon: '∥', group: 'main' },
  { key: 'settings',   label: 'Settings',          icon: '⚙', group: 'bottom' },
]

export function Sidebar({ active, setActive, col, leads }) {
  const mainItems   = NAV_ITEMS.filter(i => i.group === 'main')
  const bottomItems = NAV_ITEMS.filter(i => i.group === 'bottom')
  const wonLeads    = leads.filter(l => l.stage === 'won')
  const revenue     = wonLeads.reduce((s, l) => s + (parseFloat((l.dealValue || '').replace(/[^0-9.]/g, '')) || 0), 0)
  const activeLeads = leads.filter(l => !['won', 'disqualified'].includes(l.stage)).length
  const needsAction = leads.filter(l => ['qualification', 'email_review', 'response'].includes(l.stage)).length

  const NavBtn = ({ item }) => {
    const isActive = active === item.key
    const [hov, setHov] = useState(false)
    return (
      <button onClick={() => setActive(item.key)}
        onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
        style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '8px 12px 8px 14px', borderRadius: 9, border: 'none', background: isActive ? '#EEF2FF' : hov ? '#F9FAFB' : 'transparent', cursor: 'pointer', textAlign: 'left', marginBottom: 2, transition: 'background .12s', position: 'relative', borderLeft: isActive ? '3px solid #6366F1' : '3px solid transparent' }}>
        <span style={{ fontSize: 14, color: isActive ? '#6366F1' : hov ? '#374151' : '#6B7280', flexShrink: 0, width: 18, textAlign: 'center', transition: 'color .12s' }}>{item.icon}</span>
        <span style={{ fontSize: 13, fontWeight: isActive ? 700 : 500, color: isActive ? '#6366F1' : hov ? '#111827' : '#374151', whiteSpace: 'nowrap', transition: 'color .12s' }}>{item.label}</span>
        {item.key === 'contact' && needsAction > 0 && (
          <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, color: '#fff', background: '#EF4444', padding: '2px 6px', borderRadius: 20, flexShrink: 0 }}>{needsAction}</span>
        )}
      </button>
    )
  }

  return (
    <aside style={{ width: col ? 0 : 224, background: '#fff', borderRight: col ? 'none' : '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', flexShrink: 0, transition: 'width .22s cubic-bezier(.4,0,.2,1)', overflow: 'hidden', position: 'sticky', top: 0, height: '100vh' }}>
      <div style={{ padding: '16px 16px 15px', borderBottom: '1px solid #F3F4F6', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 34, height: 34, borderRadius: 9, flexShrink: 0, background: 'linear-gradient(135deg,#6366F1 0%,#8B5CF6 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 16, fontWeight: 800, boxShadow: '0 2px 8px rgba(99,102,241,.35)' }}>L</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: '#0F172A', letterSpacing: -.5, whiteSpace: 'nowrap' }}>Revyn</div>
          <div style={{ fontSize: 9.5, color: '#9CA3AF', letterSpacing: .8, textTransform: 'uppercase', whiteSpace: 'nowrap', marginTop: 1 }}>Sales CRM</div>
        </div>
      </div>
      <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 8px 6px' }}>
        {mainItems.map(item => <NavBtn key={item.key} item={item} />)}
      </nav>
      <div style={{ padding: '12px 14px', borderTop: '1px solid #F3F4F6', background: '#FAFAFA', flexShrink: 0 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#9CA3AF', letterSpacing: .8, textTransform: 'uppercase', marginBottom: 9 }}>Pipeline</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 0' }}>
          {[
            { label: 'Active',       value: activeLeads, color: '#6366F1' },
            { label: 'Revenue',      value: `$${revenue >= 1000 ? Math.round(revenue / 1000) + 'k' : revenue}`, color: '#10B981' },
            { label: 'Needs action', value: needsAction, color: needsAction > 0 ? '#EF4444' : '#9CA3AF', span: 2 },
          ].map(s => (
            <div key={s.label} style={{ gridColumn: s.span ? `span ${s.span}` : undefined }}>
              <span style={{ fontSize: 11, color: '#6B7280' }}>{s.label} </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: s.color }}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ padding: '8px 8px 10px', borderTop: '1px solid #E5E7EB', flexShrink: 0 }}>
        {bottomItems.map(item => <NavBtn key={item.key} item={item} />)}
      </div>
    </aside>
  )
}

export function Topbar({ searchQ, setSearchQ, filteredCount, totalCount, onAddLead, notifs, showNotifs, setShowNotifs, backendUp, col, setCol, onNavigate }) {
  const unread = notifs.filter(n => !n.read).length
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    const h = e => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault(); inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  return (
    <header style={{ height: 56, background: '#fff', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px 0 14px', position: 'sticky', top: 0, zIndex: 100, flexShrink: 0, boxShadow: '0 1px 0 0 #F3F4F6' }}>
      <button onClick={() => setCol(c => !c)}
        style={{ width: 32, height: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', borderRadius: 7, flexShrink: 0, padding: 0 }}
        onMouseEnter={e => e.currentTarget.style.background = '#f3f4f6'}
        onMouseLeave={e => e.currentTarget.style.background = 'none'}>
        <span style={{ display: 'block', width: 16, height: 1.5, background: col ? '#6366F1' : '#9CA3AF', borderRadius: 2, transition: 'all .22s', transform: col ? 'translateY(3.25px) rotate(45deg)' : 'none' }} />
        <span style={{ display: 'block', width: 16, height: 1.5, background: col ? 'transparent' : '#9CA3AF', borderRadius: 2, transition: 'all .22s', opacity: col ? 0 : 1 }} />
        <span style={{ display: 'block', width: 16, height: 1.5, background: col ? '#6366F1' : '#9CA3AF', borderRadius: 2, transition: 'all .22s', transform: col ? 'translateY(-3.25px) rotate(-45deg)' : 'none' }} />
      </button>

      <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
        <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: 15, pointerEvents: 'none' }}>⌕</span>
        <input ref={inputRef} value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search contacts, leads, deals…"
          style={{ width: '100%', padding: '8px 10px 8px 33px', borderRadius: 9, border: '1.5px solid #E5E7EB', fontSize: 13, color: '#0F172A', outline: 'none', background: '#F7F8FA', boxSizing: 'border-box', transition: 'border-color .15s, box-shadow .15s' }}
          onFocus={e => { e.target.style.background = '#fff'; e.target.style.borderColor = '#6366F1'; e.target.style.boxShadow = '0 0 0 3px rgba(99,102,241,.1)' }}
          onBlur={e => { e.target.style.background = '#F7F8FA'; e.target.style.borderColor = '#E5E7EB'; e.target.style.boxShadow = 'none' }} />
        {searchQ
          ? <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 11, fontWeight: 600, color: '#6366F1', padding: '1px 5px', background: '#EEF2FF', borderRadius: 6 }}>{filteredCount}/{totalCount}</span>
          : <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: '#9CA3AF', background: '#E5E7EB', padding: '1px 5px', borderRadius: 5 }}>/</span>}
      </div>

      <div style={{ flex: 1 }} />

      <div title={backendUp ? 'Backend connected' : 'Backend offline'} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 9px', borderRadius: 20, background: backendUp ? '#ECFDF5' : '#FEF2F2', fontSize: 11, fontWeight: 600, color: backendUp ? '#059669' : '#DC2626', flexShrink: 0 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: backendUp ? '#10B981' : '#EF4444', animation: backendUp ? 'pulse-dot 2s infinite' : 'none' }} />
        {backendUp ? 'Live' : 'Offline'}
      </div>

      <button style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: '#374151', flexShrink: 0, transition: 'all .15s' }}
        onMouseEnter={e => { e.currentTarget.style.background = '#EEF2FF'; e.currentTarget.style.borderColor = '#6366F1'; e.currentTarget.style.color = '#6366F1' }}
        onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.color = '#374151' }}>
        <span style={{ fontSize: 14 }}>✨</span> AI Assistant
      </button>

      <Btn onClick={onAddLead} variant="primary" size="sm">+ Add Lead</Btn>

      <div style={{ position: 'relative' }}>
        <button onClick={() => setShowNotifs(v => !v)}
          style={{ width: 36, height: 36, borderRadius: 9, border: '1px solid #e5e7eb', background: showNotifs ? '#EEF2FF' : '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, position: 'relative', flexShrink: 0 }}>
          🔔
          {unread > 0 && <span style={{ position: 'absolute', top: 5, right: 5, width: 8, height: 8, borderRadius: '50%', background: '#EF4444', border: '2px solid #fff' }} />}
        </button>
      </div>

      <div style={{ position: 'relative' }}>
        <div onClick={() => setShowProfileMenu(v => !v)}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px 4px 4px', borderRadius: 9, border: '1px solid #e5e7eb', cursor: 'pointer', flexShrink: 0, background: showProfileMenu ? '#f9fafb' : 'transparent' }}
          onMouseEnter={e => { if (!showProfileMenu) e.currentTarget.style.background = '#f9fafb' }}
          onMouseLeave={e => { if (!showProfileMenu) e.currentTarget.style.background = 'transparent' }}>
          <Av name="Shwetha Gowd" size={28} />
          <div style={{ lineHeight: 1.3 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap' }}>Shwetha</div>
            <div style={{ fontSize: 10.5, color: '#9CA3AF', whiteSpace: 'nowrap' }}>Admin</div>
          </div>
          <span style={{ fontSize: 10, color: '#9CA3AF', marginLeft: 2 }}>▾</span>
        </div>
        {showProfileMenu && (
          <div style={{ position: 'absolute', right: 0, top: '110%', width: 200, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, boxShadow: '0 8px 24px #00000015', zIndex: 200, overflow: 'hidden' }}>
            <div style={{ padding: '12px 14px', borderBottom: '1px solid #f0f0f0' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Shwetha Gowd</div>
              <div style={{ fontSize: 11.5, color: C.muted }}>shwetha.gowd@keehoo.ai</div>
            </div>
            {[{ label: 'View profile', icon: '👤', key: 'profile' }, { label: 'Settings', icon: '⚙', key: 'settings' }].map(item => (
              <div key={item.key} onClick={() => { onNavigate?.(item.key); setShowProfileMenu(false) }}
                style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 14px', cursor: 'pointer', fontSize: 13, color: C.text, transition: 'background .1s' }}
                onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <span>{item.icon}</span> {item.label}
              </div>
            ))}
            <div style={{ borderTop: '1px solid #f0f0f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 14px', cursor: 'pointer', fontSize: 13, color: C.red, transition: 'background .1s' }}
                onMouseEnter={e => e.currentTarget.style.background = '#FEF2F2'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <span>⎋</span> Sign out
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
