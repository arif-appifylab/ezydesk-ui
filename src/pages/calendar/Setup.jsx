import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Link2, Copy, Clock, Video, Users, Trash2, ArrowRight, ExternalLink, Check, RefreshCw, Vote, ArrowUp, ArrowDown, X, Route, CalendarCheck } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, AvatarStack, Panel, Tabs, Switch, Field, Input, Select, Textarea, Drawer, Modal, Segmented, ListItem, Checkbox, Menu, MenuItem, Confirm, Empty,
} from '../../components/ui'
import { TEAM } from '../../data/mock'
import { useStore } from '../../data/shared'
import { toast, toastUndo } from '../settings/toast'
import { TEMPLATES as EMAIL_TEMPLATES } from '../crm/data'
import { addEvent, dayFields, eventHref, bookingHref, useBookings } from '../../data/calendarStore'
import { appsStore } from '../integrations/store'
import { typesStore, pollsStore, availabilityStore, formsStore, fullType, slugify, REMINDERS } from './setupStore'
import { openBookingPage } from './Bookings'
import { AiSource } from './ai'

/* ---------------- Event types ---------------- */
const ASSIGN = ['Round-robin', 'Priority', 'Skill', 'Account owner', 'Collective (all hosts)']
const ASSIGN_HINT = {
  'Round-robin': 'Spreads bookings evenly. Skips members who are off shift, on leave or busy.',
  Priority: 'Offers the highest-priority member first, then falls back.',
  Skill: 'Matches members tagged with a skill, for example Payments or Security.',
  'Account owner': 'Existing contacts go to their CRM owner.',
  'Collective (all hosts)': 'Every member joins. A slot is offered only when all of them are free.',
}
const REMINDER_HINT = {
  reconfirm: 'The email has a "Yes, I will be there" button. If they do not answer by 2 hours before, the host is told.',
  sms1: 'Only sent when the invitee adds a phone number and agrees to SMS reminders.',
  followUp: 'Not sent when the booking is marked as a no-show.',
}
const methodOf = (assign = '') => ASSIGN.find((o) => assign.startsWith(o.split(' ')[0])) ?? ASSIGN[0]
const bestSlot = (p) => [...p.slots].sort((a, b) => b[3] - a[3])[0]

export function EventTypes() {
  const navigate = useNavigate()
  const [types, setTypes] = useStore(typesStore)
  const [polls, setPolls] = useStore(pollsStore)
  const [draft, setDraft] = useState(null) // the event type being edited (a copy; Save writes it back)
  const [tab, setTab] = useState('details')
  const [copied, setCopied] = useState(null)
  const [del, setDel] = useState(null)
  const [newQ, setNewQ] = useState('')
  const [poll, setPoll] = useState(null) // poll id | 'new'
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const isNew = draft && !types.some((x) => x.id === draft.id)
  const edit = (x) => { setDraft(x); setTab('details'); setNewQ('') }
  const copy = (id) => {
    const slug = id === 'me' ? 'rafi' : `book/${types.find((x) => x.id === id)?.slug}`
    try { navigator.clipboard?.writeText(`https://acme.ezydesk.com/${slug}`) } catch { /* blocked */ }
    setCopied(id); setTimeout(() => setCopied(null), 1400)
  }
  const uniqueSlug = (base, id) => { let s = slugify(base) || 'event', n = 1; while (types.some((x) => x.slug === s && x.id !== id)) s = `${slugify(base) || 'event'}-${++n}`; return s }
  const newType = () => edit(fullType({ id: 'et' + Date.now(), name: '', slug: '', dur: 30, where: 'native', assign: 'Round-robin', members: ['Rafi Hasan'], on: false, bookings: 0, desc: '' }))
  const save = () => {
    const t = { ...draft, name: draft.name.trim() || 'Untitled event type', slug: uniqueSlug(draft.slug || draft.name || 'event', draft.id) }
    setTypes((all) => (isNew ? [...all, t] : all.map((x) => (x.id === t.id ? t : x))))
    setDraft(null); toast(`"${t.name}" saved`)
  }
  const duplicate = () => {
    const t = { ...draft, id: 'et' + Date.now(), name: `${draft.name} (copy)`, slug: uniqueSlug(`${draft.slug}-copy`), on: false, bookings: 0 }
    setTypes((all) => [...all, t]); setDraft(null); toast(`"${t.name}" added. It is off until you switch it on.`)
  }
  const addQuestion = () => { if (!newQ.trim()) return; set('questions', [...draft.questions, { id: 'q' + Date.now(), label: newQ.trim(), meta: 'Short text · optional' }]); setNewQ('') }

  return (
    <>
      <PageHeader title="Event types" subtitle="What people can book with your team. Each one has its own link, rules and meeting type."
        actions={<><Button icon={ExternalLink} onClick={openBookingPage}>Open booking page</Button><Button variant="primary" icon={Plus} onClick={newType}>New event type</Button></>} />

      <div className="cal-link-bar">
        <Link2 size={16} strokeWidth={1.8} aria-hidden="true" className="cal-icon" />
        <span className="small">Team page <span className="mono">acme.ezydesk.com/book</span></span>
        <span className="muted">·</span>
        <span className="small">Your personal link <span className="mono">acme.ezydesk.com/rafi</span></span>
        <span className="grow" />
        <Button size="sm" icon={copied === 'me' ? Check : Copy} onClick={() => copy('me')}>{copied === 'me' ? 'Copied' : 'Copy personal link'}</Button>
      </div>

      <Panel pad={false}>
        {types.length === 0 && <Empty icon={CalendarCheck} title="No event types yet" action={<Button size="sm" icon={Plus} onClick={newType}>New event type</Button>}>Add one so people can book time with your team.</Empty>}
        {types.map((x) => (
          <div key={x.id} className="cal-et">
            <div className="grow" style={{ minWidth: 0 }}>
              <button className="cal-et-open ez-row-title" onClick={() => edit(x)}>{x.name}</button>
              <div className="xs muted ez-mono" style={{ marginTop: 3 }}>/book/{x.slug}</div>
              <div className="row wrap xs muted" style={{ marginTop: 8, gap: 12 }}>
                <span className="row"><Clock size={14} strokeWidth={1.8} aria-hidden="true" /><span className="ez-mono">{x.dur} min</span></span>
                <span className="row"><Video size={14} strokeWidth={1.8} aria-hidden="true" />{x.where === 'native' ? 'EzyDesk meeting' : 'Google Meet'}</span>
                <span className="row"><Users size={14} strokeWidth={1.8} aria-hidden="true" />{x.assign}</span>
                {x.group && <span>Group · <span className="ez-mono">{x.group}</span> seats</span>}
                {x.confirm && <span>Needs confirmation</span>}
              </div>
            </div>
            <div className="row cal-et-side">
              <AvatarStack names={x.members} size={24} />
              <span className="xs muted cal-et-count"><span className="ez-mono">{x.bookings}</span> this month</span>
              <Switch on={x.on} label={`Show ${x.name} on the booking page`} onChange={(v) => setTypes((all) => all.map((y) => (y.id === x.id ? { ...y, on: v } : y)))} />
              <Button size="sm" variant="ghost" iconOnly icon={copied === x.id ? Check : Copy} aria-label={`Copy link to ${x.name}`} onClick={() => copy(x.id)} />
            </div>
          </div>
        ))}
      </Panel>

      <Panel title="Meeting polls" actions={<Button size="sm" icon={Vote} onClick={() => setPoll('new')}>New poll</Button>} className="cal-polls" pad={false}>
        {polls.length === 0 && <Empty icon={Vote} title="No polls">Offer a few times and let guests vote on the one that suits them.</Empty>}
        {polls.map((p) => (
          <ListItem key={p.id} title={p.title} onClick={() => setPoll(p.id)} sub={`${p.slots.length} time options · ${p.voted} of ${p.invited.length} voted · best: ${bestSlot(p)[0]}`}
            right={<Chip tone={p.status === 'Booked' ? 'ok' : 'info'}>{p.status}</Chip>} />
        ))}
      </Panel>
      {poll === 'new' && <NewPoll onClose={() => setPoll(null)} onSave={(p) => { setPolls((ps) => [p, ...ps]); setPoll(null); toast(`Poll created. Voting link sent to ${p.invited.length} ${p.invited.length === 1 ? 'person' : 'people'}.`) }} />}
      {poll && poll !== 'new' && <PollDetail poll={polls.find((p) => p.id === poll)} onClose={() => setPoll(null)} onGo={(to) => navigate(to)}
        onChange={(patch) => setPolls((ps) => ps.map((p) => (p.id === poll ? { ...p, ...patch } : p)))}
        onDelete={() => { const before = polls; setPolls((ps) => ps.filter((p) => p.id !== poll)); setPoll(null); toastUndo('Poll deleted', () => setPolls(before)) }} />}

      <Drawer open={!!draft} onClose={() => setDraft(null)} title={isNew ? 'New event type' : draft?.name}
        footer={draft && <>
          {!isNew && <Menu trigger={<Button variant="ghost">More</Button>}>
            <MenuItem icon={Copy} onClick={duplicate}>Duplicate</MenuItem>
            <MenuItem icon={Trash2} danger onClick={() => setDel(draft)}>Delete event type</MenuItem>
          </Menu>}
          <span className="grow" />
          <Button onClick={() => setDraft(null)}>Cancel</Button>
          <Button variant="primary" onClick={save}>Save event type</Button>
        </>}>
        {draft && (
          <div key={draft.id}>
            <Tabs value={tab} onChange={setTab} items={[{ id: 'details', label: 'Details' }, { id: 'limits', label: 'Limits' }, { id: 'questions', label: 'Questions' }, { id: 'team', label: 'Team' }, { id: 'reminders', label: 'Reminders' }]} />
            {tab === 'details' && (
              <div className="stack">
                <Field label="Title"><Input value={draft.name} placeholder="e.g. Billing review" onChange={(e) => set('name', e.target.value)} /></Field>
                <Field label="Link" hint={`acme.ezydesk.com/book/${slugify(draft.slug || draft.name) || 'event'}`}><Input value={draft.slug} placeholder={slugify(draft.name) || 'event'} onChange={(e) => set('slug', slugify(e.target.value))} /></Field>
                <Field label="Description"><Textarea rows={3} value={draft.desc} onChange={(e) => set('desc', e.target.value)} /></Field>
                <div className="grid g2">
                  <Field label="Duration"><Select value={`${draft.dur} min`} onChange={(e) => set('dur', parseInt(e.target.value))} options={['15 min', '30 min', '45 min', '60 min', '90 min']} /></Field>
                  <Field label="Type"><Select options={['Support', 'Demo', 'Onboarding', 'Consultation', 'Custom']} value={draft.kind} onChange={(e) => set('kind', e.target.value)} /></Field>
                </div>
                <Field label="Meeting type">
                  <Segmented value={draft.where} onChange={(v) => set('where', v)} items={[{ id: 'native', label: 'EzyDesk meeting' }, { id: 'meet', label: 'Google Meet' }]} />
                </Field>
                <div className="xs muted">{draft.where === 'native'
                  ? 'Recording, live transcript and AI notes are on. Agents see the contact\'s CRM record during the call.'
                  : 'A Meet link is created on the host\'s Google calendar. The EzyDesk notetaker joins the call to record it, then adds the transcript, summary and action items.'}</div>
                <AiSource />
                {draft.where === 'native' && <div className="row between"><span className="small">Waiting room<div className="xs muted">Guests wait until the host lets them in.</div></span><Switch on={draft.waitingRoom !== false} label="Waiting room" onChange={(v) => set('waitingRoom', v)} /></div>}
                <div className="row between"><span className="small">Group booking</span><Switch on={!!draft.group} label="Group booking" onChange={(v) => set('group', v ? 10 : undefined)} /></div>
                {draft.group && <Field label="Seats per slot"><Input type="number" min={2} value={draft.group} onChange={(e) => set('group', Math.max(2, Number(e.target.value)))} /></Field>}
              </div>
            )}
            {tab === 'limits' && (() => {
              const lim = (k, v) => set('limits', { ...draft.limits, [k]: v })
              const sel = (k, options) => <Select options={options} value={draft.limits[k]} onChange={(e) => lim(k, e.target.value)} />
              return (
                <div className="stack">
                  <div className="grid g2">
                    <Field label="Buffer before">{sel('before', ['None', '5 min', '10 min', '15 min'])}</Field>
                    <Field label="Buffer after">{sel('after', ['None', '5 min', '10 min', '15 min'])}</Field>
                    <Field label="Minimum notice">{sel('notice', ['1 hour', '4 hours', '12 hours', '24 hours'])}</Field>
                    <Field label="Booking window">{sel('window', ['Next 14 days', 'Next 30 days', 'Next 60 days'])}</Field>
                    <Field label="Max per day (per host)"><Input type="number" min={1} value={draft.limits.perDay} onChange={(e) => lim('perDay', Math.max(1, Number(e.target.value)))} /></Field>
                    <Field label="Slot interval">{sel('interval', ['Every 15 min', 'Every 30 min', 'Every 60 min'])}</Field>
                  </div>
                  <div className="row between"><span className="small">Require host confirmation<div className="xs muted">Requests wait under Bookings › Unconfirmed until the host confirms.</div></span><Switch on={!!draft.confirm} label="Require host confirmation" onChange={(v) => set('confirm', v)} /></div>
                  <Field label="Cancellation and reschedule" hint="Shown on the confirmation and on the reschedule and cancel page">
                    {sel('cancel', ['Allowed up to 2 hours before', 'Allowed up to 24 hours before', 'Reschedule only', 'Not allowed online'])}
                  </Field>
                  <Field label="Availability schedule">{sel('schedule', ['Working hours', 'Weekend support'])}</Field>
                </div>
              )
            })()}
            {tab === 'questions' && (
              <div className="stack sm">
                {draft.questions.map((q) => (
                  <div key={q.id} className="cal-q"><div className="grow"><div className="small strong">{q.label}</div><div className="xs muted">{q.meta}</div></div>{!q.locked && <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove question ${q.label}`} onClick={() => set('questions', draft.questions.filter((x) => x.id !== q.id))} />}</div>
                ))}
                <div className="row">
                  <Input placeholder="New question, e.g. How many people will join?" aria-label="New question" value={newQ} onChange={(e) => setNewQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addQuestion()} />
                  <Button size="sm" icon={Plus} disabled={!newQ.trim()} onClick={addQuestion}>Add question</Button>
                </div>
              </div>
            )}
            {tab === 'team' && (
              <div className="stack">
                <Field label="Assignment" hint={ASSIGN_HINT[methodOf(draft.assign)]}>
                  <Select value={methodOf(draft.assign)} onChange={(e) => set('assign', e.target.value)} options={ASSIGN} />
                </Field>
                <div>
                  <div className="cal-sub">Members</div>
                  {draft.members.map((m, i) => (
                    <div key={m} className="row between cal-line">
                      <span className="row small"><Avatar name={m} size={24} />{m}</span>
                      <span className="row xs muted">
                        {methodOf(draft.assign) === 'Round-robin' ? <>Weight<Input type="number" min={0} max={200} step={10} className="cal-weight" aria-label={`Weight of ${m}`} value={draft.weights?.[m] ?? 100} onChange={(e) => set('weights', { ...draft.weights, [m]: Math.max(0, Number(e.target.value)) })} /></>
                          : methodOf(draft.assign) === 'Priority' ? <>Priority<Select className="cal-prio" aria-label={`Priority of ${m}`} options={['High', 'Medium', 'Low']} value={draft.prio[m] ?? (i === 0 ? 'High' : 'Medium')} onChange={(e) => set('prio', { ...draft.prio, [m]: e.target.value })} /></> : null}
                        <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Remove ${m}`} disabled={draft.members.length === 1} onClick={() => set('members', draft.members.filter((x) => x !== m))} /></span>
                    </div>
                  ))}
                  <Menu trigger={<Button size="sm" icon={Plus} className="cal-add-member">Add member</Button>}>
                    {TEAM.map((p) => p.name).filter((m) => !draft.members.includes(m)).map((m) => (
                      <MenuItem key={m} onClick={() => set('members', [...draft.members, m])}>{m}</MenuItem>
                    ))}
                  </Menu>
                </div>
                {methodOf(draft.assign) === 'Round-robin' && <>
                  <div className="xs muted">A member with weight 200 gets twice the bookings of one with 100. 0 pauses them.</div>
                  <div className="row between"><span className="small">Don't count no-shows against a member<div className="xs muted">A booking the invitee missed does not use up the member's turn.</div></span>
                    <Switch on={draft.skipNoShows !== false} label="Don't count no-shows against a member" onChange={(v) => set('skipNoShows', v)} /></div>
                </>}
              </div>
            )}
            {tab === 'reminders' && (
              <div className="stack">
                {REMINDERS.map(([id, l]) => (
                  <div key={id} className="row between"><span className="small">{l}{REMINDER_HINT[id] && <div className="xs muted">{REMINDER_HINT[id]}</div>}</span><Switch on={!!draft.reminders[id]} label={l} onChange={(v) => set('reminders', { ...draft.reminders, [id]: v })} /></div>
                ))}
                <Field label="Follow-up template" hint="Email templates from Customers › Templates">
                  <Select options={['None', ...EMAIL_TEMPLATES.map((t) => t.name)]} value={draft.followUp} onChange={(e) => set('followUp', e.target.value)} />
                </Field>
                <div><Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => navigate('/crm/templates')}>Manage templates</Button></div>
              </div>
            )}
          </div>
        )}
      </Drawer>
      <Confirm open={!!del} title="Delete event type?" confirmLabel="Delete event type" danger onClose={() => setDel(null)}
        onConfirm={() => { setTypes((all) => all.filter((x) => x.id !== del.id)); setDraft(null); toast(`"${del.name}" deleted`) }}>
        Its booking link stops working. Meetings that are already booked stay on the calendar.
      </Confirm>
    </>
  )
}

function NewPoll({ onClose, onSave }) {
  const [title, setTitle] = useState('')
  const [invited, setInvited] = useState('')
  const [slots, setSlots] = useState([['2026-11-23', '14:00'], ['2026-11-24', '10:00'], ['2026-11-25', '15:00']])
  const setSlot = (i, k, v) => setSlots((s) => s.map((x, j) => (j === i ? (k ? [x[0], v] : [v, x[1]]) : x)))
  const people = invited.split(',').map((x) => x.trim()).filter(Boolean)
  const ok = title.trim() && people.length && slots.every(([d, t]) => d && t)
  const label = (d, t) => `${new Date(`${d}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')} · ${t}`
  return (
    <Modal open onClose={onClose} title="New meeting poll" width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ok} onClick={() => onSave({ id: 'p' + Date.now(), title: title.trim(), invited: people, voted: 0, status: 'Open', slots: slots.map(([d, t]) => [label(d, t), d, Number(t.slice(0, 2)) + Number(t.slice(3)) / 60, 0]) })}>Create poll and send</Button></>}>
      <div className="stack">
        <Field label="Title"><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Kite HQ · rollout planning" /></Field>
        <Field label="Invite" hint="Comma separated names or emails. Each person gets a voting link."><Input value={invited} onChange={(e) => setInvited(e.target.value)} placeholder="Priya Mehta, Hana Kim" /></Field>
        <Field label="Time options">
          <div className="stack sm">
            {slots.map(([d, t], i) => (
              <div key={i} className="row">
                <Input type="date" min="2026-11-18" aria-label={`Option ${i + 1} day`} value={d} onChange={(e) => setSlot(i, 0, e.target.value)} />
                <Input type="time" step={900} className="cal-time" aria-label={`Option ${i + 1} time`} value={t} onChange={(e) => setSlot(i, 1, e.target.value)} />
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove option ${i + 1}`} disabled={slots.length <= 2} onClick={() => setSlots((s) => s.filter((_, j) => j !== i))} />
              </div>
            ))}
            <div><Button size="sm" icon={Plus} disabled={slots.length >= 5} onClick={() => setSlots((s) => [...s, ['2026-11-26', '11:00']])}>Add option</Button></div>
          </div>
        </Field>
      </div>
    </Modal>
  )
}

function PollDetail({ poll, onClose, onChange, onDelete, onGo }) {
  if (!poll) return null
  const best = bestSlot(poll)
  const book = (slot) => {
    const ev = addEvent({ title: poll.title, ...dayFields(slot[1]), start: slot[2], dur: 1, where: 'meet', with: poll.invited.filter((n) => n !== 'Rafi Hasan'), kind: 'internal', type: 'Meeting poll' })
    onChange({ status: 'Booked', event: ev.id })
    toast(`Booked for ${slot[0]}. Invites sent.`, { label: 'Open on calendar', onClick: () => onGo(eventHref(ev.id)) })
  }
  return (
    <Modal open onClose={onClose} title={poll.title} width={480}
      footer={<>
        <Button variant="ghost" icon={Trash2} className="cal-danger-btn" onClick={onDelete}>Delete poll</Button><span className="grow" />
        {poll.status === 'Booked' ? (poll.event && <Button variant="primary" onClick={() => onGo(eventHref(poll.event))}>Open on calendar</Button>)
          : <Button variant="primary" onClick={() => book(best)}>Book {best[0]}</Button>}
      </>}>
      <div className="stack">
        <div className="row wrap small"><Chip tone={poll.status === 'Booked' ? 'ok' : 'info'}>{poll.status}</Chip><span className="muted"><span className="ez-mono">{poll.voted}</span> of <span className="ez-mono">{poll.invited.length}</span> voted</span><AvatarStack names={poll.invited} size={24} /></div>
        <div className="stack sm">
          {poll.slots.map((s) => (
            <div key={s[0]} className="cal-q">
              <div className="grow"><div className="small strong ez-mono">{s[0]}</div><div className="xs muted">{s[3]} {s[3] === 1 ? 'vote' : 'votes'}{s === best && poll.voted > 0 ? ' · best time' : ''}</div></div>
              {poll.status === 'Open' && s !== best && <Button size="sm" variant="ghost" onClick={() => book(s)}>Book this time</Button>}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}

/* ---------------- Availability ---------------- */
const rangesOk = (ranges) => ranges.every(([a, b], i) => a && b && a < b && (i === 0 || ranges[i - 1][1] <= a))
const shortDate = (k) => new Date(`${k}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
const plusHour = (t, n = 1) => `${String(Math.min(23, Number(t.slice(0, 2)) + n)).padStart(2, '0')}:${t.slice(3)}`

export function Availability() {
  const navigate = useNavigate()
  const [saved, setSaved] = useStore(availabilityStore)
  const [apps] = useStore(appsStore) // which calendars are connected (Integrations)
  const [d, setD] = useState(saved) // edits stay here until Save
  const [sched, setSched] = useState('work')
  const [ov, setOv] = useState({ date: '', note: 'Unavailable' })
  const [oooForm, setOooForm] = useState(null)
  const pref = d.preferred ?? { on: false, from: '10:00', to: '12:00' }
  const setPref = (p) => setD((x) => ({ ...x, preferred: { ...pref, ...p } }))
  const oooOk = oooForm && oooForm.from && (!oooForm.to || oooForm.to >= oooForm.from)
  const addOoo = () => {
    setD((x) => ({ ...x, ooo: [...(x.ooo ?? []), { id: 'ooo' + Date.now(), from: oooForm.from, to: oooForm.to || oooForm.from, redirect: oooForm.redirect || null, note: oooForm.note.trim() }] }))
    setOooForm(null)
  }
  const dirty = d !== saved
  const week = d[sched]
  const setDay = (i, p) => setD((x) => ({ ...x, [sched]: x[sched].map((day, j) => (j === i ? { ...day, ...p } : day)) }))
  const setRange = (i, k, n, v) => setDay(i, { ranges: week[i].ranges.map((r, x) => (x === k ? (n ? [r[0], v] : [v, r[1]]) : r)) })
  const valid = ['work', 'weekend'].every((s) => d[s].every((day) => !day.on || rangesOk(day.ranges))) && (!pref.on || pref.from < pref.to)
  const setCal = (id, k, v) => setD((x) => ({ ...x, calendars: { ...x.calendars, [id]: { ...x.calendars[id], [k]: v } } }))
  const addOverride = () => {
    const label = new Date(`${ov.date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
    setD((x) => ({ ...x, overrides: [...x.overrides, { id: 'o' + Date.now(), date: label, note: ov.note }] })); setOv({ date: '', note: 'Unavailable' })
  }

  return (
    <>
      <PageHeader title="Availability" subtitle="When you can be booked. Shifts and approved leave are applied automatically."
        actions={<>
          {dirty && <span className="xs muted">Unsaved changes</span>}
          {dirty && <Button variant="ghost" onClick={() => setD(saved)}>Discard</Button>}
          <Button variant="primary" disabled={!dirty || !valid} onClick={() => { setSaved(d); toast('Availability saved. Booking pages update right away.') }}>Save availability</Button>
        </>} />
      <div className="grid g21">
        <Panel title="Weekly hours" actions={<span className="row small muted cal-tz"><Select aria-label="Time zone" options={['Asia/Dhaka (GMT+6)', 'Europe/Berlin (GMT+1)', 'UTC']} value={d.zone} onChange={(e) => setD({ ...d, zone: e.target.value })} /></span>}>
          <div style={{ marginBottom: 'var(--space-3)' }}><Segmented value={sched} onChange={setSched} items={[{ id: 'work', label: 'Working hours' }, { id: 'weekend', label: 'Weekend support' }]} /></div>
          <div className="stack sm">
            {week.map((day, i) => (
              <div key={day.d} className="cal-avail-row">
                <span className="row cal-avail-day"><Switch on={day.on} label={day.d} onChange={(v) => setDay(i, { on: v, ranges: v && !day.ranges.length ? [['09:00', '17:00']] : day.ranges })} /><span className="small">{day.d}</span></span>
                <div className="stack sm grow">
                  {day.on ? day.ranges.map((r, k) => (
                    <div key={k} className="row">
                      <input type="time" className="input cal-time" value={r[0]} onChange={(e) => setRange(i, k, 0, e.target.value)} aria-label={`${day.d} from`} />
                      <span className="muted">–</span>
                      <input type="time" className="input cal-time" value={r[1]} onChange={(e) => setRange(i, k, 1, e.target.value)} aria-label={`${day.d} to`} />
                      <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove range" onClick={() => setDay(i, { ranges: day.ranges.filter((_, x) => x !== k), on: day.ranges.length > 1 })} />
                      {k === day.ranges.length - 1 && <Button size="sm" variant="ghost" iconOnly icon={Plus} aria-label="Add range" disabled={r[1] >= '22:00'} onClick={() => setDay(i, { ranges: [...day.ranges, [plusHour(r[1]), plusHour(r[1], 2)]] })} />}
                    </div>
                  )) : <span className="small muted cal-unavail">Unavailable</span>}
                  {day.on && !rangesOk(day.ranges) && <div className="vela-field__error">Each range must end after it starts and not overlap the one before.</div>}
                </div>
              </div>
            ))}
          </div>
          <div className="cal-pref">
            <div className="row between"><span className="small">Preferred hours<div className="xs muted">Slots in these hours are marked "Preferred" on your booking page.</div></span>
              <Switch on={!!pref.on} label="Preferred hours" onChange={(v) => setPref({ on: v })} /></div>
            {pref.on && (
              <div className="row" style={{ marginTop: 'var(--space-2)' }}>
                <input type="time" className="input cal-time" value={pref.from} onChange={(e) => setPref({ from: e.target.value })} aria-label="Preferred from" />
                <span className="muted">–</span>
                <input type="time" className="input cal-time" value={pref.to} onChange={(e) => setPref({ to: e.target.value })} aria-label="Preferred to" />
              </div>
            )}
            {pref.on && !(pref.from < pref.to) && <div className="vela-field__error">Preferred hours must end after they start.</div>}
          </div>
        </Panel>

        <div className="stack">
          <Panel title="Out of office" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => setOooForm({ from: '', to: '', redirect: '', note: '' })}>Add out of office</Button>}>
            {(d.ooo ?? []).length === 0 && <div className="small muted" style={{ padding: 'var(--space-3) var(--space-4)' }}>Not set. Add the days you are away and pick who takes your bookings.</div>}
            {(d.ooo ?? []).map((o) => (
              <ListItem key={o.id} title={o.from === o.to ? shortDate(o.from) : `${shortDate(o.from)} – ${shortDate(o.to)}`}
                sub={o.redirect ? `Bookings go to ${o.redirect}${o.note ? ` · ${o.note}` : ''}` : `Booking slots closed${o.note ? ` · ${o.note}` : ''}`}
                right={<Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove out of office" onClick={() => setD({ ...d, ooo: d.ooo.filter((x) => x.id !== o.id) })} />} />
            ))}
          </Panel>
          <Panel title="Date overrides" pad={false}>
            {d.overrides.length === 0 && <div className="small muted" style={{ padding: 'var(--space-3) var(--space-4)' }}>No overrides. Your weekly hours apply every day.</div>}
            {d.overrides.map((o) => (
              <ListItem key={o.id} title={o.date} sub={o.note} right={<Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove override for ${o.date}`} onClick={() => setD({ ...d, overrides: d.overrides.filter((x) => x.id !== o.id) })} />} />
            ))}
            <div className="row wrap cal-ov-add">
              <Input type="date" min="2026-11-18" aria-label="Override date" value={ov.date} onChange={(e) => setOv({ ...ov, date: e.target.value })} />
              <Select aria-label="Override hours" options={['Unavailable', '09:00 – 13:00 only', '13:30 – 17:00 only']} value={ov.note} onChange={(e) => setOv({ ...ov, note: e.target.value })} />
              <Button size="sm" icon={Plus} disabled={!ov.date} onClick={addOverride}>Add override</Button>
            </div>
          </Panel>
          <Panel title="Connected calendars" actions={<Button size="sm" variant="ghost" onClick={() => navigate('/integrations/connected?app=google')}>Manage in Integrations</Button>}>
            <div className="stack sm">
              {[['google', 'Google Calendar', 'rafi.hasan@gmail.com'], ['outlook', 'Outlook', 'rafi@acme.com']].filter(([id]) => apps.find((x) => x.id === id)?.connected).map(([id, n, a]) => (
                <div key={id} className="cal-conn-card">
                  <div className="row">
                    <div className="grow"><div className="small strong">{n}</div><div className="xs muted">{a}</div></div>
                    <Chip tone="ok">Connected</Chip>
                  </div>
                  <div className="row between"><span className="small">Sync my task blocks to this calendar</span><Switch on={d.calendars[id].blocks} label={`Sync my task blocks to ${a}`} onChange={(v) => setCal(id, 'blocks', v)} /></div>
                  <div className="row between"><span className="small">Show this calendar's events on My calendar</span><Switch on={d.calendars[id].show} label={`Show ${a} events on My calendar`} onChange={(v) => setCal(id, 'show', v)} /></div>
                </div>
              ))}
              <div className="row between"><span className="small">Check these for conflicts</span><Switch on={d.conflicts} label="Check conflicts" onChange={(v) => setD({ ...d, conflicts: v })} /></div>
              <div className="row between"><span className="small">Add new bookings to</span><span className="cal-target"><Select aria-label="Add new bookings to" options={['Google Calendar', 'Outlook']} value={d.target} onChange={(e) => setD({ ...d, target: e.target.value })} /></span></div>
              <div className="xs muted row"><RefreshCw size={14} strokeWidth={1.8} aria-hidden="true" />Last synced <span className="ez-mono">2 min</span> ago</div>
            </div>
          </Panel>
          <Panel title="From Team and shifts">
            <div className="stack sm small">
              <div className="row"><Checkbox checked={d.shiftOnly} onChange={(v) => setD({ ...d, shiftOnly: v })} label="Only offer slots inside my shift" />Only offer slots inside my shift</div>
              <div className="row"><Checkbox checked={d.blockLeave} onChange={(v) => setD({ ...d, blockLeave: v })} label="Block approved leave days" />Block approved leave days</div>
              <div className="row wrap"><Button size="sm" variant="ghost" onClick={() => navigate('/team/schedule')}>Open shift schedule</Button><Button size="sm" variant="ghost" onClick={() => navigate('/team/leave')}>Open leave</Button></div>
            </div>
          </Panel>
        </div>
      </div>
      <Modal open={!!oooForm} onClose={() => setOooForm(null)} title="Add out of office" width={460}
        footer={<><Button onClick={() => setOooForm(null)}>Cancel</Button><Button variant="primary" disabled={!oooOk} onClick={addOoo}>Add out of office</Button></>}>
        {oooForm && (
          <div className="stack">
            <div className="grid g2">
              <Field label="From"><Input type="date" min="2026-11-18" value={oooForm.from} onChange={(e) => setOooForm({ ...oooForm, from: e.target.value })} /></Field>
              <Field label="Until"><Input type="date" min={oooForm.from || '2026-11-18'} value={oooForm.to} onChange={(e) => setOooForm({ ...oooForm, to: e.target.value })} /></Field>
            </div>
            <Field label="Send my bookings to" hint="Invitees see a note and book with this teammate instead.">
              <select className="select" value={oooForm.redirect} onChange={(e) => setOooForm({ ...oooForm, redirect: e.target.value })}>
                <option value="">Nobody, close my slots</option>
                {TEAM.map((p) => p.name).filter((n) => n !== 'Rafi Hasan').map((n) => <option key={n}>{n}</option>)}
              </select>
            </Field>
            <Field label="Note for invitees (optional)"><Input value={oooForm.note} placeholder="e.g. At a conference" onChange={(e) => setOooForm({ ...oooForm, note: e.target.value })} /></Field>
            <div className="xs muted">Saved with your availability.</div>
          </div>
        )}
      </Modal>
    </>
  )
}

/* ---------------- Routing ---------------- */
const ASSIGN_ROUTE = ['Round-robin', 'Priority', 'Skill', 'Account owner']
const fieldsOf = (f) => [...f.questions, ...(f.lookups ?? [])]
/** First route whose question has that answer; the last route ("Otherwise") catches the rest. */
const matchRoute = (f, answers) => f.routes.find((r) => !r.q || answers[r.q] === r.v)

export function Routing() {
  const navigate = useNavigate()
  const [forms, setForms] = useStore(formsStore)
  const [types] = useStore(typesStore)
  const bookings = useBookings()
  const [sel, setSel] = useState(forms[0]?.id)
  const [answers, setAnswers] = useState({})
  const [del, setDel] = useState(false)
  const f = forms.find((x) => x.id === sel) ?? forms[0]
  const typeNames = types.map((t) => t.name)
  const patch = (p) => setForms((all) => all.map((x) => (x.id === f.id ? { ...x, ...(typeof p === 'function' ? p(x) : p) } : x)))
  const undoable = (text, p) => { const before = forms; patch(p); toastUndo(text, () => setForms(before)) }
  const newForm = () => {
    const id = 'rf' + Date.now()
    setForms((all) => [...all, { id, name: 'Untitled routing form', used: 'Not published', submissions: 0, sources: [], lookups: [],
      questions: [{ id: 'q1', label: 'Which product?', options: ['Acme CRM', 'Acme Pay'] }],
      routes: [{ id: 'r0', q: null, v: null, to: typeNames[0] ?? 'Support call', assign: 'Round-robin' }] }])
    setSel(id); setAnswers({})
  }
  if (!f) {
    return (
      <>
        <PageHeader title="Routing forms" subtitle="Ask a few questions before someone books, then send them to the right event type and person."
          actions={<Button variant="primary" icon={Plus} onClick={newForm}>New routing form</Button>} />
        <Panel pad={false}><Empty icon={Route} title="No routing forms" action={<Button size="sm" icon={Plus} onClick={newForm}>New routing form</Button>}>Add a form to send each booking to the right event type.</Empty></Panel>
      </>
    )
  }
  const fields = fieldsOf(f)
  const result = matchRoute(f, answers)
  const rules = f.routes.filter((r) => r.q)
  const setQ = (id, p) => patch((x) => ({ questions: x.questions.map((q) => (q.id === id ? { ...q, ...p } : q)) }))
  const setRoute = (id, p) => patch((x) => ({ routes: x.routes.map((r) => (r.id === id ? { ...r, ...p } : r)) }))
  const move = (i, n) => patch((x) => { const routes = [...x.routes]; [routes[i], routes[i + n]] = [routes[i + n], routes[i]]; return { routes } })
  const addRoute = () => patch((x) => { const q = fieldsOf(x)[0]; return { routes: [...x.routes.slice(0, -1), { id: 'r' + Date.now(), q: q?.id ?? null, v: q?.options[0] ?? null, to: typeNames[0], assign: 'Round-robin' }, x.routes[x.routes.length - 1]] } })
  const recent = bookings.filter((b) => f.sources?.includes(b.source)).slice(0, 4)

  return (
    <>
      <PageHeader title="Routing forms" subtitle="Ask a few questions before someone books, then send them to the right event type and person."
        actions={<Button variant="primary" icon={Plus} onClick={newForm}>New routing form</Button>} />
      <Tabs variant="chip" className="cal-rf-tabs" value={f.id} onChange={(id) => { setSel(id); setAnswers({}) }}
        items={forms.map((x) => ({ id: x.id, label: x.name || 'Untitled' }))} />
      <div className="row wrap cal-rf-meta">
        <div className="cal-rf-name"><Input aria-label="Form name" value={f.name} onChange={(e) => patch({ name: e.target.value })} /></div>
        <span className="xs muted grow">{f.used} · <span className="ez-mono">{f.submissions}</span> submissions</span>
        <Button size="sm" variant="ghost" icon={Trash2} className="cal-danger-btn" onClick={() => setDel(true)}>Delete form</Button>
      </div>

      <div className="grid g21">
        <div className="stack">
          <Panel title="Questions" actions={<Button size="sm" icon={Plus} onClick={() => patch((x) => ({ questions: [...x.questions, { id: 'q' + Date.now(), label: 'New question', options: ['Option 1', 'Option 2'] }] }))}>Add question</Button>}>
            <div className="stack sm">
              {f.questions.length === 0 && <div className="small muted">No questions. Everyone goes to the "Otherwise" route.</div>}
              {f.questions.map((q, i) => (
                <div key={q.id} className="cal-q cal-q-edit">
                  <span className="cal-q-n">{i + 1}</span>
                  <div className="grow stack sm">
                    <Input aria-label={`Question ${i + 1}`} value={q.label} onChange={(e) => setQ(q.id, { label: e.target.value })} />
                    <Input aria-label={`Answers for question ${i + 1}`} value={q.options.join(', ')} onChange={(e) => setQ(q.id, { options: e.target.value.split(',').map((o) => o.trimStart()) })}
                      onBlur={() => setQ(q.id, { options: q.options.map((o) => o.trim()).filter(Boolean) })} placeholder="Answers, comma separated" />
                  </div>
                  <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Delete question ${i + 1}`}
                    onClick={() => undoable('Question deleted', (x) => ({ questions: x.questions.filter((y) => y.id !== q.id), routes: x.routes.filter((r) => r.q !== q.id) }))} />
                </div>
              ))}
              {(f.lookups ?? []).map((l) => <div key={l.id} className="cal-q"><div className="grow"><div className="small strong">{l.label}</div><div className="xs muted">Not asked. Read from the contact · {l.options.join(', ')}</div></div></div>)}
            </div>
          </Panel>
          <Panel title="Routes" actions={<><span className="xs muted">First match wins</span><Button size="sm" icon={Plus} disabled={!fields.length} onClick={addRoute}>Add route</Button></>} pad={false}>
            {rules.length === 0 && <Empty icon={Route} title="No routes yet">Every booking follows the "Otherwise" row below. Add a route to send some answers elsewhere.</Empty>}
            {f.routes.map((r, i) => {
              const q = fields.find((x) => x.id === r.q)
              return (
                <div key={r.id} className={`cal-route ${result?.id === r.id ? 'hit' : ''}`}>
                  <span className="cal-q-n">{i + 1}</span>
                  {r.q ? (
                    <span className="row wrap cal-route-when">
                      <span className="small muted">If</span>
                      <select className="select" aria-label="Question" value={r.q} onChange={(e) => setRoute(r.id, { q: e.target.value, v: fields.find((x) => x.id === e.target.value)?.options[0] ?? null })}>{fields.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
                      <span className="small muted">is</span>
                      <select className="select" aria-label="Answer" value={r.v ?? ''} onChange={(e) => setRoute(r.id, { v: e.target.value })}>{(q?.options ?? []).map((o) => <option key={o}>{o}</option>)}</select>
                    </span>
                  ) : <span className="small muted cal-route-when">Otherwise</span>}
                  <ArrowRight size={14} strokeWidth={1.8} aria-hidden="true" className="cal-icon" />
                  <span className="row wrap grow" style={{ minWidth: 0 }}>
                    <Select aria-label="Event type" options={[...new Set([...typeNames, r.to])]} value={r.to} onChange={(e) => setRoute(r.id, { to: e.target.value })} />
                    <Select aria-label="Assignment" options={ASSIGN_ROUTE} value={r.assign} onChange={(e) => setRoute(r.id, { assign: e.target.value })} />
                  </span>
                  {r.q && <span className="row cal-route-tools">
                    <Button size="sm" variant="ghost" iconOnly icon={ArrowUp} aria-label="Move route up" disabled={i === 0} onClick={() => move(i, -1)} />
                    <Button size="sm" variant="ghost" iconOnly icon={ArrowDown} aria-label="Move route down" disabled={i >= rules.length - 1} onClick={() => move(i, 1)} />
                    <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Delete route" onClick={() => undoable('Route deleted', (x) => ({ routes: x.routes.filter((y) => y.id !== r.id) }))} />
                  </span>}
                </div>
              )
            })}
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Test this form">
            <div className="stack">
              {fields.map((q) => (
                <Field key={q.id} label={q.label}>
                  <Select options={['—', ...q.options]} value={answers[q.id] || '—'} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
                </Field>
              ))}
              {result && (
                <div className="cal-result">
                  <div className="xs muted">Routes to</div>
                  <b>{result.to}</b>
                  <div className="small muted">{result.assign}</div>
                </div>
              )}
            </div>
          </Panel>
          <Panel title="Recent bookings from this form" pad={false}>
            {recent.length === 0 && <div className="small muted" style={{ padding: 'var(--space-3) var(--space-4)' }}>No bookings yet.</div>}
            {recent.map((b) => <ListItem key={b.id} title={`${b.type} · ${b.who}`} sub={`${b.when}, ${b.time} · ${b.host}`} onClick={() => navigate(bookingHref(b.id))} />)}
          </Panel>
        </div>
      </div>
      <Confirm open={del} title="Delete routing form?" confirmLabel="Delete form" danger onClose={() => setDel(false)}
        onConfirm={() => { setForms((all) => all.filter((x) => x.id !== f.id)); setSel(forms.find((x) => x.id !== f.id)?.id); setAnswers({}); toast(`"${f.name}" deleted`) }}>
        People who open its link go straight to the booking page. Existing bookings are kept.
      </Confirm>
    </>
  )
}
