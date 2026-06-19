import {
  C, API_BASE, STAGES_ORDER, SOURCE_QUAL_RATES, DEFAULT_WORKFLOW
} from './constants'

// ─── WorkflowEngine ───────────────────────────────────────────────────────────
export class WorkflowEngine {
  constructor(wf = DEFAULT_WORKFLOW) { this.wf = wf }
  getStep(id) { return this.wf.steps.find(s => s.id === id) }
  getNextStep(id) { const s = this.getStep(id); if (!s || !s.on_success) return null; return this.getStep(s.on_success) }
  getStepIndex(id) { return this.wf.steps.findIndex(s => s.id === id) }
  getTotalSteps() { return this.wf.steps.length }
  resolvePrompt(tmpl, lead) { return tmpl.replace(/\{\{lead\.(\w+)\}\}/g, (_, k) => lead[k] || '') }
}

export const leadWithPromptContext = lead => ({
  ...lead,
  enrichment_context: lead?.enrichment?.icpContext || lead?.icp_context || '',
})

// ─── Backend agent API (streaming) ────────────────────────────────────────────
export async function runBackendAgent(leadId, stepId, onChunk, onEvent) {
  const res = await fetch(`${API_BASE}/agents/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ leadId, stepId }),
  })
  if (!res.ok) { const e = await res.text(); throw new Error(e) }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n'); buf = lines.pop()
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const d = line.slice(6)
      if (d === '[DONE]') return
      try {
        const j = JSON.parse(d)
        onEvent?.(j)
        if (j.type === 'chunk' && j.text) onChunk(j.text)
        if (j.type === 'error') throw new Error(j.message)
      } catch (err) {
        if (err.message) throw err
      }
    }
  }
}

// ─── Utilities ────────────────────────────────────────────────────────────────
export const nextStage = s => STAGES_ORDER[STAGES_ORDER.indexOf(s) + 1] || 'won'

export const initials = name => {
  if (!name) return '?'
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

export const avatarColor = name => {
  if (!name) return '#6366F1'
  const colors = ['#6366F1', '#8B5CF6', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#EC4899']
  return colors[name.charCodeAt(0) % colors.length]
}

export const fmtDeal = v => v || '—'

export function sourceQualified(source = '') {
  const key = String(source || '').trim().toLowerCase()
  const pct = Object.prototype.hasOwnProperty.call(SOURCE_QUAL_RATES, key) ? SOURCE_QUAL_RATES[key] : null
  if (pct == null) return { label: '—', color: C.muted, bg: '#F3F4F6' }
  return pct >= 60
    ? { label: `${pct}%`, color: C.green, bg: '#ECFDF5' }
    : pct >= 40
      ? { label: `${pct}%`, color: C.amber, bg: '#FFFBEB' }
      : { label: `${pct}%`, color: C.red, bg: '#FEF2F2' }
}

export function completenessScore(lead) {
  const fields = ['name', 'title', 'company', 'domain', 'email', 'employees', 'funding', 'industry', 'intent']
  return Math.round(fields.filter(f => lead[f] && lead[f] !== '').length / fields.length * 100)
}

export function confidenceLevel(source) {
  if (!source) return { label: 'Unknown', color: C.muted }
  const s = source.toLowerCase()
  if (s.includes('domain') || s.includes('enrich')) return { label: 'High', color: C.green }
  if (s.includes('visitor')) return { label: 'Medium', color: C.amber }
  return { label: 'Variable', color: C.blue }
}

export function emailQualScore(lead) {
  const draft = lead.email_draft_txt || ''
  if (!draft) return 0
  let s = 20
  if (/saw|congrats|announcement|news|launch|expansion|hiring/i.test(draft)) s += 25
  if (draft.split(/\s+/).length < 150) s += 20
  if (/15.min|chat|call|worth|quick/i.test(draft)) s += 20
  if (!/(buy now|limited time|offer|discount)/i.test(draft)) s += 15
  return Math.min(100, s)
}

export function classifyReply(text) {
  if (!text) return null
  const t = text.toLowerCase()
  if (/let's|yes|excited|love to|happy to|interested|set up/i.test(t))
    return { sentiment: 'Positive', color: C.green, intent: 'Demo request', urgency: 'High', nextAction: 'Book demo now' }
  if (/q2|later|heads down|not now|not right/i.test(t))
    return { sentiment: 'Neutral', color: C.amber, intent: 'Not now', urgency: 'Low', nextAction: 'Follow up in 2 weeks' }
  if (/unsubscribe|remove|stop|no thanks/i.test(t))
    return { sentiment: 'Negative', color: C.red, intent: 'Unsubscribe', urgency: 'Low', nextAction: 'Remove' }
  return { sentiment: 'Neutral', color: C.amber, intent: 'More info', urgency: 'Medium', nextAction: 'Send one-pager' }
}

export function stageGroup(stage) {
  if (!stage || stage === 'crm') return { label: 'Contact', color: '#8B5CF6', bg: '#F5F3FF' }
  if (['icp', 'qualification'].includes(stage)) return { label: 'Lead', color: '#0EA5E9', bg: '#F0F9FF' }
  if (['email_review', 'response', 'demo'].includes(stage)) return { label: 'Deal', color: '#10B981', bg: '#ECFDF5' }
  if (stage === 'won') return { label: 'Won', color: '#10B981', bg: '#ECFDF5' }
  return { label: 'Lost', color: '#9CA3AF', bg: '#F3F4F6' }
}

export const mk = o => ({
  id: '', stage: 'crm', name: '', title: '', company: '', domain: '',
  email: '', phone: '', location: 'San Francisco, CA',
  icp: 70, employees: '100-500', funding: 'Series B', industry: 'SaaS', intent: 'High',
  source: 'visitor.iq', tags: [], lastActivity: '1d ago',
  news: '', emailDraft: '', emailSubject: '', reply: '',
  demoDate: '', dealValue: '', closeDate: '', disqualifyReason: '',
  notes: [], followUps: [],
  icp_txt: '', news_txt: '', email_draft_txt: '', selected: false,
  ...o,
})

