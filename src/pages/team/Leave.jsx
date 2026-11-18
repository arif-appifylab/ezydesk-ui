import { useState } from 'react'
import { Plus, Check, TriangleAlert, CircleCheck } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, Tabs, Table, Modal, Field, Select, Input, Textarea, Progress, Empty } from '../../components/ui'
import { PEOPLE, LEAVE_STORE } from './data'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../projects/toast'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const dayLabel = (iso) => { const d = new Date(`${iso}T00:00:00`); return `${DOW[d.getDay()]} ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}` }

const BAL = {
  'Rafi Hasan': [8, 18, 2, 8], 'Lena Kraus': [11, 24, 1, 8], 'Tanvir Ahmed': [6, 18, 2, 8], 'Mina Roy': [4, 18, 2, 8],
  'Arif Sarkar': [14, 20, 0, 8], 'Kai Chen': [9, 18, 2, 8], 'Sara Ali': [12, 18, 0, 8], 'Omar Faruk': [4, 18, 1, 8],
  'Jay Das': [5, 18, 3, 8], 'Nadia Islam': [0, 3, 0, 1],
  'Leila Noor': [7, 20, 1, 8], 'Joel Martin': [10, 18, 0, 8], 'Ines Duarte': [3, 18, 2, 8],
}

// Monday-first grid for November 2026: 26 Oct – 6 Dec.
const CELLS = Array.from({ length: 42 }, (_, i) => {
  const d = i - 5 // index 6 = 1 Nov (Sunday)
  if (d < 1) return { day: 26 + i, out: true }
  if (d > 30) return { day: d - 30, out: true }
  return { day: d }
})

export default function Leave() {
  const [items, setItemsRaw] = useState(LEAVE_STORE.items)
  const setItems = (fn) => setItemsRaw((xs) => { const n = fn(xs); LEAVE_STORE.items = n; return n })
  const [form, setForm] = useState({ type: 'Annual', from: '2026-11-30', to: '2026-11-30', note: '' })
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const [tab, setTab] = useState('requests')
  const [open, setOpen] = useState(false)
  const pending = items.filter((i) => i.status === 'pending')
  const history = items.filter((i) => i.status !== 'pending')
  const decide = (id, status) => {
    const r = items.find((x) => x.id === id)
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, status, decidedNow: true } : x)))
    show(status === 'approved' ? `${r.name.split(' ')[0]}'s leave approved. Shifts on ${r.label} are blocked on the schedule.` : `${r.name.split(' ')[0]}'s leave declined`,
      status === 'approved' ? { label: 'View schedule', onClick: () => navigate('/team/schedule') } : undefined)
  }
  const days = Math.max(1, Math.round((new Date(`${form.to}T00:00:00`) - new Date(`${form.from}T00:00:00`)) / 864e5) + 1)
  const valid = form.to >= form.from
  const submit = () => {
    const f = new Date(`${form.from}T00:00:00`)
    const t = new Date(`${form.to}T00:00:00`)
    const inNov = f.getMonth() === 10
    setItems((xs) => [{
      id: `l${xs.length + 1}`, name: 'Rafi Hasan', type: form.type, from: inNov ? f.getDate() : 99, to: inNov && t.getMonth() === 10 ? t.getDate() : 99,
      label: days > 1 ? `${dayLabel(form.from)} – ${dayLabel(form.to)}` : dayLabel(form.from), days, status: 'pending', note: form.note.trim(),
      impact: 'Morning stays at minimum (Arif Sarkar, Sara Ali, Kai Chen).', balance: form.type === 'Annual' ? `10 → ${10 - days} days` : form.type === 'Sick' ? `6 → ${6 - days} days` : 'Unpaid', mine: true,
    }, ...xs])
    setOpen(false); setTab('requests')
    show('Leave request sent to Arif Sarkar')
  }

  return (
    <div>
      <PageHeader title="Leave" subtitle="Requests, balances and the team leave calendar"
        actions={<Button size="sm" variant="primary" icon={Plus} onClick={() => setOpen(true)}>Request leave</Button>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'requests', label: 'Requests' }, { id: 'calendar', label: 'Calendar' }, { id: 'balances', label: 'Balances' },
      ]} />

      {tab === 'requests' && (
        <div className="stack">
          <Panel title="Waiting for approval" pad={false}>
            {pending.length === 0 && <Empty icon={CircleCheck} title="All caught up">No requests waiting.</Empty>}
            {pending.map((r) => (
              <div key={r.id} className="team-leave">
                <Avatar name={r.name} size={32} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row wrap"><span className="ez-row-title">{r.name}</span><span className="ez-meta">{r.type} · {r.label} · <span className="ez-mono">{r.days}</span> day{r.days > 1 ? 's' : ''}</span></div>
                  {r.note && <div className="small muted team-leave-line">“{r.note}”</div>}
                  <div className="row xs team-leave-line">
                    <TriangleAlert size={14} strokeWidth={1.8} aria-hidden="true" className="warn" /><span className="muted">{r.impact}</span>
                  </div>
                  <div className="xs muted team-leave-line">Balance <span className="ez-mono">{r.balance}</span></div>
                </div>
                {r.mine ? <span className="xs muted">Sent to Arif Sarkar</span> : (
                  <div className="row">
                    <Button size="sm" onClick={() => decide(r.id, 'declined')}>Decline</Button>
                    <Button size="sm" variant="primary" icon={Check} onClick={() => decide(r.id, 'approved')}>Approve</Button>
                  </div>
                )}
              </div>
            ))}
          </Panel>
          <Panel title="Recent decisions" pad={false}>
            <Table rows={history} columns={[
              { key: 'name', label: 'Member', render: (r) => <span className="row"><Avatar name={r.name} size={24} />{r.name}</span> },
              { key: 'type', label: 'Type' },
              { key: 'label', label: 'Dates' },
              { key: 'days', label: 'Days', align: 'right', render: (r) => <span className="ez-mono xs muted">{r.days}</span> },
              { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'approved' ? 'ok' : 'bad'}>{r.status === 'approved' ? 'Approved' : 'Declined'}</Chip> },
              { key: 'x', label: '', render: (r) => r.decidedNow && r.status === 'approved'
                ? <button className="row xs ok" onClick={() => navigate('/team/schedule')}><CircleCheck size={14} strokeWidth={1.8} aria-hidden="true" />Shifts blocked · balance updated · view schedule</button> : null },
            ]} />
          </Panel>
        </div>
      )}

      {tab === 'calendar' && (
        <Panel title="November 2026" actions={<span className="row xs muted team-cal-key"><span className="team-sw info" /><span>Approved</span><span className="team-sw warn" /><span>Pending</span></span>} pad={false}>
          <div className="team-cal">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="team-cal-h">{d}</div>)}
            {CELLS.map((c, i) => {
              const on = c.out ? [] : items.filter((x) => x.status !== 'declined' && c.day >= x.from && c.day <= x.to)
              return (
                <div key={i} className={`team-cal-d ${c.out ? 'out' : ''} ${!c.out && c.day === 17 ? 'today' : ''}`}>
                  <span className="xs">{c.day}</span>
                  {on.map((x) => <span key={x.id} className={`team-cal-ev ${x.status === 'pending' ? 'warn' : 'info'}`}>{x.name.split(' ')[0]} · {x.type}</span>)}
                </div>
              )
            })}
          </div>
        </Panel>
      )}

      {tab === 'balances' && (
        <Panel pad={false}>
          <Table rows={PEOPLE.map((p) => ({ ...p, id: p.name }))} columns={[
            { key: 'name', label: 'Member', render: (r) => <span className="row"><Avatar name={r.name} size={24} />{r.name}</span> },
            { key: 'annual', label: 'Annual leave', width: '34%', render: (r) => {
              const [used, total] = BAL[r.name]
              return <div className="row"><div className="grow"><Progress value={(used / total) * 100} /></div><span className="small team-bal-num"><span className="ez-mono">{total - used}/{total}</span> left</span></div>
            } },
            { key: 'sick', label: 'Sick leave', render: (r) => <span className="small"><span className="ez-mono">{BAL[r.name][3] - BAL[r.name][2]}/{BAL[r.name][3]}</span> left</span> },
            { key: 'note', label: 'Policy', render: (r) => <span className="small muted">{r.name === 'Nadia Islam' ? 'Probation · pro-rated' : 'Standard'}</span> },
          ]} />
        </Panel>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Request leave"
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={submit}>Send request</Button></>}>
        <div className="stack">
          <Field label="Type" hint={form.type === 'Annual' ? 'You have 10 annual days left.' : form.type === 'Sick' ? 'You have 6 sick days left.' : 'Not deducted from balances.'}><Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} options={['Annual', 'Sick', 'Unpaid']} /></Field>
          <div className="grid g2">
            <Field label="From"><Input type="date" min="2026-11-17" value={form.from} onChange={(e) => setForm((f) => ({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to }))} /></Field>
            <Field label="To" hint={valid ? `${days} day${days > 1 ? 's' : ''}` : 'Must be on or after the start date'}><Input type="date" min={form.from} value={form.to} onChange={(e) => setForm((f) => ({ ...f, to: e.target.value }))} /></Field>
          </div>
          <Field label="Note for your manager"><Textarea value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="Optional" /></Field>
          <div className="small muted">Goes to Arif Sarkar. Your shifts on these days are blocked once approved.</div>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
