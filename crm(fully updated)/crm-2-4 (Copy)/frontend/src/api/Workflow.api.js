import { API_BASE } from '../shared/constants'

export const WorkflowApi = {
  get:    (leadId) => fetch(`${API_BASE}/workflow/${leadId}`).then(r => r.json()),
  save:   (leadId, body) => fetch(`${API_BASE}/workflow/${leadId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
  send:   (leadId, body) => fetch(`${API_BASE}/workflow/${leadId}/sent`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
}
