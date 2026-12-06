// Calendar events and bookings, shared by Work › Calendar, Bookings, Home › My calendar, the inbox
// (schedule meeting, booking slots), the top bar Create › Meeting, CRM and the customer booking page.
// A booking and its calendar event point at each other (booking.eventId, event.bookingId), so
// cancelling or moving one changes the other.
// Event:   see pages/calendar/data.js EVENTS ({ id, day (0 = Mon 16 Nov) or date: [monthIndex, day], start, dur, title, cal, kind, where, with, host, contact, … }).
// Booking: see pages/calendar/data.js BOOKINGS ({ id, when, time, type, who, email, host, where, source, status, tag, reminders, eventId }).
//
// eventsStore holds this week's events plus everything added or changed since. The rest of the month
// (MONTH_EVENTS in pages/calendar/data.js) stays static until one of them is moved, edited or cancelled:
// then it is taken into eventsStore. Use getAllEvents() / useAllEvents() for "everything on the calendar".
import { sharedStore, useStore } from './shared'
import { EVENTS, BOOKINGS, MONTH_EVENTS, dateOf, fmtH, sameDay, TODAY_DATE } from '../pages/calendar/data'
// Recordings live next to the calendar pages; loading them here keeps their My work tasks in step in every tab.
import '../pages/calendar/recStore'

// Seed links between the bookings and the events they produced.
const SEED_LINK = { b1: 'e6', b2: 'e8', b3: 'e10', b4: 'e12', b5: 'e14', b6: 'e15', b7: 'mo10', b8: 'e5', b9: 'e1', b10: 'mo8', b12: 'e18' }
const EVENT_OF = Object.fromEntries(Object.entries(SEED_LINK).map(([b, e]) => [e, b]))
const linked = (e) => (EVENT_OF[e.id] ? { ...e, bookingId: EVENT_OF[e.id] } : e)
const MONTH_SEED = MONTH_EVENTS.map(linked)

export const eventsStore = sharedStore('calendar-events', EVENTS.map(linked))
export const bookingsStore = sharedStore('calendar-bookings', BOOKINGS.map((b) => (SEED_LINK[b.id] ? { ...b, eventId: SEED_LINK[b.id] } : b)))
// Ids of MONTH_EVENTS that were changed or cancelled (their live copy, if any, is in eventsStore).
const takenStore = sharedStore('calendar-events-taken', [])

export const getEvents = () => eventsStore.get()
export const getBookings = () => bookingsStore.get()
export const useEvents = () => useStore(eventsStore)[0]
export const useBookings = () => useStore(bookingsStore)[0]
const merge = (events, taken) => [...events, ...MONTH_SEED.filter((e) => !taken.includes(e.id))]
/** Every event on the calendar: this week, added ones and the rest of the month. */
export const getAllEvents = () => merge(eventsStore.get(), takenStore.get())
export function useAllEvents() {
  const events = useStore(eventsStore)[0], taken = useStore(takenStore)[0]
  return merge(events, taken)
}
export const findEvent = (id) => getAllEvents().find((e) => e.id === id)
export const findBooking = (id) => getBookings().find((b) => b.id === id)
export const eventHref = (id) => `/calendar/week?event=${id}`
export const bookingHref = (id) => `/calendar/bookings?booking=${id}`
/** The meeting room for an event, with its context. */
export function roomHref(e) {
  if (e.room) return `/meeting/room?m=${e.room}&event=${e.id}`
  const q = new URLSearchParams({ event: e.id, ...(e.contact || e.with?.[0] ? { with: e.contact || e.with[0] } : {}), title: e.title })
  return `/meeting/room?${q}`
}
/** Each Google Meet event has its own link. */
export const meetLink = (e) => { const n = [...String(e.id)].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381).toString(36).padEnd(10, 'k'); return `meet.google.com/${n.slice(0, 3)}-${n.slice(3, 7)}-${n.slice(7, 10)}` }

let seq = 100
const newId = (p) => `${p}${Date.now().toString(36)}${++seq}` // unique across tabs too
/** "Today", "Wed 18 Nov"… for an event. */
export function whenLabel(e) {
  const d = dateOf(e)
  if (sameDay(d, TODAY_DATE)) return 'Today'
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
}
export const timeLabel = (e) => `${fmtH(e.start)} – ${fmtH(e.start + e.dur)}`
/** A JS Date (or 'YYYY-MM-DD') → the { day } or { date } fields an event uses. */
export function dayFields(date) {
  const d = typeof date === 'string' ? new Date(`${date}T12:00`) : date
  const off = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(2026, 10, 16)) / 86400000)
  return off >= 0 && off <= 6 ? { day: off, date: undefined, year: undefined } : { day: undefined, date: [d.getMonth(), d.getDate()], year: d.getFullYear() }
}
/** 'YYYY-MM-DD' of an event's day. */
export const dateKeyOf = (e) => { const d = dateOf(e); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
/** Has the event ended (demo clock: Tue 17 Nov, 10:40)? */
export const isPast = (e) => { const d = dateOf(e); return d < TODAY_DATE || (sameDay(d, TODAY_DATE) && e.start + e.dur <= 10 + 40 / 60) }

/** Add a calendar event and return it. Pass `day` (0–6, week of 16 Nov) or `date: [monthIndex, day]`. */
export function addEvent(fields) {
  const e = { id: newId('e'), start: 11, dur: 0.5, title: 'Meeting', cal: 'me', kind: 'internal', where: 'native', with: [], host: 'Rafi Hasan', ...fields }
  if (e.day == null && !e.date) e.day = 1
  if (e.host !== 'Rafi Hasan' && !fields.cal) e.cal = 'team'
  eventsStore.set((list) => [...list, e])
  return e
}
// A month event that changes moves into eventsStore first.
function take(id) {
  if (getEvents().some((e) => e.id === id)) return
  const m = MONTH_SEED.find((e) => e.id === id)
  if (!m || takenStore.get().includes(id)) return
  takenStore.set((t) => [...t, id])
  eventsStore.set((list) => [...list, m])
}
export function patchEvent(id, patch) {
  take(id)
  eventsStore.set((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)))
}
/** Take an event off the calendar. Its booking (if any) is cancelled too. Returns the removed event. */
export function removeEvent(id, reason = 'Cancelled by host · invitee notified') {
  const e = findEvent(id)
  if (!e) return null
  take(id)
  eventsStore.set((list) => list.filter((x) => x.id !== id))
  bookingsStore.set((list) => list.map((b) => (b.eventId === id && b.status !== 'cancelled' ? { ...b, status: 'cancelled', was: b.status, reminders: reason } : b)))
  return e
}
/** Undo removeEvent: put the event back and reopen its bookings. */
export function restoreEvent(e) {
  if (!e || getEvents().some((x) => x.id === e.id)) return
  eventsStore.set((list) => [...list, e])
  bookingsStore.set((list) => list.map((b) => (b.eventId === e.id && b.status === 'cancelled' && b.was ? { ...b, status: b.was, was: undefined, reminders: 'Restored · invitee notified' } : b)))
}

/**
 * A customer booked a meeting (booking page, chat booking card, portal). Adds the booking and its
 * calendar event, linked to each other. Returns { booking, event }.
 * fields: { who, email, phone?, type, host, where, source, tag, day | date, start, dur, title?, note?, status?, answers? }
 * answers: [[question, answer]] from the routing form, shown on the booking.
 * Pass eventId to add a seat to an existing group event instead of creating a new one.
 */
export function bookMeeting({ who, email = '', phone, type = 'Support call', host = 'Rafi Hasan', where = 'native', source = 'Booking page', tag = 'visitor', title, note, status = 'upcoming', eventId, answers, ...slot }) {
  let event = eventId && findEvent(eventId)
  if (event) patchEvent(event.id, { with: [...event.with.filter((w) => w !== who), who] })
  else event = addEvent({ title: title ?? `${type} · ${who}`, kind: 'booked', type, where, with: [who], host, contact: who, cal: host === 'Rafi Hasan' ? 'me' : 'team', ...slot })
  const booking = { id: newId('b'), when: whenLabel(event), time: timeLabel(event), type, who, email, phone, host: event.host, where: event.where, source, status, tag, note, answers,
    reminders: status === 'unconfirmed' ? 'Awaiting host confirmation' : phone ? 'Email + SMS scheduled' : 'Email scheduled', eventId: event.id, seat: !!eventId }
  bookingsStore.set((list) => [booking, ...list])
  if (!eventId) patchEvent(event.id, { bookingId: booking.id })
  return { booking, event: findEvent(event.id) }
}
export const patchBooking = (id, patch) => bookingsStore.set((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)))
/** Cancel a booking and take its event off the calendar (a seat in a group event only leaves the event). */
export function cancelBooking(id, reason = 'Cancelled by host · invitee notified') {
  const b = findBooking(id)
  if (!b) return
  const e = b.eventId && findEvent(b.eventId)
  if (e && b.seat) patchEvent(e.id, { with: e.with.filter((w) => w !== b.who) })
  else if (e) { take(e.id); eventsStore.set((list) => list.filter((x) => x.id !== e.id)) }
  patchBooking(id, { status: 'cancelled', was: b.status, reminders: reason })
}
/** Move a booking and its event. slot: { day | date, start, dur? } */
export function rescheduleBooking(id, slot, note = 'Rescheduled · new invite sent') {
  const b = findBooking(id)
  if (!b) return
  if (b.eventId && !b.seat) patchEvent(b.eventId, slot)
  const e = { dur: 0.5, ...(b.eventId ? findEvent(b.eventId) : {}), ...slot }
  patchBooking(id, { when: whenLabel(e), time: timeLabel(e), status: b.status === 'unconfirmed' ? 'unconfirmed' : 'upcoming', reminders: note })
}
/** Move any event; its booking (if it has one) follows. */
export function moveEvent(id, slot) {
  const e = findEvent(id)
  if (!e) return
  patchEvent(id, slot)
  const moved = findEvent(id)
  bookingsStore.set((list) => list.map((b) => (b.eventId === id && !b.seat ? { ...b, when: whenLabel(moved), time: timeLabel(moved), reminders: 'Rescheduled · new invite sent' } : b)))
}
