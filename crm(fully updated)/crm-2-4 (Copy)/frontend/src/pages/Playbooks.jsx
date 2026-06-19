import { useState } from 'react'
import { C } from '../lib/constants'
import { Btn } from '../components/common/Atoms'
import { FileText, Plus, Save, Clock, History, Variable, Play, Sparkles, Check, ChevronRight } from 'lucide-react'

export default function PlaybooksPage() {
  const [templates, setTemplates] = useState([
    {
      id: 1,
      label: 'Pain-point opener',
      subject: 'Quick question about [COMPANY]',
      body: 'Hi [NAME],\n\nI noticed [COMPANY] has been scaling rapidly. Teams at your stage typically hit a wall with [specific pain].\n\nWe helped [Reference company] solve this in 6 weeks — happy to share how.\n\nWorth a 15-min chat?',
      replyRate: 34,
      openRate: 67,
      used: 148,
      lastModified: '2 hours ago',
      modifiedBy: 'Shwetha Gowd',
      category: 'Outbound'
    },
    {
      id: 2,
      label: 'News hook',
      subject: 'Saw [COMPANY]\'s recent announcement',
      body: 'Hi [NAME],\n\nCongrats on the recent news — impressive momentum.\n\nOne thing we see at this stage: [insight relevant to their growth].\n\nWe helped [Reference] navigate exactly this. Worth a quick call?',
      replyRate: 42,
      openRate: 78,
      used: 94,
      lastModified: 'Yesterday',
      modifiedBy: 'AI Optimizer',
      category: 'Intent'
    },
    {
      id: 3,
      label: 'Referral',
      subject: '[REFERENCE] suggested I reach out',
      body: 'Hi [NAME],\n\n[Reference] thought you\'d find value in what we\'re building.\n\nWe help [persona] at [stage] companies do [outcome] in [timeframe].\n\nOpen to a quick 15 minutes?',
      replyRate: 29,
      openRate: 59,
      used: 212,
      lastModified: '3 days ago',
      modifiedBy: 'Shwetha Gowd',
      category: 'Referral'
    },
    {
      id: 4,
      label: 'ROI-first',
      subject: 'How [Reference] 3x\'d [metric] in 60 days',
      body: 'Hi [NAME],\n\nQuick one — [Reference] used our platform to [specific outcome] in [timeframe].\n\nGiven [COMPANY]\'s focus on [area], I think we could do something similar.\n\nWant to see the playbook?',
      replyRate: 39,
      openRate: 71,
      used: 120,
      lastModified: '4 days ago',
      modifiedBy: 'AI Optimizer',
      category: 'Outbound'
    }
  ])

  const [selectedId, setSelectedId] = useState(1)
  const activeTemplate = templates.find(t => t.id === selectedId) || templates[0]

  const [subject, setSubject] = useState(activeTemplate.subject)
  const [body, setBody] = useState(activeTemplate.body)
  const [label, setLabel] = useState(activeTemplate.label)
  const [category, setCategory] = useState(activeTemplate.category)

  // Scheduling state
  const [stepsCount, setStepsCount] = useState(3)
  const [delayDays, setDelayDays] = useState(3)
  const [excludeWeekends, setExcludeWeekends] = useState(true)

  // Save changes
  const [saved, setSaved] = useState(false)
  const handleSave = () => {
    setTemplates(ts => ts.map(t => {
      if (t.id === selectedId) {
        return {
          ...t,
          label,
          subject,
          body,
          category,
          lastModified: 'Just now',
          modifiedBy: 'Shwetha Gowd'
        }
      }
      return t
    }))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  // Handle template selection change
  const selectTemplate = (t) => {
    setSelectedId(t.id)
    setLabel(t.label)
    setSubject(t.subject)
    setBody(t.body)
    setCategory(t.category)
  }

  const variables = ['[NAME]', '[COMPANY]', '[Reference]', '[SENDER]', '[specific pain]', '[persona]', '[outcome]', '[timeframe]']

  const insertVariable = (v) => {
    setBody(b => b + ' ' + v)
  }

  // Version History timeline mockup
  const history = [
    { version: 'v3.1', date: 'Today, 2:14 PM', author: 'Shwetha Gowd', change: 'Updated pain-point hook for B2B SaaS' },
    { version: 'v3.0', date: 'Yesterday, 11:05 AM', author: 'AI Optimizer', change: 'A/B test auto-approved: Pain-point opener outperform by 12%' },
    { version: 'v2.9', date: 'May 24, 2026', author: 'System', change: 'Initial prompt templates migration from App.jsx' }
  ]

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden', background: C.bg }}>

      {/* Left panel: template selector */}
      <div style={{ width: 300, borderRight: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', background: '#fff', flexShrink: 0 }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 800, color: C.text }}>AI Playbooks</h2>
            <p style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>Outreach & template engines</p>
          </div>
          <button style={{ width: 28, height: 28, borderRadius: '50%', background: '#6366F1', border: 'none', color: '#fff', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 6px rgba(99,102,241,.3)' }}
            onClick={() => {
              const newT = {
                id: Date.now(),
                label: 'New Playbook',
                subject: 'New outreach subject',
                body: 'Hi [NAME],\n\nWrite your outreach pitch here...',
                replyRate: 0,
                openRate: 0,
                used: 0,
                lastModified: 'Just now',
                modifiedBy: 'Shwetha Gowd',
                category: 'Outbound'
              }
              setTemplates(ts => [...ts, newT])
              selectTemplate(newT)
            }}>
            <Plus size={14} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {templates.map(t => {
            const isAct = t.id === selectedId
            return (
              <div key={t.id} onClick={() => selectTemplate(t)}
                style={{
                  padding: '12px 16px', borderRadius: 12, cursor: 'pointer', transition: 'all .12s',
                  background: isAct ? '#EEF2FF' : 'transparent',
                  border: `1.5px solid ${isAct ? '#6366F1' : 'transparent'}`
                }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: isAct ? '#6366F1' : C.text }}>{t.label}</span>
                  <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 10, background: isAct ? '#C7D2FE' : '#F3F4F6', color: isAct ? '#4338CA' : C.muted }}>{t.category}</span>
                </div>
                <p style={{ fontSize: 11, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.subject}</p>
                <div style={{ display: 'flex', gap: 12, marginTop: 10, fontSize: 11, fontWeight: 600 }}>
                  <span style={{ color: '#10B981' }}>🎯 {t.replyRate}% reply</span>
                  <span style={{ color: '#0EA5E9' }}>👁 {t.openRate}% open</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Center panel: Editor & variables */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 280px', minWidth: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', borderRight: '1px solid #E5E7EB' }}>
          <div style={{ padding: '16px 28px', borderBottom: '1px solid #E5E7EB', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input value={label} onChange={e => setLabel(e.target.value)}
                style={{ fontSize: 16, fontWeight: 800, color: C.text, border: 'none', borderBottom: '1.5px solid transparent', outline: 'none', padding: '2px 0' }}
                onFocus={e => e.target.style.borderBottomColor = '#6366F1'} onBlur={e => e.target.style.borderBottomColor = 'transparent'} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn variant="primary" size="sm" onClick={handleSave} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {saved ? <Check size={14} /> : <Save size={14} />} {saved ? 'Saved' : 'Save Playbook'}
              </Btn>
            </div>
          </div>

          <div style={{ flex: 1, padding: '24px 28px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Subject */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5 }}>Email Subject</label>
              <input value={subject} onChange={e => setSubject(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #E5E7EB', fontSize: 13.5, outline: 'none', background: '#fff' }}
                onFocus={e => e.target.style.borderColor = '#6366F1'} onBlur={e => e.target.style.borderColor = '#E5E7EB'} />
            </div>

            {/* Editor Body */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, minHeight: 300 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .5 }}>Email Body Template</label>
                <span style={{ fontSize: 11, color: '#6366F1', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Sparkles size={11} /> AI Autocomplete Active
                </span>
              </div>
              <textarea value={body} onChange={e => setBody(e.target.value)}
                style={{ width: '100%', flex: 1, padding: '14px 16px', borderRadius: 10, border: '1.5px solid #E5E7EB', fontSize: 14, outline: 'none', resize: 'none', fontFamily: 'inherit', lineHeight: 1.6, boxSizing: 'border-box' }}
                onFocus={e => e.target.style.borderColor = '#6366F1'} onBlur={e => e.target.style.borderColor = '#E5E7EB'} />
            </div>

            {/* Insertable variables */}
            <div style={{ background: '#F8F9FA', borderRadius: 12, padding: '14px 18px', border: '1px solid #E5E7EB' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Variable size={13} color="#6366F1" />
                <span style={{ fontSize: 12, fontWeight: 700, color: C.text }}>Dynamic Variables</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {variables.map(v => (
                  <button key={v} onClick={() => insertVariable(v)}
                    style={{ padding: '4px 10px', borderRadius: 20, border: '1px solid #D1D5DB', background: '#fff', fontSize: 11.5, color: C.sub, cursor: 'pointer', fontWeight: 600, transition: 'all .1s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366F1'; e.currentTarget.style.background = '#EEF2FF'; e.currentTarget.style.color = '#6366F1' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#D1D5DB'; e.currentTarget.style.background = '#fff'; e.currentTarget.style.color = C.sub }}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right sidebar: Scheduling controls & revision history */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, height: '100%', overflowY: 'auto', background: '#fff' }}>
          {/* Scheduling */}
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #E5E7EB' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
              <Clock size={14} color="#6366F1" />
              <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Nurture Sequence Settings</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 4 }}>
                  <span>Steps in sequence</span>
                  <span style={{ color: '#6366F1' }}>{stepsCount} steps</span>
                </div>
                <input type="range" min="1" max="5" value={stepsCount} onChange={e => setStepsCount(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#6366F1', height: 4, cursor: 'pointer' }} />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 4 }}>
                  <span>Follow-up delay</span>
                  <span style={{ color: '#6366F1' }}>{delayDays} days</span>
                </div>
                <input type="range" min="1" max="14" value={delayDays} onChange={e => setDelayDays(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#6366F1', height: 4, cursor: 'pointer' }} />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginTop: 4 }}>
                <input type="checkbox" checked={excludeWeekends} onChange={e => setExcludeWeekends(e.target.checked)} style={{ accentColor: '#6366F1' }} />
                <span style={{ fontSize: 12, color: C.text, fontWeight: 500 }}>Exclude weekends</span>
              </label>
            </div>
          </div>

          {/* Revision history */}
          <div style={{ padding: '20px 24px', flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
              <History size={14} color="#6366F1" />
              <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Revision History</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {history.map((h, i) => (
                <div key={i} style={{ borderLeft: '2px solid #E5E7EB', paddingLeft: 12, position: 'relative' }}>
                  <div style={{ position: 'absolute', left: -5, top: 4, width: 8, height: 8, borderRadius: '50%', background: i===0 ? '#6366F1' : '#D1D5DB' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: i===0 ? '#6366F1' : C.text }}>{h.version}</span>
                    <span style={{ fontSize: 10, color: C.muted }}>{h.date}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: C.sub, marginTop: 2 }}>{h.change}</div>
                  <div style={{ fontSize: 10, color: C.muted, marginTop: 4 }}>By <strong>{h.author}</strong></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
