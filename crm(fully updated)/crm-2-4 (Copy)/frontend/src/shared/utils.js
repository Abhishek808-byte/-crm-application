import { API_BASE, STAGES_ORDER, C } from './constants'

// ─── Lead helper utilities ─────────────────────────────────────────────────────
export const nextStage = s => STAGES_ORDER[STAGES_ORDER.indexOf(s) + 1] || 'won'
export const initials  = name => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
export const fmtDeal   = v => v || '—'

export const avatarColor = name => {
  const colors = ['#6366F1', '#8B5CF6', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#EC4899']
  return colors[name.charCodeAt(0) % colors.length]
}

const SOURCE_QUAL_RATES = {
  'visitor.iq': 68, linkedin: 71, referral: 80, 'cold outreach': 55,
  'domain enrich': 85, mongodb: 42, manual: null, backend: null,
}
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

export function completenessScore(lead) { return lead?.score || 0 }
export function confidenceLevel(source) {
  const high = ['referral', 'domain enrich', 'linkedin']
  return high.includes(String(source || '').toLowerCase()) ? 'high' : 'medium'
}
export function emailQualScore(lead) { return lead?.score || 0 }
export function classifyReply(text) {
  if (!text) return 'none'
  const t = text.toLowerCase()
  if (t.includes('not interested') || t.includes('unsubscribe')) return 'negative'
  if (t.includes('yes') || t.includes('interested') || t.includes('call')) return 'positive'
  return 'neutral'
}

// ─── WorkflowEngine ───────────────────────────────────────────────────────────
export class WorkflowEngine {
  constructor(wf) { this.wf = wf }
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

// ─── Backend agent streaming call ─────────────────────────────────────────────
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
