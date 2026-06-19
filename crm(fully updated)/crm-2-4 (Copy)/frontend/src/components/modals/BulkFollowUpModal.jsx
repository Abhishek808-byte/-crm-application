import { useState } from 'react'
import Modal from '../common/Modal'
import { Inp, Txa, Btn } from '../common/Atoms'
import { C } from '../../lib/constants'

export default function BulkFollowUpModal({ leads, onClose, onUpdate }) {
  const [date, setDate] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')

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
