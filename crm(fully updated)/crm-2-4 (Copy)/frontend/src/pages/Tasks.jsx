import { Fragment, useState } from 'react'
import { C } from '../lib/constants'
import { Av, Btn } from '../components/common/Atoms'

export function TasksPage({ leads, onSelect, execState, onRunBatch, onUpdate, onEnrich, onAdd, apiKey }) {
  const [view, setView] = useState('list')
  const [tab, setTab] = useState('all')
  const [done, setDone] = useState(new Set())
  const [customTasks, setCustomTasks] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [taskForm, setTaskForm] = useState({ title:'', type:'task', priority:'medium', leadId:'', leadName:'', dueDate:'', notes:'', assignee:'Shwetha Gowd', leadSearch:'' })
  const [editTaskId, setEditTaskId] = useState(null)
  const [detailTask, setDetailTask] = useState(null)
  const [filterPriority, setFilterPriority] = useState('all')

  const TASK_TYPES = [
    { type:'qualify',  label:'Qualify Lead',  icon:'✦', color:'#0EA5E9', bg:'#F0F9FF', priority:'high',   stage:'qualification' },
    { type:'review',   label:'Review Email',  icon:'✉', color:'#F59E0B', bg:'#FFFBEB', priority:'high',   stage:'email_review'  },
    { type:'followup', label:'Follow-up',     icon:'↩', color:'#8B5CF6', bg:'#F5F3FF', priority:'medium', stage:'response'      },
    { type:'bookdemo', label:'Book Demo',     icon:'▶', color:'#6366F1', bg:'#EEF2FF', priority:'medium', stage:'demo'          },
    { type:'close',    label:'Close Deal',    icon:'★', color:'#10B981', bg:'#ECFDF5', priority:'low',    stage:'won'           },
    { type:'task',     label:'Task',          icon:'✓', color:'#6b7280', bg:'#f3f4f6', priority:'medium', stage:null            },
    { type:'call',     label:'Call',          icon:'📞', color:'#0EA5E9', bg:'#F0F9FF', priority:'medium', stage:null           },
    { type:'meeting',  label:'Meeting',       icon:'📅', color:'#8B5CF6', bg:'#F5F3FF', priority:'medium', stage:null           },
    { type:'email',    label:'Email',         icon:'✉', color:'#F59E0B', bg:'#FFFBEB', priority:'medium', stage:null           },
  ]
  const P_COLOR = { high:'#EF4444', medium:'#F59E0B', low:'#10B981' }
  const P_BG    = { high:'#FEF2F2', medium:'#FFFBEB', low:'#ECFDF5' }

  const autoTasks = TASK_TYPES.filter(tt => tt.stage).flatMap(tt =>
    leads.filter(l => l.stage === tt.stage).map(l => ({
      id:`auto-${tt.type}-${l.id}`, leadId:l.id, lead:l, isAuto:true,
      title:`${tt.label}: ${l.company}`, ...tt,
      assignee:'Shwetha Gowd', dueDate:l.demoDate||l.closeDate||null, notes:'',
    }))
  )
  const allTasks = [...autoTasks, ...customTasks]
  const now = new Date()
  const overdue = allTasks.filter(t => t.dueDate && new Date(t.dueDate) < now && !done.has(t.id))

  const visible = allTasks
    .filter(t => {
      if (tab === 'mine')      return t.assignee === 'Shwetha Gowd'
      if (tab === 'overdue')   return overdue.some(o => o.id === t.id)
      if (tab === 'completed') return done.has(t.id)
      return true
    })
    .filter(t => filterPriority === 'all' || t.priority === filterPriority)

  const counts = { all:allTasks.length, mine:allTasks.length, overdue:overdue.length, completed:done.size }

  function typeOf(key) { return TASK_TYPES.find(t => t.type === key) || TASK_TYPES[5] }

  function openNew() {
    setEditTaskId(null)
    setTaskForm({ title:'', type:'task', priority:'medium', leadId:'', leadName:'', dueDate:'', notes:'', assignee:'Shwetha Gowd', leadSearch:'' })
    setShowForm(true)
  }
  function openEdit(t) {
    setEditTaskId(t.id)
    setTaskForm({ title:t.title, type:t.type, priority:t.priority, leadId:t.leadId||'', leadName:t.leadName||t.lead?.name||'', dueDate:t.dueDate||'', notes:t.notes||'', assignee:t.assignee||'Shwetha Gowd', leadSearch:'' })
    setShowForm(true)
    setDetailTask(null)
  }
  function saveTask() {
    if (!taskForm.title.trim()) return
    const tt = typeOf(taskForm.type)
    const lead = leads.find(l => l.id === taskForm.leadId) || null
    const base = { title:taskForm.title, type:taskForm.type, label:tt.label, icon:tt.icon, color:tt.color, bg:tt.bg, priority:taskForm.priority, leadId:taskForm.leadId, leadName:taskForm.leadName, lead, dueDate:taskForm.dueDate||null, notes:taskForm.notes, assignee:taskForm.assignee, isAuto:false }
    if (editTaskId) {
      setCustomTasks(ts => ts.map(t => t.id === editTaskId ? {...t, ...base} : t))
    } else {
      setCustomTasks(ts => [...ts, { id:`custom-${Date.now()}`, ...base }])
    }
    setShowForm(false)
    setEditTaskId(null)
  }
  function deleteTask(id) { setCustomTasks(ts => ts.filter(t => t.id !== id)); setDetailTask(null) }

  const inpStyle = { padding:'8px 11px', border:'1.5px solid #e5e7eb', borderRadius:8, fontSize:13, outline:'none', width:'100%', boxSizing:'border-box', color:C.text, background:'#fff' }
  const fo = e => { e.target.style.borderColor='#6366F1'; e.target.style.background='#f5f5ff' }
  const bo = e => { e.target.style.borderColor='#e5e7eb'; e.target.style.background='#fff' }

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', position:'relative' }}>

      {/* ── Header ────────────────────────────────────────────────────── */}
      <div style={{ padding:'18px 28px 0', background:'#fff', borderBottom:'1px solid #eaecf0', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
          <div>
            <div style={{ fontSize:20, fontWeight:700, color:C.text }}>Tasks</div>
            <div style={{ fontSize:13, color:C.muted, marginTop:2 }}>{allTasks.filter(t=>!done.has(t.id)).length} open · {done.size} completed</div>
          </div>
          <div style={{ display:'flex', gap:8, alignItems:'center' }}>
            {/* View toggle: List / Board / Calendar / Automation */}
            <div style={{ display:'flex', border:'1px solid #e5e7eb', borderRadius:8, overflow:'hidden', flexShrink:0 }}>
              {[{key:'list',icon:'☰',label:'List'},{key:'board',icon:'⊞',label:'Board'},{key:'calendar',icon:'⊡',label:'Calendar'}].map((v,i,arr) => (
                <button key={v.key} onClick={() => setView(v.key)} title={v.label} style={{
                  padding:'5px 12px', border:'none', cursor:'pointer', fontSize:12, fontWeight:600,
                  background: view===v.key ? '#6366F1' : '#fff',
                  color: view===v.key ? '#fff' : C.muted,
                  borderRight: i < arr.length-1 ? '1px solid #e5e7eb' : 'none',
                  transition:'background .1s', display:'flex', alignItems:'center', gap:4,
                }}><span>{v.icon}</span><span style={{ fontSize:11.5 }}>{v.label}</span></button>
              ))}
            </div>
            {/* Priority filter */}
            <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
              style={{ padding:'6px 10px', border:'1px solid #e5e7eb', borderRadius:8, fontSize:12.5, color:C.text, outline:'none', background:'#fff', cursor:'pointer' }}>
              <option value="all">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            {/* Tab pills */}
            {[{key:'all',label:'All'},{key:'mine',label:'My Tasks'},{key:'overdue',label:'Overdue'},{key:'completed',label:'Completed'}].map(t => (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                padding:'6px 14px', borderRadius:20, border:'none', cursor:'pointer', fontSize:12.5, fontWeight:600,
                background:tab===t.key?'#6366F1':'#f3f4f6', color:tab===t.key?'#fff':C.muted, display:'flex', alignItems:'center', gap:5,
              }}>
                {t.label}
                {counts[t.key]>0&&<span style={{ background:tab===t.key?'#ffffff30':'#e5e7eb', color:tab===t.key?'#fff':C.muted, fontSize:10.5, fontWeight:700, padding:'1px 6px', borderRadius:10 }}>{counts[t.key]}</span>}
              </button>
            ))}
            <Btn variant="primary" size="sm" onClick={openNew}>+ New Task</Btn>
          </div>
        </div>
      </div>

      {/* ── Board view ───────────────────────────────────────────────── */}
      {view === 'board' && (
        <div style={{ flex:1, overflowX:'auto', overflowY:'auto', padding:'16px 28px' }}>
          <div style={{ display:'flex', gap:12, minWidth:'max-content' }}>
            {['high','medium','low'].map(pri => {
              const priTasks = visible.filter(t => t.priority === pri)
              return (
                <div key={pri} style={{ width:280, background:'#f9fafb', borderRadius:12, border:'1px solid #eaecf0', overflow:'hidden', flexShrink:0 }}>
                  <div style={{ padding:'10px 14px', background: pri==='high'?'#FEF2F2':pri==='medium'?'#FFFBEB':'#ECFDF5', borderBottom:'1px solid #eaecf0', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <span style={{ fontSize:12, fontWeight:700, color:P_COLOR[pri], textTransform:'uppercase', letterSpacing:.5 }}>{pri} Priority</span>
                    <span style={{ fontSize:11, fontWeight:700, color:'#fff', background:P_COLOR[pri], padding:'1px 7px', borderRadius:10 }}>{priTasks.length}</span>
                  </div>
                  <div style={{ padding:'8px', display:'flex', flexDirection:'column', gap:7 }}>
                    {priTasks.length===0&&<div style={{ fontSize:12, color:'#9CA3AF', textAlign:'center', padding:'16px 0' }}>No tasks</div>}
                    {priTasks.map(t => {
                      const isDone = done.has(t.id)
                      return (
                        <div key={t.id} onClick={() => setDetailTask(t)} style={{ background:'#fff', borderRadius:8, border:`1px solid ${t.color}25`, padding:'10px 12px', cursor:'pointer', opacity:isDone?.6:1, transition:'box-shadow .15s' }}
                          onMouseEnter={e => e.currentTarget.style.boxShadow='0 2px 6px rgba(0,0,0,.08)'}
                          onMouseLeave={e => e.currentTarget.style.boxShadow='none'}>
                          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:5 }}>
                            <div onClick={e=>{e.stopPropagation();setDone(d=>{const n=new Set(d);isDone?n.delete(t.id):n.add(t.id);return n})}}
                              style={{ width:16,height:16,borderRadius:'50%',flexShrink:0,cursor:'pointer',background:isDone?t.color:'transparent',border:`2px solid ${isDone?t.color:'#d1d5db'}`,display:'flex',alignItems:'center',justifyContent:'center' }}>
                              {isDone&&<span style={{ color:'#fff',fontSize:8,fontWeight:700 }}>✓</span>}
                            </div>
                            <span style={{ fontSize:12.5,fontWeight:600,color:isDone?'#9CA3AF':'#111827',textDecoration:isDone?'line-through':'none',flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{t.title}</span>
                          </div>
                          {t.lead&&<div style={{ fontSize:11,color:'#9CA3AF',marginLeft:24 }}>{t.lead.company}</div>}
                          {t.dueDate&&<div style={{ fontSize:10.5,color:new Date(t.dueDate)<now&&!isDone?'#EF4444':'#9CA3AF',marginTop:4,marginLeft:24,fontWeight:600 }}>Due: {t.dueDate}</div>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Calendar view ─────────────────────────────────────────────── */}
      {view === 'calendar' && (
        <div style={{ flex:1, overflowY:'auto', padding:'16px 28px' }}>
          <div style={{ background:'#fff', borderRadius:12, border:'1px solid #eaecf0', overflow:'hidden' }}>
            {(() => {
              const today = new Date()
              const year = today.getFullYear(), month = today.getMonth()
              const days = new Date(year, month+1, 0).getDate()
              const firstDay = new Date(year, month, 1).getDay()
              const monthName = today.toLocaleString('default',{month:'long'})
              const tasksByDate = {}
              visible.forEach(t => { if(t.dueDate) { tasksByDate[t.dueDate] = tasksByDate[t.dueDate]||[]; tasksByDate[t.dueDate].push(t) } })
              const cells = Array.from({length: firstDay + days}, (_,i) => i >= firstDay ? i - firstDay + 1 : null)
              return (
                <>
                  <div style={{ padding:'14px 20px', borderBottom:'1px solid #eaecf0', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <span style={{ fontSize:15, fontWeight:700, color:'#111827' }}>{monthName} {year}</span>
                    <span style={{ fontSize:12, color:'#9CA3AF' }}>{Object.keys(tasksByDate).length} days with tasks</span>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:'1px solid #eaecf0' }}>
                    {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                      <div key={d} style={{ padding:'8px', textAlign:'center', fontSize:11, fontWeight:700, color:'#9CA3AF', background:'#f9fafb', borderRight:'1px solid #eaecf0' }}>{d}</div>
                    ))}
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
                    {cells.map((day,i) => {
                      const dateStr = day ? `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}` : null
                      const dayTasks = dateStr ? (tasksByDate[dateStr]||[]) : []
                      const isToday = day === today.getDate()
                      return (
                        <div key={i} style={{ minHeight:70, padding:'6px', border:'1px solid #f0f0f0', borderTop:'none', background: day?'#fff':'#fafafa', position:'relative' }}>
                          {day && <div style={{ fontSize:12, fontWeight: isToday?800:500, color: isToday?'#fff':'#374151', width:22, height:22, borderRadius:'50%', background:isToday?'#6366F1':'transparent', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:4 }}>{day}</div>}
                          {dayTasks.slice(0,2).map(t => (
                            <div key={t.id} onClick={() => setDetailTask(t)} style={{ fontSize:10, fontWeight:600, color:'#fff', background:t.color, borderRadius:4, padding:'2px 5px', marginBottom:2, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', cursor:'pointer' }}>{t.title}</div>
                          ))}
                          {dayTasks.length>2&&<div style={{ fontSize:9.5, color:'#6B7280', fontWeight:600 }}>+{dayTasks.length-2} more</div>}
                        </div>
                      )
                    })}
                  </div>
                </>
              )
            })()}
          </div>
        </div>
      )}

      {/* ── Task list ─────────────────────────────────────────────────── */}
      {view === 'list' && <div style={{ flex:1, overflowY:'auto', padding:'16px 28px' }}>
        {visible.length === 0 ? (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', gap:12 }}>
            <div style={{ fontSize:32 }}>{tab==='completed'?'🎉':'✅'}</div>
            <div style={{ fontSize:14, color:C.muted }}>{tab==='completed'?'No completed tasks yet':'No tasks in this view'}</div>
            {tab==='all'&&<Btn variant="primary" size="sm" onClick={openNew}>Create your first task</Btn>}
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
            {visible.map(t => {
              const isDone = done.has(t.id)
              const isOverdue = t.dueDate && new Date(t.dueDate) < now && !isDone
              return (
                <div key={t.id} style={{ display:'flex', alignItems:'center', gap:12, background:'#fff', borderRadius:12, border:`1px solid ${isDone?'#e5e7eb':isOverdue?'#fecaca':t.color+'30'}`, padding:'12px 16px', opacity:isDone?.65:1, transition:'all .15s', cursor:'pointer' }}
                  onClick={() => setDetailTask(t)}
                  onMouseEnter={e => { if(!isDone) e.currentTarget.style.boxShadow='0 2px 8px #0000000e' }}
                  onMouseLeave={e => e.currentTarget.style.boxShadow='none'}>

                  {/* Checkbox */}
                  <div onClick={e => { e.stopPropagation(); setDone(d => { const n=new Set(d); isDone?n.delete(t.id):n.add(t.id); return n }) }}
                    style={{ width:20, height:20, borderRadius:'50%', flexShrink:0, cursor:'pointer', background:isDone?t.color:'transparent', border:`2px solid ${isDone?t.color:'#d1d5db'}`, display:'flex', alignItems:'center', justifyContent:'center', transition:'all .15s' }}>
                    {isDone&&<span style={{ color:'#fff', fontSize:10, fontWeight:700 }}>✓</span>}
                  </div>

                  {/* Type badge */}
                  <div style={{ display:'flex', alignItems:'center', gap:5, background:t.bg, padding:'3px 9px', borderRadius:20, flexShrink:0 }}>
                    <span style={{ fontSize:11 }}>{t.icon}</span>
                    <span style={{ fontSize:11, fontWeight:700, color:t.color }}>{t.label}</span>
                  </div>

                  {/* Title + lead */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13.5, fontWeight:600, color:isDone?C.muted:C.text, textDecoration:isDone?'line-through':'none', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{t.title}</div>
                    {t.lead && <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:3 }}>
                      <Av name={t.lead.name} size={18} />
                      <span style={{ fontSize:11.5, color:C.muted, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{t.lead.name} · {t.lead.company}</span>
                    </div>}
                  </div>

                  {/* ICP */}
                  {t.lead && (t.lead.score||t.lead.icp)>0 && (
                    <div style={{ flexShrink:0, background:(t.lead.score||t.lead.icp)>=70?'#ECFDF5':'#FFFBEB', padding:'2px 8px', borderRadius:20 }}>
                      <span style={{ fontSize:11.5, fontWeight:700, color:(t.lead.score||t.lead.icp)>=70?C.green:C.amber }}>ICP {t.lead.score||t.lead.icp}</span>
                    </div>
                  )}

                  {/* Priority */}
                  <div style={{ background:P_BG[t.priority], padding:'2px 9px', borderRadius:20, flexShrink:0 }}>
                    <span style={{ fontSize:11, fontWeight:700, color:P_COLOR[t.priority], textTransform:'capitalize' }}>{t.priority}</span>
                  </div>

                  {/* Due */}
                  {t.dueDate && (
                    <div style={{ fontSize:11.5, color:isOverdue?'#EF4444':C.muted, flexShrink:0, display:'flex', alignItems:'center', gap:3 }}>
                      <span>📅</span>{t.dueDate}
                    </div>
                  )}

                  {/* Assignee */}
                  <div style={{ display:'flex', alignItems:'center', gap:4, flexShrink:0 }}>
                    <Av name={t.assignee||'Shwetha Gowd'} size={22} />
                  </div>

                  {/* Actions */}
                  {!t.isAuto && (
                    <div style={{ display:'flex', gap:4, flexShrink:0 }} onClick={e => e.stopPropagation()}>
                      <button onClick={() => openEdit(t)} style={{ background:'none', border:'none', cursor:'pointer', fontSize:13, color:'#6366F1', padding:'2px 5px', borderRadius:4 }}>✎</button>
                      <button onClick={() => deleteTask(t.id)} style={{ background:'none', border:'none', cursor:'pointer', fontSize:13, color:C.muted, padding:'2px 5px', borderRadius:4 }}>✕</button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>}

      {/* ── New / Edit task form modal ─────────────────────────────────── */}
      {showForm && (
        <Fragment>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.22)', zIndex:300 }} onClick={() => setShowForm(false)} />
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:500, background:'#fff', borderRadius:16, boxShadow:'0 20px 60px rgba(0,0,0,.18)', zIndex:301, overflow:'hidden' }}>
            <div style={{ padding:'18px 24px 14px', borderBottom:'1px solid #f0f0f0', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div style={{ fontSize:16, fontWeight:700, color:C.text }}>{editTaskId?'Edit task':'New task'}</div>
              <button onClick={() => setShowForm(false)} style={{ background:'none', border:'none', cursor:'pointer', fontSize:20, color:C.muted }}>×</button>
            </div>
            <div style={{ padding:'18px 24px', display:'flex', flexDirection:'column', gap:14, maxHeight:'70vh', overflowY:'auto' }}>

              {/* Title */}
              <div>
                <div style={{ fontSize:11.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3, marginBottom:5 }}>Title *</div>
                <input value={taskForm.title} onChange={e => setTaskForm(f=>({...f,title:e.target.value}))}
                  placeholder="What needs to be done?" style={inpStyle} onFocus={fo} onBlur={bo} autoFocus />
              </div>

              {/* Type + Priority */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <div style={{ fontSize:11.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3, marginBottom:5 }}>Type</div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                    {TASK_TYPES.filter(tt=>!tt.stage).map(tt => (
                      <button key={tt.type} onClick={() => setTaskForm(f=>({...f,type:tt.type}))}
                        style={{ padding:'4px 10px', borderRadius:20, border:`1.5px solid ${taskForm.type===tt.type?tt.color:'#e5e7eb'}`, background:taskForm.type===tt.type?tt.color+'15':'#fff', color:taskForm.type===tt.type?tt.color:C.muted, fontSize:11.5, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}>
                        {tt.icon} {tt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:11.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3, marginBottom:5 }}>Priority</div>
                  <div style={{ display:'flex', gap:6 }}>
                    {['high','medium','low'].map(p => (
                      <button key={p} onClick={() => setTaskForm(f=>({...f,priority:p}))}
                        style={{ padding:'5px 12px', borderRadius:20, border:`1.5px solid ${taskForm.priority===p?P_COLOR[p]:'#e5e7eb'}`, background:taskForm.priority===p?P_BG[p]:'#fff', color:taskForm.priority===p?P_COLOR[p]:C.muted, fontSize:11.5, fontWeight:700, cursor:'pointer', textTransform:'capitalize' }}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Link lead */}
              <div>
                <div style={{ fontSize:11.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3, marginBottom:5 }}>Link to lead / contact</div>
                {taskForm.leadId ? (
                  <div style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 12px', background:'#EEF2FF', borderRadius:8, border:'1px solid #c7d2fe' }}>
                    <Av name={taskForm.leadName} size={24} />
                    <span style={{ flex:1, fontSize:13, fontWeight:600, color:'#6366F1' }}>{taskForm.leadName}</span>
                    <button onClick={() => setTaskForm(f=>({...f,leadId:'',leadName:'',leadSearch:''}))} style={{ background:'none', border:'none', cursor:'pointer', fontSize:16, color:C.muted }}>×</button>
                  </div>
                ) : (
                  <div style={{ position:'relative' }}>
                    <input value={taskForm.leadSearch||''} onChange={e => setTaskForm(f=>({...f,leadSearch:e.target.value}))}
                      placeholder="Search leads…" style={inpStyle} onFocus={fo} onBlur={bo} />
                    {taskForm.leadSearch?.trim() && (() => {
                      const ms = leads.filter(l => `${l.name} ${l.company}`.toLowerCase().includes(taskForm.leadSearch.toLowerCase())).slice(0,6)
                      return ms.length>0?(
                        <div style={{ position:'absolute', top:'100%', left:0, right:0, background:'#fff', border:'1px solid #e5e7eb', borderRadius:8, boxShadow:'0 4px 16px #0000001a', zIndex:10, marginTop:2 }}>
                          {ms.map(l => (
                            <div key={l.id} onMouseDown={() => setTaskForm(f=>({...f,leadId:l.id,leadName:`${l.name} · ${l.company}`,leadSearch:''}))}
                              style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 12px', cursor:'pointer', borderBottom:'1px solid #f9f9f9' }}
                              onMouseEnter={e=>e.currentTarget.style.background='#f5f5ff'}
                              onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                              <Av name={l.name} size={24} />
                              <div><div style={{ fontSize:13, fontWeight:600, color:C.text }}>{l.name}</div><div style={{ fontSize:11, color:C.muted }}>{l.company}</div></div>
                            </div>
                          ))}
                        </div>
                      ):null
                    })()}
                  </div>
                )}
              </div>

              {/* Due date + Assignee */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <div style={{ fontSize:11.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3, marginBottom:5 }}>Due date</div>
                  <input type="date" value={taskForm.dueDate} onChange={e => setTaskForm(f=>({...f,dueDate:e.target.value}))} style={inpStyle} onFocus={fo} onBlur={bo} />
                </div>
                <div>
                  <div style={{ fontSize:11.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3, marginBottom:5 }}>Assignee</div>
                  <input value={taskForm.assignee} onChange={e => setTaskForm(f=>({...f,assignee:e.target.value}))} placeholder="Name" style={inpStyle} onFocus={fo} onBlur={bo} />
                </div>
              </div>

              {/* Notes */}
              <div>
                <div style={{ fontSize:11.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3, marginBottom:5 }}>Notes</div>
                <textarea value={taskForm.notes} onChange={e => setTaskForm(f=>({...f,notes:e.target.value}))}
                  placeholder="Add context, links, or instructions…" rows={3}
                  style={{...inpStyle, resize:'vertical', fontFamily:'inherit', lineHeight:1.5}} onFocus={fo} onBlur={bo} />
              </div>
            </div>
            <div style={{ padding:'0 24px 18px', display:'flex', gap:8, justifyContent:'flex-end' }}>
              <Btn variant="default" onClick={() => setShowForm(false)}>Cancel</Btn>
              <Btn variant="primary" onClick={saveTask} disabled={!taskForm.title.trim()}>{editTaskId?'Save changes':'Create task'}</Btn>
            </div>
          </div>
        </Fragment>
      )}

      {/* ── Task detail panel ─────────────────────────────────────────── */}
      {detailTask && (
        <Fragment>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.15)', zIndex:280 }} onClick={() => setDetailTask(null)} />
          <div style={{ position:'fixed', top:0, right:0, width:400, height:'100vh', background:'#fff', boxShadow:'-8px 0 40px rgba(0,0,0,.12)', zIndex:281, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            <div style={{ height:4, background:detailTask.color }} />
            <div style={{ padding:'16px 20px 12px', borderBottom:'1px solid #f0f0f0', display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:34, height:34, borderRadius:9, background:detailTask.bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>{detailTask.icon}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:14, fontWeight:700, color:C.text }}>{detailTask.title}</div>
                <div style={{ fontSize:11.5, color:detailTask.color, fontWeight:600 }}>{detailTask.label}</div>
              </div>
              <button onClick={() => setDetailTask(null)} style={{ background:'none', border:'none', cursor:'pointer', fontSize:20, color:C.muted }}>×</button>
            </div>
            <div style={{ flex:1, overflowY:'auto', padding:'18px 20px', display:'flex', flexDirection:'column', gap:14 }}>
              {/* Status */}
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <button onClick={() => setDone(d => { const n=new Set(d); done.has(detailTask.id)?n.delete(detailTask.id):n.add(detailTask.id); return n })}
                  style={{ width:22, height:22, borderRadius:'50%', border:`2px solid ${done.has(detailTask.id)?detailTask.color:'#d1d5db'}`, background:done.has(detailTask.id)?detailTask.color:'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  {done.has(detailTask.id)&&<span style={{ color:'#fff', fontSize:11, fontWeight:700 }}>✓</span>}
                </button>
                <span style={{ fontSize:13, color:done.has(detailTask.id)?C.muted:C.text, fontWeight:500, textDecoration:done.has(detailTask.id)?'line-through':'none' }}>
                  {done.has(detailTask.id)?'Completed':'Mark as done'}
                </span>
                <div style={{ marginLeft:'auto', background:P_BG[detailTask.priority], padding:'3px 10px', borderRadius:20 }}>
                  <span style={{ fontSize:11.5, fontWeight:700, color:P_COLOR[detailTask.priority], textTransform:'capitalize' }}>{detailTask.priority}</span>
                </div>
              </div>

              {/* Meta rows */}
              {[
                detailTask.dueDate && { icon:'📅', label:'Due', val:detailTask.dueDate },
                detailTask.assignee && { icon:'👤', label:'Assignee', val:detailTask.assignee },
                detailTask.isAuto && { icon:'⚡', label:'Source', val:'Auto-detected from pipeline stage' },
              ].filter(Boolean).map((row,i) => (
                <div key={i} style={{ display:'flex', gap:10, alignItems:'center', padding:'8px 12px', background:'#f9fafb', borderRadius:8 }}>
                  <span style={{ fontSize:14, width:20, textAlign:'center' }}>{row.icon}</span>
                  <div>
                    <div style={{ fontSize:10.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3 }}>{row.label}</div>
                    <div style={{ fontSize:13, color:C.text, marginTop:1 }}>{row.val}</div>
                  </div>
                </div>
              ))}

              {/* Linked lead */}
              {detailTask.lead && (
                <div style={{ background:'#f9fafb', borderRadius:10, border:'1px solid #f0f0f0', padding:'12px 14px', display:'flex', gap:10, alignItems:'center', cursor:'pointer' }}
                  onClick={() => { onSelect?.(detailTask.lead); setDetailTask(null) }}>
                  <Av name={detailTask.lead.name} size={34} />
                  <div>
                    <div style={{ fontSize:13, fontWeight:700, color:'#6366F1' }}>{detailTask.lead.name}</div>
                    <div style={{ fontSize:11.5, color:C.muted }}>{detailTask.lead.company}{detailTask.lead.title?` · ${detailTask.lead.title}`:''}</div>
                  </div>
                  <span style={{ marginLeft:'auto', fontSize:12, color:'#6366F1' }}>→</span>
                </div>
              )}

              {/* Notes */}
              {detailTask.notes && (
                <div style={{ background:'#f9fafb', borderRadius:9, padding:'12px 14px', fontSize:13, color:C.muted, lineHeight:1.6 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.3, marginBottom:6 }}>Notes</div>
                  {detailTask.notes}
                </div>
              )}
            </div>
            {/* Footer actions */}
            <div style={{ padding:'12px 20px', borderTop:'1px solid #f0f0f0', display:'flex', gap:8 }}>
              {!detailTask.isAuto && (
                <Fragment>
                  <Btn variant="default" size="sm" onClick={() => openEdit(detailTask)}>✎ Edit</Btn>
                  <Btn variant="default" size="sm" onClick={() => deleteTask(detailTask.id)} style={{ color:C.red }}>Delete</Btn>
                </Fragment>
              )}
              <div style={{ flex:1 }} />
              <Btn variant="primary" size="sm" onClick={() => setDetailTask(null)}>Close</Btn>
            </div>
          </div>
        </Fragment>
      )}
    </div>
  )
}
