import { API_BASE } from '../shared/constants'

const BASE = `${API_BASE}/content`

const json = (r) => r.json()

export const ContentApi = {
  // Folders
  getFolders:    ()             => fetch(`${BASE}/folders`).then(json),
  createFolder:  (body)         => fetch(`${BASE}/folders`,        { method: 'POST',  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(json),
  updateFolder:  (id, body)     => fetch(`${BASE}/folders/${id}`,  { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(json),
  deleteFolder:  (id)           => fetch(`${BASE}/folders/${id}`,  { method: 'DELETE' }).then(json),

  // Items
  getItems:      (folderId)     => fetch(`${BASE}/items${folderId ? `?folderId=${folderId}` : ''}`).then(json),
  getItem:       (id)           => fetch(`${BASE}/items/${id}`).then(json),
  createItem:    (body)         => fetch(`${BASE}/items`,          { method: 'POST',  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(json),
  updateItem:    (id, body)     => fetch(`${BASE}/items/${id}`,    { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(json),
  deleteItem:    (id)           => fetch(`${BASE}/items/${id}`,    { method: 'DELETE' }).then(json),

  // Stats
  getStats:      ()             => fetch(`${BASE}/stats`).then(json),
}
