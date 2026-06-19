import { useState, useEffect } from 'react'
import {
  Users, Shield, Building2, Grid3x3, Plus, Search, MoreHorizontal,
  Mail, Pencil, Trash2, ChevronDown, Check, X, UserPlus, Key,
  CheckCircle, Crown, Edit, UserCog, Info, Eye, EyeOff, AlertCircle,
} from 'lucide-react'
import { C } from '../lib/constants'
import { getAuthToken, getAuthOrgId, clearAuth } from '../lib/tokenStore'

const LOCAL_USERS_KEY = 'lf_local_users'
const AUTH_BASE = import.meta.env.VITE_AUTH_BASE || 'http://localhost:8002'
const APP_NAME  = import.meta.env.VITE_IAM_APP_NAME || 'revyn'

function loadLocalUsers() {
  try { return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]') } catch { return [] }
}
function saveLocalUsers(users) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users))
}
function getToken()  { return getAuthToken() }
function getOrgId()  { return getAuthOrgId() }

// Every IAM request carries Content-Type, Application-Name, org_id, and the Bearer token
function iamHeaders(extra = {}) {
  return {
    'Content-Type':     'application/json',
    'Application-Name': APP_NAME,
    'org_id':           getOrgId(),
    'Authorization':    `Bearer ${getToken()}`,
    ...extra,
  }
}

function handleSessionExpired() {
  clearAuth()
  window.location.reload()
}

async function iamFetch(url, options = {}) {
  const res = await fetch(url, { ...options, headers: { ...iamHeaders(), ...(options.headers || {}) } })
  if (res.status === 401) {
    const body = await res.clone().json().catch(() => ({}))
    const msg  = body.message || body.detail || body.error || ''
    // Force-logout if the token itself is bad (not just a permissions issue)
    if (/expired|invalid.*token|token.*invalid|not authenticated|invalid.*header|invalid.*authorization/i.test(msg)) {
      handleSessionExpired()
    }
    throw new Error(msg || 'Unauthorized — check permissions or log in again.')
  }
  return res
}

const CRM_MODULES = [
  { moduleName: 'Contacts',       submodules: ['Contacts List', 'Accounts', 'Companies'] },
  { moduleName: 'Pipeline',       submodules: ['Leads', 'Deals', 'Opportunities'] },
  { moduleName: 'Tasks',          submodules: ['Tasks', 'Follow-ups', 'Reminders'] },
  { moduleName: 'Automation',     submodules: ['Workflows', 'Sequences', 'Email Templates'] },
  { moduleName: 'Analytics',      submodules: ['Reports', 'Dashboards', 'Pipeline Stats'] },
  { moduleName: 'Marketing',      submodules: ['Campaigns', 'ICP Engine', 'Content Hub', 'Calendar'] },
  { moduleName: 'Approvals',      submodules: ['Approval Workflows'] },
  { moduleName: 'Settings',       submodules: ['General', 'Integrations', 'Notifications'] },
  { moduleName: 'Access Control', submodules: ['Users', 'Roles', 'Permissions', 'Tenant'] },
]

// Always send ALL modules + submodules (even with empty actions) — required by IAM update format
function buildPermissionsPayload(roleName, perms, orgId) {
  const permissions = CRM_MODULES.map(mod => {
    const moduleActionSet = new Set()
    const submodules = mod.submodules.map(sub => {
      const p = perms[mod.moduleName]?.[sub] || {}
      const actions = []
      if (p.view)   { actions.push('READ');   moduleActionSet.add('READ') }
      if (p.create) { actions.push('WRITE');  moduleActionSet.add('WRITE') }
      if (p.edit)   { actions.push('PUT');    moduleActionSet.add('PUT') }
      if (p.delete) { actions.push('DELETE'); moduleActionSet.add('DELETE') }
      return { submoduleName: sub, actions }           // always include, even empty
    })
    return { roleName, moduleName: mod.moduleName, moduleActions: [...moduleActionSet], submodules, org_id: orgId }
  })
  return { appName: APP_NAME, permissions }
}

// Parse IAM module response → internal perms state { [moduleName]: { [sub]: {view,create,edit,delete} } }
function parseIamModulePerms(iamModules) {
  const perms = {}
  if (!Array.isArray(iamModules)) return perms
  for (const mod of iamModules) {
    const mName = mod.moduleName || mod.module_name || ''
    if (!mName) continue
    perms[mName] = {}
    for (const sub of (mod.submodules || mod.subModules || [])) {
      const sName = sub.submoduleName || sub.subModName || ''
      if (!sName) continue
      const actions = new Set(sub.actions || [])
      perms[mName][sName] = {
        view:   actions.has('READ'),
        create: actions.has('WRITE'),
        edit:   actions.has('PUT'),
        delete: actions.has('DELETE'),
      }
    }
  }
  return perms
}

// ── Role definitions (not dummy — these are the actual RBAC roles) ────────────

const ROLES_DATA = [
  { id: 'super_admin',       name: 'Super Admin',        desc: 'Unrestricted access to all modules and tenant configuration.' },
  { id: 'admin',             name: 'Admin',              desc: 'Full access except tenant billing and infrastructure settings.' },
  { id: 'sales_manager',     name: 'Sales Manager',      desc: 'Manages pipeline, approves leads, views team analytics.' },
  { id: 'sales_rep',         name: 'Sales Rep',          desc: 'Owns assigned contacts and tasks within the sales pipeline.' },
  { id: 'marketing_manager', name: 'Marketing Manager',  desc: 'Full marketing module access, campaign management.' },
  { id: 'marketing_exec',    name: 'Marketing Exec',     desc: 'Content creation and campaign execution, read-only analytics.' },
  { id: 'approver',          name: 'Approver',           desc: 'Handles human-in-the-loop approval tasks from AI workflows.' },
  { id: 'analyst',           name: 'Analyst',            desc: 'Read-only access to analytics, pipeline stats, and reports.' },
]

const MODULES = [
  { key: 'dashboard',   label: 'Dashboard' },
  { key: 'contacts',    label: 'Contacts' },
  { key: 'pipeline',    label: 'Pipeline' },
  { key: 'tasks',       label: 'Tasks' },
  { key: 'automation',  label: 'Automation' },
  { key: 'analytics',   label: 'Analytics' },
  { key: 'marketing',   label: 'Marketing' },
  { key: 'content_hub', label: 'Content Hub' },
  { key: 'approvals',   label: 'Approvals' },
  { key: 'settings',    label: 'Settings' },
  { key: 'user_mgmt',   label: 'User Management' },
  { key: 'tenants',     label: 'Tenants' },
]

const ACTIONS = ['view', 'create', 'edit', 'delete', 'manage']

const DEFAULT_MATRIX = {
  super_admin:       { dashboard:['view','create','edit','delete','manage'], contacts:['view','create','edit','delete','manage'], pipeline:['view','create','edit','delete','manage'], tasks:['view','create','edit','delete','manage'], automation:['view','create','edit','delete','manage'], analytics:['view','create','edit','delete','manage'], marketing:['view','create','edit','delete','manage'], content_hub:['view','create','edit','delete','manage'], approvals:['view','create','edit','delete','manage'], settings:['view','create','edit','delete','manage'], user_mgmt:['view','create','edit','delete','manage'], tenants:['view','create','edit','delete','manage'] },
  admin:             { dashboard:['view','manage'], contacts:['view','create','edit','delete'], pipeline:['view','create','edit','delete'], tasks:['view','create','edit','delete'], automation:['view','create','edit','delete'], analytics:['view','manage'], marketing:['view','create','edit','delete'], content_hub:['view','create','edit','delete'], approvals:['view','edit'], settings:['view','edit'], user_mgmt:['view','create','edit','delete'], tenants:['view'] },
  sales_manager:     { dashboard:['view'], contacts:['view','create','edit','delete'], pipeline:['view','create','edit','delete','manage'], tasks:['view','create','edit','delete'], automation:['view'], analytics:['view'], marketing:['view'], content_hub:['view'], approvals:['view','edit'], settings:['view'], user_mgmt:[], tenants:[] },
  sales_rep:         { dashboard:['view'], contacts:['view','create','edit'], pipeline:['view','create','edit'], tasks:['view','create','edit'], automation:['view'], analytics:['view'], marketing:[], content_hub:['view'], approvals:['view'], settings:[], user_mgmt:[], tenants:[] },
  marketing_manager: { dashboard:['view'], contacts:['view'], pipeline:['view'], tasks:['view','create'], automation:['view','create','edit'], analytics:['view'], marketing:['view','create','edit','delete','manage'], content_hub:['view','create','edit','delete','manage'], approvals:['view'], settings:['view'], user_mgmt:[], tenants:[] },
  marketing_exec:    { dashboard:['view'], contacts:['view'], pipeline:[], tasks:['view','create'], automation:['view'], analytics:['view'], marketing:['view','create'], content_hub:['view','create','edit'], approvals:[], settings:[], user_mgmt:[], tenants:[] },
  approver:          { dashboard:['view'], contacts:['view'], pipeline:[], tasks:['view'], automation:[], analytics:[], marketing:[], content_hub:[], approvals:['view','edit','manage'], settings:[], user_mgmt:[], tenants:[] },
  analyst:           { dashboard:['view'], contacts:['view'], pipeline:['view'], tasks:['view'], automation:['view'], analytics:['view','manage'], marketing:['view'], content_hub:['view'], approvals:['view'], settings:[], user_mgmt:[], tenants:[] },
}

// ── Shared primitives ─────────────────────────────────────────────────────────

function Initials({ name = '?', size = 32 }) {
  const parts = name.trim().split(' ').filter(Boolean)
  const letters = parts.length >= 2 ? parts[0][0] + parts[1][0] : (parts[0]?.[0] || '?')
  return (
    <div style={{ width:size, height:size, borderRadius:'50%', background:'#F3F4F6', border:'1px solid #E5E7EB', display:'flex', alignItems:'center', justifyContent:'center', fontSize:size*0.34, fontWeight:600, color:'#374151', flexShrink:0, letterSpacing:-.5 }}>
      {letters.toUpperCase()}
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label style={{ display:'block', fontSize:10.5, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.6, marginBottom:5 }}>{label}</label>
      {children}
    </div>
  )
}

function TextInput({ value, onChange, placeholder, type = 'text', style: sx = {} }) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{ width:'100%', padding:'8px 11px', borderRadius:7, border:`1px solid #D1D5DB`, fontSize:13, color:C.text, outline:'none', background:'#fff', boxSizing:'border-box', ...sx }}
      onFocus={e => e.target.style.borderColor = C.primary}
      onBlur={e => e.target.style.borderColor = '#D1D5DB'} />
  )
}

function SelectInput({ value, onChange, options, style: sx = {} }) {
  return (
    <div style={{ position:'relative', ...sx }}>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{ width:'100%', padding:'8px 28px 8px 10px', borderRadius:7, border:`1px solid #D1D5DB`, fontSize:13, color:C.text, outline:'none', background:'#fff', cursor:'pointer', appearance:'none', WebkitAppearance:'none', boxSizing:'border-box' }}>
        {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
      <ChevronDown size={12} color={C.light} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', pointerEvents:'none' }} />
    </div>
  )
}

function ErrMsg({ children }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:4, marginTop:4, fontSize:11.5, color:C.red }}>
      <AlertCircle size={11} /> {children}
    </div>
  )
}

function Modal({ title, subtitle, onClose, onConfirm, confirmLabel, children, loading = false, apiError = '' }) {
  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.25)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center' }} onClick={!loading ? onClose : undefined}>
      <div style={{ background:'#fff', borderRadius:12, width:440, maxWidth:'92vw', boxShadow:'0 20px 60px rgba(0,0,0,.14)', overflow:'hidden' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding:'18px 20px 14px', borderBottom:`1px solid ${C.borderLight}` }}>
          <div style={{ fontSize:15, fontWeight:700, color:C.text }}>{title}</div>
          {subtitle && <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>{subtitle}</div>}
        </div>
        <div style={{ padding:'18px 20px' }}>
          {apiError && (
            <div style={{ display:'flex', alignItems:'flex-start', gap:8, padding:'10px 12px', background:'#FEF2F2', border:'1px solid #FECACA', borderRadius:7, marginBottom:14 }}>
              <AlertCircle size={13} color={C.red} style={{ flexShrink:0, marginTop:1 }} />
              <span style={{ fontSize:12.5, color:C.red, lineHeight:1.5 }}>{apiError} — user saved locally, IAM sync pending.</span>
            </div>
          )}
          {children}
        </div>
        <div style={{ display:'flex', justifyContent:'flex-end', gap:8, padding:'12px 20px', borderTop:`1px solid ${C.borderLight}` }}>
          <button onClick={onClose} disabled={loading} style={{ padding:'7px 14px', borderRadius:7, border:`1px solid ${C.border}`, background:'#fff', fontSize:13, fontWeight:500, color:C.sub, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .5 : 1 }}>Cancel</button>
          <button onClick={onConfirm} disabled={loading}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 18px', borderRadius:7, border:'none', background: loading ? C.muted : C.primary, color:'#fff', fontSize:13, fontWeight:600, cursor: loading ? 'not-allowed' : 'pointer', minWidth:100, justifyContent:'center' }}>
            {loading
              ? <><span style={{ width:12, height:12, border:'2px solid rgba(255,255,255,.4)', borderTopColor:'#fff', borderRadius:'50%', display:'inline-block', animation:'spin .7s linear infinite' }} /> Creating…</>
              : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Users Tab ─────────────────────────────────────────────────────────────────

function UsersTab() {
  const [users, setUsers]       = useState(loadLocalUsers)
  const [search, setSearch]     = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [showInvite, setShowInvite]     = useState(false)
  const [invite, setInvite]           = useState({ name:'', email:'', password:'', confirmPassword:'' })
  const [inviteErrors, setInviteErrors] = useState({})
  const [inviteApiError, setInviteApiError] = useState('')
  const [inviting, setInviting]       = useState(false)
  const [showPw, setShowPw]           = useState(false)
  const [showCPw, setShowCPw]         = useState(false)
  const [menuOpen, setMenuOpen]       = useState(null)
  const [menuPos,  setMenuPos]        = useState({ top:0, right:0 })
  const [editUser, setEditUser]       = useState(null)   // user being edited in modal
  const [editForm, setEditForm]       = useState({ name:'', role:'' })
  const [editSaving, setEditSaving]   = useState(false)
  // Full-page role assignment (opened from ⋯ → Change role)
  const [assignView, setAssignView]   = useState(null)   // { user } when open
  const [assignRoleName, setAssignRoleName]   = useState('')
  const [assignDesc,     setAssignDesc]       = useState('')
  const [assignDefault,  setAssignDefault]    = useState(false)
  const [assignPerms,    setAssignPerms]      = useState({})
  const [assignSaving,   setAssignSaving]     = useState(false)
  const [assignError,    setAssignError]      = useState('')
  const [iamRoles,       setIamRoles]         = useState([])
  // OTP verification step
  const [inviteStep, setInviteStep]   = useState(1)   // 1 = form, 2 = OTP
  const [otp, setOtp]                 = useState('')
  const [otpError, setOtpError]       = useState('')
  const [pendingIamUserId, setPendingIamUserId] = useState('')

  useEffect(() => { saveLocalUsers(users) }, [users])

  useEffect(() => {
    const orgId = getOrgId()
    if (!orgId) return

    // Fetch real IAM users for this org+app
    fetch(`${AUTH_BASE}/api/mt/organizations/${orgId}/${APP_NAME}/users`, { headers: iamHeaders() })
      .then(r => r.json())
      .then(data => {
        const list = Array.isArray(data) ? data : (data.users || data.data || [])
        if (!list.length) return
        const mapped = list.map(u => ({
          id:        u.userID   || u.user_id   || u._id   || u.id   || u.email,
          iamId:     u.userID   || u.user_id   || u._id   || u.id   || '',
          name:      u.userName || u.user_name || u.name  || u.email || 'Unknown',
          email:     u.email    || '',
          role:      u.role_names?.[0] || u.roleName || u.role || '',
          status:    u.isActive === false ? 'inactive' : 'active',
          lastLogin: u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : '—',
          source:    'iam',
        }))
        setUsers(prev => {
          // Merge: IAM users take priority; keep local-only users not in IAM
          const iamEmails = new Set(mapped.map(u => u.email.toLowerCase()))
          const localOnly = prev.filter(u => !iamEmails.has(u.email.toLowerCase()))
          return [...mapped, ...localOnly]
        })
      })
      .catch(() => {})

    // Fetch roles for this org+app (silently skip if no permission)
    fetch(`${AUTH_BASE}/api/organizations/${orgId}/${APP_NAME}/roles`, { headers: iamHeaders() })
      .then(async r => {
        if (!r.ok) return
        const data = await r.json().catch(() => ({}))
        const list = Array.isArray(data) ? data : (data.roles || data.data || [])
        setIamRoles(list)
      })
      .catch(() => {})
  }, [])
  useEffect(() => {
    if (!menuOpen) return
    const close = () => setMenuOpen(null)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  const filtered = users.filter(u => {
    const q = search.toLowerCase()
    const matchQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    const matchR = roleFilter === 'all' || u.role === roleFilter
    return matchQ && matchR
  })

  const resetInviteModal = () => {
    setInvite({ name:'', email:'', password:'', confirmPassword:'' })
    setInviteErrors({})
    setInviteApiError('')
    setOtp(''); setOtpError('')
    setInviteStep(1)
    setPendingIamUserId('')
    setShowPw(false); setShowCPw(false)
    setShowInvite(false)
  }

  const validateInvite = () => {
    const e = {}
    if (!invite.name.trim())                                             e.name    = 'Full name is required'
    if (!invite.email)                                                   e.email   = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(invite.email))                        e.email   = 'Enter a valid email'
    else if (users.find(u => u.email.toLowerCase() === invite.email.toLowerCase())) e.email = 'A user with this email already exists'
    if (!invite.password)                                                e.password = 'Password is required'
    else if (invite.password.length < 8)                                 e.password = 'Minimum 8 characters'
    if (invite.password !== invite.confirmPassword)                      e.confirmPassword = 'Passwords do not match'
    setInviteErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Step 1: Register → sends OTP to email ──────────────────────────────────
  const handleRegister = async () => {
    if (!validateInvite()) return
    setInviting(true)
    setInviteApiError('')

    try {
      const regRes = await fetch(`${AUTH_BASE}/api/auth/register`, {
        method: 'POST',
        headers: iamHeaders(),
        body: JSON.stringify({
          email:    invite.email.trim().toLowerCase(),
          password: invite.password,
          name:     invite.name.trim(),
        }),
      })
      const regData = await regRes.json().catch(() => ({}))
      if (!regRes.ok) throw new Error(regData.message || regData.detail || 'Registration failed')
      setPendingIamUserId(regData.userID || regData.user_id || '')
      setInviteStep(2)
    } catch (err) {
      setInviteApiError(err.message || 'Something went wrong')
    } finally {
      setInviting(false)
    }
  }

  // ── Step 2: Verify OTP → assign org → save locally ─────────────────────────
  const handleVerifyOtp = async () => {
    if (!otp.trim()) { setOtpError('Enter the verification code'); return }
    setOtpError('')
    setInviting(true)

    const email = invite.email.trim().toLowerCase()
    const orgId = getOrgId()

    try {
      // Verify email OTP
      const verRes = await fetch(`${AUTH_BASE}/api/auth/verify-email`, {
        method: 'POST',
        headers: iamHeaders(),
        body: JSON.stringify({ email, otp }),
      })
      const verData = await verRes.json().catch(() => ({}))
      if (!verRes.ok) throw new Error(verData.message || verData.detail || 'Invalid or expired code')

      // Assign to org
      if (orgId && pendingIamUserId) {
        await fetch(`${AUTH_BASE}/api/auth/assign_organizations`, {
          method: 'POST',
          headers: iamHeaders({ 'User_Id': pendingIamUserId }),
          body: JSON.stringify({ org_id: orgId, user_id: pendingIamUserId }),
        }).catch(() => {})
      }

      // Save locally — user can now log in
      const newUser = {
        id:        pendingIamUserId || ('u' + Date.now()),
        iamUserId: pendingIamUserId,
        name:      invite.name.trim(),
        email,
        password:  invite.password,
        tenantID:  orgId,
        status:    'active',
        lastLogin: 'Never',
        createdAt: new Date().toISOString(),
      }
      setUsers(u => [newUser, ...u])
      resetInviteModal()
    } catch (err) {
      setOtpError(err.message || 'Verification failed. Try again.')
    } finally {
      setInviting(false)
    }
  }

  const handleInvite = () => inviteStep === 1 ? handleRegister() : handleVerifyOtp()

  const STATUS = {
    active:   { label: 'Active',   dot: C.green },
    pending:  { label: 'Pending',  dot: C.amber },
    inactive: { label: 'Inactive', dot: C.muted },
  }

  // ── Assign Role helpers ───────────────────────────────────────────────────────
  const toggleAssignPerm = (mod, sub, action) => {
    setAssignPerms(p => {
      const sp = p[mod]?.[sub] || { view:false, create:false, edit:false, delete:false }
      return { ...p, [mod]: { ...p[mod], [sub]: { ...sp, [action]: !sp[action] } } }
    })
  }
  const toggleAssignFull = (mod, sub) => {
    setAssignPerms(p => {
      const sp = p[mod]?.[sub] || { view:false, create:false, edit:false, delete:false }
      const full = sp.view && sp.create && sp.edit && sp.delete
      return { ...p, [mod]: { ...p[mod], [sub]: { view:!full, create:!full, edit:!full, delete:!full } } }
    })
  }
  const countAssignSelected = () => {
    let n = 0
    for (const m of CRM_MODULES)
      for (const s of m.submodules) {
        const sp = assignPerms[m.moduleName]?.[s] || {}
        if (sp.view) n++; if (sp.create) n++; if (sp.edit) n++; if (sp.delete) n++
      }
    return n
  }
  const handleAssignSave = async () => {
    if (!assignRoleName.trim()) { setAssignError('Role name is required'); return }
    const orgId = getOrgId()
    if (!orgId) { setAssignError('No organisation ID found — please log out and log back in.'); return }
    setAssignError(''); setAssignSaving(true)
    try {
      // 1. Create role
      const roleRes = await iamFetch(`${AUTH_BASE}/api/organizations/roles`, {
        method: 'POST',
        body: JSON.stringify({ orgID: orgId, roleName: assignRoleName.trim(), appName: APP_NAME, description: assignDesc.trim(), isDefault: assignDefault }),
      })
      const roleData = await roleRes.json().catch(() => ({}))
      if (!roleRes.ok) {
        const msg = roleData.message || roleData.detail || roleData.error || roleData.msg || JSON.stringify(roleData)
        throw new Error(`${roleRes.status}: ${msg}`)
      }

      // 2. Set permissions (always — all modules sent)
      const payload = buildPermissionsPayload(assignRoleName.trim(), assignPerms, orgId)
      await iamFetch(`${AUTH_BASE}/api/role-module-permissions`, {
        method: 'POST', body: JSON.stringify(payload),
      })

      // 3. Assign role to user
      await iamFetch(`${AUTH_BASE}/api/auth/add-role-to-user`, {
        method: 'POST',
        body: JSON.stringify({ email: assignView.user.email, roleName: assignRoleName.trim() }),
      })

      setUsers(us => us.map(u => u.id === assignView.user.id ? { ...u, role: assignRoleName.trim() } : u))
      setAssignView(null); setAssignRoleName(''); setAssignDesc(''); setAssignDefault(false); setAssignPerms({})
    } catch (err) {
      setAssignError(err.message || 'Something went wrong')
    } finally {
      setAssignSaving(false)
    }
  }

  // ── Full-page assign role view ────────────────────────────────────────────────
  if (assignView) {
    const COL_W = 72
    return (
      <div style={{ maxWidth: 860 }}>
        <button onClick={() => { setAssignView(null); setAssignRoleName(''); setAssignDesc(''); setAssignDefault(false); setAssignPerms({}); setAssignError('') }}
          style={{ display:'flex', alignItems:'center', gap:5, background:'none', border:'none', cursor:'pointer', color:C.muted, fontSize:13, marginBottom:20, padding:0 }}>
          ← Go back
        </button>

        <div style={{ marginBottom:24 }}>
          <div style={{ fontSize:18, fontWeight:700, color:C.text, marginBottom:4 }}>Assign Role</div>
          <div style={{ fontSize:13, color:C.muted }}>Create and assign a role to <strong style={{ color:C.sub }}>{assignView.user.name}</strong>.</div>
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:18, marginBottom:28 }}>
          {/* Role selector dropdown */}
          <div>
            <label style={{ display:'block', fontSize:13, fontWeight:500, color:C.text, marginBottom:6 }}>
              Select role <span style={{ color:'#EF4444' }}>*</span>
            </label>
            {/* Combine IAM-fetched roles + static suggestions, deduplicated */}
            {(() => {
              const iamNames  = iamRoles.map(r => r.roleName || r.name).filter(Boolean)
              const staticNames = ROLES_DATA.map(r => r.name)
              const all = [...new Set([...iamNames, ...staticNames])]
              return (
                <div style={{ position:'relative' }}>
                  <select
                    value={assignRoleName}
                    onChange={e => { setAssignRoleName(e.target.value); setAssignError('') }}
                    style={{ width:'100%', padding:'9px 36px 9px 12px', borderRadius:7, border:`1px solid ${assignError && !assignRoleName.trim() ? '#EF4444' : '#D1D5DB'}`, fontSize:13.5, color: assignRoleName ? C.text : C.muted, outline:'none', background:'#fff', cursor:'pointer', appearance:'none', WebkitAppearance:'none', boxSizing:'border-box' }}>
                    <option value="">— Choose or type a role below —</option>
                    {iamNames.length > 0 && (
                      <optgroup label="Available roles">
                        {iamNames.map((n, i) => <option key={i} value={n}>{n}</option>)}
                      </optgroup>
                    )}
                    <optgroup label="Suggested roles">
                      {staticNames.filter(n => !iamNames.includes(n)).map((n, i) => <option key={i} value={n}>{n}</option>)}
                    </optgroup>
                  </select>
                  <ChevronDown size={14} color={C.muted} style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', pointerEvents:'none' }} />
                </div>
              )
            })()}
            <div style={{ marginTop:6, fontSize:11.5, color:C.muted }}>
              Or type a custom role name below
            </div>
          </div>

          {/* Role name text input (custom / override) */}
          <div>
            <label style={{ display:'block', fontSize:13, fontWeight:500, color:C.text, marginBottom:6 }}>
              Role name <span style={{ color:'#EF4444' }}>*</span>
            </label>
            <input value={assignRoleName} onChange={e => { setAssignRoleName(e.target.value); setAssignError('') }} placeholder="e.g. Viewer"
              style={{ width:'100%', padding:'9px 12px', borderRadius:7, border:`1px solid ${assignError && !assignRoleName.trim() ? '#EF4444' : '#D1D5DB'}`, fontSize:13.5, color:C.text, outline:'none', boxSizing:'border-box', background:'#fff' }}
              onFocus={e => e.target.style.borderColor=C.primary}
              onBlur={e => e.target.style.borderColor=(assignError && !assignRoleName.trim()) ? '#EF4444' : '#D1D5DB'} />
          </div>
          <div>
            <label style={{ display:'block', fontSize:13, fontWeight:500, color:C.text, marginBottom:6 }}>Description</label>
            <textarea value={assignDesc} onChange={e => setAssignDesc(e.target.value.slice(0,500))} placeholder="Max. 500 characters." rows={3}
              style={{ width:'100%', padding:'9px 12px', borderRadius:7, border:`1px solid #D1D5DB`, fontSize:13, color:C.text, outline:'none', resize:'vertical', boxSizing:'border-box', fontFamily:'inherit', background:'#fff' }}
              onFocus={e => e.target.style.borderColor=C.primary}
              onBlur={e => e.target.style.borderColor='#D1D5DB'} />
            <div style={{ fontSize:11.5, color:C.light, marginTop:3 }}>{assignDesc.length}/500</div>
          </div>
          <label style={{ display:'flex', alignItems:'center', gap:9, cursor:'pointer', userSelect:'none' }}>
            <input type="checkbox" checked={assignDefault} onChange={e => setAssignDefault(e.target.checked)} style={{ width:15, height:15, cursor:'pointer', accentColor:C.primary }} />
            <span style={{ fontSize:13, color:C.text }}>Set as default role for new users</span>
          </label>
        </div>

        {/* Permissions matrix */}
        <div style={{ background:'#fff', border:`1px solid ${C.border}`, borderRadius:10, overflow:'hidden', marginBottom:20 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'11px 16px', borderBottom:`1px solid ${C.border}`, background:C.bg }}>
            <span style={{ fontSize:14, fontWeight:700, color:C.text }}>Permissions</span>
            <span style={{ fontSize:12, color:C.muted }}>{countAssignSelected()} permissions selected</span>
          </div>
          {CRM_MODULES.map((mod, mi) => (
            <div key={mod.moduleName} style={{ borderBottom: mi < CRM_MODULES.length-1 ? `1px solid ${C.border}` : 'none' }}>
              <div style={{ padding:'8px 16px', background:'#F9FAFB', borderBottom:`1px solid ${C.borderLight}` }}>
                <span style={{ fontSize:12.5, fontWeight:700, color:C.sub }}>{mod.moduleName}</span>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:`1fr ${COL_W}px ${COL_W}px ${COL_W}px ${COL_W}px ${COL_W}px`, padding:'5px 16px', borderBottom:`1px solid ${C.borderLight}`, background:'#FAFAFA' }}>
                <span style={{ fontSize:10, fontWeight:700, color:C.light, letterSpacing:.6, textTransform:'uppercase' }}>PARTICULARS</span>
                {['FULL','VIEW','CREATE','EDIT','DELETE'].map(h => (
                  <span key={h} style={{ fontSize:10, fontWeight:700, color:C.light, letterSpacing:.6, textTransform:'uppercase', textAlign:'center' }}>{h}</span>
                ))}
              </div>
              {mod.submodules.map((sub, si) => {
                const sp = assignPerms[mod.moduleName]?.[sub] || { view:false, create:false, edit:false, delete:false }
                const isFull = sp.view && sp.create && sp.edit && sp.delete
                return (
                  <div key={sub}
                    style={{ display:'grid', gridTemplateColumns:`1fr ${COL_W}px ${COL_W}px ${COL_W}px ${COL_W}px ${COL_W}px`, padding:'9px 16px', borderBottom: si < mod.submodules.length-1 ? `1px solid ${C.borderLight}` : 'none', alignItems:'center' }}
                    onMouseEnter={e => e.currentTarget.style.background='#F8FAFC'}
                    onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                    <span style={{ fontSize:13, color:C.text }}>{sub}</span>
                    {[
                      { key:'full',   checked:isFull,     onChange:() => toggleAssignFull(mod.moduleName, sub) },
                      { key:'view',   checked:sp.view,    onChange:() => toggleAssignPerm(mod.moduleName, sub,'view') },
                      { key:'create', checked:sp.create,  onChange:() => toggleAssignPerm(mod.moduleName, sub,'create') },
                      { key:'edit',   checked:sp.edit,    onChange:() => toggleAssignPerm(mod.moduleName, sub,'edit') },
                      { key:'delete', checked:sp.delete,  onChange:() => toggleAssignPerm(mod.moduleName, sub,'delete') },
                    ].map(col => (
                      <div key={col.key} style={{ display:'flex', justifyContent:'center' }}>
                        <input type="checkbox" checked={col.checked} onChange={col.onChange} style={{ width:16, height:16, cursor:'pointer', accentColor:C.primary }} />
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        {assignError && (
          <div style={{ padding:'9px 12px', background:'#FEF2F2', border:`1px solid #FECACA`, borderRadius:7, fontSize:13, color:'#B91C1C', marginBottom:14 }}>
            {assignError}
          </div>
        )}

        <div style={{ display:'flex', gap:10, justifyContent:'flex-end', paddingBottom:32 }}>
          <button onClick={() => setAssignView(null)}
            style={{ padding:'8px 18px', borderRadius:7, border:`1px solid ${C.border}`, background:'#fff', fontSize:13, fontWeight:500, color:C.sub, cursor:'pointer' }}>
            Cancel
          </button>
          <button onClick={handleAssignSave} disabled={assignSaving}
            style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 22px', borderRadius:7, border:'none', background: assignSaving ? C.muted : C.primary, color:'#fff', fontSize:13, fontWeight:600, cursor: assignSaving ? 'not-allowed' : 'pointer' }}>
            {assignSaving
              ? <><span style={{ display:'inline-block', width:13, height:13, border:'2px solid rgba(255,255,255,.35)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin .7s linear infinite' }} /> Saving…</>
              : 'Save & Assign'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Toolbar */}
      <div style={{ display:'flex', gap:8, marginBottom:16, alignItems:'center' }}>
        <div style={{ position:'relative', flex:1, maxWidth:300 }}>
          <Search size={13} color={C.light} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', pointerEvents:'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or email…"
            style={{ width:'100%', padding:'7px 11px 7px 30px', borderRadius:7, border:`1px solid #D1D5DB`, fontSize:13, color:C.text, outline:'none', background:'#fff', boxSizing:'border-box' }}
            onFocus={e => e.target.style.borderColor = C.primary}
            onBlur={e => e.target.style.borderColor = '#D1D5DB'} />
        </div>
        <SelectInput value={roleFilter} onChange={setRoleFilter}
          options={[{v:'all',l:'All roles'}, ...ROLES_DATA.map(r => ({v:r.id, l:r.name}))]}
          style={{ width:160 }} />
        <div style={{ flex:1 }} />
        <button onClick={() => setShowInvite(true)}
          style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderRadius:7, border:'none', background:C.primary, color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer', flexShrink:0 }}>
          <UserPlus size={13} /> Invite User
        </button>
      </div>

      {/* Table */}
      <div style={{ background:'#fff', border:`1px solid ${C.border}`, borderRadius:10, overflow:'hidden' }}>
        <table style={{ width:'100%', borderCollapse:'collapse' }}>
          <thead>
            <tr style={{ background:C.bg, borderBottom:`1px solid ${C.border}` }}>
              {['User','Role','Status','Last Login',''].map((h, i) => (
                <th key={i} style={{ padding:'9px 16px', textAlign:'left', fontSize:10.5, fontWeight:700, color:C.muted, letterSpacing:.6, textTransform:'uppercase', whiteSpace:'nowrap', width:h===''?48:'auto' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding:'56px 0', textAlign:'center' }}>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:10 }}>
                    <div style={{ width:44, height:44, borderRadius:12, background:C.bg, border:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Users size={20} color={C.lighter} />
                    </div>
                    <div style={{ fontSize:13.5, fontWeight:600, color:C.sub }}>No users yet</div>
                    <div style={{ fontSize:12.5, color:C.muted }}>Invite your team to get started.</div>
                    <button onClick={() => setShowInvite(true)}
                      style={{ marginTop:4, padding:'7px 16px', borderRadius:7, border:'none', background:C.primary, color:'#fff', fontSize:12.5, fontWeight:600, cursor:'pointer' }}>
                      Invite first user
                    </button>
                  </div>
                </td>
              </tr>
            ) : filtered.map((u, idx) => {
              const st = STATUS[u.status] || STATUS.inactive
              const role = ROLES_DATA.find(r => r.id === u.role)
              return (
                <tr key={u.id} style={{ borderBottom: idx < filtered.length-1 ? `1px solid ${C.borderLight}` : 'none' }}
                  onMouseEnter={e => e.currentTarget.style.background=C.bg}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                  <td style={{ padding:'11px 16px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <Initials name={u.name} size={34} />
                      <div>
                        <div style={{ fontSize:13, fontWeight:600, color:C.text }}>{u.name}</div>
                        <div style={{ fontSize:11.5, color:C.muted, marginTop:1 }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding:'11px 16px' }}>
                    <span style={{ fontSize:12.5, color:C.sub, fontWeight:500 }}>{role?.name || u.role}</span>
                  </td>
                  <td style={{ padding:'11px 16px' }}>
                    <span style={{ display:'inline-flex', alignItems:'center', gap:5, fontSize:12.5, color:C.sub }}>
                      <span style={{ width:6, height:6, borderRadius:'50%', background:st.dot, flexShrink:0 }} />
                      {st.label}
                    </span>
                  </td>
                  <td style={{ padding:'11px 16px', fontSize:12.5, color:C.muted }}>{u.lastLogin}</td>
                  <td style={{ padding:'11px 16px' }}>
                    <button
                      onClick={e => {
                        if (menuOpen === u.id) { setMenuOpen(null); return }
                        const rect = e.currentTarget.getBoundingClientRect()
                        setMenuPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right })
                        setMenuOpen(u.id)
                      }}
                      style={{ width:28, height:28, borderRadius:6, border:`1px solid ${C.border}`, background:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', color:C.muted }}>
                      <MoreHorizontal size={13} />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {users.length > 0 && (
        <div style={{ marginTop:8, fontSize:11.5, color:C.muted }}>{filtered.length} of {users.length} users</div>
      )}

      {/* ── Floating row menu (fixed so it escapes overflow:hidden) ─────────── */}
      {menuOpen && (() => {
        const u = users.find(x => x.id === menuOpen)
        if (!u) return null
        return (
          <div
            onMouseDown={e => e.stopPropagation()}
            style={{ position:'fixed', top: menuPos.top, right: menuPos.right, width:168, background:'#fff', border:`1px solid ${C.border}`, borderRadius:9, boxShadow:'0 8px 24px rgba(15,23,42,.12)', zIndex:9999, overflow:'hidden' }}>
            {[
              { icon:Edit,   label:'Edit user',     red:false, action: () => { setEditUser(u); setEditForm({ name: u.name, role: u.role || '' }); setMenuOpen(null) } },
              { icon:Key,    label:'Change role',   red:false, action: () => { setAssignView({ user: u }); setMenuOpen(null) } },
              { icon:Mail,   label:'Resend invite', red:false, show: u.status==='pending', action: () => setMenuOpen(null) },
              { icon:Trash2, label:'Remove',        red:true,  action: () => { setUsers(us => us.filter(x => x.id !== u.id)); setMenuOpen(null) } },
            ].filter(x => x.show !== false).map((item, i) => (
              <div key={i}
                onMouseDown={e => { e.stopPropagation(); item.action() }}
                style={{ display:'flex', alignItems:'center', gap:8, padding:'9px 13px', cursor:'pointer', fontSize:12.5, fontWeight:500, color:item.red ? C.red : C.sub }}
                onMouseEnter={e => e.currentTarget.style.background=item.red ? '#FEF2F2' : C.bg}
                onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                <item.icon size={12} strokeWidth={2} /> {item.label}
              </div>
            ))}
          </div>
        )
      })()}

      {/* ── Edit user modal ──────────────────────────────────────────────────── */}
      {editUser && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.45)', zIndex:500, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#fff', borderRadius:14, padding:'28px 32px', width:400, boxShadow:'0 20px 60px rgba(0,0,0,.2)' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
              <div>
                <div style={{ fontSize:16, fontWeight:700, color:C.text }}>Edit User</div>
                <div style={{ fontSize:12.5, color:C.muted, marginTop:2 }}>{editUser.email}</div>
              </div>
              <button onClick={() => setEditUser(null)} style={{ background:'none', border:'none', cursor:'pointer', color:C.muted, padding:4 }}><X size={18}/></button>
            </div>

            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {/* Name */}
              <div>
                <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:C.text, marginBottom:5 }}>Full Name</label>
                <input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                  style={{ width:'100%', padding:'9px 12px', borderRadius:8, border:`1px solid ${C.border}`, fontSize:13.5, color:C.text, outline:'none', boxSizing:'border-box', background:'#fff' }}
                  onFocus={e => e.target.style.borderColor=C.primary}
                  onBlur={e => e.target.style.borderColor=C.border} />
              </div>

              {/* Email — read only */}
              <div>
                <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:C.text, marginBottom:5 }}>Email</label>
                <input value={editUser.email} disabled
                  style={{ width:'100%', padding:'9px 12px', borderRadius:8, border:`1px solid ${C.border}`, fontSize:13.5, color:C.muted, outline:'none', boxSizing:'border-box', background:C.bg, cursor:'not-allowed' }} />
              </div>

              {/* Role */}
              <div>
                <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:C.text, marginBottom:5 }}>Role</label>
                <select value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
                  style={{ width:'100%', padding:'9px 12px', borderRadius:8, border:`1px solid ${C.border}`, fontSize:13.5, color:C.text, outline:'none', background:'#fff', cursor:'pointer' }}>
                  <option value="">— Select role —</option>
                  {ROLES_DATA.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  {iamRoles.filter(r => !ROLES_DATA.find(s => s.id === (r.roleName || r.name))).map((r, i) => (
                    <option key={'iam_'+i} value={r.roleName || r.name}>{r.roleName || r.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:24 }}>
              <button onClick={() => setEditUser(null)}
                style={{ padding:'8px 20px', borderRadius:8, border:`1px solid ${C.border}`, background:'#fff', fontSize:13, fontWeight:600, color:C.sub, cursor:'pointer' }}>
                Cancel
              </button>
              <button disabled={editSaving} onClick={async () => {
                if (!editForm.name.trim()) return
                setEditSaving(true)
                try {
                  await iamFetch(`${AUTH_BASE}/api/organizations/${getOrgId()}/users/${editUser.iamId || editUser.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ name: editForm.name.trim(), role: editForm.role, appName: APP_NAME }),
                  }).catch(() => {})
                  setUsers(us => us.map(x => x.id === editUser.id ? { ...x, name: editForm.name.trim(), role: editForm.role || x.role } : x))
                  setEditUser(null)
                } finally { setEditSaving(false) }
              }}
                style={{ padding:'8px 20px', borderRadius:8, border:'none', background: editSaving ? C.muted : C.primary, fontSize:13, fontWeight:600, color:'#fff', cursor: editSaving ? 'not-allowed' : 'pointer' }}>
                {editSaving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showInvite && (
        <Modal
          title={inviteStep === 1 ? 'Create User Account' : 'Verify Email Address'}
          subtitle={inviteStep === 1
            ? 'Enter the new user\'s details. A verification code will be sent to their email.'
            : `We sent a 6-digit code to ${invite.email.trim().toLowerCase()}`}
          onClose={resetInviteModal}
          onConfirm={handleInvite}
          confirmLabel={inviteStep === 1 ? 'Create & Send Code' : 'Verify & Activate'}
          loading={inviting}
          apiError={inviteStep === 1 ? inviteApiError : ''}
        >
          {inviteStep === 1 ? (
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <Field label="Full Name">
                <TextInput value={invite.name} onChange={v => { setInvite(x => ({...x, name:v})); setInviteErrors(e => ({...e, name:''})) }} placeholder="e.g. Priya Sharma" />
                {inviteErrors.name && <ErrMsg>{inviteErrors.name}</ErrMsg>}
              </Field>
              <Field label="Work Email">
                <TextInput type="email" value={invite.email} onChange={v => { setInvite(x => ({...x, email:v})); setInviteErrors(e => ({...e, email:''})) }} placeholder="user@company.com" />
                {inviteErrors.email && <ErrMsg>{inviteErrors.email}</ErrMsg>}
              </Field>
              <Field label="Password">
                <div style={{ position:'relative' }}>
                  <TextInput type={showPw ? 'text' : 'password'} value={invite.password} onChange={v => { setInvite(x => ({...x, password:v})); setInviteErrors(e => ({...e, password:''})) }} placeholder="Minimum 8 characters" />
                  <button type="button" onClick={() => setShowPw(p => !p)}
                    style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:C.muted, display:'flex', padding:0 }}>
                    {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
                {inviteErrors.password && <ErrMsg>{inviteErrors.password}</ErrMsg>}
              </Field>
              <Field label="Confirm Password">
                <div style={{ position:'relative' }}>
                  <TextInput type={showCPw ? 'text' : 'password'} value={invite.confirmPassword} onChange={v => { setInvite(x => ({...x, confirmPassword:v})); setInviteErrors(e => ({...e, confirmPassword:''})) }} placeholder="Repeat password" />
                  <button type="button" onClick={() => setShowCPw(p => !p)}
                    style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:C.muted, display:'flex', padding:0 }}>
                    {showCPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
                {inviteErrors.confirmPassword && <ErrMsg>{inviteErrors.confirmPassword}</ErrMsg>}
              </Field>
            </div>
          ) : (
            <div>
              {/* Email icon + instructions */}
              <div style={{ textAlign:'center', marginBottom:20 }}>
                <div style={{ width:48, height:48, borderRadius:12, background:C.primaryBg, border:`1px solid #BFDBFE`, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 10px' }}>
                  <Mail size={20} color={C.primary} />
                </div>
                <div style={{ fontSize:12.5, color:C.muted, lineHeight:1.6 }}>
                  Check <strong style={{ color:C.text }}>{invite.email.trim().toLowerCase()}</strong>'s inbox and enter the 6-digit code below.
                </div>
              </div>

              {/* OTP input */}
              <input
                value={otp}
                onChange={e => { setOtp(e.target.value.replace(/\D/g,'').slice(0,6)); setOtpError('') }}
                placeholder="000000"
                maxLength={6}
                inputMode="numeric"
                autoFocus
                style={{
                  width:'100%', boxSizing:'border-box',
                  padding:'14px', borderRadius:9,
                  border:`1.5px solid ${otpError ? C.red : C.border}`,
                  background: C.bg, fontSize:26, fontWeight:700,
                  letterSpacing:10, textAlign:'center', outline:'none',
                  color:C.text, transition:'border-color .15s', fontFamily:'monospace',
                }}
                onFocus={e => { e.target.style.borderColor = C.primary; e.target.style.background = '#fff' }}
                onBlur={e => { e.target.style.borderColor = otpError ? C.red : C.border; e.target.style.background = C.bg }}
              />
              {otpError && <ErrMsg>{otpError}</ErrMsg>}

              {/* Resend link */}
              <div style={{ marginTop:12, textAlign:'center', fontSize:12.5, color:C.muted }}>
                Didn't receive it?{' '}
                <button type="button"
                  onClick={async () => {
                    try {
                      await fetch(`${AUTH_BASE}/api/auth/resend-otp`, {
                        method:'POST', headers:iamHeaders(),
                        body:JSON.stringify({ email: invite.email.trim().toLowerCase() }),
                      })
                      setOtpError('')
                    } catch (_) {}
                  }}
                  style={{ background:'none', border:'none', cursor:'pointer', color:C.primary, fontWeight:600, fontSize:12.5 }}>
                  Resend code
                </button>
              </div>

              {/* Step back */}
              <button type="button" onClick={() => { setInviteStep(1); setOtp(''); setOtpError(''); setInviteApiError('') }}
                style={{ display:'block', marginTop:10, width:'100%', background:'none', border:'none', cursor:'pointer', fontSize:12, color:C.muted, textAlign:'center' }}>
                ← Back to edit details
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}

// ── Roles Tab ─────────────────────────────────────────────────────────────────

function RolesTab() {
  const [view,        setView]        = useState('list')
  const [roles,       setRoles]       = useState([])
  const [listLoading, setListLoading] = useState(true)
  const [listError,   setListError]   = useState('')
  const [roleName,    setRoleName]    = useState('')
  const [description, setDescription] = useState('')
  const [isDefault,   setIsDefault]   = useState(false)
  const [perms,       setPerms]       = useState({})
  const [saving,      setSaving]      = useState(false)
  const [saveError,   setSaveError]   = useState('')
  const [editingRole, setEditingRole] = useState(null)   // role object being edited
  const [deleteConfirm, setDeleteConfirm] = useState(null) // role to confirm-delete
  const [deleting,    setDeleting]    = useState(false)

  useEffect(() => {
    const orgId = getOrgId()
    if (!orgId) { setListLoading(false); return }
    fetch(`${AUTH_BASE}/api/organizations/${orgId}/${APP_NAME}/roles`, { headers: iamHeaders() })
      .then(async r => {
        const data = await r.json().catch(() => ({}))
        if (r.status === 401 || r.status === 403 || data.error === 'Access Denied!') {
          setListError('access_denied')
          return
        }
        const list = Array.isArray(data) ? data : (data.roles || data.data || [])
        setRoles(list)
      })
      .catch(() => {})
      .finally(() => setListLoading(false))
  }, [])

  const togglePerm = (moduleName, sub, action) => {
    setPerms(p => {
      const sp = p[moduleName]?.[sub] || { view:false, create:false, edit:false, delete:false }
      return { ...p, [moduleName]: { ...p[moduleName], [sub]: { ...sp, [action]: !sp[action] } } }
    })
  }

  const toggleFull = (moduleName, sub) => {
    setPerms(p => {
      const sp = p[moduleName]?.[sub] || { view:false, create:false, edit:false, delete:false }
      const full = sp.view && sp.create && sp.edit && sp.delete
      return { ...p, [moduleName]: { ...p[moduleName], [sub]: { view:!full, create:!full, edit:!full, delete:!full } } }
    })
  }

  const countSelected = () => {
    let n = 0
    for (const mod of CRM_MODULES)
      for (const sub of mod.submodules) {
        const sp = perms[mod.moduleName]?.[sub] || {}
        if (sp.view) n++; if (sp.create) n++; if (sp.edit) n++; if (sp.delete) n++
      }
    return n
  }

  const resetCreate = () => { setView('list'); setRoleName(''); setDescription(''); setIsDefault(false); setPerms({}); setSaveError(''); setEditingRole(null) }

  const openEdit = async (role) => {
    const rName = role.roleName || role.name || ''
    setEditingRole(role)
    setRoleName(rName)
    setDescription(role.description || role.desc || '')
    setIsDefault(!!role.isDefault)
    setPerms({})
    setSaveError('')
    setView('create')
    // Load existing permissions — use plain fetch so a 401 here never wipes the session
    const orgId = getOrgId()
    try {
      const res = await fetch(
        `${AUTH_BASE}/api/organizations/apps/${APP_NAME}/roles/${encodeURIComponent(rName)}/${orgId}/modules`,
        { headers: iamHeaders() },
      )
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        const modules = Array.isArray(data) ? data : (data.permissions || data.modules || data.data || [])
        setPerms(parseIamModulePerms(modules))
      }
    } catch {}
  }

  const handleDelete = async (role) => {
    const orgId = getOrgId()
    const name  = role.roleName || role.name || ''
    if (!getToken() || !orgId) { setDeleteConfirm(null); return }
    setDeleting(true)
    try {
      await iamFetch(`${AUTH_BASE}/api/organizations/roles`, {
        method: 'DELETE',
        body: JSON.stringify({ appName: APP_NAME, orgID: orgId, roleName: name }),
      }).catch(() => {})
      setRoles(r => r.filter(x => (x.roleName || x.name) !== name))
    } finally {
      setDeleting(false)
      setDeleteConfirm(null)
    }
  }

  const handleCreate = async () => {
    if (!roleName.trim()) { setSaveError('Role name is required'); return }
    const token = getToken()
    const orgId = getOrgId()
    if (!token) { setSaveError('Session expired — please log out and log in again.'); return }
    if (!orgId) { setSaveError('No organisation ID found — please log out and log in again.'); return }
    setSaveError('')
    setSaving(true)
    try {
      if (editingRole) {
        // Update existing role — IAM uses same POST /api/organizations/roles endpoint for upsert
        const res = await iamFetch(`${AUTH_BASE}/api/organizations/roles`, {
          method: 'POST',
          body: JSON.stringify({ orgID: orgId, roleName: roleName.trim(), appName: APP_NAME, description: description.trim(), isDefault }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          const msg = data.message || data.detail || data.error || data.msg || JSON.stringify(data)
          throw new Error(`${res.status}: ${msg}`)
        }
        setRoles(r => r.map(x => (x.roleName || x.name) === (editingRole.roleName || editingRole.name)
          ? { ...x, roleName: roleName.trim(), description: description.trim(), isDefault }
          : x
        ))
      } else {
        // Create new role
        const roleRes = await iamFetch(`${AUTH_BASE}/api/organizations/roles`, {
          method: 'POST',
          body: JSON.stringify({ orgID: orgId, roleName: roleName.trim(), appName: APP_NAME, description: description.trim(), isDefault }),
        })
        const roleData = await roleRes.json().catch(() => ({}))
        if (!roleRes.ok) {
          const msg = roleData.message || roleData.detail || roleData.error || roleData.msg || JSON.stringify(roleData)
          throw new Error(`${roleRes.status}: ${msg}`)
        }
        setRoles(r => [{ roleName: roleName.trim(), description: description.trim(), isDefault }, ...r])
      }

      // Always call permissions API (all modules sent, even those with empty actions)
      const payload = buildPermissionsPayload(roleName.trim(), perms, orgId)
      await iamFetch(`${AUTH_BASE}/api/role-module-permissions`, {
        method: 'POST', body: JSON.stringify(payload),
      })

      resetCreate()
    } catch (err) {
      setSaveError(err.message || 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  // ── List view ─────────────────────────────────────────────────────────────────
  if (view === 'list') {
    return (
      <div>
        {/* Delete confirm dialog */}
        {deleteConfirm && (
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.4)', zIndex:500, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <div style={{ background:'#fff', borderRadius:14, padding:'28px 32px', width:360, boxShadow:'0 20px 60px rgba(0,0,0,.2)', textAlign:'center' }}>
              <div style={{ width:48, height:48, borderRadius:'50%', background:'#FEF2F2', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
                <Trash2 size={22} color={C.red} />
              </div>
              <div style={{ fontSize:16, fontWeight:700, color:C.text, marginBottom:8 }}>Delete Role?</div>
              <div style={{ fontSize:13.5, color:C.muted, marginBottom:22, lineHeight:1.55 }}>
                Role <strong style={{ color:C.text }}>{deleteConfirm.roleName || deleteConfirm.name}</strong> will be permanently deleted. Users with this role will lose access.
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'center' }}>
                <button onClick={() => setDeleteConfirm(null)}
                  style={{ padding:'8px 20px', borderRadius:8, border:`1px solid ${C.border}`, background:'#fff', fontSize:13, fontWeight:600, color:C.sub, cursor:'pointer' }}>
                  Cancel
                </button>
                <button onClick={() => handleDelete(deleteConfirm)} disabled={deleting}
                  style={{ padding:'8px 20px', borderRadius:8, border:'none', background:C.red, fontSize:13, fontWeight:600, color:'#fff', cursor:'pointer', opacity: deleting ? 0.7 : 1 }}>
                  {deleting ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:16 }}>
          <button onClick={() => { setEditingRole(null); setRoleName(''); setDescription(''); setIsDefault(false); setPerms({}); setSaveError(''); setView('create') }}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderRadius:7, border:'none', background:C.primary, color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer' }}>
            <Plus size={13} /> New Role
          </button>
        </div>

        {listLoading ? (
          <div style={{ textAlign:'center', padding:48, color:C.muted, fontSize:13 }}>Loading roles…</div>
        ) : listError === 'access_denied' ? (
          <div style={{ margin:'24px 0', padding:'16px 20px', borderRadius:10, background:'#FEF2F2', border:'1px solid #FECACA', color:'#B91C1C', fontSize:13 }}>
            <strong>Access Denied</strong> — your account doesn't have permission to view or manage roles.
            Log in as a <strong>SuperAdmin</strong> (e.g. <em>abhishekparalad8@gmail.com</em>) to manage roles,
            or ask your IAM team to assign the SuperAdmin role to your account.
          </div>
        ) : roles.length === 0 ? (
          <div style={{ textAlign:'center', padding:48, color:C.muted, fontSize:13 }}>No roles yet. Create your first role.</div>
        ) : (
          <div style={{ background:'#fff', border:`1px solid ${C.border}`, borderRadius:10, overflow:'hidden' }}>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead>
                <tr style={{ background:C.bg, borderBottom:`1px solid ${C.border}` }}>
                  {['Role','Description','Default','Actions'].map((h,i) => (
                    <th key={i} style={{ padding:'9px 16px', textAlign: i === 3 ? 'right' : 'left', fontSize:10.5, fontWeight:700, color:C.muted, letterSpacing:.6, textTransform:'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roles.map((role, idx) => {
                  const name = role.roleName || role.name || ''
                  const desc = role.description || role.desc || ''
                  return (
                    <tr key={idx} style={{ borderBottom: idx < roles.length-1 ? `1px solid ${C.borderLight}` : 'none' }}
                      onMouseEnter={e => e.currentTarget.style.background=C.bg}
                      onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                      <td style={{ padding:'12px 16px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                          <div style={{ width:30, height:30, borderRadius:8, background:C.bg, border:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            <Shield size={13} color={C.muted} strokeWidth={1.8} />
                          </div>
                          <span style={{ fontSize:13, fontWeight:600, color:C.text }}>{name}</span>
                        </div>
                      </td>
                      <td style={{ padding:'12px 16px', fontSize:12.5, color:C.muted, maxWidth:340 }}>{desc || '—'}</td>
                      <td style={{ padding:'12px 16px', fontSize:12.5, color: role.isDefault ? C.green : C.muted }}>
                        {role.isDefault ? <span style={{ display:'inline-flex', alignItems:'center', gap:4, color:C.green, fontWeight:600 }}><CheckCircle size={13}/> Default</span> : '—'}
                      </td>
                      <td style={{ padding:'12px 16px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6, justifyContent:'flex-end' }}>
                          <button onClick={() => openEdit(role)}
                            style={{ display:'flex', alignItems:'center', gap:5, padding:'5px 11px', borderRadius:6, border:`1px solid ${C.border}`, background:'#fff', fontSize:12, fontWeight:500, color:C.sub, cursor:'pointer', transition:'all .12s' }}
                            onMouseEnter={e => { e.currentTarget.style.background=C.bg; e.currentTarget.style.borderColor=C.primary; e.currentTarget.style.color=C.primary }}
                            onMouseLeave={e => { e.currentTarget.style.background='#fff'; e.currentTarget.style.borderColor=C.border; e.currentTarget.style.color=C.sub }}>
                            <Edit size={11} /> Edit
                          </button>
                          <button onClick={() => setDeleteConfirm(role)}
                            style={{ display:'flex', alignItems:'center', gap:5, padding:'5px 11px', borderRadius:6, border:`1px solid #FECACA`, background:'#FFF5F5', fontSize:12, fontWeight:500, color:C.red, cursor:'pointer', transition:'background .12s' }}
                            onMouseEnter={e => e.currentTarget.style.background='#FEE2E2'}
                            onMouseLeave={e => e.currentTarget.style.background='#FFF5F5'}>
                            <Trash2 size={11} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  // ── Create view ───────────────────────────────────────────────────────────────
  const COL_W = 72
  const selectedCount = countSelected()

  return (
    <div style={{ maxWidth:860 }}>
      {/* Back link */}
      <button onClick={resetCreate}
        style={{ display:'flex', alignItems:'center', gap:5, background:'none', border:'none', cursor:'pointer', color:C.muted, fontSize:13, marginBottom:20, padding:0 }}>
        ← Go back
      </button>

      <div style={{ marginBottom:24 }}>
        <div style={{ fontSize:18, fontWeight:700, color:C.text, marginBottom:4 }}>{editingRole ? 'Edit role' : 'New role'}</div>
        <div style={{ fontSize:13, color:C.muted }}>{editingRole ? `Editing "${editingRole.roleName || editingRole.name}"` : 'Define role name, description, and permissions.'}</div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:18, marginBottom:28 }}>
        {/* Role name */}
        <div>
          <label style={{ display:'block', fontSize:13, fontWeight:500, color:C.text, marginBottom:6 }}>
            Role name <span style={{ color:'#EF4444' }}>*</span>
          </label>
          <input value={roleName} onChange={e => { setRoleName(e.target.value); setSaveError('') }} placeholder="e.g. Viewer"
            style={{ width:'100%', padding:'9px 12px', borderRadius:7, border:`1px solid ${saveError && !roleName.trim() ? '#EF4444' : '#D1D5DB'}`, fontSize:13.5, color:C.text, outline:'none', boxSizing:'border-box', background:'#fff' }}
            onFocus={e => e.target.style.borderColor=C.primary}
            onBlur={e => e.target.style.borderColor=(saveError && !roleName.trim()) ? '#EF4444' : '#D1D5DB'} />
        </div>

        {/* Description */}
        <div>
          <label style={{ display:'block', fontSize:13, fontWeight:500, color:C.text, marginBottom:6 }}>Description</label>
          <textarea value={description} onChange={e => setDescription(e.target.value.slice(0,500))}
            placeholder="Max. 500 characters." rows={3}
            style={{ width:'100%', padding:'9px 12px', borderRadius:7, border:`1px solid #D1D5DB`, fontSize:13, color:C.text, outline:'none', resize:'vertical', boxSizing:'border-box', fontFamily:'inherit', background:'#fff' }}
            onFocus={e => e.target.style.borderColor=C.primary}
            onBlur={e => e.target.style.borderColor='#D1D5DB'} />
          <div style={{ fontSize:11.5, color:C.light, marginTop:3 }}>{description.length}/500</div>
        </div>

        {/* Default checkbox */}
        <label style={{ display:'flex', alignItems:'center', gap:9, cursor:'pointer', userSelect:'none' }}>
          <input type="checkbox" checked={isDefault} onChange={e => setIsDefault(e.target.checked)}
            style={{ width:15, height:15, cursor:'pointer', accentColor:C.primary }} />
          <span style={{ fontSize:13, color:C.text }}>Set as default role for new users</span>
        </label>
      </div>

      {/* Permissions matrix */}
      <div style={{ background:'#fff', border:`1px solid ${C.border}`, borderRadius:10, overflow:'hidden', marginBottom:20 }}>
        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'11px 16px', borderBottom:`1px solid ${C.border}`, background:C.bg }}>
          <span style={{ fontSize:14, fontWeight:700, color:C.text }}>Permissions</span>
          <span style={{ fontSize:12, color:C.muted }}>{selectedCount} permissions selected</span>
        </div>

        {CRM_MODULES.map((mod, mi) => (
          <div key={mod.moduleName} style={{ borderBottom: mi < CRM_MODULES.length-1 ? `1px solid ${C.border}` : 'none' }}>
            {/* Module group header */}
            <div style={{ padding:'8px 16px', background:'#F9FAFB', borderBottom:`1px solid ${C.borderLight}` }}>
              <span style={{ fontSize:12.5, fontWeight:700, color:C.sub }}>{mod.moduleName}</span>
            </div>

            {/* Column sub-headers */}
            <div style={{ display:'grid', gridTemplateColumns:`1fr ${COL_W}px ${COL_W}px ${COL_W}px ${COL_W}px ${COL_W}px`, padding:'5px 16px', borderBottom:`1px solid ${C.borderLight}`, background:'#FAFAFA' }}>
              <span style={{ fontSize:10, fontWeight:700, color:C.light, letterSpacing:.6, textTransform:'uppercase' }}>PARTICULARS</span>
              {['FULL','VIEW','CREATE','EDIT','DELETE'].map(h => (
                <span key={h} style={{ fontSize:10, fontWeight:700, color:C.light, letterSpacing:.6, textTransform:'uppercase', textAlign:'center' }}>{h}</span>
              ))}
            </div>

            {/* Submodule rows */}
            {mod.submodules.map((sub, si) => {
              const sp = perms[mod.moduleName]?.[sub] || { view:false, create:false, edit:false, delete:false }
              const isFull = sp.view && sp.create && sp.edit && sp.delete
              return (
                <div key={sub}
                  style={{ display:'grid', gridTemplateColumns:`1fr ${COL_W}px ${COL_W}px ${COL_W}px ${COL_W}px ${COL_W}px`, padding:'9px 16px', borderBottom: si < mod.submodules.length-1 ? `1px solid ${C.borderLight}` : 'none', alignItems:'center' }}
                  onMouseEnter={e => e.currentTarget.style.background='#F8FAFC'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                  <span style={{ fontSize:13, color:C.text }}>{sub}</span>
                  {[
                    { key:'full',   checked:isFull,     onChange:() => toggleFull(mod.moduleName, sub) },
                    { key:'view',   checked:sp.view,    onChange:() => togglePerm(mod.moduleName, sub,'view') },
                    { key:'create', checked:sp.create,  onChange:() => togglePerm(mod.moduleName, sub,'create') },
                    { key:'edit',   checked:sp.edit,    onChange:() => togglePerm(mod.moduleName, sub,'edit') },
                    { key:'delete', checked:sp.delete,  onChange:() => togglePerm(mod.moduleName, sub,'delete') },
                  ].map(col => (
                    <div key={col.key} style={{ display:'flex', justifyContent:'center' }}>
                      <input type="checkbox" checked={col.checked} onChange={col.onChange}
                        style={{ width:16, height:16, cursor:'pointer', accentColor:C.primary }} />
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Error */}
      {saveError && (
        <div style={{ padding:'9px 12px', background:'#FEF2F2', border:`1px solid #FECACA`, borderRadius:7, fontSize:13, color:'#B91C1C', marginBottom:14 }}>
          {saveError}
        </div>
      )}

      {/* Actions */}
      <div style={{ display:'flex', gap:10, justifyContent:'flex-end', paddingBottom:32 }}>
        <button onClick={resetCreate}
          style={{ padding:'8px 18px', borderRadius:7, border:`1px solid ${C.border}`, background:'#fff', fontSize:13, fontWeight:500, color:C.sub, cursor:'pointer' }}>
          Cancel
        </button>
        <button onClick={handleCreate} disabled={saving}
          style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 22px', borderRadius:7, border:'none', background: saving ? C.muted : C.primary, color:'#fff', fontSize:13, fontWeight:600, cursor: saving ? 'not-allowed' : 'pointer', transition:'background .15s' }}>
          {saving
            ? <><span style={{ display:'inline-block', width:13, height:13, border:'2px solid rgba(255,255,255,.35)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin .7s linear infinite' }} /> Saving…</>
            : editingRole ? 'Update Role' : 'Save Role'}
        </button>
      </div>
    </div>
  )
}

// ── Permission Matrix Tab ─────────────────────────────────────────────────────

function PermissionMatrixTab() {
  const [matrix, setMatrix] = useState(DEFAULT_MATRIX)
  const [saved, setSaved]   = useState(false)

  const toggle = (roleId, moduleKey, action) => {
    setMatrix(m => {
      const curr = m[roleId]?.[moduleKey] || []
      const next = curr.includes(action) ? curr.filter(a => a !== action) : [...curr, action]
      return { ...m, [roleId]: { ...m[roleId], [moduleKey]: next } }
    })
    setSaved(false)
  }

  const has = (roleId, moduleKey, action) => (matrix[roleId]?.[moduleKey] || []).includes(action)

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
        <div style={{ fontSize:12.5, color:C.muted }}>Click a cell to toggle access. Each column group is one role.</div>
        <div style={{ flex:1 }} />
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => { setMatrix(DEFAULT_MATRIX); setSaved(false) }}
            style={{ padding:'6px 12px', borderRadius:7, border:`1px solid ${C.border}`, background:'#fff', fontSize:12.5, fontWeight:500, color:C.sub, cursor:'pointer' }}
            onMouseEnter={e => e.currentTarget.style.background=C.bg}
            onMouseLeave={e => e.currentTarget.style.background='#fff'}>
            Reset
          </button>
          <button onClick={() => setSaved(true)}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 14px', borderRadius:7, border:'none', background: saved ? C.green : C.primary, color:'#fff', fontSize:12.5, fontWeight:600, cursor:'pointer', transition:'background .2s' }}>
            {saved ? <><CheckCircle size={12} /> Saved</> : 'Save Changes'}
          </button>
        </div>
      </div>

      <div style={{ overflowX:'auto', background:'#fff', border:`1px solid ${C.border}`, borderRadius:10 }}>
        <table style={{ borderCollapse:'collapse', tableLayout:'fixed' }}>
          <colgroup>
            <col style={{ width:160 }} />
            {ROLES_DATA.map(r => ACTIONS.map((_, ai) => <col key={`${r.id}_${ai}`} style={{ width:32 }} />))}
          </colgroup>
          <thead>
            {/* Role names */}
            <tr style={{ borderBottom:`1px solid ${C.border}`, background:C.bg }}>
              <th style={{ padding:'10px 14px', textAlign:'left', fontSize:10.5, fontWeight:700, color:C.muted, letterSpacing:.6, textTransform:'uppercase', position:'sticky', left:0, background:C.bg, zIndex:3, borderRight:`1px solid ${C.border}` }}>
                Module
              </th>
              {ROLES_DATA.map(role => (
                <th key={role.id} colSpan={ACTIONS.length}
                  style={{ padding:'8px 4px', textAlign:'center', borderLeft:`1px solid ${C.borderLight}`, fontSize:11, fontWeight:600, color:C.sub, whiteSpace:'nowrap' }}>
                  {role.name}
                </th>
              ))}
            </tr>
            {/* Action sub-headers */}
            <tr style={{ borderBottom:`1px solid ${C.border}`, background:'#FAFAFA' }}>
              <th style={{ padding:'5px 14px', position:'sticky', left:0, background:'#FAFAFA', zIndex:3, borderRight:`1px solid ${C.border}` }} />
              {ROLES_DATA.map(role =>
                ACTIONS.map(action => (
                  <th key={`${role.id}_${action}`}
                    style={{ padding:'4px 2px', textAlign:'center', borderLeft: action===ACTIONS[0] ? `1px solid ${C.borderLight}` : 'none', fontSize:8.5, fontWeight:600, color:C.light, letterSpacing:.4, textTransform:'uppercase' }}>
                    {action[0].toUpperCase()}
                  </th>
                ))
              )}
            </tr>
          </thead>
          <tbody>
            {MODULES.map((mod, mi) => (
              <tr key={mod.key} style={{ borderBottom: mi < MODULES.length-1 ? `1px solid ${C.borderLight}` : 'none' }}
                onMouseEnter={e => e.currentTarget.style.background='#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                <td style={{ padding:'7px 14px', fontSize:12.5, fontWeight:500, color:C.sub, whiteSpace:'nowrap', position:'sticky', left:0, background:'inherit', zIndex:1, borderRight:`1px solid ${C.borderLight}` }}>
                  {mod.label}
                </td>
                {ROLES_DATA.map(role =>
                  ACTIONS.map(action => {
                    const granted = has(role.id, mod.key, action)
                    return (
                      <td key={`${role.id}_${action}`}
                        style={{ textAlign:'center', padding:'6px 2px', borderLeft: action===ACTIONS[0] ? `1px solid ${C.borderLight}` : 'none' }}>
                        <button onClick={() => toggle(role.id, mod.key, action)}
                          title={`${role.name} — ${mod.label} — ${action}`}
                          style={{ width:20, height:20, borderRadius:4, border:`1.5px solid ${granted ? C.primary : '#D1D5DB'}`, background: granted ? C.primary : '#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto', transition:'all .1s', padding:0 }}>
                          {granted && <Check size={10} color="#fff" strokeWidth={3} />}
                        </button>
                      </td>
                    )
                  })
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Tenant Tab ────────────────────────────────────────────────────────────────

function TenantTab() {
  const [org, setOrg] = useState({
    name: '', domain: '', adminEmail: '', region: 'ap-south-1',
    ssoEnabled: false, mfaRequired: false, apiAccess: true, auditLog: true,
    dataRetention: '365',
  })
  const [saved, setSaved] = useState(false)

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2000) }

  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)}
      style={{ width:40, height:22, borderRadius:11, border:'none', cursor:'pointer', padding:2, background: value ? C.primary : '#D1D5DB', transition:'background .2s', display:'flex', alignItems:'center', flexShrink:0 }}>
      <span style={{ width:18, height:18, borderRadius:'50%', background:'#fff', display:'block', transform: value ? 'translateX(18px)' : 'translateX(0)', transition:'transform .2s', boxShadow:'0 1px 3px rgba(0,0,0,.18)' }} />
    </button>
  )

  const SectionLabel = ({ title }) => (
    <div style={{ fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.8, padding:'16px 0 10px', borderBottom:`1px solid ${C.borderLight}`, marginBottom:16 }}>
      {title}
    </div>
  )

  const Row = ({ label, hint, children }) => (
    <div style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:24, alignItems:'center', paddingBottom:14, marginBottom:14, borderBottom:`1px solid ${C.borderLight}` }}>
      <div>
        <div style={{ fontSize:13, fontWeight:500, color:C.text }}>{label}</div>
        {hint && <div style={{ fontSize:11.5, color:C.muted, marginTop:2, lineHeight:1.5 }}>{hint}</div>}
      </div>
      <div>{children}</div>
    </div>
  )

  return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:16, alignItems:'start' }}>
      {/* Settings */}
      <div style={{ background:'#fff', border:`1px solid ${C.border}`, borderRadius:10, padding:'20px 24px' }}>
        <SectionLabel title="Organisation" />
        <Row label="Organisation Name" hint="Appears across the platform and in emails.">
          <TextInput value={org.name} onChange={v => setOrg(o => ({...o,name:v}))} placeholder="Your company name" />
        </Row>
        <Row label="Primary Domain" hint="Used for SSO routing and allowlisting.">
          <TextInput value={org.domain} onChange={v => setOrg(o => ({...o,domain:v}))} placeholder="company.com" />
        </Row>
        <Row label="Admin Email" hint="Receives billing alerts and critical notifications.">
          <TextInput type="email" value={org.adminEmail} onChange={v => setOrg(o => ({...o,adminEmail:v}))} placeholder="admin@company.com" />
        </Row>
        <Row label="Data Region" hint="Where your data is stored and processed.">
          <SelectInput value={org.region} onChange={v => setOrg(o => ({...o,region:v}))} options={[
            {v:'ap-south-1',    l:'Asia Pacific — Mumbai'},
            {v:'us-east-1',     l:'US East — N. Virginia'},
            {v:'eu-west-1',     l:'Europe — Ireland'},
            {v:'ap-southeast-1',l:'Asia Pacific — Singapore'},
          ]} />
        </Row>

        <SectionLabel title="Security" />
        <Row label="Single Sign-On (SSO)" hint="Require users to authenticate via your identity provider.">
          <Toggle value={org.ssoEnabled} onChange={v => setOrg(o => ({...o,ssoEnabled:v}))} />
        </Row>
        <Row label="Multi-Factor Authentication" hint="Enforce MFA for all users in this tenant.">
          <Toggle value={org.mfaRequired} onChange={v => setOrg(o => ({...o,mfaRequired:v}))} />
        </Row>
        <Row label="API Access" hint="Allow users to generate API keys for integrations.">
          <Toggle value={org.apiAccess} onChange={v => setOrg(o => ({...o,apiAccess:v}))} />
        </Row>
        <Row label="Audit Log" hint="Maintain an immutable log of all user actions.">
          <Toggle value={org.auditLog} onChange={v => setOrg(o => ({...o,auditLog:v}))} />
        </Row>

        <SectionLabel title="Data Policy" />
        <Row label="Data Retention (days)" hint="How long activity logs and AI outputs are retained.">
          <input type="number" value={org.dataRetention} onChange={e => setOrg(o => ({...o,dataRetention:e.target.value}))}
            style={{ width:100, padding:'8px 11px', borderRadius:7, border:`1px solid #D1D5DB`, fontSize:13, color:C.text, outline:'none' }}
            onFocus={e => e.target.style.borderColor=C.primary}
            onBlur={e => e.target.style.borderColor='#D1D5DB'} />
        </Row>

        <div style={{ display:'flex', justifyContent:'flex-end', gap:8, paddingTop:4 }}>
          <button style={{ padding:'8px 16px', borderRadius:7, border:`1px solid ${C.border}`, background:'#fff', fontSize:13, fontWeight:500, color:C.sub, cursor:'pointer' }}>Cancel</button>
          <button onClick={save}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 20px', borderRadius:7, border:'none', background: saved ? C.green : C.primary, color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer', transition:'background .2s' }}>
            {saved ? <><CheckCircle size={13} /> Saved!</> : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Side panel */}
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        {/* Status */}
        <div style={{ background:'#fff', border:`1px solid ${C.border}`, borderRadius:10, padding:'16px 18px' }}>
          <div style={{ fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:.8, marginBottom:12 }}>Tenant Status</div>
          {[
            { label:'Status',    value:'Active',            color:C.green },
            { label:'SSO',       value:org.ssoEnabled ? 'Enabled' : 'Disabled', color: org.ssoEnabled ? C.green : C.muted },
            { label:'MFA',       value:org.mfaRequired ? 'Required' : 'Optional', color: org.mfaRequired ? C.green : C.muted },
            { label:'Audit Log', value:org.auditLog ? 'On' : 'Off', color: org.auditLog ? C.green : C.muted },
          ].map((row, i, arr) => (
            <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', paddingBottom: i<arr.length-1 ? 9 : 0, marginBottom: i<arr.length-1 ? 9 : 0, borderBottom: i<arr.length-1 ? `1px solid ${C.borderLight}` : 'none' }}>
              <span style={{ fontSize:12.5, color:C.muted }}>{row.label}</span>
              <span style={{ fontSize:12.5, fontWeight:600, color:row.color }}>{row.value}</span>
            </div>
          ))}
        </div>

        {/* Danger zone */}
        <div style={{ background:'#fff', border:`1px solid #FECACA`, borderRadius:10, padding:'16px 18px' }}>
          <div style={{ fontSize:10, fontWeight:700, color:C.red, textTransform:'uppercase', letterSpacing:.8, marginBottom:8 }}>Danger Zone</div>
          <div style={{ fontSize:12, color:C.muted, marginBottom:12, lineHeight:1.6 }}>Irreversible actions. Proceed with caution.</div>
          {['Export all data', 'Suspend tenant', 'Delete tenant'].map((label, i) => (
            <button key={i} style={{ display:'block', width:'100%', padding:'7px 11px', borderRadius:7, border:`1px solid #FECACA`, background:'#fff', fontSize:12.5, fontWeight:500, color:C.red, cursor:'pointer', marginBottom: i<2 ? 6 : 0, textAlign:'left' }}
              onMouseEnter={e => e.currentTarget.style.background='#FEF2F2'}
              onMouseLeave={e => e.currentTarget.style.background='#fff'}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Admin page root ───────────────────────────────────────────────────────────

const ADMIN_TABS = [
  { key:'users',   label:'Users',             Icon:Users,     superAdminOnly: true },
  { key:'roles',   label:'Roles',             Icon:Shield,    superAdminOnly: true },
  { key:'matrix',  label:'Permission Matrix', Icon:Grid3x3,   superAdminOnly: true },
  { key:'tenants', label:'Tenant',            Icon:Building2, superAdminOnly: true },
]

function PermBadge({ action }) {
  const colors = { READ:['#EFF6FF','#2563EB'], WRITE:['#F0FDF4','#16A34A'], DELETE:['#FEF2F2','#DC2626'], PUT:['#FFF7ED','#D97706'] }
  const [bg, fg] = colors[action] || ['#F3F4F6','#6B7280']
  return <span style={{ fontSize:10, fontWeight:600, padding:'2px 7px', borderRadius:99, background:bg, color:fg }}>{action}</span>
}

function MyPermissionsTab() {
  const [perms,   setPerms]   = useState([])
  const [role,    setRole]    = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    const orgId = getOrgId()
    if (!token || !orgId) { setLoading(false); return }

    let currentEmail = ''
    try { currentEmail = JSON.parse(localStorage.getItem('lf_auth_user') || '{}').email || '' } catch (_) {}

    ;(async () => {
      try {
        // Step 1: fetch live role from IAM users list
        let liveRole = ''
        try {
          const r1 = await fetch(`${AUTH_BASE}/api/mt/organizations/${orgId}/${APP_NAME}/users`, { headers: iamHeaders() })
          if (r1.ok) {
            const list = await r1.json().catch(() => [])
            const users = Array.isArray(list) ? list : (list.users || list.data || [])
            const me = users.find(u => u.email?.toLowerCase() === currentEmail.toLowerCase())
            liveRole = me?.role_names?.[0] || me?.roleName || me?.role || ''
          }
        } catch (_) {}

        // Fallback: decode from JWT
        if (!liveRole) {
          try {
            const b64 = token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
            const payload = JSON.parse(atob(b64 + '='.repeat((4 - b64.length % 4) % 4)))
            liveRole = payload.roles?.[0] || ''
          } catch (_) {}
        }
        if (!liveRole) return

        setRole(liveRole)

        // Step 2: fetch permissions — use liveRole directly (not role state, which is stale here)
        const r2 = await fetch(
          `${AUTH_BASE}/api/organizations/apps/${APP_NAME}/roles/${encodeURIComponent(liveRole)}/${orgId}/modules`,
          { headers: iamHeaders() }
        )
        if (!r2.ok) return
        const data = await r2.json().catch(() => [])
        if (!Array.isArray(data)) return

        const filtered = data.filter(mod =>
          (mod.actions?.length > 0) || mod.submodules?.some(s => s.actions?.length > 0)
        )
        setPerms(filtered)
        try {
          const u = JSON.parse(localStorage.getItem('lf_auth_user') || '{}')
          localStorage.setItem('lf_auth_user', JSON.stringify({ ...u, role: liveRole, permissions: filtered }))
          window.dispatchEvent(new CustomEvent('lf-auth-updated'))
        } catch (_) {}
      } finally {
        setLoading(false)
      }
    })()
  }, [])


  return (
    <div>
      <div style={{ marginBottom:20 }}>
        <h2 style={{ fontSize:15, fontWeight:700, color:C.text, margin:'0 0 4px' }}>My Permissions</h2>
        <p style={{ fontSize:12.5, color:C.muted, margin:0 }}>
          Permissions assigned to your role: <strong style={{ color:C.primary }}>{role || '—'}</strong>
        </p>
      </div>
      {loading ? (
        <div style={{ padding:'32px 0', textAlign:'center', color:C.muted, fontSize:13 }}>Loading permissions…</div>
      ) : perms.length === 0 ? (
        <div style={{ padding:'32px 0', textAlign:'center', color:C.muted, fontSize:13 }}>
          No permissions have been assigned to your role yet.
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {perms.map(mod => (
            <div key={mod.moduleName} style={{ background:'#fff', border:`1px solid ${C.border}`, borderRadius:10, overflow:'hidden' }}>
              <div style={{ padding:'10px 16px', background:C.bg, borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', gap:8 }}>
                <Shield size={13} color={C.primary} strokeWidth={2} />
                <span style={{ fontSize:13, fontWeight:700, color:C.text }}>{mod.moduleName}</span>
                <div style={{ marginLeft:'auto', display:'flex', gap:4 }}>
                  {(mod.actions || []).map(a => <PermBadge key={a} action={a} />)}
                </div>
              </div>
              {(mod.submodules?.length > 0) && (
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <tbody>
                    {mod.submodules.map((sub, i) => (
                      <tr key={sub.submoduleName} style={{ borderBottom: i < mod.submodules.length-1 ? `1px solid ${C.border}` : 'none' }}>
                        <td style={{ padding:'9px 16px 9px 28px', fontSize:12.5, color:C.sub }}>{sub.submoduleName}</td>
                        <td style={{ padding:'9px 16px', textAlign:'right' }}>
                          <div style={{ display:'flex', gap:4, justifyContent:'flex-end' }}>
                            {(sub.actions || []).map(a => <PermBadge key={a} action={a} />)}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function AdminPage() {
  // Decode role live from JWT so it reflects role assignments without re-login
  const isSuperAdmin = (() => {
    try {
      const token = getToken()
      if (!token) return false
      const b64 = token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
      const payload = JSON.parse(atob(b64 + '='.repeat((4 - b64.length % 4) % 4)))
      return (payload.roles || []).includes('SuperAdmin')
    } catch (_) {
      const u = JSON.parse(localStorage.getItem('lf_auth_user') || '{}')
      return u.role === 'SuperAdmin'
    }
  })()

  const visibleTabs = ADMIN_TABS.filter(t => !t.superAdminOnly || isSuperAdmin)
  const [tab, setTab] = useState(() => isSuperAdmin ? 'users' : 'myperms')

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100%' }}>
      {/* Page header */}
      <div style={{ background:'#fff', borderBottom:`1px solid ${C.border}`, padding:'14px 28px 0', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
          <div style={{ width:36, height:36, borderRadius:9, background:C.bg, border:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <UserCog size={16} color={C.sub} strokeWidth={1.8} />
          </div>
          <div>
            <h1 style={{ fontSize:17, fontWeight:700, color:C.text, margin:0 }}>Access Control</h1>
            <p style={{ fontSize:12, color:C.muted, margin:'2px 0 0' }}>
              {isSuperAdmin ? 'Manage users, roles, permissions, and tenant settings' : 'View your assigned permissions'}
            </p>
          </div>
        </div>
        <div style={{ display:'flex' }}>
          {!isSuperAdmin && (
            <button onClick={() => setTab('myperms')}
              style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 16px', background:'transparent', border:'none', cursor:'pointer', fontSize:13, fontWeight: tab==='myperms' ? 600 : 400, color: tab==='myperms' ? C.primary : C.muted, borderBottom: tab==='myperms' ? `2px solid ${C.primary}` : '2px solid transparent', marginBottom:-1, transition:'color .12s' }}>
              <Shield size={13} strokeWidth={tab==='myperms' ? 2.2 : 1.8} />
              My Permissions
            </button>
          )}
          {visibleTabs.map(t => {
            const active = t.key === tab
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 16px', background:'transparent', border:'none', cursor:'pointer', fontSize:13, fontWeight: active ? 600 : 400, color: active ? C.primary : C.muted, borderBottom: active ? `2px solid ${C.primary}` : '2px solid transparent', marginBottom:-1, transition:'color .12s' }}>
                <t.Icon size={13} strokeWidth={active ? 2.2 : 1.8} />
                {t.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Body */}
      <div style={{ flex:1, padding:'24px 28px', background:C.bg, overflowY:'auto' }}>
        {tab === 'myperms' && <MyPermissionsTab />}
        {tab === 'users'   && <UsersTab />}
        {tab === 'roles'   && <RolesTab />}
        {tab === 'matrix'  && <PermissionMatrixTab />}
        {tab === 'tenants' && <TenantTab />}
      </div>
    </div>
  )
}
