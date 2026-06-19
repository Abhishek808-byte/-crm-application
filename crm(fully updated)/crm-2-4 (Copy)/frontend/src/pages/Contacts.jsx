import { useState, useEffect, useRef, useCallback } from 'react'
import * as d3 from 'd3'
import {
  Search, Building2, UserPlus, MoreHorizontal, User, Check,
  SlidersHorizontal, X, Edit, Trash2, Eye, HelpCircle, Package, Send, Sparkles, Activity,
  Briefcase, GitBranch, Target, Globe, Clock, ArrowUpDown, ArrowUp, ArrowDown, Mail,
  List, LayoutGrid, Network, Filter
} from 'lucide-react'
import { C, SC, API_BASE } from '../lib/constants'
import { stageGroup } from '../lib/utils'
import { Btn, Av, ES } from '../components/common/Atoms'
import Modal from '../components/common/Modal'
import { ContactGraphView } from '../components/contacts/ContactGraphView'

// ─── ContactPage — unified Contact hub ───────────────────────────────────────
export default function ContactPage({
  leads, onSelect, onAction, onUpdate, onToggleSel, execState, onRunBatch, setActionModal,
  products, setProducts, onOpenAccount360, onAdd, onOpenProfile, onDelete,
  view, setView, initialGraphLeadId, setInitialGraphLeadId
}) {
  const shared = {
    leads, onSelect: onOpenProfile, onAction, onUpdate, onToggleSel, execState, onRunBatch, setActionModal,
    products, setProducts, onOpenAccount360, onAdd, onOpenProfile, onDelete,
    view, setView, initialGraphLeadId, setInitialGraphLeadId
  }
  return <ContactsPage {...shared} />
}

// ─── ContactGraphView — Simple Static D3 Graph ───────────────────────────────
function LegacyContactGraphView({ leads }) {
  const svgRef = useRef(null)
  const containerRef = useRef(null)
  const zoomBehaviorRef = useRef(null)
  const currentTransformRef = useRef(null)
  const [graphData, setGraphData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [viewMode, setViewMode] = useState('overview')
  const [activeStageId, setActiveStageId] = useState(null)
  const [selectedNode, setSelectedNode] = useState(null)
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, node: null })
  const [dimensions, setDimensions] = useState({ width: 900, height: 560 })

  // ── Fetch graph data from backend ───────────────────────────────────────────
  useEffect(() => {
    fetch(`${API_BASE}/graph`)
      .then(r => { if (!r.ok) throw new Error('Failed to load graph data'); return r.json() })
      .then(data => {
        if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.links)) throw new Error('Invalid graph data format')
        setGraphData(data)
        setLoading(false)
      })
      .catch(err => { setError(err.message); setLoading(false) })
  }, [])

  // ── Resize observer ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      if (width > 0 && height > 0) setDimensions({ width, height })
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  // ── Back to overview ─────────────────────────────────────────────────────────
  const handleBack = useCallback(() => {
    currentTransformRef.current = null
    setActiveStageId(null)
    setViewMode('overview')
    setSelectedNode(null)
    setTooltip(t => ({ ...t, visible: false }))
  }, [])

  // ── D3 static graph (pre-computed positions, no animation) ──────────────────
  useEffect(() => {
    if (!graphData || !svgRef.current || dimensions.width < 1) return
    const { width, height } = dimensions
    const allNodes = graphData.nodes
    const allLinks = graphData.links

    setTooltip(t => ({ ...t, visible: false }))

    // ── Filter visible nodes/links by view mode ───────────────────────────────
    let visNodes, visLinks
    if (viewMode === 'overview') {
      visNodes = allNodes.filter(n => n.level === 1 || n.level === 2)
      visLinks = allLinks.filter(l => l.tier === 1)
    } else {
      const stageNode = allNodes.find(n => n.id === activeStageId)
      const contacts  = allNodes.filter(n => n.level === 3 && allLinks.some(l => {
        const s = typeof l.source === 'object' ? l.source.id : l.source
        const t = typeof l.target === 'object' ? l.target.id : l.target
        return s === activeStageId && t === n.id && l.tier === 2
      }))
      visNodes = stageNode ? [stageNode, ...contacts] : []
      visLinks = allLinks.filter(l => {
        const s = typeof l.source === 'object' ? l.source.id : l.source
        const t = typeof l.target === 'object' ? l.target.id : l.target
        return (s === activeStageId || t === activeStageId) && l.tier === 2
      })
    }

    const nodes = visNodes.map(n => ({ ...n }))
    const links = visLinks.map(l => ({ ...l }))

    const R = n => n.type === 'owner' ? 42 : n.type === 'stage' ? 30 : 18
    const nodeColor = n => n.type === 'owner' ? '#1e293b' : (n.fillColor || '#6366F1')

    // ── Pre-compute stable layout via D3 sim ticks (no animation) ────────────
    const sim = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id(d => d.id)
        .distance(d => {
          const sn = nodes.find(n => n.id === (d.source?.id || d.source))
          const tn = nodes.find(n => n.id === (d.target?.id || d.target))
          return ((sn ? R(sn) : 20) + (tn ? R(tn) : 20)) * (viewMode === 'overview' ? 4 : 4.5)
        }).strength(0.6))
      .force('charge', d3.forceManyBody().strength(n =>
        n.type === 'owner' ? -1200 : n.type === 'stage' ? -600 : -260
      ))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(n => R(n) + 22).strength(0.9))
      .stop()

    // Run ticks synchronously — gives us stable positions with no animation
    for (let i = 0; i < 300; i++) sim.tick()

    // ── Auto-fit to bounding box ──────────────────────────────────────────────
    const pad = 60
    const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y)
    const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad
    const y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad
    const fitScale = Math.min(width / (x1 - x0), height / (y1 - y0), 1.1)
    const fitTx = (width  - fitScale * (x0 + x1)) / 2
    const fitTy = (height - fitScale * (y0 + y1)) / 2

    // ── SVG setup ─────────────────────────────────────────────────────────────
    const svg = d3.select(svgRef.current).attr('width', width).attr('height', height)

    if (!zoomBehaviorRef.current) {
      const z = d3.zoom().scaleExtent([0.2, 4])
        .on('zoom', e => svg.select('g.graph-root').attr('transform', e.transform))
      zoomBehaviorRef.current = z
      svg.call(z).on('dblclick.zoom', null)
    }

    svg.selectAll('defs, g.graph-root').remove()

    // Root group — apply fit transform immediately
    const g = svg.append('g').attr('class', 'graph-root')
      .attr('transform', `translate(${fitTx},${fitTy}) scale(${fitScale})`)

    // Sync zoom state so user can pan from the fitted position
    svg.call(zoomBehaviorRef.current.transform,
      d3.zoomIdentity.translate(fitTx, fitTy).scale(fitScale))

    // Click on background to go back
    g.append('rect')
      .attr('x', -width * 8).attr('y', -height * 8)
      .attr('width', width * 16).attr('height', height * 16)
      .attr('fill', 'transparent')
      .on('click', () => {
        if (viewMode === 'detail') {
          setActiveStageId(null); setViewMode('overview'); setSelectedNode(null)
        }
      })

    // ── Links ─────────────────────────────────────────────────────────────────
    const linkG = g.append('g')
    const linkSel = linkG.selectAll('line').data(links).join('line')
      .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x).attr('y2', d => d.target.y)
      .attr('stroke', l => {
        const tn = nodes.find(n => n.id === (l.target?.id || l.target))
        return (tn?.fillColor || '#818cf8') + '80'
      })
      .attr('stroke-width', l => l.tier === 1 ? 1.5 : 1)
      .attr('stroke-linecap', 'round')
      .attr('stroke-dasharray', l => l.tier === 2 ? '4,3' : 'none')

    // ── Node groups ───────────────────────────────────────────────────────────
    const nodeG = g.append('g')
    const nodeSel = nodeG.selectAll('g.node-group').data(nodes, d => d.id).join('g')
      .attr('class', 'node-group')
      .attr('transform', d => `translate(${d.x},${d.y})`)
      .style('cursor', 'pointer')

    // Circle
    nodeSel.append('circle').attr('class', 'main-circle')
      .attr('r', d => R(d))
      .attr('fill', d => nodeColor(d))
      .attr('stroke', '#fff')
      .attr('stroke-width', d => d.type === 'owner' ? 2.5 : d.type === 'stage' ? 2 : 1.5)

    // Root icon
    nodeSel.filter(d => d.type === 'owner').append('text')
      .attr('text-anchor', 'middle').attr('dominant-baseline', 'central')
      .attr('font-size', 18).attr('fill', '#fff').attr('pointer-events', 'none').text('L')

    // Stage: count label
    nodeSel.filter(d => d.type === 'stage').append('text')
      .attr('text-anchor', 'middle').attr('y', -4)
      .attr('font-size', 15).attr('font-weight', '700').attr('fill', '#fff').attr('pointer-events', 'none')
      .text(d => d.contactCount || '')
    nodeSel.filter(d => d.type === 'stage').append('text')
      .attr('text-anchor', 'middle').attr('y', 9)
      .attr('font-size', 7).attr('fill', 'rgba(255,255,255,0.75)').attr('pointer-events', 'none')
      .text('leads')

    // Contact: initials
    nodeSel.filter(d => d.type === 'crm_contact').append('text')
      .attr('text-anchor', 'middle').attr('dominant-baseline', 'central')
      .attr('font-size', 8).attr('font-weight', '700').attr('fill', '#fff').attr('pointer-events', 'none')
      .text(d => {
        const p = (d.fullName || '').split(' ')
        return p.length >= 2 ? (p[0][0] + p[p.length-1][0]).toUpperCase() : (p[0]||'?').slice(0,2).toUpperCase()
      })

    // Score badge
    nodeSel.filter(d => d.type === 'crm_contact' && d.details?.score > 0).append('circle')
      .attr('r', 7).attr('cx', d => R(d) * 0.7).attr('cy', d => -R(d) * 0.7)
      .attr('fill', d => (d.details?.score||0) >= 85 ? '#10B981' : (d.details?.score||0) >= 70 ? '#F59E0B' : '#EF4444')
      .attr('stroke', '#fff').attr('stroke-width', 1.2)
    nodeSel.filter(d => d.type === 'crm_contact' && d.details?.score > 0).append('text')
      .attr('x', d => R(d) * 0.7).attr('y', d => -R(d) * 0.7 + 3)
      .attr('text-anchor', 'middle').attr('font-size', 6).attr('font-weight', '800')
      .attr('fill', '#fff').attr('pointer-events', 'none')
      .text(d => d.details?.score)

    // Labels
    nodeSel.append('text').attr('class', 'node-label')
      .attr('text-anchor', 'middle')
      .attr('y', d => R(d) + (d.type === 'owner' ? 14 : d.type === 'stage' ? 13 : 12))
      .attr('font-size', d => d.type === 'owner' ? 11 : d.type === 'stage' ? 10 : 9)
      .attr('font-weight', d => d.type === 'stage' ? '700' : '500')
      .attr('fill', '#334155').attr('pointer-events', 'none')
      .text(d => { const l = d.label || d.fullName || ''; return l.length > 14 ? l.slice(0,13)+'…' : l })

    // Company sublabel for contacts
    nodeSel.filter(d => d.type === 'crm_contact' && d.details?.account).append('text')
      .attr('text-anchor', 'middle').attr('y', d => R(d) + 22)
      .attr('font-size', 7.5).attr('fill', '#94a3b8').attr('pointer-events', 'none')
      .text(d => { const a = d.details?.account||''; return a.length > 10 ? a.slice(0,9)+'…' : a })

    // ── Hover highlight (no transitions) ──────────────────────────────────────
    const getConn = id => {
      const s = new Set([id])
      links.forEach(l => {
        const ls = l.source?.id || l.source, lt = l.target?.id || l.target
        if (ls === id) s.add(lt)
        if (lt === id) s.add(ls)
      })
      return s
    }

    nodeSel
      .on('mouseover', function(event, d) {
        const conn = getConn(d.id)
        nodeSel.selectAll('.main-circle').attr('opacity', n => conn.has(n.id) ? 1 : 0.2)
        nodeSel.selectAll('.node-label').attr('opacity', n => conn.has(n.id) ? 1 : 0.15)
        linkSel
          .attr('stroke-opacity', l => {
            const ls = l.source?.id||l.source, lt = l.target?.id||l.target
            return (ls === d.id || lt === d.id) ? 1 : 0.08
          })
          .attr('stroke-width', l => {
            const ls = l.source?.id||l.source, lt = l.target?.id||l.target
            return (ls === d.id || lt === d.id) ? 2.5 : 0.8
          })
        d3.select(this).select('.main-circle')
          .attr('stroke', '#1e293b').attr('stroke-width', 3)
        const rect = svgRef.current.getBoundingClientRect()
        setTooltip({ visible: true, x: event.clientX - rect.left, y: event.clientY - rect.top, node: d })
      })
      .on('mousemove', function(event) {
        const rect = svgRef.current.getBoundingClientRect()
        setTooltip(t => ({ ...t, x: event.clientX - rect.left, y: event.clientY - rect.top }))
      })
      .on('mouseout', function(_, d) {
        nodeSel.selectAll('.main-circle').attr('opacity', 1)
        nodeSel.selectAll('.node-label').attr('opacity', 1)
        linkSel
          .attr('stroke-opacity', 1)
          .attr('stroke-width', l => l.tier === 1 ? 1.5 : 1)
        d3.select(this).select('.main-circle')
          .attr('stroke', '#fff')
          .attr('stroke-width', d.type === 'owner' ? 2.5 : d.type === 'stage' ? 2 : 1.5)
        setTooltip(t => ({ ...t, visible: false }))
      })
      .on('click', function(event, d) {
        event.stopPropagation()
        if (d.type === 'stage' && viewMode === 'overview') {
          setActiveStageId(d.id); setViewMode('detail'); setSelectedNode(null)
          setTooltip(t => ({ ...t, visible: false }))
        } else if (d.type === 'crm_contact') {
          setSelectedNode(prev => prev?.id === d.id ? null : d)
        }
      })
  }, [graphData, dimensions, viewMode, activeStageId])

  // ── Derived KPI from leads prop ───────────────────────────────────────────────
  const wonLeads = leads.filter(l => l.stage === 'won')
  const revenue = wonLeads.reduce((s, l) => s + (parseFloat((l.dealValue || '').replace(/[^0-9.]/g, '')) || 0), 0)
  const total = leads.length
  const STAGE_LEGEND = [
    { id: 'stage:won', color: '#1D9E75', label: 'Won' },
    { id: 'stage:demo', color: '#378ADD', label: 'Demo' },
    { id: 'stage:email_review', color: '#EF9F27', label: 'Email Review' },
    { id: 'stage:icp', color: '#7F77DD', label: 'ICP Scored' },
    { id: 'stage:response', color: '#D85A30', label: 'Response' },
    { id: 'stage:qualification', color: '#0EA5E9', label: 'Qualification' },
    { id: 'stage:crm', color: '#5DCAA5', label: 'CRM Only' },
    { id: 'stage:disqualified', color: '#E24B4A', label: 'Disqualified' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#f8fafc', overflow: 'hidden' }}>

      {/* ── KPI strip ── */}
      <div style={{ display: 'flex', gap: 0, padding: '12px 20px', borderBottom: '1px solid rgba(0,0,0,0.07)', flexShrink: 0 }}>
        {[
          { label: 'TOTAL CONTACTS', value: total,        color: '#818cf8', icon: '◉' },
          { label: 'ACTIVE LEADS',   value: leads.filter(l => !['won','disqualified'].includes(l.stage)).length, color: '#38bdf8', icon: '◎' },
          { label: 'WON DEALS',      value: wonLeads.length, color: '#34d399', icon: '★' },
          { label: 'REVENUE',        value: `$${revenue >= 1000 ? (revenue/1000).toFixed(1)+'k' : revenue}`, color: '#fbbf24', icon: '◈' },
        ].map((k, i) => (
          <div key={i} style={{ flex: 1, padding: '6px 16px', borderRight: i < 3 ? '1px solid rgba(0,0,0,0.07)' : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
              <span style={{ fontSize: 12, color: k.color }}>{k.icon}</span>
              <span style={{ fontSize: 9.5, fontWeight: 700, color: 'rgba(71,85,105,0.75)', textTransform: 'uppercase', letterSpacing: .6 }}>{k.label}</span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.color, letterSpacing: -0.5 }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* ── Graph canvas ── */}
      <div ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>

        {loading && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 14 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', border: '3px solid #e2e8f0', borderTop: '3px solid #6366f1' }} />
            <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 500 }}>Loading graph…</span>
          </div>
        )}

        {error && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontSize: 26 }}>⚠️</span>
            <span style={{ fontSize: 13, color: '#ef4444', fontWeight: 600 }}>Failed to load graph</span>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>{error}</span>
          </div>
        )}

        {!loading && !error && (
          <svg ref={svgRef} style={{ width: '100%', height: '100%', display: 'block' }} />
        )}

        {/* ── Back button (detail mode) ── */}
        {!loading && !error && viewMode === 'detail' && (
          <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => { setActiveStageId(null); setViewMode('overview'); setSelectedNode(null) }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, cursor: 'pointer', color: '#334155', fontSize: 11.5, fontWeight: 600, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
              ← Pipeline Overview
            </button>
            {graphData?.nodes?.find(n => n.id === activeStageId) && (() => {
              const info = graphData.nodes.find(n => n.id === activeStageId)
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: '#fff', border: `1px solid ${info.fillColor}44`, borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: info.fillColor }} />
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: info.fillColor }}>{info.label}</span>
                  <span style={{ fontSize: 10.5, color: '#94a3b8' }}>· {info.contactCount} leads</span>
                </div>
              )
            })()}
          </div>
        )}

        {/* ── Drill hint (overview mode) ── */}
        {!loading && !error && viewMode === 'overview' && (
          <div style={{ position: 'absolute', top: 12, left: 12, padding: '6px 11px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <span style={{ fontSize: 10.5, color: '#64748b', fontWeight: 500 }}>Click any stage node to drill into contacts</span>
          </div>
        )}

        {/* ── Stage legend (overview) ── */}
        {!loading && !error && viewMode === 'overview' && (
          <div style={{ position: 'absolute', bottom: 12, left: 12, display: 'flex', flexWrap: 'wrap', gap: '4px 10px', maxWidth: 380, background: '#fff', borderRadius: 8, padding: '7px 11px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            {STAGE_LEGEND.map(l => (
              <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: l.color }} />
                <span style={{ fontSize: 9.5, fontWeight: 500, color: '#475569' }}>{l.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* ── Controls hint ── */}
        {!loading && !error && (
          <div style={{ position: 'absolute', bottom: 12, right: 12, display: 'flex', flexDirection: 'column', gap: 3, background: '#fff', borderRadius: 8, padding: '7px 11px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            {(viewMode === 'overview'
              ? [['Click stage','Drill down'],['Scroll','Zoom'],['Drag','Move / Pan']]
              : [['Click bg / ←','Back to overview'],['Scroll','Zoom'],['Drag','Move / Pan']]
            ).map(([k,v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 14 }}>
                <span style={{ fontSize: 9.5, color: '#64748b', fontWeight: 500 }}>{k}</span>
                <span style={{ fontSize: 9.5, color: '#334155', fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        )}

        {/* ── Tooltip ── */}
        {tooltip.visible && tooltip.node && (
          <NodeTooltip node={tooltip.node} x={tooltip.x} y={tooltip.y} viewMode={viewMode} />
        )}

        {/* ── Contact detail panel ── */}
        {selectedNode && selectedNode.type === 'crm_contact' && (
          <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} />
        )}
      </div>
    </div>
  )
}

// ── Tooltip overlay ───────────────────────────────────────────────────────────
export function NodeTooltip({ node, x, y, viewMode }) {
  const d = node.details || {}
  const sc = d.score || 0
  const tipW = 242
  const left = x + tipW + 14 > window.innerWidth ? x - tipW - 8 : x + 14
  const top  = y + 230 > window.innerHeight ? y - 230 : y + 10

  const tipBg  = 'rgba(255,255,255,0.98)'
  const tipBdr = 'rgba(99,102,241,0.2)'
  const tipShd = '0 8px 30px rgba(0,0,0,0.12)'
  const titleC = '#1e293b'
  const mutedC = 'rgba(71,85,105,0.6)'
  const labelC = 'rgba(71,85,105,0.75)'
  const descC  = 'rgba(51,65,85,0.8)'
  const rowBdr = 'rgba(0,0,0,0.06)'

  return (
    <div style={{ position:'absolute', left, top, zIndex:9999, pointerEvents:'none', background:tipBg, border:`1px solid ${tipBdr}`, borderRadius:12, padding:'12px 14px', width:tipW, boxShadow:tipShd, animation:'fadeInUp .14s ease' }}>
      {node.type === 'owner' && <>
        <div style={{ fontSize:13, fontWeight:700, color:titleC, marginBottom:4 }}>{node.fullName}</div>
        <div style={{ fontSize:9, color:mutedC, marginBottom:9, textTransform:'uppercase', letterSpacing:.5 }}>Pipeline Root</div>
        {d.by_stage && Object.entries(d.by_stage).map(([k,v]) => (
          <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', borderBottom:`1px solid ${rowBdr}` }}>
            <span style={{ fontSize:10, color:labelC }}>{k}</span>
            <span style={{ fontSize:10, fontWeight:700, color:'#818cf8' }}>{v}</span>
          </div>
        ))}
      </>}
      {node.type === 'stage' && <>
        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:7 }}>
          <div style={{ width:10, height:10, borderRadius:'50%', background:node.fillColor, boxShadow:`0 0 7px ${node.fillColor}` }} />
          <span style={{ fontSize:13, fontWeight:700, color:titleC }}>{node.fullName}</span>
        </div>
        <div style={{ fontSize:9, color:mutedC, marginBottom:8, textTransform:'uppercase', letterSpacing:.5 }}>Pipeline Stage</div>
        {d.description && <div style={{ fontSize:10.5, color:descC, marginBottom:8, lineHeight:1.5 }}>{d.description}</div>}
        <div style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', borderBottom:`1px solid ${rowBdr}` }}>
          <span style={{ fontSize:10, color:labelC }}>Total leads</span>
          <span style={{ fontSize:10, fontWeight:700, color:node.fillColor }}>{node.contactCount}</span>
        </div>
      </>}
      {node.type === 'crm_contact' && <>
        <div style={{ fontSize:13, fontWeight:700, color:titleC, marginBottom:2 }}>{node.fullName}</div>
        <div style={{ fontSize:11, color:mutedC, marginBottom:10 }}>{d.title} @ {d.account}</div>
        {sc > 0 && (
          <div style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', borderBottom:`1px solid ${rowBdr}` }}>
            <span style={{ fontSize:10, color:labelC }}>ICP Fit Score</span>
            <span style={{ fontSize:10, fontWeight:700, color:sc >= 70 ? C.green : sc >= 40 ? C.amber : C.red }}>{sc}/100</span>
          </div>
        )}
        {d.industry && (
          <div style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', borderBottom:`1px solid ${rowBdr}` }}>
            <span style={{ fontSize:10, color:labelC }}>Industry</span>
            <span style={{ fontSize:10, fontWeight:600, color:C.text }}>{d.industry}</span>
          </div>
        )}
        {d.employees && (
          <div style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', borderBottom:`1px solid ${rowBdr}` }}>
            <span style={{ fontSize:10, color:labelC }}>Company Size</span>
            <span style={{ fontSize:10, color:C.text }}>{d.employees}</span>
          </div>
        )}
        {d.funding && (
          <div style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', borderBottom:`1px solid ${rowBdr}` }}>
            <span style={{ fontSize:10, color:labelC }}>Funding Stage</span>
            <span style={{ fontSize:10, color:C.text }}>{d.funding}</span>
          </div>
        )}
        {d.intent && (
          <div style={{ display:'flex', justifyContent:'space-between', padding:'3px 0', borderBottom:`1px solid ${rowBdr}` }}>
            <span style={{ fontSize:10, color:labelC }}>Intent Signal</span>
            <span style={{ fontSize:10, fontWeight:600, color:d.intent==='High'||d.intent==='Very High'?C.green:C.muted }}>{d.intent}</span>
          </div>
        )}
      </>}
    </div>
  )
}

// ── Contact Detail Panel ─────────────────────────────────────────────────────
export function NodeDetailPanel({ node, onClose }) {
  const d = node.details || {}
  const sc = d.score || 0
  const isWon = d.stage === 'won'
  const isDisq = d.stage === 'disqualified'
  const [taskDone, setTaskDone] = useState(new Set())
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [showTaskForm, setShowTaskForm] = useState(false)

  const autoTasks = isWon ? [] : [
    { id: 't1', label: `Prepare discovery playbook for ${d.account}` },
    { id: 't2', label: 'Review decision maker linkedin profile' },
    { id: 't3', label: 'Verify budget and technical stack details' }
  ]
  const customTasks = []

  return (
    <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 340, background: '#fff', borderLeft: '1px solid #E5E7EB', boxShadow: '-4px 0 20px rgba(0,0,0,0.06)', zIndex: 100, display: 'flex', flexDirection: 'column', animation: 'slideIn .2s ease-out' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: C.sub, textTransform: 'uppercase', letterSpacing: .6 }}>Contact Profile</span>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: C.muted }}>✕</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Profile Card */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Av name={node.fullName} size={48} />
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{node.fullName}</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{d.title} @ {d.account}</div>
          </div>
        </div>

        {/* Stage & Score pills */}
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1, background: '#F3F0FF', border: '1px solid #DDD6FE', borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#6D28D9', textTransform: 'uppercase', letterSpacing: .4 }}>Stage</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#6D28D9', marginTop: 4 }}>{d.stage?.toUpperCase() || 'CRM'}</div>
          </div>
          {sc > 0 && (
            <div style={{ flex: 1, background: sc >= 70 ? '#ECFDF5' : sc >= 40 ? '#FFFBEB' : '#FEF2F2', border: `1px solid ${sc >= 70 ? '#86EFAC' : sc >= 40 ? '#FDE68A' : '#FCA5A5'}`, borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 9.5, fontWeight: 700, color: sc >= 70 ? C.green : sc >= 40 ? C.amber : C.red, textTransform: 'uppercase', letterSpacing: .4 }}>ICP Score</div>
              <div style={{ fontSize: 13, fontWeight: 800, color: sc >= 70 ? C.green : sc >= 40 ? C.amber : C.red, marginTop: 4 }}>{sc}/100</div>
            </div>
          )}
        </div>

        {/* Quick details */}
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '14px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            { label: 'Email', value: d.email || '—' },
            { label: 'Industry', value: d.industry || '—' },
            { label: 'Employees', value: d.employees || '—' },
            { label: 'Funding', value: d.funding || '—' },
            { label: 'Intent', value: d.intent || '—' },
          ].map(r => (
            <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ color: 'rgba(71,85,105,0.7)' }}>{r.label}</span>
              <span style={{ fontWeight: 600, color: '#334155' }}>{r.value}</span>
            </div>
          ))}
        </div>

        {/* Checklist */}
        <div style={{ background:'#fff', borderRadius:14, border:'1px solid #E5E7EB', overflow:'hidden', boxShadow:C.shadow }}>
          <div style={{ padding:'12px 16px', borderBottom:'1px solid #F3F4F6', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontSize:12.5, fontWeight:700, color:C.sub, letterSpacing:'-.01em' }}>Suggested Next Steps</span>
          </div>
          <div style={{ padding:'10px 16px', display:'flex', flexDirection:'column', gap:4 }}>
            {autoTasks.map((t,i) => {
              const done = taskDone.has(t.id)
              return (
                <div key={t.id||i} style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 0', borderBottom:'1px solid #f9f9f9' }}>
                  <button onClick={() => setTaskDone(s => { const n=new Set(s); n.has(t.id)?n.delete(t.id):n.add(t.id); return n })}
                    style={{ width:18, height:18, borderRadius:'50%', border:`2px solid ${done?'#10B981':'#d1d5db'}`, background:done?'#10B981':'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, cursor:'pointer', padding:0 }}>
                    {done && <span style={{ color:'#fff', fontSize:9, fontWeight:800 }}>✓</span>}
                  </button>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:12.5, color:done?C.muted:C.text, textDecoration:done?'line-through':'none' }}>{t.label}</div>
                  </div>
                </div>
              )
            })}
            {autoTasks.length === 0 && (
              <div style={{ fontSize:12.5, color:C.muted, textAlign:'center', padding:'10px 0' }}>No tasks pending</div>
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
            {uploadedFiles.map((f,i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 10px', borderRadius:8, background:'#f9fafb', border:'1px solid #eaecf0' }}>
                <span style={{ fontSize:16 }}>{f.name.endsWith('.pdf')?'📄':f.name.match(/\.(png|jpg|gif|svg)$/i)?'🖼':'📎'}</span>
                <span style={{ flex:1, fontSize:12.5, color:C.text, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{f.name}</span>
                <span style={{ fontSize:11, color:C.muted }}>{(f.size/1024).toFixed(0)}KB</span>
                <button onClick={() => setUploadedFiles(fs => fs.filter((_,j) => j!==i))} style={{ background:'none', border:'none', cursor:'pointer', color:C.muted, fontSize:14 }}>✕</button>
              </div>
            ))}
            <label style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', borderRadius:9, border:'1.5px dashed #d1d5db', cursor:'pointer', background:'#fafafa', transition:'all .15s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor='#6366F1'; e.currentTarget.style.background='#EEF2FF' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='#d1d5db'; e.currentTarget.style.background='#fafafa' }}>
              <span style={{ fontSize:16 }}>📎</span>
              <span style={{ fontSize:12.5, color:C.muted }}>Upload files</span>
              <input type="file" multiple style={{ display:'none' }} onChange={e => setUploadedFiles(fs => [...fs, ...Array.from(e.target.files)])} />
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Salesforce-style All Records page ────────────────────────────────────────
const VALID_STAGES = new Set(['crm', 'icp', 'qualification', 'email_review', 'response', 'demo', 'won', 'disqualified'])

function mapContact(d) {
  return {
    id: d._id, _mid: d._id,
    leadRef: d.leadRef || '',
    stage: VALID_STAGES.has(d.status) ? d.status : 'crm',
    name: d.name || '', title: d.title || '', company: d.company || '',
    domain: d.domain || (d.company ? d.company.toLowerCase().replace(/\s+/g, '') + '.com' : ''),
    email: d.email || '', phone: d.phone || '', location: d.location || '',
    industry: d.industry || '', source: d.source || '', avatar: d.avatar || '',
    icp: d.score || 0,
    employees: d.employees || '', funding: d.funding || '', intent: d.intent || 'Medium',
    tags: d.tags || [], lastActivity: d.lastActivity || '—',
    demoDate: d.demoDate || '', dealValue: d.dealValue || '',
    closeDate: d.closeDate || '', disqualifyReason: d.disqualifyReason || '',
    notes: d.notes || [], followUps: [],
    icp_txt: d.aiOutputs?.icpText || '',
    news_txt: d.aiOutputs?.newsText || '',
    email_draft_txt: d.aiOutputs?.emailDraftText || '',
    reply: '', selected: false,
    activities: d.activities || [],
    enrichment: d.enrichment || null,
    productInterests: d.productInterests || [],
    decisionMakerType: d.decisionMakerType || 'unknown',
    relationshipTags: d.relationshipTags || [],
    accountId: d.accountId || null,
  }
}

export function ContactsPage({
  leads, onSelect, onAction, onUpdate, onToggleSel, execState, onRunBatch, setActionModal,
  products, setProducts, onOpenAccount360, onAdd, onOpenProfile, onDelete,
  view: viewProp, setView: setViewProp, initialGraphLeadId, setInitialGraphLeadId
}) {
  const [search,         setSearch]         = useState('')
  const [filterGroup,    setFilterGroup]    = useState('all')
  const [filterSource,   setFilterSource]   = useState('all')
  const [filterScore,    setFilterScore]    = useState('all')
  const [filterIndustry, setFilterIndustry] = useState('all')
  const [sortCol,        setSortCol]        = useState('name')
  const [sortAsc,        setSortAsc]        = useState(true)
  const [viewState,      setViewState]      = useState('list')
  const [confirmDelete,  setConfirmDelete]  = useState(null)
  const [dbContacts,     setDbContacts]     = useState(null)
  const [dbLoading,      setDbLoading]      = useState(true)
  const [dbError,        setDbError]        = useState(null)

  const view = viewProp !== undefined ? viewProp : viewState;
  const setView = setViewProp !== undefined ? setViewProp : setViewState;

  useEffect(() => {
    setDbLoading(true)
    fetch(`${API_BASE}/leads/`)
      .then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.json() })
      .then(data => { setDbContacts((Array.isArray(data) ? data : []).map(mapContact)); setDbError(null) })
      .catch(e => setDbError(e.message))
      .finally(() => setDbLoading(false))
  }, [])

  const all = dbContacts !== null ? dbContacts : leads
  const sources  = [...new Set(all.map(l => l.source).filter(Boolean))].sort()
  const inds     = [...new Set(all.map(l => l.industry).filter(Boolean))].sort()

  const GROUP_PILLS = [
    { key: 'all',     label: 'All',     color: '#6B7280', bg: '#F3F4F6' },
    { key: 'contact', label: 'Contacts', color: '#8B5CF6', bg: '#F5F3FF' },
    { key: 'lead',    label: 'Leads',   color: '#0EA5E9', bg: '#F0F9FF' },
    { key: 'deal',    label: 'Deals',   color: '#10B981', bg: '#ECFDF5' },
    { key: 'won',     label: 'Won',     color: '#047857', bg: '#D1FAE5' },
    { key: 'lost',    label: 'Lost',    color: '#9CA3AF', bg: '#F3F4F6' },
  ]

  const filtered = all.filter(l => {
    if (search && !`${l.name} ${l.company} ${l.email} ${l.title}`.toLowerCase().includes(search.toLowerCase())) return false
    const sg = stageGroup(l.stage).label.toLowerCase()
    const fg = filterGroup === 'leads' ? 'lead' : filterGroup === 'contacts' ? 'contact' : filterGroup === 'deals' ? 'deal' : filterGroup
    if (filterGroup !== 'all' && sg !== fg) return false
    if (filterSource !== 'all' && (l.source || '').toLowerCase() !== filterSource.toLowerCase()) return false
    if (filterIndustry !== 'all' && (l.industry || '') !== filterIndustry) return false
    const sc = l.icp || l.score || 0
    if (filterScore === 'high'   && sc < 70) return false
    if (filterScore === 'medium' && (sc < 40 || sc >= 70)) return false
    if (filterScore === 'low'    && sc >= 40) return false
    return true
  }).sort((a, b) => {
    if (sortCol === 'icp') {
      const av = a.icp || a.score || 0, bv = b.icp || b.score || 0
      return sortAsc ? av - bv : bv - av
    }
    const av = (a[sortCol] || '').toString().toLowerCase()
    const bv = (b[sortCol] || '').toString().toLowerCase()
    return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av)
  })

  const hasFilter = search || filterGroup !== 'all' || filterSource !== 'all' || filterScore !== 'all' || filterIndustry !== 'all'
  function clearAll() { setSearch(''); setFilterGroup('all'); setFilterSource('all'); setFilterScore('all'); setFilterIndustry('all') }

  function SortHeader({ col, label, icon: Icon }) {
    const active = sortCol === col
    const SortIcon = active ? (sortAsc ? ArrowUp : ArrowDown) : ArrowUpDown
    return (
      <div onClick={() => { if (active) setSortAsc(a => !a); else { setSortCol(col); setSortAsc(col !== 'icp') } }}
        style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer', userSelect: 'none', fontSize: 10.5, fontWeight: 700, color: active ? '#6366F1' : C.muted, letterSpacing: .5, textTransform: 'uppercase' }}>
        {Icon && <Icon size={12} strokeWidth={2} style={{ flexShrink: 0 }} />}
        {label}
        <SortIcon size={10} strokeWidth={2.5} style={{ opacity: active ? 1 : 0.4, flexShrink: 0 }} />
      </div>
    )
  }

  const selStyle = { padding: '7px 11px', borderRadius: 8, border: '1.5px solid #E5E7EB', fontSize: 12.5, color: C.text, outline: 'none', background: '#fff', cursor: 'pointer', transition: 'border-color .15s' }

  if (view === 'graph') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: C.bg }}>
        <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '10px 24px', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => { setView('list'); setInitialGraphLeadId?.(null); }} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 8, border: '1.5px solid #E5E7EB', background: '#fff', fontSize: 13, fontWeight: 600, color: C.text, cursor: 'pointer' }}>
            ← Back to list
          </button>
          <span style={{ fontSize: 13, color: C.muted }}>Graph View — {all.length} records</span>
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <ContactGraphView
            leads={all}
            initialLeadId={initialGraphLeadId}
            onClose={() => setInitialGraphLeadId?.(null)}
          />
        </div>
      </div>
    )
  }

  const selectedLeads = filtered.filter(l => l.selected)

  const handleBulkDelete = () => {
    if (!window.confirm(`Delete ${selectedLeads.length} selected contact${selectedLeads.length > 1 ? 's' : ''}? This cannot be undone.`)) return
    selectedLeads.forEach(l => onDelete?.(l.id))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: C.bg }}>

      {/* ── Confirm delete modal ─────────────────────────────────────────── */}
      {confirmDelete && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: '28px 32px', width: 360, boxShadow: '0 20px 60px rgba(0,0,0,.2)', textAlign: 'center' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Trash2 size={22} color={C.red} />
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 8 }}>Delete Contact?</div>
            <div style={{ fontSize: 13.5, color: C.muted, marginBottom: 22, lineHeight: 1.55 }}>
              <strong style={{ color: C.text }}>{confirmDelete.name || 'This contact'}</strong> will be permanently deleted. This cannot be undone.
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button
                onClick={() => setConfirmDelete(null)}
                style={{ padding: '8px 20px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', fontSize: 13.5, fontWeight: 600, color: C.sub, cursor: 'pointer' }}>
                Cancel
              </button>
              <button
                onClick={() => { onDelete?.(confirmDelete.id); setConfirmDelete(null) }}
                style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: C.red, fontSize: 13.5, fontWeight: 600, color: '#fff', cursor: 'pointer' }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Page header ─────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '16px 28px 0', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifycontent: 'space-between', marginBottom: 14 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: C.text, letterSpacing: '-.03em', lineHeight: 1.2 }}>Contacts</h1>
            <p style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>
              {all.length} records &mdash;&nbsp;
              {all.filter(l => !l.stage || l.stage === 'crm').length} contacts &middot;&nbsp;
              {all.filter(l => ['icp','qualification'].includes(l.stage)).length} leads &middot;&nbsp;
              {all.filter(l => ['email_review','response','demo'].includes(l.stage)).length} deals
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
            <Btn size="sm" variant="default" onClick={() => setView('graph')}><Network size={13} strokeWidth={2}/> Graph</Btn>
            <Btn variant="primary" size="sm" onClick={() => onAdd?.()}><UserPlus size={13} strokeWidth={2}/> New Contact</Btn>
          </div>
        </div>
      </div>

      {/* ── Toolbar (type filter + search + dropdowns + view toggle) ──────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '9px 28px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>

          {/* Type dropdown */}
          <select value={filterGroup} onChange={e => setFilterGroup(e.target.value)} style={{ ...selStyle, fontWeight: 600, minWidth: 130 }}>
            {GROUP_PILLS.map(p => {
              const count = p.key === 'all' ? all.length : all.filter(l =>
                stageGroup(l.stage).label.toLowerCase() === (p.key === 'leads' ? 'lead' : p.key === 'contacts' ? 'contact' : p.key === 'deals' ? 'deal' : p.key)
              ).length
              return <option key={p.key} value={p.key}>{p.label} ({count})</option>
            })}
          </select>

          {/* Search */}
          <div style={{ position: 'relative', minWidth: 200, maxWidth: 260 }}>
            <Search size={13} color={C.light} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…"
              style={{ width: '100%', padding: '6px 10px 6px 30px', borderRadius: 8, border: '1.5px solid #E5E7EB', fontSize: 13, outline: 'none', boxSizing: 'border-box', background: '#F7F8FA', transition: 'all .15s' }}
              onFocus={e => { e.target.style.borderColor='#6366F1'; e.target.style.boxShadow='0 0 0 3px rgba(99,102,241,.1)'; e.target.style.background='#fff' }}
              onBlur={e => { e.target.style.borderColor='#E5E7EB'; e.target.style.boxShadow='none'; e.target.style.background='#F7F8FA' }} />
          </div>

          {/* Dropdowns */}
          {sources.length > 0 && (
            <select value={filterSource} onChange={e => setFilterSource(e.target.value)} style={selStyle}>
              <option value="all">Source</option>
              {sources.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
          {inds.length > 0 && (
            <select value={filterIndustry} onChange={e => setFilterIndustry(e.target.value)} style={selStyle}>
              <option value="all">Industry</option>
              {inds.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
          <select value={filterScore} onChange={e => setFilterScore(e.target.value)} style={selStyle}>
            <option value="all">ICP Score</option>
            <option value="high">High ≥70</option>
            <option value="medium">Medium 40–69</option>
            <option value="low">Low &lt;40</option>
          </select>

          {hasFilter && (
            <button onClick={clearAll} style={{ padding: '5px 11px', borderRadius: 8, border: '1.5px solid #FECACA', background: '#FEF2F2', fontSize: 12, color: C.red, fontWeight: 600, cursor: 'pointer', transition: 'all .12s', whiteSpace: 'nowrap' }}>✕ Clear</button>
          )}

          <div style={{ flex: 1 }} />

          {/* Result count */}
          <span style={{ fontSize: 12, color: C.light, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {filtered.length !== all.length ? <><strong style={{ color: C.text }}>{filtered.length}</strong> of {all.length}</> : <><strong style={{ color: C.text }}>{all.length}</strong> records</>}
          </span>

          {/* View toggle */}
          <div style={{ display: 'flex', gap: 2, background: '#F3F4F6', borderRadius: 8, padding: 3, flexShrink: 0 }}>
            {[{ key: 'list', Icon: List }, { key: 'cards', Icon: LayoutGrid }].map(v => (
              <button key={v.key} onClick={() => setView(v.key)} style={{
                padding: '5px 10px', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: 'none', transition: 'all .12s',
                background: view === v.key ? '#fff' : 'transparent',
                color: view === v.key ? '#6366F1' : C.muted,
                boxShadow: view === v.key ? '0 1px 3px rgba(0,0,0,.1)' : 'none',
              }}><v.Icon size={14} strokeWidth={2} /></button>
            ))}
          </div>

        </div>
      </div>

      {/* ── Bulk action bar ─────────────────────────────────────────────── */}
      {selectedLeads.length > 0 && (
        <div style={{ background: '#1E293B', padding: '10px 24px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0, animation: 'fadeUp .15s ease' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{selectedLeads.length} selected</span>
          <div style={{ flex: 1 }} />
          <button
            onClick={handleBulkDelete}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
            <Trash2 size={13} /> Delete Selected
          </button>
          <button
            onClick={() => selectedLeads.forEach(l => onToggleSel?.(l.id))}
            style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #475569', background: 'transparent', color: '#CBD5E1', fontSize: 12.5, cursor: 'pointer' }}>
            Clear
          </button>
        </div>
      )}

      {/* ── Content ── */}
      <div style={{ flex: 1, overflowY: 'auto' }}>

        {dbLoading && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '48px 0', color: C.muted, fontSize: 13.5 }}>
            <div style={{ width: 18, height: 18, border: `2.5px solid ${C.border}`, borderTopColor: C.primary, borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            Loading contacts from MongoDB…
          </div>
        )}

        {!dbLoading && dbError && (
          <div style={{ margin: '20px', padding: '14px 18px', borderRadius: 10, background: '#FEF2F2', border: '1px solid #FECACA', color: C.red, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>⚠</span> Could not connect to database: {dbError}
          </div>
        )}

        {!dbLoading && view === 'list' ? (
          <div style={{ background: '#fff', margin: '14px 20px 20px', borderRadius: 14, border: '1px solid #E5E7EB', overflow: 'hidden', boxShadow: C.shadow }}>
            {/* Column headers */}
            <div style={{ display: 'grid', gridTemplateColumns: '40px 2.2fr 1.8fr 1.2fr 110px 70px 100px 120px 96px', padding: '9px 16px', background: '#F8F9FB', borderBottom: '1px solid #E5E7EB', alignItems: 'center' }}>
              <div><input type="checkbox" onChange={() => {}} style={{ accentColor: '#6366F1', cursor: 'pointer' }} /></div>
              <SortHeader col="name"         label="Name"     icon={User} />
              <SortHeader col="company"      label="Company"  icon={Building2} />
              <SortHeader col="title"        label="Title"    icon={Briefcase} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: C.muted, letterSpacing: .5, textTransform: 'uppercase', padding: '0 8px' }}>
                <GitBranch size={12} strokeWidth={2} style={{ flexShrink: 0 }} />Stage
              </div>
              <SortHeader col="icp"          label="ICP"      icon={Target} />
              <SortHeader col="source"       label="Source"   icon={Globe} />
              <SortHeader col="lastActivity" label="Activity" icon={Clock} />
              <div />
            </div>

            {filtered.length === 0 ? <ES icon="◉" message="No records match the current filters" /> : filtered.map((l, i, arr) => {
              const sg = stageGroup(l.stage)
              const sc = l.icp || l.score || 0
              return (
                <div key={l.id} onClick={() => onOpenProfile?.(l)} style={{
                  display: 'grid', gridTemplateColumns: '40px 2.2fr 1.8fr 1.2fr 110px 70px 100px 120px 96px',
                  padding: '12px 16px', alignItems: 'center', cursor: 'pointer',
                  borderBottom: i < arr.length - 1 ? '1px solid #F3F4F6' : 'none',
                  transition: 'background .1s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#F8F9FB' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>

                  <div onClick={e => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center' }}>
                    <input type="checkbox" checked={!!l.selected} onChange={() => onToggleSel?.(l.id)} style={{ cursor: 'pointer', accentColor: '#6366F1' }} />
                  </div>

                  {/* Name + email */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px', minWidth: 0 }}>
                    <Av name={l.name} size={32} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.name}</div>
                      <div style={{ fontSize: 11.5, color: C.light, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>{l.email}</div>
                    </div>
                  </div>

                  {/* Company + industry */}
                  <div style={{ padding: '0 8px', minWidth: 0 }}>
                    <div style={{ fontSize: 13, color: C.sub, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.company}</div>
                    <div style={{ fontSize: 11.5, color: C.light, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>{l.industry || l.domain || '—'}</div>
                  </div>

                  {/* Title */}
                  <div style={{ padding: '0 8px', fontSize: 12.5, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.title || '—'}</div>

                  {/* Stage group pill */}
                  <div style={{ padding: '0 8px' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: sg.color, background: sg.bg, padding: '3px 10px', borderRadius: 20, whiteSpace: 'nowrap', display: 'inline-block', border: `1px solid ${sg.color}25` }}>{sg.label}</span>
                  </div>

                  {/* ICP score */}
                  <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
                    {sc > 0 ? (
                      <span style={{ fontSize: 12, fontWeight: 700, color: sc >= 70 ? C.green : sc >= 40 ? C.amber : C.red, background: sc >= 70 ? '#ECFDF5' : sc >= 40 ? '#FFFBEB' : '#FEF2F2', padding: '2px 7px', borderRadius: 6 }}>{sc}</span>
                    ) : <span style={{ fontSize: 12, color: C.light }}>—</span>}
                  </div>

                  {/* Source */}
                  <div style={{ padding: '0 8px' }}>
                    {l.source
                      ? <span style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', background: '#F3F4F6', padding: '3px 8px', borderRadius: 8, whiteSpace: 'nowrap' }}>{l.source}</span>
                      : <span style={{ fontSize: 12, color: C.light }}>—</span>}
                  </div>

                  {/* Last activity */}
                  <div style={{ padding: '0 8px', fontSize: 12, color: C.muted }}>{l.lastActivity || '—'}</div>

                  {/* Actions */}
                  <div style={{ padding: '0 4px', display: 'flex', alignItems: 'center', gap: 5 }} onClick={e => e.stopPropagation()}>
                    <Btn size="xs" variant="primary" onClick={() => onOpenProfile?.(l)}><Eye size={11} strokeWidth={2}/> Open</Btn>
                    <button
                      title="Delete contact"
                      onClick={() => setConfirmDelete(l)}
                      style={{ padding: '4px 6px', borderRadius: 6, border: '1px solid #FECACA', background: '#FFF5F5', color: C.red, cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'background .12s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#FEE2E2'}
                      onMouseLeave={e => e.currentTarget.style.background = '#FFF5F5'}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

        ) : !dbLoading && (
          /* Cards view */
          <div style={{ padding: '16px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 14 }}>
            {filtered.map(l => {
              const sg = stageGroup(l.stage)
              const sc = l.icp || l.score || 0
              return (
                <div key={l.id} onClick={() => onOpenProfile?.(l)} style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${sg.color}22`, padding: '18px 16px', cursor: 'pointer', transition: 'box-shadow .15s, border-color .15s' }}
                  onMouseEnter={e => { e.currentTarget.style.boxShadow = `0 4px 20px ${sg.color}20`; e.currentTarget.style.borderColor = sg.color + '55' }}
                  onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = sg.color + '22' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <Av name={l.name} size={38} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#6366F1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.name}</div>
                      <div style={{ fontSize: 11.5, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.title}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: C.text, marginBottom: 1 }}>{l.company}</div>
                  <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.email}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: sg.color, background: sg.bg, padding: '3px 10px', borderRadius: 10 }}>{sg.label}</span>
                    {sc > 0 && <span style={{ fontSize: 12, fontWeight: 700, color: sc >= 70 ? C.green : sc >= 40 ? C.amber : C.red }}>ICP {sc}</span>}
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
