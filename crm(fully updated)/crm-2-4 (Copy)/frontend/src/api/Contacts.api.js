import { API_BASE } from '../shared/constants'

export const ContactsApi = {
  list:   (q) => fetch(`${API_BASE}/leads${q ? `?status=${q}` : ''}`).then(r => r.json()),
  get:    (id) => fetch(`${API_BASE}/leads/${id}`).then(r => r.json()),
  update: (id, body) => fetch(`${API_BASE}/leads/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
}
