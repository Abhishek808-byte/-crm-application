import { useState } from 'react'
import { C, SC, STAGES_ORDER, API_BASE } from '../../shared/constants'
import { Modal, Btn, Inp, Badge } from '../../shared/components/index'
import { Av } from '../../shared/components/index'
import { mk } from '../../data/seeds'

const DOMAIN_TEMPLATES = {
  anthropic: { company: 'Anthropic', industry: 'AI/ML', employees: '500-1000', funding: 'Series D', domain: 'anthropic.com' },
  stripe: { company: 'Stripe', industry: 'Fintech', employees: '5000+', funding: 'Public', domain: 'stripe.com' },
  notion: { company: 'Notion', industry: 'Productivity', employees: '500-1000', funding: 'Series C', domain: 'notion.so' },
  linear: { company: 'Linear', industry: 'Dev Tools', employees: '50-100', funding: 'Series B', domain: 'linear.app' },
  vercel: { company: 'Vercel', industry: 'Dev Infrastructure', employees: '100-500', funding: 'Series C', domain: 'vercel.com' },
}

export function AddLeadModal({ onClose, onAdd }) {
  const [tab, setTab] = useState('manual')
  const [form, setForm] = useState({ name: '', title: '', company: '', email: '', phone: '', location: 'San Francisco, CA', domain: '', industry: 'SaaS', funding: '', employees: '100-500', intent: 'High' })
  const [domainKey, setDomainKey] = useState('')
  const [enriching, setEnriching] = useState(false)
  const [enriched, setEnriched] = useState(null)
  const [domainContacts, setDomainContacts] = useState([])
  const [selContacts, setSelContacts] = useState([])
  // Discover tab state
  const [discoverText, setDiscoverText] = useState('')
  const [discovering, setDiscovering] = useState(false)
  const [discoverLog, setDiscoverLog] = useState([])
  const [discoverResults, setDiscoverResults] = useState([])
  const f = k => v => setForm(p => ({ ...p, [k]: v }))

  async function handleDiscover() {
    const names = discoverText.split('\n').map(n => n.trim()).filter(Boolean)
    if (!names.length) return
    setDiscovering(true)
    setDiscoverLog([])
    setDiscoverResults([])
    try {
      const res = await fetch(`${API_BASE}/enrich/discover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ names }),
      })
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop()
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const evt = JSON.parse(line.slice(6))
            if (evt.type === 'discovering') {
              setDiscoverLog(l => [...l, { kind: 'info', text: `🔍 Searching for ${evt.name}…` }])
            } else if (evt.type === 'discovered') {
              setDiscoverLog(l => [...l, { kind: 'ok', text: `✓ Found: ${evt.name} — ${evt.title} at ${evt.company}` }])
            } else if (evt.type === 'enriched') {
              setDiscoverLog(l => [...l, { kind: 'ok', text: `✓ Enriched: ${evt.name}` }])
            } else if (evt.type === 'icp') {
              setDiscoverLog(l => [...l, { kind: 'ok', text: `✓ ICP scored: ${evt.name} — score ${evt.score} (${evt.fitLevel})` }])
            } else if (evt.type === 'error') {
              setDiscoverLog(l => [...l, { kind: 'err', text: `✗ ${evt.name}: ${evt.message}` }])
            } else if (evt.type === 'done') {
              setDiscoverResults(evt.results || [])
              for (const r of (evt.results || [])) {
                const newLead = mk({ id: r.leadId, _mid: r.leadId, name: r.name, company: r.company, title: r.title, stage: 'icp', source: 'Discover' })
                onAdd(newLead)
              }
            }
          } catch (_) {}
        }
      }
    } catch (err) {
      setDiscoverLog(l => [...l, { kind: 'err', text: `Error: ${err.message}` }])
    }
    setDiscovering(false)
  }
  async function handleEnrich() {
    if (!domainKey || !DOMAIN_TEMPLATES[domainKey]) return
    setEnriching(true)
    await new Promise(r => setTimeout(r, 1200))
    const tpl = DOMAIN_TEMPLATES[domainKey]
    const contacts = [
      { id: 'c1', name: 'Alex Morgan', title: 'VP Engineering', email: `a.morgan@${tpl.domain}` },
      { id: 'c2', name: 'Sam Lee', title: 'Head of Product', email: `s.lee@${tpl.domain}` },
      { id: 'c3', name: 'Chris Park', title: 'Director of Sales', email: `c.park@${tpl.domain}` },
    ]
    setEnriched(tpl); setDomainContacts(contacts); setEnriching(false)
  }
  async function handleImport() {
    const chosen = domainContacts.filter(c => selContacts.includes(c.id))
    for (const c of chosen) {
      let newLead = mk({ id: 'new_' + Date.now() + '_' + c.id, ...enriched, name: c.name, title: c.title, email: c.email, intent: 'High', source: 'domain-import' })
      try {
        const r = await fetch(`${API_BASE}/leads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: c.name, title: c.title, email: c.email,
            company: enriched.company, industry: enriched.industry, employees: enriched.employees,
            funding: enriched.funding, domain: enriched.domain, intent: 'High',
            status: 'crm', score: 0, tags: [], source: 'domain-import'
          })
        })
        if (r.ok) { const d = await r.json(); newLead = mk({ ...newLead, id: d._id, _mid: d._id }) }
      } catch (_) { }
      onAdd(newLead)
    }
    onClose()
  }
  return (
    <Modal title="Add lead" onClose={onClose} width={540}>
      <div style={{ display: 'flex', gap: 0, marginBottom: 16, borderBottom: '1px solid #f0f0f0' }}>
        {[['manual','Add manually'],['discover','Discover by name'],['domain','Import from domain']].map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)}
            style={{
              padding: '8px 14px', background: 'none', border: 'none',
              borderBottom: tab === t ? `2px solid ${C.primary}` : '2px solid transparent',
              cursor: 'pointer', fontSize: 13, fontWeight: tab === t ? 600 : 400,
              color: tab === t ? C.primary : C.muted
            }}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'manual' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Inp label="Full name *" value={form.name} onChange={f('name')} placeholder="Jane Smith" />
            <Inp label="Title *" value={form.title} onChange={f('title')} placeholder="VP Engineering" />
            <Inp label="Company *" value={form.company} onChange={f('company')} placeholder="Acme Inc" />
            <Inp label="Email *" value={form.email} onChange={f('email')} placeholder="jane@acme.com" />
            <Inp label="Phone" value={form.phone} onChange={f('phone')} placeholder="+1 555-0100" />
            <Inp label="Location" value={form.location} onChange={f('location')} />
            <Inp label="Domain" value={form.domain} onChange={f('domain')} placeholder="acme.com" />
            <Inp label="Industry" value={form.industry} onChange={f('industry')} />
          </div>
          <Btn variant="primary" disabled={!form.name || !form.company || !form.email}
            onClick={async () => {
              let newLead = mk({ ...form, id: 'new_' + Date.now(), stage: 'crm', source: 'manual' })
              try {
                const r = await fetch(`${API_BASE}/leads`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    name: form.name, company: form.company, title: form.title,
                    email: form.email, phone: form.phone, location: form.location, domain: form.domain,
                    industry: form.industry, funding: form.funding, employees: form.employees,
                    intent: form.intent, status: 'crm', score: 0, tags: [], source: 'manual'
                  })
                })
                if (r.ok) { const d = await r.json(); newLead = mk({ ...form, id: d._id, _mid: d._id, stage: 'crm', source: 'manual' }) }
              } catch (_) { }
              onAdd(newLead); onClose()
            }}>
            Add lead
          </Btn>
        </div>
      )}
      {tab === 'discover' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ padding: '10px 14px', background: '#f0f9ff', borderRadius: 8, fontSize: 12.5, color: '#0369a1', lineHeight: 1.5 }}>
            Paste one name per line. The system will search LinkedIn, Twitter, and other sources to discover their company, title, and social signals — then auto-run ICP scoring.
          </div>
          <textarea
            value={discoverText}
            onChange={e => setDiscoverText(e.target.value)}
            placeholder={`Ramesh Rao Kulkarni\nSapna Sardesai\nSreevatsa Jairam`}
            rows={5}
            disabled={discovering}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
              fontSize: 13, resize: 'vertical', outline: 'none', fontFamily: 'inherit',
              background: discovering ? '#f9f9fb' : '#fff', color: C.text,
            }}
          />
          <Btn variant="primary" disabled={!discoverText.trim() || discovering} onClick={handleDiscover}>
            {discovering ? 'Discovering…' : `🔍 Discover & run ICP`}
          </Btn>
          {discoverLog.length > 0 && (
            <div style={{
              maxHeight: 200, overflowY: 'auto', padding: '10px 12px', background: '#0f172a',
              borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 4,
            }}>
              {discoverLog.map((l, i) => (
                <div key={i} style={{ fontSize: 12, fontFamily: 'monospace', color: l.kind === 'err' ? '#f87171' : l.kind === 'ok' ? '#4ade80' : '#94a3b8' }}>
                  {l.text}
                </div>
              ))}
              {discovering && (
                <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#fbbf24', animation: 'blink 1.2s ease infinite' }}>
                  ▌ processing…
                </div>
              )}
            </div>
          )}
          {discoverResults.length > 0 && !discovering && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {discoverResults.map((r, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 12px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                  <Av name={r.name} size={32} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{r.name}</div>
                    <div style={{ fontSize: 11.5, color: C.muted }}>{r.title} · {r.company}</div>
                  </div>
                  <div style={{ marginLeft: 'auto', fontSize: 11, color: C.green, fontWeight: 600 }}>✓ Added</div>
                </div>
              ))}
              <Btn variant="default" onClick={onClose}>Done</Btn>
            </div>
          )}
        </div>
      )}
      {tab === 'domain' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <select value={domainKey} onChange={e => setDomainKey(e.target.value)}
              style={{
                flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e7eb',
                fontSize: 13, color: C.text, background: '#fff', outline: 'none'
              }}>
              <option value="">Pick a template domain…</option>
              {Object.keys(DOMAIN_TEMPLATES).map(k => (
                <option key={k} value={k}>{DOMAIN_TEMPLATES[k].company} ({DOMAIN_TEMPLATES[k].domain})</option>
              ))}
            </select>
            <Btn variant="primary" onClick={handleEnrich} disabled={!domainKey || enriching}>
              {enriching ? 'Enriching…' : 'Enrich'}
            </Btn>
          </div>
          {enriching && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '12px',
              background: '#f5f5ff', borderRadius: 8
            }}>
              <div style={{
                width: 16, height: 16, border: `2px solid ${C.primary}`,
                borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .8s linear infinite'
              }} />
              <span style={{ fontSize: 13, color: C.primary }}>Enriching profile…</span>
            </div>
          )}
          {enriched && !enriching && domainContacts.length > 0 && (
            <>
              <div style={{ padding: '10px 14px', background: '#f0f9ff', borderRadius: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.blue }}>{enriched.company}</div>
                <div style={{ fontSize: 12, color: C.muted }}>{enriched.industry} · {enriched.employees} · {enriched.funding}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {domainContacts.map(c => (
                  <label key={c.id} style={{
                    display: 'flex', gap: 10, alignItems: 'center',
                    padding: '8px 12px', borderRadius: 8, cursor: 'pointer',
                    background: selContacts.includes(c.id) ? '#f5f5ff' : '#f9f9fb', border: '1px solid #f0f0f0'
                  }}>
                    <input type="checkbox" checked={selContacts.includes(c.id)}
                      onChange={e => setSelContacts(s => e.target.checked ? [...s, c.id] : s.filter(x => x !== c.id))} />
                    <Av name={c.name} size={28} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: 11, color: C.muted }}>{c.title} · {c.email}</div>
                    </div>
                  </label>
                ))}
              </div>
              <Btn variant="primary" disabled={!selContacts.length} onClick={handleImport}>
                Import {selContacts.length} lead{selContacts.length !== 1 ? 's' : ''}
              </Btn>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}
