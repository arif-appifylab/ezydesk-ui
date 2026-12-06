// The one cancel dialog, the one reschedule dialog and the meeting form. Calendar and Bookings both use them,
// so cancelling or moving a meeting works the same way everywhere and changes the shared stores.
import { useState } from 'react'
import { Button, Modal, Field, Input, Select, Segmented, Textarea, Switch } from '../../components/ui'
import { toast, toastUndo } from '../settings/toast'
import { fmtH, fmtDay, dateOf } from './data'
import { addEvent, patchEvent, removeEvent, moveEvent, cancelBooking, dayFields, dateKeyOf, findEvent, getAllEvents, bookingsStore } from '../../data/calendarStore'
import { getEventTypes } from './setupStore'
import { DEMO } from '../../data/clock'
import { findContact, getDeals, contactHref, dealHref } from '../../data/crm'
import { getRequests } from '../tickets/store'
import { cardHref, requestHref } from '../projects/toast'

export const WHERE = { native: 'EzyDesk meeting', meet: 'Google Meet', none: 'No video' }
const HALF_HOURS = Array.from({ length: 30 }, (_, i) => 7 + i / 2) // 07:00 – 21:30
const DURATIONS = [[0.25, '15 min'], [0.5, '30 min'], [0.75, '45 min'], [1, '1 hour'], [1.5, '1 hour 30 min'], [2, '2 hours']]
const startOptions = (cur) => [...new Set([...HALF_HOURS, cur])].sort((a, b) => a - b)
const slotText = (dateKey, start) => `${fmtDay(new Date(`${dateKey}T12:00`))}, ${fmtH(start)}`
const inPast = (dateKey, start) => dateKey < DEMO.dateKey || (dateKey === DEMO.dateKey && start < DEMO.hour)

/** Where a "Link to" choice opens. */
export function linkHref(link = '') {
  if (link.startsWith('Contact: ')) return contactHref(link.slice(9))
  if (link.startsWith('Deal: ')) { const d = getDeals().find((x) => x.name === link.slice(6)); return d ? dealHref(d.id) : '/crm/deals' }
  if (link.startsWith('Request #')) return requestHref(link.slice(9).split(' ')[0])
  if (link.startsWith('Card ')) return cardHref(link.slice(5).split(' ')[0])
  return null
}

function DayTime({ date, start, setDate, setStart }) {
  return (
    <div className="grid g2">
      <Field label="Day"><Input type="date" min={DEMO.dateKey} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
      <Field label="Start">
        <select className="select" value={start} onChange={(e) => setStart(Number(e.target.value))}>{startOptions(start).map((h) => <option key={h} value={h}>{fmtH(h)}</option>)}</select>
      </Field>
    </div>
  )
}

/** Move a meeting to another day or time. Its booking follows; guests get the new time. */
/** Team members of the event type behind a booked meeting (empty for other meetings). */
export const membersOf = (ev) => (ev?.type && getEventTypes().find((t) => t.name === ev.type)?.members) || []
/** Is this person in another meeting that overlaps the slot? */
export function isBusy(name, dateKey, start, dur, skipId) {
  return getAllEvents().some((e) => e.id !== skipId && e.kind !== 'allday' && dateKeyOf(e) === dateKey && (e.host === name || e.with?.includes(name)) && start < e.start + e.dur && e.start < start + dur)
}
/** Give a meeting (and its booking) to another host. */
export function setHost(evId, host) {
  patchEvent(evId, { host, cal: host === 'Rafi Hasan' ? 'me' : 'team' })
  bookingsStore.set((list) => list.map((b) => (b.eventId === evId && !b.seat ? { ...b, host } : b)))
}

export function RescheduleDialog({ ev, onClose, onDone }) {
  const [date, setDate] = useState(() => (dateKeyOf(ev) < DEMO.dateKey ? DEMO.dateKey : dateKeyOf(ev)))
  const [start, setStart] = useState(ev.start)
  const members = membersOf(ev)
  const [host, setHostSel] = useState(ev.host)
  const same = date === dateKeyOf(ev) && start === ev.start && host === ev.host
  const past = inPast(date, start)
  const save = () => {
    const before = { day: ev.day, date: ev.date, year: ev.year, start: ev.start }, hostBefore = ev.host
    moveEvent(ev.id, { ...dayFields(date), start })
    if (host !== ev.host) setHost(ev.id, host)
    onClose(); onDone?.(findEvent(ev.id))
    toastUndo(`Moved to ${slotText(date, start)}${host !== hostBefore ? ` with ${host}` : ''}. ${ev.with.length ? 'Guests were sent the new time.' : ''}`.trim(), () => { moveEvent(ev.id, before); if (host !== hostBefore) setHost(ev.id, hostBefore) })
  }
  return (
    <Modal open onClose={onClose} title="Reschedule meeting" width={460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={same || past} onClick={save}>Move and notify guests</Button></>}>
      <div className="stack">
        <div className="small"><b>{ev.title}</b><div className="muted">Now: {fmtDay(dateOf(ev))} · <span className="ez-mono">{fmtH(ev.start)} – {fmtH(ev.start + ev.dur)}</span></div></div>
        <DayTime date={date} start={start} setDate={setDate} setStart={setStart} />
        {members.length > 1 && (
          <Field label="Host" hint="Pick a different host if the current one cannot make the new time.">
            <select className="select" value={host} onChange={(e) => setHostSel(e.target.value)}>
              {[...new Set([ev.host, ...members])].map((m) => <option key={m} value={m}>{m}{m !== ev.host && isBusy(m, date, start, ev.dur, ev.id) ? ' · busy' : ''}</option>)}
            </select>
          </Field>
        )}
        <div className="xs muted">{past ? 'Pick a time after 10:40 today.' : ev.contact ? `${ev.contact} gets an email with the new time.` : 'Guests get an updated invite.'}</div>
      </div>
    </Modal>
  )
}

/** Cancel a meeting (calendar event and its booking). Pass `ev`, or `booking` when the booking has no event. */
export function CancelDialog({ ev, booking, onClose, onDone }) {
  const [reason, setReason] = useState('Something came up on our side. Please pick another time that works for you.')
  const [rebook, setRebook] = useState(true)
  const external = !!(ev?.contact || booking)
  const title = ev?.title ?? `${booking.type} · ${booking.who}`
  const cancel = () => {
    const note = `Cancelled by host · invitee notified${external && rebook ? ' with a rebooking link' : ''}`
    if (ev) removeEvent(ev.id, note); else cancelBooking(booking.id, note)
    onClose(); onDone?.()
    toast(`"${title}" cancelled. ${ev && !ev.with?.length ? '' : 'Guests were notified.'}`.trim())
  }
  return (
    <Modal open onClose={onClose} title="Cancel meeting?" width={460}
      footer={<><Button onClick={onClose}>Keep meeting</Button><Button variant="danger" onClick={cancel}>Cancel meeting</Button></>}>
      <div className="stack">
        <p className="small">"{title}" comes off the calendar and every guest is told. This cannot be undone.</p>
        {external && <>
          <Field label="Reason (sent to the guests)"><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="row between"><span className="small">Include a rebooking link</span><Switch on={rebook} onChange={setRebook} label="Include a rebooking link" /></div>
        </>}
      </div>
    </Modal>
  )
}

/** New meeting, or edit one (pass `ev`). prefill: { with, where, date 'YYYY-MM-DD', start }. */
export function MeetingForm({ ev, prefill = {}, onClose, onSaved }) {
  const [f, setF] = useState(() => (ev ? {
    title: ev.title, date: dateKeyOf(ev), start: ev.start, dur: ev.dur, where: ev.where, guests: ev.with.join(', '), link: ev.link || (ev.contact ? `Contact: ${ev.contact}` : 'Nothing'), agenda: ev.agenda || '',
  } : {
    title: prefill.with ? `Call · ${prefill.with}` : '', date: prefill.date || '2026-11-18', start: prefill.start ?? 14, dur: 0.5, where: prefill.where === 'meet' ? 'meet' : 'native',
    guests: prefill.with || '', link: prefill.with ? `Contact: ${prefill.with}` : 'Nothing', agenda: '',
  }))
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const guests = f.guests.split(',').map((x) => x.trim()).filter(Boolean)
  const links = [...new Set(['Nothing', ev?.link, ...guests.filter((g) => findContact(g)).map((g) => `Contact: ${g}`),
    ...getDeals().slice(0, 4).map((d) => `Deal: ${d.name}`), ...getRequests().slice(0, 4).map((r) => `Request #${r.id} · ${r.subject}`), 'Card WEB-247', f.link].filter(Boolean))]
  const past = inPast(f.date, f.start)
  const save = () => {
    const contact = f.link.startsWith('Contact: ') ? f.link.slice(9) : guests.find((g) => findContact(g)) ?? null
    const fields = { title: f.title.trim() || 'New meeting', ...dayFields(f.date), start: f.start, dur: f.dur, where: f.where, with: guests, contact, link: f.link === 'Nothing' ? null : f.link, agenda: f.agenda.trim() }
    let saved
    if (ev) {
      const moved = f.date !== dateKeyOf(ev) || f.start !== ev.start || f.dur !== ev.dur
      patchEvent(ev.id, fields)
      if (moved) moveEvent(ev.id, {})
      saved = findEvent(ev.id)
      toast(`"${saved.title}" saved${moved && guests.length ? '. Guests were sent the new time.' : ''}`)
    } else {
      saved = addEvent({ ...fields, cal: 'me', kind: 'internal', host: 'Rafi Hasan' })
      toastUndo(`"${saved.title}" added for ${slotText(f.date, f.start)}${guests.length ? '. Invites sent.' : ''}`, () => removeEvent(saved.id))
    }
    onClose(); onSaved?.(saved)
  }
  return (
    <Modal open onClose={onClose} title={ev ? 'Edit meeting' : 'New meeting'}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={past} onClick={save}>{ev ? 'Save meeting' : guests.length ? 'Save and send invites' : 'Save meeting'}</Button></>}>
      <div className="stack">
        <Field label="Title"><Input autoFocus value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Rollout check-in · Rossi Labs" /></Field>
        <DayTime date={f.date} start={f.start} setDate={(date) => set({ date })} setStart={(start) => set({ start })} />
        {past && <div className="vela-field__error">Pick a time after 10:40 today.</div>}
        <div className="grid g2">
          <Field label="Length">
            <select className="select" value={f.dur} onChange={(e) => set({ dur: Number(e.target.value) })}>{[...new Map([...DURATIONS, [f.dur, `${Math.round(f.dur * 60)} min`]]).entries()].sort((a, b) => a[0] - b[0]).map(([v]) => <option key={v} value={v}>{DURATIONS.find((d) => d[0] === v)?.[1] ?? `${Math.round(v * 60)} min`}</option>)}</select>
          </Field>
          <Field label="Link to"><Select options={links} value={f.link} onChange={(e) => set({ link: e.target.value })} /></Field>
        </div>
        <Field label="Video">
          <Segmented value={f.where} onChange={(v) => set({ where: v })} items={[{ id: 'native', label: WHERE.native }, { id: 'meet', label: WHERE.meet }, { id: 'none', label: WHERE.none }]} />
        </Field>
        <Field label="Guests" hint="Comma separated. Team members and contacts get an invite."><Input value={f.guests} onChange={(e) => set({ guests: e.target.value })} placeholder="Add team members or contacts" /></Field>
        <Field label="Agenda"><Textarea rows={3} value={f.agenda} onChange={(e) => set({ agenda: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

/** Reassign a booked meeting to another member of its event type. Free members are listed first. */
export function ReassignDialog({ ev, onClose }) {
  const members = membersOf(ev).filter((m) => m !== ev.host)
  const free = members.filter((m) => !isBusy(m, dateKeyOf(ev), ev.start, ev.dur, ev.id))
  const [host, setHostSel] = useState(free[0] ?? '')
  const save = () => {
    const before = ev.host
    setHost(ev.id, host)
    onClose()
    toastUndo(`${ev.title} reassigned to ${host}. ${ev.contact ? `${ev.contact} got an updated invite.` : ''}`.trim(), () => setHost(ev.id, before))
  }
  return (
    <Modal open onClose={onClose} title="Reassign host" width={440}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!host} onClick={save}>Reassign</Button></>}>
      <div className="stack">
        <div className="small"><b>{ev.title}</b><div className="muted">{fmtDay(dateOf(ev))} · <span className="ez-mono">{fmtH(ev.start)} – {fmtH(ev.start + ev.dur)}</span> · now with {ev.host}</div></div>
        {members.length ? (
          <Field label="New host" hint="Only members of this event type who are free at this time can take it.">
            <select className="select" value={host} onChange={(e) => setHostSel(e.target.value)}>
              {members.map((m) => <option key={m} value={m} disabled={!free.includes(m)}>{m}{free.includes(m) ? '' : ' · busy'}</option>)}
            </select>
          </Field>
        ) : <div className="small muted">Nobody else hosts this event type. Add members in Event types first.</div>}
      </div>
    </Modal>
  )
}
