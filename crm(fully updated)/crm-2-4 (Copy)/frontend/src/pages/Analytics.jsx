import { useState, useEffect } from 'react'
import { C, API_BASE } from '../lib/constants'
import { SB, St, PH, ES } from '../components/common/Atoms'
import { AnalyticsApi } from '../api/Analytics.api'

export function AnalyticsPage({ leads }) {
  const [tab, setTab] = useState('overview')
  const [qualRate, setQualRate] = useState(null)
  const [rejections, setRejections] = useState(null)
  const [sources, setSources] = useState(null)
  const [reviewers, setReviewers] = useState(null)
  const [loadingTab, setLoadingTab] = useState(false)

  useEffect(() => {
    if (tab === 'overview') return
    setLoadingTab(true)
    const fetcher =
      tab === 'qualrate'   ? AnalyticsApi.qualrate() :
      tab === 'rejections' ? AnalyticsApi.rejections() :
      tab === 'sources'    ? AnalyticsApi.sources() :
      tab === 'reviewers'  ? AnalyticsApi.reviewers() : null
    if (!fetcher) { setLoadingTab(false); return }
    fetcher
      .then(d => {
        if (tab === 'qualrate')   setQualRate(d)
        if (tab === 'rejections') setRejections(d)
        if (tab === 'sources')    setSources(d)
        if (tab === 'reviewers')  setReviewers(d)
      })
      .catch(() => {})
      .finally(() => setLoadingTab(false))
  }, [tab])

  const TABS = [{ k: 'overview', l: 'Overview' }, { k: 'qualrate', l: 'Qual Rate' }, { k: 'rejections', l: 'Rejections' }, { k: 'sources', l: 'Source Quality' }, { k: 'reviewers', l: 'Reviewers' }]
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const sent = [12, 18, 9, 24, 20, 5, 8]; const opened = [8, 13, 6, 17, 14, 3, 5]
  const maxVal = Math.max(...sent)
  const conversions = [
    { from: 'CRM', to: 'ICP', pct: 100 }, { from: 'ICP', to: 'Qualified', pct: 72 },
    { from: 'Qualified', to: 'Email', pct: 88 }, { from: 'Email', to: 'Response', pct: 61 },
    { from: 'Response', to: 'Demo', pct: 33 }, { from: 'Demo', to: 'Won', pct: 46 },
  ]

  const TabBar = () => (
    <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid #f0f0f0', paddingBottom: 0 }}>
      {TABS.map(t => (
        <button key={t.k} onClick={() => setTab(t.k)} style={{
          padding: '7px 16px', fontSize: 12.5, fontWeight: tab === t.k ? 700 : 500,
          color: tab === t.k ? C.primary : C.muted, background: 'none', border: 'none',
          borderBottom: tab === t.k ? `2px solid ${C.primary}` : '2px solid transparent',
          cursor: 'pointer', marginBottom: -1, transition: 'all .15s',
        }}>{t.l}</button>
      ))}
    </div>
  )

  const Spinner = () => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60 }}>
      <span style={{ width: 28, height: 28, border: '3px solid #e5e7eb', borderTopColor: C.primary, borderRadius: '50%', display: 'inline-block', animation: 'spin .8s linear infinite' }} />
    </div>
  )

  const batchHistory = [
    { id: 'B1', qualPct: 71, source: 'visitor.iq' }, { id: 'B2', qualPct: 65, source: 'visitor.iq' },
    { id: 'B3', qualPct: 58, source: 'MongoDB' }, { id: 'B4', qualPct: 43, source: 'MongoDB' },
    { id: 'B5', qualPct: 37, source: 'visitor.iq' }, { id: 'B6', qualPct: 68, source: 'Domain enrich' },
    { id: 'B7', qualPct: 79, source: 'Domain enrich' }, { id: 'B8', qualPct: 65, source: 'visitor.iq' },
  ]
  const maxBatch = Math.max(...batchHistory.map(b => b.qualPct))
  const renderOverview = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <SB title="Qualification rate by batch">
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 160, paddingBottom: 4 }}>
          {batchHistory.map(b => (
            <div key={b.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 10, color: b.qualPct < 40 ? C.red : b.qualPct < 60 ? C.amber : C.green, fontWeight: 700 }}>{b.qualPct}%</span>
              <div style={{
                width: '100%', borderRadius: '3px 3px 0 0', transition: 'height .4s',
                background: b.qualPct < 40 ? C.red : b.qualPct < 60 ? C.amber : C.green,
                height: `${(b.qualPct / maxBatch) * 100}%`
              }} />
              <div style={{ fontSize: 10.5, color: C.muted }}>{b.id}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          {[{ l: '≥60% healthy', c: C.green }, { l: '40–60% warning', c: C.amber }, { l: '<40% critical', c: C.red }].map(x => (
            <div key={x.l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: x.c, display: 'inline-block' }} />
              <span style={{ fontSize: 11, color: C.muted }}>{x.l}</span>
            </div>
          ))}
        </div>
      </SB>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <SB title="Rejection reasons (all time)">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {[{ r: 'Wrong industry', p: 32 }, { r: 'Too small', p: 24 }, { r: 'Low ICP score', p: 20 }, { r: 'Duplicate', p: 14 }, { r: 'Other', p: 10 }].map(x => (
              <div key={x.r}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ fontSize: 12.5 }}>{x.r}</span><span style={{ fontSize: 12, color: C.muted }}>{x.p}%</span>
                </div>
                <div style={{ height: 5, background: '#f0f0f0', borderRadius: 3 }}>
                  <div style={{ height: '100%', width: `${x.p}%`, background: C.red, borderRadius: 3 }} />
                </div>
              </div>
            ))}
          </div>
        </SB>
        <SB title="Source performance">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[{ s: 'visitor.iq', q: 68 }, { s: 'Domain enrich', q: 85, best: true }, { s: 'MongoDB', q: 42, warn: true }].map(x => (
              <div key={x.s}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ fontSize: 12.5 }}>{x.s} {x.best && '★'}{x.warn && '⚠'}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: x.q >= 60 ? C.green : x.q >= 40 ? C.amber : C.red }}>{x.q}% qual</span>
                </div>
                <div style={{ height: 5, background: '#f0f0f0', borderRadius: 3 }}>
                  <div style={{ height: '100%', width: `${x.q}%`, background: x.q >= 60 ? C.green : x.q >= 40 ? C.amber : C.red, borderRadius: 3 }} />
                </div>
              </div>
            ))}
          </div>
        </SB>
      </div>
      <SB title="Stage conversion rates">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {conversions.map(c => (
            <div key={c.from}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 12, color: C.muted }}>{c.from} → {c.to}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: c.pct >= 80 ? C.green : c.pct >= 60 ? C.blue : C.amber }}>{c.pct}%</span>
              </div>
              <div style={{ height: 4, background: '#f0f0f0', borderRadius: 2 }}>
                <div style={{ height: '100%', borderRadius: 2, transition: 'width .4s', background: c.pct >= 80 ? C.green : c.pct >= 60 ? C.blue : C.amber, width: `${c.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </SB>
    </div>
  )

  const renderQualRate = () => {
    if (loadingTab) return <Spinner />
    if (!qualRate) return <ES message="No data yet" />
    const q = qualRate
    const belowThreshold = q.qualRate < 40
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 20 }}>
        <St value={q.total} label="Total reviewed" color={C.primary} />
        <St value={q.qualified} label="Qualified" color={C.green} />
        <St value={q.disqualified} label="Rejected" color={C.red} />
        <St value={`${q.qualRate}%`} label="Qual rate"
          color={belowThreshold ? C.red : q.qualRate >= 60 ? C.green : C.amber}
          subtitle={belowThreshold ? '⚠ Below 40% threshold' : undefined} />
      </div>
    )
  }

  const renderRejections = () => {
    if (loadingTab) return <Spinner />
    if (!rejections || !rejections.breakdown?.length) return <ES message="No rejections recorded yet" />
    const max = rejections.breakdown[0].count
    return (
      <SB title={`Rejection reasons — ${rejections.total} total`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rejections.breakdown.map(r => (
            <div key={r.reason}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 12.5, color: C.text, fontWeight: 500 }}>{r.reason}</span>
                <span style={{ fontSize: 12, color: C.muted }}>{r.count} · {Math.round(r.count / rejections.total * 100)}%</span>
              </div>
              <div style={{ height: 6, background: '#f0f0f0', borderRadius: 3 }}>
                <div style={{ height: '100%', borderRadius: 3, background: C.red, transition: 'width .4s', width: `${(r.count / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </SB>
    )
  }

  const renderSources = () => {
    if (loadingTab) return <Spinner />
    if (!sources || !sources.length) return <ES message="No source data yet" />
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
          <a href={`${API_BASE}/analytics/export/rejected`} download
            style={{
              fontSize: 12, color: C.primary, textDecoration: 'none', fontWeight: 600,
              padding: '6px 14px', border: `1px solid ${C.primary}`, borderRadius: 7
            }}>
            ↓ Export rejected leads CSV
          </a>
        </div>
        <SB title="Source quality">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
                {['Source', 'Total', 'Qualified', 'Rejected', 'Qual Rate'].map(h => (
                  <th key={h} style={{ padding: '6px 10px', textAlign: 'left', fontSize: 11.5, color: C.muted, fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sources.map(s => {
                const highRej = (100 - s.qualRate) > 60
                return (
                  <tr key={s.source} style={{ borderBottom: '1px solid #f9f9f9' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 500 }}>{s.source || '—'}</td>
                    <td style={{ padding: '8px 10px', color: C.muted }}>{s.total}</td>
                    <td style={{ padding: '8px 10px', color: C.green }}>{s.qualified}</td>
                    <td style={{ padding: '8px 10px', color: C.red }}>{s.rejected}</td>
                    <td style={{ padding: '8px 10px' }}>
                      <span style={{
                        fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                        background: highRej ? '#FEF2F2' : s.qualRate >= 60 ? '#ECFDF5' : '#FFFBEB',
                        color: highRej ? C.red : s.qualRate >= 60 ? C.green : C.amber
                      }}>
                        {s.qualRate}%{highRej ? ' ⚠' : ''}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </SB>
      </div>
    )
  }

  const renderReviewers = () => {
    if (loadingTab) return <Spinner />
    if (!reviewers || !reviewers.length) return <ES message="No reviewer data yet" />
    return (
      <SB title="Reviewer performance">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
              {['Reviewer', 'Assigned', 'Qualified', 'Rejected', 'Qual Rate'].map(h => (
                <th key={h} style={{ padding: '6px 10px', textAlign: 'left', fontSize: 11.5, color: C.muted, fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reviewers.map(r => (
              <tr key={r.reviewer} style={{ borderBottom: '1px solid #f9f9f9' }}>
                <td style={{ padding: '8px 10px', fontWeight: 500 }}>{r.reviewer}</td>
                <td style={{ padding: '8px 10px', color: C.muted }}>{r.total}</td>
                <td style={{ padding: '8px 10px', color: C.green }}>{r.qualified}</td>
                <td style={{ padding: '8px 10px', color: C.red }}>{r.rejected}</td>
                <td style={{ padding: '8px 10px' }}>
                  <span style={{
                    fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                    background: r.qualRate >= 60 ? '#ECFDF5' : r.qualRate >= 40 ? '#FFFBEB' : '#FEF2F2',
                    color: r.qualRate >= 60 ? C.green : r.qualRate >= 40 ? C.amber : C.red
                  }}>
                    {r.qualRate}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </SB>
    )
  }

  return (
    <div style={{ padding: '28px', flex: 1, minWidth: 0 }}>
      <PH title="Analytics" subtitle="Pipeline performance, qualification rates and source quality" />
      <TabBar />
      {tab === 'overview' && renderOverview()}
      {tab === 'qualrate' && renderQualRate()}
      {tab === 'rejections' && renderRejections()}
      {tab === 'sources' && renderSources()}
      {tab === 'reviewers' && renderReviewers()}
    </div>
  )
}
