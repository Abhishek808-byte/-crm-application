import { useState } from 'react'
import { C } from '../lib/constants'
import { Inp, Btn, PH, ES } from '../components/common/Atoms'

export function PlaceholderPage({ title }) {
  return (
    <div style={{ padding: '28px', flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PH title={title} subtitle="Coming soon" />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ES message={`${title} — coming soon`} />
      </div>
    </div>
  )
}

export default function ProfilePage({ onNavigate }) {
  const [editMode, setEditMode] = useState(false)
  const [profile, setProfile] = useState({
    name: 'Shwetha Gowd', email: 'shwetha.gowd@keehoo.ai',
    title: 'Sales Manager', company: 'Keehoo', phone: '', bio: '',
    timezone: 'Asia/Kolkata', joined: 'Jan 2025',
  })
  const [saved, setSaved] = useState(false)

  const stats = [
    { label: 'Leads managed', value: '—' },
    { label: 'Deals closed', value: '—' },
    { label: 'Emails sent', value: '—' },
    { label: 'Win rate', value: '—%' },
  ]

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 24px' }}>
      {/* Cover + avatar */}
      <div style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', borderRadius: '16px 16px 0 0', height: 140, position: 'relative', marginBottom: 56 }}>
        <div style={{ position: 'absolute', bottom: -40, left: 32, width: 80, height: 80, borderRadius: '50%', border: '4px solid #fff', background: '#6366F1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#fff', fontWeight: 700 }}>
          {profile.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
        </div>
        <button onClick={() => { if (editMode) { setSaved(true); setTimeout(() => setSaved(false), 2000) } setEditMode(e => !e) }}
          style={{ position: 'absolute', bottom: -48, right: 0, padding: '8px 18px', borderRadius: 9, border: `1px solid ${editMode ? '#6366F1' : '#e5e7eb'}`, background: editMode ? '#6366F1' : '#fff', color: editMode ? '#fff' : C.text, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          {editMode ? (saved ? 'Saved' : 'Save Profile') : 'Edit Profile'}
        </button>
      </div>

      {/* Name + meta */}
      <div style={{ marginBottom: 24 }}>
        {editMode ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <Inp label="Full name" value={profile.name} onChange={v => setProfile(p => ({ ...p, name: v }))} />
            <Inp label="Job title" value={profile.title} onChange={v => setProfile(p => ({ ...p, title: v }))} />
            <Inp label="Email" value={profile.email} onChange={v => setProfile(p => ({ ...p, email: v }))} />
            <Inp label="Phone" value={profile.phone} onChange={v => setProfile(p => ({ ...p, phone: v }))} placeholder="+91 98765 43210" />
            <Inp label="Company" value={profile.company} onChange={v => setProfile(p => ({ ...p, company: v }))} />
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 4 }}>Bio</div>
              <textarea value={profile.bio} onChange={e => setProfile(p => ({ ...p, bio: e.target.value }))} placeholder="Tell your team about yourself…"
                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, resize: 'none', height: 60, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontSize: 22, fontWeight: 800, color: C.text }}>{profile.name}</div>
            <div style={{ fontSize: 14, color: C.muted, marginTop: 3 }}>{profile.title} · {profile.company}</div>
            <div style={{ fontSize: 13, color: C.muted, marginTop: 4, display: 'flex', alignItems: 'center', gap: 12 }}>
              <span>{profile.email}</span>
              {profile.phone && <span>{profile.phone}</span>}
              <span>{profile.timezone}</span>
              <span>Joined {profile.joined}</span>
            </div>
            {profile.bio && <div style={{ marginTop: 10, fontSize: 13.5, color: C.text, lineHeight: 1.6 }}>{profile.bio}</div>}
          </>
        )}
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 24 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '16px 18px', textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: C.primary }}>{s.value}</div>
            <div style={{ fontSize: 11.5, color: C.muted, marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, overflow: 'hidden' }}>
        {[
          { label: 'Account Settings', desc: 'Notifications, security, integrations', action: () => onNavigate?.('settings') },
          { label: 'Team Members',    desc: 'Manage who has access to Revyn',   action: () => onNavigate?.('settings') },
          { label: 'Activity Log',    desc: 'View your recent actions',             action: () => {} },
        ].map((item, i, arr) => (
          <div key={item.label} onClick={item.action} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '15px 20px', cursor: 'pointer', borderBottom: i < arr.length - 1 ? '1px solid #f5f5f5' : 'none', transition: 'background .1s' }}
            onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: C.text }}>{item.label}</div>
              <div style={{ fontSize: 12, color: C.muted }}>{item.desc}</div>
            </div>
            <span style={{ color: C.muted, fontSize: 14 }}>›</span>
          </div>
        ))}
      </div>
    </div>
  )
}
