import { useState } from 'react'
import { Sparkles, ChevronDown, ChevronRight } from 'lucide-react'
import { NAV_ITEMS } from '../../lib/constants'

const SECTION_GROUPS = [
  { label: null,        keys: ['home'] },
  { label: 'PIPELINE',  keys: ['contact', 'tasks'] },
  { label: 'WORKFLOW',  keys: ['automation'] },
  { label: 'INSIGHTS',  keys: ['analytics'] },
  { label: 'MARKETING', keys: ['marketing', 'mkt_campaigns', 'mkt_icp', 'mkt_content', 'mkt_calendar', 'mkt_timeline', 'content'] },
]

// Map IAM module names → sidebar nav keys
const MODULE_TO_KEYS = {
  'Pipeline':       ['home', 'contact', 'tasks'],
  'Workflow':       ['automation'],
  'Automation':     ['automation'],
  'Analytics':      ['analytics'],
  'Marketing':      ['marketing', 'mkt_campaigns', 'mkt_icp', 'mkt_content', 'mkt_calendar', 'mkt_timeline', 'content'],
  'Content':        ['content'],
  'Access Control': ['admin'],
  'Settings':       ['settings'],
}

export default function Sidebar({ authUser, active, setActive, col, leads, slim, pendingApprovals = 0 }) {
  const mainItems   = NAV_ITEMS.filter(i => i.group === 'main')
  const bottomItems = NAV_ITEMS.filter(i => i.group === 'bottom')
  const activeLeads = leads.filter(l => !['won', 'disqualified'].includes(l.stage)).length
  const needsAction = leads.filter(l => ['qualification', 'email_review', 'response'].includes(l.stage)).length

  const displayName  = authUser?.name  || authUser?.email?.split('@')[0] || 'User'
  const displayRole  = authUser?.role  || 'Member'
  const displayInit  = displayName.trim()[0]?.toUpperCase() || 'U'

  // RBAC: build allowed key set from permissions (null = SuperAdmin, show all)
  const isSuperAdmin = authUser?.role === 'SuperAdmin'
  const permissions = authUser?.permissions || []
  const allowedKeys = isSuperAdmin
    ? null
    : new Set([
        'admin',
        ...permissions.flatMap(p => MODULE_TO_KEYS[p.moduleName] || []),
      ])

  const canShow = (key) => allowedKeys === null || allowedKeys.has(key)

  const [expanded, setExpanded] = useState({ marketing: false })
  const toggleFolder = (key) => setExpanded(e => ({ ...e, [key]: !e[key] }))

  const badgeCount = (key) => {
    if (key === 'contact')   return needsAction
    if (key === 'approvals') return pendingApprovals
    return 0
  }

  const isMarketingActive = active === 'marketing' || (NAV_ITEMS.find(n => n.key === active)?.parent === 'marketing')

  // Dark sidebar colors
  const S = {
    bg:          '#0F172A',
    border:      '#1E293B',
    text:        '#94A3B8',
    textActive:  '#F8FAFC',
    textHover:   '#CBD5E1',
    itemHover:   '#1E293B',
    itemActive:  '#2563EB',
    sectionLabel:'#475569',
    statsBg:     '#1E293B',
    userBg:      '#1E293B',
  }

  const NavBtn = ({ item, isChild = false }) => {
    const isActive = active === item.key || (item.folder && isMarketingActive && item.key === 'marketing')
    const [hov, setHov] = useState(false)
    const { Icon } = item
    const count    = badgeCount(item.key)
    const isFolder = item.folder

    return (
      <button
        onClick={() => {
          if (isFolder) { toggleFolder(item.key); setActive(item.key) }
          else { setActive(item.key) }
        }}
        title={slim ? item.label : undefined}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          display: 'flex', alignItems: 'center',
          gap: slim ? 0 : 8,
          width: '100%',
          padding: slim ? '7px 0' : isChild ? '4px 8px 4px 28px' : '5px 10px',
          justifyContent: slim ? 'center' : 'flex-start',
          borderRadius: 7, border: 'none',
          background: isActive ? S.itemActive : hov ? S.itemHover : 'transparent',
          cursor: 'pointer', marginBottom: 1,
          transition: 'background .12s',
          position: 'relative',
        }}
      >
        <Icon
          size={isChild ? 13 : 15}
          strokeWidth={isActive ? 2.2 : 1.8}
          color={isActive ? '#FFFFFF' : isChild ? S.sectionLabel : hov ? S.textHover : S.text}
          style={{ flexShrink: 0, transition: 'color .12s' }}
        />
        {!slim && (
          <span style={{
            fontSize: isChild ? 12.5 : 13,
            fontWeight: isActive ? 600 : 400,
            color: isActive ? '#FFFFFF' : hov ? S.textHover : S.text,
            flex: 1, textAlign: 'left',
            whiteSpace: 'nowrap', transition: 'color .12s',
            letterSpacing: '-0.01em',
          }}>
            {item.label}
          </span>
        )}
        {!slim && count > 0 && (
          <span style={{ fontSize: 10.5, fontWeight: 600, color: '#fff', background: isActive ? 'rgba(255,255,255,0.25)' : '#2563EB', padding: '2px 7px', borderRadius: 999, flexShrink: 0 }}>
            {count}
          </span>
        )}
        {!slim && isFolder && (
          <span style={{ color: isActive ? 'rgba(255,255,255,.5)' : S.sectionLabel, display: 'flex', flexShrink: 0 }}>
            {expanded[item.key] ? <ChevronDown size={12}/> : <ChevronRight size={12}/>}
          </span>
        )}
        {slim && count > 0 && (
          <span style={{ position: 'absolute', top: 6, right: 6, width: 6, height: 6, borderRadius: '50%', background: '#2563EB', border: `1.5px solid ${S.bg}` }} />
        )}
      </button>
    )
  }

  return (
    <aside style={{
      width: col ? 0 : slim ? 52 : 220,
      background: S.bg,
      borderRight: `1px solid ${S.border}`,
      display: 'flex', flexDirection: 'column', flexShrink: 0,
      transition: 'width .22s cubic-bezier(.4,0,.2,1)', overflow: 'hidden',
      position: 'sticky', top: 0, height: '100vh',
    }}>

      {/* Logo */}
      <div style={{
        padding: slim ? '10px 0' : '10px 12px',
        borderBottom: `1px solid ${S.border}`, flexShrink: 0,
        display: 'flex', alignItems: 'center',
        gap: slim ? 0 : 10, justifyContent: slim ? 'center' : 'flex-start',
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: 9, flexShrink: 0,
          background: 'linear-gradient(135deg, #2563EB, #6366F1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(37,99,235,.4)',
        }}>
          <Sparkles size={15} color="#fff" strokeWidth={2} />
        </div>
        {!slim && (
          <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: 14, fontWeight: 900, color: '#F8FAFC', letterSpacing: '-.04em' }}>Revyn</span>
              <span style={{ fontSize: 9, fontWeight: 700, color: '#60A5FA', letterSpacing: '.04em' }}>AI</span>
              <span style={{
                fontSize: 8.5, fontWeight: 700, color: '#2563EB',
                background: 'rgba(37,99,235,0.2)', border: '1px solid rgba(37,99,235,0.35)',
                padding: '1px 5px', borderRadius: 4, letterSpacing: '.04em', textTransform: 'uppercase'
              }}>
                Enterprise
              </span>
            </div>
            <div style={{ fontSize: 9, color: S.sectionLabel, letterSpacing: 0.5, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
              Revenue Intelligence Network
            </div>
          </div>
        )}
      </div>

      {/* Main Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: slim ? '6px 6px 2px' : '6px 8px 2px' }}>
        {!slim ? (
          <>
            {SECTION_GROUPS.map(({ label, keys }) => {
              const items = keys.map(k => NAV_ITEMS.find(n => n.key === k)).filter(Boolean).filter(i => canShow(i.key))
              if (items.length === 0) return null
              return (
                <div key={label || '_top'} style={{ marginBottom: 2 }}>
                  {label && (
                    <div style={{ margin: '10px 4px 3px', fontSize: 9.5, fontWeight: 700, color: S.sectionLabel, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                      {label}
                    </div>
                  )}
                  {items.map(item => {
                    if (item.parent) {
                      if (!expanded[item.parent]) return null
                      return <NavBtn key={item.key} item={item} isChild={true} />
                    }
                    return <NavBtn key={item.key} item={item} />
                  })}
                </div>
              )
            })}
          </>
        ) : (
          mainItems.filter(i => !i.parent && canShow(i.key)).map(item => <NavBtn key={item.key} item={item} />)
        )}
      </nav>

      {/* Quick Stats */}
      {!slim && (
        <div style={{ margin: '0 8px 6px', padding: '8px 10px', borderRadius: 8, background: S.statsBg, border: `1px solid ${S.border}`, flexShrink: 0 }}>
          <div style={{ fontSize: 9.5, fontWeight: 700, color: S.sectionLabel, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 5 }}>
            Quick Stats
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, color: S.text }}>Active deals</span>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#60A5FA' }}>{activeLeads}</span>
            </div>
            {needsAction > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, color: S.text }}>Needs action</span>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: '#FBBF24' }}>{needsAction}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom nav */}
      <div style={{ padding: slim ? '3px 4px' : '3px 8px', borderTop: `1px solid ${S.border}`, flexShrink: 0 }}>
        {bottomItems.filter(item => canShow(item.key)).map(item => <NavBtn key={item.key} item={item} />)}
      </div>

      {/* User card */}
      {!slim && (
        <div style={{ padding: '4px 8px 8px', borderTop: `1px solid ${S.border}`, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 8, background: S.userBg, border: `1px solid ${S.border}`, cursor: 'default' }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(135deg,#2563EB,#6366F1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff' }}>
              {displayInit}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#F8FAFC', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {displayName}
              </div>
              <div style={{ fontSize: 10, color: S.sectionLabel, whiteSpace: 'nowrap' }}>
                {displayRole}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
