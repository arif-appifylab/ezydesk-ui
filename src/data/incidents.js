// Live incident and status-page state, shared by Incidents (Active, History, On-call, Components, Maintenance),
// the request detail ("Incident INC-263"), Team › Who's on now, Handover and the chat widget banner.
// Plain data only (it is shared between tabs).
import { sharedStore, useStore } from './shared'
import { DEMO, span } from './clock'

export const STAGES = ['Investigating', 'Identified', 'Monitoring', 'Resolved']
export const SEVERITIES = ['SEV-1', 'SEV-2', 'SEV-3']
export const SEV_LABEL = { 'SEV-1': 'SEV-1 · Critical', 'SEV-2': 'SEV-2 · Major', 'SEV-3': 'SEV-3 · Minor' }
export const COMP_STATUS = ['Operational', 'Degraded performance', 'Partial outage', 'Major outage', 'Under maintenance']

// Status page components. `uptime` and `bad` (days out of the last 90 with trouble) are history; the live status is in `components`.
export const COMPONENTS = [
  { id: 'web', group: 'Acme CRM', name: 'Web app', uptime: '99.93', bad: [40, 69] },
  { id: 'mob', group: 'Acme CRM', name: 'Mobile app', uptime: '100.0', bad: [] },
  { id: 'rep', group: 'Acme CRM', name: 'Reports', uptime: '100.0', bad: [] },
  { id: 'widget', group: 'Acme CRM', name: 'Chat widget', uptime: '99.95', bad: [77] },
  { id: 'api', group: 'Acme Pay', name: 'Payments API', uptime: '99.98', bad: [60] },
  { id: 'chk', group: 'Acme Pay', name: 'Checkout', uptime: '99.98', bad: [60] },
  { id: 'hooks', group: 'Acme Pay', name: 'Webhooks', uptime: '99.92', bad: [89] },
  { id: 'notif', group: 'Shared', name: 'Email notifications', uptime: '99.90', bad: [50] },
]

// The on-call rotation is one 24-hour Engineering shift (Settings › Shifts, "On-call"): one person per day, Mon 16 – Sun 22 Nov.
export const ONCALL_DAYS = ['Mon 16', 'Tue 17', 'Wed 18', 'Thu 19', 'Fri 20', 'Sat 21', 'Sun 22']
export const ONCALL_ROTA = ['Kai Chen', 'Kai Chen', 'Lena Kraus', 'Lena Kraus', 'Lena Kraus', 'Lena Kraus', 'Lena Kraus']
export const ONCALL_PEOPLE = ['Kai Chen', 'Lena Kraus']
export const ESCALATION = 'Arif Sarkar'

export const incidentsStore = sharedStore('incidents', {
  // Ongoing and past incidents, newest first. `requests`: linked request ids. `card`: system-issue card. `component`: status page
  // component id. `startedMin`: minutes since midnight when it started today. `timeline`: { kind: alert | internal | public, who, at, stage?, text }.
  // Past incidents carry `dur`, `mins`, `review` (Done | Due | Not needed) and, when reviewed, `summary`, `steps`, `actions`, `reviewDoc`.
  incidents: [
    { id: 'INC-263', title: 'Webhook delivery delays', sev: 'SEV-2', product: 'Acme Pay', stage: 'Identified', started: 'Today 09:01', startedMin: 541, resolvedAt: null,
      lead: 'Kai Chen', comms: 'Rafi Hasan', component: 'hooks', comps: 'Webhooks', card: 'WEB-232', requests: [1036, 1044], affected: 12, runbook: 'Queue backlog',
      ack: { by: 'Kai Chen', at: '09:04' }, people: { scribe: 'Lena Kraus' }, fields: { cause: 'Deploy', detected: 'Monitor' },
      message: 'We found the cause and are rolling out a fix. Delayed webhooks will be re-sent automatically.',
      timeline: [
        { kind: 'alert', who: 'Sentry', at: '09:01', text: 'webhook-worker queue latency above 5 min. Linked to system-issue card WEB-232 on the Web App board.' },
        { kind: 'internal', who: 'EzyDesk', at: '09:02', text: 'Kai Chen paged as on-call. Slack channel #inc-263 created. Responders invited: Kai Chen, Rafi Hasan, Lena Kraus.' },
        { kind: 'internal', who: 'EzyDesk', at: '09:02', text: 'Alert posted to #incidents on Discord. Updates go in a thread under it.' },
        { kind: 'internal', who: 'Kai Chen', at: '09:04', text: 'Acknowledged the page.' },
        { kind: 'public', who: 'Rafi Hasan', at: '09:10', stage: 'Investigating', text: 'Some webhook deliveries from Acme Pay are delayed. Payments are processed normally. We are looking into it.' },
        { kind: 'internal', who: 'Kai Chen', at: '09:25', text: 'Runbook "Queue backlog" attached from Team Docs. Retry worker stuck after the 08:55 deploy.' },
        { kind: 'public', who: 'Kai Chen', at: '10:40', stage: 'Identified', text: 'We found the cause and are rolling out a fix. Delayed webhooks will be re-sent automatically.' },
      ] },
    { id: 'INC-258', title: 'Chat widget failed to load in Safari', sev: 'SEV-2', product: 'Acme CRM', stage: 'Resolved', started: 'Thu 5 Nov 14:20', resolvedAt: 'Thu 5 Nov 15:25', dur: '1h 05m', mins: 65,
      lead: 'Lena Kraus', comms: 'Rafi Hasan', component: 'widget', comps: 'Chat widget', requests: [], affected: 23, review: 'Done', reviewDoc: 'Post-incident review · 5 Nov',
      summary: 'A widget release used a script feature that Safari 17 blocks, so the chat widget did not load for Safari visitors. A workaround went out after 30 minutes and the release was rolled back.',
      steps: ['14:20 Spike detected: widget load errors from Safari visitors', '14:24 System-issue card created on Web App, on-call paged', '14:50 Workaround posted to the status page', '15:25 Release rolled back, widget loading again'],
      actions: [{ text: 'Add Safari to the widget smoke tests', done: true }, { text: 'Alert on widget load errors per browser', done: true }, { text: 'Fix widget overlap with the cookie banner on mobile Safari', card: 'WEB-258' }] },
    { id: 'INC-254', title: 'Slow search in Acme CRM', sev: 'SEV-3', product: 'Acme CRM', stage: 'Resolved', started: 'Wed 28 Oct 10:12', resolvedAt: 'Wed 28 Oct 10:54', dur: '42m', mins: 42,
      lead: 'Kai Chen', comms: 'Rafi Hasan', component: 'web', comps: 'Web app', requests: [], affected: 4, review: 'Not needed' },
    { id: 'INC-251', title: 'Payments API returning 500s', sev: 'SEV-1', product: 'Acme Pay', stage: 'Resolved', started: 'Mon 19 Oct 02:47', resolvedAt: 'Mon 19 Oct 03:15', dur: '28m', mins: 28,
      lead: 'Kai Chen', comms: 'Mina Roy', component: 'api', comps: 'Payments API, Checkout', requests: [], affected: 41, review: 'Done',
      summary: 'A batch payout run used up the database connection pool, so the Payments API answered with 500s. On-call raised the pool limit and restarted the API.',
      steps: ['02:47 UptimeRobot: api.acmepay.io returning 500', '02:49 On-call paged, status page set to Major outage', '03:05 Connection pool limit raised, API restarted', '03:15 Error rate back to normal, incident resolved'],
      actions: [{ text: 'Alert when the connection pool is 80% full', done: true }, { text: 'Move batch payouts to the off-peak queue', done: true }] },
    { id: 'INC-247', title: 'Delayed email notifications', sev: 'SEV-3', product: 'Shared', stage: 'Resolved', started: 'Fri 9 Oct 16:30', resolvedAt: 'Fri 9 Oct 18:40', dur: '2h 10m', mins: 130,
      lead: 'Lena Kraus', comms: 'Tanvir Ahmed', component: 'notif', comps: 'Email notifications', requests: [], affected: 6, review: 'Due' },
    { id: 'INC-242', title: 'Login loop after SSO change', sev: 'SEV-2', product: 'Acme CRM', stage: 'Resolved', started: 'Tue 29 Sep 09:15', resolvedAt: 'Tue 29 Sep 10:10', dur: '55m', mins: 55,
      lead: 'Lena Kraus', comms: 'Rafi Hasan', component: 'web', comps: 'Web app', requests: [], affected: 17, review: 'Done',
      summary: 'An SSO setting change sent some users into a login loop because old session cookies were still accepted. The change was rolled back and shipped again with a token refresh.',
      steps: ['09:15 First reports of a login loop in chat', '09:20 System-issue card created on Web App, on-call paged', '09:40 SSO change rolled back', '10:10 Sessions refreshed, incident resolved'],
      actions: [{ text: 'Refactor auth service token refresh', card: 'WEB-240' }, { text: 'Remove legacy session cookies', card: 'WEB-252' }] },
  ],
  // Status page components that are not "Operational": { [component id]: status }.
  components: { hooks: 'Degraded performance' },
  // The component list itself (rename, add, remove on the Components page).
  comps: COMPONENTS,
  // Monitoring alerts of the last 24 hours. `linked`: incident id.
  alerts: [
    { id: 'a4', src: 'Datadog', text: 'Reports DB replica lag above 30 s', at: '10:22', component: 'rep' },
    { id: 'a2', src: 'Spike detection', text: '12 conversations mention "webhook" in 20 min (Acme Pay)', at: '09:03', linked: 'INC-263' },
    { id: 'a1', src: 'Sentry', text: 'webhook-worker: queue latency above 5 min', at: '09:01', linked: 'INC-263' },
    { id: 'a3', src: 'UptimeRobot', text: 'api.acmepay.io returned 502 for 40 s', at: '07:48', resolved: true },
  ],
  // Planned maintenance. Times are in the workspace timezone (GMT+6), like every other time on the status page. `comps`: component ids.
  maintenance: [
    { id: 'm1', title: 'Acme Pay database upgrade', date: '2026-11-21', from: '02:00', to: '03:00', comps: ['api', 'chk'], status: 'Scheduled', by: 'Kai Chen',
      message: 'We will upgrade the Acme Pay database. Payments and checkout may be unavailable for a few minutes.', notify: true, banner: true, auto: true },
    { id: 'm2', title: 'Search index rebuild', date: '2026-12-01', from: '22:00', to: '23:30', comps: ['web'], status: 'Scheduled', by: 'Lena Kraus',
      message: 'Search in Acme CRM may be slower while the index is rebuilt.', notify: true, banner: false, auto: false },
    { id: 'm3', title: 'Email provider migration', date: '2026-11-08', from: '01:00', to: '02:10', comps: ['notif'], status: 'Completed', by: 'Kai Chen', message: '', notify: true, banner: false, auto: true },
    { id: 'm4', title: 'Chat widget CDN switch', date: '2026-10-24', from: '03:00', to: '03:20', comps: ['widget'], status: 'Completed', by: 'Lena Kraus', message: '', notify: true, banner: true, auto: true },
  ],
  // On-call: day overrides ({ id, day: index into ONCALL_DAYS, who, why }), the SEV-1 rule and the escalation policy (PagerDuty):
  // ordered steps, each `after` N minutes without an acknowledgement, to `target` ('primary' | 'secondary' | a person's name), and
  // `repeat`: how many more times the whole policy runs when nobody acknowledges.
  oncall: {
    overrides: [], sev1Both: true,
    policy: {
      repeat: 1,
      steps: [
        { id: 'e1', after: 0, target: 'primary', how: ['Push', 'SMS'] },
        { id: 'e2', after: 5, target: 'secondary', how: ['Push', 'SMS', 'Voice call'] },
        { id: 'e3', after: 15, target: ESCALATION, how: ['Push', 'Voice call'] },
      ],
    },
  },
  // Incident roles (incident.io). Lead is required; the others are optional. The holders live on each incident:
  // `lead` and `comms` as fields of their own (other pages read them), any other role in `people[roleId]`.
  roles: [
    { id: 'lead', name: 'Incident lead', desc: 'Runs the response and decides', required: true },
    { id: 'comms', name: 'Comms', desc: 'Writes status updates and replies to customers' },
    { id: 'scribe', name: 'Scribe', desc: 'Keeps the timeline for the review' },
  ],
  // Custom fields on every incident; values live in `fields[fieldId]` on the incident.
  fields: [
    { id: 'cause', name: 'Cause', options: ['Deploy', 'Config change', 'Third party', 'Capacity', 'Not known yet'] },
    { id: 'detected', name: 'Detected by', options: ['Monitor', 'Spike detection', 'Customer reports', 'Team member'] },
  ],
  // Status update templates (Statuspage). {component} and {product} are filled in from the incident.
  templates: [
    { id: 'tp1', stage: 'Investigating', name: 'Looking into it', text: 'We are looking into reports of problems with {component} in {product}. We will post an update within 30 minutes.' },
    { id: 'tp2', stage: 'Identified', name: 'Cause found', text: 'We found the cause of the problems with {component} and are working on a fix.' },
    { id: 'tp3', stage: 'Monitoring', name: 'Fix rolled out', text: 'A fix for {component} is live. We are watching closely to make sure everything stays normal.' },
    { id: 'tp4', stage: 'Resolved', name: 'All clear', text: '{component} is working normally again. Thank you for your patience.' },
  ],
  // What happens when a monitor reports something down (Better Stack), and spike detection (Intercom Fin real-time incident detection).
  alerting: {
    autoDeclare: true, sev: 'SEV-2', page: true, voice: true, outage: true, firstUpdate: true,
    spike: { on: true, count: 10, mins: 20, products: ['Acme CRM', 'Acme Pay', 'Acme Store'] },
  },
  // Status page subscribers. `total` counts every subscriber; `list` holds the most recent ones. `comps`: 'all' or component ids.
  subscribers: {
    total: 1284, componentPick: true,
    list: [
      { id: 'sb1', email: 'yuki@tanaka.jp', comps: ['hooks', 'api'], via: 'Email', since: 'Today 09:12' },
      { id: 'sb2', email: 'sam@northwind.io', comps: ['api', 'chk', 'hooks'], via: 'Email', since: 'Mon 16 Nov' },
      { id: 'sb3', email: 'ops@rossilabs.it', comps: 'all', via: 'Email', since: 'Fri 13 Nov' },
      { id: 'sb4', email: 'priya@kitehq.com', comps: ['web', 'rep'], via: 'Email', since: 'Thu 12 Nov' },
      { id: 'sb5', email: '+44 7700 900123', comps: ['chk'], via: 'SMS', since: 'Tue 10 Nov' },
      { id: 'sb6', email: 'john@carterco.com', comps: 'all', via: 'Email', since: 'Mon 9 Nov' },
      { id: 'sb7', email: 'it@hoshi.co.jp', comps: ['web', 'mob'], via: 'Email', since: 'Wed 4 Nov' },
      { id: 'sb8', email: 'https://hooks.carterco.com/status', comps: 'all', via: 'Webhook', since: 'Mon 2 Nov' },
    ],
  },
})
export const useIncidentState = () => useStore(incidentsStore)[0]
export const getIncidents = () => incidentsStore.get().incidents
export const findIncident = (id) => getIncidents().find((i) => i.id === id)
export const isOpen = (i) => !!i && i.stage !== 'Resolved'
export const openIncidents = (state = incidentsStore.get()) => state.incidents.filter(isOpen)
export const incidentHref = (id) => (isOpen(findIncident(id)) ? `/incidents/active?incident=${id}` : `/incidents/history?incident=${id}`)
/** "1h 39m": how long an incident has run (open) or ran (resolved). */
export const incidentDuration = (i) => i.dur ?? (i.startedMin != null ? span(Math.max(1, DEMO.minutes - i.startedMin)) : '—')
export const nextIncidentId = () => `INC-${Math.max(...getIncidents().map((i) => Number(i.id.split('-')[1]) || 0)) + 1}`

export const patchIncident = (id, patch) => incidentsStore.set((s) => ({ ...s, incidents: s.incidents.map((i) => (i.id === id ? { ...i, ...patch } : i)) }))
export const addIncident = (incident) => incidentsStore.set((s) => ({ ...s, incidents: [{ timeline: [], requests: [], ...incident }, ...s.incidents] }))
/** Add one or more lines to an incident's timeline. */
export const addTimeline = (id, ...entries) => incidentsStore.set((s) => ({
  ...s, incidents: s.incidents.map((i) => (i.id === id ? { ...i, timeline: [...(i.timeline ?? []), ...entries.map((e) => ({ at: DEMO.time, ...e }))] } : i)),
}))
/** status 'Operational' clears the entry. */
export const setComponentStatus = (compId, status) => incidentsStore.set((s) => {
  const components = { ...s.components }
  if (status === 'Operational') delete components[compId]; else components[compId] = status
  return { ...s, components }
})
/**
 * A public status update: sets the stage, adds it to the timeline (the status page shows public lines) and, when `banner` is on,
 * replaces the message the chat widget banner shows. The first update of a new incident marks its component as degraded.
 */
export function postUpdate(id, { stage, text, who = 'Rafi Hasan', banner = true }) {
  const inc = findIncident(id)
  if (!inc) return
  addTimeline(id, { kind: 'public', who, stage, text })
  patchIncident(id, { stage, ...(banner ? { message: text } : {}) })
  if (inc.component && !incidentsStore.get().components[inc.component]) setComponentStatus(inc.component, 'Degraded performance')
}
/** Mark resolved and put its component back to Operational. Callers update linked requests themselves. */
export function resolveIncident(id, at = DEMO.time, text) {
  const inc = findIncident(id)
  if (!inc) return
  if (text) addTimeline(id, { kind: 'public', who: 'Rafi Hasan', at, stage: 'Resolved', text })
  const mins = inc.startedMin != null ? Math.max(1, DEMO.minutes - inc.startedMin) : inc.mins
  patchIncident(id, { stage: 'Resolved', resolvedAt: at, mins, dur: mins != null ? span(mins) : inc.dur, review: inc.review ?? (inc.sev === 'SEV-3' ? 'Not needed' : 'Due'), resolvedToday: true })
  // Another open incident on the same component keeps it degraded.
  if (inc.component && !openIncidents().some((i) => i.component === inc.component)) setComponentStatus(inc.component, 'Operational')
}
/** Put an incident resolved today back on the Active page. Linked requests are left as they are. */
export function reopenIncident(id) {
  const inc = findIncident(id)
  if (!inc) return
  patchIncident(id, { stage: 'Monitoring', resolvedAt: null, dur: undefined, mins: undefined, review: undefined, resolvedToday: false })
  addTimeline(id, { kind: 'internal', who: 'Rafi Hasan', text: 'Incident reopened.' })
  if (inc.component) setComponentStatus(inc.component, 'Degraded performance')
}
/** The line a customer-facing banner shows (chat widget, portal), or null when all is well. */
export function statusBanner(state = incidentsStore.get()) {
  const inc = openIncidents(state).find((i) => i.message)
  return inc ? { id: inc.id, title: inc.title, text: inc.message, product: inc.product } : null
}

/** Record who acknowledged the page. Escalation stops once someone acknowledges. */
export function acknowledgeIncident(id, who = 'Rafi Hasan') {
  patchIncident(id, { ack: { by: who, at: DEMO.time } })
  addTimeline(id, { kind: 'internal', who, text: 'Acknowledged the page. Escalation stopped.' })
}
/** Who holds a role on an incident. */
export const roleHolder = (inc, roleId) => (roleId === 'lead' || roleId === 'comms' ? inc[roleId] : inc.people?.[roleId]) ?? null
export function setRole(id, roleId, name) {
  const inc = findIncident(id)
  if (!inc) return
  if (roleId === 'lead' || roleId === 'comms') patchIncident(id, { [roleId]: name || null })
  else patchIncident(id, { people: { ...(inc.people ?? {}), [roleId]: name || undefined } })
}
export const setIncidentField = (id, fieldId, value) => {
  const inc = findIncident(id)
  if (inc) patchIncident(id, { fields: { ...(inc.fields ?? {}), [fieldId]: value || undefined } })
}
/** Fill a status update template from the incident. */
export const fillTemplate = (text, inc, state = incidentsStore.get()) => text
  .replaceAll('{component}', inc.component ? componentName(inc.component, state) : inc.comps ?? 'our service')
  .replaceAll('{product}', inc.product ?? '')
/** Change one part of the incident settings (roles, fields, templates, alerting). */
export const setIncidentSettings = (key, value) => incidentsStore.set((s) => ({ ...s, [key]: typeof value === 'function' ? value(s[key]) : value }))

/* ---------- post-incident action items (incident.io follow-ups) ---------- */
export function addActionItem(id, text) {
  const inc = findIncident(id)
  if (inc) patchIncident(id, { actions: [...(inc.actions ?? []), { text }] })
}
export function linkActionCard(id, index, card) {
  const inc = findIncident(id)
  if (inc) patchIncident(id, { actions: inc.actions.map((a, i) => (i === index ? { ...a, card } : a)) })
}

/* ---------- subscribers ---------- */
export function addSubscribers(rows) {
  const at = 'Today 10:40'
  incidentsStore.set((s) => {
    const known = new Set(s.subscribers.list.map((x) => x.email.toLowerCase()))
    const fresh = rows.filter((r) => r.email && !known.has(r.email.toLowerCase())).map((r, i) => ({ id: `sb${Date.now()}${i}`, via: 'Email', comps: 'all', since: at, ...r }))
    return { ...s, subscribers: { ...s.subscribers, total: s.subscribers.total + fresh.length, list: [...fresh, ...s.subscribers.list] } }
  })
}
export const removeSubscriber = (subId) => incidentsStore.set((s) => ({
  ...s, subscribers: { ...s.subscribers, total: s.subscribers.total - 1, list: s.subscribers.list.filter((x) => x.id !== subId) },
}))
export const patchSubscribers = (patch) => incidentsStore.set((s) => ({ ...s, subscribers: { ...s.subscribers, ...patch } }))
/** Subscribers told about an update to a component: everyone on 'all' plus those who picked it (sample list only; the total is shown separately). */
export const subscribersFor = (compId, state = incidentsStore.get()) => state.subscribers.list.filter((x) => x.comps === 'all' || x.comps.includes(compId))

/* ---------- components ---------- */
/** The component list with its live status: [{ id, group, name, uptime, bad, status }].
 *  A maintenance window in progress that sets components automatically shows them as Under maintenance (unless an incident is worse). */
export const componentsOf = (state = incidentsStore.get()) => {
  const maint = new Set(state.maintenance.filter((m) => m.auto && maintenanceStage(m) === 'In progress').flatMap((m) => m.comps))
  return state.comps.map((c) => ({ ...c, status: state.components[c.id] ?? (maint.has(c.id) ? 'Under maintenance' : 'Operational') }))
}
export const componentName = (id, state = incidentsStore.get()) => state.comps.find((c) => c.id === id)?.name ?? id
export const addComponent = ({ name, group }) => incidentsStore.set((s) => ({ ...s, comps: [...s.comps, { id: `c${Date.now()}`, group, name, uptime: null, bad: [], fresh: true }] }))
export const patchComponent = (id, patch) => incidentsStore.set((s) => ({ ...s, comps: s.comps.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
/** Move a component up (-1) or down (+1) within its group. */
export const moveComponent = (id, dir) => incidentsStore.set((s) => {
  const c = s.comps.find((x) => x.id === id)
  const same = s.comps.filter((x) => x.group === c.group)
  const other = same[same.indexOf(c) + dir]
  if (!other) return s
  return { ...s, comps: s.comps.map((x) => (x.id === id ? other : x.id === other.id ? c : x)) }
})
export const removeComponent = (id) => incidentsStore.set((s) => {
  const components = { ...s.components }
  delete components[id]
  return { ...s, components, comps: s.comps.filter((c) => c.id !== id) }
})

/* ---------- maintenance ---------- */
/** "Sat 21 Nov · 02:00–03:00 GMT+6" */
export function maintenanceWhen(m) {
  const d = new Date(`${m.date}T00:00`)
  const day = isNaN(d) ? m.date : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
  return `${day} · ${m.from}–${m.to} GMT+6`
}
export const addMaintenance = (m) => incidentsStore.set((s) => ({ ...s, maintenance: [{ id: `m${Date.now()}`, status: 'Scheduled', by: 'Rafi Hasan', ...m }, ...s.maintenance] }))
export const patchMaintenance = (id, patch) => incidentsStore.set((s) => ({ ...s, maintenance: s.maintenance.map((m) => (m.id === id ? { ...m, ...patch } : m)) }))
export const removeMaintenance = (id) => incidentsStore.set((s) => ({ ...s, maintenance: s.maintenance.filter((m) => m.id !== id) }))
/**
 * Where a window is now: Scheduled → In progress → Completed (Statuspage). Windows set to run automatically move with the clock;
 * the others move when someone starts or completes them.
 */
export function maintenanceStage(m) {
  if (m.status === 'Completed' || m.status === 'In progress') return m.status
  if (!m.auto) return 'Scheduled'
  const today = DEMO.dateKey
  if (m.date < today || (m.date === today && m.to <= DEMO.time)) return 'Completed'
  if (m.date === today && m.from <= DEMO.time) return 'In progress'
  return 'Scheduled'
}
/** Who is told when: { scheduled, before, start, end } (older windows only have `notify`). */
export const maintenanceNotify = (m) => m.notifyAt ?? { scheduled: !!m.notify, before: !!m.notify, start: false, end: !!m.notify }
export const upcomingMaintenance = (state = incidentsStore.get()) => state.maintenance.filter((m) => maintenanceStage(m) !== 'Completed').sort((a, b) => a.date.localeCompare(b.date))
/** The next planned maintenance that asks for a chat widget banner, or null: { id, title, when, text, components }. */
export function maintenanceBanner(state = incidentsStore.get()) {
  const m = upcomingMaintenance(state).find((x) => x.banner)
  return m ? { id: m.id, title: m.title, when: maintenanceWhen(m), text: m.message, components: m.comps.map((c) => componentName(c, state)) } : null
}

/* ---------- on-call ---------- */
/** Who is on call on a day of the demo week (0 = Mon 16 Nov), overrides applied. */
export function onCallOn(day, state = incidentsStore.get()) {
  return state.oncall.overrides.find((o) => o.day === day)?.who ?? ONCALL_ROTA[day]
}
/** Today: { primary, secondary, escalation }. Secondary is the other engineer in the rotation. */
export function onCallNow(state = incidentsStore.get()) {
  const primary = onCallOn(DEMO.dayIndex, state)
  return { primary, secondary: ONCALL_PEOPLE.find((p) => p !== primary) ?? null, escalation: ESCALATION }
}
export const setOnCall = (patch) => incidentsStore.set((s) => ({ ...s, oncall: { ...s.oncall, ...(typeof patch === 'function' ? patch(s.oncall) : patch) } }))
