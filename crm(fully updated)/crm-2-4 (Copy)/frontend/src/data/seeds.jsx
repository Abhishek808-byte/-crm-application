// ─── Seed data ────────────────────────────────────────────────────────────────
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
