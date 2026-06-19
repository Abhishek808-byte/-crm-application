import { useState, useEffect, useRef } from 'react'
import {
  Folder, FolderOpen, Mail, FileText, Video, Image, Globe,
  ChevronDown, ChevronRight, Plus, Search, LayoutGrid, List,
  Trash2, Clock, Edit2, Copy, X, Check, Layers,
  BookOpen, MoreHorizontal, MessageSquare,
  FolderPlus, File, Zap,
} from 'lucide-react'
import { C } from '../lib/constants'
import { ContentApi } from '../api/Content.api'

// ── Default seed data ─────────────────────────────────────────────────────────
const DEFAULT_FOLDERS = [
  { id: 'email',           label: 'Email Campaigns',   parentId: null, color: '#2563EB' },
  { id: 'email-welcome',   label: 'Welcome Sequences', parentId: 'email' },
  { id: 'email-nurture',   label: 'Nurture Campaigns', parentId: 'email' },
  { id: 'email-outreach',  label: 'Outreach',          parentId: 'email' },
  { id: 'linkedin',        label: 'LinkedIn',          parentId: null, color: '#0A66C2' },
  { id: 'linkedin-posts',  label: 'Posts',             parentId: 'linkedin' },
  { id: 'linkedin-articles', label: 'Articles',        parentId: 'linkedin' },
  { id: 'twitter',         label: 'Twitter / X',       parentId: null, color: '#111827' },
  { id: 'twitter-posts',   label: 'Posts',             parentId: 'twitter' },
  { id: 'twitter-threads', label: 'Threads',           parentId: 'twitter' },
  { id: 'blog',            label: 'Blog',              parentId: null, color: '#7C3AED' },
  { id: 'blog-published',  label: 'Published',         parentId: 'blog' },
  { id: 'blog-drafts',     label: 'Drafts',            parentId: 'blog' },
  { id: 'case-studies',    label: 'Case Studies',      parentId: null, color: '#059669' },
  { id: 'presentations',   label: 'Presentations',     parentId: null, color: '#D97706' },
  { id: 'landing-pages',   label: 'Landing Pages',     parentId: null, color: '#2563EB' },
]

const DEFAULT_ITEMS = [
  {
    id: 'i1', title: 'Welcome to Keehoo – Get Started', folderId: 'email-welcome',
    type: 'email', status: 'published', channel: 'Email',
    preview: 'Hi {firstName}, welcome aboard! We\'re thrilled to have you with us. Here\'s everything you need to get started with Keehoo in the next 48 hours.',
    tags: ['welcome', 'onboarding'], createdAt: '2025-01-10', updatedAt: '2025-01-15',
  },
  {
    id: 'i2', title: 'Day 3 Nurture: Solving Your Biggest Sales Challenge', folderId: 'email-nurture',
    type: 'email', status: 'approved', channel: 'Email',
    preview: 'Most sales teams we talk to share one frustration: too much time on admin, not enough time selling. Here\'s how companies like yours fixed it.',
    tags: ['nurture', 'pain-point'], createdAt: '2025-01-18', updatedAt: '2025-01-20',
  },
  {
    id: 'i3', title: 'Initial Outreach – SaaS Founders (Series A)', folderId: 'email-outreach',
    type: 'email', status: 'published', channel: 'Email',
    preview: 'Hi {firstName}, I noticed {company} recently raised your Series A – congratulations. We help teams at your stage scale outbound without scaling headcount.',
    tags: ['outreach', 'saas', 'founders'], createdAt: '2025-02-01', updatedAt: '2025-02-05',
  },
  {
    id: 'i4', title: 'Why Most CRMs Fail Sales Teams (And What We Did About It)', folderId: 'linkedin-articles',
    type: 'article', status: 'published', channel: 'LinkedIn',
    preview: 'After talking to 200+ sales leaders, the pattern was clear: CRMs are built for managers, not for the reps who actually have to use them every day.',
    tags: ['thought-leadership', 'crm'], createdAt: '2025-02-10', updatedAt: '2025-02-12',
  },
  {
    id: 'i5', title: '3 LinkedIn DM Templates That Actually Get Replies', folderId: 'linkedin-posts',
    type: 'post', status: 'published', channel: 'LinkedIn',
    preview: 'Most connection requests get ignored. Here are 3 templates our team uses that average a 38% reply rate. Template 1: The Mutual Value...',
    tags: ['templates', 'outreach'], createdAt: '2025-02-14', updatedAt: '2025-02-14',
  },
  {
    id: 'i6', title: 'Cold email + LinkedIn = 3x pipeline 🧵', folderId: 'twitter-threads',
    type: 'thread', status: 'published', channel: 'Twitter / X',
    preview: '1/ We ran an experiment: same leads, cold email alone vs cold email + LinkedIn touchpoint. Results were wild. Thread 👇',
    tags: ['experiment', 'pipeline'], createdAt: '2025-02-20', updatedAt: '2025-02-20',
  },
  {
    id: 'i7', title: 'AI-Powered Outreach: The Complete Guide for 2025', folderId: 'blog-published',
    type: 'blog', status: 'published', channel: 'Blog',
    preview: 'AI is reshaping how sales teams approach outreach. In this guide, we cover: what actually works, what\'s hype, and how to build a system that scales.',
    tags: ['ai', 'guide', 'outreach'], createdAt: '2025-03-01', updatedAt: '2025-03-05',
  },
  {
    id: 'i8', title: 'How We 3x\'d Reply Rates Using Personalisation at Scale', folderId: 'blog-published',
    type: 'blog', status: 'published', channel: 'Blog',
    preview: 'Personalisation is the difference between a 2% reply rate and a 14% reply rate. Here\'s the exact framework we use across 500+ leads per month.',
    tags: ['personalisation', 'case-study'], createdAt: '2025-03-10', updatedAt: '2025-03-12',
  },
  {
    id: 'i9', title: 'NovaSpark Technologies – Deal Win Story', folderId: 'case-studies',
    type: 'doc', status: 'approved', channel: 'Case Study',
    preview: 'NovaSpark struggled with manual lead qualification taking 4 hours per rep per week. After deploying Keehoo AI, qualification time dropped to 20 minutes.',
    tags: ['win', 'saas', 'efficiency'], createdAt: '2025-03-15', updatedAt: '2025-03-18',
  },
  {
    id: 'i10', title: 'Keehoo Platform Overview – Q2 2025', folderId: 'presentations',
    type: 'presentation', status: 'approved', channel: 'Sales',
    preview: 'Complete platform walkthrough including AI workflow demo, ICP scoring module, and ROI calculator. 24 slides.',
    tags: ['pitch', 'demo'], createdAt: '2025-04-01', updatedAt: '2025-04-10',
  },
  {
    id: 'i11', title: 'Launch Landing Page – AI Email Automation', folderId: 'landing-pages',
    type: 'page', status: 'published', channel: 'Web',
    preview: 'Headline: "Stop writing emails. Start closing deals." Hero section + feature grid + social proof + CTA. Conversion rate: 4.8%.',
    tags: ['launch', 'conversion'], createdAt: '2025-04-15', updatedAt: '2025-04-20',
  },
  {
    id: 'i12', title: 'Follow-Up Sequence: No Reply in 5 Days', folderId: 'email-outreach',
    type: 'email', status: 'draft', channel: 'Email',
    preview: 'Hi {firstName}, just circling back on my note from last week. I know timing isn\'t always right, so completely understand if this isn\'t a priority.',
    tags: ['follow-up', 'sequence'], createdAt: '2025-04-22', updatedAt: '2025-04-22',
  },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

const STATUS_META = {
  draft:     { label: 'Draft',     color: '#6B7280', bg: '#F3F4F6' },
  review:    { label: 'In Review', color: '#D97706', bg: '#FFFBEB' },
  approved:  { label: 'Approved',  color: '#2563EB', bg: '#EFF6FF' },
  published: { label: 'Published', color: '#059669', bg: '#ECFDF5' },
}

const TYPE_META = {
  email:        { label: 'Email',        Icon: Mail,        color: '#2563EB' },
  article:      { label: 'Article',      Icon: BookOpen,    color: '#7C3AED' },
  post:         { label: 'Post',         Icon: MessageSquare, color: '#0A66C2' },
  thread:       { label: 'Thread',       Icon: MessageSquare, color: '#111827' },
  blog:         { label: 'Blog',         Icon: FileText,    color: '#7C3AED' },
  doc:          { label: 'Document',     Icon: File,        color: '#059669' },
  presentation: { label: 'Presentation', Icon: Layers,      color: '#D97706' },
  page:         { label: 'Landing Page', Icon: Globe,       color: '#2563EB' },
  video:        { label: 'Video',        Icon: Video,       color: '#DC2626' },
  image:        { label: 'Image',        Icon: Image,       color: '#D97706' },
}

function fmtDate(d) {
  if (!d) return '—'
  try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return d }
}

function uid() { return Math.random().toString(36).slice(2, 10) }

// ── Folder tree node ───────────────────────────────────────────────────────────
function FolderNode({ folder, depth, children, activeId, onSelect, onDelete, onRename, itemCount }) {
  const [expanded, setExpanded] = useState(true)
  const [renaming, setRenaming] = useState(false)
  const [renameVal, setRenameVal] = useState(folder.label)
  const [hov, setHov] = useState(false)
  const hasChildren = children && children.length > 0
  const isActive = activeId === folder.id

  return (
    <div>
      <div
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        onClick={() => { onSelect(folder.id); if (hasChildren) setExpanded(e => !e) }}
        style={{
          display: 'flex', alignItems: 'center', gap: 5,
          padding: `5px ${8 + depth * 14}px 5px 8px`,
          paddingLeft: 8 + depth * 14,
          borderRadius: 6, cursor: 'pointer', marginBottom: 1,
          background: isActive ? '#EFF6FF' : hov ? '#F9FAFB' : 'transparent',
          transition: 'background .1s',
        }}
      >
        {hasChildren ? (
          <span style={{ color: isActive ? '#2563EB' : C.muted, flexShrink: 0 }}>
            {expanded ? <ChevronDown size={12}/> : <ChevronRight size={12}/>}
          </span>
        ) : <span style={{ width: 12, flexShrink: 0 }} />}

        {expanded && hasChildren
          ? <FolderOpen size={13} color={folder.color || (isActive ? '#2563EB' : '#6B7280')} style={{ flexShrink: 0 }} />
          : <Folder size={13} color={folder.color || (isActive ? '#2563EB' : '#6B7280')} style={{ flexShrink: 0 }} />
        }

        {renaming ? (
          <input
            autoFocus
            value={renameVal}
            onChange={e => setRenameVal(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { onRename(folder.id, renameVal); setRenaming(false) } if (e.key === 'Escape') { setRenameVal(folder.label); setRenaming(false) } }}
            onClick={e => e.stopPropagation()}
            style={{ flex: 1, fontSize: 12.5, border: '1px solid #2563EB', borderRadius: 4, padding: '1px 5px', outline: 'none', background: '#EFF6FF' }}
          />
        ) : (
          <span style={{ flex: 1, fontSize: 12.5, fontWeight: isActive ? 600 : 400, color: isActive ? '#2563EB' : C.sub, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {folder.label}
          </span>
        )}

        {itemCount > 0 && !renaming && (
          <span style={{ fontSize: 10, color: isActive ? '#2563EB' : C.muted, background: isActive ? '#DBEAFE' : '#F3F4F6', padding: '0 5px', borderRadius: 9 }}>
            {itemCount}
          </span>
        )}

        {hov && !renaming && (
          <div style={{ display: 'flex', gap: 2, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
            <button onClick={() => setRenaming(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, borderRadius: 4, color: C.muted, display:'flex', alignItems:'center' }} title="Rename">
              <Edit2 size={11}/>
            </button>
            {depth > 0 && (
              <button onClick={() => onDelete(folder.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, borderRadius: 4, color: C.muted, display:'flex', alignItems:'center' }} title="Delete">
                <Trash2 size={11}/>
              </button>
            )}
          </div>
        )}
      </div>

      {expanded && hasChildren && (
        <div>{children}</div>
      )}
    </div>
  )
}

// ── Content card (grid) ────────────────────────────────────────────────────────
function ContentCard({ item, onOpen, onDelete, folderLabel }) {
  const [hov, setHov] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const tm = TYPE_META[item.type] || TYPE_META.doc
  const sm = STATUS_META[item.status] || STATUS_META.draft
  const { Icon } = tm

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => { setHov(false); setMenuOpen(false) }}
      onClick={() => onOpen(item)}
      style={{
        background: '#fff', borderRadius: 10, border: `1px solid ${hov ? '#2563EB40' : C.border}`,
        padding: '14px 16px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 10,
        boxShadow: hov ? '0 4px 12px rgba(37,99,235,.08)' : C.shadow,
        transition: 'all .15s', transform: hov ? 'translateY(-1px)' : 'none', position: 'relative',
      }}
    >
      {/* Type icon + status */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ width: 34, height: 34, borderRadius: 8, background: tm.color + '12', border: `1px solid ${tm.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={15} color={tm.color} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10.5, fontWeight: 600, padding: '2px 8px', borderRadius: 20, color: sm.color, background: sm.bg, border: `1px solid ${sm.color}25` }}>
            {sm.label}
          </span>
          <button
            onClick={e => { e.stopPropagation(); setMenuOpen(m => !m) }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, display: 'flex', padding: 2, borderRadius: 4 }}>
            <MoreHorizontal size={14}/>
          </button>
        </div>
      </div>

      {/* Title */}
      <div style={{ fontSize: 13, fontWeight: 600, color: C.text, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {item.title}
      </div>

      {/* Preview */}
      <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {item.preview}
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, borderTop: `1px solid ${C.borderLight}` }}>
        <span style={{ fontSize: 10.5, fontWeight: 600, color: tm.color, background: tm.color + '10', padding: '2px 7px', borderRadius: 5 }}>{item.channel}</span>
        <span style={{ fontSize: 10.5, color: C.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
          <Clock size={10}/>{fmtDate(item.updatedAt)}
        </span>
      </div>

      {/* Tags */}
      {item.tags?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {item.tags.slice(0, 3).map(t => (
            <span key={t} style={{ fontSize: 10, color: C.muted, background: '#F3F4F6', padding: '1px 6px', borderRadius: 4 }}>#{t}</span>
          ))}
        </div>
      )}

      {/* Hover menu */}
      {menuOpen && (
        <div
          onClick={e => e.stopPropagation()}
          style={{ position: 'absolute', top: 44, right: 10, background: '#fff', border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,.12)', zIndex: 100, padding: '4px 0', minWidth: 130 }}>
          {[
            { icon: <Edit2 size={12}/>, label: 'Edit', action: () => { onOpen(item); setMenuOpen(false) } },
            { icon: <Copy size={12}/>, label: 'Duplicate', action: () => {} },
            { icon: <Trash2 size={12}/>, label: 'Delete', action: () => { onDelete(item.id); setMenuOpen(false) }, danger: true },
          ].map(m => (
            <button key={m.label} onClick={m.action} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 12px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12.5, color: m.danger ? '#DC2626' : C.sub, textAlign: 'left' }}
              onMouseEnter={e => e.currentTarget.style.background = m.danger ? '#FEF2F2' : '#F9FAFB'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              {m.icon}{m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Content list row ───────────────────────────────────────────────────────────
function ContentRow({ item, onOpen, onDelete }) {
  const [hov, setHov] = useState(false)
  const tm = TYPE_META[item.type] || TYPE_META.doc
  const sm = STATUS_META[item.status] || STATUS_META.draft
  const { Icon } = tm

  return (
    <tr
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      onClick={() => onOpen(item)}
      style={{ borderBottom: `1px solid ${C.borderLight}`, cursor: 'pointer', background: hov ? '#F9FAFB' : 'transparent', transition: 'background .1s' }}>
      <td style={{ padding: '10px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: 7, background: tm.color + '12', border: `1px solid ${tm.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon size={13} color={tm.color}/>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{item.title}</div>
            <div style={{ fontSize: 11.5, color: C.muted, marginTop: 1 }}>{item.preview?.slice(0, 60)}…</div>
          </div>
        </div>
      </td>
      <td style={{ padding: '10px 16px' }}>
        <span style={{ fontSize: 11.5, fontWeight: 600, color: tm.color, background: tm.color + '10', padding: '2px 8px', borderRadius: 5 }}>{item.channel}</span>
      </td>
      <td style={{ padding: '10px 16px' }}>
        <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 9px', borderRadius: 20, color: sm.color, background: sm.bg, border: `1px solid ${sm.color}25` }}>{sm.label}</span>
      </td>
      <td style={{ padding: '10px 16px', fontSize: 12, color: C.muted }}>
        {item.tags?.slice(0, 2).map(t => <span key={t} style={{ marginRight: 4, background: '#F3F4F6', padding: '1px 6px', borderRadius: 4, fontSize: 10.5 }}>#{t}</span>)}
      </td>
      <td style={{ padding: '10px 16px', fontSize: 12, color: C.muted, whiteSpace: 'nowrap' }}>{fmtDate(item.updatedAt)}</td>
      <td style={{ padding: '10px 16px' }}>
        <button onClick={e => { e.stopPropagation(); onDelete(item.id) }} style={{ display: 'flex', background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: 4, borderRadius: 5 }}>
          <Trash2 size={13}/>
        </button>
      </td>
    </tr>
  )
}

// ── Item detail / edit modal ───────────────────────────────────────────────────
function ItemModal({ item, folders, onClose, onSave }) {
  const [form, setForm] = useState({ ...item })
  const tm = TYPE_META[form.type] || TYPE_META.doc
  const sm = STATUS_META[form.status] || STATUS_META.draft

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 500, display: 'flex' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.3)', backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'relative', marginLeft: 'auto', width: 560, background: '#fff', height: '100%', display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 32px rgba(0,0,0,.12)', zIndex: 1 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: tm.color + '14', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <tm.Icon size={14} color={tm.color}/>
            </div>
            <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>Edit Content</span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, display: 'flex', padding: 4 }}><X size={18}/></button>
        </div>

        {/* Form */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
          <Field label="Title">
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text }} />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Type">
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text, background: '#fff' }}>
                {Object.entries(TYPE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text, background: '#fff' }}>
                {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </Field>
            <Field label="Channel">
              <input value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text }} />
            </Field>
            <Field label="Folder">
              <select value={form.folderId} onChange={e => setForm(f => ({ ...f, folderId: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text, background: '#fff' }}>
                {folders.map(fo => <option key={fo.id} value={fo.id}>{fo.label}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Preview / Summary">
            <textarea value={form.preview} onChange={e => setForm(f => ({ ...f, preview: e.target.value }))} rows={3}
              style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text, resize: 'vertical', fontFamily: 'inherit' }} />
          </Field>

          <Field label="Tags (comma separated)">
            <input value={(form.tags || []).join(', ')} onChange={e => setForm(f => ({ ...f, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))}
              style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text }} />
          </Field>

          <div style={{ background: '#F8FAFC', borderRadius: 8, border: `1px solid ${C.border}`, padding: '12px 14px', marginTop: 4 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .7, marginBottom: 8 }}>Meta</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12, color: C.sub }}>
              <div><span style={{ color: C.muted }}>Created:</span> {fmtDate(form.createdAt)}</div>
              <div><span style={{ color: C.muted }}>Updated:</span> {fmtDate(form.updatedAt)}</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 20px', borderTop: `1px solid ${C.border}`, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: 7, border: `1px solid ${C.border}`, background: '#fff', fontSize: 13, cursor: 'pointer', color: C.sub }}>Cancel</button>
          <button onClick={() => { onSave({ ...form, updatedAt: new Date().toISOString().slice(0, 10) }); onClose() }}
            style={{ padding: '8px 18px', borderRadius: 7, border: 'none', background: '#2563EB', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: C.muted, marginBottom: 5, textTransform: 'uppercase', letterSpacing: .5 }}>{label}</label>
      {children}
    </div>
  )
}

// ── Add content modal ──────────────────────────────────────────────────────────
function AddItemModal({ folders, defaultFolderId, onClose, onAdd }) {
  const [form, setForm] = useState({
    title: '', type: 'email', channel: 'Email', status: 'draft',
    preview: '', tags: '', folderId: defaultFolderId || folders[0]?.id || '',
  })

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.35)', backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'relative', background: '#fff', borderRadius: 14, width: 480, boxShadow: '0 20px 60px rgba(0,0,0,.18)', zIndex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: `1px solid ${C.border}` }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Add Content</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, display:'flex' }}><X size={18}/></button>
        </div>
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Field label="Title">
            <input autoFocus value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Q3 Outreach Email – SaaS Founders"
              style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text }} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Type">
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text, background: '#fff' }}>
                {Object.entries(TYPE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </Field>
            <Field label="Channel">
              <input value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}
                placeholder="Email / LinkedIn / Blog…"
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text }} />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text, background: '#fff' }}>
                {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </Field>
            <Field label="Folder">
              <select value={form.folderId} onChange={e => setForm(f => ({ ...f, folderId: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text, background: '#fff' }}>
                {folders.map(fo => <option key={fo.id} value={fo.id}>{fo.label}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Preview">
            <textarea value={form.preview} onChange={e => setForm(f => ({ ...f, preview: e.target.value }))} rows={2}
              placeholder="Short summary or first lines of the content…"
              style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text, resize: 'none', fontFamily: 'inherit' }} />
          </Field>
          <Field label="Tags (comma separated)">
            <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
              placeholder="outreach, saas, q3"
              style={{ width: '100%', padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 13, outline: 'none', color: C.text }} />
          </Field>
        </div>
        <div style={{ padding: '12px 20px', borderTop: `1px solid ${C.border}`, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: 7, border: `1px solid ${C.border}`, background: '#fff', fontSize: 13, cursor: 'pointer', color: C.sub }}>Cancel</button>
          <button
            disabled={!form.title.trim()}
            onClick={() => {
              onAdd({ ...form, id: uid(), tags: form.tags.split(',').map(t => t.trim()).filter(Boolean), createdAt: new Date().toISOString().slice(0, 10), updatedAt: new Date().toISOString().slice(0, 10) })
              onClose()
            }}
            style={{ padding: '8px 18px', borderRadius: 7, border: 'none', background: form.title.trim() ? '#2563EB' : '#93C5FD', color: '#fff', fontSize: 13, fontWeight: 600, cursor: form.title.trim() ? 'pointer' : 'default' }}>
            Add Content
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────
export function ContentHubPage() {
  const [folders, setFolders]         = useState([])
  const [items, setItems]             = useState([])
  const [loading, setLoading]         = useState(true)
  const [selectedFolderId, setSelectedFolderId] = useState('all')
  const [viewMode, setViewMode]       = useState('grid')
  const [searchQ, setSearchQ]         = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [openItem, setOpenItem]       = useState(null)
  const [showAddItem, setShowAddItem] = useState(false)
  const [newFolderParent, setNewFolderParent] = useState(null)
  const [newFolderName, setNewFolderName] = useState('')
  const [showNewFolderInput, setShowNewFolderInput] = useState(false)
  const newFolderRef = useRef(null)

  useEffect(() => {
    Promise.all([ContentApi.getFolders(), ContentApi.getItems()])
      .then(([f, i]) => { setFolders(f); setItems(i) })
      .finally(() => setLoading(false))
  }, [])

  // Folder counts (direct + recursive)
  function getDescendantIds(folderId) {
    const children = folders.filter(f => f.parentId === folderId)
    return [folderId, ...children.flatMap(c => getDescendantIds(c.id))]
  }
  function folderItemCount(folderId) {
    const ids = getDescendantIds(folderId)
    return items.filter(i => ids.includes(i.folderId)).length
  }

  // Filtered items
  const visibleItems = items.filter(item => {
    if (selectedFolderId !== 'all') {
      const ids = getDescendantIds(selectedFolderId)
      if (!ids.includes(item.folderId)) return false
    }
    if (statusFilter !== 'all' && item.status !== statusFilter) return false
    if (searchQ) {
      const q = searchQ.toLowerCase()
      return item.title.toLowerCase().includes(q) || item.preview?.toLowerCase().includes(q) || item.tags?.some(t => t.includes(q))
    }
    return true
  })

  // Folder actions
  async function addFolder(parentId, label) {
    if (!label.trim()) return
    const newFolder = await ContentApi.createFolder({ id: uid(), label: label.trim(), parentId })
    setFolders(f => [...f, newFolder])
  }
  async function deleteFolder(id) {
    await ContentApi.deleteFolder(id)
    setFolders(f => f.filter(fo => fo.id !== id && fo.parentId !== id))
    setItems(i => i.filter(it => it.folderId !== id))
    if (selectedFolderId === id) setSelectedFolderId('all')
  }
  async function renameFolder(id, label) {
    await ContentApi.updateFolder(id, { label })
    setFolders(f => f.map(fo => fo.id === id ? { ...fo, label } : fo))
  }

  // Item actions
  async function deleteItem(id) {
    await ContentApi.deleteItem(id)
    setItems(i => i.filter(it => it.id !== id))
  }
  async function saveItem(updated) {
    const saved = await ContentApi.updateItem(updated.id, updated)
    setItems(i => i.map(it => it.id === updated.id ? saved : it))
  }
  async function addItem(item) {
    const created = await ContentApi.createItem(item)
    setItems(i => [created, ...i])
  }

  // Build tree
  const rootFolders = folders.filter(f => !f.parentId)

  function renderTree(parentId, depth) {
    return folders
      .filter(f => f.parentId === parentId)
      .map(f => (
        <FolderNode
          key={f.id} folder={f} depth={depth}
          activeId={selectedFolderId}
          onSelect={id => { setSelectedFolderId(id); setSearchQ('') }}
          onDelete={deleteFolder}
          onRename={renameFolder}
          itemCount={folderItemCount(f.id)}
        >
          {renderTree(f.id, depth + 1)}
        </FolderNode>
      ))
  }

  const selectedFolder = folders.find(f => f.id === selectedFolderId)
  const folderName = selectedFolderId === 'all' ? 'All Content' : selectedFolder?.label || 'Folder'

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: C.muted, fontSize: 14 }}>
      Loading Content Hub…
    </div>
  )

  return (
    <div style={{ display: 'flex', height: '100%', background: C.bg, overflow: 'hidden' }}>

      {/* ── Left: Folder sidebar ──────────────────────────────────── */}
      <aside style={{ width: 232, background: '#fff', borderRight: `1px solid ${C.border}`, display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '14px 14px 10px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <div style={{ width: 26, height: 26, borderRadius: 7, background: 'linear-gradient(135deg,#2563EB,#4F46E5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Layers size={12} color="#fff"/>
              </div>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: C.text }}>Content Hub</span>
            </div>
            <button
              onClick={() => setShowNewFolderInput(v => !v)}
              title="New folder"
              style={{ display: 'flex', alignItems: 'center', padding: 5, borderRadius: 7, border: `1px solid ${C.border}`, background: '#fff', cursor: 'pointer', color: C.muted }}>
              <FolderPlus size={13}/>
            </button>
          </div>

          {/* New root folder input */}
          {showNewFolderInput && (
            <div style={{ display: 'flex', gap: 5 }}>
              <input
                ref={newFolderRef}
                autoFocus
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { addFolder(null, newFolderName); setNewFolderName(''); setShowNewFolderInput(false) } if (e.key === 'Escape') { setShowNewFolderInput(false) } }}
                placeholder="Folder name…"
                style={{ flex: 1, padding: '5px 8px', border: `1px solid #2563EB`, borderRadius: 6, fontSize: 12, outline: 'none', color: C.text }}
              />
              <button onClick={() => { addFolder(null, newFolderName); setNewFolderName(''); setShowNewFolderInput(false) }}
                style={{ padding: '4px 8px', borderRadius: 6, background: '#2563EB', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex' }}>
                <Check size={12}/>
              </button>
            </div>
          )}
        </div>

        {/* Tree */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 6px' }}>
          {/* All Content */}
          <div
            onClick={() => setSelectedFolderId('all')}
            style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '5px 10px', borderRadius: 6, cursor: 'pointer', marginBottom: 4, background: selectedFolderId === 'all' ? '#EFF6FF' : 'transparent' }}
            onMouseEnter={e => { if (selectedFolderId !== 'all') e.currentTarget.style.background = '#F9FAFB' }}
            onMouseLeave={e => { if (selectedFolderId !== 'all') e.currentTarget.style.background = 'transparent' }}>
            <Layers size={13} color={selectedFolderId === 'all' ? '#2563EB' : '#6B7280'}/>
            <span style={{ flex: 1, fontSize: 12.5, fontWeight: selectedFolderId === 'all' ? 600 : 400, color: selectedFolderId === 'all' ? '#2563EB' : C.sub }}>All Content</span>
            <span style={{ fontSize: 10, color: selectedFolderId === 'all' ? '#2563EB' : C.muted, background: selectedFolderId === 'all' ? '#DBEAFE' : '#F3F4F6', padding: '0 5px', borderRadius: 9 }}>{items.length}</span>
          </div>

          <div style={{ height: 1, background: C.border, margin: '4px 6px 8px' }} />

          {/* Root folder nodes */}
          {rootFolders.map(f => (
            <FolderNode
              key={f.id} folder={f} depth={0}
              activeId={selectedFolderId}
              onSelect={id => { setSelectedFolderId(id); setSearchQ('') }}
              onDelete={deleteFolder}
              onRename={renameFolder}
              itemCount={folderItemCount(f.id)}
            >
              {renderTree(f.id, 1)}
            </FolderNode>
          ))}

          {/* Add sub-folder under current */}
          {selectedFolderId !== 'all' && (
            <button
              onClick={() => { const n = prompt('Sub-folder name:'); if (n) addFolder(selectedFolderId, n) }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', marginTop: 8, padding: '5px 10px', background: 'none', border: `1px dashed ${C.border}`, borderRadius: 6, cursor: 'pointer', color: C.muted, fontSize: 12 }}>
              <Plus size={11}/> Add sub-folder
            </button>
          )}
        </div>

        {/* Stats footer */}
        <div style={{ padding: '10px 12px', borderTop: `1px solid ${C.border}`, flexShrink: 0 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .7, marginBottom: 6 }}>Quick Stats</div>
          {[
            { label: 'Total pieces', value: items.length },
            { label: 'Published', value: items.filter(i => i.status === 'published').length, color: '#059669' },
            { label: 'In Review', value: items.filter(i => i.status === 'review').length, color: '#D97706' },
            { label: 'Drafts', value: items.filter(i => i.status === 'draft').length, color: '#6B7280' },
          ].map(s => (
            <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 3 }}>
              <span style={{ color: C.muted }}>{s.label}</span>
              <span style={{ fontWeight: 700, color: s.color || C.text }}>{s.value}</span>
            </div>
          ))}
        </div>
      </aside>

      {/* ── Right: Content area ───────────────────────────────────── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Top bar */}
        <div style={{ background: '#fff', borderBottom: `1px solid ${C.border}`, padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, gap: 12 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{folderName}</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 1 }}>{visibleItems.length} item{visibleItems.length !== 1 ? 's' : ''}</div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, maxWidth: 400 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 12px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#F9FAFB', flex: 1 }}>
              <Search size={13} color={C.muted}/>
              <input
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                placeholder="Search title, preview, tags…"
                style={{ flex: 1, border: 'none', background: 'transparent', fontSize: 13, outline: 'none', color: C.text }}
              />
              {searchQ && <button onClick={() => setSearchQ('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, display:'flex' }}><X size={12}/></button>}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Status filter */}
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              style={{ padding: '6px 10px', border: `1px solid ${C.border}`, borderRadius: 7, fontSize: 12.5, outline: 'none', color: C.sub, background: '#fff', cursor: 'pointer' }}>
              <option value="all">All Status</option>
              {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>

            {/* View toggle */}
            <div style={{ display: 'flex', border: `1px solid ${C.border}`, borderRadius: 7, overflow: 'hidden' }}>
              {[['grid', <LayoutGrid size={13}/>], ['list', <List size={13}/>]].map(([mode, icon]) => (
                <button key={mode} onClick={() => setViewMode(mode)}
                  style={{ padding: '6px 10px', background: viewMode === mode ? '#EFF6FF' : '#fff', border: 'none', cursor: 'pointer', color: viewMode === mode ? '#2563EB' : C.muted, display: 'flex', alignItems: 'center', transition: 'background .1s' }}>
                  {icon}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowAddItem(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, background: '#2563EB', border: 'none', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              <Plus size={14} strokeWidth={2.5}/> Add Content
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
          {visibleItems.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60%', gap: 12 }}>
              <div style={{ width: 60, height: 60, borderRadius: 16, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Layers size={26} color="#D1D5DB"/>
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.sub }}>
                {searchQ ? 'No results found' : 'No content here yet'}
              </div>
              <div style={{ fontSize: 13, color: C.muted }}>
                {searchQ ? 'Try a different search term.' : 'Add your first piece of content to this folder.'}
              </div>
              {!searchQ && (
                <button onClick={() => setShowAddItem(true)}
                  style={{ marginTop: 4, padding: '9px 18px', borderRadius: 8, background: '#2563EB', border: 'none', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Plus size={14}/> Add Content
                </button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
              {visibleItems.map(item => (
                <ContentCard key={item.id} item={item} onOpen={setOpenItem} onDelete={deleteItem} />
              ))}
            </div>
          ) : (
            <div style={{ background: '#fff', borderRadius: 10, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: C.bg }}>
                    {['Title', 'Channel', 'Status', 'Tags', 'Updated', ''].map(h => (
                      <th key={h} style={{ padding: '8px 16px', textAlign: 'left', fontSize: 10.5, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: .7, borderBottom: `1px solid ${C.border}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleItems.map(item => (
                    <ContentRow key={item.id} item={item} onOpen={setOpenItem} onDelete={deleteItem} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Modals */}
      {openItem && (
        <ItemModal item={openItem} folders={folders} onClose={() => setOpenItem(null)} onSave={saveItem} />
      )}
      {showAddItem && (
        <AddItemModal folders={folders} defaultFolderId={selectedFolderId !== 'all' ? selectedFolderId : null} onClose={() => setShowAddItem(false)} onAdd={addItem} />
      )}
    </div>
  )
}
