// Shifts setup: 24h coverage, shift list + edit drawer, types, off-hours, shift change, rotation.
// Reads and writes data/workspace shiftsStore: Team › Schedule, the shell and the report filters read the same shifts.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, ChevronRight, X, ArrowRight } from 'lucide-react'
import { Button, Dot, Input, Select, Switch, Segmented, Drawer, Field, Checkbox, AvatarStack, Textarea, Confirm } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { DEMO } from '../../data/clock'
import { shiftsStore, shiftHours, useProducts } from '../../data/workspace'
import { SCHEDULE } from '../team/data'
import { toast } from './toast'
import { useAi, aiSourceLine, AI_SETTINGS_HREF } from '../../data/aiCredits'
import { SettingsPage, Group, Row, ToggleChips, RowButton, useDraft, formStore, fields } from './kit'
import { logAudit } from './stores'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DEPARTMENTS = [...new Set(TEAM.map((m) => m.team))]
const TONES = [{ id: 'ok', label: 'Green' }, { id: 'warn', label: 'Amber' }, { id: 'info', label: 'Blue' }, { id: 'acc', label: 'Indigo' }, { id: 'bad', label: 'Red' }]
const pad = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`
const toHour = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h + (m || 0) / 60 }
/** Who is on this shift in this week's schedule (Team › Schedule). New shifts have no code yet, so nobody. */
const membersOf = (s) => (s.code ? Object.entries(SCHEDULE).filter(([, week]) => week.some((day) => day.includes(s.code))).map(([name]) => name) : [])
const onCallToday = () => Object.entries(SCHEDULE).find(([, week]) => week[DEMO.dayIndex]?.includes('O'))?.[0]

const rulesStore = formStore('shift-rules', {
  types: ['Morning', 'Evening', 'Night', 'On-call', 'Rotating', 'Split'], rotation: '2 weeks per shift', fair: true, split: true,
  offMsg: true, offText: 'We’re offline right now. Leave a message and the next shift will reply, usually within 2 hours.', queue: 'Next shift that covers the product', pauseSla: true,
  open: 'stay', handover: true, warm: true,
})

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
            <span className="settings-tl-now" title={`Now ${DEMO.time}`} style={{ left: `${(DEMO.hour / 24) * 100}%` }} />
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

function ShiftDrawer({ shift, onClose, onSave, onDelete }) {
  const isNew = !shift.id
  const navigate = useNavigate()
  const [ai] = useAi()
  const products = useProducts()
  const [s, setS] = useState({ name: '', tone: 'info', start: 9, end: 17, tz: 'Asia/Dhaka', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], teams: ['Support'], products: products.slice(0, 1).map((p) => p.name), lead: 'Rafi Hasan', min: 1, backlog: [], handover: true, announce: true, ...shift })
  const [time, setTime] = useState('')
  const set = (p) => setS((x) => ({ ...x, ...p }))
  const toggle = (key, v, on) => set({ [key]: on ? [...s[key], v] : s[key].filter((x) => x !== v) })
  const members = membersOf(shift)
  const onCall = onCallToday()
  const ok = s.name.trim() && s.days.length && (s.rotating || s.start !== s.end)
  return (
    <Drawer open onClose={onClose} title={isNew ? 'New shift' : `${shift.name} shift`}
      footer={<>
        {!isNew && !shift.code && <Button variant="ghost" className="danger" style={{ marginRight: 'auto' }} onClick={() => onDelete(shift)}>Delete shift</Button>}
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!ok} onClick={() => onSave({ ...s, name: s.name.trim(), min: Math.max(0, Number(s.min) || 0), days: DAYS.filter((d) => s.days.includes(d)) })}>{isNew ? 'Create shift' : 'Save shift'}</Button>
      </>}>
      <div className="stack settings-gap18">
        <div className="grid g2">
          <Field label="Name"><Input value={s.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Weekend" autoFocus={isNew} /></Field>
          <Field label="Color"><Select value={TONES.find((t) => t.id === s.tone)?.label ?? 'Blue'} onChange={(e) => set({ tone: TONES.find((t) => t.label === e.target.value).id })} options={TONES.map((t) => t.label)} /></Field>
        </div>
        {s.rotating ? (
          <div><b style={{ fontWeight: 500 }}>Hours</b><div className="muted small">Around the clock. One person at a time, in rotation.</div></div>
        ) : (
          <div className="grid g3">
            <Field label="Starts"><Input type="time" value={pad(s.start)} onChange={(e) => e.target.value && set({ start: toHour(e.target.value) })} /></Field>
            <Field label="Ends"><Input type="time" value={pad(s.end)} onChange={(e) => e.target.value && set({ end: toHour(e.target.value) })} /></Field>
            <Field label="Timezone"><Select value={s.tz} onChange={(e) => set({ tz: e.target.value })} options={['Asia/Dhaka', 'Europe/Berlin', 'Europe/London', 'America/New_York']} /></Field>
          </div>
        )}
        <Field label="Days"><ToggleChips items={DAYS} value={s.days} onChange={(v) => set({ days: v })} /></Field>
        <div className="grid g2">
          <Field label="Departments" hint="Who can be scheduled on this shift.">
            <div className="stack sm">{DEPARTMENTS.map((t) => <label key={t} className="row small"><Checkbox checked={s.teams.includes(t)} onChange={(on) => toggle('teams', t, on)} label={t} />{t}</label>)}</div>
          </Field>
          <Field label="Products covered">
            <div className="stack sm">{products.map((p) => <label key={p.id} className="row small"><Checkbox checked={s.products.includes(p.name)} onChange={(on) => toggle('products', p.name, on)} label={p.name} />{p.name}</label>)}</div>
          </Field>
        </div>
        <div className="grid g2">
          <Field label={s.rotating ? 'On call today' : 'Shift lead'}><Select value={s.rotating ? (onCall ?? s.lead) : s.lead} disabled={s.rotating} onChange={(e) => set({ lead: e.target.value })} options={TEAM.map((m) => m.name)} /></Field>
          <Field label="Coverage minimum" hint="Warn when fewer people are scheduled."><Input type="number" min="0" value={s.min} onChange={(e) => set({ min: e.target.value })} /></Field>
        </div>
        <div className="row between">
          <span className="row" style={{ minWidth: 0 }}>{members.length > 0 && <AvatarStack names={members.slice(0, 6)} />}<span className="muted small"><span className="ez-mono">{members.length}</span> scheduled this week</span></span>
          <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate(s.rotating ? '/incidents/on-call' : '/team/schedule')}>{s.rotating ? 'Open on-call rotation' : 'Open schedule'}</Button>
        </div>
        {!s.rotating && (
          <>
            <div className="divider" style={{ margin: 0 }} />
            <Field label="Backlog check times" hint={<>EzyDesk AI scans open threads and sends the results to this shift’s members. <Link to={AI_SETTINGS_HREF}>{aiSourceLine(ai)}</Link></>}>
              <div className="row wrap">
                {s.backlog.map((b) => <span key={b} className="vela-tag ez-mono">{b}<button type="button" className="vela-tag__close" aria-label={`Remove ${b}`} onClick={() => set({ backlog: s.backlog.filter((x) => x !== b) })}><X strokeWidth={1.8} aria-hidden="true" /></button></span>)}
                <Input type="time" className="ez-mono settings-time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="New check time" />
                <Button size="sm" variant="ghost" icon={Plus} disabled={!time || s.backlog.includes(time)} onClick={() => { set({ backlog: [...s.backlog, time].sort() }); setTime('') }}>Add time</Button>
              </div>
            </Field>
            <div className="row between"><div><b style={{ fontWeight: 500 }}>Handover at end of shift</b><div className="muted small">AI summary and notes for the incoming shift. One credit per handover.</div></div><Switch on={s.handover !== false} onChange={(v) => set({ handover: v })} label="Handover" /></div>
            <div className="row between"><div><b style={{ fontWeight: 500 }}>Announcement audience</b><div className="muted small">Shift announcements show when members start this shift.</div></div><Switch on={s.announce !== false} onChange={(v) => set({ announce: v })} label="Announcements" /></div>
          </>
        )}
      </div>
    </Drawer>
  )
}

export function Shifts() {
  const d = useDraft(shiftsStore)
  const [ai] = useAi()
  const r = useDraft(rulesStore)
  const f = fields(r)
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const shifts = d.value
  const save = (s) => {
    const before = shifts.find((x) => x.id === s.id)
    if (s.id) d.commit((list) => list.map((x) => (x.id === s.id ? s : x)))
    else d.commit((list) => { const at = list.findIndex((x) => x.rotating); const row = { ...s, id: `shift-${Date.now()}` }; return at < 0 ? [...list, row] : [...list.slice(0, at), row, ...list.slice(at)] })
    logAudit('Shifts', s.id ? 'Changed shift' : 'Created shift', `${s.name} · ${shiftHours(s)}`, { before: before ? shiftHours(before) : '—', after: shiftHours(s), to: '/settings/shifts' })
    setEdit(null)
    toast(s.id ? `${s.name} shift saved` : `${s.name} shift created. Add people in Team › Schedule.`)
  }
  return (
    <SettingsPage title="Shifts" subtitle="Shift hours, who they cover and what happens at each shift change" drafts={[d, r]}
      actions={<Button variant="primary" icon={Plus} onClick={() => setEdit({})}>New shift</Button>}>
      <Group title="Coverage today" desc={`Shifts can overlap. The line is now, ${DEMO.time}. Members see times in their own timezone.`}>
        <Coverage shifts={shifts.filter((s) => !s.rotating)} />
      </Group>

      <Group title="Shifts">
        {shifts.map((s) => {
          const m = membersOf(s)
          return (
            <RowButton key={s.id} onClick={() => setEdit(s)}>
              <Dot tone={s.tone} />
              <div className="grow">
                <div className="row wrap settings-gap6"><span className="ez-row-title">{s.name}</span><span className="muted small"><span className="ez-mono">{shiftHours(s)}</span> · {s.tz}</span></div>
                <div className="muted small truncate">{s.days.length === 7 ? 'Every day' : s.days.join(', ')} · {s.products.join(', ') || 'No products'}</div>
              </div>
              <span className="muted small settings-w110">{s.rotating ? `On call: ${(onCallToday() ?? s.lead).split(' ')[0]}` : `Lead: ${s.lead.split(' ')[0]}`}</span>
              <AvatarStack names={m.slice(0, 4)} size={24} />
              <ChevronRight strokeWidth={1.8} className="settings-chev" aria-hidden="true" />
            </RowButton>
          )
        })}
      </Group>

      <Group title="Shift types" desc="Types available when building the schedule.">
        <Row label="Enabled types" stacked>
          <ToggleChips items={['Morning', 'Afternoon', 'Evening', 'Night', 'On-call', 'Rotating', 'Flexible', 'Split', 'Custom']} value={f.v.types} onChange={(v) => f.set('types', v)} />
        </Row>
        <Row label="Rotation pattern" desc="How long a member stays on one shift before moving to the next.">
          <Select {...f.text('rotation')} options={['No rotation', '1 week per shift', '2 weeks per shift', '4 weeks per shift']} />
        </Row>
        <Row label="Fair rotation" desc="Spread nights and weekends evenly across members."><Switch {...f.sw('fair')} label="Fair rotation" /></Row>
        <Row label="Allow split shifts" desc="Someone can work two shifts in one day."><Switch {...f.sw('split')} label="Split shifts" /></Row>
      </Group>

      <Group title="When no shift is covering" desc="Applies per product when nobody is on shift.">
        <Row label="Show off-hours message" desc={<>Shown in the widget with the expected reply time. <a href="#/widget/chat" target="_blank" rel="noreferrer">Preview in the widget</a></>}><Switch {...f.sw('offMsg')} label="Off-hours message" /></Row>
        {f.v.offMsg && (
          <Row label="Message" stacked>
            <Textarea {...f.text('offText')} style={{ minHeight: 64 }} />
          </Row>
        )}
        <Row label="Queue the thread for"><Select {...f.text('queue')} options={['Next shift that covers the product', 'On-call person', 'Shift lead']} /></Row>
        <Row label="Pause SLA timers" desc="Request and chat SLAs stop while no shift is covering."><Switch {...f.sw('pauseSla')} label="Pause SLA" /></Row>
      </Group>

      <Group title="At every shift change">
        <Row label="New chats route to" auto><span className="small">Incoming shift</span></Row>
        <Row label="Outgoing agents’ open threads" auto>
          <Segmented {...f.seg('open')} items={[{ id: 'stay', label: 'Stay with agent' }, { id: 'move', label: 'Move to incoming' }]} />
        </Row>
        <Row label="Run handover" desc={<>AI summary and backlog go to the incoming shift. <Link to={AI_SETTINGS_HREF}>{aiSourceLine(ai)}</Link></>}><Switch {...f.sw('handover')} label="Handover" /></Row>
        <Row label="Warm transfer for VIPs" desc="Outgoing agent introduces the incoming agent in the thread."><Switch {...f.sw('warm')} label="Warm transfer" /></Row>
      </Group>

      {edit && <ShiftDrawer key={edit.id ?? 'new'} shift={edit} onClose={() => setEdit(null)} onSave={save} onDelete={(s) => { setEdit(null); setDel(s) }} />}
      <Confirm open={!!del} onClose={() => setDel(null)} title={`Delete the ${del?.name} shift?`} confirmLabel="Delete shift" danger
        onConfirm={() => { d.commit((list) => list.filter((x) => x.id !== del.id)); logAudit('Shifts', 'Deleted shift', del.name, { to: '/settings/shifts' }); toast(`${del.name} shift deleted`) }}>
        It leaves the schedule builder and the report filters. This can’t be undone.
      </Confirm>
    </SettingsPage>
  )
}
