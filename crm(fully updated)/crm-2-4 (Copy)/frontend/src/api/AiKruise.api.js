/**
 * AI Kruise integration — ERP/CRM Integration Guide v2025-06-03
 *
 * Fill in .env before use:
 *   VITE_AIKRUISE_BASE        https://aikruiseuat.keehoo.ai
 *   VITE_AIKRUISE_WORKFLOW_ID  <your workflow UUID>
 *   VITE_AIKRUISE_JWT          <your SERVICE_JWT>
 *   VITE_AIKRUISE_ASSIGNEE     <approver email>
 *   VITE_AIKRUISE_ORG_ID       <your org ID e.g. ORG-38D1B463>
 */

const BASE             = import.meta.env.VITE_AIKRUISE_BASE                   || ''
const WORKFLOW_ID      = import.meta.env.VITE_AIKRUISE_WORKFLOW_ID             || ''
const CONTENTGEN_WF_ID = import.meta.env.VITE_AIKRUISE_CONTENTGEN_WORKFLOW_ID  || WORKFLOW_ID
const JWT              = import.meta.env.VITE_AIKRUISE_JWT                     || ''
const ORG_ID           = import.meta.env.VITE_AIKRUISE_ORG_ID                  || ''
export const ASSIGNEE  = import.meta.env.VITE_AIKRUISE_ASSIGNEE                || ''

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${JWT}`,
})

const handle = async (res) => {
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText)
    throw new Error(`AI Kruise ${res.status}: ${text}`)
  }
  return res.json()
}

export const AiKruiseApi = {
  // ── 1. Trigger the workflow for one or more leads ────────────────────────
  // Accepts a single lead object OR an array of lead objects.
  startWorkflow: (leads) => {
    const leadsArr = Array.isArray(leads) ? leads : [leads]
    const batchRef = leadsArr.length === 1
      ? (leadsArr[0].leadRef || leadsArr[0]._id || `run-${Date.now()}`)
      : `batch-${Date.now()}`
    return fetch(`${BASE}/api/v1/workflows/${WORKFLOW_ID}/start-service`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        correlation_id: batchRef,
        run_id: `${batchRef}-${Date.now()}`,
        inputs: {
          org_id: ORG_ID,
          leads: leadsArr.map(lead => ({
            lead_ref:       lead.leadRef   || '',
            lead_name:      lead.name      || '',
            lead_email:     lead.email     || '',
            lead_company:   lead.company   || '',
            lead_title:     lead.title     || '',
            lead_industry:  lead.industry  || '',
            lead_source:    lead.source    || '',
            lead_employees: lead.employees || '',
            lead_funding:   lead.funding   || '',
            lead_location:  lead.location  || '',
            lead_domain:    lead.domain    || '',
          })),
        },
      }),
    }).then(handle)
  },

  // ── 1b. Trigger the Content Generation workflow ──────────────────────────
  // inputs = { topic, brand_name, industry, target_audience }
  startContentGenWorkflow: (_leads, _tmpl, _ctx, inputs = {}) => {
    const runRef = `contentgen-${Date.now()}`
    return fetch(`${BASE}/api/v1/workflows/${CONTENTGEN_WF_ID}/start-service`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        correlation_id: runRef,
        run_id: `${runRef}-run`,
        inputs: {
          topic:           inputs.topic           || '',
          brand_name:      inputs.brand_name      || '',
          industry:        inputs.industry        || '',
          target_audience: inputs.target_audience || '',
        },
      }),
    }).then(handle)
  },

  // ── 2. Poll pending human-review tasks ───────────────────────────────────
  pendingTasks: (role = 'Admin', workflowId) =>
    fetch(`${BASE}/api/v1/tasks/service/pending?workflow_id=${workflowId || WORKFLOW_ID}&role=${encodeURIComponent(role)}`, {
      headers: authHeaders(),
    }).then(handle),

  // ── 3. Submit a task decision ────────────────────────────────────────────
  // decision: 'approve' | 'reject' | 'hold' | 'cancel' | 'send_back' | 'submit' | 'done'
  // data: {} for approval tasks, form field values for __wait_form tasks
  completeTask: (taskId, decision, comment = '', actor = {}) =>
    fetch(`${BASE}/api/v1/tasks/${taskId}/complete-service`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        decision,
        comment,
        data: {},
        acted_by: {
          user_id:      actor.userId      || 'crm_user',
          email:        actor.email       || ASSIGNEE,
          display_name: actor.displayName || 'CRM User',
        },
        cancel_other_pending: true,
      }),
    }).then(handle),

  // ── 4. Lightweight status poll — use this in polling loops (cheap) ────────
  // Returns: { instance_id, status, current_node, current_node_label, progress, seq }
  instanceStatus: (instanceId) =>
    fetch(`${BASE}/api/v1/workflows/executions/instance/${instanceId}/status`, {
      headers: authHeaders(),
    }).then(handle),

  // ── 5. Full instance detail — use this when displaying a selected run ─────
  // Returns: { instance_id, status, current_node, context, history[] }
  instanceDetail: (instanceId) =>
    fetch(`${BASE}/api/v1/workflows/executions/workflow_instances/${instanceId}`, {
      headers: authHeaders(),
    }).then(handle),

  // ── 6. Business-step progress — dynamic steps with live status per step ───
  // Returns: { steps[{ id, label, status, type }], overall_status, current_node }
  // Use ?view=business for the simplified human-readable format (not raw canvas graph)
  instanceSteps: (instanceId) =>
    fetch(`${BASE}/api/v1/workflows/executions/instance/${instanceId}/graph?view=business`, {
      headers: authHeaders(),
    }).then(handle),

  // ── 7. List instances filtered to a specific workflow ────────────────────
  workflowRuns: (page = 1, pageSize = 20, workflowId) =>
    fetch(`${BASE}/api/v1/workflows/executions/my-instances?workflow_id=${workflowId || WORKFLOW_ID}&page=${page}&page_size=${pageSize}`, {
      headers: authHeaders(),
    }).then(handle),
}
