// Forms opened from the conversation header and the right panel: card, bug report, transcript,
// date and time picker (custom snooze, reminders) and a small confirm dialog.
import { useState } from 'react'
import { Button, Field, Input, Modal, Select, Switch, Textarea } from '../../components/ui'

// Demo clock: Tue 17 Nov 2026, 10:40.
export const NOW_LOCAL = '2026-11-17T10:40'
const DAY = 86400000

/** '2026-11-19T09:00' → 'Thu 19 Nov 09:00' (or 'Today 15:00', 'Tomorrow 09:00'). */
export function whenLabel(value) {
  const [date, time] = value.split('T')
  const days = Math.round((new Date(`${date}T00:00:00`) - new Date('2026-11-17T00:00:00')) / DAY)
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow'
    : new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
  return `${day} ${time}`
}
/** Task bucket for a picked date and time. */
export const bucketOf = (value) => {
  const days = Math.round((new Date(`${value.slice(0, 10)}T00:00:00`) - new Date('2026-11-17T00:00:00')) / DAY)
  return days <= 0 ? 'today' : days <= 7 ? 'upcoming' : 'later'
}

export function DateTimeModal({ open, onClose, title, action, onPick }) {
  const [value, setValue] = useState('2026-11-18T09:00')
  const past = !value || value <= NOW_LOCAL
  return (
    <Modal open={open} onClose={onClose} title={title} width={400}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={past} onClick={() => onPick(value)}>{action}</Button></>}>
      <Field label="Date and time" error={value && past ? 'Pick a time in the future.' : undefined}>
        <Input type="datetime-local" min={NOW_LOCAL} value={value} onChange={(e) => setValue(e.target.value)} aria-label="Date and time" />
      </Field>
    </Modal>
  )
}

export function ConfirmModal({ open, onClose, title, children, action, danger, onConfirm }) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={440}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{action}</Button></>}>
      <p>{children}</p>
    </Modal>
  )
}

export function CardModal({ open, onClose, t, onCreate }) {
  const lastIn = [...t.messages].reverse().find((m) => m.k === 'in')
  const [title, setTitle] = useState(t.snippet.replace(/\.$/, '').slice(0, 80))
  const [desc, setDesc] = useState(`${t.name}${t.contact.company ? ` (${t.contact.company})` : ''}: ${lastIn?.text ?? t.snippet}`)
  const [board, setBoard] = useState(t.product === 'acme-crm' ? 'Web App' : 'Billing board')
  const [column, setColumn] = useState('Triage')
  const [priority, setPriority] = useState('Medium')
  return (
    <Modal open={open} onClose={onClose} title="Create card in Stafflog" width={540}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!title.trim()} onClick={() => onCreate({ title: title.trim(), board, column, priority })}>Create card</Button></>}>
      <div className="stack">
        <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" /></Field>
        <Field label="Description"><Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} aria-label="Description" /></Field>
        <div className="grid g2">
          <Field label="Board"><Select options={['Web App', 'Mobile App', 'Billing board']} value={board} onChange={(e) => setBoard(e.target.value)} aria-label="Board" /></Field>
          <Field label="Column"><Select options={['Triage', 'To do', 'In progress']} value={column} onChange={(e) => setColumn(e.target.value)} aria-label="Column" /></Field>
        </div>
        <Field label="Priority"><Select options={['Urgent', 'High', 'Medium', 'Low']} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority" /></Field>
      </div>
    </Modal>
  )
}

export function BugModal({ open, onClose, t, onCreate }) {
  const [title, setTitle] = useState(t.snippet.replace(/\.$/, '').slice(0, 80))
  const [steps, setSteps] = useState(`1. Open ${t.contact.visitor.pages[0] ?? 'the app'}\n2. \n3. `)
  const [severity, setSeverity] = useState(t.tag === 'vip' ? 'High' : 'Medium')
  const [rec, setRec] = useState(true)
  return (
    <Modal open={open} onClose={onClose} title="Report bug with Skreno" width={540}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!title.trim()} onClick={() => onCreate({ title: title.trim(), severity, rec })}>Report bug</Button></>}>
      <div className="stack">
        <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" /></Field>
        <Field label="Steps to reproduce"><Textarea rows={4} value={steps} onChange={(e) => setSteps(e.target.value)} aria-label="Steps to reproduce" /></Field>
        <Field label="Severity"><Select options={['Critical', 'High', 'Medium', 'Low']} value={severity} onChange={(e) => setSeverity(e.target.value)} aria-label="Severity" /></Field>
        <div className="row between">
          <div><div className="ez-row-title">Attach screen recording</div><div className="ez-meta">The last 2 minutes of the visitor's session, from Skreno.</div></div>
          <Switch on={rec} onChange={setRec} label="Attach screen recording" />
        </div>
      </div>
    </Modal>
  )
}

export function TranscriptModal({ open, onClose, t, onSend }) {
  const [email, setEmail] = useState('')
  const ok = /.+@.+\..+/.test(email.trim())
  return (
    <Modal open={open} onClose={onClose} title="Send transcript" width={440}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ok} onClick={() => onSend(email.trim())}>Send transcript</Button></>}>
      <Field label="Email address" hint={`There is no email on file for ${t.name}.`}>
        <Input type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" aria-label="Email address" />
      </Field>
    </Modal>
  )
}
