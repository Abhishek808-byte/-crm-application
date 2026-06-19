import { useState } from 'react'
import { C, STAGE_CONFIG, API_BASE } from '../../shared/constants'
import { Av, StagePill, Ring, Btn, ES, DmBadge, ProductChip } from '../../shared/components/index'
import { sourceQualified } from '../../shared/utils'

const INTEREST_LEVEL_COLOR = { high: '#10B981', medium: '#6366F1', low: '#9CA3AF' }
const INTEREST_STAGE_ICON  = { aware: '○', interested: '◎', evaluating: '◑', negotiating: '●', closed: '✓', not_interested: '✕' }

export function Account360Panel({ info, leads, products, onClose, onUpdate }) {
  const { company, domain } = info
  const contacts = leads.filter(l => l.company === company)
  const [tab, setTab] = useState('contacts')
  const [expandedContact, setExpandedContact] = useState(null)
  const [contactEmails, setContactEmails] = useState({})   // { [leadId]: Email[] }
  const [loadingEmails, setLoadingEmails] = useState({})
  const [prodTag, setProdTag] = useState({ contactId:null, productId:null, level:'medium', stage:'interested' })
  const [savingInterest, setSavingInterest] = useState(false)
  const [followUpForm, setFollowUpForm] = useState({ contactId:null, date:'', note:'' })

  const pipeline = {}
  contacts.forEach(c => { pipeline[c.stage] = (pipeline[c.stage]||0)+1 })

  const allInterests = contacts.flatMap(c => (c.productInterests||[]).map(pi => ({ ...pi, lead:c })))
  const productMap = allInterests.reduce((m,pi) => {
    const pid = pi.productId?._id || String(pi.productId)
    if (!m[pid]) m[pid] = { product:pi.productId, leads:[], maxLevel:'low' }
    m[pid].leads.push({ lead:pi.lead, level:pi.level, stage:pi.stage })
    if (pi.level === 'high') m[pid].maxLevel = 'high'
    else if (pi.level === 'medium' && m[pid].maxLevel !== 'high') m[pid].maxLevel = 'medium'
    return m
  }, {})

  async function loadEmails(c) {
    if (!c._mid || contactEmails[c.id] !== undefined) return
    setLoadingEmails(s => ({ ...s, [c.id]: true }))
    try {
      const r = await fetch(`${API_BASE}/emails?leadId=${c._mid}`)
      if (r.ok) { const d = await r.json(); setContactEmails(s => ({ ...s, [c.id]: Array.isArray(d) ? d : [] })) }
      else setContactEmails(s => ({ ...s, [c.id]: [] }))
    } catch { setContactEmails(s => ({ ...s, [c.id]: [] })) }
    finally { setLoadingEmails(s => ({ ...s, [c.id]: false })) }
  }

  function toggleContact(c) {
    const next = expandedContact === c.id ? null : c.id
    setExpandedContact(next)
    if (next) loadEmails(c)
  }

  async function tagProductToContact(contactId, productId, level, stage) {
    const contact = contacts.find(c => c.id === contactId)
    if (!contact) return
    setSavingInterest(true)
    try {
      if (contact._mid) {
        await fetch(`${API_BASE}/products/interests`, {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ leadId:contact._mid, productId, level, stage })
        })
      }
      const prod = products.find(p => p._id === productId)
      const updated = { ...contact, productInterests:[...(contact.productInterests||[]), { productId:prod||productId, level, stage }] }
      onUpdate(updated)
    } finally { setSavingInterest(false); setProdTag({ contactId:null, productId:null, level:'medium', stage:'interested' }) }
  }

  const TABS = [
    { key:'contacts', label:`Contacts (${contacts.length})` },
    { key:'products', label:`Products & Services` },
    { key:'pipeline', label:'Pipeline' },
  ]

  return (
    <>
      <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.35)', zIndex:300 }}/>
      <div style={{ position:'fixed', right:0, top:0, bottom:0, width:560, background:'#fff',
        boxShadow:'-4px 0 30px rgba(0,0,0,.15)', zIndex:310, display:'flex', flexDirection:'column',
        animation:'slideIn .2s ease' }}>

        {/* Header */}
        <div style={{ padding:'18px 24px 0', borderBottom:'1px solid #f0f0f0', flexShrink:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:12 }}>
            <div style={{ width:46, height:46, borderRadius:10, background:C.primary+'18',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:18, fontWeight:700, color:C.primary }}>
              {company.slice(0,2).toUpperCase()}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:17, fontWeight:700, color:C.text }}>{company}</div>
              <div style={{ fontSize:12, color:C.muted }}>{domain || 'No domain'}</div>
            </div>
            <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', fontSize:22, color:C.muted }}>×</button>
          </div>
          {/* Quick stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8, paddingBottom:12 }}>
            {[
              { v:contacts.length, l:'Contacts', c:C.primary },
              { v:Object.keys(productMap).length, l:'Products', c:C.green },
              { v:contacts.filter(c=>c.decisionMakerType==='decision_maker').length, l:'Decision Makers', c:C.purple },
              { v:Math.round(contacts.reduce((s,c)=>s+(c.icp||0),0)/(contacts.length||1)), l:'Avg ICP', c:C.blue },
            ].map(({v,l,c}) => (
              <div key={l} style={{ textAlign:'center', padding:'8px', background:'#fafafa', borderRadius:8 }}>
                <div style={{ fontSize:20, fontWeight:700, color:c }}>{v}</div>
                <div style={{ fontSize:10.5, color:C.muted, marginTop:1 }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ display:'flex', borderTop:'1px solid #f0f0f0' }}>
            {TABS.map(t => (
              <button key={t.key} onClick={()=>setTab(t.key)} style={{
                padding:'10px 16px', border:'none', cursor:'pointer', fontSize:12.5,
                fontWeight:tab===t.key?700:400, color:tab===t.key?C.primary:C.muted,
                background:'none', borderBottom:tab===t.key?`2px solid ${C.primary}`:'2px solid transparent'
              }}>{t.label}</button>
            ))}
          </div>
        </div>

        <div style={{ flex:1, overflowY:'auto' }}>

          {/* ── Contacts Tab ── */}
          {tab === 'contacts' && (
            <div style={{ display:'flex', flexDirection:'column' }}>
              {contacts.length === 0 && <ES icon="👥" message="No contacts linked to this account"/>}
              {contacts.map(c => {
                const isExpanded = expandedContact === c.id
                const emails = contactEmails[c.id] || []
                const draftEmail = emails.find(e => e.status === 'draft')
                const sentEmails = emails.filter(e => e.status === 'sent')
                const followUps = c.followUps || []
                const nextFollowUp = followUps.find(f => !f.sent) || followUps[followUps.length-1]
                return (
                  <div key={c.id} style={{ borderBottom:'1px solid #f0f0f0' }}>
                    {/* Contact row — click to expand */}
                    <div onClick={()=>toggleContact(c)} style={{
                      display:'flex', alignItems:'flex-start', gap:12,
                      padding:'14px 24px', cursor:'pointer', background:isExpanded?'#fafbff':'#fff',
                      transition:'background .12s'
                    }}>
                      <Av name={c.name} size={38} src={c.avatar||undefined}/>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:7, flexWrap:'wrap' }}>
                          <span style={{ fontSize:13.5, fontWeight:700, color:C.text }}>{c.name}</span>
                          <DmBadge type={c.decisionMakerType} size="xs"/>
                          <StagePill stage={c.stage}/>
                        </div>
                        <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>{c.title}</div>
                        <div style={{ display:'flex', gap:12, marginTop:4, fontSize:11.5, color:C.light }}>
                          {c.email && <span>✉ {c.email}</span>}
                          {c.phone && <span>📞 {c.phone}</span>}
                        </div>
                        {/* Summary badges — email + followup status */}
                        <div style={{ display:'flex', gap:6, marginTop:6, flexWrap:'wrap' }}>
                          {draftEmail && <span style={{ fontSize:10.5, padding:'2px 7px', borderRadius:10,
                            background:C.amber+'18', color:C.amber, fontWeight:600 }}>✉ Draft ready</span>}
                          {sentEmails.length > 0 && <span style={{ fontSize:10.5, padding:'2px 7px', borderRadius:10,
                            background:C.green+'18', color:C.green, fontWeight:600 }}>{sentEmails.length} sent</span>}
                          {nextFollowUp && <span style={{ fontSize:10.5, padding:'2px 7px', borderRadius:10,
                            background:C.blue+'18', color:C.blue, fontWeight:600 }}>⏰ {nextFollowUp.date||'Follow-up set'}</span>}
                          {c.productInterests?.length > 0 && <span style={{ fontSize:10.5, padding:'2px 7px', borderRadius:10,
                            background:C.purple+'18', color:C.purple, fontWeight:600 }}>{c.productInterests.length} products</span>}
                        </div>
                      </div>
                      <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6 }}>
                        <Ring score={c.icp||0} size={34}/>
                        <span style={{ fontSize:11, color:isExpanded?C.primary:C.muted }}>
                          {isExpanded ? '▲ Less' : '▼ Details'}
                        </span>
                      </div>
                    </div>

                    {/* Expanded contact details */}
                    {isExpanded && (
                      <div style={{ background:'#fafbff', padding:'0 24px 16px', borderTop:'1px solid #f0f0f0' }}>

                        {/* Relationship tags + Product interests */}
                        {(c.relationshipTags?.length > 0 || c.productInterests?.length > 0) && (
                          <div style={{ padding:'10px 0', borderBottom:'1px solid #f0f0f0' }}>
                            {c.relationshipTags?.length > 0 && (
                              <div style={{ display:'flex', flexWrap:'wrap', gap:4, marginBottom:6 }}>
                                {c.relationshipTags.map(t=>(
                                  <span key={t} style={{ fontSize:10.5, padding:'2px 8px', borderRadius:10,
                                    background:'#F3F4F6', color:C.muted, fontWeight:500 }}>{t}</span>
                                ))}
                              </div>
                            )}
                            {c.productInterests?.length > 0 && (
                              <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                                {c.productInterests.map((pi,i)=><ProductChip key={i} interest={pi}/>)}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Emails section */}
                        <div style={{ paddingTop:12 }}>
                          <div style={{ fontSize:11, fontWeight:700, color:C.muted, letterSpacing:.4, marginBottom:8 }}>EMAILS</div>
                          {loadingEmails[c.id] && <div style={{ fontSize:12, color:C.muted }}>Loading emails…</div>}
                          {!loadingEmails[c.id] && emails.length === 0 && !c.email_draft_txt && (
                            <div style={{ fontSize:12, color:C.light, fontStyle:'italic' }}>No emails yet</div>
                          )}
                          {/* Local draft from state */}
                          {c.email_draft_txt && (
                            <div style={{ background:'#FFFBEB', borderRadius:8, padding:'10px 12px', marginBottom:8,
                              border:'1px solid #F59E0B30' }}>
                              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                                <span style={{ fontSize:11, fontWeight:700, color:C.amber }}>AI DRAFT</span>
                                <a href={`mailto:${c.email}`} style={{ fontSize:11, color:C.primary, textDecoration:'none' }}>Send ✉</a>
                              </div>
                              <div style={{ fontSize:12, color:'#92400E', lineHeight:1.5 }}>
                                {c.email_draft_txt.split('\n').slice(0,3).join(' · ').slice(0,120)}…
                              </div>
                            </div>
                          )}
                          {/* Fetched emails */}
                          {emails.map((em,i) => (
                            <div key={em._id||i} style={{ background:'#fff', borderRadius:8, padding:'10px 12px', marginBottom:6,
                              border:`1px solid ${em.status==='sent'?C.green+'30':'#f0f0f0'}` }}>
                              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}>
                                <span style={{ fontSize:11, fontWeight:700,
                                  color:em.status==='sent'?C.green:em.status==='draft'?C.amber:C.muted }}>
                                  {em.status?.toUpperCase()}
                                </span>
                                <span style={{ fontSize:11, color:C.light }}>
                                  {em.sentAt ? new Date(em.sentAt).toLocaleDateString() : em.createdAt ? new Date(em.createdAt).toLocaleDateString() : '—'}
                                </span>
                              </div>
                              {em.subject && <div style={{ fontSize:12.5, fontWeight:600, color:C.text, marginBottom:2 }}>{em.subject}</div>}
                              <div style={{ fontSize:11.5, color:C.muted, lineHeight:1.4 }}>
                                {(em.body||'').slice(0,100)}{em.body?.length > 100 ? '…' : ''}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Follow-ups section */}
                        {(c.followUps?.length > 0 || followUpForm.contactId === c.id) && (
                          <div style={{ paddingTop:10, borderTop:'1px solid #f0f0f0', marginTop:10 }}>
                            <div style={{ fontSize:11, fontWeight:700, color:C.muted, letterSpacing:.4, marginBottom:8 }}>FOLLOW-UPS</div>
                            {(c.followUps||[]).map((fu,i) => (
                              <div key={i} style={{ display:'flex', gap:10, alignItems:'center', padding:'6px 0',
                                borderBottom:'1px solid #f5f5f5', fontSize:12 }}>
                                <span style={{ color:fu.sent?C.green:C.amber, fontSize:14 }}>{fu.sent?'✓':'⏰'}</span>
                                <div style={{ flex:1 }}>
                                  <div style={{ fontWeight:500 }}>{fu.date}</div>
                                  {fu.note && <div style={{ color:C.muted, fontSize:11 }}>{fu.note}</div>}
                                </div>
                                <span style={{ fontSize:11, color:fu.sent?C.green:C.blue, fontWeight:600 }}>
                                  {fu.sent ? 'Done' : 'Pending'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Quick actions */}
                        <div style={{ display:'flex', gap:8, marginTop:12 }}>
                          {c.email && (
                            <a href={`mailto:${c.email}`} style={{
                              padding:'5px 12px', borderRadius:8, border:'1px solid #e5e7eb',
                              background:'#fff', fontSize:11.5, color:C.primary, fontWeight:500,
                              textDecoration:'none', display:'inline-block'
                            }}>✉ Email</a>
                          )}
                          <button onClick={()=>setFollowUpForm(f=>f.contactId===c.id?{contactId:null,date:'',note:''}:{contactId:c.id,date:'',note:''})}
                            style={{ padding:'5px 12px', borderRadius:8, border:'1px solid #e5e7eb',
                              background:'#fff', fontSize:11.5, color:C.blue, fontWeight:500, cursor:'pointer' }}>
                            ⏰ Add follow-up
                          </button>
                          <button onClick={()=>setProdTag(t=>t.contactId===c.id?{contactId:null,productId:null,level:'medium',stage:'interested'}:{contactId:c.id,productId:null,level:'medium',stage:'interested'})}
                            style={{ padding:'5px 12px', borderRadius:8, border:'1px solid #e5e7eb',
                              background:'#fff', fontSize:11.5, color:C.green, fontWeight:500, cursor:'pointer' }}>
                            + Product
                          </button>
                        </div>

                        {/* Follow-up form */}
                        {followUpForm.contactId === c.id && (
                          <div style={{ marginTop:10, padding:'12px', background:'#EFF6FF', borderRadius:8, display:'flex', flexDirection:'column', gap:8 }}>
                            <div style={{ fontSize:11, fontWeight:700, color:C.blue }}>SCHEDULE FOLLOW-UP</div>
                            <input type="date" value={followUpForm.date} onChange={e=>setFollowUpForm(f=>({...f,date:e.target.value}))}
                              style={{ padding:'6px 10px', border:'1px solid #BFDBFE', borderRadius:6, fontSize:12.5, outline:'none' }}/>
                            <input placeholder="Note (optional)" value={followUpForm.note} onChange={e=>setFollowUpForm(f=>({...f,note:e.target.value}))}
                              style={{ padding:'6px 10px', border:'1px solid #BFDBFE', borderRadius:6, fontSize:12.5, outline:'none' }}/>
                            <div style={{ display:'flex', gap:6 }}>
                              <Btn size="xs" variant="blue" onClick={()=>{
                                if (!followUpForm.date) return
                                const fu = { id:Date.now(), date:followUpForm.date, note:followUpForm.note, sent:false }
                                onUpdate({ ...c, followUps:[...(c.followUps||[]), fu] })
                                setFollowUpForm({ contactId:null, date:'', note:'' })
                              }}>Save</Btn>
                              <Btn size="xs" variant="default" onClick={()=>setFollowUpForm({contactId:null,date:'',note:''})}>Cancel</Btn>
                            </div>
                          </div>
                        )}

                        {/* Product tag form */}
                        {prodTag.contactId === c.id && (
                          <div style={{ marginTop:10, padding:'12px', background:'#F0FDF4', borderRadius:8, display:'flex', flexDirection:'column', gap:8 }}>
                            <div style={{ fontSize:11, fontWeight:700, color:C.green }}>TAG A PRODUCT TO {c.name.split(' ')[0].toUpperCase()}</div>
                            <select value={prodTag.productId||''} onChange={e=>setProdTag(t=>({...t,productId:e.target.value}))}
                              style={{ padding:'6px 10px', border:'1px solid #BBF7D0', borderRadius:6, fontSize:12.5, outline:'none' }}>
                              <option value="">Select product…</option>
                              {products.filter(p=>!(c.productInterests||[]).some(pi=>(pi.productId?._id||String(pi.productId))===String(p._id))).map(p=>(
                                <option key={p._id} value={p._id}>{p.name} — {p.category}</option>
                              ))}
                            </select>
                            <div style={{ display:'flex', gap:8 }}>
                              <select value={prodTag.level} onChange={e=>setProdTag(t=>({...t,level:e.target.value}))}
                                style={{ flex:1, padding:'6px 8px', border:'1px solid #BBF7D0', borderRadius:6, fontSize:12, outline:'none' }}>
                                {['high','medium','low'].map(l=><option key={l} value={l}>{l}</option>)}
                              </select>
                              <select value={prodTag.stage} onChange={e=>setProdTag(t=>({...t,stage:e.target.value}))}
                                style={{ flex:1, padding:'6px 8px', border:'1px solid #BBF7D0', borderRadius:6, fontSize:12, outline:'none' }}>
                                {['aware','interested','evaluating','negotiating','closed','not_interested'].map(s=><option key={s} value={s}>{s}</option>)}
                              </select>
                            </div>
                            <div style={{ display:'flex', gap:6 }}>
                              <Btn size="xs" variant="green" disabled={!prodTag.productId||savingInterest}
                                onClick={()=>tagProductToContact(c.id, prodTag.productId, prodTag.level, prodTag.stage)}>
                                {savingInterest?'Saving…':'Tag product'}
                              </Btn>
                              <Btn size="xs" variant="default" onClick={()=>setProdTag({contactId:null,productId:null,level:'medium',stage:'interested'})}>Cancel</Btn>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* ── Products & Services Tab ── */}
          {tab === 'products' && (
            <div style={{ padding:'16px 24px', display:'flex', flexDirection:'column', gap:14 }}>
              {/* Our product catalog */}
              <div style={{ fontSize:13, fontWeight:700, color:C.text, marginBottom:4 }}>Our Products & Services</div>
              {products.map(p => {
                const tagged = allInterests.filter(pi => (pi.productId?._id||String(pi.productId)) === String(p._id))
                const maxLevel = tagged.reduce((m,pi) => pi.level==='high'?'high':pi.level==='medium'&&m!=='high'?'medium':m, 'none')
                return (
                  <div key={p._id} style={{ border:'1px solid #f0f0f0', borderRadius:10, overflow:'hidden' }}>
                    <div style={{ padding:'12px 14px', background:'#fafafa', display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:13.5, fontWeight:700, color:C.text }}>{p.name}</div>
                        <div style={{ fontSize:11.5, color:C.muted }}>{p.category} · {p.price}</div>
                      </div>
                      {maxLevel !== 'none' && (
                        <span style={{ fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:10,
                          background:INTEREST_LEVEL_COLOR[maxLevel]+'18', color:INTEREST_LEVEL_COLOR[maxLevel] }}>
                          {tagged.length} contact{tagged.length!==1?'s':''} · {maxLevel}
                        </span>
                      )}
                    </div>
                    <div style={{ padding:'10px 14px' }}>
                      <div style={{ fontSize:12, color:C.muted, marginBottom:8 }}>{p.description}</div>
                      {/* Contacts tagged */}
                      {tagged.length > 0 && (
                        <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:8 }}>
                          {tagged.map((pi,i) => (
                            <div key={i} style={{ display:'flex', alignItems:'center', gap:5,
                              padding:'3px 8px', background:'#f9fafb', borderRadius:6, fontSize:11, border:'1px solid #f0f0f0' }}>
                              <Av name={pi.lead.name} size={16}/>
                              <span style={{ color:C.text, fontWeight:500 }}>{pi.lead.name}</span>
                              <span style={{ color:INTEREST_LEVEL_COLOR[pi.level], fontWeight:600 }}>
                                {INTEREST_STAGE_ICON[pi.stage]} {pi.stage}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {/* Tag to a contact */}
                      <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>Tag to contact:</div>
                      <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                        {contacts.filter(c => !tagged.some(pi => pi.lead.id === c.id)).map(c => (
                          <button key={c.id}
                            onClick={()=>setProdTag({ contactId:c.id, productId:p._id, level:'medium', stage:'interested' })}
                            style={{ padding:'3px 10px', borderRadius:16, border:`1px solid ${C.primary}40`,
                              background:prodTag.contactId===c.id&&prodTag.productId===p._id?C.primary+'18':'#fff',
                              fontSize:11, color:C.primary, fontWeight:500, cursor:'pointer' }}>
                            + {c.name.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                      {/* Inline form when tagging from products tab */}
                      {contacts.some(c=>prodTag.contactId===c.id&&prodTag.productId===p._id) && (
                        <div style={{ marginTop:8, display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' }}>
                          <select value={prodTag.level} onChange={e=>setProdTag(t=>({...t,level:e.target.value}))}
                            style={{ padding:'4px 8px', border:'1px solid #e5e7eb', borderRadius:6, fontSize:11.5, outline:'none' }}>
                            {['high','medium','low'].map(l=><option key={l} value={l}>{l}</option>)}
                          </select>
                          <select value={prodTag.stage} onChange={e=>setProdTag(t=>({...t,stage:e.target.value}))}
                            style={{ padding:'4px 8px', border:'1px solid #e5e7eb', borderRadius:6, fontSize:11.5, outline:'none' }}>
                            {['aware','interested','evaluating','negotiating'].map(s=><option key={s} value={s}>{s}</option>)}
                          </select>
                          <Btn size="xs" variant="primary" disabled={savingInterest}
                            onClick={()=>tagProductToContact(prodTag.contactId, prodTag.productId, prodTag.level, prodTag.stage)}>
                            {savingInterest?'…':'Save'}
                          </Btn>
                          <Btn size="xs" variant="default" onClick={()=>setProdTag({contactId:null,productId:null,level:'medium',stage:'interested'})}>✕</Btn>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
              {products.length === 0 && <ES icon="📦" message="No products in catalog yet"/>}
            </div>
          )}

          {/* ── Pipeline Tab ── */}
          {tab === 'pipeline' && (
            <div style={{ padding:'16px 24px', display:'flex', flexDirection:'column', gap:10 }}>
              {['crm','icp','qualification','email_review','response','demo','won','disqualified'].map(s => {
                const n = pipeline[s]||0
                if (!n) return null
                const cfg = STAGE_CONFIG[s]||STAGE_CONFIG.crm
                return (
                  <div key={s} style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:130, fontSize:12, color:C.muted, fontWeight:500 }}>{cfg.label||s}</div>
                    <div style={{ flex:1, height:6, background:'#f0f0f0', borderRadius:3 }}>
                      <div style={{ width:`${Math.round(n/contacts.length*100)}%`, height:'100%', background:cfg.color, borderRadius:3 }}/>
                    </div>
                    <span style={{ fontSize:13, fontWeight:700, color:cfg.color, width:24, textAlign:'right' }}>{n}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
