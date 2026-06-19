import { API_BASE } from '../shared/constants'

export const AccountsApi = {
  list:       (q) => fetch(`${API_BASE}/accounts${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(r => r.json()),
  get:        (id) => fetch(`${API_BASE}/accounts/${id}`).then(r => r.json()),
  byDomain:   (domain) => fetch(`${API_BASE}/accounts/by-domain/${domain}`).then(r => r.json()),
  create:     (body) => fetch(`${API_BASE}/accounts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
  update:     (id, body) => fetch(`${API_BASE}/accounts/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
  summary:    () => fetch(`${API_BASE}/accounts/data/summary`).then(r => r.json()),
}
