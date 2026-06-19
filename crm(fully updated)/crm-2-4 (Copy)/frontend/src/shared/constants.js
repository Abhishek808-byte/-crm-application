// ─── Backend API ─────────────────────────────────────────────────────────────
export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8001/api'

// ─── Design tokens ────────────────────────────────────────────────────────────
export const C = {
  primary: '#4F46E5', primaryHover: '#4338CA', primaryBg: '#EEF2FF',
  purple: '#7C3AED', purpleBg: '#F5F3FF',
  blue: '#2563EB', blueBg: '#EFF6FF',
  green: '#059669', greenBg: '#ECFDF5',
  amber: '#D97706', amberBg: '#FFFBEB',
  red: '#DC2626', redBg: '#FEF2F2',
  cyan: '#0284C7', cyanBg: '#F0F9FF',
  bg: '#F0F4F8', surface: '#FFFFFF', card: '#FFFFFF',
  border: '#E2E8F0', borderLight: '#F1F5F9',
  text: '#0F172A', sub: '#334155', muted: '#64748B', light: '#94A3B8', lighter: '#CBD5E1',
  shadow: '0 1px 3px rgba(15,23,42,.07), 0 1px 2px rgba(15,23,42,.04)',
  shadowMd: '0 4px 16px rgba(15,23,42,.08), 0 1px 4px rgba(15,23,42,.04)',
  shadowLg: '0 12px 40px rgba(15,23,42,.12), 0 4px 12px rgba(15,23,42,.06)',
}

// ─── Stage colors (muted pastels) ─────────────────────────────────────────────
export const SC = {
  crm:          { color: '#6D28D9', bg: '#F5F3FF', border: '#DDD6FE' },
  icp:          { color: '#4F46E5', bg: '#EEF2FF', border: '#C7D2FE' },
  qualification:{ color: '#0284C7', bg: '#F0F9FF', border: '#BAE6FD' },
  email_review: { color: '#B45309', bg: '#FFFBEB', border: '#FDE68A' },
  response:     { color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' },
  demo:         { color: '#1D4ED8', bg: '#EFF6FF', border: '#BFDBFE' },
  won:          { color: '#047857', bg: '#D1FAE5', border: '#6EE7B7' },
  disqualified: { color: '#B91C1C', bg: '#FEE2E2', border: '#FECACA' },
}

export const STAGES_ORDER = ['crm', 'icp', 'qualification', 'email_review', 'response', 'demo']

export const STAGE_CONFIG = {
  crm: {
    key: 'crm', label: 'CRM Ingestion', num: '01', group: 'Sales', ...SC.crm,
    substeps: ['Import', 'De-duplicate', 'Enrich', 'Score ICP', 'Ready'],
    actions: [
      { key: 'sync', label: '↻ Sync now' },
      { key: 'score', label: '◎ Score ICP' },
      { key: 'enrich', label: '⬆ Enrich profile' },
      { key: 'disqualify', label: '✕ Disqualify' },
    ],
    alertText: 'leads in CRM ingestion', statLabels: ['IN QUEUE', 'SOURCES', 'ENRICHED', 'AVG SCORE'],
  },
  icp: {
    key: 'icp', label: 'ICP Engine', num: '02', group: 'Sales', ...SC.icp,
    substeps: ['Scraped', 'Signals found', 'Scored', 'Reviewed'],
    actions: [
      { key: 'icp', label: '▶ Run ICP agent' },
      { key: 'qualify', label: '✓ Qualify selected' },
      { key: 'signals', label: '◎ View signals' },
      { key: 'disqualify', label: '✕ Disqualify' },
    ],
    alertText: 'leads in ICP engine', statLabels: ['IN QUEUE', 'SCORED', 'ICP MATCH', 'AVG SCORE'],
  },
  qualification: {
    key: 'qualification', label: 'Lead Qualification', num: '03', group: 'Sales', ...SC.qualification,
    substeps: ['Received', 'AI reviewed', 'Decision', 'Approved'],
    actions: [
      { key: 'qualify', label: '▶ Run qualification' },
      { key: 'approve', label: '✓ Approve selected' },
      { key: 'disqualify', label: '✕ Disqualify selected' },
      { key: 'context', label: '◎ View context' },
    ],
    alertText: 'leads awaiting qualification', statLabels: ['IN QUEUE', 'REVIEWED', 'APPROVED', 'AVG SCORE'],
  },
  email_review: {
    key: 'email_review', label: 'Outreach Sequences', num: '04', group: 'Sales', ...SC.email_review,
    substeps: ['Drafted', 'Personalised', 'Reviewed', 'Sent'],
    actions: [
      { key: 'email_agent', label: '▶ Run email agent' },
      { key: 'approve', label: '✓ Approve & send' },
      { key: 'edit', label: '✎ Edit draft' },
      { key: 'discard', label: '✕ Discard' },
    ],
    alertText: 'emails awaiting review', statLabels: ['IN QUEUE', 'DRAFTED', 'SENT', 'OPENED'],
  },
  response: {
    key: 'response', label: 'Response Management', num: '05', group: 'Sales', ...SC.response,
    substeps: ['Sent', 'Opened', 'Replied', 'Actioned'],
    actions: [
      { key: 'approve', label: '✓ Accept → demo' },
      { key: 'followup', label: '⏰ Follow-up' },
      { key: 'onepager', label: '📄 One-pager' },
      { key: 'disqualify', label: '✕ Reject' },
    ],
    alertText: 'replies need action', statLabels: ['SENT', 'OPENED', 'REPLIED', 'DEMOS'],
  },
  demo: {
    key: 'demo', label: 'Demo & Discovery', num: '06', group: 'Sales', ...SC.demo,
    substeps: ['Booked', 'Prepped', 'Held', 'Follow-up'],
    actions: [
      { key: 'approve', label: '✓ Mark as won' },
      { key: 'followup', label: '⏰ Follow-up' },
      { key: 'reschedule', label: '📅 Reschedule' },
      { key: 'disqualify', label: '✕ Cancel' },
    ],
    alertText: 'demos scheduled this week', statLabels: ['BOOKED', 'HELD', 'WON', 'DEAL VALUE'],
  },
}

export const DEFAULT_WORKFLOW = {
  workflow_id: 'lead_pipeline_v1',
  steps: [
    { id: 'icp_scoring',     type: 'agent_task',   output_key: 'icp_txt',            on_success: 'news_enrichment' },
    { id: 'news_enrichment', type: 'agent_task',   output_key: 'news_txt',           on_success: 'email_draft' },
    { id: 'email_draft',     type: 'agent_task',   output_key: 'email_draft_txt',    on_success: 'email_review_step' },
    {
      id: 'email_review_step', type: 'human_review',
      review_fields: ['icp_txt', 'news_txt', 'email_draft_txt'],
      actions: ['approve', 'edit', 'reject'], on_approve: 'done', on_reject: 'icp_scoring'
    },
  ],
}

export const PROMPT_TEMPLATES = {
  icp_scoring: `Analyze this B2B lead for ICP fit. Lead: {{lead.name}}, {{lead.title}} at {{lead.company}}. Industry: {{lead.industry}} | Employees: {{lead.employees}} | Funding: {{lead.funding}} | Intent: {{lead.intent}}.
Social/company enrichment context:
{{lead.enrichment_context}}
Output format:
SCORE: [0-100]
FIT_LEVEL: [HIGH FIT / MEDIUM FIT / LOW FIT]
COMPANY_FIT: [2 sentences]
PERSONA_FIT: [2 sentences]
KEY_SIGNALS: [3 bullet points]
RECOMMENDATION: [1 sentence]`,
  news_enrichment: `Research signals for {{lead.company}} ({{lead.name}}, {{lead.title}}). ICP context: {{lead.icp_txt}}
Output format:
COMPANY_NEWS: [recent news in 2 sentences]
GROWTH_SIGNALS: [3 bullet points]
PAIN_POINTS: [3 bullet points]
CONVERSATION_STARTER: [one specific hook]`,
  email_draft: `Write a personalized cold email for {{lead.name}}, {{lead.title}} at {{lead.company}}. ICP: {{lead.icp_txt}} News: {{lead.news_txt}}. Under 150 words, no generic openers, specific news hook, one soft CTA.
Output format:
SUBJECT: [under 8 words]
BODY:
[3 short paragraphs]`,
}

// ─── Global CSS ───────────────────────────────────────────────────────────────
export const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,300;0,14..32,400;0,14..32,500;0,14..32,600;0,14..32,700;0,14..32,800&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body,#root{height:100%;min-height:100vh}
body{font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F0F4F8;color:#0F172A;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;font-size:13.5px;line-height:1.55}
input,textarea,select,button{font-family:inherit}
input,textarea,select{transition:border-color .15s,box-shadow .15s}
input:focus,textarea:focus,select:focus{outline:none;border-color:#4F46E5 !important;box-shadow:0 0 0 3px rgba(79,70,229,.10)}
select{-webkit-appearance:none;appearance:none;cursor:pointer}
a{text-decoration:none;color:inherit}
@keyframes slideIn{from{transform:translateX(490px);opacity:0}to{transform:translateX(0);opacity:1}}
@keyframes fadeUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@keyframes scaleIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.2}}
@keyframes pulse-dot{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:#CBD5E1;border-radius:10px}
::-webkit-scrollbar-thumb:hover{background:#94A3B8}
`
