import { useState } from 'react'
import { C } from '../lib/constants'
import { stageGroup } from '../lib/utils'
import { Btn, Av, ES } from '../components/common/Atoms'
import RecordDetailView from '../components/panels/RecordDetailView'
import AddLeadModal from '../components/modals/AddLeadModal'

export default function LeadsPage({ leads, onSelect, onAction, onUpdate, onToggleSel, execState, onRunBatch, setActionModal, products, setProducts, onOpenAccount360, onAdd }) {
  const [search, setSearch] = useState('')
  const [filterGroup, setFilterGroup] = useState('all')
  const [filterStage, setFilterStage] = useState('all')
  const [filterScore, setFilterScore] = useState('all')
  const [filterSource, setFilterSource] = useState('all')
  const [filterIndustry, setFilterIndustry] = useState('all')
  const [filterIntent, setFilterIntent] = useState('all')
  const [sortCol, setSortCol] = useState('score')
  const [sortAsc, setSortAsc] = useState(false)
  const [view, setView] = useState('list')
  const [selIds, setSelIds] = useState(new Set())
  const [detailLead, setDetailLead] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)

  if (detailLead) return <RecordDetailView lead={detailLead} onBack={() => setDetailLead(null)} backLabel="Leads" onUpdate={onUpdate} onRunBatch={onRunBatch} />
  if (showAddModal) return <AddLeadModal onClose={() => setShowAddModal(false)} onAdd={lead => { onAdd?.(lead); setShowAddModal(false) }} />

  const LEAD_STAGES = ['icp','qualification','email_review','response','demo','won','disqualified']
  const all = leads.filter(l => LEAD_STAGES.includes(l.stage))

  const sources = [...new Set(all.map(l => l.source).filter(Boolean))].sort()
  const industries = [...new Set(all.map(l => l.industry).filter(Boolean))].sort()
  const intents = ['high','medium','low']

  const filtered = all
    .filter(l => {
      if (search && !`${l.name} ${l.company} ${l.email} ${l.title}`.toLowerCase().includes(search.toLowerCase())) return false
      if (filterGroup !== 'all' && stageGroup(l.stage).label.toLowerCase() !== filterGroup) return false
      if (filterStage !== 'all' && l.stage !== filterStage) return false
      if (filterSource !== 'all' && l.source !== filterSource) return false
      if (filterIndustry !== 'all' && l.industry !== filterIndustry) return false
      if (filterScore === 'high' && (l.score || l.icp || 0) < 70) return false
      if (filterScore === 'medium' && ((l.score || l.icp || 0) < 40 || (l.score || l.icp || 0) >= 70)) return false
      if (filterScore === 'low' && (l.score || l.icp || 0) >= 40) return false
      if (filterIntent !== 'all') {
        const sc = l.score || l.icp || 0
        if (filterIntent === 'high' && sc < 70) return false
        if (filterIntent === 'medium' && (sc < 40 || sc >= 70)) return false
        if (filterIntent === 'low' && sc >= 40) return false
      }
      return true
    })
    .sort((a, b) => {
      if (sortCol === 'score') {
        const av = a.score || a.icp || 0, bv = b.score || b.icp || 0
        return sortAsc ? av - bv : bv - av
      }
      const av = (a[sortCol] || '').toString().toLowerCase()
      const bv = (b[sortCol] || '').toString().toLowerCase()
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av)
    })

  const STAGE_COLORS = {
    icp: { color: '#0EA5E9', bg: '#F0F9FF', label: 'ICP Scoring' },
    qualification: { color: '#F59E0B', bg: '#FFFBEB', label: 'Qualifying' },
    email_review: { color: '#8B5CF6', bg: '#F5F3FF', label: 'Email Review' },
    response: { color: '#6366F1', bg: '#EEF2FF', label: 'Response' },
    demo: { color: '#10B981', bg: '#ECFDF5', label: 'Demo' },
    won: { color: '#10B981', bg: '#ECFDF5', label: 'Won' },
    disqualified: { color: '#9CA3AF', bg: '#F3F4F6', label: 'Disqualified' },
  }

  const GROUP_PILLS = [
    { key: 'all', label: 'All' },
    { key: 'lead', label: 'Lead', color: '#0EA5E9', bg: '#F0F9FF' },
    { key: 'deal', label: 'Deal', color: '#10B981', bg: '#ECFDF5' },
    { key: 'won', label: 'Won', color: '#10B981', bg: '#ECFDF5' },
    { key: 'lost', label: 'Lost', color: '#9CA3AF', bg: '#F3F4F6' },
  ]

  function SortHeader({ col, label }) {
    const active = sortCol === col
    return (
      <div onClick={() => { if (active) setSortAsc(a => !a); else { setSortCol(col); setSortAsc(col !== 'score') } }}
        style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', userSelect: 'none', fontSize: 11, fontWeight: 700, color: active ? '#6366F1' : C.muted, letterSpacing: .4, textTransform: 'uppercase' }}>
        {label}
        <span style={{ fontSize: 9, color: active ? '#6366F1' : '#d1d5db' }}>{active ? (sortAsc ? '▲' : '▼') : '⇅'}</span>
      </div>
    )
  }

  const selCount = selIds.size
  function toggleSel(id) { setSelIds(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n }) }
  const hasFilter = search || filterGroup !== 'all' || filterStage !== 'all' || filterScore !== 'all' || filterSource !== 'all' || filterIndustry !== 'all' || filterIntent !== 'all'
  function clearFilters() { setSearch(''); setFilterGroup('all'); setFilterStage('all'); setFilterScore('all'); setFilterSource('all'); setFilterIndustry('all'); setFilterIntent('all') }

  const selStyle = { padding: '7px 11px', borderRadius: 8, border: '1.5px solid #E5E7EB', fontSize: 12.5, color: C.text, outline: 'none', background: '#fff', cursor: 'pointer', transition: 'border-color .15s' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: C.bg }}>

      {/* ── Single unified toolbar ─────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '10px 28px 11px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>

          {/* Stage pills */}
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            {GROUP_PILLS.map(p => {
              const isAct = filterGroup === p.key
              const cnt = p.key === 'all' ? all.length : all.filter(l => stageGroup(l.stage).label.toLowerCase() === p.key).length
              return (
                <button key={p.key} onClick={() => setFilterGroup(p.key)}
                  style={{ padding: '5px 12px', borderRadius: 20, border: `1.5px solid ${isAct ? (p.color||'#6366F1') : '#E5E7EB'}`, background: isAct ? (p.bg||'#EEF2FF') : 'transparent', color: isAct ? (p.color||'#6366F1') : C.muted, fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all .12s' }}>
                  {p.label}
                  <span style={{ marginLeft: 5, fontSize: 11, background: isAct ? (p.color||'#6366F1')+'20' : '#F3F4F6', color: isAct ? (p.color||'#6366F1') : C.light, padding: '1px 5px', borderRadius: 6 }}>{cnt}</span>
                </button>
              )
            })}
          </div>

          <div style={{ width: 1, height: 20, background: '#E5E7EB', flexShrink: 0, margin: '0 2px' }} />

          {/* Search */}
          <div style={{ position: 'relative', minWidth: 180, maxWidth: 240 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: C.light, fontSize: 14, pointerEvents: 'none' }}>⌕</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…"
              style={{ width: '100%', padding: '6px 10px 6px 30px', borderRadius: 8, border: '1.5px solid #E5E7EB', fontSize: 13, outline: 'none', boxSizing: 'border-box', background: '#F7F8FA', transition: 'all .15s' }}
              onFocus={e => { e.target.style.borderColor='#6366F1'; e.target.style.boxShadow='0 0 0 3px rgba(99,102,241,.1)'; e.target.style.background='#fff' }}
              onBlur={e => { e.target.style.borderColor='#E5E7EB'; e.target.style.boxShadow='none'; e.target.style.background='#F7F8FA' }} />
          </div>

          <select value={filterStage} onChange={e => setFilterStage(e.target.value)} style={selStyle}>
            <option value="all">Stage</option>
            {LEAD_STAGES.map(s => <option key={s} value={s}>{STAGE_COLORS[s]?.label || s}</option>)}
          </select>
          <select value={filterScore} onChange={e => setFilterScore(e.target.value)} style={selStyle}>
            <option value="all">ICP Score</option>
            <option value="high">High ≥70</option>
            <option value="medium">Medium 40–69</option>
            <option value="low">Low &lt;40</option>
          </select>
          {sources.length > 0 && (
            <select value={filterSource} onChange={e => setFilterSource(e.target.value)} style={selStyle}>
              <option value="all">Source</option>
              {sources.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
          {industries.length > 0 && (
            <select value={filterIndustry} onChange={e => setFilterIndustry(e.target.value)} style={selStyle}>
              <option value="all">Industry</option>
              {industries.map(ind => <option key={ind} value={ind}>{ind}</option>)}
            </select>
          )}

          {hasFilter && (
            <button onClick={clearFilters} style={{ padding: '5px 11px', borderRadius: 8, border: '1.5px solid #FECACA', background: '#FEF2F2', fontSize: 12, color: C.red, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>✕ Clear</button>
          )}

          <div style={{ flex: 1 }} />

          {selCount > 0 && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
              <span style={{ fontSize: 12, color: C.primary, fontWeight: 700 }}>{selCount} selected</span>
              <Btn size="sm" variant="primary" onClick={() => onRunBatch([...selIds], 'icp_scoring')}>Score ICP</Btn>
              <Btn size="sm" variant="ghost" onClick={() => setSelIds(new Set())}>Clear</Btn>
            </div>
          )}

          <span style={{ fontSize: 12, color: C.light, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {filtered.length !== all.length ? <><strong style={{ color: C.text }}>{filtered.length}</strong> of {all.length}</> : <><strong style={{ color: C.text }}>{all.length}</strong> leads</>}
          </span>

          <div style={{ display: 'flex', gap: 2, background: '#F3F4F6', borderRadius: 8, padding: 3, flexShrink: 0 }}>
            {[{k:'list',i:'☰'},{k:'kanban',i:'⊞'}].map(v => (
              <button key={v.k} onClick={() => setView(v.k)} style={{ padding: '4px 10px', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', border: 'none', transition: 'all .12s', background: view===v.k?'#fff':'transparent', color: view===v.k?'#6366F1':C.muted, boxShadow: view===v.k?'0 1px 3px rgba(0,0,0,.1)':'none' }}>{v.i}</button>
            ))}
          </div>

          <Btn variant="primary" size="sm" onClick={() => setShowAddModal(true)}>+ New Lead</Btn>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {view === 'list' ? (
          <div style={{ background: '#fff', margin: '14px 20px 20px', borderRadius: 14, border: '1px solid #E5E7EB', overflow: 'hidden', boxShadow: C.shadow }}>
            <div style={{ display: 'grid', gridTemplateColumns: '40px 2.2fr 1.8fr 1fr 110px 70px 120px 120px 80px', padding: '9px 16px', background: '#F8F9FB', borderBottom: '1px solid #E5E7EB', alignItems: 'center' }}>
              <div><input type="checkbox" style={{ accentColor: '#6366F1', cursor: 'pointer' }} onChange={e => { if (e.target.checked) setSelIds(new Set(filtered.map(l => l.id))); else setSelIds(new Set()) }} /></div>
              <SortHeader col="name" label="Name" />
              <SortHeader col="company" label="Company" />
              <SortHeader col="title" label="Title" />
              <div style={{ fontSize: 10.5, fontWeight: 700, color: C.light, letterSpacing: .5, textTransform: 'uppercase' }}>Stage</div>
              <SortHeader col="score" label="ICP" />
              <div style={{ fontSize: 10.5, fontWeight: 700, color: C.light, letterSpacing: .5, textTransform: 'uppercase' }}>Group</div>
              <SortHeader col="lastActivity" label="Activity" />
              <div />
            </div>
            {filtered.length === 0 ? <ES icon="◎" message="No leads found" /> : filtered.map((l, i, arr) => {
              const sc = l.score || l.icp || 0
              const stg = STAGE_COLORS[l.stage] || { color: C.muted, bg: '#f3f4f6', label: l.stage }
              const grp = stageGroup(l.stage)
              const isSel = selIds.has(l.id)
              return (
                <div key={l.id} onClick={() => setDetailLead(l)} style={{
                  display: 'grid', gridTemplateColumns: '36px 2.2fr 1.8fr 1fr 110px 80px 120px 120px 100px',
                  padding: '12px 16px', alignItems: 'center', gap: 0, cursor: 'pointer',
                  borderBottom: i < arr.length - 1 ? '1px solid #f9f9f9' : 'none',
                  background: isSel ? '#f5f5ff' : 'transparent', transition: 'background .1s',
                }}
                  onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = '#fafafa' }}
                  onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = 'transparent' }}>
                  <div onClick={e => e.stopPropagation()}>
                    <input type="checkbox" checked={isSel} onChange={() => toggleSel(l.id)} style={{ cursor: 'pointer' }} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px' }}>
                    <Av name={l.name} size={30} />
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: '#6366F1' }}>{l.name}</div>
                      <div style={{ fontSize: 11, color: C.muted }}>{l.email}</div>
                    </div>
                  </div>
                  <div style={{ padding: '0 8px' }}>
                    <div style={{ fontSize: 13, color: C.text, fontWeight: 500 }}>{l.company}</div>
                    <div style={{ fontSize: 11, color: C.muted }}>{l.domain}</div>
                  </div>
                  <div style={{ padding: '0 8px', fontSize: 12.5, color: C.muted }}>{l.title || '—'}</div>
                  <div style={{ padding: '0 8px' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: grp.color, background: grp.bg, padding: '3px 10px', borderRadius: 10 }}>{grp.label}</span>
                  </div>
                  <div style={{ padding: '0 8px' }}>
                    {sc > 0 ? (
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: sc >= 70 ? '#ECFDF5' : sc >= 40 ? '#FFFBEB' : '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ fontSize: 12, fontWeight: 800, color: sc >= 70 ? C.green : sc >= 40 ? C.amber : C.red }}>{sc}</span>
                      </div>
                    ) : <span style={{ fontSize: 12, color: C.light }}>—</span>}
                  </div>
                  <div style={{ padding: '0 8px' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: stg.color, background: stg.bg, padding: '3px 9px', borderRadius: 10 }}>{stg.label}</span>
                  </div>
                  <div style={{ padding: '0 8px', fontSize: 12, color: C.muted }}>{l.lastActivity || '—'}</div>
                  <div style={{ padding: '0 8px', display: 'flex', gap: 4 }}>
                    <Btn size="xs" variant="default" onClick={e => { e.stopPropagation(); setDetailLead(l) }}>Details</Btn>
                    <Btn size="xs" variant="primary" onClick={e => { e.stopPropagation(); onRunBatch([l.id], 'icp_scoring') }}>Score</Btn>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          /* Kanban board view */
          <div style={{ padding: '16px 24px', display: 'flex', gap: 12, overflowX: 'auto', height: '100%', alignItems: 'flex-start' }}>
            {LEAD_STAGES.filter(s => s !== 'disqualified').map(stg => {
              const stgCfg = STAGE_COLORS[stg]
              const stgLeads = filtered.filter(l => l.stage === stg)
              return (
                <div key={stg} style={{ width: 240, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 0 }}>
                  <div style={{ padding: '10px 12px', borderRadius: '10px 10px 0 0', background: stgCfg.bg, borderBottom: `2px solid ${stgCfg.color}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: stgCfg.color }}>{stgCfg.label}</span>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: stgCfg.color, background: stgCfg.color + '25', padding: '2px 8px', borderRadius: 10 }}>{stgLeads.length}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 0', maxHeight: 520, overflowY: 'auto' }}>
                    {stgLeads.length === 0 ? (
                      <div style={{ padding: '16px 12px', textAlign: 'center', fontSize: 12, color: C.light, background: '#fafafa', borderRadius: '0 0 10px 10px' }}>No leads</div>
                    ) : stgLeads.map(l => {
                      const sc = l.score || l.icp || 0
                      return (
                        <div key={l.id} onClick={() => setDetailLead(l)} style={{ background: '#fff', borderRadius: 10, border: '1px solid #eaecf0', padding: '11px 12px', cursor: 'pointer', transition: 'box-shadow .12s' }}
                          onMouseEnter={e => e.currentTarget.style.boxShadow = '0 2px 8px #00000012'}
                          onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                            <Av name={l.name} size={26} />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.name}</div>
                              <div style={{ fontSize: 11, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.company}</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: 11, color: C.muted }}>{l.title?.slice(0, 22) || '—'}</span>
                            {sc > 0 && <span style={{ fontSize: 12, fontWeight: 700, color: sc >= 70 ? C.green : sc >= 40 ? C.amber : C.red }}>ICP {sc}</span>}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
