import { useState, useEffect, useCallback } from 'react'
import {
  Megaphone, FileText, CalendarDays, Activity,
  Target, Send, Clock, Users, TrendingUp, Plus,
  Share2, Mail, Globe, AlignLeft, Layout, Newspaper,
  CheckCircle2, Trash2, X, Loader,
} from 'lucide-react'
import { C } from '../lib/constants'
import { SB } from '../components/common/Atoms'
import { MarketingApi } from '../api/Marketing.api'

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_STYLE = {
  active:    { color: C.green,  bg: C.greenBg,   label: 'Active'    },
  draft:     { color: C.muted,  bg: '#F3F4F6',   label: 'Draft'     },
  paused:    { color: C.amber,  bg: C.amberBg,   label: 'Paused'    },
  complete:  { color: C.blue,   bg: C.primaryBg, label: 'Complete'  },
  scheduled: { color: C.purple, bg: C.purpleBg,  label: 'Scheduled' },
}

const PLATFORM_COLOR = { LinkedIn: C.blue, Email: C.cyan, Twitter: '#1DA1F2', Multi: C.purple }

const CONTENT_ICONS = {
  'LinkedIn Post': Share2,
  'Blog Post':     AlignLeft,
  'Email Copy':    Mail,
  'Ad Copy':       Layout,
  'Newsletter':    Newspaper,
  'Landing Page':  Globe,
}

const CONTENT_COLORS = {
  'LinkedIn Post': C.blue,
  'Blog Post':     C.purple,
  'Email Copy':    C.cyan,
  'Ad Copy':       C.amber,
  'Newsletter':    C.teal,
  'Landing Page':  C.rose,
}

const TIMELINE_ICONS = {
  campaign_created: Target,
  content_approved: CheckCircle2,
  post_scheduled:   CalendarDays,
  email_sent:       Mail,
  lead_generated:   TrendingUp,
}

// ─── Tiny helpers ─────────────────────────────────────────────────────────────

function StatusPill({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.draft
  return (
    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, color: s.color, background: s.bg }}>
      {s.label}
    </span>
  )
}

function Spinner() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60 }}>
      <span style={{ width: 26, height: 26, border: `3px solid ${C.borderLight}`, borderTopColor: C.primary, borderRadius: '50%', display: 'inline-block', animation: 'spin .8s linear infinite' }} />
    </div>
  )
}

function EmptyState({ label, onAdd }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px 20px', color: C.muted }}>
      <div style={{ fontSize: 13.5, marginBottom: 12 }}>No {label} yet.</div>
      {onAdd && (
        <button onClick={onAdd} style={{ padding: '7px 16px', background: C.primary, color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />Add {label}
        </button>
      )}
    </div>
  )
}

function MetricCard({ icon: Icon, label, value, color, bg, loading }) {
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 20px', boxShadow: C.shadow, display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 0 }}>
      <div style={{ width: 40, height: 40, borderRadius: 10, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={18} color={color} strokeWidth={2} />
      </div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, color: C.text, lineHeight: 1.1 }}>
          {loading ? <Loader size={16} color={C.muted} style={{ animation: 'spin .8s linear infinite' }} /> : value}
        </div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{label}</div>
      </div>
    </div>
  )
}

// ─── Campaign form (inline) ───────────────────────────────────────────────────

function CampaignForm({ onSave, onCancel, saving }) {
  const [form, setForm] = useState({ name: '', channel: 'Email', status: 'draft', owner: '', startDate: '', endDate: '' })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div style={{ background: C.primaryBg, border: `1px solid ${C.primary}40`, borderRadius: 10, padding: '16px 18px', marginBottom: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.primary, marginBottom: 12 }}>New Campaign</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 10 }}>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Name *</label>
          <input value={form.name} onChange={e => set('name', e.target.value)}
            placeholder="Campaign name" style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }} />
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Channel</label>
          <select value={form.channel} onChange={e => set('channel', e.target.value)}
            style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }}>
            {['Email', 'LinkedIn', 'Twitter', 'Multi'].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Status</label>
          <select value={form.status} onChange={e => set('status', e.target.value)}
            style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }}>
            {['draft', 'active', 'paused', 'complete'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Owner</label>
          <input value={form.owner} onChange={e => set('owner', e.target.value)}
            placeholder="e.g. Shwetha G." style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }} />
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Start Date</label>
          <input type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)}
            style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }} />
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>End Date</label>
          <input type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)}
            style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => onSave(form)} disabled={!form.name || saving}
          style={{ padding: '6px 16px', background: form.name ? C.primary : C.lighter, color: '#fff', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600, cursor: form.name ? 'pointer' : 'not-allowed' }}>
          {saving ? 'Saving…' : 'Save Campaign'}
        </button>
        <button onClick={onCancel} style={{ padding: '6px 12px', background: 'transparent', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, cursor: 'pointer', color: C.muted }}>
          <X size={13} style={{ verticalAlign: 'middle' }} /> Cancel
        </button>
      </div>
    </div>
  )
}

// ─── Post form (inline) ───────────────────────────────────────────────────────

function PostForm({ onSave, onCancel, saving }) {
  const [form, setForm] = useState({ title: '', platform: 'LinkedIn', scheduledAt: '', status: 'draft', owner: '' })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div style={{ background: C.purpleBg, border: `1px solid ${C.purple}40`, borderRadius: 10, padding: '16px 18px', marginBottom: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.purple, marginBottom: 12 }}>Schedule Post</div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 10, marginBottom: 10 }}>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Title *</label>
          <input value={form.title} onChange={e => set('title', e.target.value)}
            placeholder="Post title" style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }} />
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Platform</label>
          <select value={form.platform} onChange={e => set('platform', e.target.value)}
            style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }}>
            {['LinkedIn', 'Email', 'Twitter'].map(p => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Date & Time</label>
          <input type="datetime-local" value={form.scheduledAt} onChange={e => set('scheduledAt', e.target.value)}
            style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }} />
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, display: 'block', marginBottom: 4 }}>Owner</label>
          <input value={form.owner} onChange={e => set('owner', e.target.value)}
            placeholder="e.g. Rahul M." style={{ width: '100%', padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, background: '#fff' }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => onSave(form)} disabled={!form.title || saving}
          style={{ padding: '6px 16px', background: form.title ? C.purple : C.lighter, color: '#fff', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600, cursor: form.title ? 'pointer' : 'not-allowed' }}>
          {saving ? 'Saving…' : 'Schedule Post'}
        </button>
        <button onClick={onCancel} style={{ padding: '6px 12px', background: 'transparent', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, cursor: 'pointer', color: C.muted }}>
          <X size={13} style={{ verticalAlign: 'middle' }} /> Cancel
        </button>
      </div>
    </div>
  )
}

// ─── Campaigns tab ────────────────────────────────────────────────────────────

function CampaignsTab({ campaigns, loading, onDelete, onAdd }) {
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSave = async (form) => {
    setSaving(true)
    try { await onAdd(form); setShowForm(false) }
    finally { setSaving(false) }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button onClick={() => setShowForm(v => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: 'none', background: C.primary, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={14} /> New Campaign
        </button>
      </div>

      {showForm && <CampaignForm onSave={handleSave} onCancel={() => setShowForm(false)} saving={saving} />}

      <SB title="All Campaigns">
        {loading ? <Spinner /> : campaigns.length === 0 ? (
          <EmptyState label="campaigns" onAdd={() => setShowForm(true)} />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.borderLight}` }}>
                  {['Campaign', 'Channel', 'Status', 'Owner', 'Start', 'End', 'Leads', ''].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c, i) => (
                  <tr key={c._id || i} style={{ borderBottom: i < campaigns.length - 1 ? `1px solid ${C.borderLight}` : 'none' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600, color: C.text }}>{c.name}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 20, color: PLATFORM_COLOR[c.channel] || C.muted, background: '#F3F4F6' }}>{c.channel}</span>
                    </td>
                    <td style={{ padding: '10px 12px' }}><StatusPill status={c.status} /></td>
                    <td style={{ padding: '10px 12px', color: C.sub }}>{c.owner || '—'}</td>
                    <td style={{ padding: '10px 12px', color: C.muted, fontSize: 12.5 }}>{c.startDate || '—'}</td>
                    <td style={{ padding: '10px 12px', color: C.muted, fontSize: 12.5 }}>{c.endDate || '—'}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ fontWeight: 700, color: c.leadsGenerated > 0 ? C.green : C.muted }}>
                        {c.leadsGenerated > 0 ? `+${c.leadsGenerated}` : '—'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <button onClick={() => onDelete(c._id)} title="Delete" style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.light, padding: 4, borderRadius: 6, transition: 'color .12s' }}
                        onMouseEnter={e => e.currentTarget.style.color = C.red}
                        onMouseLeave={e => e.currentTarget.style.color = C.light}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SB>
    </div>
  )
}

// ─── Content Creation tab ─────────────────────────────────────────────────────

function ContentCreationTab({ content, loading }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: 'none', background: C.primary, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={14} /> Generate Content
        </button>
      </div>
      {loading ? <Spinner /> : content.length === 0 ? <EmptyState label="content items" /> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          {content.map((item, i) => {
            const Icon  = CONTENT_ICONS[item.type]  || FileText
            const color = CONTENT_COLORS[item.type] || C.muted
            return (
              <div key={item._id || i} style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', boxShadow: C.shadow, cursor: 'pointer', transition: 'box-shadow .15s' }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = C.shadowMd}
                onMouseLeave={e => e.currentTarget.style.boxShadow = C.shadow}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 9, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={17} color={color} strokeWidth={2} />
                  </div>
                  {item.drafts > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, color, background: `${color}18` }}>
                      {item.drafts} draft{item.drafts !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: C.text, marginBottom: 4 }}>{item.type}</div>
                <div style={{ fontSize: 12, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Posting Calendar tab ─────────────────────────────────────────────────────

function PostingCalendarTab({ posts, loading, onDelete, onAdd }) {
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSave = async (form) => {
    setSaving(true)
    try { await onAdd(form); setShowForm(false) }
    finally { setSaving(false) }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button onClick={() => setShowForm(v => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: 'none', background: C.primary, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={14} /> Schedule Post
        </button>
      </div>

      {showForm && <PostForm onSave={handleSave} onCancel={() => setShowForm(false)} saving={saving} />}

      <SB title="Upcoming Scheduled Posts">
        {loading ? <Spinner /> : posts.length === 0 ? <EmptyState label="posts" onAdd={() => setShowForm(true)} /> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {posts.map((p, i) => (
              <div key={p._id || i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', borderRadius: 10, background: C.bg, border: `1px solid ${C.borderLight}` }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, flexShrink: 0, background: `${PLATFORM_COLOR[p.platform] || C.muted}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {p.platform === 'LinkedIn' && <Share2 size={15} color={C.blue}      strokeWidth={2} />}
                  {p.platform === 'Email'    && <Mail   size={15} color={C.cyan}      strokeWidth={2} />}
                  {p.platform === 'Twitter'  && <Send   size={15} color="#1DA1F2"     strokeWidth={2} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 11.5, color: C.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={11} /> {p.scheduledAt ? p.scheduledAt.replace('T', ' ').slice(0, 16) : '—'}
                    </span>
                    {p.owner && (
                      <span style={{ fontSize: 11.5, color: C.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Users size={11} /> {p.owner}
                      </span>
                    )}
                  </div>
                </div>
                <StatusPill status={p.status} />
                <button onClick={() => onDelete(p._id)} title="Delete" style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.light, padding: 4, borderRadius: 6, transition: 'color .12s', flexShrink: 0 }}
                  onMouseEnter={e => e.currentTarget.style.color = C.red}
                  onMouseLeave={e => e.currentTarget.style.color = C.light}>
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </SB>
    </div>
  )
}

// ─── Timeline tab ─────────────────────────────────────────────────────────────

function timeAgo(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function TimelineTab({ timeline, loading }) {
  return (
    <SB title="Marketing Activity Timeline">
      {loading ? <Spinner /> : timeline.length === 0 ? <EmptyState label="activity" /> : (
        <div style={{ position: 'relative', paddingLeft: 28 }}>
          <div style={{ position: 'absolute', left: 10, top: 4, bottom: 4, width: 2, background: C.borderLight, borderRadius: 2 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {timeline.map((item, idx) => {
              const Icon  = TIMELINE_ICONS[item.type] || Target
              const color = item.color || C.blue
              return (
                <div key={item._id || idx} style={{ display: 'flex', gap: 14, position: 'relative', paddingBottom: idx < timeline.length - 1 ? 20 : 0 }}>
                  <div style={{ position: 'absolute', left: -28 + 10 - 10, top: 2, width: 20, height: 20, borderRadius: '50%', background: `${color}18`, border: `2px solid ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, zIndex: 1 }}>
                    <Icon size={10} color={color} strokeWidth={2.5} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{item.label}</span>
                      <span style={{ fontSize: 11, color: C.light }}>{timeAgo(item.createdAt)}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: C.muted }}>{item.detail}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </SB>
  )
}

// ─── ICP Campaigns tab ────────────────────────────────────────────────────────
function IcpCampaignsTab() {
  const STEPS = [
    { n: 1, title: 'Define ICP',         desc: 'Set scoring criteria — industry, company size, funding, title, intent signals.' },
    { n: 2, title: 'Score Leads',        desc: 'AI evaluates each lead against your ICP and assigns a score 0–100.' },
    { n: 3, title: 'Segment by Tier',    desc: 'Auto-group leads into Tier A (≥75), Tier B (50–74), Tier C (<50).' },
    { n: 4, title: 'Draft Outreach',     desc: 'Personalised email drafts generated for each tier using news & ICP data.' },
    { n: 5, title: 'Human Approval',     desc: 'Review and approve email drafts before they go out.' },
    { n: 6, title: 'Send & Track',       desc: 'Approved emails sent; opens, clicks, and replies tracked automatically.' },
  ]
  return (
    <SB title="ICP-Driven Campaigns">
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.65 }}>
          ICP Campaigns run your entire outbound motion end-to-end — from scoring leads to sending personalised outreach — powered by AI.
          Configure your ICP criteria in <strong>Settings → ICP</strong>, then trigger from the Automation page.
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, borderRadius: 10, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
        {STEPS.map((s, i) => (
          <div key={s.n} style={{ display: 'flex', gap: 16, padding: '14px 18px', borderBottom: i < STEPS.length - 1 ? `1px solid ${C.borderLight}` : 'none', alignItems: 'flex-start', background: '#fff' }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,#2563EB,#4F46E5)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#fff', fontSize: 12, fontWeight: 800 }}>
              {s.n}
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: C.text, marginBottom: 3 }}>{s.title}</div>
              <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.6 }}>{s.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </SB>
  )
}

// ─── Main Marketing page ──────────────────────────────────────────────────────

const TABS = [
  { k: 'campaigns', l: 'Campaigns',        Icon: Target       },
  { k: 'icp',       l: 'ICP Campaigns',    Icon: Megaphone    },
  { k: 'content',   l: 'Content Creation', Icon: FileText     },
  { k: 'calendar',  l: 'Posting Calendar', Icon: CalendarDays },
  { k: 'timeline',  l: 'Timeline',         Icon: Activity     },
]

export function MarketingPage({ defaultTab }) {
  const [tab, setTab] = useState(defaultTab || 'campaigns')

  useEffect(() => { if (defaultTab) setTab(defaultTab) }, [defaultTab])

  const [metrics,   setMetrics]   = useState(null)
  const [campaigns, setCampaigns] = useState([])
  const [content,   setContent]   = useState([])
  const [posts,     setPosts]     = useState([])
  const [timeline,  setTimeline]  = useState([])

  const [loadingMetrics,   setLoadingMetrics]   = useState(true)
  const [loadingCampaigns, setLoadingCampaigns] = useState(true)
  const [loadingContent,   setLoadingContent]   = useState(true)
  const [loadingPosts,     setLoadingPosts]     = useState(true)
  const [loadingTimeline,  setLoadingTimeline]  = useState(true)

  const reloadMetrics = useCallback(() => {
    MarketingApi.metrics().then(setMetrics).catch(() => {}).finally(() => setLoadingMetrics(false))
  }, [])

  useEffect(() => {
    reloadMetrics()
    MarketingApi.campaigns().then(d => setCampaigns(d.items ?? d)).catch(() => {}).finally(() => setLoadingCampaigns(false))
    MarketingApi.content().then(d => setContent(d.items ?? d)).catch(() => {}).finally(() => setLoadingContent(false))
    MarketingApi.posts().then(d => setPosts(d.items ?? d)).catch(() => {}).finally(() => setLoadingPosts(false))
    MarketingApi.timeline().then(d => setTimeline(d.items ?? d)).catch(() => {}).finally(() => setLoadingTimeline(false))
  }, [reloadMetrics])

  const handleAddCampaign = async (form) => {
    const created = await MarketingApi.createCampaign(form)
    setCampaigns(prev => [created, ...prev])
    reloadMetrics()
  }

  const handleDeleteCampaign = async (id) => {
    await MarketingApi.deleteCampaign(id)
    setCampaigns(prev => prev.filter(c => c._id !== id))
    reloadMetrics()
  }

  const handleAddPost = async (form) => {
    const created = await MarketingApi.createPost(form)
    setPosts(prev => [...prev, created].sort((a, b) => (a.scheduledAt || '').localeCompare(b.scheduledAt || '')))
    reloadMetrics()
  }

  const handleDeletePost = async (id) => {
    await MarketingApi.deletePost(id)
    setPosts(prev => prev.filter(p => p._id !== id))
    reloadMetrics()
  }

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100, margin: '0 auto' }}>

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: 'linear-gradient(135deg, #2563EB18, #4F46E518)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Megaphone size={17} color={C.primary} strokeWidth={2} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: C.text, letterSpacing: '-.03em' }}>Marketing</h1>
        </div>
        <p style={{ fontSize: 13.5, color: C.muted, marginLeft: 44 }}>
          Manage campaigns, content, schedules, and marketing activity.
        </p>
      </div>

      {/* ── Metric cards ────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 28 }}>
        <MetricCard icon={Target}     label="Active Campaigns" value={metrics?.activeCampaigns ?? 0} color={C.blue}   bg={C.primaryBg} loading={loadingMetrics} />
        <MetricCard icon={Send}       label="Scheduled Posts"  value={metrics?.scheduledPosts  ?? 0} color={C.purple} bg={C.purpleBg}  loading={loadingMetrics} />
        <MetricCard icon={FileText}   label="Content Drafts"   value={metrics?.contentDrafts   ?? 0} color={C.amber}  bg={C.amberBg}   loading={loadingMetrics} />
        <MetricCard icon={TrendingUp} label="Leads Generated"  value={metrics?.leadsGenerated  ?? 0} color={C.green}  bg={C.greenBg}   loading={loadingMetrics} />
      </div>

      {/* ── Tab bar ─────────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 4, borderBottom: `1px solid ${C.borderLight}`, marginBottom: 22 }}>
        {TABS.map(t => (
          <button key={t.k} onClick={() => setTab(t.k)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 13, fontWeight: tab === t.k ? 700 : 500, color: tab === t.k ? C.primary : C.muted, background: 'none', border: 'none', borderBottom: tab === t.k ? `2px solid ${C.primary}` : '2px solid transparent', cursor: 'pointer', marginBottom: -1, transition: 'all .15s' }}>
            <t.Icon size={13} strokeWidth={tab === t.k ? 2.2 : 1.8} />
            {t.l}
          </button>
        ))}
      </div>

      {/* ── Tab content ─────────────────────────────────────────────────────── */}
      {tab === 'campaigns' && <CampaignsTab campaigns={campaigns} loading={loadingCampaigns} onAdd={handleAddCampaign} onDelete={handleDeleteCampaign} />}
      {tab === 'icp'       && <IcpCampaignsTab />}
      {tab === 'content'   && <ContentCreationTab content={content} loading={loadingContent} />}
      {tab === 'calendar'  && <PostingCalendarTab posts={posts} loading={loadingPosts} onAdd={handleAddPost} onDelete={handleDeletePost} />}
      {tab === 'timeline'  && <TimelineTab timeline={timeline} loading={loadingTimeline} />}
    </div>
  )
}
