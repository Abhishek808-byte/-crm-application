import { useState, useEffect, useRef } from 'react'
import {
  Search, Bell, Plus, ChevronDown, Menu, LogOut,
  User, Settings, Sparkles
} from 'lucide-react'
import { C } from '../../lib/constants'
import { Av, Btn } from '../common/Atoms'

export default function Topbar({
  authUser,
  searchQ, setSearchQ, filteredCount, totalCount, onAddLead,
  notifs, showNotifs, setShowNotifs, backendUp, col, setCol, onNavigate, onLogout
}) {
  const unread = notifs.filter(n => !n.read).length
  const [showProfileMenu, setShowProfileMenu] = useState(false)

  const displayName  = authUser?.name  || authUser?.email?.split('@')[0] || 'User'
  const displayEmail = authUser?.email || ''
  const displayRole  = authUser?.role  || 'Member'
  const inputRef = useRef(null)

  useEffect(() => {
    const h = e => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const IconBtn = ({ onClick, active, title, children }) => (
    <button onClick={onClick} title={title}
      style={{
        width: 36, height: 36, borderRadius: 10, border: `1px solid ${C.border}`,
        background: active ? C.primaryBg : '#fff', cursor: 'pointer', display: 'flex',
        alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        transition: 'all .14s', position: 'relative', boxShadow: C.shadow,
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = active ? C.primaryBg : C.bg
        e.currentTarget.style.borderColor = C.lighter
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = active ? C.primaryBg : '#fff'
        e.currentTarget.style.borderColor = C.border
      }}>
      {children}
    </button>
  )

  return (
    <header style={{
      height: 56, background: '#FFFFFF', borderBottom: `1px solid #E2E8F0`,
      display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px 0 16px',
      position: 'sticky', top: 0, zIndex: 100, flexShrink: 0,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      {/* Menu toggle */}
      <button onClick={() => setCol(c => !c)}
        style={{
          width: 34, height: 34, display: 'flex', alignItems: 'center',
          justifyContent: 'center', background: 'none', border: 'none',
          cursor: 'pointer', borderRadius: 8, flexShrink: 0, color: C.muted,
          transition: 'background .12s, color .12s'
        }}
        onMouseEnter={e => { e.currentTarget.style.background = C.bg; e.currentTarget.style.color = C.sub }}
        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = C.muted }}>
        <Menu size={18} strokeWidth={1.8} />
      </button>

      {/* Search */}
      <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
        <Search size={14} color={C.light} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
        <input ref={inputRef} value={searchQ} onChange={e => setSearchQ(e.target.value)}
          placeholder="Search contacts, companies, deals…"
          style={{
            width: '100%', height: 38, padding: '0 36px 0 36px', borderRadius: 10,
            border: `1px solid ${C.border}`, fontSize: 13.5, color: C.text,
            outline: 'none', background: C.bg, boxSizing: 'border-box', transition: 'all .15s',
            boxShadow: C.shadow,
          }}
          onFocus={e => {
            e.target.style.background = '#fff'
            e.target.style.borderColor = C.primary
            e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,.08)'
          }}
          onBlur={e => {
            e.target.style.background = C.bg
            e.target.style.borderColor = C.border
            e.target.style.boxShadow = 'none'
          }} />
        {searchQ
          ? <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 10.5, fontWeight: 600, color: C.primary, padding: '1px 5px', background: C.primaryBg, borderRadius: 5 }}>{filteredCount}/{totalCount}</span>
          : <kbd style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 10, color: C.lighter, background: C.borderLight, padding: '1px 5px', borderRadius: 5, border: `1px solid ${C.border}`, fontFamily: 'inherit' }}>/</kbd>}
      </div>

      <div style={{ flex: 1 }} />

      {/* Backend status */}
      <div title={backendUp ? 'API connected' : 'API offline'}
        style={{
          display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px',
          borderRadius: 20, background: backendUp ? C.greenBg : C.redBg, fontSize: 11,
          fontWeight: 600, color: backendUp ? C.green : C.red, flexShrink: 0,
          border: `1px solid ${backendUp ? '#A7F3D0' : '#FECACA'}`
        }}>
        <span style={{
          width: 6, height: 6, borderRadius: '50%', background: backendUp ? C.green : C.red,
          animation: backendUp ? 'pulse-dot 2.5s infinite' : 'none'
        }} />
        {backendUp ? 'Connected' : 'Offline'}
      </div>

      {/* AI Assistant */}
      <button style={{
        display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 14px',
        borderRadius: 10, border: `1px solid ${C.border}`, background: '#fff',
        cursor: 'pointer', fontSize: 13, fontWeight: 500, color: C.sub,
        flexShrink: 0, transition: 'all .14s', boxShadow: C.shadow,
      }}
        onMouseEnter={e => {
          e.currentTarget.style.background = C.primaryBg
          e.currentTarget.style.borderColor = '#93C5FD'
          e.currentTarget.style.color = C.primary
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = '#fff'
          e.currentTarget.style.borderColor = C.border
          e.currentTarget.style.color = C.sub
        }}>
        <Sparkles size={14} strokeWidth={2} />
        AI Assistant
      </button>

      {/* Add Lead */}
      <Btn onClick={onAddLead} variant="primary" size="sm">
        <Plus size={13} strokeWidth={2.5} /> Add Lead
      </Btn>

      {/* Notifications */}
      <div style={{ position: 'relative' }}>
        <IconBtn onClick={() => setShowNotifs(v => !v)} active={showNotifs} title="Notifications">
          <Bell size={16} strokeWidth={1.8} color={showNotifs ? C.primary : C.muted} />
          {unread > 0 && <span style={{ position: 'absolute', top: 6, right: 6, width: 7, height: 7, borderRadius: '50%', background: C.red, border: '2px solid #fff' }} />}
        </IconBtn>
      </div>

      {/* Profile */}
      <div style={{ position: 'relative' }}>
        <div onClick={() => setShowProfileMenu(v => !v)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '4px 10px 4px 4px',
            borderRadius: 8, border: `1px solid ${showProfileMenu ? C.border : C.border}`,
            cursor: 'pointer', flexShrink: 0, background: showProfileMenu ? C.bg : 'transparent',
            transition: 'background .12s'
          }}
          onMouseEnter={e => { if (!showProfileMenu) e.currentTarget.style.background = C.bg }}
          onMouseLeave={e => { if (!showProfileMenu) e.currentTarget.style.background = 'transparent' }}>
          <Av name={displayName} size={28} />
          <div style={{ lineHeight: 1.3 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: C.text, whiteSpace: 'nowrap' }}>{displayName}</div>
            <div style={{ fontSize: 10.5, color: C.light, whiteSpace: 'nowrap' }}>{displayRole}</div>
          </div>
          <ChevronDown size={12} color={C.light} style={{ marginLeft: 2 }} />
        </div>
        {showProfileMenu && (
          <div style={{
            position: 'absolute', right: 0, top: 'calc(100% + 6px)', width: 210,
            background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12,
            boxShadow: C.shadowLg, zIndex: 200, overflow: 'hidden'
          }}>
            <div style={{ padding: '12px 14px', borderBottom: `1px solid ${C.borderLight}` }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{displayName}</div>
              <div style={{ fontSize: 11.5, color: C.muted }}>{displayEmail}</div>
            </div>
            {[
              { label: 'View profile', Icon: User, key: 'profile' },
              { label: 'Settings', Icon: Settings, key: 'settings' },
            ].map(item => (
              <div key={item.key} onClick={() => { onNavigate?.(item.key); setShowProfileMenu(false) }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 9, padding: '9px 14px',
                  cursor: 'pointer', fontSize: 13, color: C.sub, transition: 'background .1s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = C.bg}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <item.Icon size={14} strokeWidth={1.8} color={C.muted} /> {item.label}
              </div>
            ))}
            <div style={{ borderTop: `1px solid ${C.borderLight}` }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 9, padding: '9px 14px',
                cursor: 'pointer', fontSize: 13, color: C.red, transition: 'background .1s'
              }}
                onClick={() => { onLogout?.() }}
                onMouseEnter={e => e.currentTarget.style.background = C.redBg}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <LogOut size={14} strokeWidth={1.8} /> Sign out
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
