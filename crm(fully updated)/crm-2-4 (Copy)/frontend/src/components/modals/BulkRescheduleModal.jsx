import { useState } from 'react'
import Modal from '../common/Modal'
import { Inp, Btn } from '../common/Atoms'

export default function BulkRescheduleModal({ leads, onClose, onUpdate }) {
  const [date, setDate] = useState('')
  return (
    <Modal title={`Reschedule demo (${leads.length} leads)`} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Inp label="New demo date" type="date" value={date} onChange={setDate} />
        <Btn variant="blue" onClick={() => { leads.forEach(l => onUpdate({ ...l, demoDate: date })); onClose() }} disabled={!date}>
          Confirm reschedule
        </Btn>
      </div>
    </Modal>
  )
}
