import { useState } from 'react'
import { C } from '../lib/constants'
import { Av, Btn, Inp } from '../components/common/Atoms'

export function SettingsPage({ onNavigate }) {
  const [tab, setTab] = useState('profile')
  const [profile, setProfile] = useState({ name: 'Shwetha Gowd', email: 'shwetha.gowd@keehoo.ai', title: 'Sales Manager', company: 'Keehoo', phone: '', timezone: 'Asia/Kolkata', avatar: '' })
  const [notifPrefs, setNotifPrefs] = useState({ newLead: true, icpScore: true, emailReply: true, dealClose: true, taskDue: false, weeklyReport: true })
  const [saved, setSaved] = useState(false)

  function save() { setSaved(true); setTimeout(() => setSaved(false), 2000) }

  const TABS = [
    { id: 'profile',       label: 'Profile'       },
    { id: 'notifications', label: 'Notifications' },
    { id: 'integrations',  label: 'Integrations'  },
    { id: 'security',      label: 'Security'      },
    { id: 'team',          label: 'Team'          },
  ]

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Sidebar */}
      <div style={{ width: 220, borderRight: '1px solid #f0f0f0', padding: '24px 12px', background: '#fafafa', flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5, padding: '0 8px', marginBottom: 8 }}>Settings</div>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 12px',
            borderRadius: 9, border: 'none', cursor: 'pointer', marginBottom: 2, textAlign: 'left',
            background: tab === t.id ? '#EEF2FF' : 'transparent',
            color: tab === t.id ? '#6366F1' : C.text, fontWeight: tab === t.id ? 600 : 400, fontSize: 13.5, transition: 'all .15s',
          }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>

        {tab === 'profile' && (
          <div style={{ maxWidth: 560 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 4 }}>Profile</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 28 }}>Manage your personal information and preferences</div>
            {/* Avatar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28, background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '20px 24px' }}>
              <Av name={profile.name} size={64} />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{profile.name}</div>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>{profile.title} · {profile.company}</div>
                <button style={{ marginTop: 10, fontSize: 12, fontWeight: 600, color: '#6366F1', background: '#EEF2FF', border: 'none', padding: '5px 12px', borderRadius: 7, cursor: 'pointer' }}>Change photo</button>
              </div>
            </div>
            {/* Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '20px 24px', marginBottom: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Inp label="Full name" value={profile.name} onChange={v => setProfile(p => ({ ...p, name: v }))} />
                <Inp label="Email" value={profile.email} onChange={v => setProfile(p => ({ ...p, email: v }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Inp label="Job title" value={profile.title} onChange={v => setProfile(p => ({ ...p, title: v }))} />
                <Inp label="Company" value={profile.company} onChange={v => setProfile(p => ({ ...p, company: v }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Inp label="Phone" value={profile.phone} onChange={v => setProfile(p => ({ ...p, phone: v }))} placeholder="+91 98765 43210" />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 4 }}>Timezone</div>
                  <select value={profile.timezone} onChange={e => setProfile(p => ({ ...p, timezone: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, color: C.text, outline: 'none' }}>
                    <option value="Asia/Kolkata">India (IST)</option>
                    <option value="America/New_York">New York (EST)</option>
                    <option value="America/Los_Angeles">Los Angeles (PST)</option>
                    <option value="Europe/London">London (GMT)</option>
                    <option value="Asia/Singapore">Singapore (SGT)</option>
                  </select>
                </div>
              </div>
            </div>
            <Btn variant="primary" onClick={save}>{saved ? 'Saved' : 'Save Changes'}</Btn>
          </div>
        )}

        {tab === 'notifications' && (
          <div style={{ maxWidth: 520 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 4 }}>Notifications</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 28 }}>Choose what activity triggers a notification</div>
            <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, overflow: 'hidden' }}>
              {[
                { key: 'newLead', label: 'New lead added', desc: 'When a lead is imported or created' },
                { key: 'icpScore', label: 'ICP score computed', desc: 'When AI scores a lead' },
                { key: 'emailReply', label: 'Email reply received', desc: 'When a prospect replies to your outreach' },
                { key: 'dealClose', label: 'Deal closed', desc: 'When a deal is marked as won' },
                { key: 'taskDue', label: 'Task due today', desc: 'Morning reminder for tasks due today' },
                { key: 'weeklyReport', label: 'Weekly summary', desc: 'Pipeline recap every Monday morning' },
              ].map((n, i, arr) => (
                <div key={n.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px 20px', borderBottom: i < arr.length - 1 ? '1px solid #f5f5f5' : 'none' }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: C.text }}>{n.label}</div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{n.desc}</div>
                  </div>
                  <div onClick={() => setNotifPrefs(p => ({ ...p, [n.key]: !p[n.key] }))}
                    style={{
                      width: 42, height: 22, borderRadius: 11, cursor: 'pointer', transition: 'background .2s', flexShrink: 0,
                      background: notifPrefs[n.key] ? '#6366F1' : '#d1d5db', position: 'relative',
                    }}>
                    <div style={{
                      width: 18, height: 18, borderRadius: '50%', background: '#fff',
                      position: 'absolute', top: 2, transition: 'left .2s',
                      left: notifPrefs[n.key] ? 22 : 2,
                    }} />
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16 }}><Btn variant="primary" onClick={save}>{saved ? 'Saved' : 'Save Preferences'}</Btn></div>
          </div>
        )}

        {tab === 'integrations' && (
          <div style={{ maxWidth: 560 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 4 }}>Integrations</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 28 }}>Connect your tools to supercharge your pipeline</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { initials: 'OL', name: 'Outlook / Microsoft 365',  desc: 'Send emails directly from Revyn',      connected: true,  color: '#0078D4' },
                { initials: 'LI', name: 'LinkedIn Sales Navigator',  desc: 'Import leads and enrich profiles',        connected: false, color: '#0077B5' },
                { initials: 'HS', name: 'HubSpot',                   desc: 'Two-way sync of contacts and deals',      connected: false, color: '#FF7A59' },
                { initials: 'GD', name: 'Google Drive',              desc: 'Attach contracts and proposals',          connected: false, color: '#4285F4' },
                { initials: 'SL', name: 'Slack',                     desc: 'Get deal alerts in your Slack channels',  connected: false, color: '#4A154B' },
              ].map(intg => (
                <div key={intg.name} style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '16px 20px' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: intg.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: intg.color, flexShrink: 0 }}>{intg.initials}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: C.text }}>{intg.name}</span>
                      {intg.connected && <span style={{ fontSize: 10.5, fontWeight: 700, color: '#10B981', background: '#ECFDF5', padding: '2px 7px', borderRadius: 10 }}>Connected</span>}
                    </div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{intg.desc}</div>
                  </div>
                  <Btn size="sm" variant={intg.connected ? 'default' : 'primary'}>{intg.connected ? 'Manage' : 'Connect'}</Btn>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div style={{ maxWidth: 520 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 4 }}>Security</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 28 }}>Manage your account security settings</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '20px 24px' }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 14 }}>Change password</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <Inp label="Current password" type="password" value="" onChange={() => {}} placeholder="••••••••" />
                  <Inp label="New password" type="password" value="" onChange={() => {}} placeholder="••••••••" />
                  <Inp label="Confirm new password" type="password" value="" onChange={() => {}} placeholder="••••••••" />
                  <Btn variant="primary" size="sm">Update password</Btn>
                </div>
              </div>
              <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '20px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>Two-factor authentication</div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>Add an extra layer of security to your account</div>
                  </div>
                  <Btn size="sm" variant="primary">Enable 2FA</Btn>
                </div>
              </div>
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 14, padding: '20px 24px' }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#DC2626', marginBottom: 6 }}>Danger zone</div>
                <div style={{ fontSize: 12.5, color: '#B91C1C', marginBottom: 12 }}>Once you delete your account, there is no going back.</div>
                <Btn size="sm" variant="default" style={{ color: '#DC2626', borderColor: '#FECACA' }}>Delete account</Btn>
              </div>
            </div>
          </div>
        )}

        {tab === 'team' && (
          <div style={{ maxWidth: 600 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 4 }}>Team</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 28 }}>Manage team members and permissions</div>
            <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, overflow: 'hidden', marginBottom: 16 }}>
              {[
                { name: 'Shwetha Gowd', email: 'shwetha.gowd@keehoo.ai', role: 'Admin', active: true },
                { name: 'Rahul Sharma', email: 'rahul@keehoo.ai', role: 'Sales Rep', active: true },
                { name: 'Priya Nair', email: 'priya@keehoo.ai', role: 'Sales Rep', active: false },
              ].map((m, i, arr) => (
                <div key={m.email} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', borderBottom: i < arr.length - 1 ? '1px solid #f5f5f5' : 'none' }}>
                  <Av name={m.name} size={36} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: C.text }}>{m.name}</span>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: m.active ? '#10B981' : '#9CA3AF', background: m.active ? '#ECFDF5' : '#f3f4f6', padding: '2px 7px', borderRadius: 10 }}>{m.active ? 'Active' : 'Inactive'}</span>
                    </div>
                    <div style={{ fontSize: 12, color: C.muted }}>{m.email}</div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#6366F1', background: '#EEF2FF', padding: '4px 10px', borderRadius: 8 }}>{m.role}</span>
                  <Btn size="xs" variant="default">Edit</Btn>
                </div>
              ))}
            </div>
            <Btn variant="primary" size="sm">+ Invite teammate</Btn>
          </div>
        )}

      </div>
    </div>
  )
}
