// SLA policies and business-hours schedules (Requests › SLA policies). Module-level so edits survive page changes
// and the request view shows the same policy settings (resolution metric, schedule, periodic update).
import { createStore, useStore } from '../settings/toast'
import { PRIORITIES } from './data'

/* Business-hours schedules with holidays (Zendesk "Schedules"). Times are GMT+6 (Dhaka). */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export { DAYS }
const SCHEDULES = [
  { id: 'support', name: 'Support hours', zone: 'Asia/Dhaka (GMT+6)',
    hours: { Mon: '09:00–22:00', Tue: '09:00–22:00', Wed: '09:00–22:00', Thu: '09:00–22:00', Fri: '09:00–22:00', Sat: '10:00–18:00', Sun: 'Closed' },
    holidays: [['Wed 16 Dec', 'Victory Day'], ['Fri 25 Dec', 'Christmas Day'], ['Fri 1 Jan', 'New Year’s Day']] },
  { id: 'store', name: 'Store hours', zone: 'Asia/Dhaka (GMT+6)',
    hours: { Mon: '09:00–17:00', Tue: '09:00–17:00', Wed: '09:00–17:00', Thu: '09:00–17:00', Fri: '09:00–17:00', Sat: 'Closed', Sun: 'Closed' },
    holidays: [['Wed 16 Dec', 'Victory Day'], ['Fri 25 Dec', 'Christmas Day']] },
]
export const CALENDAR = '24/7 (calendar hours)'
export const RESOLUTION_METRICS = ['Requester wait time', 'Agent work time', 'Total time']
export const UPDATE_EVERY = ['Off', 'Every 4h', 'Every 8h', 'Every day']

// `key` is the name requests match on (policyOf in ./data.js), so renaming a policy keeps its requests.
// schedule: a schedule id, or CALENDAR. metric: how "Resolution" is measured. update: periodic update target.
const POLICIES = [
  { id: 'vip', key: 'VIP & urgent', name: 'VIP & urgent', when: 'Contact tag is VIP, or priority is Urgent', schedule: CALENDAR, metric: 'Requester wait time', update: 'Every 4h', met: '96%', pausePending: true, pauseShift: false, warn: 'At 80% of target',
    targets: { Urgent: ['15m', '30m', '4h'], High: ['30m', '1h', '8h'], Normal: ['1h', '2h', '1d'], Low: ['2h', '4h', '2d'] } },
  { id: 'pay', key: 'Client – Acme Pay', name: 'Client – Acme Pay', when: 'Product is Acme Pay and contact tag is Client', schedule: 'support', metric: 'Requester wait time', update: 'Every day', met: '91%', pausePending: true, pauseShift: true, warn: 'At 80% of target',
    targets: { Urgent: ['30m', '1h', '8h'], High: ['1h', '2h', '1d'], Normal: ['4h', '8h', '3d'], Low: ['1d', '1d', '5d'] } },
  { id: 'crm', key: 'Client – Acme CRM', name: 'Client – Acme CRM', when: 'Product is Acme CRM and contact tag is Client or Partner', schedule: 'support', metric: 'Requester wait time', update: 'Every day', met: '93%', pausePending: true, pauseShift: true, warn: 'At 80% of target',
    targets: { Urgent: ['30m', '1h', '8h'], High: ['1h', '4h', '2d'], Normal: ['4h', '8h', '3d'], Low: ['1d', '1d', '5d'] } },
  { id: 'store', key: 'Client – Acme Store', name: 'Client – Acme Store', when: 'Product is Acme Store', schedule: 'store', metric: 'Total time', update: 'Off', met: '95%', pausePending: true, pauseShift: true, warn: 'At 80% of target',
    targets: { Urgent: ['1h', '2h', '1d'], High: ['2h', '4h', '2d'], Normal: ['4h', '8h', '3d'], Low: ['1d', '1d', '5d'] } },
  { id: 'trial', key: 'Trial & visitors', name: 'Trial & visitors', when: 'Contact tag is Trial user or Visitor / Lead', schedule: 'support', metric: 'Requester wait time', update: 'Off', met: '88%', pausePending: true, pauseShift: true, warn: 'At 80% of target',
    targets: { Urgent: ['1h', '2h', '1d'], High: ['4h', '8h', '2d'], Normal: ['8h', '1d', '5d'], Low: ['1d', '2d', '7d'] } },
]

export const slaStore = createStore({ policies: POLICIES, sel: 'pay', schedules: SCHEDULES })
export const useSla = () => useStore(slaStore)
export const newPolicyFields = () => ({ name: 'New policy', when: 'Describe when it applies: product, tag, priority or channel', schedule: 'support', metric: 'Requester wait time', update: 'Off', met: '—', pausePending: true, pauseShift: true, warn: 'At 80% of target',
  targets: Object.fromEntries(PRIORITIES.map((pr) => [pr, ['4h', '8h', '3d']])) })

/** The policy a request matches, by its key (policyOf in ./data.js). */
export const policyByKey = (key, s = slaStore.get()) => s.policies.find((p) => p.key === key || p.name === key)
export const scheduleName = (id, s = slaStore.get()) => (id === CALENDAR ? CALENDAR : s.schedules.find((x) => x.id === id)?.name ?? CALENDAR)
