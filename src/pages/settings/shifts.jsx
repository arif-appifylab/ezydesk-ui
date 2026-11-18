// Shifts setup: 24h coverage, shift list + edit drawer, types, off-hours, shift change, rotation
import { useState } from 'react'
import { Plus, ChevronRight, X } from 'lucide-react'
import { Button, Chip, Dot, Input, Select, Switch, Segmented, Drawer, Field, Checkbox, AvatarStack, Textarea } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { ALL_PRODUCTS as PRODUCTS } from './catalog'
import { toast } from './toast'
import { SettingsPage, Group, Row, ToggleChips, useDirty } from './kit'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SHIFT_ROWS = [
  { id: 'morning', name: 'Morning', tone: 'ok', start: 9, end: 17, tz: 'Asia/Dhaka', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], teams: ['Support', 'Engineering', 'Sales', 'Finance'], products: ['Acme CRM', 'Acme Pay', 'Acme Store'], lead: 'Rafi Hasan', min: 3, backlog: ['10:00', '15:00'] },
  { id: 'evening', name: 'Evening', tone: 'warn', start: 14, end: 22, tz: 'Asia/Dhaka', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], teams: ['Support', 'Finance'], products: ['Acme CRM', 'Acme Store'], lead: 'Tanvir Ahmed', min: 2, backlog: ['18:00'] },
  { id: 'night', name: 'Night', tone: 'info', start: 22, end: 6, tz: 'Asia/Dhaka', days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'], teams: ['Support'], products: ['Acme CRM', 'Acme Pay'], lead: 'Mina Roy', min: 1, backlog: ['02:00'] },
  { id: 'oncall', name: 'On-call', tone: 'bad', start: 0, end: 24, tz: 'Asia/Dhaka', days: DAYS, teams: ['Engineering'], products: ['Acme CRM', 'Acme Pay'], lead: 'Lena Kraus', min: 1, backlog: [], rotating: true },
]
const pad = (h) => `${String(h % 24).padStart(2, '0')}:00`
const hoursLabel = (s) => (s.rotating ? 'Rotating, 24h' : `${pad(s.start)}–${pad(s.end)}`)
const membersOf = (s) => TEAM.filter((m) => s.teams.includes(m.team) && (s.id === 'oncall' ? m.team === 'Engineering' : m.shift === s.name)).map((m) => m.name)
const NOW = 11.5 // 11:30 Dhaka

function Coverage({ shifts }) {
  const seg = (s) => (s.end > s.start ? [[s.start, s.end]] : [[s.start, 24], [0, s.end]])
  return (
    <div className="settings-tl">
      {shifts.map((s) => (
        <div key={s.id} className="settings-tl-row">
          <span className="row small"><Dot tone={s.tone} />{s.name}</span>
          <div className="settings-tl-track">
            {seg(s).map(([a, b]) => (
              <span key={a} className={`settings-tl-bar ${s.tone}`} style={{ left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%` }} />
            ))}
            <span className="settings-tl-now" style={{ left: `${(NOW / 24) * 100}%` }} />
          </div>
        </div>
      ))}
      <div className="settings-tl-axis">
        <span className="muted xs">Asia/Dhaka</span>
        <div className="settings-tl-ticks">{[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => <span key={h} style={{ left: `${(h / 24) * 100}%` }}>{pad(h)}</span>)}</div>
      </div>
    </div>
  )
}

function ShiftDrawer({ shift, onClose, onSave }) {
  const isNew = !shift.id
  const [name, setName] = useState(shift.name ?? '')
  const [backlog, setBacklog] = useState(shift.backlog ?? [])
  const members = shift.id ? membersOf(shift) : []
  return (
    <Drawer open onClose={onClose} title={isNew ? 'New shift' : `${shift.name} shift`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!name} onClick={() => onSave({ ...shift, name })}>{isNew ? 'Create shift' : 'Save shift'}</Button></>}>
      <div className="stack settings-gap18">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekend" /></Field>
        <div className="grid g3">
          <Field label="Starts"><Input type="time" defaultValue={pad(shift.start ?? 9)} /></Field>
          <Field label="Ends"><Input type="time" defaultValue={pad(shift.end ?? 17)} /></Field>
          <Field label="Timezone"><Select defaultValue={shift.tz ?? 'Asia/Dhaka'} options={['Asia/Dhaka', 'Europe/Berlin', 'Europe/London', 'America/New_York']} /></Field>
        </div>
        <Field label="Days"><ToggleChips items={DAYS} initial={shift.days ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} /></Field>
        <div className="grid g2">
          <Field label="Teams">
            <div className="stack sm">{['Support', 'Engineering', 'Sales', 'Finance', 'Management'].map((t) => <label key={t} className="row small"><Checkbox checked={shift.teams?.includes(t)} label={t} />{t}</label>)}</div>
          </Field>
          <Field label="Products covered">
            <div className="stack sm">{PRODUCTS.map((p) => <label key={p.id} className="row small"><Checkbox checked={shift.products?.includes(p.name)} label={p.name} />{p.name}</label>)}</div>
          </Field>
        </div>
        <div className="grid g2">
          <Field label="Shift lead"><Select defaultValue={shift.lead ?? 'Rafi Hasan'} options={TEAM.map((m) => m.name)} /></Field>
          <Field label="Coverage minimum" hint="Warn when fewer people are scheduled."><Input type="number" min="0" defaultValue={shift.min ?? 2} /></Field>
        </div>
        <Field label="On-call person"><Select options={['Lena Kraus', 'Kai Chen', 'None']} /></Field>
        {members.length > 0 && (
          <Field label="Members"><span className="row"><AvatarStack names={members} /><span className="muted small"><span className="ez-mono">{members.length}</span> scheduled this week · edit in Team & Shifts → Schedule</span></span></Field>
        )}
        <div className="divider" style={{ margin: 0 }} />
        <Field label="Backlog check times" hint="AI scans threads and sends results to this shift’s members.">
          <div className="row wrap">
            {backlog.map((b) => <span key={b} className="vela-tag">{b}<button type="button" className="vela-tag__close" aria-label={`Remove ${b}`} onClick={() => setBacklog(backlog.filter((x) => x !== b))}><X strokeWidth={1.8} aria-hidden="true" /></button></span>)}
            <Button size="sm" variant="ghost" icon={Plus} onClick={() => setBacklog([...backlog, '12:00'].filter((v, i, a) => a.indexOf(v) === i))}>Add time</Button>
          </div>
        </Field>
        <div className="row between"><div><b style={{ fontWeight: 500 }}>Handover at end of shift</b><div className="muted small">AI summary and notes for the incoming shift.</div></div><Switch on label="Handover" /></div>
        <div className="row between"><div><b style={{ fontWeight: 500 }}>Announcement audience</b><div className="muted small">Shift announcements show when members start this shift.</div></div><Switch on label="Announcements" /></div>
      </div>
    </Drawer>
  )
}

function ShiftsBody({ edit, setEdit }) {
  const d = useDirty()
  const [shifts, setShifts] = useState(SHIFT_ROWS)
  const [noCover, setNoCover] = useState(true)
  return (
    <>
      <Group title="Coverage today" desc="Shifts can overlap. Members see times in their own timezone.">
        <Coverage shifts={shifts.filter((s) => !s.rotating)} />
      </Group>

      <Group title="Shifts">
        {shifts.map((s) => {
          const m = membersOf(s)
          return (
            <div key={s.id} className="settings-list-row clickable" onClick={() => setEdit(s)}>
              <Dot tone={s.tone} />
              <div className="grow">
                <div className="row wrap settings-gap6"><span className="ez-row-title">{s.name}</span><span className="muted small"><span className="ez-mono">{hoursLabel(s)}</span> · {s.tz}</span></div>
                <div className="muted small truncate">{s.days.length === 7 ? 'Every day' : s.days.join(', ')} · {s.teams.join(', ')} · {s.products.join(', ')}</div>
              </div>
              <span className="muted small settings-w110">Lead: {s.lead.split(' ')[0]}</span>
              <AvatarStack names={m.slice(0, 4)} size={24} />
              <ChevronRight strokeWidth={1.8} className="settings-chev" aria-hidden="true" />
            </div>
          )
        })}
      </Group>

      <Group title="Shift types" desc="Types available when building the schedule.">
        <Row label="Enabled types" stacked>
          <ToggleChips items={['Morning', 'Afternoon', 'Evening', 'Night', 'On-call', 'Rotating', 'Flexible', 'Split', 'Custom']} initial={['Morning', 'Evening', 'Night', 'On-call', 'Rotating', 'Split']} onChange={d} />
        </Row>
        <Row label="Rotation pattern" desc="Support: 2 weeks Morning → 2 weeks Night.">
          <Select defaultValue="2 weeks per shift" onChange={d} options={['No rotation', '1 week per shift', '2 weeks per shift', '4 weeks per shift']} />
        </Row>
        <Row label="Fair rotation" desc="Spread nights and weekends evenly across members."><Switch on onChange={d} label="Fair rotation" /></Row>
        <Row label="Allow split shifts" desc="Someone can work two shifts or teams in one day."><Switch on onChange={d} label="Split shifts" /></Row>
      </Group>

      <Group title="When no shift is covering" desc="Applies per product when nobody is on shift.">
        <Row label="Show off-hours message" desc="Shown in the widget with the expected reply time."><Switch on={noCover} onChange={(v) => { d(); setNoCover(v) }} label="Off-hours message" /></Row>
        {noCover && (
          <Row label="Message" stacked>
            <Textarea onChange={d} style={{ minHeight: 64 }} defaultValue="We’re offline right now. Leave a message and the next shift will reply — usually within 2 hours." />
          </Row>
        )}
        <Row label="Queue the thread for" ><Select defaultValue="Next shift that covers the product" onChange={d} options={['Next shift that covers the product', 'On-call person', 'Shift lead']} /></Row>
        <Row label="Pause SLA timers" desc="Request and chat SLAs stop while no shift is covering."><Switch on onChange={d} label="Pause SLA" /></Row>
      </Group>

      <Group title="At every shift change">
        <Row label="New chats route to" auto><span className="small">Incoming shift</span></Row>
        <Row label="Outgoing agents’ open threads" auto>
          <Segmented items={[{ id: 'stay', label: 'Stay with agent' }, { id: 'move', label: 'Move to incoming' }]} onChange={d} />
        </Row>
        <Row label="Run handover" desc="AI summary and backlog go to the incoming shift."><Switch on onChange={d} label="Handover" /></Row>
        <Row label="Warm transfer for VIPs" desc="Outgoing agent introduces the incoming agent in the thread."><Switch on onChange={d} label="Warm transfer" /></Row>
      </Group>

      {edit && (
        <ShiftDrawer shift={edit} onClose={() => setEdit(null)} onSave={(s) => {
          d()
          if (s.id) setShifts(shifts.map((x) => (x.id === s.id ? s : x)))
          else setShifts([...shifts, { ...s, id: `s${Date.now()}`, tone: 'ok', start: 9, end: 17, tz: 'Asia/Dhaka', days: ['Sat', 'Sun'], teams: ['Support'], products: ['Acme CRM'], lead: 'Rafi Hasan', min: 1, backlog: [] }])
          setEdit(null)
          toast(s.id ? `${s.name} shift updated` : `${s.name} shift created`)
        }} />
      )}
    </>
  )
}

export function Shifts() {
  const [edit, setEdit] = useState(null)
  return (
    <SettingsPage title="Shifts" subtitle="Shift types, hours, teams and what happens at each shift change"
      actions={<Button variant="primary" icon={Plus} onClick={() => setEdit({})}>New shift</Button>}>
      <ShiftsBody edit={edit} setEdit={setEdit} />
    </SettingsPage>
  )
}
