import { useState, Fragment } from 'react'
import { C } from '../lib/constants'
import { Btn, Av } from '../components/common/Atoms'

export default function CalendarPage({ leads }) {
  const now = new Date()
  const [cur, setCur] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [meetings, setMeetings] = useState([])
  const [form, setForm] = useState(null)   // null = closed; {date,…} = open
  const [viewEvent, setViewEvent] = useState(null)  // event being viewed/edited

  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

  const MEET_TYPES = [
    { key:'demo',     label:'Demo',       color:'#6366F1', icon:'D' },
    { key:'call',     label:'Call',       color:'#0EA5E9', icon:'C' },
    { key:'meeting',  label:'Meeting',    color:'#8B5CF6', icon:'M' },
    { key:'followup', label:'Follow-up',  color:'#F59E0B', icon:'F' },
    { key:'close',    label:'Close',      color:'#10B981', icon:'W' },
  ]

  // Build events from leads + custom meetings
  const leadEvents = []
  leads.forEach(l => {
    if (l.demoDate)  leadEvents.push({ id:`demo-${l.id}`,  date:l.demoDate,  label:`Demo: ${l.company}`,  color:'#6366F1', icon:'▶', lead:l, type:'demo'  })
    if (l.closeDate) leadEvents.push({ id:`close-${l.id}`, date:l.closeDate, label:`Close: ${l.company}`, color:'#10B981', icon:'W', lead:l, type:'close' })
  })
  const customEvents = meetings.map(m => {
    const mt = MEET_TYPES.find(t => t.key === m.type) || MEET_TYPES[2]
    const lead = leads.find(l => l.id === m.leadId) || { name: m.leadName||'', company: m.leadName||'', id:null }
    return { id:`meet-${m.id}`, date:m.date, label:m.title, color:mt.color, icon:mt.icon, lead, type:m.type, meeting:m }
  })
  const allEvents = [...leadEvents, ...customEvents]

  const firstDay = new Date(cur.y, cur.m, 1).getDay()
  const daysInMonth = new Date(cur.y, cur.m + 1, 0).getDate()

  function dateStr(d) { return `${cur.y}-${String(cur.m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}` }
  function eventsOnDay(d) { const s = dateStr(d); return allEvents.filter(e => e.date === s || e.date?.startsWith(s)) }

  const upcoming = allEvents
    .filter(e => e.date && new Date(e.date) >= now)
    .sort((a,b) => new Date(a.date) - new Date(b.date))
    .slice(0, 15)

  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  function openNew(d) {
    setForm({ title:'', type:'meeting', leadId:'', leadName:'', date: d ? dateStr(d) : '', time:'10:00', duration:'60', notes:'', leadSearch:'' })
  }
  function saveMeeting() {
    if (!form.title.trim() || !form.date) return
    if (form.editId) {
      setMeetings(ms => ms.map(m => m.id === form.editId ? {...m, title:form.title, type:form.type, leadId:form.leadId, leadName:form.leadName, date:form.date, time:form.time, duration:form.duration, notes:form.notes} : m))
    } else {
      setMeetings(ms => [...ms, { id: Date.now(), title:form.title, type:form.type, leadId:form.leadId, leadName:form.leadName, date:form.date, time:form.time, duration:form.duration, notes:form.notes }])
    }
    setForm(null)
  }
  function deleteMeeting(id) { setMeetings(ms => ms.filter(m => m.id !== id)); setViewEvent(null) }

  const inpStyle = { padding:'8px 11px', border:'1.5px solid #e5e7eb', borderRadius:8, fontSize:13, outline:'none', width:'100%', boxSizing:'border-box', color:C.text }
  const focusStyle = e => { e.target.style.borderColor='#6366F1'; e.target.style.background='#f5f5ff' }
  const blurStyle  = e => { e.target.style.borderColor='#e5e7eb'; e.target.style.background='#fff' }

  return (
    <div style={{ display:'flex', height:'100%', overflow:'hidden', position:'relative' }}>

      {/* ── Main calendar ─────────────────────────────────────────────── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', padding:'20px 24px', overflow:'hidden' }}>
        {/* Nav row */}
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
          <button onClick={() => setCur(c => { const d=new Date(c.y,c.m-1); return {y:d.getFullYear(),m:d.getMonth()} })}
            style={{ width:32, height:32, borderRadius:8, border:'1px solid #e5e7eb', background:'#fff', cursor:'pointer', fontSize:16, display:'flex', alignItems:'center', justifyContent:'center' }}>‹</button>
          <div style={{ flex:1, fontSize:18, fontWeight:700, color:C.text, textAlign:'center' }}>{MONTHS[cur.m]} {cur.y}</div>
          <button onClick={() => setCur(c => { const d=new Date(c.y,c.m+1); return {y:d.getFullYear(),m:d.getMonth()} })}
            style={{ width:32, height:32, borderRadius:8, border:'1px solid #e5e7eb', background:'#fff', cursor:'pointer', fontSize:16, display:'flex', alignItems:'center', justifyContent:'center' }}>›</button>
          <Btn size="sm" variant="default" onClick={() => setCur({y:now.getFullYear(),m:now.getMonth()})}>Today</Btn>
          <Btn size="sm" variant="primary" onClick={() => openNew(null)}>+ Schedule</Btn>
        </div>

        {/* Day headers */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:2, marginBottom:2 }}>
          {DAYS.map(d => <div key={d} style={{ padding:'6px', fontSize:11, fontWeight:700, color:C.muted, textAlign:'center', textTransform:'uppercase', letterSpacing:.5 }}>{d}</div>)}
        </div>

        {/* Grid */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:2, flex:1, overflow:'hidden' }}>
          {cells.map((d, i) => {
            const isToday = d && cur.y===now.getFullYear() && cur.m===now.getMonth() && d===now.getDate()
            const dayEvts = d ? eventsOnDay(d) : []
            return (
              <div key={i} onClick={() => d && openNew(d)}
                style={{ minHeight:80, background:'#fff', border:`1px solid ${isToday ? '#6366F1' : '#f0f0f0'}`, borderRadius:8, padding:'6px 6px 4px', display:'flex', flexDirection:'column', cursor:d ? 'pointer' : 'default', transition:'background .1s' }}
                onMouseEnter={e => { if(d) e.currentTarget.style.background='#f5f5ff' }}
                onMouseLeave={e => { e.currentTarget.style.background='#fff' }}>
                {d && (
                  <Fragment>
                    <div style={{ width:24, height:24, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', background:isToday?'#6366F1':'transparent', fontSize:12, fontWeight:isToday?700:400, color:isToday?'#fff':C.text, marginBottom:3, flexShrink:0 }}>{d}</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
                      {dayEvts.slice(0,2).map((e,j) => (
                        <div key={j} onClick={ev => { ev.stopPropagation(); setViewEvent(e) }}
                          style={{ fontSize:10, fontWeight:600, color:e.color, background:e.color+'20', borderRadius:4, padding:'2px 4px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', cursor:'pointer' }}
                          onMouseEnter={ev => ev.currentTarget.style.background=e.color+'35'}
                          onMouseLeave={ev => ev.currentTarget.style.background=e.color+'20'}>
                          {e.icon} {e.lead?.company || e.label}
                        </div>
                      ))}
                      {dayEvts.length > 2 && <div style={{ fontSize:9.5, color:C.muted, paddingLeft:4 }}>+{dayEvts.length-2} more</div>}
                    </div>
                  </Fragment>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Upcoming sidebar ──────────────────────────────────────────── */}
      <div style={{ width:268, borderLeft:'1px solid #f0f0f0', display:'flex', flexDirection:'column', background:'#fafafa', flexShrink:0 }}>
        <div style={{ padding:'20px 16px 10px', borderBottom:'1px solid #f0f0f0' }}>
          <div style={{ fontSize:13, fontWeight:700, color:C.text }}>Upcoming</div>
          <div style={{ fontSize:11.5, color:C.muted, marginTop:1 }}>{upcoming.length} event{upcoming.length!==1?'s':''}</div>
        </div>
        <div style={{ flex:1, overflowY:'auto', padding:'10px 10px' }}>
          {upcoming.length === 0 ? (
            <div style={{ padding:'32px 0', textAlign:'center' }}>
              <div style={{ fontSize:12.5, color:C.muted, marginBottom:8 }}>No upcoming events</div>
              <button onClick={() => openNew(null)} style={{ marginTop:10, padding:'6px 14px', background:'#6366F1', color:'#fff', border:'none', borderRadius:8, cursor:'pointer', fontSize:12, fontWeight:600 }}>Schedule one</button>
            </div>
          ) : upcoming.map((e,i) => (
            <div key={i} onClick={() => setViewEvent(e)} style={{ background:'#fff', borderRadius:10, padding:'10px 12px', marginBottom:7, border:`1px solid ${e.color}25`, borderLeft:`3px solid ${e.color}`, cursor:'pointer', transition:'box-shadow .1s' }}
              onMouseEnter={ev => ev.currentTarget.style.boxShadow='0 2px 8px #00000010'}
              onMouseLeave={ev => ev.currentTarget.style.boxShadow='none'}>
              <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:3 }}>
                <span style={{ fontSize:12, color:e.color }}>{e.icon}</span>
                <span style={{ fontSize:11, fontWeight:700, color:e.color, textTransform:'capitalize' }}>{e.type}</span>
              </div>
              <div style={{ fontSize:12.5, fontWeight:600, color:C.text, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{e.label}</div>
              {e.lead?.name && <div style={{ fontSize:11, color:C.muted, marginTop:1 }}>{e.lead.name}</div>}
              <div style={{ fontSize:11, color:C.muted, marginTop:4, display:'flex', alignItems:'center', gap:4 }}>{e.date}{e.meeting?.time ? ` · ${e.meeting.time}` : ''}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Schedule meeting modal ─────────────────────────────────────── */}
      {form && (
        <Fragment>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.25)', zIndex:300 }} onClick={() => setForm(null)} />
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:480, background:'#fff', borderRadius:16, boxShadow:'0 20px 60px rgba(0,0,0,.18)', zIndex:301, overflow:'hidden' }}>
            <div style={{ padding:'20px 24px 14px', borderBottom:'1px solid #f0f0f0', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div style={{ fontSize:16, fontWeight:700, color:C.text }}>{form.editId ? 'Edit meeting' : 'Schedule meeting'}</div>
              <button onClick={() => setForm(null)} style={{ background:'none', border:'none', cursor:'pointer', fontSize:20, color:C.muted, lineHeight:1 }}>×</button>
            </div>
            <div style={{ padding:'20px 24px', display:'flex', flexDirection:'column', gap:14 }}>
              {/* Title */}
              <div>
                <div style={{ fontSize:12, fontWeight:600, color:C.muted, marginBottom:5 }}>TITLE *</div>
                <input value={form.title} onChange={e => setForm(f => ({...f, title:e.target.value}))}
                  placeholder="e.g. Product demo with Acme"
                  style={inpStyle} onFocus={focusStyle} onBlur={blurStyle} autoFocus />
              </div>

              {/* Type pills */}
              <div>
                <div style={{ fontSize:12, fontWeight:600, color:C.muted, marginBottom:7 }}>TYPE</div>
                <div style={{ display:'flex', gap:7, flexWrap:'wrap' }}>
                  {MEET_TYPES.map(mt => (
                    <button key={mt.key} onClick={() => setForm(f => ({...f, type:mt.key}))}
                      style={{ padding:'5px 12px', borderRadius:20, border:`1.5px solid ${form.type===mt.key ? mt.color : '#e5e7eb'}`, background:form.type===mt.key ? mt.color+'15' : '#fff', color:form.type===mt.key ? mt.color : C.muted, fontSize:12, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:5 }}>
                      {mt.icon} {mt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date + Time */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10 }}>
                <div>
                  <div style={{ fontSize:12, fontWeight:600, color:C.muted, marginBottom:5 }}>DATE *</div>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({...f, date:e.target.value}))} style={inpStyle} onFocus={focusStyle} onBlur={blurStyle} />
                </div>
                <div>
                  <div style={{ fontSize:12, fontWeight:600, color:C.muted, marginBottom:5 }}>TIME</div>
                  <input type="time" value={form.time} onChange={e => setForm(f => ({...f, time:e.target.value}))} style={inpStyle} onFocus={focusStyle} onBlur={blurStyle} />
                </div>
                <div>
                  <div style={{ fontSize:12, fontWeight:600, color:C.muted, marginBottom:5 }}>DURATION</div>
                  <select value={form.duration} onChange={e => setForm(f => ({...f, duration:e.target.value}))} style={{...inpStyle, cursor:'pointer'}}>
                    {['15','30','45','60','90','120'].map(d => <option key={d} value={d}>{d} min</option>)}
                  </select>
                </div>
              </div>

              {/* Lead search */}
              <div>
                <div style={{ fontSize:12, fontWeight:600, color:C.muted, marginBottom:5 }}>LINK TO LEAD / CONTACT</div>
                {form.leadId ? (
                  <div style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 12px', background:'#EEF2FF', borderRadius:8, border:'1px solid #c7d2fe' }}>
                    <Av name={form.leadName} size={26} />
                    <span style={{ flex:1, fontSize:13, fontWeight:600, color:'#6366F1' }}>{form.leadName}</span>
                    <button onClick={() => setForm(f => ({...f, leadId:'', leadName:'', leadSearch:''}))} style={{ background:'none', border:'none', cursor:'pointer', color:C.muted, fontSize:16 }}>×</button>
                  </div>
                ) : (
                  <div style={{ position:'relative' }}>
                    <input value={form.leadSearch||''} onChange={e => setForm(f => ({...f, leadSearch:e.target.value}))}
                      placeholder="Search leads…"
                      style={inpStyle} onFocus={focusStyle} onBlur={blurStyle} />
                    {form.leadSearch?.trim() && (() => {
                      const matches = leads.filter(l => `${l.name} ${l.company}`.toLowerCase().includes(form.leadSearch.toLowerCase())).slice(0,6)
                      return matches.length > 0 ? (
                        <div style={{ position:'absolute', top:'100%', left:0, right:0, background:'#fff', border:'1px solid #e5e7eb', borderRadius:8, boxShadow:'0 4px 16px #0000001a', zIndex:10, marginTop:2 }}>
                          {matches.map(l => (
                            <div key={l.id} onMouseDown={() => setForm(f => ({...f, leadId:l.id, leadName:`${l.name} · ${l.company}`, leadSearch:''}))}
                              style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 12px', cursor:'pointer', borderBottom:'1px solid #f9f9f9' }}
                              onMouseEnter={e=>e.currentTarget.style.background='#f5f5ff'}
                              onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                              <Av name={l.name} size={26} />
                              <div>
                                <div style={{ fontSize:13, fontWeight:600, color:C.text }}>{l.name}</div>
                                <div style={{ fontSize:11, color:C.muted }}>{l.company}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null
                    })()}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div>
                <div style={{ fontSize:12, fontWeight:600, color:C.muted, marginBottom:5 }}>NOTES</div>
                <textarea value={form.notes} onChange={e => setForm(f => ({...f, notes:e.target.value}))}
                  placeholder="Agenda, talking points…" rows={3}
                  style={{...inpStyle, resize:'vertical', fontFamily:'inherit', lineHeight:1.5}}
                  onFocus={focusStyle} onBlur={blurStyle} />
              </div>
            </div>
            <div style={{ padding:'0 24px 20px', display:'flex', gap:8, justifyContent:'flex-end' }}>
              <Btn variant="default" onClick={() => setForm(null)}>Cancel</Btn>
              <Btn variant="primary" onClick={saveMeeting} disabled={!form.title.trim() || !form.date}>
                {form.editId ? 'Update meeting' : 'Schedule meeting'}
              </Btn>
            </div>
          </div>
        </Fragment>
      )}

      {/* ── Event detail modal ────────────────────────────────────────── */}
      {viewEvent && (
        <Fragment>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.2)', zIndex:300 }} onClick={() => setViewEvent(null)} />
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:380, background:'#fff', borderRadius:14, boxShadow:'0 16px 48px rgba(0,0,0,.16)', zIndex:301, overflow:'hidden' }}>
            <div style={{ height:5, background:viewEvent.color }} />
            <div style={{ padding:'16px 20px' }}>
              <div style={{ display:'flex', alignItems:'flex-start', gap:10, marginBottom:14 }}>
                <div style={{ width:36, height:36, borderRadius:10, background:viewEvent.color+'18', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>{viewEvent.icon}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:15, fontWeight:700, color:C.text }}>{viewEvent.label}</div>
                  <div style={{ fontSize:12, color:viewEvent.color, fontWeight:600, textTransform:'capitalize' }}>{viewEvent.type}</div>
                </div>
                <button onClick={() => setViewEvent(null)} style={{ background:'none', border:'none', cursor:'pointer', fontSize:18, color:C.muted }}>×</button>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:10, fontSize:13 }}>
                <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                  <span style={{ color:C.muted, width:20, fontSize:11 }}>Date</span>
                  <span style={{ color:C.text }}>{viewEvent.date}{viewEvent.meeting?.time ? ` at ${viewEvent.meeting.time}` : ''}{viewEvent.meeting?.duration ? ` (${viewEvent.meeting.duration} min)` : ''}</span>
                </div>
                {viewEvent.lead?.name && (
                  <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                    <Av name={viewEvent.lead.name} size={20} />
                    <div>
                      <div style={{ fontSize:13, fontWeight:600, color:C.text }}>{viewEvent.lead.name}</div>
                      {viewEvent.lead.company && <div style={{ fontSize:11, color:C.muted }}>{viewEvent.lead.company}</div>}
                    </div>
                  </div>
                )}
                {viewEvent.meeting?.notes && (
                  <div style={{ background:'#f9fafb', borderRadius:8, padding:'10px 12px', fontSize:12.5, color:C.muted, lineHeight:1.5 }}>{viewEvent.meeting.notes}</div>
                )}
              </div>
              <div style={{ display:'flex', gap:8, marginTop:16, justifyContent:'flex-end' }}>
                {viewEvent.meeting && (
                  <Fragment>
                    <Btn size="sm" variant="default" onClick={() => { setForm({...viewEvent.meeting, editId:viewEvent.meeting.id, leadSearch:''}); setViewEvent(null) }}>Edit</Btn>
                    <Btn size="sm" variant="default" onClick={() => deleteMeeting(viewEvent.meeting.id)} style={{ color:C.red }}>Delete</Btn>
                  </Fragment>
                )}
                <Btn size="sm" variant="primary" onClick={() => setViewEvent(null)}>Close</Btn>
              </div>
            </div>
          </div>
        </Fragment>
      )}
    </div>
  )
}
