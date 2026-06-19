import { API_BASE } from '../shared/constants'

const BASE = `${API_BASE}/marketing`
const json = { 'Content-Type': 'application/json' }

export const MarketingApi = {
  metrics: ()          => fetch(`${BASE}/metrics`).then(r => r.json()),

  // Campaigns
  campaigns:      ()        => fetch(`${BASE}/campaigns`).then(r => r.json()),
  createCampaign: (body)    => fetch(`${BASE}/campaigns`, { method: 'POST',   headers: json, body: JSON.stringify(body) }).then(r => r.json()),
  updateCampaign: (id, body)=> fetch(`${BASE}/campaigns/${id}`, { method: 'PUT', headers: json, body: JSON.stringify(body) }).then(r => r.json()),
  deleteCampaign: (id)      => fetch(`${BASE}/campaigns/${id}`, { method: 'DELETE' }).then(r => r.json()),

  // Content
  content:        ()        => fetch(`${BASE}/content`).then(r => r.json()),
  createContent:  (body)    => fetch(`${BASE}/content`, { method: 'POST', headers: json, body: JSON.stringify(body) }).then(r => r.json()),
  deleteContent:  (id)      => fetch(`${BASE}/content/${id}`, { method: 'DELETE' }).then(r => r.json()),

  // Posts
  posts:          ()        => fetch(`${BASE}/posts`).then(r => r.json()),
  createPost:     (body)    => fetch(`${BASE}/posts`, { method: 'POST', headers: json, body: JSON.stringify(body) }).then(r => r.json()),
  deletePost:     (id)      => fetch(`${BASE}/posts/${id}`, { method: 'DELETE' }).then(r => r.json()),

  // Timeline
  timeline:       ()        => fetch(`${BASE}/timeline`).then(r => r.json()),
}
