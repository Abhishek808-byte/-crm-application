import { useEffect } from 'react'
import { X } from 'lucide-react'
import { C } from '../../lib/constants'

export default function Modal({ title, onClose, children, width = 480 }) {
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)',
        backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300,
      }}>
      <div onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 14, width, maxWidth: 'calc(100vw - 32px)',
          maxHeight: '88vh', overflow: 'auto', animation: 'scaleIn .16s ease both',
          boxShadow: '0 24px 64px rgba(15,23,42,.2), 0 4px 16px rgba(15,23,42,.1)',
        }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: `1px solid ${C.borderLight}`,
          position: 'sticky', top: 0, background: '#fff', zIndex: 1,
        }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: C.text, letterSpacing: '-.02em' }}>{title}</span>
          <button onClick={onClose} style={{
            width: 28, height: 28, background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: 7, color: C.muted, transition: 'background .12s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = C.bg }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none' }}>
            <X size={15} strokeWidth={2} />
          </button>
        </div>
        <div style={{ padding: '20px' }}>{children}</div>
      </div>
    </div>
  )
}
