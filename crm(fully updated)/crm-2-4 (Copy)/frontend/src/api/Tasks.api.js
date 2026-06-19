import { API_BASE } from '../shared/constants'

export const TasksApi = {
  runAgent: (leadId, stepId) => fetch(`${API_BASE}/agents/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ leadId, stepId }),
  }),
  getPrompts: () => fetch(`${API_BASE}/prompts`).then(r => r.json()),
  getPrompt:  (key) => fetch(`${API_BASE}/prompts/${key}`).then(r => r.json()),
  savePrompt: (key, body) => fetch(`${API_BASE}/prompts/${key}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
}
