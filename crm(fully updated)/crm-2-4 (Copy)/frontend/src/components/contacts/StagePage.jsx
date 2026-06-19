import { useState, useRef, useCallback, Fragment } from 'react'
import { Search, Filter, SlidersHorizontal, MoreHorizontal, Pencil, Trash2, Eye, ChevronLeft, ChevronRight, AlertCircle, Info, Star, Globe, UserPlus, Package, RefreshCw, Send, Clock, FileText, ChevronDown, X, Check, Plus, Target, Zap, TrendingUp, ArrowLeft } from 'lucide-react'
import { C, SC, STAGE_CONFIG, STAGES_ORDER, API_BASE } from '../../lib/constants'
import { Av, Badge, StagePill, Ring, Btn, Inp, Txa, SB, St, PH, ES, DmBadge, ProductChip } from '../common/Atoms'
import Modal from '../common/Modal'
import { nextStage, sourceQualified, leadWithPromptContext, runBackendAgent } from '../../lib/utils'
import { DisqualifyReasonModal, BatchImportControls, QualRateBanner, ReviewerPanel, EmailQualBar, ReplyBadges, NonReplyTracker, EndOfBatchReport, SourceAttributionTable, TemplatePerformancePanel, completenessScore, confidenceLevel, emailQualScore, classifyReply, PAGE_SIZE, DISQ_REASONS, DISCARD_REASONS } from './StageHelpers'

export function StagePage({ stageKey, leads, onSelect, onAction, onUpdate, onToggleSel, execState, onRunBatch, setActionModal, products = [], setProducts, onOpenAccount360 }) {
  const cfg = STAGE_CONFIG[stageKey]
  const [page, setPage] = useState(1)
  const [disqPending, setDisqPending] = useState(null)
  const [flagged, setFlagged] = useState(new Set())
  const [expandedAccounts, setExpandedAccounts] = useState(new Set())
  const [weights, setWeights] = useState({
    industry: 30,
    employees: 25,
    funding: 20,
    intent: 25
  })
  const [emailEdits, setEmailEdits] = useState({})   // { [leadId]: { subject, body } }
  const [expandedEmailId, setExpandedEmailId] = useState(null)
  const handleWeightChange = (key, val) => {
    setWeights(w => ({ ...w, [key]: Number(val) }))
  }
  const stageLeads = leads.filter(l => l.stage === stageKey)
  const sel = stageLeads.filter(l => l.selected)
  const total = stageLeads.length
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const avgIcp = total ? Math.round(stageLeads.reduce((s, l) => s + l.icp, 0) / total) : 0
  const stats = [total, stageLeads.filter(l => l.source === 'visitor.iq').length,
    stageLeads.filter(l => l.icp_txt).length, avgIcp]

  const isIcp = stageKey === 'icp', isEmail = stageKey === 'email_review'
  const isResp = stageKey === 'response', isQual = stageKey === 'qualification'

  const activeSubstep = stageLeads.some(l => execState[l.id]?.running) ? 2
    : stageLeads.some(l => l.icp_txt && l.news_txt) ? 2
      : stageLeads.some(l => l.icp_txt) ? 1 : 0
  const [stepTab, setStepTab] = useState(activeSubstep)

  const needsVerif = isIcp ? stageLeads.filter(l => completenessScore(l) < 40 || flagged.has(l.id)) : []
  const mainLeads = isIcp ? stageLeads.filter(l => !needsVerif.some(n => n.id === l.id)) : stageLeads
  const pageLeads = mainLeads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleCtx(key) {
    const ids = sel.map(l => l.id)
    switch (key) {
      case 'approve': ids.forEach(id => onAction(id, 'approve')); break
      case 'disqualify': case 'discard':
        if (sel.length === 1) setDisqPending({ ids, lead: sel[0], mode: key === 'discard' ? 'discard' : 'disqualify' })
        else ids.forEach(id => onAction(id, 'reject', 'Disqualified via bulk action'))
        break
      case 'sync': case 'score': case 'enrich': case 'icp': case 'context': onRunBatch(ids, 'icp_scoring'); break
      case 'qualify': onRunBatch(ids, 'qualification'); break
      case 'email_agent': onRunBatch(ids, 'email_draft'); break
      case 'signals': onRunBatch(ids, 'news_enrichment'); break
      case 'edit': if (sel[0]) onSelect(sel[0]); break
      case 'followup': setActionModal({ type: 'followup', ids, leads: sel }); break
      case 'reschedule': setActionModal({ type: 'reschedule', ids, leads: sel }); break
      case 'onepager': setActionModal({ type: 'onepager', ids, leads: sel }); break
      case 'flag_low_conf':
        setFlagged(f => { const nf = new Set(f); ids.forEach(id => nf.add(id)); return nf }); break
    }
  }

  // Per-tab grid config (changes for icp/email/response)
  const gridCols = isIcp ? '36px 2fr 1.5fr 100px 130px 90px 1fr'
    : isEmail ? '36px 2fr 1.5fr 100px 110px 1fr'
      : isResp ? '36px 2fr 1.5fr 100px 1fr 130px'
        : '36px 2fr 1.5fr 100px 110px 90px 1fr'
  const colHeaders = isIcp ? ['ACCOUNT', 'CONTACT', 'STARTED', 'COMPLETENESS', 'CONFIDENCE', 'NEXT STEP']
    : isEmail ? ['ACCOUNT', 'CONTACT', 'STARTED', 'PHASE', 'EMAIL QUALITY']
      : isResp ? ['ACCOUNT', 'CONTACT', 'STARTED', 'REPLY SIGNALS', 'NEXT STEP']
        : ['ACCOUNT', 'CONTACT', 'SOURCE', 'PHASE', 'QUALIFIED', 'NEXT STEP']

  const renderRow = (lead, i, arr) => {
    const es = execState[lead.id] || {}
    const running = es.running, done = es.done, review = es.awaitingReview
    const qual = sourceQualified(lead.source)
    const health = lead.icp >= 80 ? { label: 'On track', color: C.green, bg: '#ECFDF5' }
      : lead.icp >= 65 ? { label: 'Review', color: C.amber, bg: '#FFFBEB' } : { label: 'At risk', color: C.red, bg: '#FEF2F2' }
    const nextStep = done ? 'Workflow complete ✓' : review ? 'REVIEW'
      : running ? `Running: ${es.currentStep || '…'}`
        : stageKey === 'crm' ? 'Score ICP →' : isIcp ? 'Qualify →'
          : isQual ? 'Approve & email →' : isEmail ? 'Approve & send →'
            : isResp ? 'Accept → book demo' : 'Mark as won →'
    const comp = completenessScore(lead), conf = confidenceLevel(lead.source), replyC = classifyReply(lead.reply)
    return (
      <div key={lead.id} onClick={() => onSelect(lead)}
        style={{
          display: 'grid', gridTemplateColumns: gridCols, gap: 0, padding: '11px 16px',
          borderBottom: i < arr.length - 1 ? '1px solid #f9f9f9' : 'none',
          cursor: 'pointer', background: lead.selected ? '#f5f5ff' : '#fff', transition: 'background .1s'
        }}>
        <div onClick={e => e.stopPropagation()}>
          <input type="checkbox" checked={!!lead.selected} onChange={() => onToggleSel(lead.id)} style={{ cursor: 'pointer' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px' }}>
          <Av name={lead.company} size={28} />
          <div><div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{lead.company}</div>
            <div style={{ fontSize: 11, color: C.muted }}>{lead.domain}</div></div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px' }}>
          <Av name={lead.name} size={26} />
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:5 }}>
              <span style={{ fontSize: 12.5, fontWeight: 500, color: C.text }}>{lead.name}</span>
              {lead.decisionMakerType && lead.decisionMakerType !== 'unknown' && <DmBadge type={lead.decisionMakerType} size="xs"/>}
            </div>
            <div style={{ fontSize: 11, color: C.muted }}>{lead.title}</div>
          </div>
        </div>
        <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: C.muted }}>{isIcp || isEmail || isResp ? lead.lastActivity : (lead.source || '—')}</span>
        </div>
        {isIcp ? (
          <div style={{ padding: '0 8px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 60, height: 4, background: '#f0f0f0', borderRadius: 2 }}>
                <div style={{ height: '100%', width: `${comp}%`, borderRadius: 2, background: comp >= 60 ? C.green : comp >= 40 ? C.amber : C.red }} />
              </div>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: comp >= 60 ? C.green : comp >= 40 ? C.amber : C.red }}>{comp}%</span>
            </div>
            {comp < 40 && <span style={{ fontSize: 9.5, color: C.red, fontWeight: 600 }}>Incomplete data</span>}
          </div>
        ) : isEmail ? (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}><StagePill stage={lead.stage} /></div>
        ) : isResp ? (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            {replyC ? (<div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {[{ l: replyC.sentiment, c: replyC.color }, { l: replyC.intent, c: C.blue }, { l: replyC.urgency, c: replyC.urgency === 'High' ? C.red : replyC.urgency === 'Low' ? C.muted : C.amber }].map(p => (
                <span key={p.l} style={{ fontSize: 10.5, fontWeight: 600, padding: '2px 7px', borderRadius: 10, background: p.c + '18', color: p.c, whiteSpace: 'nowrap' }}>{p.l}</span>
              ))}</div>) : <span style={{ fontSize: 12, color: C.muted }}>—</span>}
          </div>
        ) : (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}><StagePill stage={lead.stage} /></div>
        )}
        {isIcp ? (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 8, background: conf.color + '18', color: conf.color }}>{conf.label}</span>
          </div>
        ) : isEmail ? (<EmailQualBar lead={lead} />
        ) : isResp ? (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: cfg.color, fontWeight: 500 }}>{replyC?.nextAction || 'Review reply →'}</span>
          </div>
        ) : (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            {running ? (<div style={{ width: 16, height: 16, border: `2px solid ${cfg.color}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />)
              : done ? (<Badge color={C.green} bg="#ECFDF5">DONE ✓</Badge>)
                : review ? (<Badge color={C.amber} bg="#FFFBEB">REVIEW</Badge>)
                  : (<Badge color={qual.color} bg={qual.bg}>{qual.label}</Badge>)}
          </div>
        )}
        {!isEmail && !isResp && (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: done ? C.green : review ? C.amber : cfg.color, fontWeight: 500 }}>{nextStep}</span>
          </div>
        )}
      </div>
    )
  }

  const toggleAccount = company => setExpandedAccounts(s => {
    const ns = new Set(s); ns.has(company) ? ns.delete(company) : ns.add(company); return ns
  })

  const renderContactSubRow = (lead, i, total, isLast) => {
    const es = execState[lead.id] || {}
    const running = es.running, done = es.done, review = es.awaitingReview
    const qual = sourceQualified(lead.source)
    const health = lead.icp >= 80 ? { label: 'On track', color: C.green, bg: '#ECFDF5' }
      : lead.icp >= 65 ? { label: 'Review', color: C.amber, bg: '#FFFBEB' } : { label: 'At risk', color: C.red, bg: '#FEF2F2' }
    const nextStep = done ? 'Workflow complete ✓' : review ? 'REVIEW'
      : running ? `Running: ${es.currentStep || '…'}`
        : stageKey === 'crm' ? 'Score ICP →' : isIcp ? 'Qualify →'
          : isQual ? 'Approve & email →' : isEmail ? 'Approve & send →'
            : isResp ? 'Accept → book demo' : 'Mark as won →'
    const comp = completenessScore(lead), conf = confidenceLevel(lead.source), replyC = classifyReply(lead.reply)
    return (
      <div key={lead.id} onClick={() => onSelect(lead)}
        style={{
          display: 'grid', gridTemplateColumns: gridCols, gap: 0, padding: '9px 16px',
          borderBottom: isLast ? 'none' : '1px solid #f5f5f5',
          cursor: 'pointer', background: lead.selected ? '#f0f4ff' : '#fff',
          transition: 'background .1s', borderLeft: `3px solid ${cfg.color}30`
        }}>
        <div onClick={e => e.stopPropagation()}>
          <input type="checkbox" checked={!!lead.selected} onChange={() => onToggleSel(lead.id)} style={{ cursor: 'pointer' }} />
        </div>
        {/* Col 2: account spacer with tree connector */}
        <div style={{ display: 'flex', alignItems: 'center', padding: '0 8px', paddingLeft: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
            <div style={{ width: 1, height: 8, background: cfg.color + '50' }} />
            <div style={{ width: 12, height: 1, background: cfg.color + '50' }} />
            {!isLast && <div style={{ width: 1, height: 8, background: cfg.color + '50' }} />}
          </div>
        </div>
        {/* Col 3: contact info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '0 8px' }}>
          <Av name={lead.name} size={24} />
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:5 }}>
              <span style={{ fontSize: 12.5, fontWeight: 500, color: C.text }}>{lead.name}</span>
              {lead.decisionMakerType && lead.decisionMakerType !== 'unknown' && <DmBadge type={lead.decisionMakerType} size="xs"/>}
            </div>
            <div style={{ fontSize: 11, color: C.muted }}>{lead.title}</div>
          </div>
        </div>
        {/* Col 4: last activity / source */}
        <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: 11.5, color: C.muted }}>{isIcp || isEmail || isResp ? lead.lastActivity : (lead.source || '—')}</span>
        </div>
        {/* Col 5: phase or stage-specific */}
        {isIcp ? (
          <div style={{ padding: '0 8px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 48, height: 3, background: '#f0f0f0', borderRadius: 2 }}>
                <div style={{ height: '100%', width: `${comp}%`, borderRadius: 2, background: comp >= 60 ? C.green : comp >= 40 ? C.amber : C.red }} />
              </div>
              <span style={{ fontSize: 10, fontWeight: 700, color: comp >= 60 ? C.green : comp >= 40 ? C.amber : C.red }}>{comp}%</span>
            </div>
          </div>
        ) : isResp ? (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            {replyC ? <span style={{ fontSize: 10.5, fontWeight: 600, padding: '2px 7px', borderRadius: 10, background: replyC.color + '18', color: replyC.color }}>{replyC.sentiment}</span> : <span style={{ color: C.muted, fontSize: 12 }}>—</span>}
          </div>
        ) : (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}><StagePill stage={lead.stage} /></div>
        )}
        {/* Col 6: confidence / email quality / source qualification */}
        {isIcp ? (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: conf.color + '18', color: conf.color }}>{conf.label}</span>
          </div>
        ) : isEmail ? (
          <EmailQualBar lead={lead} />
        ) : (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            {running ? <div style={{ width: 14, height: 14, border: `2px solid ${cfg.color}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
              : done ? <Badge color={C.green} bg="#ECFDF5">DONE ✓</Badge>
                : review ? <Badge color={C.amber} bg="#FFFBEB">REVIEW</Badge>
                  : <Badge color={qual.color} bg={qual.bg}>{qual.label}</Badge>}
          </div>
        )}
        {/* Col 7: next step */}
        {!isEmail && !isResp && (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, color: done ? C.green : review ? C.amber : cfg.color, fontWeight: 500 }}>{nextStep}</span>
          </div>
        )}
        {isResp && (
          <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, color: cfg.color, fontWeight: 500 }}>{replyC?.nextAction || 'Review →'}</span>
          </div>
        )}
      </div>
    )
  }

  const TableBlock = ({ rows, subLabel }) => {
    // Group rows by company
    const groups = {}
    rows.forEach(l => { const k = l.company || 'Unknown'; (groups[k] = groups[k] || []).push(l) })
    const groupEntries = Object.entries(groups)
    const allSel = rows.length > 0 && rows.every(l => l.selected)

    return (
      <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, overflow: 'hidden', marginBottom: subLabel ? 16 : 0 }}>
        {subLabel && <div style={{ padding: '8px 16px', background: '#FFFBEB', borderBottom: '1px solid #f0f0f0', fontSize: 11.5, color: C.amber, fontWeight: 600 }}>⚠ {subLabel}</div>}
        {/* Table header */}
        <div style={{ display: 'grid', gridTemplateColumns: gridCols, gap: 0, padding: '10px 16px', borderBottom: '1px solid #f0f0f0', background: '#fafafa' }}>
          <input type="checkbox" checked={allSel}
            onChange={e => rows.forEach(l => { if (l.selected !== e.target.checked) onToggleSel(l.id) })} style={{ cursor: 'pointer' }} />
          {colHeaders.map(h => (
            <div key={h} style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, letterSpacing: .6, padding: '0 8px', display: 'flex', alignItems: 'center' }}>{h}</div>
          ))}
        </div>

        {rows.length === 0 ? <ES icon='📋' message={`No leads in ${cfg.label}`} /> : (
          groupEntries.map(([company, contacts], gi) => {
            const isMulti = contacts.length > 1
            const isExpanded = expandedAccounts.has(company)
            const isLastGroup = gi === groupEntries.length - 1

            if (!isMulti) {
              // Single contact → flat row
              return renderRow(contacts[0], gi, groupEntries.map(([, c]) => c[0]))
            }

            // Multi-contact account → tree row
            const avgIcp = Math.round(contacts.reduce((s, l) => s + (l.icp || 0), 0) / contacts.length)
            const qual = sourceQualified(contacts[0]?.source)
            const allAccSel = contacts.every(l => l.selected), someAccSel = contacts.some(l => l.selected) && !allAccSel
            return (
              <div key={company}>
                {/* Account parent row */}
                <div onClick={() => toggleAccount(company)}
                  style={{
                    display: 'grid', gridTemplateColumns: gridCols, gap: 0, padding: '11px 16px',
                    background: isExpanded ? cfg.bg : '#f7f8fa', cursor: 'pointer',
                    borderBottom: '1px solid #ebebeb', transition: 'background .15s',
                    borderLeft: `3px solid ${isExpanded ? cfg.color : 'transparent'}`
                  }}
                  onDoubleClick={e => { e.stopPropagation(); onOpenAccount360?.({ company, domain:contacts[0]?.domain||'' }) }}>
                  <div onClick={e => e.stopPropagation()}>
                    <input type="checkbox" checked={allAccSel}
                      ref={el => { if (el) el.indeterminate = someAccSel }}
                      onChange={e => contacts.forEach(l => { if (l.selected !== e.target.checked) onToggleSel(l.id) })}
                      style={{ cursor: 'pointer' }} />
                  </div>
                  {/* Account: company + toggle */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px' }}>
                    <span style={{ fontSize: 13, color: isExpanded ? cfg.color : C.muted, flexShrink: 0, transition: 'color .15s' }}>
                      {isExpanded ? '▾' : '▸'}
                    </span>
                    <Av name={company} size={28} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{company}</div>
                      <div style={{ fontSize: 11, color: C.muted }}>{contacts[0]?.domain || ''}</div>
                    </div>
                  </div>
                  {/* Contact count */}
                  <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{
                      fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                      background: cfg.color + '18', color: cfg.color
                    }}>
                      {contacts.length} contacts
                    </span>
                  </div>
                  {/* Source */}
                  <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
                    <span style={{ fontSize: 11.5, color: C.muted }}>{contacts[0]?.source || '—'}</span>
                  </div>
                  {/* Avg ICP phase */}
                  <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
                    <StagePill stage={contacts[0]?.stage} />
                  </div>
                  {!isEmail && !isResp && (
                    <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>
                      {isIcp ? (
                        <span style={{
                          fontSize: 12, fontWeight: 700,
                          color: avgIcp >= 80 ? C.green : avgIcp >= 65 ? C.amber : C.red
                        }}>
                          {avgIcp} avg ICP
                        </span>
                      ) : (
                        <Badge color={qual.color} bg={qual.bg}>{qual.label}</Badge>
                      )}
                    </div>
                  )}
                  {/* Expand hint + 360° button */}
                  <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11.5, color: cfg.color, fontWeight: 500 }}>
                      {isExpanded ? 'Collapse ▲' : 'Expand ▸'}
                    </span>
                    <button onClick={e => { e.stopPropagation(); onOpenAccount360?.({ company, domain: contacts[0]?.domain || '' }) }}
                      style={{ padding:'2px 8px', borderRadius:6, border:`1px solid ${cfg.color}40`,
                        background:cfg.bg, color:cfg.color, fontSize:11, fontWeight:600, cursor:'pointer' }}>
                      ◎ 360°
                    </button>
                  </div>
                </div>

                {/* Expanded contact sub-rows */}
                {isExpanded && (
                  <div style={{ background: cfg.bg + '40' }}>
                    {contacts.map((lead, ci) => renderContactSubRow(lead, ci, contacts.length, ci === contacts.length - 1))}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    )
  }

  const Pagination = () => total > 0 ? (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '10px 16px', background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: '0 0 12px 12px', marginTop: -1
    }}>
      <span style={{ fontSize: 12, color: C.muted }}>{total} leads</span>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <Btn size="xs" variant="default" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</Btn>
        <span style={{ fontSize: 12, color: C.muted }}>{page}/{pages}</span>
        <Btn size="xs" variant="default" onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>Next →</Btn>
      </div>
    </div>
  ) : null

  // ── Per-stage tab content ──────────────────────────────────────────────────
  const renderTabContent = () => {
    // ── CRM: Import | De-duplicate | Enrich | Ready ──
    if (stageKey === 'crm') {
      if (stepTab === 0) return (
        <><BatchImportControls queueTotal={847} released={100} />
          <TableBlock rows={pageLeads} /><Pagination /></>
      )
      if (stepTab === 1) {
        const byCompany = {}
        stageLeads.forEach(l => { const k = l.company.toLowerCase(); (byCompany[k] = byCompany[k] || []).push(l) })
        const groups = Object.values(byCompany).sort((a, b) => b.length - a.length)
        return (
          <SB title="De-duplicate — potential duplicates by company">
            {groups.length === 0 ? <ES message="No leads to de-duplicate" /> : groups.map((grp, gi) => (
              <div key={gi} style={{ marginBottom: 12, borderBottom: '1px solid #f5f5f5', paddingBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Av name={grp[0].company} size={24} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{grp[0].company}</span>
                  {grp.length > 1 && <Badge color={C.amber} bg="#FFFBEB">{grp.length} contacts</Badge>}
                  {grp.length > 1 && <Badge color={C.red} bg="#FEF2F2">Possible duplicates</Badge>}
                </div>
                {grp.map(l => (
                  <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0 6px 32px', cursor: 'pointer' }} onClick={() => onSelect(l)}>
                    <Av name={l.name} size={20} />
                    <div style={{ flex: 1 }}><div style={{ fontSize: 12.5, fontWeight: 500 }}>{l.name}</div><div style={{ fontSize: 11, color: C.muted }}>{l.title} · {l.source}</div></div>
                    <span style={{ fontSize: 11, color: C.muted }}>{l.lastActivity}</span>
                    <Ring score={l.icp} size={32} />
                  </div>
                ))}
              </div>
            ))}
          </SB>
        )
      }
      if (stepTab === 2) {
        const ICP_FIELDS = ['name', 'title', 'company', 'domain', 'email', 'employees', 'funding', 'industry', 'intent']
        return (
          <SB title="Enrichment status — field completeness per lead">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr style={{ borderBottom: '1px solid #f0f0f0' }}>
                <th style={{ padding: '5px 8px', textAlign: 'left', fontSize: 10.5, color: C.muted, fontWeight: 700 }}>Lead</th>
                {ICP_FIELDS.map(f => <th key={f} style={{ padding: '5px 6px', textAlign: 'center', fontSize: 10, color: C.muted, fontWeight: 700, letterSpacing: .3 }}>{f.toUpperCase()}</th>)}
                <th style={{ padding: '5px 8px', textAlign: 'center', fontSize: 10.5, color: C.muted, fontWeight: 700 }}>SCORE</th>
              </tr></thead>
              <tbody>
                {stageLeads.map(l => {
                  const comp = completenessScore(l)
                  return (
                    <tr key={l.id} style={{ borderBottom: '1px solid #f9f9f9', cursor: 'pointer' }} onClick={() => onSelect(l)}>
                      <td style={{ padding: '7px 8px' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 500 }}>{l.name}</div>
                        <div style={{ fontSize: 11, color: C.muted }}>{l.company}</div>
                      </td>
                      {ICP_FIELDS.map(f => (
                        <td key={f} style={{ padding: '7px 6px', textAlign: 'center' }}>
                          {l[f] ? <span style={{ color: C.green, fontSize: 13 }}>✓</span> : <span style={{ color: '#e5e7eb', fontSize: 13 }}>○</span>}
                        </td>
                      ))}
                      <td style={{ padding: '7px 8px', textAlign: 'center' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: comp >= 60 ? C.green : comp >= 40 ? C.amber : C.red }}>{comp}%</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </SB>
        )
      }
      if (stepTab === 3) {
        const isRunAllActive = stageLeads.some(l => execState[l.id]?.running)
        const totalWeight = weights.industry + weights.employees + weights.funding + weights.intent
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Header / Config Panel */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Left Configurator */}
              <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text }}>◎ ICP Scoring Configurator</h3>
                  <Badge color={totalWeight === 100 ? C.green : C.red} bg={totalWeight === 100 ? '#ECFDF5' : '#FEF2F2'}>
                    {totalWeight}% weight
                  </Badge>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {[
                    { k: 'industry', l: 'Industry Relevance', c: C.primary },
                    { k: 'employees', l: 'Company Size (Employees)', c: C.purple },
                    { k: 'funding', l: 'Funding Stage', c: C.cyan },
                    { k: 'intent', l: 'Buyer Intent', c: C.amber }
                  ].map(w => (
                    <div key={w.k} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, color: C.muted }}>
                        <span>{w.l}</span>
                        <span style={{ color: w.c }}>{weights[w.k]}%</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={weights[w.k]}
                          onChange={e => handleWeightChange(w.k, e.target.value)}
                          style={{
                            flex: 1,
                            accentColor: w.c,
                            height: 5,
                            borderRadius: 3,
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {totalWeight !== 100 && (
                    <div style={{ fontSize: 11.5, color: C.red, fontWeight: 500, marginTop: 2, animation: 'fadeUp .2s' }}>
                      ⚠ Critical: Total weight should equal 100% (currently {totalWeight}%). Adjust sliders to balance.
                    </div>
                  )}
                </div>
              </div>

              {/* Right Operation Dashboard */}
              <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,.04)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 12 }}>⚡ Batch Decision Dashboard</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 12px', border: '1px solid #f0f0f0' }}>
                      <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: 'uppercase' }}>Selected Leads</div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: C.text, marginTop: 2 }}>{sel.length} <span style={{ fontSize: 12, color: C.muted, fontWeight: 400 }}>MQLs</span></div>
                    </div>
                    <div style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 12px', border: '1px solid #f0f0f0' }}>
                      <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: 'uppercase' }}>Awaiting Score</div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: C.purple, marginTop: 2 }}>{stageLeads.filter(l => !l.icp_txt).length}</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <Btn
                    variant="primary"
                    disabled={sel.length === 0 || isRunAllActive || totalWeight !== 100}
                    onClick={() => handleCtx('score')}
                    style={{
                      width: '100%',
                      padding: '10px 16px',
                      fontWeight: 700,
                      background: C.primary,
                      borderRadius: 10,
                      boxShadow: '0 4px 10px rgba(99,102,241,.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      height: 44
                    }}
                  >
                    {isRunAllActive ? (
                      <>
                        <span style={{ width: 16, height: 16, border: '2px solid #fff', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                        Evaluating CRM Leads...
                      </>
                    ) : (
                      <>◎ Run Batch ICP Scoring Agent ({sel.length})</>
                    )}
                  </Btn>
                  <p style={{ fontSize: 11, color: C.muted, textAlign: 'center' }}>
                    Runs the B2B ICP Scorer agent on selected accounts using structured criteria.
                  </p>
                </div>
              </div>
            </div>

            {/* Leads scoring queue */}
            <SB title="Leads Ingestion Evaluation Queue">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {stageLeads.map((l, i) => {
                  const comp = completenessScore(l)
                  const es = execState[l.id] || {}
                  const running = es.running
                  const isScored = !!l.score || !!l.icp_txt
                  const score = l.score || (l.icp_txt ? Number(l.icp_txt.match(/SCORE:\s*(\d+)/)?.[1]) : 0) || 0

                  return (
                    <div
                      key={l.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        border: '1px solid #f0f0f0',
                        borderRadius: 10,
                        background: l.selected ? '#f5f5ff' : '#fff',
                        transition: 'all .15s hover',
                        cursor: 'pointer'
                      }}
                      onClick={() => onSelect(l)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }} onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={!!l.selected}
                          onChange={() => onToggleSel(l.id)}
                          style={{ cursor: 'pointer', marginRight: 4 }}
                        />
                        <Av name={l.company} size={32} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: C.text, display: 'flex', alignItems: 'center', gap: 6 }}>
                            {l.company}
                            <span style={{ fontSize: 11, fontWeight: 400, color: C.muted }}>({l.domain})</span>
                          </div>
                          <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>
                            {l.name} · {l.title}
                          </div>
                        </div>
                      </div>

                      {/* Completeness Bar */}
                      <div style={{ width: 130, padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10, fontWeight: 700, color: C.muted }}>
                          <span>Completeness</span>
                          <span style={{ color: comp >= 60 ? C.green : comp >= 40 ? C.amber : C.red }}>{comp}%</span>
                        </div>
                        <div style={{ height: 4, background: '#f0f0f0', borderRadius: 2 }}>
                          <div style={{ height: '100%', width: `${comp}%`, borderRadius: 2, background: comp >= 60 ? C.green : comp >= 40 ? C.amber : C.red }} />
                        </div>
                      </div>

                      {/* ICP Score */}
                      <div style={{ width: 100, padding: '0 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {running ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: C.primary, fontSize: 11, fontWeight: 600 }}>
                            <span style={{ width: 12, height: 12, border: `2px solid ${C.primary}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                            Evaluating...
                          </div>
                        ) : isScored ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Ring score={score} size={36} />
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: score >= 80 ? C.green : score >= 60 ? C.primary : C.amber }}>
                              {score >= 80 ? 'HIGH' : score >= 60 ? 'MID' : 'LOW'}
                            </span>
                          </div>
                        ) : (
                          <span style={{ fontSize: 11.5, color: C.light, fontStyle: 'italic' }}>— Awaiting evaluation</span>
                        )}
                      </div>

                      {/* Action */}
                      <div style={{ width: 110, display: 'flex', justifyContent: 'flex-end' }} onClick={e => e.stopPropagation()}>
                        <Btn
                          variant={isScored ? "default" : "primary"}
                          size="sm"
                          disabled={running}
                          onClick={() => onRunBatch([l.id], 'icp_scoring', { maxSteps: 1 })}
                          style={{ fontSize: 11.5, fontWeight: 600, borderRadius: 8 }}
                        >
                          {running ? 'Scoring...' : isScored ? 'Re-score' : 'Score Now'}
                        </Btn>
                      </div>
                    </div>
                  )
                })}
              </div>
            </SB>
          </div>
        )
      }
      // Tab 4: Ready
      return (
        <><div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 16 }}>
          <St value={stageLeads.filter(l => l.icp >= 80).length} label="High ICP (≥80)" color={C.green} />
          <St value={stageLeads.filter(l => l.icp >= 60 && l.icp < 80).length} label="Medium ICP (60–79)" color={C.amber} />
          <St value={stageLeads.filter(l => l.icp < 60).length} label="Low ICP (<60)" color={C.red} />
        </div>
          <TableBlock rows={[...stageLeads].sort((a, b) => b.icp - a.icp).slice(0, PAGE_SIZE)} /><Pagination /></>
      )
    }

    // ── ICP: Scraped | Signals found | Scored | Reviewed ──
    if (stageKey === 'icp') {
      if (stepTab === 0) return (
        <>{isIcp && needsVerif.length > 0 ? (
          <><TableBlock rows={pageLeads} /><TableBlock rows={needsVerif} subLabel="Needs verification — low completeness or flagged" /></>
        ) : <TableBlock rows={pageLeads} />}<Pagination /></>
      )
      if (stepTab === 1) {
        const withSignals = stageLeads.filter(l => l.news_txt)
        const noSignals = stageLeads.filter(l => !l.news_txt)
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
              <St value={withSignals.length} label="Have signals" color={C.green} />
              <St value={noSignals.length} label="No signals yet" color={C.amber} />
              <St value={stageLeads.length} label="Total in ICP" color={C.primary} />
            </div>
            {withSignals.map(l => (
              <SB key={l.id} title={`${l.name} — ${l.company}`} style={{ cursor: 'pointer' }} action={<Btn size="xs" onClick={() => onSelect(l)}>View →</Btn>}>
                <div style={{ fontSize: 12, color: C.muted, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                  {l.news_txt?.split('\n').slice(0, 4).join('\n') || 'No signals available'}
                </div>
              </SB>
            ))}
            {noSignals.length > 0 && (
              <SB title={`${noSignals.length} leads without signals`} style={{ background: '#FFFBEB' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {noSignals.map(l => (
                    <div key={l.id} onClick={() => onSelect(l)} style={{
                      display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px',
                      background: '#fff', border: '1px solid #f0f0f0', borderRadius: 8, cursor: 'pointer'
                    }}>
                      <Av name={l.name} size={20} /><span style={{ fontSize: 12.5 }}>{l.name}</span>
                      <span style={{ fontSize: 11, color: C.muted }}>· {l.company}</span>
                    </div>
                  ))}
                </div>
              </SB>
            )}
          </div>
        )
      }
      if (stepTab === 2) {
        const buckets = [{ label: 'High (≥80)', min: 80, max: 101, color: C.green }, { label: 'Medium (60–79)', min: 60, max: 80, color: C.amber }, { label: 'Low (<60)', min: 0, max: 60, color: C.red }]
        const sorted = [...stageLeads].sort((a, b) => b.icp - a.icp)
        const parseIcpLines = txt => {
          const line = (label) => { const m = txt?.match(new RegExp(`^${label}:\\s*(.*)$`,'im')); return m?.[1]?.trim()||'' }
          return { fitLevel:line('FIT_LEVEL'), companyFit:line('COMPANY_FIT'), personaFit:line('PERSONA_FIT'), keySignals:line('KEY_SIGNALS'), recommendation:line('RECOMMENDATION') }
        }
        const fitColor = f => f?.includes('HIGH') ? C.green : f?.includes('MEDIUM') ? C.amber : f?.includes('LOW') ? C.red : C.muted
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Distribution bar */}
            <SB title="ICP score distribution">
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                {buckets.map(b => {
                  const n = stageLeads.filter(l => l.icp >= b.min && l.icp < b.max).length
                  return (<div key={b.label} style={{ flex: 1, textAlign: 'center', padding: '10px', background: b.color + '12', borderRadius: 8 }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: b.color }}>{n}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{b.label}</div>
                  </div>)
                })}
              </div>
              <div style={{ height: 8, background: '#f0f0f0', borderRadius: 4, overflow: 'hidden', display: 'flex' }}>
                {buckets.map(b => {
                  const n = stageLeads.filter(l => l.icp >= b.min && l.icp < b.max).length
                  const w = stageLeads.length ? Math.round(n / stageLeads.length * 100) : 0
                  return <div key={b.label} style={{ width: `${w}%`, background: b.color, transition: 'width .4s' }} />
                })}
              </div>
            </SB>
            {/* Per-lead scoring cards */}
            {sorted.map(l => {
              const icp = parseIcpLines(l.icp_txt || l.aiOutputs?.icpText)
              const scoreColor = l.icp >= 80 ? C.green : l.icp >= 60 ? C.amber : C.red
              const signals = (icp.keySignals || '').split(/\n|•/).map(s=>s.replace(/^[•\-\s]+/,'')).filter(Boolean)
              return (
                <div key={l.id} style={{ border:'1px solid #f0f0f0', borderRadius:12, overflow:'hidden', background:'#fff' }}>
                  {/* Card header */}
                  <div style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 16px', borderBottom:'1px solid #f8f8f8', background:'#fafafa' }}>
                    <Av name={l.name} size={38} src={l.avatar||undefined}/>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                        <span style={{ fontSize:14, fontWeight:700, color:C.text }}>{l.name}</span>
                        <DmBadge type={l.decisionMakerType} size="xs"/>
                        {icp.fitLevel && (
                          <span style={{ fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:20,
                            background:fitColor(icp.fitLevel)+'18', color:fitColor(icp.fitLevel) }}>
                            {icp.fitLevel}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>{l.title} · {l.company}</div>
                      {/* product interests chips */}
                      {l.productInterests?.length > 0 && (
                        <div style={{ display:'flex', flexWrap:'wrap', gap:4, marginTop:5 }}>
                          {l.productInterests.map((pi,i) => <ProductChip key={i} interest={pi}/>)}
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign:'center', flexShrink:0 }}>
                      <Ring score={l.icp} size={48}/>
                    </div>
                  </div>
                  {/* Score body — only if icp_txt parsed */}
                  {l.icp_txt ? (
                    <div style={{ padding:'14px 16px', display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                      {icp.companyFit && (
                        <div style={{ background:'#f9fafb', borderRadius:8, padding:'10px 12px' }}>
                          <div style={{ fontSize:10, fontWeight:700, color:C.muted, letterSpacing:.4, marginBottom:4 }}>COMPANY FIT</div>
                          <div style={{ fontSize:12.5, color:C.text, lineHeight:1.5 }}>{icp.companyFit}</div>
                        </div>
                      )}
                      {icp.personaFit && (
                        <div style={{ background:'#f9fafb', borderRadius:8, padding:'10px 12px' }}>
                          <div style={{ fontSize:10, fontWeight:700, color:C.muted, letterSpacing:.4, marginBottom:4 }}>PERSONA FIT</div>
                          <div style={{ fontSize:12.5, color:C.text, lineHeight:1.5 }}>{icp.personaFit}</div>
                        </div>
                      )}
                      {signals.length > 0 && (
                        <div style={{ background:'#f0f9ff', borderRadius:8, padding:'10px 12px', gridColumn:'1/-1' }}>
                          <div style={{ fontSize:10, fontWeight:700, color:C.cyan, letterSpacing:.4, marginBottom:6 }}>KEY SIGNALS</div>
                          <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                            {signals.slice(0,3).map((s,i) => (
                              <div key={i} style={{ display:'flex', gap:6, alignItems:'flex-start' }}>
                                <span style={{ color:scoreColor, fontSize:12, flexShrink:0, marginTop:1 }}>●</span>
                                <span style={{ fontSize:12, color:C.text, lineHeight:1.4 }}>{s}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {icp.recommendation && (
                        <div style={{ background:scoreColor+'10', borderRadius:8, padding:'10px 12px', gridColumn:'1/-1',
                          border:`1px solid ${scoreColor}25` }}>
                          <div style={{ fontSize:10, fontWeight:700, color:scoreColor, letterSpacing:.4, marginBottom:4 }}>RECOMMENDATION</div>
                          <div style={{ fontSize:12.5, color:C.text, fontWeight:500 }}>{icp.recommendation}</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ padding:'12px 16px', fontSize:12, color:C.muted, fontStyle:'italic' }}>No ICP analysis yet — run ICP agent to score this lead</div>
                  )}
                  {/* Card actions */}
                  <div style={{ display:'flex', gap:8, padding:'10px 16px', borderTop:'1px solid #f8f8f8', background:'#fafafa' }}>
                    <Btn size="xs" variant="primary" onClick={() => { onAction(l.id,'qualify'); }}>✓ Qualify</Btn>
                    <Btn size="xs" variant="default" onClick={() => onSelect(l)}>View details →</Btn>
                    <Btn size="xs" variant="ghost" onClick={() => setDisqPending({ ids:[l.id], lead:l, mode:'disqualify' })}>✕ Reject</Btn>
                  </div>
                </div>
              )
            })}
            {sorted.length === 0 && <ES icon="◎" message="No leads scored yet — run the ICP agent"/>}
          </div>
        )
      }
      // Tab 3: Reviewed
      return (
        <><div style={{ padding: '10px 14px', background: cfg.bg, border: `1px solid ${cfg.color}30`, borderRadius: 8, marginBottom: 14, fontSize: 13, color: cfg.color, fontWeight: 500 }}>
          ● Final review — select leads and click "Qualify selected" to advance
        </div>
          <TableBlock rows={pageLeads} /><Pagination /></>
      )
    }

    // ── Qualification: Received | AI reviewed | Decision | Approved ──
    if (stageKey === 'qualification') {
      if (stepTab === 0) return (
        <><QualRateBanner />
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 0 }}><TableBlock rows={pageLeads} /><Pagination /></div>
            <ReviewerPanel />
          </div></>
      )
      if (stepTab === 1) {
        const withAI = stageLeads.filter(l => l.icp_txt), withoutAI = stageLeads.filter(l => !l.icp_txt)
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
              <St value={withAI.length} label="AI reviewed" color={C.green} />
              <St value={withoutAI.length} label="Awaiting AI" color={C.amber} />
              <St value={stageLeads.length} label="Total received" color={C.primary} />
            </div>
            {withAI.map(l => (
              <SB key={l.id} title={`${l.name} · ${l.company}`}
                action={<div style={{ display: 'flex', gap: 6 }}>
                  <Btn size="xs" variant="primary" onClick={() => onAction(l.id, 'approve')}>Approve →</Btn>
                  <Btn size="xs" onClick={() => setDisqPending({ ids: [l.id], lead: l, mode: 'disqualify' })}>Reject</Btn>
                </div>}>
                <div style={{ fontSize: 12, color: C.muted, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                  {l.icp_txt?.split('\n').slice(0, 5).join('\n')}
                </div>
              </SB>
            ))}
          </div>
        )
      }
      if (stepTab === 2) return (
        <><QualRateBanner />
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ padding: '10px 14px', background: '#FEF2F2', border: '1px solid #EF444430', borderRadius: 8, marginBottom: 14, fontSize: 13, color: C.red, fontWeight: 500 }}>
                ● Decision queue — approve to move to outreach, reject to disqualify
              </div>
              <TableBlock rows={pageLeads} /><Pagination />
            </div>
            <ReviewerPanel />
          </div></>
      )
      // Tab 3: Approved
      const approved = leads.filter(l => l.stage === 'email_review')
      return (
        <><div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 16 }}>
          <St value={approved.length} label="Moved to outreach" color={C.green} />
          <St value={stageLeads.length} label="Still in qualification" color={C.amber} />
          <St value={leads.filter(l => l.stage === 'disqualified').length} label="Total rejected" color={C.red} />
        </div>
          <SB title="Leads approved and moved to outreach">
            {approved.length === 0 ? <ES message="No approved leads yet" /> : approved.map((l, i) => (
              <div key={l.id} onClick={() => onSelect(l)} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 0', borderBottom: i < approved.length - 1 ? '1px solid #f5f5f5' : 'none', cursor: 'pointer'
              }}>
                <Av name={l.name} size={32} />
                <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{l.name}</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{l.title} · {l.company}</div></div>
                <StagePill stage={l.stage} /><Ring score={l.icp} size={36} />
              </div>
            ))}
          </SB></>
      )
    }

    // ── Email Review: Drafted | Personalised | Reviewed | Sent ──
    if (stageKey === 'email_review') {
      if (stepTab === 0) return (
        <><TemplatePerformancePanel /><TableBlock rows={pageLeads} /><Pagination /></>
      )
      if (stepTab === 1) {
        const saveEmailEdit = (l) => {
          const edits = emailEdits[l.id] || {}
          const newSubj = edits.subject ?? (l.emailSubject || l.email_draft_txt?.match(/^SUBJECT:\s*(.*)$/im)?.[1]?.trim() || '')
          const newBody = edits.body ?? (l.email_draft_txt?.split('BODY:\n')[1] || l.emailDraft || '')
          const newDraft = newBody ? `SUBJECT: ${newSubj}\nBODY:\n${newBody}` : l.email_draft_txt
          onUpdate({ ...l, emailSubject: newSubj, emailDraft: newBody, email_draft_txt: newDraft })
          if (l._mid) {
            fetch(`${API_BASE}/leads/${l._mid}`, {
              method: 'PATCH', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ aiOutputs: { emailSubject: newSubj, emailDraftText: newBody } })
            }).catch(() => {})
          }
          setEmailEdits(e => ({ ...e, [l.id]: undefined }))
          setExpandedEmailId(null)
        }
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
              <St value={stageLeads.filter(l => emailQualScore(l) >= 75).length} label="High quality (≥75)" color={C.green} />
              <St value={stageLeads.filter(l => emailQualScore(l) >= 50 && emailQualScore(l) < 75).length} label="Medium (50–74)" color={C.amber} />
              <St value={stageLeads.filter(l => emailQualScore(l) < 50).length} label="Low quality (<50)" color={C.red} />
            </div>
            {stageLeads.map(l => {
              const score = emailQualScore(l)
              const rawDraft = l.email_draft_txt || ''
              const isEditing = expandedEmailId === l.id
              const edits = emailEdits[l.id] || {}
              const editSubj = edits.subject ?? (l.emailSubject || rawDraft.match(/^SUBJECT:\s*(.*)$/im)?.[1]?.trim() || '')
              const editBody = edits.body ?? (rawDraft.split('BODY:\n')[1] || l.emailDraft || rawDraft)
              const previewDraft = isEditing ? editBody : rawDraft
              const hasSignal = /saw|congrats|announcement|news|launch/i.test(previewDraft)
              const wc = previewDraft.split(/\s+/).filter(Boolean).length
              return (
                <div key={l.id} style={{ border:'1px solid #f0f0f0', borderRadius:12, overflow:'hidden', background:'#fff' }}>
                  {/* Card header */}
                  <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px', borderBottom:'1px solid #f8f8f8', background:'#fafafa' }}>
                    <Av name={l.name} size={32}/>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13.5, fontWeight:700, color:C.text }}>{l.name}</div>
                      <div style={{ fontSize:11.5, color:C.muted }}>{l.title} · {l.company}</div>
                    </div>
                    <div style={{ display:'flex', gap:6 }}>
                      <Btn size="xs" variant={isEditing?'primary':'default'} onClick={()=>setExpandedEmailId(isEditing?null:l.id)}>
                        {isEditing ? '▲ Collapse' : '✎ Edit draft'}
                      </Btn>
                      <Btn size="xs" variant="default" onClick={()=>onSelect(l)}>Review →</Btn>
                    </div>
                  </div>
                  {/* Quality score bar */}
                  <div style={{ padding:'10px 16px', display:'flex', gap:12, alignItems:'center' }}>
                    <div style={{ flex:1, height:5, background:'#f0f0f0', borderRadius:3 }}>
                      <div style={{ height:'100%', width:`${score}%`, background:score>=75?C.green:score>=50?C.amber:C.red, borderRadius:3 }}/>
                    </div>
                    <span style={{ fontSize:12, fontWeight:700, color:score>=75?C.green:score>=50?C.amber:C.red, flexShrink:0 }}>{score}/100</span>
                  </div>
                  {/* Quality checks */}
                  <div style={{ display:'flex', gap:6, flexWrap:'wrap', padding:'0 16px 10px' }}>
                    {[
                      { l:'Signal used', ok:hasSignal }, { l:'Under 150 words', ok:wc>0&&wc<150 },
                      { l:'Has CTA', ok:/15.min|chat|call|worth/i.test(previewDraft) }, { l:'Not salesy', ok:!/(buy now|limited|discount)/i.test(previewDraft) }
                    ].map(p => (
                      <span key={p.l} style={{ fontSize:11, padding:'2px 7px', borderRadius:4, fontWeight:500,
                        background:p.ok?'#ECFDF5':'#FEF2F2', color:p.ok?C.green:C.red }}>
                        {p.ok?'✓':'✕'} {p.l}
                      </span>
                    ))}
                  </div>
                  {/* Editable fields (expanded) */}
                  {isEditing ? (
                    <div style={{ padding:'12px 16px', borderTop:'1px solid #f0f0f0', display:'flex', flexDirection:'column', gap:10 }}>
                      <div>
                        <label style={{ fontSize:11, fontWeight:700, color:C.muted, letterSpacing:.3, display:'block', marginBottom:4 }}>SUBJECT</label>
                        <input value={editSubj} onChange={e=>setEmailEdits(ed=>({...ed,[l.id]:{...(ed[l.id]||{}),subject:e.target.value}}))}
                          style={{ width:'100%', padding:'8px 10px', border:'1px solid #e5e7eb', borderRadius:8, fontSize:13, outline:'none', fontFamily:'inherit' }}/>
                      </div>
                      <div>
                        <label style={{ fontSize:11, fontWeight:700, color:C.muted, letterSpacing:.3, display:'block', marginBottom:4 }}>BODY</label>
                        <textarea value={editBody} rows={8}
                          onChange={e=>setEmailEdits(ed=>({...ed,[l.id]:{...(ed[l.id]||{}),body:e.target.value}}))}
                          style={{ width:'100%', padding:'8px 10px', border:'1px solid #e5e7eb', borderRadius:8, fontSize:12.5,
                            fontFamily:'inherit', lineHeight:1.6, outline:'none', resize:'vertical' }}/>
                      </div>
                      <div style={{ display:'flex', gap:8 }}>
                        <Btn variant="primary" size="sm" onClick={()=>saveEmailEdit(l)}>Save</Btn>
                        <Btn variant="default" size="sm" onClick={()=>{setEmailEdits(e=>({...e,[l.id]:undefined}));setExpandedEmailId(null)}}>Cancel</Btn>
                      </div>
                    </div>
                  ) : (
                    <div style={{ padding:'8px 16px 14px', fontSize:12, color:C.muted, whiteSpace:'pre-wrap', lineHeight:1.6 }}>
                      {rawDraft.split('\n').slice(0,4).join('\n') || 'No draft yet'}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )
      }
      if (stepTab === 2) return (
        <><TableBlock rows={pageLeads} /><Pagination /></>
      )
      // Tab 3: Sent — mock tracking
      const mockSent = [
        { name: 'Noah Wilson', company: 'Canva', subject: "Canva's enterprise push → one question", openedAt: '10m ago', status: 'Opened' },
        { name: 'Isaac Lee', company: 'Shopify', subject: "Shopify's merchant scale → a thought", openedAt: '—', status: 'Delivered' },
        { name: 'Priya Sharma', company: 'Airtable', subject: "Airtable's enterprise motion → quick thought", openedAt: '2h ago', status: 'Opened' },
      ]
      return (
        <SB title="Sent emails — delivery & open tracking">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr style={{ borderBottom: '1px solid #f0f0f0' }}>
              {['Lead', 'Subject', 'Sent', 'Opened', 'Status'].map(h => (
                <th key={h} style={{ padding: '5px 10px', textAlign: 'left', fontSize: 10.5, color: C.muted, fontWeight: 700, letterSpacing: .3 }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>{mockSent.map((s, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #f9f9f9' }}>
                <td style={{ padding: '8px 10px', fontWeight: 500 }}>{s.name}<div style={{ fontSize: 11, color: C.muted }}>{s.company}</div></td>
                <td style={{ padding: '8px 10px', color: C.muted, fontSize: 12, maxWidth: 200 }}>{s.subject}</td>
                <td style={{ padding: '8px 10px', color: C.muted, fontSize: 12 }}>Today</td>
                <td style={{ padding: '8px 10px', fontSize: 12 }}>{s.openedAt}</td>
                <td style={{ padding: '8px 10px' }}>
                  <Badge color={s.status === 'Opened' ? C.green : C.blue} bg={s.status === 'Opened' ? '#ECFDF5' : '#EEF2FF'}>{s.status}</Badge>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </SB>
      )
    }

    // ── Response: Sent | Opened | Replied | Actioned ──
    if (stageKey === 'response') {
      if (stepTab === 0) return (
        <><NonReplyTracker /><TableBlock rows={pageLeads} /><Pagination /></>
      )
      if (stepTab === 1) {
        const mockOpened = [
          { name: 'Carlos Mendoza', company: 'Typeform', opens: 3, lastOpen: '30m ago', device: 'Desktop' },
          { name: 'Yuki Tanaka', company: 'Pitch', opens: 5, lastOpen: '2h ago', device: 'Mobile' },
          { name: 'Anna Kowalski', company: 'Miro', opens: 2, lastOpen: '45m ago', device: 'Desktop' },
          { name: 'Tom Bradley', company: 'Webflow', opens: 1, lastOpen: '3h ago', device: 'Desktop' },
        ]
        return (
          <><div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 16 }}>
            <St value={mockOpened.length} label="Email opens" color={C.primary} />
            <St value={Math.round(mockOpened.reduce((s, r) => s + r.opens, 0) / mockOpened.length * 10) / 10} label="Avg opens per contact" color={C.blue} />
            <St value={`${Math.round(mockOpened.filter(r => r.opens > 1).length / mockOpened.length * 100)}%`} label="Re-opened rate" color={C.green} />
          </div>
            <SB title="Open activity">
              {mockOpened.map((r, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < mockOpened.length - 1 ? '1px solid #f5f5f5' : 'none' }}>
                  <Av name={r.name} size={32} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{r.name} · {r.company}</div>
                    <div style={{ fontSize: 11, color: C.muted }}>Last opened {r.lastOpen} on {r.device}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {Array.from({ length: Math.min(r.opens, 5) }).map((_, j) => (
                      <span key={j} style={{ width: 8, height: 8, borderRadius: '50%', background: C.primary, display: 'inline-block' }} />
                    ))}
                  </div>
                  <span style={{ fontSize: 11, color: C.muted, minWidth: 40, textAlign: 'right' }}>{r.opens}× opens</span>
                </div>
              ))}
            </SB></>
        )
      }
      if (stepTab === 2) return (
        <><TableBlock rows={pageLeads} /><Pagination /></>
      )
      // Tab 3: Actioned
      return (
        <><div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 16 }}>
          <St value={leads.filter(l => l.stage === 'demo').length} label="Moved to demo" color={C.green} />
          <St value={stageLeads.length} label="Still in response" color={C.amber} />
          <St value={leads.filter(l => l.stage === 'disqualified').length} label="Rejected" color={C.red} />
        </div>
          <SB title="Actioned — moved to demo">
            {leads.filter(l => l.stage === 'demo').map((l, i) => (
              <div key={l.id} onClick={() => onSelect(l)} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 0', borderBottom: i < leads.filter(x => x.stage === 'demo').length - 1 ? '1px solid #f5f5f5' : 'none', cursor: 'pointer'
              }}>
                <Av name={l.name} size={32} />
                <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{l.name}</div>
                  <div style={{ fontSize: 11, color: C.muted }}>{l.title} · {l.company}</div></div>
                {l.demoDate && <span style={{ fontSize: 12, color: C.primary, fontWeight: 500 }}>Demo: {l.demoDate}</span>}
                {l.dealValue && <span style={{ fontSize: 12, color: C.green, fontWeight: 600 }}>{l.dealValue}</span>}
              </div>
            ))}
          </SB></>
      )
    }

    // ── Demo: Booked | Prepped | Held | Follow-up ──
    if (stageKey === 'demo') {
      if (stepTab === 0) return (
        <><EndOfBatchReport /><SourceAttributionTable /><TableBlock rows={pageLeads} /><Pagination /></>
      )
      if (stepTab === 1) {
        const prepChecklist = ['Research attendee LinkedIn profiles', 'Review ICP scoring notes', 'Prepare discovery question deck', 'Test demo environment', 'Prepare competitive battle cards', 'Set up recording (Loom/Zoom)']
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {stageLeads.map(l => (
              <SB key={l.id} title={`${l.name} — ${l.company}`}
                action={<Btn size="xs" variant="primary" onClick={() => onSelect(l)}>View lead →</Btn>}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
                  {l.demoDate && <div style={{ fontSize: 12 }}><span style={{ color: C.muted }}>Demo date: </span><b>{l.demoDate}</b></div>}
                  {l.dealValue && <div style={{ fontSize: 12 }}><span style={{ color: C.muted }}>Deal value: </span><b style={{ color: C.green }}>{l.dealValue}</b></div>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {prepChecklist.map((item, j) => (
                    <label key={j} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input type="checkbox" style={{ accentColor: cfg.color }} />
                      <span style={{ color: C.text }}>{item}</span>
                    </label>
                  ))}
                </div>
              </SB>
            ))}
          </div>
        )
      }
      if (stepTab === 2) {
        const outcomes = ['Won', 'Lost', 'Needs follow-up', 'Rescheduled', 'No-show']
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {stageLeads.map(l => (
              <SB key={l.id} title={`${l.name} — ${l.company}`}
                action={<Btn size="xs" variant="primary" onClick={() => onAction(l.id, 'approve')}>Mark as won →</Btn>}>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, marginBottom: 6, letterSpacing: .4 }}>DEMO OUTCOME</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {outcomes.map(o => (
                      <button key={o} style={{
                        padding: '4px 10px', borderRadius: 6, fontSize: 12,
                        background: o === 'Won' ? cfg.color + '18' : '#f5f5f5',
                        color: o === 'Won' ? cfg.color : C.text, border: '1px solid transparent', cursor: 'pointer', fontWeight: 500
                      }}>
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
                {l.reply && <div style={{ fontSize: 12.5, color: C.muted, fontStyle: 'italic', borderLeft: '3px solid #f0f0f0', paddingLeft: 10 }}>{l.reply}</div>}
              </SB>
            ))}
          </div>
        )
      }
      // Tab 3: Follow-up
      return (
        <><SourceAttributionTable />
          <SB title="Follow-up actions">
            {stageLeads.map((l, i) => (
              <div key={l.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0',
                borderBottom: i < stageLeads.length - 1 ? '1px solid #f5f5f5' : 'none'
              }}>
                <Av name={l.name} size={32} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{l.name} · {l.company}</div>
                  {l.dealValue && <div style={{ fontSize: 11, color: C.green, fontWeight: 600 }}>{l.dealValue}</div>}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Btn size="xs" variant="primary" onClick={() => onAction(l.id, 'approve')}>Won ✓</Btn>
                  <Btn size="xs" onClick={() => setActionModal({ type: 'followup', ids: [l.id], leads: [l] })}>Follow-up</Btn>
                </div>
              </div>
            ))}
          </SB></>
      )
    }

    // Default fallback
    return <><TableBlock rows={pageLeads} /><Pagination /></>
  }

  return (
    <div style={{ padding: '28px', flex: 1, minWidth: 0, overflowY: 'auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.color, display: 'inline-block' }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color, letterSpacing: .5, textTransform: 'uppercase' }}>Stage {cfg.num} · {cfg.group}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: -.3, color: C.text }}>{cfg.label}</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            {cfg.statLabels.map((lb, i) => (
              <div key={lb} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 10, padding: '8px 14px', textAlign: 'center', minWidth: 80 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: cfg.color }}>{stats[i]}</div>
                <div style={{ fontSize: 10, color: C.muted, fontWeight: 600, letterSpacing: .3, marginTop: 1 }}>{lb}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Clickable substep tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.04)' }}>
        {cfg.substeps.map((step, i) => {
          const isActive = i === stepTab, isPast = i < activeSubstep
          return (
            <button key={step} onClick={() => setStepTab(i)}
              style={{
                flex: 1, padding: '13px 16px', textAlign: 'center', cursor: 'pointer',
                border: 'none', outline: 'none',
                borderTop: `3px solid ${isActive ? cfg.color : isPast ? C.green : '#e5e7eb'}`,
                borderRight: i < cfg.substeps.length - 1 ? '1px solid #f0f0f0' : 'none',
                background: isActive ? cfg.bg : isPast ? '#F0FDF4' : '#fff',
                transition: 'all .15s'
              }}>
              <div style={{ fontSize: 12, fontWeight: isActive ? 700 : 500, color: isActive ? cfg.color : isPast ? C.green : '#9CA3AF', letterSpacing: .1 }}>
                {isPast && !isActive ? '✓ ' : isActive ? '● ' : '○ '}{step}
              </div>
              {isActive && <div style={{ width: 24, height: 2, background: cfg.color, borderRadius: 1, margin: '4px auto 0' }} />}
            </button>
          )
        })}
      </div>

      {/* Alert bar */}
      {total > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', background: cfg.bg, border: `1px solid ${cfg.color}30`, borderRadius: 8, marginBottom: 14 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.color, flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: cfg.color, fontWeight: 500 }}>
            <b>{total}</b> {cfg.alertText} — {sel.length > 0 ? `${sel.length} selected` : 'select rows to take action'}
          </span>
        </div>
      )}

      {/* Context action bar */}
      {sel.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, marginBottom: 14, overflowX: 'auto', flexWrap: 'nowrap' }}>
          <span style={{ background: cfg.color, color: '#fff', borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{sel.length}</span>
          <span style={{ color: '#d1d5db', fontSize: 16, flexShrink: 0 }}>|</span>
          {cfg.actions.map(a => (
            <button key={a.key} onClick={() => handleCtx(a.key)}
              style={{
                padding: '5px 12px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 12.5, fontWeight: 500, cursor: 'pointer',
                color: a.key === 'disqualify' || a.key === 'discard' ? C.red : C.text, flexShrink: 0, whiteSpace: 'nowrap'
              }}>
              {a.label}
            </button>
          ))}
          {isIcp && <button onClick={() => handleCtx('flag_low_conf')} style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 12.5, fontWeight: 500, cursor: 'pointer', color: C.amber, flexShrink: 0 }}>⚠ Flag low-confidence</button>}
          <div style={{ flex: 1, minWidth: 8 }} />
          <button onClick={() => stageLeads.forEach(l => l.selected && onToggleSel(l.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: 12, flexShrink: 0 }}>× clear</button>
        </div>
      )}

      {/* Tab content */}
      {renderTabContent()}

      {disqPending && (
        <DisqualifyReasonModal
          lead={disqPending.lead} mode={disqPending.mode}
          onConfirm={reason => { disqPending.ids.forEach(id => onAction(id, 'reject', reason)); setDisqPending(null) }}
          onClose={() => setDisqPending(null)}
        />
      )}
    </div>
  )
}
