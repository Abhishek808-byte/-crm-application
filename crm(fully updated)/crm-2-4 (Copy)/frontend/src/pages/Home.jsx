import { TrendingUp, AlertCircle, Calendar, Users, ChevronRight, Plus, UserPlus, Workflow, CheckSquare, Briefcase } from 'lucide-react'
import { C } from '../lib/constants'
import { Av, StagePill, Btn } from '../components/common/Atoms'

export function HomePage({ leads, setActive }) {
  const now = new Date()
  const thisMonth = now.getMonth()
  const thisYear = now.getFullYear()
  const todayStr = now.toISOString().slice(0, 10)

  // ── Stat card data ──────────────────────────────────────────────────────────
  const openDeals = leads.filter(l => !['won', 'disqualified'].includes(l.stage) && l.dealValue).length
  const untouchedDeals = leads.filter(l => !['won', 'disqualified'].includes(l.stage) && !l.lastActivity && !l.emailSent).length
  const callsToday = leads.filter(l => l.demoDate === todayStr || l.closeDate === todayStr).length
  const myLeads = leads.filter(l => !['won', 'disqualified'].includes(l.stage)).length

  // ── My Open Tasks ────────────────────────────────────────────────────────────
  const openTasks = [
    ...leads.filter(l => l.stage === 'qualification').map(l => ({
      id: l.id, subject: `Qualify ${l.name}`, dueDate: l.closeDate || todayStr,
      status: 'Not Started', priority: 'High', relatedTo: l.company, contactName: l.name,
      priorityColor: '#EF4444',
    })),
    ...leads.filter(l => l.stage === 'email_review').map(l => ({
      id: l.id, subject: `Review email for ${l.name}`, dueDate: l.closeDate || todayStr,
      status: 'In Progress', priority: 'High', relatedTo: l.company, contactName: l.name,
      priorityColor: '#EF4444',
    })),
    ...leads.filter(l => l.stage === 'response').map(l => ({
      id: l.id, subject: `Follow up with ${l.name}`, dueDate: l.closeDate || todayStr,
      status: 'In Progress', priority: 'Medium', relatedTo: l.company, contactName: l.name,
      priorityColor: '#F59E0B',
    })),
    ...leads.filter(l => l.stage === 'demo').map(l => ({
      id: l.id, subject: `Demo prep: ${l.company}`, dueDate: l.demoDate || todayStr,
      status: 'Not Started', priority: 'Medium', relatedTo: l.company, contactName: l.name,
      priorityColor: '#F59E0B',
    })),
  ].slice(0, 10)

  // ── My Meetings ───────────────────────────────────────────────────────────────
  const meetings = leads.filter(l => l.stage === 'demo').map(l => ({
    id: l.id, title: `Demo — ${l.company}`,
    from: l.demoDate || todayStr, to: l.demoDate || todayStr,
    relatedTo: l.company, contactName: l.name,
  })).slice(0, 10)

  // ── Today's Leads (recently added / stage = crm or icp) ──────────────────────
  const todaysLeads = [...leads]
    .filter(l => ['crm', 'icp'].includes(l.stage) || !l.stage)
    .sort((a, b) => (b.id || '').localeCompare(a.id || ''))
    .slice(0, 10)

  // ── My Deals Closing This Month ───────────────────────────────────────────────
  const closingDeals = leads.filter(l => {
    if (!l.dealValue) return false
    if (!l.closeDate && !l.demoDate) return true
    const d = new Date(l.closeDate || l.demoDate)
    return d.getMonth() === thisMonth && d.getFullYear() === thisYear
  }).slice(0, 10)

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const fmtAmt = v => {
    const n = parseFloat((v || '').toString().replace(/[^0-9.]/g, '')) || 0
    return n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : n ? `$${n}` : '—'
  }
  const fmtDate = d => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) } catch { return d }
  }

  const StatCard = ({ value, label, sub, color, Icon: Ic, onClick }) => (
    <div onClick={onClick}
      style={{ background: '#FFFFFF', borderRadius: 10, padding: '18px 20px', border: `1px solid ${C.border}`, cursor: onClick ? 'pointer' : 'default', boxShadow: C.shadow, transition: 'box-shadow .18s, transform .18s' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = C.shadowMd; e.currentTarget.style.transform = 'translateY(-1px)' }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = C.shadow; e.currentTarget.style.transform = 'none' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .7 }}>{label}</div>
        <div style={{ width: 34, height: 34, borderRadius: 8, background: color + '12', border: `1px solid ${color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {Ic && <Ic size={16} strokeWidth={1.8} color={color} />}
        </div>
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: C.text, letterSpacing: '-.04em', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: C.muted, marginTop: 6, fontWeight: 400 }}>{sub}</div>}
    </div>
  )

  const Chip = ({ label, color, bg }) => (
    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: bg || color + '14', color, border: `1px solid ${color}25` }}>{label}</span>
  )

  const TableCard = ({ title, Icon: Ic, accentColor, cols, rows, onView, emptyMsg }) => {
    const ac = accentColor || C.primary
    return (
      <div style={{ background: '#fff', borderRadius: 10, border: `1px solid ${C.border}`, boxShadow: C.shadow, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {Ic && <div style={{ width: 26, height: 26, borderRadius: 6, background: ac + '14', border: `1px solid ${ac}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ic size={13} strokeWidth={2} color={ac} /></div>}
            <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{title}</span>
          </div>
          {onView && (
            <button onClick={onView} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: C.muted, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}>
              View all <ChevronRight size={12} strokeWidth={2} />
            </button>
          )}
        </div>
        {rows.length === 0
          ? (
            <div style={{ padding: '32px 18px', textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: C.muted }}>{emptyMsg || 'No data'}</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: C.bg }}>
                    {cols.map(c => (
                      <th key={c.key} style={{ padding: '7px 16px', textAlign: 'left', fontWeight: 600, color: C.muted, fontSize: 10.5, textTransform: 'uppercase', letterSpacing: .7, whiteSpace: 'nowrap', borderBottom: `1px solid ${C.border}` }}>{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, ri) => (
                    <tr key={row.id || ri} style={{ borderBottom: `1px solid ${C.borderLight}`, transition: 'background .1s' }}
                      onMouseEnter={e => e.currentTarget.style.background = C.bg}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      {cols.map(c => (
                        <td key={c.key} style={{ padding: '9px 16px', color: c.primary ? C.text : C.sub, fontWeight: c.primary ? 500 : 400, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.render ? c.render(row) : (row[c.key] || '—')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </div>
    )
  }

  return (
    <div style={{ padding: '26px 30px', display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0, maxWidth: 1440 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: C.text, letterSpacing: '-.03em' }}>Welcome back, Shwetha</div>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 3 }}>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn size="sm" variant="default" onClick={() => setActive('automation')}>
            <Workflow size={13} strokeWidth={2} /> Run Automation
          </Btn>
          <Btn size="sm" variant="primary" onClick={() => setActive('contact')}>
            <Plus size={13} strokeWidth={2.5} /> Add Contact
          </Btn>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
        <StatCard value={openDeals}      label="Open Deals"      sub="In active pipeline"   color="#2563EB" Icon={TrendingUp}   onClick={() => setActive('contact')} />
        <StatCard value={untouchedDeals} label="Untouched Deals" sub="No activity recorded"  color="#6B7280" Icon={AlertCircle} onClick={() => setActive('contact')} />
        <StatCard value={callsToday}     label="Calls Today"     sub="Demos and meetings"   color="#374151" Icon={Calendar}     onClick={() => setActive('contact')} />
        <StatCard value={myLeads}        label="My Leads"        sub="Assigned to me"       color="#2563EB" Icon={Users}        onClick={() => setActive('contact')} />
      </div>

      {/* My Open Tasks */}
      <TableCard
        title="My Open Tasks"
        Icon={CheckSquare}
        accentColor="#2563EB"
        onView={() => setActive('tasks')}
        emptyMsg="No open tasks — you're all caught up"
        cols={[
          { key: 'subject', label: 'Subject', primary: true },
          { key: 'dueDate', label: 'Due Date', render: r => fmtDate(r.dueDate) },
          { key: 'status', label: 'Status', render: r => {
            const isActive = r.status === 'In Progress'
            return <Chip label={r.status} color={isActive ? '#2563EB' : '#6B7280'} bg={isActive ? '#EFF6FF' : '#F3F4F6'} />
          }},
          { key: 'priority', label: 'Priority', render: r => {
            const isHigh = r.priority === 'High'
            return <Chip label={r.priority} color={isHigh ? '#111827' : '#6B7280'} bg={isHigh ? '#F3F4F6' : '#F9FAFB'} />
          }},
          { key: 'relatedTo', label: 'Related To' },
          { key: 'contactName', label: 'Contact Name' },
        ]}
        rows={openTasks}
      />

      {/* My Meetings */}
      <TableCard
        title="My Meetings"
        Icon={Calendar}
        accentColor="#2563EB"
        onView={() => setActive('contact')}
        emptyMsg="No meetings scheduled"
        cols={[
          { key: 'title', label: 'Title', primary: true },
          { key: 'from', label: 'From', render: r => fmtDate(r.from) },
          { key: 'to', label: 'To', render: r => fmtDate(r.to) },
          { key: 'relatedTo', label: 'Related To' },
          { key: 'contactName', label: 'Contact Name' },
        ]}
        rows={meetings}
      />

      {/* Bottom row: Today's Leads + Deals Closing This Month */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <TableCard
          title="Today's Leads"
          Icon={UserPlus}
          accentColor="#2563EB"
          onView={() => setActive('contact')}
          emptyMsg="No new leads today"
          cols={[
            { key: 'name', label: 'Lead Name', primary: true, render: r => (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Av name={r.name} size={24} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
              </div>
            )},
            { key: 'company', label: 'Company' },
            { key: 'email', label: 'Email', render: r => <span style={{ color: '#2563EB' }}>{r.email || '—'}</span> },
            { key: 'source', label: 'Source', render: r => r.source || r.leadSource || '—' },
          ]}
          rows={todaysLeads}
        />
        <TableCard
          title="Deals Closing This Month"
          Icon={Briefcase}
          accentColor="#2563EB"
          onView={() => setActive('contact')}
          emptyMsg="No deals closing this month"
          cols={[
            { key: 'name', label: 'Deal Name', primary: true, render: r => r.company || r.name },
            { key: 'dealValue', label: 'Amount', render: r => <span style={{ fontWeight: 600, color: '#111827' }}>{fmtAmt(r.dealValue)}</span> },
            { key: 'stage', label: 'Stage', render: r => <StagePill stage={r.stage} /> },
            { key: 'closeDate', label: 'Close Date', render: r => fmtDate(r.closeDate || r.demoDate) },
            { key: 'contactName', label: 'Contact', render: r => r.name },
          ]}
          rows={closingDeals}
        />
      </div>

    </div>
  )
}
