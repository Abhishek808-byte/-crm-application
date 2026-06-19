import { UserPlus, Mail, Zap, StickyNote, BarChart3, Bell } from 'lucide-react'

const TYPE_META = {
  created:          { label: 'New Lead',      icon: UserPlus,   color: '#007AFF', bg: '#007AFF' },
  email_sent:       { label: 'Email',         icon: Mail,       color: '#34C759', bg: '#34C759' },
  email_drafted:    { label: 'Email Draft',   icon: Mail,       color: '#5856D6', bg: '#5856D6' },
  icp_scored:       { label: 'ICP Score',     icon: BarChart3,  color: '#FF9500', bg: '#FF9500' },
  enriched:         { label: 'Enriched',      icon: BarChart3,  color: '#FF9500', bg: '#FF9500' },
  ai_kruise_update: { label: 'AI Workflow',   icon: Zap,        color: '#FF2D55', bg: '#FF2D55' },
  note_added:       { label: 'Note',          icon: StickyNote, color: '#5AC8FA', bg: '#5AC8FA' },
}

function AppIcon({ type }) {
  const meta = TYPE_META[type] || { label: 'CRM', icon: Bell, color: '#8E8E93', bg: '#8E8E93' }
  const Icon = meta.icon
  return (
    <div style={{
      width: 30, height: 30, borderRadius: 8, flexShrink: 0,
      background: `linear-gradient(145deg, ${meta.bg}dd, ${meta.bg}99)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      boxShadow: `0 1px 5px ${meta.bg}44`,
    }}>
      <Icon size={14} color="#fff" strokeWidth={1.8}/>
    </div>
  )
}

export default function NotificationsPanel({ notifs, onClose, onRead, onLeadOpen }) {
  const unreadCount = notifs.filter(n => !n.read).length

  return (
    <div style={{
      position: 'fixed', top: 54, right: 10, width: 300,
      background: 'rgba(242,242,247,0.92)',
      backdropFilter: 'blur(28px) saturate(180%)',
      WebkitBackdropFilter: 'blur(28px) saturate(180%)',
      borderRadius: 16,
      border: '1px solid rgba(255,255,255,0.55)',
      boxShadow: '0 8px 30px rgba(0,0,0,.15), 0 2px 6px rgba(0,0,0,.08)',
      zIndex: 200,
      overflow: 'hidden',
      animation: 'iosSlideDown .22s cubic-bezier(.32,1.28,.48,1) both',
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
    }}>

      {/* Pull handle */}
      <div style={{ display:'flex', justifyContent:'center', paddingTop:6, paddingBottom:1 }}>
        <div style={{ width:28, height:3, borderRadius:2, background:'rgba(0,0,0,.13)' }}/>
      </div>

      {/* Header */}
      <div style={{ padding:'6px 12px 8px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <div style={{ fontSize:13, fontWeight:700, color:'#1C1C1E', letterSpacing:'-.3px' }}>Notifications</div>
          {unreadCount > 0 && (
            <div style={{ fontSize:10.5, color:'#8E8E93', marginTop:1 }}>{unreadCount} unread</div>
          )}
        </div>
        <div style={{ display:'flex', gap:5, alignItems:'center' }}>
          {unreadCount > 0 && (
            <button onClick={onRead} style={{
              fontSize:11, fontWeight:600, color:'#007AFF',
              background:'rgba(0,122,255,.1)', border:'none', borderRadius:20,
              padding:'3px 9px', cursor:'pointer', letterSpacing:'-.1px',
            }}>
              Clear all
            </button>
          )}
          <button onClick={onClose} style={{
            width:22, height:22, borderRadius:'50%',
            background:'rgba(120,120,128,.18)',
            border:'none', cursor:'pointer', color:'#3C3C43',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:13, fontWeight:700, lineHeight:1,
          }}>×</button>
        </div>
      </div>

      {/* Notification list */}
      <div style={{ maxHeight: 380, overflowY:'auto', padding:'0 8px 10px', display:'flex', flexDirection:'column', gap:5 }}>
        {notifs.length === 0 ? (
          <div style={{ textAlign:'center', padding:'30px 16px', color:'#8E8E93' }}>
            <Bell size={24} color="#C7C7CC" style={{ marginBottom:8 }}/>
            <div style={{ fontSize:12.5, fontWeight:600, color:'#3C3C43' }}>No Notifications</div>
            <div style={{ fontSize:11.5, marginTop:3 }}>You're all caught up</div>
          </div>
        ) : notifs.map((n, i) => {
          const meta = TYPE_META[n.type] || { label: 'CRM', color: '#8E8E93' }
          return (
            <div key={n.id || i}
              onClick={() => { n.lead && onLeadOpen?.(n.lead); onClose() }}
              style={{
                background: n.read ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.90)',
                borderRadius: 11,
                padding: '8px 10px',
                cursor: n.lead ? 'pointer' : 'default',
                border: '1px solid rgba(0,0,0,.05)',
                boxShadow: n.read ? 'none' : '0 1px 3px rgba(0,0,0,.06)',
                display: 'flex', gap: 9, alignItems: 'flex-start',
                transition: 'transform .1s, box-shadow .1s',
                position: 'relative',
              }}
              onMouseEnter={e => { if (n.lead) { e.currentTarget.style.transform='scale(1.01)'; e.currentTarget.style.boxShadow='0 3px 12px rgba(0,0,0,.09)' } }}
              onMouseLeave={e => { e.currentTarget.style.transform='scale(1)'; e.currentTarget.style.boxShadow=n.read?'none':'0 1px 3px rgba(0,0,0,.06)' }}
            >
              <AppIcon type={n.type} />
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:1 }}>
                  <span style={{ fontSize:9.5, fontWeight:700, color:'#8E8E93', textTransform:'uppercase', letterSpacing:.4 }}>{meta.label}</span>
                  <span style={{ fontSize:9.5, color:'#8E8E93', flexShrink:0, marginLeft:6 }}>{n.ts}</span>
                </div>
                <div style={{ fontSize:11.5, color:'#1C1C1E', lineHeight:1.4, letterSpacing:'-.1px' }}>
                  {n.leadName && <span style={{ fontWeight:700 }}>{n.leadName} </span>}
                  {n.text?.replace(n.leadName,'').replace(/^[—–\s]+/,'').trim() || n.text}
                </div>
              </div>
              {!n.read && (
                <div style={{ width:6, height:6, borderRadius:'50%', background:'#007AFF', flexShrink:0, marginTop:3, boxShadow:'0 0 0 2px rgba(0,122,255,.2)' }}/>
              )}
            </div>
          )
        })}
      </div>

      <style>{`
        @keyframes iosSlideDown {
          from { opacity:0; transform:translateY(-8px) scale(.97) }
          to   { opacity:1; transform:translateY(0)     scale(1)    }
        }
      `}</style>
    </div>
  )
}
