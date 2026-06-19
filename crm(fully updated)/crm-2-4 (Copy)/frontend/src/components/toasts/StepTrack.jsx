import { STEP_LABELS } from '../../lib/constants'

export default function StepTrack({ steps }) {
  const done = steps.filter(s => s.done).length
  const gaps = steps.length - 1
  const linePct = gaps > 0 ? Math.min(100, (done / gaps) * 100) : 0
  return (
    <div>
      {/* Dots + connecting lines */}
      <div style={{ position: 'relative', height: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, height: 2, background: '#272736', borderRadius: 1 }} />
        <div style={{
          position: 'absolute', left: 0, height: 2, background: '#10B981', borderRadius: 1,
          width: `${linePct}%`, transition: 'width .45s ease'
        }} />
        {steps.map(s => (
          <div key={s.id} style={{
            width: s.active ? 13 : 10, height: s.active ? 13 : 10, borderRadius: '50%', zIndex: 1,
            background: s.done ? '#10B981' : s.active ? '#6366F1' : '#272736',
            border: s.active ? '2.5px solid #818cf8' : '2px solid transparent',
            boxShadow: s.active ? '0 0 0 3px rgba(99,102,241,.28)' : 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all .3s', flexShrink: 0, position: 'relative',
          }}>
            {s.done && <span style={{ fontSize: 6, color: '#fff', fontWeight: 900 }}>✓</span>}
            {s.active && <span style={{
              width: 4, height: 4, borderRadius: '50%', background: 'rgba(255,255,255,.9)',
              animation: 'blink 1s infinite', display: 'block'
            }} />}
          </div>
        ))}
      </div>
      {/* Labels */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
        {steps.map((s, i) => (
          <span key={s.id} style={{
            fontSize: 9, color: s.done ? '#34d399' : s.active ? '#818cf8' : '#4b5563',
            fontWeight: s.active ? 700 : 400,
            textAlign: i === 0 ? 'left' : i === steps.length - 1 ? 'right' : 'center',
            flex: 1,
          }}>
            {STEP_LABELS[s.id]?.split(' ')[0] || s.id}
          </span>
        ))}
      </div>
    </div>
  )
}
