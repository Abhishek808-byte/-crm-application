/**
 * Auth.jsx — Enterprise Authentication Screens
 * Covers: Sign In · Sign Up (multi-step) · Forgot Password · Reset Password
 *
 * Usage:
 *   import { AuthPage } from './pages/Auth'
 *   <AuthPage onAuthSuccess={(user) => setUser(user)} />
 *
 * API integration points are marked with: // 🔌 API
 * Payload shapes are documented at each point.
 */

import { useState, useCallback } from 'react'
import {
  Eye, EyeOff, Mail, Lock, User, Building2, ChevronRight,
  CheckCircle, AlertCircle, ArrowLeft, Sparkles, Shield,
  Users, BarChart2, Zap, Check, Loader,
} from 'lucide-react'
import { setAuthToken, setAuthOrgId } from '../lib/tokenStore'

// ── Auth API ──────────────────────────────────────────────────────────────────
const AUTH_BASE = import.meta.env.VITE_AUTH_BASE    || 'http://localhost:8002'
const CRM_BASE  = import.meta.env.VITE_API_BASE     || 'http://localhost:8001/api'
const APP_NAME  = import.meta.env.VITE_IAM_APP_NAME || 'revyn'
const authHeaders = { 'Content-Type': 'application/json', 'Application-Name': APP_NAME }

async function apiPost(path, body) {
  const res = await fetch(`${AUTH_BASE}${path}`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || data.detail || `Request failed (${res.status})`)
  return data
}

// ── Design tokens (matches CRM theme) ────────────────────────────────────────
const T = {
  blue:       '#2563EB',
  blueDark:   '#1D4ED8',
  blueDeep:   '#1E3A8A',
  navy:       '#0F172A',
  text:       '#111827',
  sub:        '#374151',
  muted:      '#6B7280',
  light:      '#9CA3AF',
  border:     '#E5E7EB',
  borderFocus:'#2563EB',
  bg:         '#F8FAFC',
  surface:    '#FFFFFF',
  error:      '#DC2626',
  errorBg:    '#FEF2F2',
  success:    '#059669',
  successBg:  '#ECFDF5',
}

// ── RBAC roles available at sign-up ──────────────────────────────────────────
const ROLES = [
  { value: 'super_admin',   label: 'Super Admin',    desc: 'Full platform access, billing & team management' },
  { value: 'admin',         label: 'Admin',          desc: 'Team management, settings, all pipeline data' },
  { value: 'sales_manager', label: 'Sales Manager',  desc: 'Team pipeline view, approvals, reporting' },
  { value: 'sales_rep',     label: 'Sales Rep',      desc: 'Own leads, tasks, email & automation' },
  { value: 'viewer',        label: 'Viewer',         desc: 'Read-only access to reports and pipeline' },
]

const COMPANY_SIZES = ['1–10', '11–50', '51–200', '201–500', '500–1000', '1000+']
const INDUSTRIES = ['SaaS', 'FinTech', 'HealthTech', 'E-Commerce', 'Manufacturing', 'Consulting', 'Real Estate', 'Other']

// ── Password strength ─────────────────────────────────────────────────────────
function passwordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: T.border }
  let score = 0
  if (pw.length >= 8)               score++
  if (pw.length >= 12)              score++
  if (/[A-Z]/.test(pw))            score++
  if (/[0-9]/.test(pw))            score++
  if (/[^A-Za-z0-9]/.test(pw))     score++
  const map = [
    { label: '',         color: T.border   },
    { label: 'Weak',     color: T.error    },
    { label: 'Fair',     color: '#D97706'  },
    { label: 'Good',     color: '#2563EB'  },
    { label: 'Strong',   color: T.success  },
    { label: 'Very Strong', color: T.success },
  ]
  return { score, ...map[Math.min(score, 5)] }
}

// ── iOS-style shared atoms ────────────────────────────────────────────────────
const IOS = {
  fill:     '#F2F2F7',
  gray:     '#8E8E93',
  sep:      '#E5E5EA',
  red:      '#FF3B30',
  blue:     '#2563EB',
  blueDark: '#1D4ED8',
  text:     '#000',
  sub:      '#3C3C43',
}

function SectionLabel({ children, required }) {
  return (
    <div style={{ fontSize:11, fontWeight:600, color:IOS.gray, textTransform:'uppercase', letterSpacing:.9, marginBottom:8, paddingLeft:2 }}>
      {children}{required && <span style={{ color:IOS.red, marginLeft:2 }}>*</span>}
    </div>
  )
}

function Input({ label, type='text', value, onChange, placeholder, error, icon: Icon, suffix, autoComplete, required }) {
  const [focused, setFocused] = useState(false)
  return (
    <div style={{ marginBottom:16 }}>
      {label && <SectionLabel required={required}>{label}</SectionLabel>}
      <div style={{
        display:'flex', alignItems:'center',
        background: focused ? '#fff' : IOS.fill,
        border:`1.5px solid ${error ? IOS.red : focused ? IOS.blue : 'transparent'}`,
        borderRadius:12,
        boxShadow: focused ? `0 0 0 3.5px ${error ? '#FF3B3025' : '#2563EB20'}` : 'none',
        transition:'all .18s',
      }}>
        {Icon && (
          <div style={{ paddingLeft:14, display:'flex', alignItems:'center', flexShrink:0, color: focused ? IOS.blue : IOS.gray }}>
            <Icon size={17} strokeWidth={1.7}/>
          </div>
        )}
        <input type={type} value={value} onChange={e => onChange(e.target.value)}
          placeholder={placeholder} autoComplete={autoComplete}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            flex:1, padding: Icon ? '14px 12px' : suffix ? '14px 0 14px 16px' : '14px 16px',
            fontSize:16, color:IOS.text, background:'transparent', border:'none', outline:'none',
          }}
        />
        {suffix && <div style={{ paddingRight:14, display:'flex', alignItems:'center' }}>{suffix}</div>}
      </div>
      {error && (
        <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:6, fontSize:12.5, color:IOS.red, paddingLeft:2 }}>
          <AlertCircle size={13}/>{error}
        </div>
      )}
    </div>
  )
}

function PwInput({ label, value, onChange, placeholder, error, autoComplete, required }) {
  const [show, setShow] = useState(false)
  return (
    <Input label={label} type={show ? 'text' : 'password'}
      value={value} onChange={onChange} placeholder={placeholder || '••••••••'}
      error={error} icon={Lock} autoComplete={autoComplete} required={required}
      suffix={
        <button type="button" onClick={() => setShow(s => !s)}
          style={{ background:'none', border:'none', cursor:'pointer', color:IOS.gray, display:'flex', padding:0 }}>
          {show ? <EyeOff size={17}/> : <Eye size={17}/>}
        </button>
      }
    />
  )
}

function Btn({ children, onClick, variant='primary', loading, disabled, type='button', fullWidth=true }) {
  const isPrimary = variant === 'primary'
  const isOutline = variant === 'outline'
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading}
      style={{
        width: fullWidth ? '100%' : 'auto',
        padding:'15px 22px', borderRadius:14,
        fontSize:16, fontWeight:600, letterSpacing:'-.01em',
        border: isOutline ? `1.5px solid ${IOS.sep}` : 'none',
        background: isPrimary ? IOS.blue : isOutline ? '#fff' : 'transparent',
        color: isPrimary ? '#fff' : IOS.blue,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? .6 : 1,
        display:'flex', alignItems:'center', justifyContent:'center', gap:8,
        boxShadow: isPrimary ? '0 4px 16px rgba(37,99,235,.32)' : 'none',
        transition:'all .15s',
      }}
      onMouseEnter={e => { if (!disabled && !loading && isPrimary) e.currentTarget.style.background = IOS.blueDark }}
      onMouseLeave={e => { if (!disabled && !loading && isPrimary) e.currentTarget.style.background = IOS.blue }}
    >
      {loading ? <Loader size={18} style={{ animation:'spin .8s linear infinite' }}/> : children}
    </button>
  )
}

function Divider({ label }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:12, margin:'22px 0' }}>
      <div style={{ flex:1, height:1, background:IOS.sep }}/>
      <span style={{ fontSize:13, color:IOS.gray, whiteSpace:'nowrap' }}>{label}</span>
      <div style={{ flex:1, height:1, background:IOS.sep }}/>
    </div>
  )
}

function SSOBtn({ provider, icon }) {
  return (
    <button style={{
      flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:9,
      padding:'13px', borderRadius:12, border:`1.5px solid ${IOS.sep}`,
      background:'#fff', cursor:'pointer', fontSize:15, fontWeight:500, color:IOS.sub,
      boxShadow:'0 1px 4px rgba(0,0,0,.06)', transition:'all .15s',
    }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = IOS.blue; e.currentTarget.style.background = '#F5F9FF' }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = IOS.sep; e.currentTarget.style.background = '#fff' }}
    >
      <span style={{ fontSize:18, lineHeight:1 }}>{icon}</span>{provider}
    </button>
  )
}

function Alert({ type, message }) {
  if (!message) return null
  const isError = type === 'error'
  return (
    <div style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'12px 14px', borderRadius:12, background: isError ? '#FFF1F0' : '#F0FFF4', border:`1px solid ${isError ? '#FFCDD2' : '#C8F7DC'}`, marginBottom:18 }}>
      {isError ? <AlertCircle size={16} color={IOS.red} style={{ flexShrink:0, marginTop:1 }}/> : <CheckCircle size={16} color='#059669' style={{ flexShrink:0, marginTop:1 }}/>}
      <span style={{ fontSize:14, color: isError ? IOS.red : '#059669', lineHeight:1.5 }}>{message}</span>
    </div>
  )
}

function Chip({ label, selected, onClick }) {
  return (
    <button type="button" onClick={onClick}
      style={{
        padding:'9px 18px', borderRadius:100, border:'none',
        background: selected ? IOS.blue : IOS.fill,
        color: selected ? '#fff' : IOS.sub,
        fontSize:15, fontWeight: selected ? 600 : 400,
        cursor:'pointer', transition:'all .15s',
        flexShrink:0,
      }}>
      {label}
    </button>
  )
}

// ── Left branding panel — premium light theme ────────────────────────────────
function BrandPanel() {
  const metrics = [
    { value: '340%', label: 'Avg ROI in 90 days' },
    { value: '3.2×', label: 'Faster deal velocity' },
    { value: '68%',  label: 'Less admin time' },
  ]
  const pillars = [
    { Icon: Zap,       title: 'AI Revenue OS',            desc: 'Qualifies, sequences, and closes — autonomously.' },
    { Icon: Shield,    title: 'Enterprise Governance',    desc: 'SOC 2 · GDPR · SSO · RBAC · Full audit trails.' },
    { Icon: BarChart2, title: 'Board-Ready Intelligence', desc: 'Live deal health, risks, and forecasts for your QBR.' },
  ]
  // Avatar social-proof row
  const avatars = [
    { initials: 'SC', bg: 'linear-gradient(135deg,#34D399,#059669)' },
    { initials: 'MK', bg: 'linear-gradient(135deg,#6366F1,#4F46E5)' },
    { initials: 'NM', bg: 'linear-gradient(135deg,#F472B6,#DB2777)' },
  ]

  return (
    <div style={{
      width: 500, flexShrink: 0,
      background: 'rgba(255,255,255,0.75)',
      backdropFilter: 'blur(2px)',
      display: 'flex', flexDirection: 'column', padding: '44px 48px 40px',
      position: 'relative', overflow: 'hidden',
      borderRight: '1px solid #E2E8F0',
      animation: 'fadeIn .5s ease both',
    }}>
      {/* Soft premium glows */}
      <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse 70% 55% at 12% 8%, rgba(99,102,241,.10) 0%, transparent 60%)', pointerEvents:'none' }}/>
      <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse 65% 55% at 95% 30%, rgba(124,58,237,.08) 0%, transparent 60%)', pointerEvents:'none' }}/>
      <div style={{ position:'absolute', bottom:-40, left:-40, width:300, height:300, borderRadius:'50%', background:'radial-gradient(circle, rgba(52,211,153,.16) 0%, transparent 70%)', pointerEvents:'none', animation:'floatB 11s ease-in-out infinite' }}/>
      <div style={{ position:'absolute', top:-60, right:-60, width:300, height:300, borderRadius:'50%', background:'radial-gradient(circle, rgba(139,92,246,.12) 0%, transparent 70%)', pointerEvents:'none', animation:'floatA 9s ease-in-out infinite' }}/>

      {/* Logo */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:44, position:'relative' }}>
        <div style={{ display:'flex', alignItems:'center', gap:13 }}>
          <div style={{ width:46, height:46, borderRadius:14, background:'linear-gradient(135deg,#2563EB,#6366F1)', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 6px 18px rgba(37,99,235,.30)', flexShrink:0 }}>
            <Sparkles size={22} color="#fff" strokeWidth={2}/>
          </div>
          <div>
            <div style={{ display:'flex', alignItems:'baseline', gap:7 }}>
              <span style={{ fontSize:24, fontWeight:900, color:'#0F172A', letterSpacing:'-.05em' }}>Revyn</span>
              <span style={{ fontSize:15, fontWeight:700, color:'#2563EB', letterSpacing:'.02em' }}>AI</span>
            </div>
            <div style={{ fontSize:9.5, color:'#94A3B8', letterSpacing:1.8, textTransform:'uppercase', marginTop:2 }}>Revenue Intelligence Network</div>
          </div>
        </div>
        <div style={{ padding:'5px 13px', borderRadius:20, background:'rgba(37,99,235,.07)', border:'1px solid rgba(37,99,235,.16)', fontSize:10, fontWeight:700, color:'#2563EB', letterSpacing:1 }}>
          ENTERPRISE
        </div>
      </div>

      {/* Headline block */}
      <div style={{ position:'relative', marginBottom:32 }}>
        <div style={{ display:'inline-flex', alignItems:'center', gap:7, marginBottom:20, padding:'5px 12px', borderRadius:100, background:'rgba(5,150,105,.08)', border:'1px solid rgba(5,150,105,.18)' }}>
          <div style={{ width:6, height:6, borderRadius:'50%', background:'#059669', animation:'pulse 2s ease-in-out infinite' }}/>
          <span style={{ fontSize:11, fontWeight:700, color:'#047857', letterSpacing:.6, textTransform:'uppercase' }}>Trusted by 10,000+ Revenue Teams</span>
        </div>
        <h1 style={{ fontSize:42, fontWeight:900, color:'#0F172A', lineHeight:1.12, letterSpacing:'-.05em', margin:'0 0 18px' }}>
          Turn Buyer Signals<br/>
          Into <span style={{ background:'linear-gradient(90deg, #2563EB, #6366F1)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Closed Revenue.</span>
        </h1>
        <p style={{ fontSize:15, color:'#64748B', lineHeight:1.75, margin:0, maxWidth:360 }}>
          The AI-native Revenue OS built for CROs and enterprise GTM teams — from first signal to closed-won.
        </p>
      </div>

      {/* Metrics — boxed cards */}
      <div style={{ display:'flex', gap:12, marginBottom:32, position:'relative' }}>
        {metrics.map((m, i) => (
          <div key={m.value} style={{
            flex:1, padding:'16px 14px', borderRadius:16,
            background:'#fff', border:'1px solid #ECECF3',
            boxShadow:'0 1px 3px rgba(15,23,42,.04)',
            animation:`fadeSlideUp .55s ${.15 + i*.12}s ease both`,
          }}>
            <div style={{ fontSize:28, fontWeight:900, color:'#0F172A', letterSpacing:'-.05em', lineHeight:1, marginBottom:7 }}>{m.value}</div>
            <div style={{ fontSize:11.5, fontWeight:600, color:'#64748B', lineHeight:1.35 }}>{m.label}</div>
          </div>
        ))}
      </div>

      {/* Pillars */}
      <div style={{ display:'flex', flexDirection:'column', gap:18, position:'relative', flex:1 }}>
        {pillars.map(({ Icon, title, desc }) => (
          <div key={title} style={{ display:'flex', gap:14, alignItems:'flex-start' }}>
            <div style={{ width:38, height:38, borderRadius:11, background:'rgba(37,99,235,.08)', border:'1px solid rgba(37,99,235,.14)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <Icon size={17} color="#2563EB" strokeWidth={1.8}/>
            </div>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:'#1E293B', marginBottom:3, letterSpacing:'-.01em' }}>{title}</div>
              <div style={{ fontSize:12.5, color:'#94A3B8', lineHeight:1.65 }}>{desc}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Avatar social proof */}
      <div style={{ position:'relative', marginTop:32, paddingTop:22, borderTop:'1px solid #ECECF3', display:'flex', alignItems:'center', gap:14 }}>
        <div style={{ display:'flex' }}>
          {avatars.map((a, i) => (
            <div key={a.initials} style={{
              width:34, height:34, borderRadius:'50%', background:a.bg,
              border:'2.5px solid #FBFBFE', marginLeft: i > 0 ? -11 : 0,
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:11, fontWeight:800, color:'#fff', letterSpacing:'-.02em',
              boxShadow:'0 2px 6px rgba(15,23,42,.12)', zIndex: avatars.length - i,
            }}>{a.initials}</div>
          ))}
        </div>
        <div>
          <div style={{ fontSize:13, fontWeight:800, color:'#0F172A', lineHeight:1.3 }}>2,400+ teams</div>
          <div style={{ fontSize:12, color:'#94A3B8' }}>joined this month</div>
        </div>
      </div>
    </div>
  )
}

// ── SIGN IN ───────────────────────────────────────────────────────────────────
function SignIn({ onNavigate, onAuthSuccess, banner = '' }) {
  const [form, setForm]     = useState({ email: '', password: '', remember: false })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [alert, setAlert]   = useState(null)

  const set = field => val => setForm(f => ({ ...f, [field]: val }))

  function validate() {
    const e = {}
    if (!form.email)                       e.email    = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email'
    if (!form.password)                    e.password = 'Password is required'
    else if (form.password.length < 6)     e.password = 'Minimum 6 characters'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    setAlert(null)

    try {
      const data = await apiPost('/api/auth/login', { email: form.email, password: form.password })

      const token = data.accessToken || data.access_token || data.token || ''
      setAuthToken(token)

      if (data.refreshToken) localStorage.setItem('lf_refresh_token', data.refreshToken)

      // Decode JWT payload to get roles (IAM puts roles inside JWT, not top-level response)
      let jwtPayload = {}
      try {
        const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        jwtPayload = JSON.parse(atob(b64 + '='.repeat((4 - b64.length % 4) % 4)))
      } catch (_) {}

      const roles = jwtPayload.roles || data.roles || []
      const orgId = data.tenantID || jwtPayload.org_tenant_id || data.org_id || ''
      setAuthOrgId(orgId)

      // Fetch this user's module permissions from IAM
      let modulePermissions = []
      if (roles[0] && orgId) {
        try {
          const permRes = await fetch(
            `${AUTH_BASE}/api/organizations/apps/${APP_NAME}/roles/${encodeURIComponent(roles[0])}/${orgId}/modules`,
            { headers: { ...authHeaders, 'org_id': orgId, 'Authorization': `Bearer ${token}` } }
          )
          if (permRes.ok) modulePermissions = await permRes.json()
        } catch (_) {}
      }

      const user = {
        email:       data.email     || form.email,
        name:        data.userName  || form.email.split('@')[0],
        role:        roles[0]       || 'member',
        roles,
        tenantID:    orgId,
        tenantName:  data.tenantName || '',
        userID:      data.userID    || jwtPayload.userId || '',
        permissions: modulePermissions,
      }

      setAlert({ type: 'success', message: 'Signed in successfully!' })
      setTimeout(() => onAuthSuccess?.(user), 400)
    } catch (err) {
      const msg = err.message || ''
      if (msg.toLowerCase().includes('organization not found') || msg.toLowerCase().includes('organisation not found')) {
        setAlert({ type: 'error', message: 'Your account setup is incomplete — no organisation is linked. Please register again with a new email or contact support.' })
      } else if (msg.toLowerCase().includes('not verified') || msg.toLowerCase().includes('email not verified')) {
        setAlert({ type: 'error', message: 'Email not verified. Please check your inbox for the verification code.' })
      } else {
        setAlert({ type: 'error', message: msg || 'Invalid email or password.' })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ width:'100%', maxWidth:420 }}>
      <div style={{ marginBottom:36 }}>
        <h2 style={{ fontSize:34, fontWeight:700, color:IOS.text, margin:'0 0 6px', letterSpacing:'-.5px' }}>Welcome back</h2>
        <p style={{ fontSize:17, color:IOS.blue, fontWeight:500, margin:0 }}>Sign in to your Revyn AI workspace</p>
      </div>

      {banner && (
        <div style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'13px 16px', borderRadius:12, background:'#ECFDF5', border:'1.5px solid #A7F3D0', marginBottom:20 }}>
          <CheckCircle size={17} color="#059669" style={{ flexShrink:0, marginTop:1 }}/>
          <span style={{ fontSize:14, color:'#065F46', fontWeight:500, lineHeight:1.5 }}>{banner}</span>
        </div>
      )}

      <Alert type={alert?.type} message={alert?.message}/>

      <Input label="Work Email" type="email" value={form.email} onChange={set('email')}
        placeholder="you@company.com" icon={Mail} error={errors.email} autoComplete="email" required />

      <PwInput label="Password" value={form.password} onChange={set('password')}
        error={errors.password} autoComplete="current-password" required />

      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:26, marginTop:-4 }}>
        <label style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer', fontSize:15, color:IOS.sub }}>
          <input type="checkbox" checked={form.remember} onChange={e => set('remember')(e.target.checked)}
            style={{ width:17, height:17, accentColor:IOS.blue, cursor:'pointer' }}/>
          Remember me
        </label>
        <button type="button" onClick={() => onNavigate('forgot')}
          style={{ background:'none', border:'none', cursor:'pointer', fontSize:15, color:IOS.blue, fontWeight:600 }}>
          Forgot password?
        </button>
      </div>

      <Btn type="submit" loading={loading}>Sign In <ChevronRight size={16}/></Btn>

      <Divider label="or continue with"/>

      <div style={{ display:'flex', gap:10 }}>
        <SSOBtn provider="Google" icon="G"/>
        <SSOBtn provider="Microsoft" icon="M"/>
      </div>

      <p style={{ textAlign:'center', fontSize:15, color:IOS.gray, marginTop:26 }}>
        Don't have an account?{' '}
        <button type="button" onClick={() => onNavigate('signup')}
          style={{ background:'none', border:'none', cursor:'pointer', color:IOS.blue, fontWeight:600, fontSize:15 }}>
          Join workspace
        </button>
        {' '}or{' '}
        <button type="button" onClick={() => onNavigate('signup')}
          style={{ background:'none', border:'none', cursor:'pointer', color:IOS.blue, fontWeight:600, fontSize:15 }}>
          request a demo
        </button>
      </p>
    </form>
  )
}

// ── SIGN UP (3-step: Account → Verify Email → Organisation) ──────────────────
function SignUp({ onNavigate, onAuthSuccess }) {
  const [step, setStep]   = useState(1)
  const [form, setForm]   = useState({
    // Step 1 — Account
    fullName: '', email: '', password: '', confirmPassword: '',
    // Step 2 — Organisation
    orgName: '', industry: '', companySize: '',
  })
  const [errors, setErrors]   = useState({})
  const [loading, setLoading] = useState(false)
  const [alert, setAlert]     = useState(null)
  const [otp, setOtp]         = useState('')
  const [otpError, setOtpError] = useState('')
  const [iamUserId, setIamUserId] = useState('')

  const set = field => val => { setForm(f => ({ ...f, [field]: val })); setErrors(e => ({ ...e, [field]: '' })) }

  function validateAccount() {
    const e = {}
    if (!form.fullName.trim())                    e.fullName = 'Full name is required'
    if (!form.email)                              e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email))   e.email = 'Enter a valid email'
    if (!form.password)                           e.password = 'Password is required'
    else if (form.password.length < 8)            e.password = 'Minimum 8 characters'
    if (form.password !== form.confirmPassword)   e.confirmPassword = 'Passwords do not match'
    setErrors(e); return Object.keys(e).length === 0
  }
  function validateOrg() {
    const e = {}
    if (!form.orgName.trim())  e.orgName     = 'Company name is required'
    if (!form.industry)        e.industry    = 'Select an industry'
    if (!form.companySize)     e.companySize = 'Select company size'
    setErrors(e); return Object.keys(e).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()

    // Step 1 → register → OTP sent → advance to Verify Email
    if (step === 1) {
      if (!validateAccount()) return
      setLoading(true); setAlert(null)
      try {
        const regData = await apiPost('/api/auth/register', {
          email: form.email,
          password: form.password,
          name: form.fullName,
        })
        setIamUserId(regData.userID || regData.user_id || '')
        setAlert({ type: 'success', message: `Verification code sent to ${form.email}` })
        setStep(2)
      } catch (err) {
        setAlert({ type: 'error', message: err.message || 'Registration failed. Please try again.' })
      } finally { setLoading(false) }
      return
    }

    // Step 2 → verify OTP → advance to Organisation
    if (step === 2) {
      if (!otp.trim()) { setOtpError('Enter the verification code'); return }
      setOtpError(''); setLoading(true); setAlert(null)
      try {
        await apiPost('/api/auth/verify-email', { email: form.email, otp })
        setAlert({ type: 'success', message: 'Email verified! Now set up your organisation.' })
        setStep(3)
      } catch (err) {
        setOtpError(err.message || 'Invalid or expired code. Please try again.')
      } finally { setLoading(false) }
      return
    }

    // Step 3 → create & assign org → login → enter workspace
    if (step === 3) {
      if (!validateOrg()) return
      setLoading(true); setAlert(null)
      try {
        const orgHeaders = { ...authHeaders, 'User_Id': iamUserId }

        // Create org
        const orgRes = await fetch(`${AUTH_BASE}/api/auth/create_organizations`, {
          method: 'POST', headers: orgHeaders,
          body: JSON.stringify({ name: form.orgName, description: form.orgName + ' is the organization of the Revyn application' }),
        })
        const orgData = await orgRes.json()
        if (!orgRes.ok) throw new Error(orgData.message || 'Organisation creation failed')
        const orgId = orgData.tenant_id || orgData.org_id || orgData.id

        // Assign org to user
        const assignRes = await fetch(`${AUTH_BASE}/api/auth/assign_organizations`, {
          method: 'POST', headers: orgHeaders,
          body: JSON.stringify({ org_id: orgId, user_id: iamUserId }),
        })
        if (!assignRes.ok) {
          const assignData = await assignRes.json()
          throw new Error(assignData.message || 'Organisation assignment failed')
        }

        // Save full org details (industry, companySize) to our MongoDB
        await fetch(`${CRM_BASE}/accounts/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name:        form.orgName,
            industry:    form.industry,
            companySize: form.companySize,
            iamOrgId:    orgId,
            iamUserId:   iamUserId,
            ownerEmail:  form.email,
            ownerName:   form.fullName,
          }),
        }).catch(() => {})

        // Org ready — redirect to Sign In so user logs in explicitly
        setTimeout(() => onNavigate('signin', 'Your organization is ready. Sign in with your email and password to continue.'), 400)
      } catch (err) {
        setAlert({ type: 'error', message: err.message || 'Setup failed. Please try again.' })
      } finally { setLoading(false) }
    }
  }

  const pw = passwordStrength(form.password)
  const stepLabels = ['Account', 'Verify Email', 'Organisation']

  return (
    <form onSubmit={handleSubmit} style={{ width:'100%', maxWidth:460 }}>
      {step !== 2 && (
        <div style={{ marginBottom:32 }}>
          <h2 style={{ fontSize:34, fontWeight:700, color:IOS.text, margin:'0 0 6px', letterSpacing:'-.5px' }}>Create your workspace</h2>
          <p style={{ fontSize:17, color:IOS.gray, margin:0 }}>Get your team up and running in minutes</p>
        </div>
      )}

      {/* Step indicator */}
      <div style={{ display:'flex', alignItems:'center', marginBottom:32 }}>
        {stepLabels.map((label, i) => {
          const n = i + 1, done = n < step, active = n === step
          return (
            <div key={label} style={{ display:'flex', alignItems:'center', flex: i < 2 ? 1 : 0 }}>
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:5 }}>
                <div style={{
                  width:30, height:30, borderRadius:'50%',
                  background: done || active ? IOS.blue : IOS.fill,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  color: done || active ? '#fff' : IOS.gray,
                  fontSize:13, fontWeight:700, transition:'all .2s',
                }}>
                  {done ? <Check size={13} strokeWidth={2.5}/> : n}
                </div>
                <span style={{ fontSize:10, fontWeight: active ? 700 : 400, color: active ? IOS.blue : IOS.gray, whiteSpace:'nowrap', letterSpacing:.2 }}>{label}</span>
              </div>
              {i < 2 && <div style={{ flex:1, height:2, borderRadius:2, background: done ? IOS.blue : IOS.sep, margin:'0 6px', marginBottom:18, transition:'background .3s' }}/>}
            </div>
          )
        })}
      </div>

      <Alert type={alert?.type} message={alert?.message}/>

      {/* ── Step 1: Account ── */}
      {step === 1 && (
        <>
          <Input label="Full Name" value={form.fullName} onChange={set('fullName')}
            placeholder="Jane Smith" icon={User} error={errors.fullName} required />
          <Input label="Work Email" type="email" value={form.email} onChange={set('email')}
            placeholder="you@company.com" icon={Mail} error={errors.email} autoComplete="email" required />
          <PwInput label="Password" value={form.password} onChange={set('password')}
            error={errors.password} autoComplete="new-password" required />

          {form.password && (
            <div style={{ marginTop:-8, marginBottom:16 }}>
              <div style={{ display:'flex', gap:4, marginBottom:5 }}>
                {[1,2,3,4,5].map(n => (
                  <div key={n} style={{ flex:1, height:4, borderRadius:100, background: n <= pw.score ? pw.color : IOS.sep, transition:'background .2s' }}/>
                ))}
              </div>
              {pw.label && <span style={{ fontSize:12.5, color:pw.color, fontWeight:600 }}>Strength: {pw.label}</span>}
            </div>
          )}

          <PwInput label="Confirm Password" value={form.confirmPassword} onChange={set('confirmPassword')}
            placeholder="Repeat password" error={errors.confirmPassword} autoComplete="new-password" required />

          <Btn type="submit" loading={loading}>
            Continue <ChevronRight size={16}/>
          </Btn>
        </>
      )}

      {/* ── Step 2: Verify Email ── */}
      {step === 2 && (
        <>
          <div style={{ textAlign:'center', marginBottom:28 }}>
            <div style={{ width:60, height:60, borderRadius:'50%', background:'#EFF6FF', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px', boxShadow:'0 4px 16px rgba(37,99,235,.15)' }}>
              <Mail size={26} color={IOS.blue} strokeWidth={2}/>
            </div>
            <h3 style={{ fontSize:22, fontWeight:700, color:IOS.text, margin:'0 0 8px' }}>Check your email</h3>
            <p style={{ fontSize:14.5, color:IOS.gray, margin:0, lineHeight:1.6 }}>
              We sent a 6-digit code to<br/><strong style={{ color:IOS.text }}>{form.email}</strong>
            </p>
          </div>

          <div style={{ marginBottom:20 }}>
            <SectionLabel required>Verification Code</SectionLabel>
            <input
              value={otp}
              onChange={e => { setOtp(e.target.value.replace(/\D/g, '').slice(0,6)); setOtpError('') }}
              placeholder="000000"
              maxLength={6}
              inputMode="numeric"
              autoFocus
              style={{
                width:'100%', boxSizing:'border-box',
                padding:'16px 18px', borderRadius:12,
                border:`1.5px solid ${otpError ? IOS.red : IOS.sep}`,
                background:IOS.fill, fontSize:28, fontWeight:700,
                letterSpacing:12, textAlign:'center', outline:'none',
                color:IOS.text, transition:'border-color .15s',
              }}
              onFocus={e => { e.target.style.borderColor = IOS.blue; e.target.style.boxShadow = `0 0 0 3px ${IOS.blue}18` }}
              onBlur={e => { e.target.style.borderColor = otpError ? IOS.red : IOS.sep; e.target.style.boxShadow = 'none' }}
            />
            {otpError && <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:6, fontSize:12.5, color:IOS.red }}><AlertCircle size={13}/>{otpError}</div>}
          </div>

          <Btn type="submit" loading={loading}>Verify Email <ChevronRight size={16}/></Btn>

          <p style={{ textAlign:'center', fontSize:13.5, color:IOS.gray, marginTop:16 }}>
            Didn't receive it?{' '}
            <button type="button"
              onClick={async () => {
                try {
                  await apiPost('/api/auth/resend-otp', { email: form.email })
                  setAlert({ type: 'success', message: 'New code sent!' })
                } catch {
                  setAlert({ type: 'error', message: 'Could not resend. Try again shortly.' })
                }
              }}
              style={{ background:'none', border:'none', cursor:'pointer', color:IOS.blue, fontWeight:600, fontSize:13.5 }}>
              Resend code
            </button>
          </p>
        </>
      )}

      {/* ── Step 3: Organisation ── */}
      {step === 3 && (
        <>
          <Input label="Company Name" value={form.orgName} onChange={set('orgName')}
            placeholder="Acme Inc." icon={Building2} error={errors.orgName} required />

          <div style={{ marginBottom:20 }}>
            <SectionLabel required>Industry</SectionLabel>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
              {INDUSTRIES.map(ind => <Chip key={ind} label={ind} selected={form.industry === ind} onClick={() => set('industry')(ind)}/>)}
            </div>
            {errors.industry && <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:8, fontSize:12.5, color:IOS.red, paddingLeft:2 }}><AlertCircle size={13}/>{errors.industry}</div>}
          </div>

          <div style={{ marginBottom:28 }}>
            <SectionLabel required>Company Size</SectionLabel>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {COMPANY_SIZES.map(sz => <Chip key={sz} label={sz} selected={form.companySize === sz} onClick={() => set('companySize')(sz)}/>)}
            </div>
            {errors.companySize && <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:8, fontSize:12.5, color:IOS.red, paddingLeft:2 }}><AlertCircle size={13}/>{errors.companySize}</div>}
          </div>

          <label style={{ display:'flex', alignItems:'flex-start', gap:10, cursor:'pointer', fontSize:15, color:IOS.sub, marginBottom:24 }}>
            <input type="checkbox" required style={{ marginTop:2, width:17, height:17, accentColor:IOS.blue, flexShrink:0 }}/>
            <span>I agree to the <a href="#" style={{ color:IOS.blue, textDecoration:'none', fontWeight:600 }}>Terms of Service</a> and <a href="#" style={{ color:IOS.blue, textDecoration:'none', fontWeight:600 }}>Privacy Policy</a></span>
          </label>

          <Btn type="submit" loading={loading}>Enter Workspace <ChevronRight size={16}/></Btn>
        </>
      )}

      {step !== 2 && (
        <p style={{ textAlign:'center', fontSize:15, color:IOS.gray, marginTop:24 }}>
          Already have an account?{' '}
          <button type="button" onClick={() => onNavigate('signin')}
            style={{ background:'none', border:'none', cursor:'pointer', color:IOS.blue, fontWeight:600, fontSize:15 }}>
            Sign in
          </button>
        </p>
      )}
    </form>
  )
}

// ── FORGOT PASSWORD (2-step: Email → OTP + New Password) ─────────────────────
function ForgotPassword({ onNavigate }) {
  const [step, setStep]       = useState(1)
  const [email, setEmail]     = useState('')
  const [emailError, setEmailError] = useState('')
  const [otp, setOtp]         = useState('')
  const [form, setForm]       = useState({ password: '', confirmPassword: '' })
  const [errors, setErrors]   = useState({})
  const [loading, setLoading] = useState(false)
  const [alert, setAlert]     = useState(null)
  const [done, setDone]       = useState(false)

  const set = field => val => { setForm(f => ({ ...f, [field]: val })); setErrors(e => ({ ...e, [field]: '' })) }

  // Step 1 — send OTP
  async function handleSend(e) {
    e.preventDefault()
    if (!email) { setEmailError('Email is required'); return }
    if (!/\S+@\S+\.\S+/.test(email)) { setEmailError('Enter a valid email address'); return }
    setEmailError(''); setLoading(true); setAlert(null)
    try {
      await apiPost('/api/auth/forgot-password', { email })
      setStep(2)
    } catch (err) {
      setAlert({ type: 'error', message: err.message || 'Could not send code. Please try again.' })
    } finally { setLoading(false) }
  }

  // Step 2 — verify OTP + set new password
  async function handleReset(e) {
    e.preventDefault()
    const e2 = {}
    if (!otp.trim())                    e2.otp = 'Enter the verification code'
    if (!form.password)                 e2.password = 'Password is required'
    else if (form.password.length < 8)  e2.password = 'Minimum 8 characters'
    if (form.password !== form.confirmPassword) e2.confirmPassword = 'Passwords do not match'
    setErrors(e2); if (Object.keys(e2).length) return
    setLoading(true); setAlert(null)
    try {
      await apiPost('/api/auth/reset-password', { email, newPassword: form.password, otp })
      setDone(true)
    } catch (err) {
      setAlert({ type: 'error', message: err.message || 'Reset failed. Code may have expired.' })
    } finally { setLoading(false) }
  }

  const pw = passwordStrength(form.password)

  if (done) return (
    <div style={{ width:'100%', maxWidth:420, textAlign:'center' }}>
      <div style={{ width:72, height:72, borderRadius:'50%', background:'#F0FFF4', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 28px', boxShadow:'0 4px 16px rgba(5,150,105,.15)' }}>
        <CheckCircle size={34} color="#059669"/>
      </div>
      <h2 style={{ fontSize:30, fontWeight:700, color:IOS.text, margin:'0 0 10px', letterSpacing:'-.4px' }}>Password updated!</h2>
      <p style={{ fontSize:17, color:IOS.gray, lineHeight:1.65, margin:'0 0 32px' }}>
        Your password has been reset. Sign in with your new credentials.
      </p>
      <Btn onClick={() => onNavigate('signin')}>Go to Sign In <ChevronRight size={16}/></Btn>
    </div>
  )

  if (step === 1) return (
    <form onSubmit={handleSend} style={{ width:'100%', maxWidth:420 }}>
      <button type="button" onClick={() => onNavigate('signin')}
        style={{ display:'flex', alignItems:'center', gap:6, background:'none', border:'none', cursor:'pointer', color:IOS.gray, fontSize:15, fontWeight:500, marginBottom:32, padding:0 }}>
        <ArrowLeft size={15}/> Back to Sign In
      </button>
      <div style={{ marginBottom:32 }}>
        <div style={{ width:56, height:56, borderRadius:16, background:'#EEF4FF', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:22 }}>
          <Lock size={26} color={IOS.blue}/>
        </div>
        <h2 style={{ fontSize:34, fontWeight:700, color:IOS.text, margin:'0 0 8px', letterSpacing:'-.5px' }}>Forgot password?</h2>
        <p style={{ fontSize:17, color:IOS.gray, margin:0, lineHeight:1.6 }}>
          Enter your work email and we'll send you a verification code.
        </p>
      </div>
      <Alert type={alert?.type} message={alert?.message}/>
      <Input label="Work Email" type="email" value={email} onChange={setEmail}
        placeholder="you@company.com" icon={Mail} error={emailError} autoComplete="email" required />
      <Btn type="submit" loading={loading}>Send Code <ChevronRight size={16}/></Btn>
    </form>
  )

  return (
    <form onSubmit={handleReset} style={{ width:'100%', maxWidth:420 }}>
      <button type="button" onClick={() => setStep(1)}
        style={{ display:'flex', alignItems:'center', gap:6, background:'none', border:'none', cursor:'pointer', color:IOS.gray, fontSize:15, fontWeight:500, marginBottom:32, padding:0 }}>
        <ArrowLeft size={15}/> Back to Sign In
      </button>
      <div style={{ marginBottom:24 }}>
        <div style={{ width:56, height:56, borderRadius:16, background:'#EEF4FF', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:22 }}>
          <Shield size={26} color={IOS.blue}/>
        </div>
        <h2 style={{ fontSize:34, fontWeight:700, color:IOS.text, margin:'0 0 8px', letterSpacing:'-.5px' }}>Create new password</h2>
        <p style={{ fontSize:15, color:IOS.gray, margin:0, lineHeight:1.6 }}>
          Enter the code sent to <strong style={{ color:IOS.text }}>{email}</strong> and choose a new password.
        </p>
      </div>
      <Alert type={alert?.type} message={alert?.message}/>

      {/* OTP */}
      <div style={{ marginBottom:20 }}>
        <SectionLabel required>Verification code</SectionLabel>
        <input
          value={otp}
          onChange={e => { setOtp(e.target.value.replace(/\D/g,'').slice(0,6)); setErrors(v => ({...v, otp:''})) }}
          placeholder="000000" maxLength={6} inputMode="numeric" autoFocus
          style={{
            width:'100%', boxSizing:'border-box', padding:'14px 18px', borderRadius:12,
            border:`1.5px solid ${errors.otp ? IOS.red : IOS.sep}`, background:IOS.fill,
            fontSize:26, fontWeight:700, letterSpacing:10, textAlign:'center',
            outline:'none', color:IOS.text, transition:'border-color .15s',
          }}
          onFocus={e => { e.target.style.borderColor = IOS.blue; e.target.style.boxShadow = `0 0 0 3px ${IOS.blue}18` }}
          onBlur={e => { e.target.style.borderColor = errors.otp ? IOS.red : IOS.sep; e.target.style.boxShadow = 'none' }}
        />
        {errors.otp && <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:6, fontSize:12.5, color:IOS.red }}><AlertCircle size={13}/>{errors.otp}</div>}
        <p style={{ fontSize:13, color:IOS.gray, marginTop:6 }}>Check your inbox and spam folder.</p>
      </div>

      <PwInput label="New password" value={form.password} onChange={set('password')}
        placeholder="Minimum 8 characters" error={errors.password} autoComplete="new-password" required />

      {form.password && (
        <div style={{ marginTop:-8, marginBottom:16 }}>
          <div style={{ display:'flex', gap:4, marginBottom:5 }}>
            {[1,2,3,4,5].map(n => (
              <div key={n} style={{ flex:1, height:4, borderRadius:100, background: n <= pw.score ? pw.color : IOS.sep, transition:'background .2s' }}/>
            ))}
          </div>
          {pw.label && <span style={{ fontSize:12.5, color:pw.color, fontWeight:600 }}>Strength: {pw.label}</span>}
        </div>
      )}

      <PwInput label="Confirm new password" value={form.confirmPassword} onChange={set('confirmPassword')}
        placeholder="Re-enter password" error={errors.confirmPassword} autoComplete="new-password" required />

      <Btn type="submit" loading={loading}>Reset Password <ChevronRight size={16}/></Btn>
    </form>
  )
}

// ── RESET PASSWORD (delegates to ForgotPassword) ─────────────────────────────
function ResetPassword({ onNavigate }) {
  return <ForgotPassword onNavigate={onNavigate} />
}

// ── Root AuthPage ─────────────────────────────────────────────────────────────
export function AuthPage({ onAuthSuccess, initialView = 'signin', resetToken }) {
  const [view, setView]           = useState(initialView)
  const [signinBanner, setSigninBanner] = useState('')

  function navigate(target, banner = '') {
    if (banner) setSigninBanner(banner)
    setView(target)
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Inter', sans-serif; }
        @keyframes spin       { to { transform: rotate(360deg); } }
        @keyframes fadeSlideUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn      { from { opacity:0; } to { opacity:1; } }
        @keyframes floatA      { 0%,100% { transform:translateY(0); }   50% { transform:translateY(-8px); } }
        @keyframes floatB      { 0%,100% { transform:translateY(-6px); } 50% { transform:translateY(4px); } }
        @keyframes pulse       { 0%,100% { opacity:.7; } 50% { opacity:1; } }
        @keyframes shimmer     { 0% { background-position:-400px 0; } 100% { background-position:400px 0; } }
        input::placeholder { color: #9CA3AF; }
        a { text-decoration: none; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 4px; }
        .auth-dot-grid { background-color:#F1F4F8; background-image:radial-gradient(circle,#CBD5E1 0.75px,transparent 0.75px); background-size:22px 22px; }
      `}</style>

      <div className="auth-dot-grid" style={{ display:'flex', minHeight:'100vh', fontFamily:"'Inter', sans-serif" }}>

        {/* ── LEFT: Brand panel ───────────────────────────── */}
        <BrandPanel />

        {/* ── RIGHT: Form panel ───────────────────────────── */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', background:'transparent', position:'relative', overflowY:'auto' }}>

          {/* Top nav */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 32px', borderBottom:`1px solid #E2E8F0`, background:'rgba(255,255,255,.82)', backdropFilter:'blur(12px)', flexShrink:0 }}>
            {/* Logo — same icon as brand panel */}
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:34, height:34, borderRadius:10, background:'linear-gradient(135deg,#2563EB,#6366F1)', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 2px 8px rgba(37,99,235,.35)', flexShrink:0 }}>
                <Sparkles size={16} color="#fff" strokeWidth={2}/>
              </div>
              <div style={{ display:'flex', alignItems:'baseline', gap:5 }}>
                <span style={{ fontSize:16, fontWeight:900, color:'#111827', letterSpacing:'-.04em' }}>Revyn</span>
                <span style={{ fontSize:10, fontWeight:700, color:'#2563EB', letterSpacing:'.04em' }}>AI</span>
              </div>
            </div>
            {view === 'signin' && (
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <button onClick={() => setView('signup')}
                  style={{ padding:'7px 15px', borderRadius:8, border:`1.5px solid ${T.border}`, background:'transparent', fontSize:12.5, fontWeight:600, color:T.sub, cursor:'pointer', transition:'all .15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = T.blue; e.currentTarget.style.color = T.blue }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.sub }}>
                  Join Workspace
                </button>
                <button style={{ padding:'7px 15px', borderRadius:8, border:'none', background:T.blue, fontSize:12.5, fontWeight:600, color:'#fff', cursor:'pointer', transition:'background .15s', boxShadow:'0 2px 8px rgba(37,99,235,.3)' }}
                  onMouseEnter={e => e.currentTarget.style.background = T.blueDark}
                  onMouseLeave={e => e.currentTarget.style.background = T.blue}>
                  Request Demo
                </button>
              </div>
            )}
            {view === 'signup' && (
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ fontSize:13, color:T.muted }}>Already have an account?</span>
                <button onClick={() => setView('signin')}
                  style={{ padding:'7px 15px', borderRadius:8, border:`1.5px solid ${T.border}`, background:'transparent', fontSize:12.5, fontWeight:600, color:T.sub, cursor:'pointer', transition:'all .15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = T.blue; e.currentTarget.style.color = T.blue }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.sub }}>
                  Sign in
                </button>
              </div>
            )}
          </div>

          {/* Centered form area */}
          <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'24px 36px' }}>
            <div key={view} style={{ width:'100%', maxWidth:460, background:'#fff', borderRadius:20, padding:'36px 40px', boxShadow:'0 2px 24px rgba(0,0,0,.07)', animation:'fadeSlideUp .3s cubic-bezier(.22,1,.36,1) both' }}>
              {view === 'signin' && <SignIn onNavigate={navigate} onAuthSuccess={onAuthSuccess} banner={signinBanner}/>}
              {view === 'signup' && <SignUp onNavigate={navigate} onAuthSuccess={onAuthSuccess}/>}
              {view === 'forgot' && <ForgotPassword onNavigate={navigate}/>}
              {view === 'reset'  && <ResetPassword onNavigate={navigate} token={resetToken}/>}
            </div>
          </div>

          {/* Footer */}
          <div style={{ padding:'12px 36px', borderTop:`1px solid #E5E5EA`, background:'rgba(255,255,255,.7)', backdropFilter:'blur(12px)', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
            <span style={{ fontSize:12, color:'#C1C9D4' }}>© {new Date().getFullYear()} Keehoo Technologies. All rights reserved.</span>
            <div style={{ display:'flex', gap:16 }}>
              {['Privacy Policy','Terms of Service','Security'].map(l => (
                <a key={l} href="#" style={{ fontSize:12, color:'#C1C9D4', transition:'color .15s' }}
                  onMouseEnter={e => e.currentTarget.style.color = T.blue}
                  onMouseLeave={e => e.currentTarget.style.color = '#C1C9D4'}>{l}</a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
