import {
  Home, Users, ClipboardCheck, Zap, ShieldCheck, TrendingUp, Settings2, Target, Layers,
  Megaphone, FileText, CalendarDays, Activity, Brain, ShieldAlert
} from 'lucide-react'

// ─── Design tokens ────────────────────────────────────────────────────────────
export const C = {
  primary: '#2563EB', primaryHover: '#1D4ED8', primaryBg: '#EFF6FF',
  purple: '#4F46E5', purpleBg: '#EEF2FF',
  blue: '#2563EB', blueBg: '#DBEAFE',
  green: '#22C55E', greenBg: '#F0FDF4',
  amber: '#F59E0B', amberBg: '#FFFBEB',
  red: '#EF4444', redBg: '#FEF2F2',
  cyan: '#0891B2', cyanBg: '#ECFEFF',
  rose: '#DB2777', roseBg: '#FDF2F8',
  teal: '#0D9488', tealBg: '#F0FDFA',
  // layout
  bg: '#F1F4F8',
  sidebar: '#0F172A',
  sidebarBorder: '#1E293B',
  sidebarText: '#94A3B8',
  sidebarTextActive: '#F8FAFC',
  sidebarHover: '#1E293B',
  sidebarActive: '#2563EB',
  surface: '#FFFFFF', card: '#FFFFFF',
  border: '#E2E8F0', borderLight: '#F1F5F9',
  text: '#0F172A', sub: '#334155', muted: '#64748B', light: '#94A3B8', lighter: '#CBD5E1',
  shadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
  shadowMd: '0 4px 12px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04)',
  shadowLg: '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
  radius: '12px', radiusSm: '8px', radiusXs: '6px',
}

export const SC = {
  crm:          { color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' },
  icp:          { color: '#4F46E5', bg: '#EEF2FF', border: '#C7D2FE' },
  qualification:{ color: '#0891B2', bg: '#ECFEFF', border: '#A5F3FC' },
  email_review: { color: '#D97706', bg: '#FFFBEB', border: '#FDE68A' },
  response:     { color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' },
  demo:         { color: '#1D4ED8', bg: '#DBEAFE', border: '#BFDBFE' },
  won:          { color: '#047857', bg: '#D1FAE5', border: '#6EE7B7' },
  disqualified: { color: '#DC2626', bg: '#FEE2E2', border: '#FECACA' },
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
    { id: 'icp_scoring', type: 'agent_task', output_key: 'icp_txt', on_success: 'news_enrichment' },
    { id: 'news_enrichment', type: 'agent_task', output_key: 'news_txt', on_success: 'email_draft' },
    { id: 'email_draft', type: 'agent_task', output_key: 'email_draft_txt', on_success: 'email_review_step' },
    {
      id: 'email_review_step', type: 'human_review', review_fields: ['icp_txt', 'news_txt', 'email_draft_txt'],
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

export const NAV_ITEMS = [
  { key: 'home',              label: 'Home',             Icon: Home,           group: 'main' },
  { key: 'contact',           label: 'Contacts',         Icon: Users,          group: 'main' },
  { key: 'tasks',             label: 'Tasks',            Icon: ClipboardCheck, group: 'main' },
  { key: 'automation',        label: 'Automation',       Icon: Zap,            group: 'main' },
  { key: 'analytics',         label: 'Analytics',        Icon: TrendingUp,     group: 'main' },
  // Marketing folder + children
  { key: 'marketing',         label: 'Marketing',        Icon: Target,         group: 'main',   folder: true },
  { key: 'mkt_campaigns',     label: 'Campaigns',        Icon: Megaphone,      group: 'main',   parent: 'marketing', mktTab: 'campaigns' },
  { key: 'mkt_icp',           label: 'ICP Campaigns',    Icon: Brain,          group: 'main',   parent: 'marketing', mktTab: 'icp' },
  { key: 'mkt_content',       label: 'Content Creation', Icon: FileText,       group: 'main',   parent: 'marketing', mktTab: 'content' },
  { key: 'mkt_calendar',      label: 'Posting Calendar', Icon: CalendarDays,   group: 'main',   parent: 'marketing', mktTab: 'calendar' },
  { key: 'mkt_timeline',      label: 'Timeline',         Icon: Activity,       group: 'main',   parent: 'marketing', mktTab: 'timeline' },
  { key: 'content',           label: 'Content Hub',      Icon: Layers,         group: 'main' },
  { key: 'admin',             label: 'Access Control',   Icon: ShieldAlert,    group: 'bottom' },
  { key: 'settings',          label: 'Settings',         Icon: Settings2,      group: 'bottom' },
]

export const STEP_LABELS = {
  icp_scoring: 'ICP Scoring',
  news_enrichment: 'News Enrichment',
  email_draft: 'Email Draft',
  email_review_step: 'Email Review',
  qualification: 'Qualification'
}

export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8001/api'

export const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body,#root{height:100%;min-height:100vh}
body{font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F1F4F8;color:#0F172A;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;font-size:14px;line-height:1.6}
input,textarea,select,button{font-family:inherit}
input,textarea,select{transition:border-color .15s,box-shadow .15s}
input:focus,textarea:focus,select:focus{outline:none;border-color:#2563EB !important;box-shadow:0 0 0 3px rgba(37,99,235,.10)}
select{-webkit-appearance:none;appearance:none;cursor:pointer}
a{text-decoration:none;color:inherit}
.erp-content-bg{background-color:#F1F4F8;background-image:radial-gradient(circle,#CBD5E1 0.75px,transparent 0.75px);background-size:22px 22px}
@keyframes slideIn{from{transform:translateX(490px);opacity:0}to{transform:translateX(0);opacity:1}}
@keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes scaleIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.2}}
@keyframes pulse-dot{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:#CBD5E1;border-radius:999px}
::-webkit-scrollbar-thumb:hover{background:#94A3B8}
`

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

export const SEED_LEADS = [
  mk({ id: 'l1', stage: 'crm', name: 'Sarah Chen', title: 'VP of Engineering', company: 'Anthropic', domain: 'anthropic.com', email: 's.chen@anthropic.com', phone: '+1 415-555-0101', icp: 94, employees: '500-1000', funding: 'Series D', industry: 'AI/ML', intent: 'Very High', tags: ['AI', 'Enterprise'], lastActivity: '2h ago' }),
  mk({ id: 'l2', stage: 'crm', name: 'David Park', title: 'Head of Platform', company: 'Stripe', domain: 'stripe.com', email: 'd.park@stripe.com', phone: '+1 415-555-0102', icp: 91, employees: '5000+', funding: 'Public', industry: 'Fintech', intent: 'High', tags: ['Fintech', 'Enterprise'], lastActivity: '4h ago' }),
  mk({ id: 'l3', stage: 'crm', name: 'Emily Zhao', title: 'Director of Growth', company: 'Brex', domain: 'brex.com', email: 'e.zhao@brex.com', icp: 78, employees: '1000-5000', funding: 'Series D', industry: 'Fintech', intent: 'High', tags: ['Growth'], lastActivity: '1d ago', source: 'LinkedIn' }),
  mk({ id: 'l4', stage: 'crm', name: 'Marcus Williams', title: 'CTO', company: 'Deel', domain: 'deel.com', email: 'm.williams@deel.com', icp: 82, employees: '1000-5000', funding: 'Series D', industry: 'HR Tech', intent: 'Medium', tags: ['HR Tech'], lastActivity: '3d ago', source: 'Referral' }),
  mk({
    id: 'l5', stage: 'icp', name: 'Alex Rivera', title: 'VP Product', company: 'Notion', domain: 'notion.so', email: 'a.rivera@notion.so', icp: 88, employees: '500-1000', funding: 'Series C', industry: 'Productivity', intent: 'Very High', tags: ['PLG', 'B2B'], lastActivity: '1h ago',
    icp_txt: 'SCORE: 88\nFIT_LEVEL: HIGH FIT\nCOMPANY_FIT: Notion is a high-growth PLG platform moving upmarket. Strong match for our ICP.\nPERSONA_FIT: VP Product owns tooling and workflow decisions at this stage.\nKEY_SIGNALS:\n• 30M+ users, enterprise tier growing 3x\n• Recent Series C at $10B valuation\n• Active hiring in platform team\nRECOMMENDATION: High priority — initiate outreach within 24 hours.'
  }),
  mk({
    id: 'l6', stage: 'icp', name: 'Emma Thompson', title: 'Head of Engineering', company: 'Linear', domain: 'linear.app', email: 'e.thompson@linear.app', icp: 85, employees: '50-100', funding: 'Series B', industry: 'Dev Tools', intent: 'High', tags: ['Dev Tools'], lastActivity: '6h ago',
    icp_txt: 'SCORE: 85\nFIT_LEVEL: HIGH FIT\nCOMPANY_FIT: Linear is the standard for modern software teams. Ideal dev-tools ICP.\nPERSONA_FIT: Head of Engineering controls tooling budget.\nKEY_SIGNALS:\n• 10k+ teams using Linear\n• Engineering-led culture\n• Growing enterprise segment\nRECOMMENDATION: Strong match — reach out this week.'
  }),
  mk({
    id: 'l7', stage: 'icp', name: 'Ryan Chen', title: 'Engineering Manager', company: 'Vercel', domain: 'vercel.com', email: 'r.chen@vercel.com', icp: 90, employees: '100-500', funding: 'Series C', industry: 'Dev Infrastructure', intent: 'Very High', tags: ['Infrastructure'], lastActivity: '12h ago',
    icp_txt: 'SCORE: 90\nFIT_LEVEL: HIGH FIT\nCOMPANY_FIT: Vercel is THE deployment platform for frontend teams. Perfect infrastructure ICP.\nPERSONA_FIT: Engineering Manager influences tooling decisions.\nKEY_SIGNALS:\n• 1M+ deployments/day\n• Active enterprise expansion\n• Strong technical culture\nRECOMMENDATION: Top of funnel priority.'
  }),
  mk({
    id: 'l8', stage: 'icp', name: 'Sofia Patel', title: 'Director of Engineering', company: 'Figma', domain: 'figma.com', email: 's.patel@figma.com', icp: 76, employees: '1000-5000', funding: 'Acquired', industry: 'Design Tools', intent: 'Medium', tags: ['Design', 'Enterprise'], lastActivity: '2d ago', source: 'Cold outreach',
    icp_txt: 'SCORE: 76\nFIT_LEVEL: MEDIUM FIT\nCOMPANY_FIT: Figma is a strong brand but post-acquisition dynamics add uncertainty.\nPERSONA_FIT: Director-level is secondary buyer, not primary.\nKEY_SIGNALS:\n• Post-Adobe acquisition integration ongoing\n• Large engineering org\n• Medium intent signal\nRECOMMENDATION: Nurture rather than active push.'
  }),
  mk({
    id: 'l9', stage: 'qualification', name: 'James Liu', title: 'VP Engineering', company: 'Retool', domain: 'retool.com', email: 'j.liu@retool.com', icp: 87, employees: '100-500', funding: 'Series C', industry: 'Low-Code', intent: 'Very High', tags: ['PLG', 'Dev Tools'], lastActivity: '3h ago',
    icp_txt: 'SCORE: 87\nFIT_LEVEL: HIGH FIT\nCOMPANY_FIT: Retool is the leading low-code platform with 7000+ enterprise customers. Series C+ dev tools is our core ICP.\nPERSONA_FIT: VP Engineering is the primary decision maker for tooling.\nKEY_SIGNALS:\n• 3x YoY revenue growth\n• Active hiring in platform engineering\n• Recent enterprise tier expansion\nRECOMMENDATION: High priority — schedule within 24 hours.',
    news_txt: "COMPANY_NEWS: Retool raised $45M Series C and launched Retool Mobile, expanding beyond web apps into mobile development.\nGROWTH_SIGNALS:\n• 2x enterprise customer growth\n• New Retool Workflows product\n• Ex-Stripe and Airbnb engineering hires\nPAIN_POINTS:\n• Scaling platform while maintaining performance\n• Supporting diverse enterprise integrations\n• Competing with no-code incumbents\nCONVERSATION_STARTER: Saw the Retool Mobile launch — that's a significant platform expansion. Are you seeing the internal tooling complexity grow with each new product surface?"
  }),
  mk({
    id: 'l10', stage: 'qualification', name: 'Sophie Martin', title: 'Head of Data', company: 'dbt Labs', domain: 'getdbt.com', email: 's.martin@getdbt.com', icp: 83, employees: '100-500', funding: 'Series D', industry: 'Data Tools', intent: 'High', tags: ['Data', 'Analytics'], lastActivity: '1d ago', source: 'LinkedIn',
    icp_txt: 'SCORE: 83\nFIT_LEVEL: HIGH FIT\nCOMPANY_FIT: dbt Labs is the standard for analytics engineering. Strong Series D data tools company.\nPERSONA_FIT: Head of Data owns tooling and vendor relationships.\nKEY_SIGNALS:\n• 30k+ active community users\n• Enterprise tier growing 4x\n• Recent cloud product expansion\nRECOMMENDATION: Strong match, reach out this week.',
    news_txt: 'COMPANY_NEWS: dbt Labs raised $222M Series D and launched dbt Cloud with enhanced collaboration features.\nGROWTH_SIGNALS:\n• 200% enterprise growth\n• Expanding from open-source to cloud\n• Strategic partnerships with Snowflake and Databricks\nPAIN_POINTS:\n• Bridging open-source and enterprise buyers\n• Managing multi-cloud complexity\n• Developer experience at scale\nCONVERSATION_STARTER: The dbt Cloud launch is fascinating — moving from OSS to managed cloud is exactly the transition where tooling choices become critical.'
  }),
  mk({ id: 'l11', stage: 'qualification', name: 'Olivia Brown', title: 'CTO', company: 'Loom', domain: 'loom.com', email: 'o.brown@loom.com', icp: 80, employees: '100-500', funding: 'Acquired', industry: 'Collaboration', intent: 'Medium', tags: ['Video', 'Collab'], lastActivity: '2d ago' }),
  mk({
    id: 'l12', stage: 'email_review', name: 'Noah Wilson', title: 'VP Growth', company: 'Canva', domain: 'canva.com', email: 'n.wilson@canva.com', icp: 79, employees: '5000+', funding: 'Pre-IPO', industry: 'Design SaaS', intent: 'High', tags: ['PLG', 'Enterprise'], lastActivity: '5h ago',
    icp_txt: 'SCORE: 79\nFIT_LEVEL: MEDIUM FIT\nCOMPANY_FIT: Canva is a high-growth design platform at pre-IPO scale.\nPERSONA_FIT: VP Growth owns acquisition funnel and tooling.\nKEY_SIGNALS:\n• 150M+ monthly active users\n• Enterprise tier expanding\n• Pre-IPO growth pressure\nRECOMMENDATION: Reach out with growth angle.',
    news_txt: 'COMPANY_NEWS: Canva launched its enterprise suite and is targeting a 2024 IPO at a $26B valuation.\nGROWTH_SIGNALS:\n• 50%+ enterprise revenue growth\n• Hired ex-Salesforce execs\n• 4 acquisitions in 18 months\nPAIN_POINTS:\n• Scaling enterprise sales motion\n• Multi-team collaboration at scale\n• Competing with Adobe\nCONVERSATION_STARTER: Congrats on the enterprise launch — given the rapid B2B expansion, are you seeing challenges measuring ROI across large teams?',
    email_draft_txt: "SUBJECT: Canva's enterprise push → one question\nBODY:\nHi Noah,\n\nCongrats on the enterprise suite launch — impressive B2B traction.\n\nAs you scale from PLG to enterprise, the gap between 'account created' and 'value realized' usually becomes a real problem. Teams like yours typically hit a wall around 500 enterprise accounts without the right tooling.\n\nWe help growth teams at Figma, Vercel, and Linear close that loop — usually 3–5x improvement in time-to-value for enterprise accounts.\n\nWorth a 15-min chat?"
  }),
  mk({
    id: 'l13', stage: 'email_review', name: 'Isaac Lee', title: 'Head of Platform', company: 'Shopify', domain: 'shopify.com', email: 'i.lee@shopify.com', icp: 86, employees: '5000+', funding: 'Public', industry: 'E-commerce', intent: 'Very High', tags: ['Platform', 'Enterprise'], lastActivity: '1h ago',
    icp_txt: 'SCORE: 86\nFIT_LEVEL: HIGH FIT',
    news_txt: 'COMPANY_NEWS: Shopify announced major investments in their platform partner ecosystem.',
    email_draft_txt: "SUBJECT: Shopify's merchant scale → a thought\nBODY:\nHi Isaac,\n\nShopify's platform investments caught my attention — particularly supporting larger merchants.\n\nMerchants at scale hit the same bottleneck: too many tools, not enough signal. We help platform teams streamline that.\n\nWould love to share what we've seen work. 15 minutes?"
  }),
  mk({
    id: 'l14', stage: 'email_review', name: 'Priya Sharma', title: 'VP Sales', company: 'Airtable', domain: 'airtable.com', email: 'p.sharma@airtable.com', icp: 81, employees: '500-1000', funding: 'Series F', industry: 'No-Code', intent: 'High', tags: ['PLG', 'Sales'], lastActivity: '8h ago', source: 'LinkedIn',
    icp_txt: 'SCORE: 81\nFIT_LEVEL: HIGH FIT',
    news_txt: 'COMPANY_NEWS: Airtable released new enterprise automation capabilities and expanded their Salesforce integration.',
    email_draft_txt: "SUBJECT: Airtable's enterprise motion → quick thought\nBODY:\nHi Priya,\n\nSaw the new automation launch — strong move into the ops market.\n\nVP Sales at a PLG company going enterprise is one of the hardest transitions. The tooling and timing need to be exactly right.\n\nWe've helped similar teams at Notion and Linear nail that transition. Worth 15 minutes?"
  }),
  mk({
    id: 'l15', stage: 'response', name: 'Carlos Mendoza', title: 'Engineering Director', company: 'Typeform', domain: 'typeform.com', email: 'c.mendoza@typeform.com', icp: 77, employees: '100-500', funding: 'Bootstrapped', industry: 'Forms/Survey', intent: 'High', tags: ['B2B SaaS'], lastActivity: '30m ago', source: 'Cold outreach',
    reply: "Hi, thanks for reaching out. This does sound relevant to what we're working on. Would love to learn more — can you share more about pricing and how you work with teams our size?"
  }),
  mk({
    id: 'l16', stage: 'response', name: 'Yuki Tanaka', title: 'CTO', company: 'Pitch', domain: 'pitch.com', email: 'y.tanaka@pitch.com', icp: 84, employees: '50-100', funding: 'Series B', industry: 'Presentation SaaS', intent: 'Very High', tags: ['Design', 'Collab'], lastActivity: '2h ago',
    reply: "Yes, we've been looking at solutions in this space. Let's set up a call — what does your calendar look like next week?"
  }),
  mk({
    id: 'l17', stage: 'response', name: 'Anna Kowalski', title: 'VP Engineering', company: 'Miro', domain: 'miro.com', email: 'a.kowalski@miro.com', icp: 89, employees: '1000-5000', funding: 'Series C', industry: 'Collaboration', intent: 'Very High', tags: ['Enterprise', 'Collab'], lastActivity: '45m ago', source: 'LinkedIn',
    reply: "Interesting timing — we're actually evaluating a few vendors right now. Can you send over a one-pager and we can discuss on Thursday?"
  }),
  mk({
    id: 'l18', stage: 'response', name: 'Tom Bradley', title: 'Head of Growth', company: 'Webflow', domain: 'webflow.com', email: 't.bradley@webflow.com', icp: 81, employees: '100-500', funding: 'Series C', industry: 'No-Code', intent: 'Medium', tags: ['PLG', 'Design'], lastActivity: '3h ago',
    reply: "Thanks for the note. We're a bit heads down right now but drop me a line in Q2 and let's connect then."
  }),
  mk({
    id: 'l19', stage: 'demo', name: 'Rachel Kim', title: 'CTO', company: 'Luma', domain: 'lu.ma', email: 'r.kim@lu.ma', icp: 92, employees: '10-50', funding: 'Series A', industry: 'Events Tech', intent: 'Very High', tags: ['Events', 'B2B'], lastActivity: '1h ago', source: 'Referral', demoDate: '2026-06-15', dealValue: '$48,000',
    reply: 'Excited for the demo. Our team of 3 will join.'
  }),
  mk({
    id: 'l20', stage: 'demo', name: 'Chris Hayes', title: 'VP Product', company: 'PostHog', domain: 'posthog.com', email: 'c.hayes@posthog.com', icp: 91, employees: '50-100', funding: 'Series B', industry: 'Product Analytics', intent: 'Very High', tags: ['Analytics', 'OSS'], lastActivity: '2h ago', demoDate: '2026-06-18', dealValue: '$36,000',
    reply: 'Looking forward to it. Can you also show the API integration?'
  }),
  mk({
    id: 'l21', stage: 'demo', name: 'Diana Pham', title: 'Head of RevOps', company: 'Rippling', domain: 'rippling.com', email: 'd.pham@rippling.com', icp: 88, employees: '1000-5000', funding: 'Series D', industry: 'HR Tech', intent: 'High', tags: ['RevOps', 'Enterprise'], lastActivity: '4h ago', source: 'LinkedIn', demoDate: '2026-06-20', dealValue: '$120,000',
    reply: 'Our CFO will also join for the last 15 minutes.'
  }),
  mk({
    id: 'l22', stage: 'won', name: 'Ben Horowitz', title: 'VP Sales', company: 'Clerk', domain: 'clerk.com', email: 'b.horowitz@clerk.com', icp: 95, employees: '50-100', funding: 'Series B', industry: 'Auth/Identity', intent: 'Very High', tags: ['Auth', 'Enterprise'], lastActivity: '1w ago', source: 'Referral', dealValue: '$72,000', closeDate: '2026-05-28',
    reply: "Let's do it. Send over the contract."
  }),
  // Additional crm contacts
  mk({ id: 'c1', stage: 'crm', name: 'Neha Joshi', title: 'VP Engineering', company: 'Zepto', domain: 'zepto.com', email: 'n.joshi@zepto.com', phone: '+91 98765-00101', icp: 86, employees: '500-1000', funding: 'Series D', industry: 'Quick Commerce', intent: 'High', tags: ['E-commerce', 'B2B'], lastActivity: '1h ago', source: 'LinkedIn' }),
  mk({ id: 'c2', stage: 'crm', name: 'Arjun Mehta', title: 'Head of Product', company: 'Razorpay', domain: 'razorpay.com', email: 'a.mehta@razorpay.com', phone: '+91 98765-00102', icp: 79, employees: '1000-5000', funding: 'Series F', industry: 'Fintech', intent: 'Medium', tags: ['Payments', 'Fintech'], lastActivity: '3h ago', source: 'Cold outreach' }),
  mk({ id: 'c3', stage: 'crm', name: 'Priya Nair', title: 'CTO', company: 'Meesho', domain: 'meesho.com', email: 'p.nair@meesho.com', icp: 83, employees: '1000-5000', funding: 'Series F', industry: 'Social Commerce', intent: 'High', tags: ['Commerce', 'Enterprise'], lastActivity: '5h ago', source: 'Referral' }),
  mk({ id: 'c4', stage: 'crm', name: 'Samuel Torres', title: 'Director of Sales', company: 'Intercom', domain: 'intercom.com', email: 's.torres@intercom.com', icp: 75, employees: '500-1000', funding: 'Series D', industry: 'Customer Success', intent: 'Medium', tags: ['SaaS', 'CS'], lastActivity: '1d ago', source: 'Event' }),
  mk({ id: 'c5', stage: 'crm', name: 'Lena Fischer', title: 'Head of RevOps', company: 'Personio', domain: 'personio.com', email: 'l.fischer@personio.com', icp: 88, employees: '500-1000', funding: 'Series E', industry: 'HR Tech', intent: 'High', tags: ['HR', 'Enterprise'], lastActivity: '2d ago', source: 'LinkedIn' }),
  mk({ id: 'c6', stage: 'crm', name: 'Kevin O\'Brien', title: 'VP of Growth', company: 'Amplitude', domain: 'amplitude.com', email: 'k.obrien@amplitude.com', icp: 81, employees: '500-1000', funding: 'Public', industry: 'Product Analytics', intent: 'High', tags: ['Analytics', 'PLG'], lastActivity: '2h ago', source: 'Webinar' }),
  mk({ id: 'c7', stage: 'crm', name: 'Zara Ahmed', title: 'Engineering Manager', company: 'Grab', domain: 'grab.com', email: 'z.ahmed@grab.com', icp: 77, employees: '5000+', funding: 'Public', industry: 'Super App', intent: 'Medium', tags: ['Mobile', 'Enterprise'], lastActivity: '4h ago' }),
  mk({ id: 'c8', stage: 'crm', name: 'Vikram Subramanian', title: 'Director of Engineering', company: 'PhonePe', domain: 'phonepe.com', email: 'v.subramanian@phonepe.com', icp: 84, employees: '1000-5000', funding: 'Series F', industry: 'Fintech', intent: 'High', tags: ['Payments', 'Scale'], lastActivity: '6h ago', source: 'LinkedIn' }),
  // Additional icp-stage leads for Lead tab richness
  mk({ id: 'li1', stage: 'icp', name: 'Tanvir Hasan', title: 'VP Platform', company: 'Swiggy', domain: 'swiggy.com', email: 't.hasan@swiggy.com', icp: 82, employees: '5000+', funding: 'Pre-IPO', industry: 'Food Tech', intent: 'High', tags: ['Marketplace', 'Scale'], lastActivity: '3h ago', source: 'Cold outreach' }),
  mk({ id: 'li2', stage: 'icp', name: 'Fatima Al-Rashid', title: 'Head of Engineering', company: 'Careem', domain: 'careem.com', email: 'f.alrashid@careem.com', icp: 74, employees: '1000-5000', funding: 'Acquired', industry: 'Mobility', intent: 'Medium', tags: ['Marketplace'], lastActivity: '1d ago', source: 'LinkedIn' }),
  mk({ id: 'li3', stage: 'qualification', name: 'Diego Vega', title: 'CTO', company: 'Kavak', domain: 'kavak.com', email: 'd.vega@kavak.com', icp: 89, employees: '1000-5000', funding: 'Series D', industry: 'Auto Tech', intent: 'Very High', tags: ['Marketplace', 'Enterprise'], lastActivity: '2h ago', source: 'Referral' }),
]

export const SEED_NOTIFS = [
  { id: 'n1', text: 'Yuki Tanaka (Pitch) replied to your email — positive intent detected', lead: 'l16', read: false, ts: '5m ago' },
  { id: 'n2', text: 'Anna Kowalski (Miro) requested a one-pager before Thursday call', lead: 'l17', read: false, ts: '1h ago' },
  { id: 'n3', text: 'Workflow complete: ICP scoring done for 3 leads in queue', lead: null, read: false, ts: '2h ago' },
  { id: 'n4', text: 'Rachel Kim (Luma) confirmed demo for June 15 — 3 attendees', lead: 'l19', read: true, ts: '3h ago' },
  { id: 'n5', text: 'Ben Horowitz (Clerk) signed — $72k ARR closed', lead: 'l22', read: true, ts: '1d ago' },
]

export const DM_META = {
  decision_maker: { label:'Decision Maker', color:'#6366F1', bg:'#EEF2FF', short:'DM' },
  influencer:     { label:'Influencer',     color:'#0EA5E9', bg:'#F0F9FF', short:'INF' },
  champion:       { label:'Champion',       color:'#10B981', bg:'#ECFDF5', short:'CHP' },
  end_user:       { label:'End User',       color:'#F59E0B', bg:'#FFFBEB', short:'USR' },
  blocker:        { label:'Blocker',        color:'#EF4444', bg:'#FEF2F2', short:'BLK' },
  unknown:        { label:'Unknown',        color:'#9CA3AF', bg:'#F3F4F6', short:'?' },
}

export const INTEREST_LEVEL_COLOR = { high:'#10B981', medium:'#6366F1', low:'#9CA3AF' }
export const INTEREST_STAGE_ICON  = { aware:'○', interested:'◎', evaluating:'◑', negotiating:'●', closed:'✓', not_interested:'✕' }

export const DISQ_REASONS = ['Wrong industry', 'Company too small', 'Low intent signal', 'Duplicate lead', 'Bad contact data', 'Competitor / partner', 'Budget misalignment', 'Wrong persona', 'Other']
export const DISQ_TAGS = ['Wrong industry', 'Too small', 'Bad data', 'Duplicate', 'Low intent', 'Wrong persona']
export const DISCARD_REASONS = ['Wrong signal used', 'Tone too salesy', 'Too generic', 'Wrong contact', 'Outdated info', 'Other']

export const SOURCE_QUAL_RATES = {
  'visitor.iq': 68,
  linkedin: 71,
  referral: 80,
  'cold outreach': 55,
  'domain enrich': 85,
  mongodb: 42,
  manual: null,
  backend: null,
}

export const EMAIL_TEMPLATES = [
  {
    label: 'Pain-point opener', subject: 'Quick question about [COMPANY]',
    body: 'Hi [NAME],\n\nI noticed [COMPANY] has been scaling rapidly. Teams at your stage typically hit a wall with [specific pain].\n\nWe helped [Reference company] solve this in 6 weeks — happy to share how.\n\nWorth a 15-min chat?'
  },
  {
    label: 'News hook', subject: 'Saw [COMPANY]\'s recent announcement',
    body: 'Hi [NAME],\n\nCongrats on the recent news — impressive momentum.\n\nOne thing we see at this stage: [insight relevant to their growth].\n\nWe helped [Reference] navigate exactly this. Worth a quick call?'
  },
  {
    label: 'Referral', subject: '[REFERENCE] suggested I reach out',
    body: 'Hi [NAME],\n\n[Reference] thought you\'d find value in what we\'re building.\n\nWe help [persona] at [stage] companies do [outcome] in [timeframe].\n\nOpen to a quick 15 minutes?'
  },
  {
    label: 'ROI-first', subject: 'How [Reference] 3x\'d [metric] in 60 days',
    body: 'Hi [NAME],\n\nQuick one — [Reference] used our platform to [specific outcome] in [timeframe].\n\nGiven [COMPANY]\'s focus on [area], I think we could do something similar.\n\nWant to see the playbook?'
  },
  {
    label: 'Direct ask', subject: '15 minutes — [COMPANY] + [SENDER]',
    body: 'Hi [NAME],\n\n[COMPANY] is on my radar — specifically the work you\'re doing on [specific thing].\n\nWe\'re helping [persona] do [outcome]. I think there\'s a fit.\n\nDo you have 15 minutes this week?'
  },
]

export const REJECT_REASONS = [
  'Not a fit for our ICP', 'Budget constraints', 'Already using a competitor',
  'Wrong timing — check back next quarter', 'No response after 3 attempts',
  'Requested to be removed', 'Company too small', 'Company too large', 'Other',
]
