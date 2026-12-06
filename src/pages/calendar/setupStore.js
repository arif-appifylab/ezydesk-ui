// Scheduling setup that other pages read: event types (the customer booking page lists them), meeting polls,
// availability and routing forms. Shared between tabs, so a change shows on an open booking page.
import { sharedStore, useStore } from '../../data/shared'
import { EVENT_TYPES, POLLS, WEEKLY, OVERRIDES, ROUTING_FORMS } from './data'

export const DEFAULT_QUESTIONS = [
  { id: 'name', label: 'Name', meta: 'Required', locked: true },
  { id: 'email', label: 'Email', meta: 'Required · links to the CRM contact', locked: true },
  { id: 'company', label: 'Company', meta: 'Optional' },
  { id: 'cover', label: 'What would you like to cover?', meta: 'Long text · optional' },
]
export const DEFAULT_LIMITS = { before: '5 min', after: '10 min', notice: '4 hours', window: 'Next 30 days', perDay: 4, interval: 'Every 30 min', cancel: 'Allowed up to 2 hours before', schedule: 'Working hours' }
export const REMINDERS = [
  ['confirm', 'Email confirmation to invitee', true], ['email24', 'Email reminder 24 hours before', true],
  ['reconfirm', 'Ask the invitee to confirm they are still coming, 24 hours before', false], ['sms1', 'SMS reminder 1 hour before', false],
  ['chat1', 'Chat thread note 1 hour before', true], ['chatBooked', 'Note in chat thread when booked', true],
  ['followUp', 'Follow-up email after the meeting (with AI summary)', true], ['hostNotify', 'Notify host on reschedule or cancel', true],
]
const KIND = (t) => (/demo/i.test(t.name) ? 'Demo' : /onboarding/i.test(t.name) ? 'Onboarding' : /support/i.test(t.name) ? 'Support' : 'Consultation')
/** Fill in the settings a seeded or new event type does not carry yet. */
export const fullType = (t) => ({
  kind: KIND(t), limits: DEFAULT_LIMITS, questions: DEFAULT_QUESTIONS, prio: {}, followUp: /demo/i.test(t.name) ? 'Demo recap' : 'None',
  reminders: Object.fromEntries(REMINDERS.map(([id, , on]) => [id, on])), ...t,
})

export const typesStore = sharedStore('calendar-event-types', EVENT_TYPES.map(fullType))
export const useEventTypes = () => useStore(typesStore)[0]
export const getEventTypes = () => typesStore.get()

export const pollsStore = sharedStore('calendar-polls', POLLS)

export const availabilityStore = sharedStore('calendar-availability', {
  work: WEEKLY,
  weekend: WEEKLY.map((d, i) => ({ ...d, on: i >= 5, ranges: i >= 5 ? [['10:00', '14:00']] : [] })),
  zone: 'Asia/Dhaka (GMT+6)',
  overrides: OVERRIDES,
  calendars: { google: { blocks: false, show: true }, outlook: { blocks: true, show: true } },
  conflicts: true, target: 'Google Calendar', shiftOnly: true, blockLeave: true,
  // Out of office: { id, from, to ('YYYY-MM-DD'), redirect (a teammate's name or null), note }. Bookings for
  // those days go to the teammate (Cal.com "out of office with redirect"); without one the days are closed.
  ooo: [],
  // Preferred hours: slots inside them are marked "Preferred" on the booking page (SavvyCal ranked availability).
  preferred: { on: true, from: '10:00', to: '12:00' },
})
/** Out-of-office entry covering a date ('YYYY-MM-DD'), if any. */
export const oooOn = (avail, dateKey) => (avail.ooo ?? []).find((o) => o.from <= dateKey && dateKey <= o.to) ?? null

export const formsStore = sharedStore('calendar-routing-forms', ROUTING_FORMS)

export const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
