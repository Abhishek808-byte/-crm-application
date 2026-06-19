import { API_BASE } from '../shared/constants'

export const HomeApi = {
  health: () => fetch(`${API_BASE}/health`).then(r => r.json()),
  getLeads: (status) => fetch(`${API_BASE}/leads${status ? `?status=${status}` : ''}`).then(r => r.json()),
  getAnalytics: () => Promise.all([
    fetch(`${API_BASE}/analytics/qualrate`).then(r => r.json()),
    fetch(`${API_BASE}/analytics/sources`).then(r => r.json()),
  ]).then(([qualrate, sources]) => ({ qualrate, sources })),
}
