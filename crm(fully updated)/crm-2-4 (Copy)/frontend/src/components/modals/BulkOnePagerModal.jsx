import Modal from '../common/Modal'
import { Av, Btn } from '../common/Atoms'
import { C } from '../../lib/constants'

export default function BulkOnePagerModal({ leads, onClose }) {
  return (
    <Modal title={`Send one-pager (${leads.length} leads)`} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ fontSize: 13, color: C.muted }}>Send PDF one-pager to the following contacts:</p>
        {leads.map(l => (
          <div key={l.id} style={{
            display: 'flex', gap: 10, alignItems: 'center',
            padding: '8px 12px', background: '#f9f9fb', borderRadius: 8
          }}>
            <Av name={l.name} size={28} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{l.name}</div>
              <div style={{ fontSize: 11, color: C.muted }}>{l.email}</div>
            </div>
          </div>
        ))}
        <div style={{
          padding: '10px 14px', background: '#f0f9ff', borderRadius: 8,
          display: 'flex', gap: 8, alignItems: 'center', fontSize: 12.5, color: C.blue
        }}>
          📎 Revyn-Product-Overview.pdf
        </div>
        <Btn variant="blue" onClick={onClose}>Send one-pager</Btn>
      </div>
    </Modal>
  )
}
