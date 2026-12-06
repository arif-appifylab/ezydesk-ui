// The one status page / incident store of the super admin.
// Read and written by: Announcements > EzyDesk status page, System health > Services and Incidents, Channel providers.
// An incident declared anywhere shows everywhere at once, and component levels are the same on every page.
//
//   statusStore, useStatus() -> { components: [{ id, name, level, up, bars, note? }], incidents: [...], maintenance: [...] }
//     level: 'operational' | 'degraded' | 'partial' | 'major' | 'maintenance'   (LEVELS, levelLabel, levelTone)
//   incident: { id, title, severity, status, components, source, startedAt, by, updates: [{ at, status, message, by }], resolvedAt?, duration?, affected?, orgs? }
//     severity: 'minor' | 'major' | 'critical' · status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
//     components: component NAMES (display ready) · updates: newest first · source: 'health' | 'status' | 'channels:meta' ...
//   declareIncident({ title, severity, components, message, source, status?, level? }) -> the new incident (INC-59, INC-60 ...)
//     components: names or ids (loose names such as 'Instagram' or 'Twilio SMS' are matched too). Sets them to degraded
//     (minor), partial outage (major) or major outage (critical), adds the first timeline entry and writes the audit log.
//   postIncidentUpdate(id, { status, message }) -> the incident (status 'resolved' resolves it)
//   resolveIncident(id, message) -> the incident; its components return to operational when no other open incident affects them
//   setComponentLevel(idOrName, level, reason), scheduleMaintenance({ title, components, window }), cancelMaintenance(id), restoreMaintenance(row)
//   helpers: findComponent(idOrName), isOpen(incident), openIncidents(list?), overallStatus(components?), sourceLabel(source), incidentHref(id)
//
//   Subscriptions (Statuspage pattern): each component has `subs`, the people who subscribed to it on status.ezydesk.app.
//     subscribersFor(componentNames) -> how many people at most an update on those components emails.
//     declareIncident / postIncidentUpdate / resolveIncident take `notify` (default true); each update keeps `notified` (0 = not emailed).
//   Templates: INCIDENT_TEMPLATES [{ id, name, title, severity, components, message }] prefill the declare dialog.
//   Postmortems: incident.postmortem = { status: 'draft' | 'published', impact, cause, fix, followUps, by, at }
//     savePostmortem(id, fields) keeps a draft · publishPostmortem(id, fields, notify) puts it on the status page under the incident.
//     needsPostmortem(incident): resolved major or critical incident without a published postmortem.
import { DEMO } from '../../../../data/clock'
import { createStore, useStore } from '../../../../pages/settings/toast'
import { STAFF_ME } from '../../data'
import { logAudit, nowLabel } from '../../store'

export const LEVELS = [
  { id: 'operational', label: 'Operational', tone: 'ok' },
  { id: 'degraded', label: 'Degraded performance', tone: 'warn' },
  { id: 'partial', label: 'Partial outage', tone: 'warn' },
  { id: 'major', label: 'Major outage', tone: 'bad' },
  { id: 'maintenance', label: 'Under maintenance', tone: 'info' },
]
const level = (id) => LEVELS.find((l) => l.id === id) ?? LEVELS[0]
export const levelLabel = (id) => level(id).label
export const levelTone = (id) => level(id).tone
const SEVERITY_LEVEL = { minor: 'degraded', major: 'partial', critical: 'major' }
export const SEVERITIES = [{ value: 'minor', label: 'Minor' }, { value: 'major', label: 'Major' }, { value: 'critical', label: 'Critical' }]
export const INCIDENT_STATUSES = ['investigating', 'identified', 'monitoring', 'resolved']
export const statusTone = (s) => ({ investigating: 'bad', identified: 'warn', monitoring: 'info', resolved: 'ok' }[s])
export const severityTone = (s) => ({ minor: 'warn', major: 'bad', critical: 'bad' }[s])

// bars: days (0 = 90 days ago, 89 = today) with a degraded (warn) or down (bad) period, for the 90-day uptime strip.
const COMPONENTS = [
  { id: 'app', subs: 1240, name: 'Web app & inbox', level: 'operational', up: '99.98%', bars: { warn: [84], bad: [75] } },
  { id: 'widget', subs: 610, name: 'Chat widget', level: 'operational', up: '99.99%', bars: { warn: [12] } },
  { id: 'email', subs: 880, name: 'Email sending & receiving', level: 'operational', up: '99.97%', bars: { warn: [53] } },
  { id: 'social', subs: 940, name: 'Messenger & Instagram', level: 'degraded', up: '99.81%', bars: { warn: [40, 89] } },
  { id: 'wa', subs: 1020, name: 'WhatsApp', level: 'operational', up: '99.97%', bars: {} },
  { id: 'sms', subs: 360, name: 'SMS, Telegram & Viber', level: 'operational', up: '99.93%', bars: { warn: [61] } },
  { id: 'pay', subs: 520, name: 'Payment links', level: 'degraded', up: '99.96%', bars: { warn: [89] }, note: 'SSLCommerz IPN callbacks are delayed since about 10:00. Payments go through; the paid status shows late.' },
  { id: 'mcp', subs: 290, name: 'MCP server & AI agents', level: 'operational', up: '99.95%', bars: { warn: [72, 73] } },
  { id: 'api', subs: 450, name: 'API & webhooks', level: 'operational', up: '99.99%', bars: {} },
]

const INCIDENTS = [
  { id: 'INC-58', title: 'Instagram and Messenger messages delayed', severity: 'minor', status: 'monitoring', components: ['Messenger & Instagram'], source: 'health',
    startedAt: 'Today 08:41', by: 'Nadia Karim', affected: 38, orgs: ['daraz-mart', 'shikho', 'hoshi', 'acme'],
    updates: [
      { at: 'Today 09:58', status: 'monitoring', by: 'Nadia Karim', message: 'We turned off batched processing of Meta webhooks. Messages now arrive about 4 minutes late and the delay is falling. No messages are lost.' },
      { at: 'Today 08:52', status: 'identified', by: 'Tom Becker', message: 'Webhooks from Meta for Messenger and Instagram are reaching us late and pile up in our inbound queue. WhatsApp is not affected.' },
      { at: 'Today 08:41', status: 'investigating', by: 'Nadia Karim', message: 'We are looking into delayed Instagram and Messenger messages for some workspaces.' },
    ] },
  { id: 'INC-57', title: 'Help center search returned no results', severity: 'minor', status: 'resolved', components: ['Web app & inbox'], source: 'health',
    startedAt: '12 Nov 14:10', resolvedAt: '12 Nov 14:48', duration: '38 min', by: 'Tom Becker', affected: 3, orgs: ['acme', 'rossi', 'shikho'],
    updates: [
      { at: '12 Nov 14:48', status: 'resolved', by: 'Tom Becker', message: 'Search index rebuilt. All help centers return results again.' },
      { at: '12 Nov 14:10', status: 'investigating', by: 'Tom Becker', message: 'Help center search is returning empty results for some workspaces.' },
    ] },
  { id: 'INC-55', title: 'Inbox reconnecting for agents in Asia', severity: 'major', status: 'resolved', components: ['Web app & inbox'], source: 'health',
    startedAt: '3 Nov 02:20', resolvedAt: '3 Nov 03:32', duration: '1 h 12 min', by: 'Nadia Karim', affected: 2, orgs: ['hoshi', 'kite'],
    updates: [
      { at: '3 Nov 03:32', status: 'resolved', by: 'Nadia Karim', message: 'Load balancer in Singapore replaced. Connections are stable.' },
      { at: '3 Nov 02:20', status: 'investigating', by: 'Nadia Karim', message: 'Agents in Asia see the inbox reconnecting.' },
    ] },
]

// INC-55 was a major incident, so it has a published postmortem.
INCIDENTS[2].postmortem = {
  status: 'published', by: 'Nadia Karim', at: '4 Nov 11:20',
  impact: 'For 72 minutes, agents in Asia saw the inbox reconnect every few seconds. No messages were lost; replies were delayed.',
  cause: 'A load balancer in our Singapore region failed its health checks but stayed in rotation, so websocket connections kept dropping.',
  fix: 'We took the load balancer out of rotation and replaced it. Connections were stable from 03:32.',
  followUps: 'Health checks now remove a failing load balancer within 30 seconds. We added an alert on reconnect rates per region.',
}

/** Starting points for the declare dialog (Statuspage incident templates). Wording is public. */
export const INCIDENT_TEMPLATES = [
  { id: 't-meta', name: 'Meta messages delayed', title: 'Instagram and Messenger messages delayed', severity: 'minor', components: ['Messenger & Instagram'], message: 'Messages from Instagram and Messenger are reaching some workspaces late. We are looking into it with Meta. No messages are lost.' },
  { id: 't-wa', name: 'WhatsApp messages delayed', title: 'WhatsApp messages delayed', severity: 'minor', components: ['WhatsApp'], message: 'WhatsApp messages are arriving late for some workspaces. We are looking into it. No messages are lost.' },
  { id: 't-email', name: 'Email sending delayed', title: 'Outgoing email delayed', severity: 'minor', components: ['Email sending & receiving'], message: 'Emails sent from EzyDesk are leaving late for some workspaces. Incoming email is not affected.' },
  { id: 't-inbox', name: 'Inbox not loading', title: 'Inbox not loading for some workspaces', severity: 'major', components: ['Web app & inbox'], message: 'Some agents cannot load the inbox. We are investigating. The chat widget keeps taking new chats.' },
  { id: 't-pay', name: 'Payment status delayed', title: 'Payment link status delayed', severity: 'minor', components: ['Payment links'], message: 'Payments go through, but paid payment links show as paid late. We are working with the gateway.' },
  { id: 't-mcp', name: 'AI agents and MCP errors', title: 'AI agents and MCP tools failing', severity: 'minor', components: ['MCP server & AI agents'], message: 'Some AI agent replies and MCP tool calls are failing. Conversations stay with people until this is fixed.' },
]

const MAINTENANCE = [
  { id: 'm1', title: 'Email infrastructure upgrade', components: ['Email sending & receiving'], window: '23 Nov 2026, 02:00 to 02:30 UTC', status: 'Scheduled' },
]

export const statusStore = createStore({ components: COMPONENTS, incidents: INCIDENTS, maintenance: MAINTENANCE })
export const useStatus = () => useStore(statusStore)[0]

/* ---------- lookups ---------- */
// Loose names other pages may pass ('Instagram', 'Meta webhooks', 'Twilio SMS', 'SSLCommerz' ...), most specific first.
const ALIASES = [
  ['wa', /\bwhatsapp\b/i],
  ['social', /\b(messenger|instagram|facebook|meta|social)\b/i],
  ['sms', /\b(sms|telegram|viber|twilio)\b/i],
  ['email', /\b(e-?mail|ses)\b/i],
  ['widget', /\b(widget|cdn)\b/i],
  ['pay', /\b(payments?|gateways?|stripe|sslcommerz|shurjopay|bkash|nagad)\b/i],
  ['mcp', /\b(mcp|ai agents?)\b/i],
  ['api', /\b(api|webhooks?)\b/i],
  ['app', /\b(web app|inbox|realtime|help center)\b/i],
]
/** Component by id, exact name or a loose name. */
export function findComponent(ref, components = statusStore.get().components) {
  const key = String(typeof ref === 'string' ? ref : ref?.id ?? ref?.name ?? '').trim()
  if (!key) return undefined
  const low = key.toLowerCase()
  return components.find((c) => c.id === key)
    ?? components.find((c) => c.name.toLowerCase() === low)
    ?? components.find((c) => c.id === ALIASES.find(([, re]) => re.test(key))?.[0])
}
const namesOf = (refs = []) => [...new Set((Array.isArray(refs) ? refs : [refs]).filter(Boolean).map((r) => findComponent(r)?.name ?? String(typeof r === 'string' ? r : r?.name ?? r?.id)))]

export const isOpen = (i) => i.status !== 'resolved'
export const openIncidents = (list = statusStore.get().incidents) => list.filter(isOpen)
/** Headline of the status page: { tone: 'ok' | 'warn' | 'bad', label }. */
export function overallStatus(components = statusStore.get().components) {
  if (components.some((c) => c.level === 'major')) return { tone: 'bad', label: 'Major outage' }
  if (components.some((c) => c.level === 'partial')) return { tone: 'warn', label: 'Partial outage' }
  if (components.some((c) => c.level === 'degraded')) return { tone: 'warn', label: 'Some systems degraded' }
  return { tone: 'ok', label: 'All systems operational' }
}
/** People emailed at most by an update on these components (someone who follows two of them gets one email). */
export function subscribersFor(names = [], components = statusStore.get().components) {
  return components.filter((c) => names.includes(c.name)).reduce((n, c) => n + (c.subs ?? 0), 0)
}
export const needsPostmortem = (i) => i.status === 'resolved' && (i.severity === 'major' || i.severity === 'critical') && i.postmortem?.status !== 'published'
export const sourceLabel = (source = '') => (source.startsWith('channels') ? 'Channel providers' : source === 'health' ? 'System health' : 'Status page')
export const incidentHref = (id) => `/health/incidents?incident=${id}`

const setLevels = (components, names, lv) => components.map((c) => (names.includes(c.name) ? { ...c, level: lv } : c))
const patchIncident = (id, fn) => statusStore.set((s) => ({ ...s, incidents: s.incidents.map((i) => (i.id === id ? fn(i) : i)) }))
const find = (id) => statusStore.get().incidents.find((i) => i.id === id)

/* "Today 08:41" -> minutes since it started, for the duration of an incident resolved now. */
function durationSince(startedAt) {
  const m = /^Today (\d{1,2}):(\d{2})$/.exec(startedAt ?? '')
  if (!m) return undefined
  const mins = Math.max(1, DEMO.minutes - (Number(m[1]) * 60 + Number(m[2])))
  return mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`
}

/* ---------- incidents ---------- */
let seq = 58
export function declareIncident({ title, severity = 'minor', components = [], message = '', source = 'status', status = 'investigating', level: lv, notify = true }) {
  seq += 1
  const names = namesOf(components)
  const at = nowLabel()
  const incident = {
    id: `INC-${seq}`, title: String(title ?? '').trim() || 'Untitled incident', severity, status, components: names, source, startedAt: at, by: STAFF_ME.name,
    updates: [{ at, status, message: String(message ?? '').trim(), by: STAFF_ME.name, notified: notify ? subscribersFor(names) : 0 }],
  }
  const to = lv ?? SEVERITY_LEVEL[severity] ?? 'degraded'
  statusStore.set((s) => ({ ...s, incidents: [incident, ...s.incidents], components: setLevels(s.components, names, to) }))
  logAudit({ action: 'Incident declared', target: `${incident.id} ${incident.title}`, detail: incident.updates[0].message,
    after: { severity, status, components: names.join(', ') || 'none', level: names.length ? levelLabel(to) : 'unchanged', declared_from: sourceLabel(source), subscribers_emailed: String(incident.updates[0].notified) } })
  return incident
}

export function postIncidentUpdate(id, { status, message, notify = true } = {}) {
  const cur = find(id)
  if (!cur) return null
  const next = status ?? cur.status
  if (next === 'resolved') return resolveIncident(id, message, { notify })
  const notified = notify ? subscribersFor(cur.components) : 0
  patchIncident(id, (i) => ({ ...i, status: next, updates: [{ at: nowLabel(), status: next, message: String(message ?? '').trim(), by: STAFF_ME.name, notified }, ...i.updates] }))
  logAudit({ action: 'Incident updated', target: `${cur.id} ${cur.title}`, detail: String(message ?? '').trim(), before: { status: cur.status }, after: { status: next, subscribers_emailed: String(notified) } })
  return find(id)
}

export function resolveIncident(id, message, { notify = true } = {}) {
  const cur = find(id)
  if (!cur) return null
  if (!isOpen(cur)) return cur
  const at = nowLabel()
  const text = String(message ?? '').trim() || 'This incident is resolved.'
  statusStore.set((s) => {
    const notified = notify ? subscribersFor(cur.components, s.components) : 0
    const incidents = s.incidents.map((i) => (i.id === id ? { ...i, status: 'resolved', resolvedAt: at, duration: durationSince(i.startedAt), updates: [{ at, status: 'resolved', message: text, by: STAFF_ME.name, notified }, ...i.updates] } : i))
    const stillAffected = new Set(incidents.filter(isOpen).flatMap((i) => i.components))
    return { ...s, incidents, components: setLevels(s.components, cur.components.filter((n) => !stillAffected.has(n)), 'operational') }
  })
  logAudit({ action: 'Incident resolved', target: `${cur.id} ${cur.title}`, detail: text, before: { status: cur.status }, after: { status: 'resolved', components: cur.components.join(', ') || 'none' } })
  return find(id)
}

/* ---------- postmortems ---------- */
const PM_FIELDS = ['impact', 'cause', 'fix', 'followUps']
const pmOf = (fields) => Object.fromEntries(PM_FIELDS.map((k) => [k, String(fields?.[k] ?? '').trim()]))
export function savePostmortem(id, fields) {
  patchIncident(id, (i) => ({ ...i, postmortem: { ...pmOf(fields), status: i.postmortem?.status === 'published' ? 'published' : 'draft', by: STAFF_ME.name, at: nowLabel() } }))
  return find(id)
}
export function publishPostmortem(id, fields, notify = false) {
  const cur = find(id)
  if (!cur) return null
  const notified = notify ? subscribersFor(cur.components) : 0
  patchIncident(id, (i) => ({ ...i, postmortem: { ...pmOf(fields), status: 'published', by: STAFF_ME.name, at: nowLabel(), notified } }))
  logAudit({ action: 'Postmortem published', target: `${cur.id} ${cur.title}`, detail: pmOf(fields).cause, after: { subscribers_emailed: String(notified) } })
  return find(id)
}

/* ---------- components ---------- */
export function setComponentLevel(ref, lv, reason = '') {
  const c = findComponent(ref)
  if (!c || c.level === lv) return null
  statusStore.set((s) => ({ ...s, components: s.components.map((x) => (x.id === c.id ? { ...x, level: lv } : x)) }))
  logAudit({ action: 'Status page changed', target: c.name, reason, before: { level: levelLabel(c.level) }, after: { level: levelLabel(lv) } })
  return { ...c, level: lv }
}

/* ---------- maintenance ---------- */
let maintSeq = 1
export function scheduleMaintenance({ title, components = [], window }) {
  maintSeq += 1
  const row = { id: `m${maintSeq}`, title: String(title).trim(), components: namesOf(components), window: String(window).trim(), status: 'Scheduled' }
  statusStore.set((s) => ({ ...s, maintenance: [...s.maintenance, row] }))
  logAudit({ action: 'Maintenance scheduled', target: row.title, after: { window: row.window, components: row.components.join(', ') } })
  return row
}
export function cancelMaintenance(id) {
  const row = statusStore.get().maintenance.find((m) => m.id === id)
  if (!row) return null
  statusStore.set((s) => ({ ...s, maintenance: s.maintenance.filter((m) => m.id !== id) }))
  logAudit({ action: 'Maintenance cancelled', target: row.title, before: { window: row.window } })
  return row
}
export function restoreMaintenance(row) {
  statusStore.set((s) => ({ ...s, maintenance: [...s.maintenance.filter((m) => m.id !== row.id), row] }))
  logAudit({ action: 'Maintenance scheduled', target: row.title, after: { window: row.window }, detail: 'Cancellation undone' })
}
