import { useState } from 'react'
import { ArrowLeftRight, Check, Plus, CircleCheck, Circle, CircleX } from 'lucide-react'
import { PageHeader, Panel, Button, Avatar, Tabs, Modal, Field, Select, Textarea, Empty } from '../../components/ui'
import { SHIFT_TYPES, SWAP_STORE } from './data'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../projects/toast'

const SW = 1.8

const INITIAL = [
  {
    id: 's1', status: 'pending', from: { name: 'Tanvir Ahmed', day: 'Fri 20 Nov', shift: 'E' }, to: { name: 'Jay Das', day: 'Sat 21 Nov', shift: 'E' },
    reason: 'Family event Friday evening.', requested: 'Sun 15 Nov', accepted: 'Mon 16 Nov', coverage: 'Coverage stays at minimum on both days.',
  },
  {
    id: 's2', status: 'approved', from: { name: 'Kai Chen', day: 'Thu 12 Nov', shift: 'O' }, to: { name: 'Lena Kraus', day: 'Mon 16 Nov', shift: 'O' },
    reason: 'Dentist appointment.', requested: 'Tue 10 Nov', accepted: 'Tue 10 Nov', decided: 'Approved by Arif Sarkar · Wed 11 Nov',
  },
  {
    id: 's3', status: 'approved', from: { name: 'Omar Faruk', day: 'Mon 9 Nov', shift: 'E' }, to: { name: 'Tanvir Ahmed', day: 'Sat 14 Nov', shift: 'E' },
    reason: 'University exam.', requested: 'Thu 5 Nov', accepted: 'Thu 5 Nov', decided: 'Approved by Rafi Hasan · Fri 6 Nov',
  },
  {
    id: 's4', status: 'declined', from: { name: 'Jay Das', day: 'Sun 8 Nov', shift: 'E' }, to: { name: 'Omar Faruk', day: 'Sat 7 Nov', shift: 'E' },
    reason: 'Swap weekend days.', requested: 'Mon 2 Nov', accepted: 'Mon 2 Nov', decided: 'Declined by Rafi Hasan · Sun Evening would drop below minimum',
  },
]

function Side({ s }) {
  const t = SHIFT_TYPES[s.shift]
  return (
    <div className="team-swap-side">
      <Avatar name={s.name} size={32} />
      <div className="truncate">
        <div className="ez-row-title">{s.name}</div>
        <div className="ez-meta">{s.day}</div>
        <div className={`team-blk ${t.tone}`}><b>{t.name}</b><span>{t.hours}</span></div>
      </div>
    </div>
  )
}

function Step({ done, bad, label, sub }) {
  const Icon = bad ? CircleX : done ? CircleCheck : Circle
  return (
    <div className="row team-step">
      <Icon size={16} strokeWidth={SW} aria-hidden="true" className={bad ? 'bad' : done ? 'ok' : 'muted'} />
      <div><div className="small">{label}</div>{sub && <div className="xs muted">{sub}</div>}</div>
    </div>
  )
}

const MY_SHIFTS = ['Fri 20 Nov · Morning', 'Thu 19 Nov · Morning', 'Wed 18 Nov · Morning']
const THEIR_SHIFTS = ['Mon 23 Nov · Morning', 'Tue 24 Nov · Morning']
const START = INITIAL.map((x) => (SWAP_STORE.decided[x.id] ? { ...x, status: SWAP_STORE.decided[x.id], decided: `${SWAP_STORE.decided[x.id] === 'approved' ? 'Approved' : 'Declined'} by Rafi Hasan · today` } : x))

export default function Swaps() {
  const [items, setItems] = useState(START)
  const [form, setForm] = useState({ mine: MY_SHIFTS[0], with: 'Sara Ali', theirs: THEIR_SHIFTS[0], reason: '' })
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const [tab, setTab] = useState('pending')
  const [open, setOpen] = useState(false)
  const list = items.filter((i) => i.status === tab)
  const decide = (id, status) => {
    SWAP_STORE.decided[id] = status
    show(status === 'approved' ? 'Swap approved. The schedule is updated and both members are notified.' : 'Swap declined. Both members are notified.',
      status === 'approved' ? { label: 'View schedule', onClick: () => navigate('/team/schedule') } : undefined)
    setItems((xs) => xs.map((x) => (x.id === id
    ? { ...x, status, decided: `${status === 'approved' ? 'Approved' : 'Declined'} by Rafi Hasan · just now${status === 'approved' ? ' · schedule updated' : ''}` }
    : x)))
  }
  const submit = () => {
    setItems((xs) => [{
      id: `s${xs.length + 1}`, status: 'pending', from: { name: 'Rafi Hasan', day: form.mine.split(' · ')[0], shift: 'M' }, to: { name: form.with, day: form.theirs.split(' · ')[0], shift: 'M' },
      reason: form.reason.trim() || 'No reason given.', requested: 'Today', accepted: null, coverage: 'Coverage stays at minimum on both days.',
    }, ...xs])
    setTab('pending'); setOpen(false)
    show(`Swap request sent to ${form.with}. Arif Sarkar approves once they accept.`)
  }

  return (
    <div>
      <PageHeader title="Shift swaps" subtitle="Teammate accepts first, then a manager approves. The schedule updates on approval."
        actions={<Button size="sm" variant="primary" icon={Plus} onClick={() => setOpen(true)}>Request swap</Button>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'pending', label: 'Pending' },
        { id: 'approved', label: 'Approved' },
        { id: 'declined', label: 'Declined' },
      ]} />

      {list.length === 0 && <Panel pad={false}><Empty icon={ArrowLeftRight} title="Nothing here">No {tab} swap requests.</Empty></Panel>}
      <div className="stack">
        {list.map((s) => (
          <Panel key={s.id} pad={false}>
            <div className="team-swap">
              <div className="team-swap-pair">
                <Side s={s.from} />
                <ArrowLeftRight size={16} strokeWidth={SW} aria-hidden="true" className="muted" style={{ flex: 'none' }} />
                <Side s={s.to} />
              </div>
              <div className="team-swap-steps">
                <Step done label={`Requested by ${s.from.name.split(' ')[0]}`} sub={s.requested} />
                <Step done={!!s.accepted} label={s.accepted ? `${s.to.name.split(' ')[0]} accepted` : `Waiting for ${s.to.name.split(' ')[0]}`} sub={s.accepted} />
                <Step done={s.status === 'approved'} bad={s.status === 'declined'}
                  label={s.status === 'pending' ? 'Manager approval' : s.status === 'approved' ? 'Approved' : 'Declined'}
                  sub={s.status === 'pending' ? 'You' : s.decided?.split(' · ').slice(1).join(' · ')} />
              </div>
            </div>
            <div className="team-swap-foot">
              <span className="small muted grow">“{s.reason}”{s.coverage && s.status === 'pending' && <> · <span className="ok">{s.coverage}</span></>}</span>
              {s.status === 'pending' && s.accepted && (
                <div className="row">
                  <Button size="sm" onClick={() => decide(s.id, 'declined')}>Decline</Button>
                  <Button size="sm" variant="primary" icon={Check} onClick={() => decide(s.id, 'approved')}>Approve</Button>
                </div>
              )}
              {s.status === 'pending' && !s.accepted && <span className="xs muted">Waiting on teammate</span>}
              {s.status !== 'pending' && <span className="xs muted">{s.decided?.split(' · ')[0]}</span>}
            </div>
          </Panel>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Request a shift swap"
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={submit}>Send to teammate</Button></>}>
        <div className="stack">
          <Field label="Your shift"><Select value={form.mine} onChange={(e) => setForm((f) => ({ ...f, mine: e.target.value }))} options={MY_SHIFTS} /></Field>
          <Field label="Swap with" hint="Only teammates on the same shift with no clash are listed.">
            <Select value={form.with} onChange={(e) => setForm((f) => ({ ...f, with: e.target.value }))} options={['Sara Ali', 'Arif Sarkar']} />
          </Field>
          <Field label="Their shift"><Select value={form.theirs} onChange={(e) => setForm((f) => ({ ...f, theirs: e.target.value }))} options={THEIR_SHIFTS} /></Field>
          <Field label="Reason"><Textarea value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Visible to your teammate and manager" /></Field>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
