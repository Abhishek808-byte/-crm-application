import { API_BASE } from '../shared/constants'

export const AnalyticsApi = {
  qualrate:  () => fetch(`${API_BASE}/analytics/qualrate`).then(r => r.json()),
  sources:   () => fetch(`${API_BASE}/analytics/sources`).then(r => r.json()),
  reviewers: (batchRunId) => fetch(`${API_BASE}/analytics/reviewers${batchRunId ? `?batchRunId=${batchRunId}` : ''}`).then(r => r.json()),
  rejections:() => fetch(`${API_BASE}/analytics/rejections`).then(r => r.json()),
  exportRejected: () => fetch(`${API_BASE}/analytics/export/rejected`),
}
