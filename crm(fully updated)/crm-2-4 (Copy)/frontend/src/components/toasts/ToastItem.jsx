import { C, STEP_LABELS } from '../../lib/constants'
import StepTrack from './StepTrack'

export default function ToastItem({ toast, onDismiss }) {
  const isProgress = toast.type === 'progress'
  const isSuccess = toast.type === 'success'
  const isError = toast.type === 'error'
  const steps = toast.steps || []
  const activeStep = steps.find(s => s.active)
  const doneCount = steps.filter(s => s.done).length

  const bg = isError ? '#180a0a' : isSuccess ? '#0a140e' : '#17171f'
  const border = isError ? '#4a1a1a' : isSuccess ? '#1e4030' : '#27273a'
  const accentColor = isError ? C.red : isSuccess ? '#34d399' : C.primary

  return (
    <div style={{
      background: bg, borderRadius: 14, padding: '14px 16px',
      boxShadow: '0 12px 40px rgba(0,0,0,.55)', marginBottom: 8, width: 340,
      animation: 'fadeUp .18s ease both', border: `1px solid ${border}`
    }}>

      {/* Header row */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: steps.length ? 10 : 0 }}>
        <div style={{ flexShrink: 0 }}>
          {isProgress && (
            <div style={{
              width: 15, height: 15, border: `2px solid ${C.primary}`, borderTopColor: 'transparent',
              borderRadius: '50%', animation: 'spin .8s linear infinite'
            }} />
          )}
          {isSuccess && (
            <div style={{
              width: 18, height: 18, borderRadius: '50%', background: 'rgba(16,185,129,.18)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <span style={{ color: '#34d399', fontSize: 10, fontWeight: 900 }}>✓</span>
            </div>
          )}
          {isError && <span style={{ color: C.red, fontSize: 15, fontWeight: 700 }}>✕</span>}
          {toast.type === 'info' && <span style={{ color: '#60a5fa', fontSize: 13 }}>ℹ</span>}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {toast.leadName && (
            <div style={{
              fontSize: 10.5, color: '#4b5563', fontWeight: 500, marginBottom: 2,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
            }}>
              {toast.leadName}{toast.leadCompany ? ` · ${toast.leadCompany}` : ''}
            </div>
          )}
          <div style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 600, lineHeight: 1.35 }}>
            {isProgress && activeStep ? (
              <span>
                {STEP_LABELS[activeStep.id] || activeStep.id}
                <span style={{ color: '#4b5563', fontWeight: 400 }}> running…</span>
              </span>
            ) : toast.msg}
          </div>
          {isProgress && steps.length > 0 && (
            <div style={{ fontSize: 10, color: '#374151', marginTop: 3 }}>
              Step {doneCount + 1} of {steps.length}
            </div>
          )}
        </div>

        {(!isProgress || toast.dismissible) && (
          <button onClick={() => onDismiss(toast.id)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer', color: '#4b5563',
              fontSize: 17, lineHeight: 1, padding: '0 2px', flexShrink: 0, marginTop: -2
            }}>×</button>
        )}
      </div>

      {/* Step track */}
      {steps.length > 0 && <StepTrack steps={steps} />}

      {/* Multi-lead progress bar */}
      {toast.progress != null && (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 10, color: '#4b5563' }}>{toast.progress.label}</span>
            <span style={{ fontSize: 10, color: '#4b5563' }}>{toast.progress.pct}%</span>
          </div>
          <div style={{ height: 2, background: '#272736', borderRadius: 1 }}>
            <div style={{
              height: '100%', background: 'linear-gradient(90deg,#6366F1,#8B5CF6)',
              borderRadius: 1, width: `${toast.progress.pct}%`, transition: 'width .35s ease'
            }} />
          </div>
        </div>
      )}
    </div>
  )
}
