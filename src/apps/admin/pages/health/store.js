// System health state (module level, so it survives switching sub-page and leaving the section).
// Incidents and component levels are NOT here: they live in pages/comms/status-store.js.
//   jobsStore        background jobs: { id, kind, name, org, status: running|failed|queued|done|cancelled, progress, started, detail }
//   endpointsStore: { id, org, url, events, rate, fails, last, status: healthy|failing|disabled, test? } (shown as paused while the org is suspended)
//   deliveriesStore: { id, ep, event, at, code, attempts }
import { createStore } from '../../../../pages/settings/toast'

// All times are today (Tue 17 Nov), before 10:40.
export const jobsStore = createStore([
  { id: 'job_8f21', kind: 'Campaign send', name: '"Mega sale week 2" email campaign', org: 'daraz-mart', status: 'running', progress: 58, started: '09:02', detail: '13,240 of 22,800 sent' },
  { id: 'job_8f17', kind: 'Import', name: 'Jira import, 3 projects', org: 'kite', status: 'failed', progress: 41, started: '08:50', detail: 'Stopped at the item limit (2,000)' },
  { id: 'job_8f12', kind: 'AI job', name: 'Re-index help center for AI agent', org: 'hoshi', status: 'running', progress: 82, started: '08:41', detail: '412 of 502 articles' },
  { id: 'job_8f0c', kind: 'AI job', name: 'Summarize 30 days of chats', org: 'acme', status: 'failed', progress: 0, started: '08:30', detail: 'Model timeout after 3 attempts' },
  { id: 'job_8ef9', kind: 'Campaign send', name: '"New course" WhatsApp broadcast', org: 'shikho', status: 'queued', progress: 0, started: 'Due 11:00', detail: '6,120 recipients' },
  { id: 'job_8ef1', kind: 'Export', name: 'Contacts export to CSV', org: 'rossi', status: 'done', progress: 100, started: '07:12', detail: '9,388 contacts, 4 MB' },
  { id: 'job_8ee4', kind: 'Import', name: 'Contacts CSV import, 9,400 rows', org: 'rossi', status: 'done', progress: 100, started: '06:55', detail: '9,388 imported, 12 skipped' },
])

export const endpointsStore = createStore([
  { id: 'wh_1', org: 'acme', url: 'https://hooks.acme.com/ezydesk', events: 'conversation.*, request.*', rate: 99.8, fails: 2, last: '06:41, HTTP 503', status: 'healthy' },
  { id: 'wh_2', org: 'northwind', url: 'https://api.northwind.io/webhooks/support', events: 'request.created', rate: 41.2, fails: 182, last: '10:38, timeout', status: 'failing' },
  { id: 'wh_3', org: 'daraz-mart', url: 'https://erp.bazarmart.com.bd/ezy', events: 'order.*, contact.updated', rate: 97.4, fails: 26, last: '10:22, HTTP 500', status: 'healthy' },
  { id: 'wh_4', org: 'rossi', url: 'https://n8n.rossilabs.it/webhook/ezy', events: 'conversation.closed', rate: 100, fails: 0, last: 'None', status: 'healthy' },
  { id: 'wh_5', org: 'lopez', url: 'https://lopezpartners.mx/hooks', events: 'conversation.*', rate: 0, fails: 0, last: 'None', status: 'healthy' },
  { id: 'wh_6', org: 'hoshi', url: 'https://hoshi.jp/api/ezydesk-events', events: 'payment_link.paid', rate: 100, fails: 0, last: 'None', status: 'healthy' },
])

export const deliveriesStore = createStore([
  { id: 'evt_91a', ep: 'wh_2', event: 'request.created', at: '10:38:12', code: 'Timeout (10s)', attempts: 6 },
  { id: 'evt_919', ep: 'wh_2', event: 'request.created', at: '10:31:03', code: 'Timeout (10s)', attempts: 6 },
  { id: 'evt_90f', ep: 'wh_3', event: 'order.updated', at: '10:22:47', code: 'HTTP 500', attempts: 3 },
  { id: 'evt_8fd', ep: 'wh_2', event: 'request.created', at: '09:20:30', code: 'Timeout (10s)', attempts: 6 },
  { id: 'evt_8e2', ep: 'wh_1', event: 'conversation.assigned', at: '06:41:09', code: 'HTTP 503', attempts: 2 },
])

// Last health-check run: { all: 'HH:MM', byId: { serviceId: 'HH:MM' } }
export const checksStore = createStore({ all: '10:39', byId: {} })
