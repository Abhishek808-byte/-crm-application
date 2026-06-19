import { API_BASE } from '../shared/constants'

export const LeadsApi = {
  list:       (status) => fetch(`${API_BASE}/leads${status ? `?status=${status}` : ''}`).then(r => r.json()),
  get:        (id)     => fetch(`${API_BASE}/leads/${id}`).then(r => r.json()),
  getByRef:   (ref)    => fetch(`${API_BASE}/leads/ref/${encodeURIComponent(ref)}`).then(r => r.json()),
  create:     (body)   => fetch(`${API_BASE}/leads`,       { method: 'POST',  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
  update:     (id, body) => fetch(`${API_BASE}/leads/${id}`, { method: 'PUT',   headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
  patch:      (id, body) => fetch(`${API_BASE}/leads/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
  delete:     (id)     => fetch(`${API_BASE}/leads/${id}`,  { method: 'DELETE' }).then(r => r.json()),

  // Enrichment
  enrich:   (id) => fetch(`${API_BASE}/enrich/${id}`, { method: 'POST' }),
  discover: (names) => fetch(`${API_BASE}/enrich/discover`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names }) }),

  // Workflow
  getWorkflow:  (id)    => fetch(`${API_BASE}/workflow/${id}`).then(r => r.json()),
  saveWorkflow: (id, body) => fetch(`${API_BASE}/workflow/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
  markSent:     (id, body) => fetch(`${API_BASE}/workflow/${id}/sent`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),

  // Products
  getProductInterests: (leadId) => fetch(`${API_BASE}/products/interests/lead/${leadId}`).then(r => r.json()),
  tagInterest:   (body) => fetch(`${API_BASE}/products/interests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
  removeInterest: (leadId, productId) => fetch(`${API_BASE}/products/interests/${leadId}/${productId}`, { method: 'DELETE' }).then(r => r.json()),
}
