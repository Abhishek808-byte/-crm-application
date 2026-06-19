// Central auth token store — holds token in memory AND localStorage.
// In-memory value is the source of truth; localStorage is for persistence across reloads.

let _token = ''
let _orgId  = ''

function sanitize(v) {
  return (!v || v === 'null' || v === 'undefined') ? '' : String(v).trim()
}

export function setAuthToken(token) {
  const clean = sanitize(token)
  if (!clean) return          // never delete an existing token with an empty value — use clearAuth() to wipe
  _token = clean
  localStorage.setItem('lf_token', clean)
}

export function setAuthOrgId(orgId) {
  _orgId = sanitize(orgId)
  if (_orgId) {
    localStorage.setItem('lf_org_id',    _orgId)
    localStorage.setItem('lf_tenant_id', _orgId)
  }
}

export function getAuthToken() {
  if (_token) return _token
  _token = sanitize(localStorage.getItem('lf_token'))
  return _token
}

export function getAuthOrgId() {
  if (_orgId) return _orgId
  _orgId = sanitize(localStorage.getItem('lf_org_id'))
         || sanitize(localStorage.getItem('lf_tenant_id'))
  return _orgId
}

export function clearAuth() {
  _token = ''
  _orgId = ''
  localStorage.removeItem('lf_token')
  localStorage.removeItem('lf_refresh_token')
  localStorage.removeItem('lf_auth_user')
  localStorage.removeItem('lf_org_id')
  localStorage.removeItem('lf_tenant_id')
}

export function isAuthenticated() {
  return !!getAuthToken()
}
