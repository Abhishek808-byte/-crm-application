import { useState } from 'react'
import { C } from '../../shared/constants'
import { Modal, Btn, Av, Inp, Txa } from '../../shared/components/index'

export function BulkFollowUpModal({ leads, onClose, onUpdate }) {
  const [date, setDate] = useState(''); const [subject, setSubject] = useState(''); const [body, setBody] = useState('')
  function submit() {
    leads.forEach(l => onUpdate({ ...l, followUps: [...(l.followUps || []), { id: Date.now(), date, subject, body, sent: false }] }))
    onClose()
  }
  return (
    <Modal title={`Schedule follow-up (${leads.length} leads)`} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Inp label="Send date" type="date" value={date} onChange={setDate} />
        <Inp label="Subject" value={subject} onChange={setSubject} placeholder="Follow-up: next steps" />
        <Txa label="Body" value={body} onChange={setBody} rows={5} placeholder="Follow-up email body…" />
        <Btn variant="primary" onClick={submit} disabled={!date || !subject}>Schedule for {leads.length} leads</Btn>
      </div>
    </Modal>
  )
}
export function BulkRescheduleModal({ leads, onClose, onUpdate }) {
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
export function BulkOnePagerModal({ leads, onClose }) {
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
