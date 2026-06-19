import { useState, useEffect, useCallback, useRef } from 'react'
import {
  User, Building2, Briefcase, Factory, Users, DollarSign, MapPin,
  Mail, Globe, Phone, FileText, MessageSquare, Target, Package,
  Image, Paperclip, Sparkles, Check, X, ArrowLeft,
  LayoutGrid, Activity, Wallet, TrendingUp, Zap, ChevronDown, ChevronRight, RefreshCw,
  CheckCircle, XCircle, AlertCircle, Clock, Send, Calendar, UserCheck, Trophy,
  UploadCloud, File, Trash2,
} from 'lucide-react'
import { C, API_BASE } from '../../lib/constants'
import { stageGroup } from '../../lib/utils'
import { Btn, Av, ES } from '../common/Atoms'
import { LeadGraphView } from './LeadGraphView'
import { AiKruiseApi } from '../../api/AiKruise.api'

// ─── Inline editable header field ───────────────────────────────────────────
export function InlineHeadField({ value, placeholder, onSave, textStyle }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(value)
  useEffect(() => { setVal(value) }, [value])
  function commit() { onSave(val); setEditing(false) }
  if (editing) return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4 }}>
      <input autoFocus value={val} onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key==='Enter') commit(); if (e.key==='Escape') { setVal(value); setEditing(false) } }}
        style={{ padding:'2px 8px', border:'1.5px solid #2563EB', borderRadius:5, fontSize:textStyle?.fontSize||14, fontWeight:textStyle?.fontWeight||400, outline:'none', background:'#EFF6FF', minWidth:80, color:textStyle?.color||'#1e1e2e' }} />
      <button onClick={commit} style={{ background:'#2563EB', border:'none', borderRadius:'50%', width:18, height:18, color:'#fff', fontSize:10, cursor:'pointer', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
        <Check size={10} />
      </button>
      <button onClick={() => { setVal(value); setEditing(false) }} style={{ background:'#f3f4f6', border:'none', borderRadius:'50%', width:18, height:18, color:'#6B7280', fontSize:11, cursor:'pointer', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
        <X size={11} />
      </button>
    </span>
  )
  return (
    <span onClick={() => setEditing(true)}
      style={{ ...textStyle, cursor:'pointer', borderBottom:'1px dashed transparent', transition:'border-color .15s' }}
      onMouseEnter={e => e.currentTarget.style.borderBottomColor='#2563EB'}
      onMouseLeave={e => e.currentTarget.style.borderBottomColor='transparent'}>
      {value || placeholder || '—'}
    </span>
  )
}

// ─── Workflow pipeline step row (used in the Pipeline tab) ───────────────────
function WfStepRow({ index, isLast, label, meta, typeMeta, step, isRunning }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ display:'flex', gap:14 }}>
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', flexShrink:0, width:32 }}>
        <div style={{
          width:32, height:32, borderRadius:'50%',
          background:meta.bg, border:`2px solid ${meta.color}`,
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:12, fontWeight:700, color:meta.color, flexShrink:0,
        }}>
          {isRunning
            ? <span style={{ width:14, height:14, border:`2.5px solid ${meta.color}40`, borderTopColor:meta.color, borderRadius:'50%', display:'inline-block', animation:'spin .8s linear infinite' }} />
            : index + 1}
        </div>
        {!isLast && (
          <div style={{ width:2, flex:1, background:'#E5E7EB', minHeight:20, marginTop:4, marginBottom:4 }} />
        )}
      </div>
      <div style={{ flex:1, paddingBottom: isLast ? 4 : 20, minWidth:0 }}>
        <div
          style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:10, cursor: step.outcome ? 'pointer' : 'default' }}
          onClick={() => step.outcome && setOpen(o => !o)}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:5 }}>
              <span style={{ fontSize:13.5, fontWeight:600, color:C.text }}>{label}</span>
              {step.outcome && <span style={{ color:C.muted }}>{open ? <ChevronDown size={12}/> : <ChevronRight size={12}/>}</span>}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <span style={{ fontSize:10.5, fontWeight:600, color:typeMeta.color, background:typeMeta.bg, padding:'2px 8px', borderRadius:6 }}>{typeMeta.label}</span>
              {step.comment && <span style={{ fontSize:11, color:C.muted }}>· {step.comment}</span>}
            </div>
          </div>
          <span style={{ display:'inline-flex', alignItems:'center', gap:5, fontSize:11, fontWeight:600, padding:'3px 10px', borderRadius:20, color:meta.color, background:meta.bg, whiteSpace:'nowrap', border:`1px solid ${meta.color}28` }}>
            <span style={{ width:5, height:5, borderRadius:'50%', background:meta.color, flexShrink:0 }} />
            {meta.label}
          </span>
        </div>
        {open && step.outcome && (
          <div style={{ marginTop:8, background:'#F9FAFB', borderRadius:8, border:'1px solid #E5E7EB', padding:'10px 12px' }}>
            <pre style={{ fontSize:11.5, color:C.sub, lineHeight:1.7, whiteSpace:'pre-wrap', margin:0, fontFamily:'inherit', maxHeight:160, overflowY:'auto' }}>
              {typeof step.outcome === 'string' ? step.outcome : JSON.stringify(step.outcome, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Files tab: upload + list ────────────────────────────────────────────────
function FilesTab({ leadId }) {
  const [files, setFiles]       = useState([])
  const [loading, setLoading]   = useState(false)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!leadId) return
    setLoading(true)
    fetch(`${API_BASE}/leads/${leadId}/files`)
      .then(r => r.ok ? r.json() : [])
      .then(d => setFiles(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [leadId])

  const uploadFiles = async (fileList) => {
    if (!leadId || !fileList?.length) return
    setUploading(true)
    const fd = new FormData()
    Array.from(fileList).forEach(f => fd.append('files', f))
    try {
      const r = await fetch(`${API_BASE}/leads/${leadId}/files`, { method: 'POST', body: fd })
      if (r.ok) {
        const added = await r.json()
        setFiles(prev => [...(Array.isArray(added) ? added : [added]), ...prev])
      }
    } catch {}
    setUploading(false)
  }

  const deleteFile = async (fileId) => {
    try {
      await fetch(`${API_BASE}/leads/${leadId}/files/${fileId}`, { method: 'DELETE' })
      setFiles(prev => prev.filter(f => f.id !== fileId))
    } catch {}
  }

  const EXT_COLOR = { pdf:'#EF4444', doc:'#2563EB', docx:'#2563EB', xls:'#059669', xlsx:'#059669', ppt:'#D97706', pptx:'#D97706', png:'#8B5CF6', jpg:'#8B5CF6', jpeg:'#8B5CF6', gif:'#8B5CF6', zip:'#6B7280', txt:'#6B7280' }

  const extColor = (name) => {
    const ext = (name || '').split('.').pop().toLowerCase()
    return EXT_COLOR[ext] || '#6B7280'
  }

  const fmtSize = (bytes) => {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1048576) return `${(bytes/1024).toFixed(1)} KB`
    return `${(bytes/1048576).toFixed(1)} MB`
  }

  const fmtDate = (iso) => {
    if (!iso) return ''
    try { return new Date(iso).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' }) } catch { return '' }
  }

  return (
    <div style={{ padding:'20px', display:'flex', flexDirection:'column', gap:14 }}>
      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); uploadFiles(e.dataTransfer.files) }}
        style={{
          border: `2px dashed ${dragging ? '#2563EB' : '#D1D5DB'}`,
          borderRadius: 12,
          padding: '28px 20px',
          textAlign: 'center',
          cursor: 'pointer',
          background: dragging ? '#EFF6FF' : '#F9FAFB',
          transition: 'all .15s',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
        }}
      >
        <UploadCloud size={28} color={dragging ? '#2563EB' : '#9CA3AF'} strokeWidth={1.5}/>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: dragging ? '#2563EB' : '#374151' }}>
          {uploading ? 'Uploading…' : 'Drop files here or click to upload'}
        </div>
        <div style={{ fontSize: 12, color: '#9CA3AF' }}>PDF, DOCX, XLSX, images — any file type</div>
      </div>
      <input ref={inputRef} type="file" multiple style={{ display:'none' }} onChange={e => uploadFiles(e.target.files)} />

      {/* File list */}
      {loading ? (
        <div style={{ textAlign:'center', padding:'24px', fontSize:13, color:'#9CA3AF' }}>Loading files…</div>
      ) : files.length === 0 ? (
        <div style={{ textAlign:'center', padding:'24px', fontSize:13, color:'#9CA3AF' }}>No files attached yet</div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
          {files.map((f, i) => (
            <div key={f.id || i} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 12px', borderRadius: 10,
              background: '#F9FAFB', border: '1px solid #E5E7EB',
              transition: 'background .1s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'}
              onMouseLeave={e => e.currentTarget.style.background = '#F9FAFB'}
            >
              <div style={{ width:34, height:34, borderRadius:8, background:`${extColor(f.name)}15`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <File size={16} color={extColor(f.name)} strokeWidth={1.8}/>
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13, fontWeight:600, color:'#111827', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                  {f.name || 'Untitled'}
                </div>
                <div style={{ fontSize:11.5, color:'#9CA3AF', marginTop:1 }}>
                  {[fmtSize(f.size), fmtDate(f.createdAt)].filter(Boolean).join(' · ')}
                </div>
              </div>
              {f.url && (
                <a href={f.url} target="_blank" rel="noopener noreferrer" style={{ fontSize:12, color:'#2563EB', textDecoration:'none', fontWeight:600, flexShrink:0 }}>
                  Download
                </a>
              )}
              <button onClick={() => deleteFile(f.id)} style={{ background:'none', border:'none', cursor:'pointer', padding:4, borderRadius:6, color:'#9CA3AF', display:'flex', flexShrink:0 }}
                onMouseEnter={e => e.currentTarget.style.color='#EF4444'}
                onMouseLeave={e => e.currentTarget.style.color='#9CA3AF'}
              >
                <Trash2 size={14}/>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Comment textarea + decision buttons for a single approval task ──────────
function InlineTaskComment({ taskId, allowed, label, accentColor, deciding, onDecide }) {
  const [comment, setComment] = useState('')
  return (
    <div>
      <textarea value={comment} onChange={e=>setComment(e.target.value)}
        placeholder="Add a note for this decision (optional)…" rows={2}
        style={{ width:'100%',padding:'8px 12px',fontSize:12.5,borderRadius:8,border:'1.5px solid #E5E7EB',background:'#F9FAFB',fontFamily:'inherit',outline:'none',resize:'none',boxSizing:'border-box',marginBottom:12,transition:'border-color .15s' }}
        onFocus={e=>e.target.style.borderColor=accentColor}
        onBlur={e=>e.target.style.borderColor='#E5E7EB'}
      />
      <div style={{ display:'flex',gap:8,flexWrap:'wrap',alignItems:'center' }}>
        {allowed.map(decision => {
          const isApprove=decision==='approve', isReject=decision==='reject'
          const bg=isApprove?'#059669':isReject?'#DC2626':'#D97706'
          return (
            <button key={decision} disabled={deciding}
              onClick={()=>onDecide(taskId,decision,comment)}
              style={{ padding:'9px 22px',borderRadius:8,border:'none',background:deciding?'#D1D5DB':bg,color:'#fff',fontSize:13,fontWeight:600,cursor:deciding?'not-allowed':'pointer',display:'flex',alignItems:'center',gap:7,boxShadow:deciding?'none':`0 1px 4px ${bg}40` }}>
              {deciding
                ? <span style={{ width:13,height:13,border:'2px solid rgba(255,255,255,.3)',borderTopColor:'#fff',borderRadius:'50%',display:'inline-block',animation:'spin .7s linear infinite' }}/>
                : isApprove ? <CheckCircle size={14}/> : isReject ? <XCircle size={14}/> : null}
              {label(decision)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Full detail view for leads and contacts ─────────────────────────────────
export default function RecordDetailView({ lead, onBack, backLabel, onUpdate, onRunBatch, onShowGraph }) {
  const [showGraph, setShowGraph] = useState(false)
  const [centerTab,    setCenterTab]    = useState('overview')
  const [actFilter,    setActFilter]    = useState('all')
  const [noteInput,      setNoteInput]      = useState('')
  const [noteSaving,     setNoteSaving]     = useState(false)
  const [localNotes,     setLocalNotes]     = useState([])
  const [notesLoaded,    setNotesLoaded]    = useState(false)
  const [editingField, setEditingField] = useState(null)
  const [editValue,    setEditValue]    = useState('')
  const [localLead,    setLocalLead]    = useState(lead)
  const [showOppForm,  setShowOppForm]  = useState(false)
  const [oppForm,      setOppForm]      = useState({ dealValue: lead.dealValue || '', closeDate: lead.closeDate || '' })
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [newTask,      setNewTask]      = useState({ label: '', due: '' })
  const [customTasks,  setCustomTasks]  = useState([])
  const [taskDone,     setTaskDone]     = useState(new Set())
  const [uploadedFiles,setUploadedFiles]= useState([])
  const [localProducts,setLocalProducts]= useState(lead.productInterests || [])
  const [newProd,      setNewProd]      = useState('')
  const [emailDraft,   setEmailDraft]   = useState(lead.email_draft_txt || '')
  const [emailSent,    setEmailSent]    = useState(false)
  const [wfSteps,      setWfSteps]      = useState([])
  const [wfLoading,    setWfLoading]    = useState(false)
  const [wfRun,        setWfRun]        = useState(null)
  const [approvalTask,      setApprovalTask]      = useState(null)
  const [approvalLoading,   setApprovalLoading]   = useState(false)
  const [decidingApproval,  setDecidingApproval]  = useState(false)
  const [approvalToast,     setApprovalToast]     = useState(null)
  const [emailHistory,      setEmailHistory]      = useState([])
  const [emailHistLoading,  setEmailHistLoading]  = useState(false)
  const [pipeTasks,         setPipeTasks]         = useState([])
  const [pipeTasksLoading,  setPipeTasksLoading]  = useState(false)
  const [pipeTasksLoaded,   setPipeTasksLoaded]   = useState(false)
  const [selectedStep,      setSelectedStep]      = useState(null)

  const sc  = localLead.score || localLead.icp || 0
  const grp = stageGroup(localLead.stage)

  const STAGE_LABELS = {
    crm: 'Contact', icp: 'ICP Scoring', qualification: 'Qualifying',
    email_review: 'Email Review', response: 'Response', demo: 'Demo',
    won: 'Won', disqualified: 'Disqualified',
  }
  const STAGE_COLORS_MAP = {
    crm:           { color: '#2563EB', bg: '#EFF6FF' },
    icp:           { color: '#2563EB', bg: '#EFF6FF' },
    qualification: { color: '#374151', bg: '#F3F4F6' },
    email_review:  { color: '#2563EB', bg: '#EFF6FF' },
    response:      { color: '#2563EB', bg: '#EFF6FF' },
    demo:          { color: '#111827', bg: '#F3F4F6' },
    won:           { color: '#2563EB', bg: '#DBEAFE' },
    disqualified:  { color: '#6B7280', bg: '#F3F4F6' },
  }
  const stg = STAGE_COLORS_MAP[lead.stage] || { color: '#2563EB', bg: '#EFF6FF' }
  const stgLabel = STAGE_LABELS[lead.stage] || lead.stage

  const allActivities = [
    ...((lead.activities || []).map(a => ({
      type: a.type === 'email_sent' ? 'email' : a.type === 'demo_booked' || a.type === 'created' ? 'other' : a.type,
      label: a.label, detail: a.detail, time: '',
      color: a.type === 'icp_scored' ? '#6B7280' : a.type === 'email_sent' ? '#2563EB' : a.type === 'reply_received' ? '#2563EB' : '#6B7280',
    }))),
    lead.closeDate        && { type: 'deal',  label: 'Deal Closed',            detail: `Closed at ${lead.dealValue || 'undisclosed'}`, time: lead.closeDate,       color: '#2563EB' },
    lead.demoDate         && { type: 'call',  label: 'Demo Scheduled',         detail: `Demo on ${lead.demoDate}`,                    time: lead.demoDate,        color: '#2563EB' },
    lead.email_draft_txt  && { type: 'email', label: 'Outreach Email Drafted', detail: lead.email_draft_txt?.slice(0,80)+'…',         time: '',                   color: '#2563EB' },
    lead.news_txt         && { type: 'other', label: 'News Signals Gathered',  detail: 'Company growth signals enriched',             time: '',                   color: '#6B7280' },
    lead.icp_txt          && { type: 'other', label: 'ICP Scored',             detail: `Score: ${sc}/100`,                            time: '',                   color: '#6B7280' },
    lead.source           && { type: 'other', label: 'Lead Created',           detail: `Source: ${lead.source}`,                     time: lead.lastActivity||'', color: '#6B7280' },
  ].filter(Boolean)

  const visActs = actFilter === 'all' ? allActivities : allActivities.filter(a => a.type === actFilter)

  // Fetch workflow pipeline steps for this lead
  const loadWorkflow = useCallback(async () => {
    const leadRef = localLead.leadRef || localLead._mid || ''
    if (!leadRef) return
    setWfLoading(true)
    try {
      const data = await AiKruiseApi.workflowRuns(1, 50)
      const runs = data.instances || data.items || []
      const match = runs.find(r => r.correlation_id === leadRef)
      if (match) {
        setWfRun(match)
        const stepData = await AiKruiseApi.instanceSteps(match.instance_id)
        const steps = stepData.steps || []
        setWfSteps(steps)
        // Check for a pending human-approval step → find matching task
        const hasHumanPending = steps.some(s =>
          ['human_task','hitl'].includes((s.type||'').toLowerCase()) &&
          ['pending','running','paused'].includes((s.status||'').toLowerCase())
        )
        if (hasHumanPending) {
          setApprovalLoading(true)
          try {
            const taskData = await AiKruiseApi.pendingTasks()
            const items = taskData.items || []
            const leadName = (localLead.name || '').toLowerCase()
            const matched = items.find(t => (t.task_payload?.message || '').toLowerCase().includes(leadName))
            setApprovalTask(matched || null)
          } catch { setApprovalTask(null) }
          finally { setApprovalLoading(false) }
        } else {
          setApprovalTask(null)
        }
      } else {
        setWfRun(null)
        setWfSteps([])
        setApprovalTask(null)
      }
    } catch {
      setWfRun(null)
      setWfSteps([])
      setApprovalTask(null)
    } finally {
      setWfLoading(false)
    }
  }, [localLead.leadRef, localLead._mid, localLead.name])

  useEffect(() => { loadWorkflow() }, [loadWorkflow])

  // Load email history for this lead
  useEffect(() => {
    const id = localLead._mid || localLead.id
    if (!id) return
    setEmailHistLoading(true)
    fetch(`${API_BASE}/emails/?leadId=${id}`)
      .then(r => r.ok ? r.json() : [])
      .then(d => setEmailHistory(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setEmailHistLoading(false))
  }, [localLead._mid, localLead.id])

  // Load notes from backend
  useEffect(() => {
    if (notesLoaded) return
    const id = localLead._mid || localLead.id
    if (!id) return
    fetch(`${API_BASE}/leads/${id}/notes`)
      .then(r => r.ok ? r.json() : [])
      .then(d => { setLocalNotes(Array.isArray(d) ? d : []); setNotesLoaded(true) })
      .catch(() => {})
  }, [notesLoaded, localLead._mid, localLead.id])

  // Load pending AiKruise tasks when the Pipeline tab is open
  useEffect(() => {
    if (pipeTasksLoaded) return
    setPipeTasksLoading(true)
    AiKruiseApi.pendingTasks()
      .then(d => { setPipeTasks(d.items || []); setPipeTasksLoaded(true) })
      .catch(() => {})
      .finally(() => setPipeTasksLoading(false))
  }, [pipeTasksLoaded])

  // Pipeline stages (ordered)
  const PIPELINE_STAGES = [
    { key:'crm',          label:'Contact' },
    { key:'icp',          label:'ICP' },
    { key:'qualification',label:'Qualify' },
    { key:'email_review', label:'Outreach' },
    { key:'response',     label:'Response' },
    { key:'demo',         label:'Demo' },
    { key:'won',          label:'Won' },
  ]
  const currentStageIdx = localLead.stage === 'disqualified' ? -1 : PIPELINE_STAGES.findIndex(s => s.key === localLead.stage)

  // Parse ICP text into structured fields
  function parseIcpTxt(txt) {
    if (!txt) return null
    const get = (pattern) => { const m = txt.match(pattern); return m ? m[1].trim() : '' }
    const score    = parseInt(get(/SCORE:\s*(\d+)/i)) || 0
    const fitLevel = get(/FIT_LEVEL:\s*(.+)/i)
    const companyFit = get(/COMPANY_FIT:\s*(.+?)(?=\n[A-Z_]+:|$)/is)
    const personaFit = get(/PERSONA_FIT:\s*(.+?)(?=\n[A-Z_]+:|$)/is)
    const keySignals = get(/KEY_SIGNALS:\s*([\s\S]+?)(?=\nRECOMMENDATION:|$)/i)
    const recommendation = get(/RECOMMENDATION:\s*(.+)/i)
    return { score, fitLevel, companyFit, personaFit, keySignals, recommendation }
  }
  const icpData = parseIcpTxt(lead.icp_txt)

  function commitField(key) {
    const updated = { ...localLead, [key]: editValue }
    setLocalLead(updated)
    onUpdate?.(updated)
    setEditingField(null)
  }

  function cancelField() { setEditingField(null); setEditValue('') }

  function startField(key, currentVal) {
    setEditingField(key)
    setEditValue(currentVal === '—' ? '' : currentVal)
  }

  function Section({ title, children, defaultOpen=true, action }) {
    const [open, setOpen] = useState(defaultOpen)
    const [hov, setHov] = useState(false)
    return (
      <div style={{ borderBottom:'1px solid #F3F4F6' }}>
        <div onClick={() => setOpen(o => !o)}
          onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
          style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 16px', cursor:'pointer', background: hov ? '#F8F9FB' : '#FAFAFA', transition:'background .1s', userSelect:'none' }}>
          <span style={{ fontSize:11.5, fontWeight:700, color:C.sub, letterSpacing:'-.01em' }}>{title}</span>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            {action}
            <span style={{ fontSize:10, color:C.light, transform:open?'rotate(0)':'rotate(-90deg)', transition:'transform .18s', display:'inline-block' }}>▾</span>
          </div>
        </div>
        {open && <div style={{ padding:'6px 16px 12px' }}>{children}</div>}
      </div>
    )
  }

  function FieldRow({ icon, label, val, fkey }) {
    const isEditing = editingField === fkey
    const [hovered, setHovered] = useState(false)
    return (
      <div style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'7px 0', borderBottom:'1px solid #F9FAFB' }}
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
        <span style={{ width:16, flexShrink:0, marginTop: isEditing ? 7 : 2, color:C.light, display:'flex', alignItems:'center' }}>{icon}</span>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:10, fontWeight:700, color:C.light, textTransform:'uppercase', letterSpacing:.6, marginBottom:2 }}>{label}</div>
          {isEditing ? (
            <div style={{ display:'flex', alignItems:'center', gap:5 }}>
              <input
                autoFocus
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') commitField(fkey); if (e.key === 'Escape') cancelField() }}
                style={{ flex:1, padding:'4px 9px', border:'1.5px solid #2563EB', borderRadius:7, fontSize:13, outline:'none', background:'#EFF6FF', boxSizing:'border-box', boxShadow:'0 0 0 3px rgba(37,99,235,.1)' }}
              />
              <button onClick={() => commitField(fkey)}
                style={{ width:24, height:24, borderRadius:'50%', border:'none', background:'#2563EB', color:'#fff', fontSize:12, fontWeight:800, cursor:'pointer', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 1px 4px rgba(37,99,235,.35)' }}>
                <Check size={10} />
              </button>
              <button onClick={cancelField}
                style={{ width:24, height:24, borderRadius:'50%', border:'1px solid #E5E7EB', background:'#fff', color:C.muted, fontSize:13, cursor:'pointer', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <X size={11} />
              </button>
            </div>
          ) : (
            <div style={{ display:'flex', alignItems:'center', gap:6, cursor: fkey ? 'pointer' : 'default', minHeight:20, borderRadius:5, padding: fkey && hovered ? '1px 5px' : '1px 0', background: fkey && hovered ? '#EFF6FF' : 'transparent', transition:'background .1s, padding .1s', marginLeft: fkey && hovered ? -5 : 0 }}
              onClick={() => fkey && startField(fkey, val)}>
              <span style={{ fontSize:13, color: val==='—' ? C.light : C.sub, wordBreak:'break-word', flex:1, lineHeight:1.4 }}>{val}</span>
              {fkey && hovered && <span style={{ fontSize:11, color:'#2563EB', flexShrink:0, opacity:.8 }}>✎</span>}
            </div>
          )}
        </div>
      </div>
    )
  }

  const autoTasks = [
    lead.stage==='icp'          && { id:'icp',   label:'Run ICP scoring',     due:'Today',       done:!!lead.icp_txt },
    lead.stage==='qualification'&& { id:'qual',  label:'Review qualification', due:'Today',       done:false },
    lead.stage==='email_review' && { id:'email', label:'Review & send email',  due:'Today',       done:false },
    lead.demoDate               && { id:'demo',  label:'Prepare for demo',     due:lead.demoDate, done:false },
    !lead.dealValue&&lead.stage==='demo' && { id:'close', label:'Close deal',  due:'This week',   done:false },
  ].filter(Boolean)

  // ICP score ring — always blue
  const r=28, circ=2*Math.PI*r, filled=circ*(sc/100)
  const ringColor = '#2563EB'

  const CENTER_TABS = [
    { id:'approvals', label:'Approvals', icon:<CheckCircle size={14}/> },
    { id:'email',     label:'Email',     icon:<Mail size={14}/>        },
    { id:'notes',     label:'Notes',     icon:<FileText size={14}/>    },
    { id:'activity',  label:'Activity',  icon:<Activity size={14}/>    },
    { id:'files',     label:'Files',     icon:<Paperclip size={14}/>   },
  ]
  // default to approvals tab
  const effectiveCenterTab = CENTER_TABS.find(t => t.id === centerTab) ? centerTab : 'approvals'

  // ── 10-step sales pipeline ────────────────────────────────────────────────
  const PIPELINE_STEPS = [
    { n:1,  name:'Lead Qualified'      },
    { n:2,  name:'ICP Score Generated' },
    { n:3,  name:'Email Drafted'       },
    { n:4,  name:'Human Approval'      },
    { n:5,  name:'Email Sent'          },
    { n:6,  name:'Prospect Engaged'    },
    { n:7,  name:'Meeting Scheduled'   },
    { n:8,  name:'Proposal Shared'     },
    { n:9,  name:'SOW Signed'          },
    { n:10, name:'Deal Won'            },
  ]
  const PIPE_STAGES = ['crm','icp','qualification','email_review','response','demo','won']
  const psi   = PIPE_STAGES.indexOf(localLead.stage)
  const pDisq = localLead.stage === 'disqualified'
  const pWfOk  = wfSteps.some(s => ['human_task','hitl'].includes((s.type||'').toLowerCase()) && ['approved','completed'].includes((s.status||'').toLowerCase()))
  const pWfWait= wfSteps.some(s => ['human_task','hitl'].includes((s.type||'').toLowerCase()) && ['pending','running','paused'].includes((s.status||'').toLowerCase()))
  function pipeStep(n) {
    if (pDisq) return n <= 1 ? 'done' : 'pending'
    if (n===1)  return 'done'
    if (n===2)  return (psi>1||!!localLead.icp_txt) ? 'done' : psi>=1 ? 'active' : 'pending'
    if (n===3)  return (psi>3||!!localLead.email_draft_txt) ? 'done' : psi>=1 ? 'active' : 'pending'
    if (n===4)  return pWfOk ? 'done' : (pWfWait||psi===3) ? 'active' : 'pending'
    if (n===5)  return psi>=4 ? 'done' : (pWfOk&&psi>=3) ? 'active' : 'pending'
    if (n===6)  return psi>4 ? 'done' : psi===4 ? 'active' : 'pending'
    if (n===7)  return (psi>=5||!!localLead.demoDate) ? 'done' : psi>=4 ? 'active' : 'pending'
    if (n===8)  return psi>=6 ? 'done' : psi>=5 ? 'active' : 'pending'
    if (n===9)  return psi>=6 ? 'done' : psi>=5 ? 'active' : 'pending'
    if (n===10) return psi>=6 ? 'done' : 'pending'
    return 'pending'
  }

  // ── Approval task message parsing ─────────────────────────────────────────
  const approvalFields = (() => {
    if (!approvalTask) return []
    const KEYS = ['Name','Company','Title','Industry','AI Score','Tier','ICP Match','Reasoning']
    const flat = (approvalTask.task_payload?.message||'').replace(/\n/g,' ').replace(/\s{2,}/g,' ').trim()
    const out = []; let rem = flat
    for (let ki=0; ki<KEYS.length; ki++) {
      const k=KEYS[ki], nk=KEYS[ki+1]
      const sm=rem.match(new RegExp(k+':\\s*','i'))
      if (!sm) continue
      const idx=rem.indexOf(sm[0])+sm[0].length
      const after=rem.slice(idx)
      const nm=nk?after.match(new RegExp(nk+':\\s*','i')):null
      const val=(nm?after.slice(0,after.indexOf(nm[0])):after).replace(/[.,;]+$/,'').trim()
      if (val) out.push({ key:k, value:val })
      rem=rem.slice(idx)
    }
    return out
  })()
  const approvalScore      = parseInt(approvalFields.find(f=>f.key==='AI Score')?.value)||null
  const approvalScoreColor = approvalScore!=null ? (approvalScore>=75?'#059669':approvalScore>=50?'#D97706':'#DC2626') : '#9CA3AF'
  const approvalLeadFields = approvalFields.filter(f=>['Name','Company','Title','Industry'].includes(f.key))
  const approvalReasoning  = approvalFields.find(f=>f.key==='Reasoning')?.value
  const hasPendingHuman    = wfSteps.some(s=>['human_task','hitl'].includes((s.type||'').toLowerCase())&&['pending','running','paused'].includes((s.status||'').toLowerCase()))

  // ── Step metadata — matches AiKruise workflow template ────────────────────
  const STEP_META = [
    { n:1,  name:'PO Creation',      label:'Lead Qualified',      color:'#2563EB', Icon:UserCheck     },
    { n:2,  name:'ICP Analysis',     label:'ICP Score Generated', color:'#059669', Icon:Target        },
    { n:3,  name:'Email Drafted',    label:'Email Drafted',       color:'#D97706', Icon:FileText      },
    { n:4,  name:'Human Approval',   label:'Human Approval',      color:'#7C3AED', Icon:Users         },
    { n:5,  name:'Email Sent',       label:'Email Sent',          color:'#0891B2', Icon:Send          },
    { n:6,  name:'Prospect Engaged', label:'Prospect Engaged',    color:'#4F46E5', Icon:MessageSquare },
    { n:7,  name:'Meeting Scheduled',label:'Meeting Scheduled',   color:'#DB2777', Icon:Calendar      },
    { n:8,  name:'Proposal Shared',  label:'Proposal Shared',     color:'#9333EA', Icon:Paperclip     },
    { n:9,  name:'SOW Signed',       label:'SOW Signed',          color:'#059669', Icon:CheckCircle   },
    { n:10, name:'Deal Won',         label:'Deal Won',            color:'#F59E0B', Icon:Trophy        },
  ]
  const stLabel = { done:'Done', active:'Active', pending:'Pending' }
  const stColor  = { done:'#059669', active:'#D97706', pending:'#9CA3AF' }
  const stBg     = { done:'#ECFDF5', active:'#FFFBEB', pending:'#F9FAFB' }
  const stBord   = { done:'#BBF7D0', active:'#FDE68A', pending:'#E5E7EB' }

  const buildStepData = (n) => {
    const st = pipeStep(n)
    if (n===1)  return { fields:[{ label:'Lead Name', value:localLead.name||'—' },{ label:'Source', value:localLead.source||'Manual' },{ label:'Stage', value:stgLabel }], actions:[...(localLead.stage!=='disqualified'?[{ label:'Disqualify', color:'#DC2626', primary:false, onClick:()=>{ const u={...localLead,stage:'disqualified'}; setLocalLead(u); onUpdate?.(u); setSelectedStep(null) } }]:[])] }
    if (n===2)  return { fields:[{ label:'ICP Score', value:sc>0?`${sc}/100`:'Not scored' },{ label:'Tier', value:localLead.tier||'—' },{ label:'ICP Match', value:localLead.icp_txt?'Analysed':'Pending' }], actions:[{ label:'Run ICP Scoring', color:'#059669', primary:true, onClick:()=>{ onRunBatch?.([localLead.id||localLead._mid],'icp_scoring'); setSelectedStep(null) } }] }
    if (n===3)  return { fields:[{ label:'Draft Status', value:localLead.email_draft_txt?'Ready':'Not drafted' },{ label:'Recipient', value:localLead.email||'—' }], actions:[{ label:'Generate Draft', color:'#D97706', primary:!localLead.email_draft_txt, onClick:()=>{ onRunBatch?.([localLead.id||localLead._mid],'email_draft') } }] }
    if (n===4)  return { fields:[{ label:'Status', value:pWfOk?'Approved':pWfWait?'Awaiting review':'Pending' },{ label:'Pending Tasks', value:pipeTasks.length>0?`${pipeTasks.length} task(s)`:'None' }], actions:[...(!pWfOk&&localLead.email_draft_txt?[{ label:'Approve & Send', color:'#059669', primary:true, onClick:()=>{ const u={...localLead,stage:'response'}; setLocalLead(u); onUpdate?.(u); setSelectedStep(null) } }]:[])] }
    if (n===5)  return { fields:[{ label:'Sent Status', value:psi>=4?'Sent':'Not sent' },{ label:'Recipient', value:localLead.email||'—' }], actions:[...(psi<4?[{ label:'Mark as Sent', color:'#0891B2', primary:true, onClick:()=>{ const u={...localLead,stage:'response'}; setLocalLead(u); onUpdate?.(u); setSelectedStep(null) } }]:[])] }
    if (n===6)  return { fields:[{ label:'Engagement', value:psi>=4?'Active':'Awaiting response' },{ label:'Last Activity', value:localLead.lastActivity||'—' }], actions:[{ label:'Log Note', color:'#4F46E5', primary:true, onClick:()=>{ setCenterTab('notes'); setSelectedStep(null) } }] }
    if (n===7)  return { fields:[{ label:'Demo Date', value:localLead.demoDate||'Not scheduled' },{ label:'Status', value:localLead.demoDate?'Scheduled':'Pending' }], actions:[{ label:'Add Note', color:'#DB2777', primary:true, onClick:()=>{ setCenterTab('notes'); setSelectedStep(null) } }] }
    if (n===8)  return { fields:[{ label:'Proposal', value:psi>=6?'Shared':'Pending' },{ label:'Deal Value', value:localLead.dealValue||'—' }], actions:[{ label:'Upload Proposal', color:'#9333EA', primary:true, onClick:()=>{ setCenterTab('files'); setSelectedStep(null) } }] }
    if (n===9)  return { fields:[{ label:'SOW Status', value:psi>=6?'Signed':'Pending' },{ label:'Close Date', value:localLead.closeDate||'—' }], actions:[{ label:'Upload SOW', color:'#059669', primary:true, onClick:()=>{ setCenterTab('files'); setSelectedStep(null) } }] }
    if (n===10) return { fields:[{ label:'Deal Status', value:localLead.stage==='won'?'Won':'In Progress' },{ label:'Deal Value', value:localLead.dealValue||'—' },{ label:'Close Date', value:localLead.closeDate||'—' }], actions:[...(localLead.stage!=='won'?[{ label:'Mark as Won', color:'#F59E0B', primary:true, onClick:()=>{ const u={...localLead,stage:'won'}; setLocalLead(u); onUpdate?.(u); setSelectedStep(null) } }]:[])] }
    return { fields:[], actions:[] }
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', background:C.bg, position:'relative' }}>

      {/* ── Inline Graph Overlay ─────────────────────────────────────────── */}
      {showGraph && (
        <div style={{ position:'absolute', inset:0, zIndex:200, background:'#F8FAFC', display:'flex', flexDirection:'column' }}>
          <LeadGraphView
            leadId={localLead._mid || localLead.id}
            leadName={localLead.name}
            onClose={() => setShowGraph(false)}
          />
        </div>
      )}


      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div style={{ background:'#fff', borderBottom:'1px solid #E5E7EB', padding:'10px 22px', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          {/* Back + Avatar + ICP ring */}
          <div style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
            <button onClick={onBack} style={{ background:'none', border:'none', cursor:'pointer', color:C.muted, padding:'4px 2px', display:'flex', alignItems:'center' }}>
              <ArrowLeft size={14}/>
            </button>
            <div style={{ position:'relative' }}>
              <Av name={localLead.name} size={48} />
              <div style={{ position:'absolute', bottom:-2, right:-2, background:'#fff', borderRadius:'50%', padding:2, boxShadow:'0 1px 4px rgba(0,0,0,.18)' }}>
                <svg width={24} height={24}>
                  <circle cx={12} cy={12} r={8.5} fill="none" stroke="#F3F4F6" strokeWidth={3}/>
                  <circle cx={12} cy={12} r={8.5} fill="none" stroke={ringColor} strokeWidth={3}
                    strokeDasharray={`${2*Math.PI*8.5*(sc/100)} ${2*Math.PI*8.5*(1-sc/100)}`}
                    strokeDashoffset={2*Math.PI*8.5*0.25} strokeLinecap="round"/>
                  <text x={12} y={16} textAnchor="middle" fontSize={7.5} fontWeight={800} fill={ringColor}>{sc||'?'}</text>
                </svg>
              </div>
            </div>
          </div>

          {/* Identity + links */}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
              <InlineHeadField value={localLead.name} onSave={v => { const u={...localLead,name:v}; setLocalLead(u); onUpdate?.(u) }} textStyle={{ fontSize:20, fontWeight:800, color:C.text, lineHeight:1.2 }} />
              <InlineHeadField value={localLead.title} placeholder="Add title" onSave={v => { const u={...localLead,title:v}; setLocalLead(u); onUpdate?.(u) }} textStyle={{ fontSize:13, color:C.muted, fontWeight:500 }} />
              {localLead.title && localLead.company && <span style={{ color:'#D1D5DB' }}>·</span>}
              <InlineHeadField value={localLead.company} placeholder="Add company" onSave={v => { const u={...localLead,company:v}; setLocalLead(u); onUpdate?.(u) }} textStyle={{ fontSize:13, color:C.muted, fontWeight:500 }} />
              <span style={{ fontSize:11, fontWeight:700, color:'#2563EB', background:'#EFF6FF', padding:'2px 10px', borderRadius:20, border:'1px solid #BFDBFE' }}>{stgLabel}</span>
              <span style={{ fontSize:11, fontWeight:600, color:'#6B7280', background:'#F3F4F6', padding:'2px 10px', borderRadius:20, border:'1px solid #E5E7EB' }}>{grp.label}</span>
            </div>
            <div style={{ display:'flex', gap:12, marginTop:5, flexWrap:'wrap', alignItems:'center' }}>
              {localLead.email  && <a href={`mailto:${localLead.email}`}  style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:C.primary, fontWeight:500 }}><Mail size={12}/> {localLead.email}</a>}
              {localLead.domain && <a href={`https://${localLead.domain}`} target="_blank" rel="noreferrer" style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:C.primary, fontWeight:500 }}><Globe size={12}/> {localLead.domain}</a>}
              {localLead.phone  && <a href={`tel:${localLead.phone}`}     style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:C.primary, fontWeight:500 }}><Phone size={12}/> {localLead.phone}</a>}
              {(localLead.tags||[]).map(t => <span key={t} style={{ fontSize:11, fontWeight:600, color:'#2563EB', background:'#EFF6FF', padding:'2px 8px', borderRadius:20, border:'1px solid #BFDBFE' }}>{t}</span>)}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display:'flex', gap:6, alignItems:'center', flexShrink:0 }}>
            <Btn size="sm" variant={showGraph ? 'primary' : 'default'} onClick={() => setShowGraph(g => !g)}>Graph</Btn>
            <Btn size="sm" variant="primary" onClick={() => onRunBatch?.([localLead.id], 'icp_scoring')}>Score ICP</Btn>
            <Btn size="sm" variant="default" onClick={() => setCenterTab('email')}>Email</Btn>
            <Btn size="sm" variant="default" onClick={onBack}>Close</Btn>
          </div>
        </div>
      </div>

      {/* ── 10-Step Sales Pipeline ──────────────────────────────────────── */}
      <div style={{ background:'#fff', borderBottom:'1px solid #E5E7EB', padding:'10px 22px 14px', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
          <div style={{ width:22, height:22, borderRadius:6, background:'linear-gradient(135deg,#2563EB,#4F46E5)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <Zap size={11} color="#fff" strokeWidth={2.5}/>
          </div>
          <span style={{ fontSize:13, fontWeight:700, color:C.text }}>Sales Pipeline</span>
          {wfRun && (
            <span style={{ fontSize:10.5, fontWeight:700, color: wfRun.status==='completed'?'#059669':wfRun.status==='paused'?'#D97706':wfRun.status==='running'?'#2563EB':'#9CA3AF', background: wfRun.status==='completed'?'#ECFDF5':wfRun.status==='paused'?'#FFFBEB':wfRun.status==='running'?'#EFF6FF':'#F9FAFB', padding:'2px 9px', borderRadius:20, border:'1px solid currentColor', opacity:.9 }}>
              {wfRun.status==='running' ? 'Live' : (wfRun.status||'').charAt(0).toUpperCase()+(wfRun.status||'').slice(1)}
            </span>
          )}
          <button onClick={loadWorkflow} style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:4, padding:'4px 9px', background:'none', border:`1px solid ${C.border}`, borderRadius:6, cursor:'pointer', color:C.muted, fontSize:11 }}>
            <RefreshCw size={11}/> Refresh
          </button>
        </div>
        <div style={{ overflowX:'auto', paddingBottom:4 }}>
          <div style={{ display:'flex', alignItems:'center', minWidth:'max-content' }}>
            {PIPELINE_STEPS.map((step, i) => {
              const st = pipeStep(step.n)
              const isLast = i === PIPELINE_STEPS.length - 1
              const prevSt = i > 0 ? pipeStep(PIPELINE_STEPS[i-1].n) : 'done'
              const circBg = st==='done'?'#059669':st==='active'?'#2563EB':'#E5E7EB'
              const cardBg = st==='done'?'#ECFDF5':st==='active'?'#EFF6FF':'#F9FAFB'
              const cardBrd= st==='done'?'#05966940':st==='active'?'#2563EB50':'#E5E7EB'
              const txt    = st==='pending'?'#9CA3AF':C.text
              const isSelected = selectedStep === step.n
              return (
                <div key={step.n} style={{ display:'flex', alignItems:'center' }}>
                  {i > 0 && <div style={{ height:2, width:12, background: prevSt==='done'?'#059669':'#E5E7EB', flexShrink:0 }}/>}
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4, width:100 }}>
                    <div style={{ width:24, height:24, borderRadius:'50%', background:circBg, color: st==='pending'?'#9CA3AF':'#fff', fontSize:10.5, fontWeight:800, display:'flex', alignItems:'center', justifyContent:'center', boxShadow: st!=='pending'?`0 2px 6px ${circBg}55`:'none', transition:'box-shadow .1s' }}>
                      {st === 'done' ? <Check size={11} strokeWidth={3}/> : step.n}
                    </div>
                    <div style={{ width:96, padding:'5px 7px', borderRadius:7, background:cardBg, border:`1px solid ${cardBrd}`, textAlign:'center' }}>
                      <div style={{ fontSize:10.5, fontWeight:700, color:txt, lineHeight:1.3 }}>{step.name}</div>
                      <div style={{ fontSize:9.5, color:st==='done'?'#059669':st==='active'?'#2563EB':'#9CA3AF', fontWeight:700, marginTop:3 }}>
                        {st==='done' ? '✓ Done' : st==='active' ? '● Active' : 'Pending'}
                      </div>
                    </div>
                  </div>
                  {!isLast && <div style={{ height:2, width:12, background: st==='done'?'#059669':'#E5E7EB', flexShrink:0 }}/>}
                </div>
              )
            })}
          </div>
        </div>
      </div>


      {/* ── Step cards (below pipeline, clickable) ───────────────────── */}
      {(() => {
        const activeCard = selectedStep ? STEP_META.find(s => s.n === selectedStep) : null
        return (
          <div style={{ background:'#F8FAFC', borderBottom:'1px solid #E5E7EB', flexShrink:0 }}>
            <style>{`@keyframes expandDown { from { opacity:0; transform:translateY(-6px) } to { opacity:1; transform:translateY(0) } }`}</style>
            {/* Scrollable card row */}
            <div style={{ overflowX:'auto', padding:'10px 20px 8px' }}>
              <div style={{ display:'flex', gap:9, minWidth:'max-content' }}>
                {STEP_META.map(s => {
                  const st  = pipeStep(s.n)
                  const sel = selectedStep === s.n
                  const { fields } = buildStepData(s.n)
                  const hasBadge = s.n === 4 && pipeTasks.length > 0
                  return (
                    <div
                      key={s.n}
                      onClick={() => setSelectedStep(sel ? null : s.n)}
                      style={{
                        width: 172, flexShrink: 0, cursor: 'pointer',
                        background: sel ? '#fff' : '#fff',
                        borderRadius: 10,
                        border: sel ? `2px solid ${s.color}` : '1.5px solid #E5E7EB',
                        borderTop: `3px solid ${st === 'pending' ? '#E5E7EB' : s.color}`,
                        boxShadow: sel ? `0 4px 16px ${s.color}28` : (st !== 'pending' ? `0 1px 6px ${s.color}14` : 'none'),
                        display: 'flex', flexDirection: 'column', overflow: 'hidden',
                        transition: 'border .12s, box-shadow .12s',
                        position: 'relative',
                      }}
                    >
                      {hasBadge && (
                        <div style={{ position:'absolute', top:7, right:7, minWidth:17, height:17, borderRadius:9, background:'#EF4444', color:'#fff', fontSize:9.5, fontWeight:800, display:'flex', alignItems:'center', justifyContent:'center', padding:'0 4px', zIndex:2 }}>
                          {pipeTasks.length}
                        </div>
                      )}
                      {/* Card header */}
                      <div style={{ padding:'9px 11px 7px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:5 }}>
                          <div style={{ width:28, height:28, borderRadius:7, background:`${st==='pending'?'#F3F4F6':s.color+'18'}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            <s.Icon size={14} color={st==='pending'?'#D1D5DB':s.color} strokeWidth={2}/>
                          </div>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontSize:8.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:.4 }}>{s.n}. {s.name}</div>
                            <div style={{ fontSize:11, fontWeight:700, color:st==='pending'?'#9CA3AF':'#111827', lineHeight:1.2, marginTop:1 }}>{s.label}</div>
                          </div>
                        </div>
                        <span style={{ fontSize:9, fontWeight:700, color:stColor[st], background:stBg[st], padding:'2px 8px', borderRadius:20, border:`1px solid ${stBord[st]}` }}>{stLabel[st]}</span>
                      </div>
                      {/* Fields preview */}
                      <div style={{ padding:'5px 11px 8px', borderTop:`1px solid ${st==='pending'?'#F3F4F6':s.color+'15'}`, display:'flex', flexDirection:'column', gap:4 }}>
                        {fields.slice(0,2).map(f => (
                          <div key={f.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:6 }}>
                            <span style={{ fontSize:9.5, color:'#9CA3AF', fontWeight:500, whiteSpace:'nowrap' }}>{f.label}</span>
                            <span style={{ fontSize:10, fontWeight:700, color:'#374151', textAlign:'right', minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:90 }}>{f.value}</span>
                          </div>
                        ))}
                      </div>
                      {/* Click indicator */}
                      <div style={{ padding:'4px 11px 6px', display:'flex', alignItems:'center', justifyContent:'center', gap:4 }}>
                        <span style={{ fontSize:9.5, color: sel ? s.color : '#9CA3AF', fontWeight:600 }}>{sel ? 'Close ▲' : 'Details ▼'}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* ── Expanded detail panel (below cards) ──────────────────── */}
            {selectedStep && activeCard && (() => {
              const st = pipeStep(selectedStep)
              const { fields, actions } = buildStepData(selectedStep)
              const isEmail    = selectedStep === 3
              const isApproval = selectedStep === 4
              const isIcp      = selectedStep === 2
              return (
                <div style={{ borderTop:`2px solid ${activeCard.color}`, background:'#fff', padding:'16px 20px 18px', animation:'expandDown .18s ease-out both' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
                    <div style={{ width:32, height:32, borderRadius:9, background:`${activeCard.color}18`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      <activeCard.Icon size={16} color={activeCard.color} strokeWidth={1.8}/>
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:9, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:.5 }}>Step {activeCard.n} · {activeCard.name}</div>
                      <div style={{ fontSize:14, fontWeight:800, color:'#111827' }}>{activeCard.label}</div>
                    </div>
                    <span style={{ fontSize:11, fontWeight:700, color:stColor[st], background:stBg[st], padding:'3px 11px', borderRadius:20, border:`1px solid ${stBord[st]}` }}>{stLabel[st]}</span>
                    <button onClick={() => setSelectedStep(null)} style={{ width:26, height:26, borderRadius:'50%', background:'#F3F4F6', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', color:'#6B7280', flexShrink:0 }}>
                      <X size={13}/>
                    </button>
                  </div>

                  <div style={{ display:'flex', gap:16, alignItems:'flex-start', flexWrap:'wrap' }}>

                    {/* Info fields column */}
                    {fields.length > 0 && (
                      <div style={{ background:'#F9FAFB', borderRadius:9, border:'1px solid #E5E7EB', overflow:'hidden', minWidth:200 }}>
                        {fields.map((f, fi) => (
                          <div key={f.label} style={{ padding:'8px 13px', borderBottom: fi < fields.length-1 ? '1px solid #F0F2F5' : 'none', display:'flex', justifyContent:'space-between', alignItems:'center', gap:12 }}>
                            <span style={{ fontSize:11.5, color:'#6B7280', fontWeight:500 }}>{f.label}</span>
                            <span style={{ fontSize:12, fontWeight:700, color:'#111827' }}>{f.value}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Email draft */}
                    {isEmail && (
                      <div style={{ flex:1, minWidth:280 }}>
                        {localLead.email_draft_txt ? (
                          <div style={{ background:'#F9FAFB', border:'1px solid #E5E7EB', borderRadius:9, padding:'12px 14px', fontSize:12.5, color:'#374151', lineHeight:1.65, whiteSpace:'pre-wrap', maxHeight:220, overflowY:'auto' }}>
                            {localLead.email_draft_txt}
                          </div>
                        ) : (
                          <div style={{ background:'#FFF7ED', border:'1px solid #FED7AA', borderRadius:9, padding:'18px', textAlign:'center' }}>
                            <div style={{ fontSize:13, fontWeight:600, color:'#92400E' }}>No draft yet</div>
                            <div style={{ fontSize:12, color:'#B45309', marginTop:3 }}>Run the AI workflow to generate a personalised outreach email</div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* ICP analysis */}
                    {isIcp && localLead.icp_txt && (
                      <div style={{ flex:1, minWidth:280, background:'#F0FDF4', border:'1px solid #BBF7D0', borderRadius:9, padding:'12px 14px', fontSize:12.5, color:'#065F46', lineHeight:1.6, maxHeight:220, overflowY:'auto', whiteSpace:'pre-wrap' }}>
                        {localLead.icp_txt}
                      </div>
                    )}

                    {/* Approval tasks */}
                    {isApproval && (
                      <div style={{ flex:1, minWidth:320 }}>
                        {pipeTasksLoading ? (
                          <div style={{ textAlign:'center', padding:'20px', color:'#9CA3AF', fontSize:13 }}>Loading tasks…</div>
                        ) : pipeTasks.length === 0 ? (
                          <div style={{ background:'#F0FDF4', border:'1px solid #BBF7D0', borderRadius:9, padding:'16px', textAlign:'center' }}>
                            <CheckCircle size={22} color="#059669" strokeWidth={1.5} style={{ marginBottom:5 }}/>
                            <div style={{ fontSize:13, fontWeight:600, color:'#065F46' }}>No pending approvals</div>
                          </div>
                        ) : (
                          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                            {pipeTasks.map(task => (
                              <div key={task.id} style={{ background:'#FAFAFF', border:'1px solid #E0E7FF', borderRadius:9, padding:'12px 14px' }}>
                                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
                                  <div style={{ width:28, height:28, borderRadius:7, background:'#7C3AED18', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                                    <Users size={13} color="#7C3AED" strokeWidth={2}/>
                                  </div>
                                  <div>
                                    <div style={{ fontSize:12, fontWeight:700, color:'#3730A3' }}>{task.name || task.task_name || 'Review Required'}</div>
                                    {task.workflow_name && <div style={{ fontSize:10.5, color:'#7C3AED', fontWeight:500 }}>{task.workflow_name}</div>}
                                  </div>
                                </div>
                                {task.task_payload?.message && (
                                  <div style={{ fontSize:12, color:'#6B7280', lineHeight:1.5, marginBottom:10, background:'#F8F9FF', padding:'8px 10px', borderRadius:7, maxHeight:100, overflowY:'auto' }}>
                                    {task.task_payload.message}
                                  </div>
                                )}
                                <InlineTaskComment
                                  taskId={task.id}
                                  allowed={task.allowed_decisions || ['approve','reject']}
                                  label={d => d.charAt(0).toUpperCase()+d.slice(1)}
                                  accentColor="#7C3AED"
                                  deciding={decidingApproval}
                                  onDecide={async (tid, decision, comment) => {
                                    setDecidingApproval(true)
                                    try {
                                      await AiKruiseApi.completeTask(tid, decision, comment)
                                      setPipeTasks(prev => prev.filter(t => t.id !== tid))
                                      if (pipeTasks.length <= 1) setSelectedStep(null)
                                    } catch {}
                                    setDecidingApproval(false)
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action buttons column */}
                    {actions.length > 0 && (
                      <div style={{ display:'flex', flexDirection:'column', gap:7, minWidth:160 }}>
                        {actions.map((a, ai) => (
                          <button key={ai} onClick={a.onClick} style={{ padding:'9px 16px', borderRadius:8, fontSize:12.5, fontWeight:700, cursor:'pointer', border:'none', whiteSpace:'nowrap', ...(a.primary ? { background:a.color, color:'#fff', boxShadow:`0 2px 8px ${a.color}40` } : { background:`${a.color}12`, color:a.color, border:`1.5px solid ${a.color}30` }) }}>
                            {a.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            })()}
          </div>
        )
      })()}

      {/* ── 3-column body ─────────────────────────────────────────────── */}
      <div style={{ flex:1, display:'grid', gridTemplateColumns:'260px 1fr', gap:14, padding:'14px 20px', overflowY:'auto', minHeight:0 }}>

        {/* ── Left: About ─────────────────────────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', gap:0, background:'#fff', borderRadius:14, border:'1px solid #E5E7EB', overflow:'hidden', alignSelf:'start', boxShadow:C.shadow }}>
          <Section title="About">
            {[
              { icon:<User size={13}/>,      label:'Name',     val:localLead.name||'—',     fkey:'name' },
              { icon:<Building2 size={13}/>, label:'Account',  val:localLead.company||'—',  fkey:'company' },
              { icon:<Briefcase size={13}/>, label:'Title',    val:localLead.title||'—',    fkey:'title' },
              { icon:<Factory size={13}/>,   label:'Industry', val:localLead.industry||'—', fkey:'industry' },
              { label:'ICP Score',  val:sc>0?`${sc}/100`:'—' },
              { label:'Stage',      val:stgLabel },
              { label:'Source',     val:localLead.source||'Manual' },
              { label:'Intent',     val:localLead.intent||'—' },
              { label:'Employees',  val:localLead.employees||'—' },
              { label:'Funding',    val:localLead.funding||'—' },
            ].map(f => <FieldRow key={f.label} {...f} />)}
          </Section>
          <Section title="Contact Info">
            {[
              { icon:<Phone size={13}/>,   label:'Phone',    val:localLead.phone||'—',    fkey:'phone' },
              { icon:<Mail size={13}/>,    label:'Email',    val:localLead.email||'—',    fkey:'email' },
              { icon:<Globe size={13}/>,   label:'Website',  val:localLead.domain||'—',   fkey:'domain' },
              { icon:<MapPin size={13}/>,  label:'Location', val:localLead.location||'—', fkey:'location' },
            ].map(f => <FieldRow key={f.label} {...f} />)}
          </Section>
          {localLead.dealValue && (
            <Section title="Deal Info">
              {[
                { label:'Deal Value', val:localLead.dealValue||'—' },
                { label:'Close Date', val:localLead.closeDate||'—' },
                { label:'Demo Date',  val:localLead.demoDate||'—' },
              ].map(f => <FieldRow key={f.label} {...f} />)}
            </Section>
          )}
          <Section title="History" defaultOpen={false}>
            <div style={{ fontSize:12, color:C.muted, lineHeight:1.9 }}>
              {localLead.lastActivity && <div><strong>Last Activity:</strong> {localLead.lastActivity}</div>}
              {localLead.source && <div><strong>Source:</strong> {localLead.source}</div>}
            </div>
          </Section>
        </div>

        {/* ── Right: Related panels ───────────────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', gap:12, alignSelf:'start' }}>

          {/* Opportunities */}
          <div style={{ background:'#fff', borderRadius:14, border:'1px solid #E5E7EB', overflow:'hidden', boxShadow:C.shadow }}>
            <div style={{ padding:'12px 16px', borderBottom:'1px solid #F3F4F6', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12.5, fontWeight:700, color:C.sub, letterSpacing:'-.01em' }}>Opportunities</span>
              <Btn size="xs" variant="primary" onClick={() => setShowOppForm(v => !v)}>+ New</Btn>
            </div>
            {showOppForm && (
              <div style={{ padding:'12px 16px', borderBottom:'1px solid #f0f0f0', display:'flex', flexDirection:'column', gap:7 }}>
                <input value={oppForm.dealValue} onChange={e => setOppForm(f => ({ ...f, dealValue:e.target.value }))} placeholder="Deal value (e.g. $50,000)"
                  style={{ padding:'7px 10px', border:'1.5px solid #e5e7eb', borderRadius:7, fontSize:13, outline:'none', width:'100%', boxSizing:'border-box' }}
                  onFocus={e => e.target.style.borderColor='#2563EB'} onBlur={e => e.target.style.borderColor='#e5e7eb'} />
                <input type="date" value={oppForm.closeDate} onChange={e => setOppForm(f => ({ ...f, closeDate:e.target.value }))}
                  style={{ padding:'7px 10px', border:'1.5px solid #e5e7eb', borderRadius:7, fontSize:13, outline:'none', width:'100%', boxSizing:'border-box', color:C.text }}
                  onFocus={e => e.target.style.borderColor='#2563EB'} onBlur={e => e.target.style.borderColor='#e5e7eb'} />
                <div style={{ display:'flex', gap:6 }}>
                  <Btn size="sm" variant="primary" onClick={() => { if (!oppForm.dealValue.trim()) return; onUpdate?.({ ...lead, dealValue:oppForm.dealValue.trim(), closeDate:oppForm.closeDate }); setShowOppForm(false) }}>Save</Btn>
                  <Btn size="sm" variant="default" onClick={() => setShowOppForm(false)}>Cancel</Btn>
                </div>
              </div>
            )}
            {lead.dealValue ? (
              <div style={{ padding:'12px 16px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <div style={{ width:32, height:32, borderRadius:8, background:'#EFF6FF', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <DollarSign size={16} color="#2563EB"/>
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:700, color:'#2563EB' }}>{lead.dealValue}</div>
                    <div style={{ fontSize:11.5, color:C.muted }}>Stage: {stgLabel}</div>
                    {lead.closeDate && <div style={{ fontSize:11, color:C.muted }}>Close: {lead.closeDate}</div>}
                  </div>
                </div>
              </div>
            ) : !showOppForm && <div style={{ padding:'18px 16px', textAlign:'center', fontSize:12.5, color:C.muted }}>No opportunities yet</div>}
          </div>

          {/* Tasks */}
          <div style={{ background:'#fff', borderRadius:14, border:'1px solid #E5E7EB', overflow:'hidden', boxShadow:C.shadow }}>
            <div style={{ padding:'12px 16px', borderBottom:'1px solid #F3F4F6', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12.5, fontWeight:700, color:C.sub, letterSpacing:'-.01em' }}>Tasks</span>
              <Btn size="xs" variant="ghost" onClick={() => setShowTaskForm(v => !v)}>+ Task</Btn>
            </div>
            {showTaskForm && (
              <div style={{ padding:'10px 16px', borderBottom:'1px solid #f0f0f0', display:'flex', flexDirection:'column', gap:7 }}>
                <input value={newTask.label} onChange={e => setNewTask(t => ({ ...t, label:e.target.value }))} placeholder="Task description"
                  style={{ padding:'7px 10px', border:'1.5px solid #e5e7eb', borderRadius:7, fontSize:13, outline:'none', width:'100%', boxSizing:'border-box' }}
                  onFocus={e => e.target.style.borderColor='#2563EB'} onBlur={e => e.target.style.borderColor='#e5e7eb'} />
                <input type="date" value={newTask.due} onChange={e => setNewTask(t => ({ ...t, due:e.target.value }))}
                  style={{ padding:'7px 10px', border:'1.5px solid #e5e7eb', borderRadius:7, fontSize:13, outline:'none', width:'100%', boxSizing:'border-box', color:C.text }}
                  onFocus={e => e.target.style.borderColor='#2563EB'} onBlur={e => e.target.style.borderColor='#e5e7eb'} />
                <div style={{ display:'flex', gap:6 }}>
                  <Btn size="sm" variant="primary" onClick={() => { if (!newTask.label.trim()) return; setCustomTasks(ts => [...ts, { id:Date.now(), label:newTask.label.trim(), due:newTask.due }]); setNewTask({ label:'', due:'' }); setShowTaskForm(false) }}>Add</Btn>
                  <Btn size="sm" variant="default" onClick={() => setShowTaskForm(false)}>Cancel</Btn>
                </div>
              </div>
            )}
            <div style={{ padding:'10px 16px', display:'flex', flexDirection:'column', gap:4 }}>
              {[...autoTasks,...customTasks].map((t,i) => {
                const done = taskDone.has(t.id)
                return (
                  <div key={t.id||i} style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 0', borderBottom:'1px solid #f9f9f9' }}>
                    <button onClick={() => setTaskDone(s => { const n=new Set(s); n.has(t.id)?n.delete(t.id):n.add(t.id); return n })}
                      style={{ width:18, height:18, borderRadius:'50%', border:`2px solid ${done?'#2563EB':'#d1d5db'}`, background:done?'#2563EB':'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, cursor:'pointer', padding:0 }}>
                      {done && <Check size={9} color="#fff"/>}
                    </button>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:12.5, color:done?C.muted:C.text, textDecoration:done?'line-through':'none' }}>{t.label}</div>
                      {t.due && <div style={{ fontSize:11, color:C.muted }}>{t.due}</div>}
                    </div>
                  </div>
                )
              })}
              {autoTasks.length===0&&customTasks.length===0&&!showTaskForm&&(
                <div style={{ fontSize:12.5, color:C.muted, textAlign:'center', padding:'10px 0' }}>No tasks</div>
              )}
            </div>
          </div>

          {/* Files */}
          <div style={{ background:'#fff', borderRadius:14, border:'1px solid #E5E7EB', overflow:'hidden', boxShadow:C.shadow }}>
            <div style={{ padding:'12px 16px', borderBottom:'1px solid #F3F4F6', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:12.5, fontWeight:700, color:C.sub, letterSpacing:'-.01em' }}>Files</span>
              {uploadedFiles.length>0&&<span style={{ fontSize:11, color:C.muted }}>{uploadedFiles.length} file{uploadedFiles.length!==1?'s':''}</span>}
            </div>
            <div style={{ padding:'12px 16px', display:'flex', flexDirection:'column', gap:7 }}>
              {uploadedFiles.map((f,i) => {
                const isPdf = f.name.endsWith('.pdf')
                const isImg = f.name.match(/\.(png|jpg|gif|svg)$/i)
                const FileIcon = isPdf ? FileText : isImg ? Image : Paperclip
                return (
                  <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 10px', borderRadius:8, background:'#f9fafb', border:'1px solid #eaecf0' }}>
                    <FileIcon size={16} color="#6B7280"/>
                    <span style={{ flex:1, fontSize:12.5, color:C.text, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{f.name}</span>
                    <span style={{ fontSize:11, color:C.muted }}>{(f.size/1024).toFixed(0)}KB</span>
                    <button onClick={() => setUploadedFiles(fs => fs.filter((_,j) => j!==i))} style={{ background:'none', border:'none', cursor:'pointer', color:C.muted, display:'flex', alignItems:'center' }}>
                      <X size={14}/>
                    </button>
                  </div>
                )
              })}
              <label style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', borderRadius:9, border:'1.5px dashed #d1d5db', cursor:'pointer', background:'#fafafa', transition:'all .15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor='#2563EB'; e.currentTarget.style.background='#EFF6FF' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor='#d1d5db'; e.currentTarget.style.background='#fafafa' }}>
                <Paperclip size={16} color="#6B7280"/>
                <span style={{ fontSize:12.5, color:C.muted }}>Upload files</span>
                <input type="file" multiple style={{ display:'none' }} onChange={e => setUploadedFiles(fs => [...fs, ...Array.from(e.target.files)])} />
              </label>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
