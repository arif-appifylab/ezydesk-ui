import { useState } from 'react'
import { Plus, Check, TriangleAlert, CircleCheck, ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, Tabs, Table, Modal, Field, Select, Input, Textarea, Progress, Empty, Segmented } from '../../components/ui'
import { useNavigate } from 'react-router-dom'
import { toastUndo } from '../settings/toast'
import { ME } from '../../data/mock'
import { DEMO } from '../../data/clock'
import { PEOPLE, isoOf, addDays, dayLabel } from './data'
import { useLeave, leaveLabel, balanceOf, balanceChange, leaveImpact, requestLeave, decideLeave, withdrawLeave, leaveDays, partLabel, useHolidays, holidayOn } from './store'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const first = (n) => n.split(' ')[0]
const plural = (n) => (n === 0.5 ? 'half a day' : `${n} day${n === 1 ? '' : 's'}`)
const when = (r) => `${leaveLabel(r)}${r.part && r.part !== 'full' ? ` · ${partLabel(r.part).toLowerCase()}` : ''}`

/** Monday-first cells for a month, with the days of the neighbouring months that fill the rows. */
function monthCells(year, month) {
  const start = new Date(year, month, 1)
  const lead = (start.getDay() + 6) % 7
  const total = Math.ceil((lead + new Date(year, month + 1, 0).getDate()) / 7) * 7
  return Array.from({ length: total }, (_, i) => { const d = addDays(start, i - lead); return { iso: isoOf(d), day: d.getDate(), out: d.getMonth() !== month, weekend: d.getDay() % 6 === 0 } })
}

export default function Leave() {
  const items = useLeave()
  const holidays = useHolidays()
  const [form, setForm] = useState({ type: 'Annual', from: '2026-11-30', to: '2026-11-30', note: '', part: 'full' })
  const navigate = useNavigate()
  const [tab, setTab] = useState('requests')
  const [open, setOpen] = useState(false)
  const [declining, setDeclining] = useState(null)
  const [why, setWhy] = useState('')
  const [month, setMonth] = useState({ y: 2026, m: 10 })
  const pending = items.filter((i) => i.status === 'pending')
  const history = items.filter((i) => i.status !== 'pending')

  const approve = (r) => {
    decideLeave(r.id, 'approved')
    toastUndo(`${first(r.name)}'s leave approved. Shifts on ${leaveLabel(r)} are blocked and the balance is updated.`, () => decideLeave(r.id, 'pending'))
  }
  const decline = () => {
    const r = items.find((x) => x.id === declining)
    decideLeave(r.id, 'declined', why.trim())
    setDeclining(null); setWhy('')
    toastUndo(`${first(r.name)}'s leave declined`, () => decideLeave(r.id, 'pending'))
  }
  const withdraw = (r) => toastUndo('Leave request withdrawn', withdrawLeave(r.id))

  const mine = balanceOf(ME.name, items)
  const single = form.from === form.to
  const days = form.to >= form.from ? leaveDays(ME.name, form.from, form.to, single ? form.part : 'full') : 0
  const left = form.type === 'Annual' ? mine.annualLeft : form.type === 'Sick' ? mine.sickLeft : Infinity
  const error = form.to < form.from ? 'Must be on or after the start date'
    : days === 0 ? (single && holidayOn(form.from) ? `${holidayOn(form.from).name} is a company holiday` : 'You have no shifts on these days')
      : days > left ? `Only ${plural(left)} of ${form.type.toLowerCase()} leave left` : null
  const submit = () => {
    const l = requestLeave({ ...form, part: single ? form.part : 'full' })
    setOpen(false); setTab('requests')
    toastUndo('Leave request sent to Arif Sarkar', () => withdrawLeave(l.id))
  }
  const openMonth = (iso) => { const d = new Date(`${iso}T00:00:00`); setMonth({ y: d.getFullYear(), m: d.getMonth() }); setTab('calendar') }
  const step = (n) => setMonth(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const cells = monthCells(month.y, month.m)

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
            {pending.length === 0 && <Empty icon={CircleCheck} title="All caught up" action={<Button onClick={() => setTab('calendar')}>Open leave calendar</Button>}>No requests are waiting for a decision.</Empty>}
            {pending.map((r) => (
              <div key={r.id} className="team-leave">
                <Avatar name={r.name} size={32} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row wrap"><span className="ez-row-title">{r.name}</span><span className="ez-meta">{r.type} · {when(r)} · <span className="ez-mono">{r.days}</span> day{r.days === 1 ? '' : 's'}</span></div>
                  {r.note && <div className="small muted team-leave-line">“{r.note}”</div>}
                  <div className="row xs team-leave-line">
                    <TriangleAlert size={14} strokeWidth={1.8} aria-hidden="true" className="warn" /><span className="muted">{leaveImpact(r, items)}</span>
                  </div>
                  <div className="xs muted team-leave-line">Balance <span className="ez-mono">{balanceChange(r, items)}</span></div>
                </div>
                {r.mine ? (
                  <div className="row"><span className="xs muted">Sent to Arif Sarkar</span><Button size="sm" onClick={() => withdraw(r)}>Withdraw request</Button></div>
                ) : (
                  <div className="row">
                    <Button size="sm" onClick={() => { setDeclining(r.id); setWhy('') }}>Decline</Button>
                    <Button size="sm" variant="primary" icon={Check} onClick={() => approve(r)}>Approve</Button>
                  </div>
                )}
              </div>
            ))}
          </Panel>
          <Panel title="Recent decisions" pad={false}>
            {history.length === 0
              ? <Empty icon={CircleCheck} title="No decisions yet">Approved and declined requests show here.</Empty>
              : (
                <Table rows={history} columns={[
                  { key: 'name', label: 'Member', render: (r) => <span className="row"><Avatar name={r.name} size={24} />{r.name}</span> },
                  { key: 'type', label: 'Type' },
                  { key: 'label', label: 'Dates', render: (r) => <button type="button" className="team-idlink" onClick={() => openMonth(r.from)}>{when(r)}</button> },
                  { key: 'days', label: 'Days', align: 'right', render: (r) => <span className="ez-mono xs muted">{r.days}</span> },
                  { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'approved' ? 'ok' : 'bad'}>{r.status === 'approved' ? 'Approved' : 'Declined'}</Chip> },
                  { key: 'x', label: 'Note', render: (r) => (r.status === 'declined'
                    ? <span className="small muted">{r.declineReason || 'No reason given'}</span>
                    : r.decidedNow ? <button type="button" className="row xs ok" onClick={() => navigate('/team/schedule')}><CircleCheck size={14} strokeWidth={1.8} aria-hidden="true" />Shifts blocked · view schedule</button>
                      : <span className="small muted">By {r.decidedBy}</span>) },
                ]} />
              )}
          </Panel>
        </div>
      )}

      {tab === 'calendar' && (
        <Panel pad={false}
          title={<span className="row team-weeknav">
            <Button size="sm" variant="ghost" iconOnly icon={ChevronLeft} aria-label="Previous month" onClick={() => step(-1)} />
            <span>{MONTHS[month.m]} {month.y}</span>
            <Button size="sm" variant="ghost" iconOnly icon={ChevronRight} aria-label="Next month" onClick={() => step(1)} />
          </span>}
          actions={<span className="row xs muted team-cal-key"><span className="team-sw info" /><span>Approved</span><span className="team-sw warn" /><span>Pending</span><span className="team-sw" /><span>Holiday or weekend</span></span>}>
          <div className="team-cal-scroll">
            <div className="team-cal">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="team-cal-h">{d}</div>)}
              {cells.map((c) => {
                const on = c.out ? [] : items.filter((x) => x.status !== 'declined' && c.iso >= x.from && c.iso <= x.to)
                const hol = holidayOn(c.iso)
                return (
                  <div key={c.iso} className={`team-cal-d ${c.out ? 'out' : ''} ${!c.out && (c.weekend || hol) ? 'team-cal-off' : ''} ${c.iso === DEMO.dateKey ? 'today' : ''}`}>
                    <span className="xs">{c.day}</span>
                    {!c.out && hol && <span className="team-cal-ev team-cal-hol" title="Company holiday, not counted as leave">{hol.name}</span>}
                    {on.map((x) => <span key={x.id} className={`team-cal-ev ${x.status === 'pending' ? 'warn' : 'info'}`} title={`${x.name} · ${x.type} · ${x.status}`}>{first(x.name)} · {x.part && x.part !== 'full' ? `½ ${x.type}` : x.type}</span>)}
                  </div>
                )
              })}
            </div>
          </div>
        </Panel>
      )}

      {tab === 'balances' && (
        <Panel pad={false}>
          <Table rows={PEOPLE.map((p) => ({ ...p, id: p.name, bal: balanceOf(p.name, items) }))} columns={[
            { key: 'name', label: 'Member', render: (r) => <span className="row"><Avatar name={r.name} size={24} />{r.name}</span> },
            { key: 'annual', label: 'Annual leave', width: '34%', render: (r) => (
              <div className="row"><div className="grow"><Progress value={(r.bal.annualUsed / r.bal.annualTotal) * 100} /></div><span className="small team-bal-num"><span className="ez-mono">{r.bal.annualLeft}/{r.bal.annualTotal}</span> left</span></div>) },
            { key: 'sick', label: 'Sick leave', render: (r) => <span className="small"><span className="ez-mono">{r.bal.sickLeft}/{r.bal.sickTotal}</span> left</span> },
            { key: 'note', label: 'Policy', render: (r) => <span className="small muted">{r.name === 'Nadia Islam' ? 'Probation · pro-rated' : 'Standard'}</span> },
          ]} />
          <div className="xs muted ez-table-footer">Weekends, days off and company holidays are not counted ({holidays.map((h) => `${h.name} ${dayLabel(h.date)}`).join(', ')}). Half days count as 0.5.</div>
        </Panel>
      )}

      <Modal open={!!declining} onClose={() => setDeclining(null)} title="Decline leave"
        footer={<><Button onClick={() => setDeclining(null)}>Cancel</Button><Button variant="primary" disabled={!why.trim()} onClick={decline}>Decline leave</Button></>}>
        <Field label="Reason" hint="The member sees this.">
          <Textarea autoFocus value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. Two people are already off that day" />
        </Field>
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title="Request leave"
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={!!error} onClick={submit}>Send request</Button></>}>
        <div className="stack">
          <Field label="Type" hint={form.type === 'Annual' ? `You have ${plural(mine.annualLeft)} of annual leave left.` : form.type === 'Sick' ? `You have ${plural(mine.sickLeft)} of sick leave left.` : 'Not deducted from balances.'}><Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} options={['Annual', 'Sick', 'Unpaid']} /></Field>
          <div className="grid g2">
            <Field label="From"><Input type="date" min={DEMO.dateKey} value={form.from} onChange={(e) => setForm((f) => ({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to }))} /></Field>
            <Field label="To" hint={error ? undefined : `${plural(days)} · days off and holidays are not counted`} error={error}><Input type="date" min={form.from} value={form.to} onChange={(e) => setForm((f) => ({ ...f, to: e.target.value }))} /></Field>
          </div>
          {single && (
            <Field label="Length">
              <Segmented size="sm" items={[{ id: 'full', label: 'Full day' }, { id: 'am', label: 'First half' }, { id: 'pm', label: 'Second half' }]} value={form.part} onChange={(v) => setForm((f) => ({ ...f, part: v }))} />
            </Field>
          )}
          <Field label="Note for your manager"><Textarea value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="Optional" /></Field>
          <div className="small muted">Goes to Arif Sarkar. Your shifts on these days are blocked once approved.</div>
        </div>
      </Modal>
    </div>
  )
}
