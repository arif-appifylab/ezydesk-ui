// Announcements section state (module level, so it survives leaving the section).
//   annStore        platform announcements: { id, title, body, type, aud, when, at?, status, reach, seen, clicked,
//                   dismiss: 'dismissible' | 'sticky', cta: { label, url } | null, goal: one of GOALS, goalHit }
//   changelogStore  changelog entries: { id, title, date, tags, status, body } · changelogEditsStore: unsaved edits by entry id
//   emailsStore     emails to orgs: { id, kind: 'service' | 'update', subject, aud, note, sent, month?, recipients, delivered, opened, status }
//                   service notices (account, security, maintenance) also reach owners who unsubscribed; product updates skip them.
// The status page lives in status-store.js.
import { createStore } from '../../../../pages/settings/toast'

export const ALL = { types: [], countries: [], statuses: [], roles: 'Owners and admins' }
// Platform totals by org status (128 organizations; pending deletion gets nothing).
export const STATUS_TOTALS = { active: 105, trial: 14, 'at-risk': 6, suspended: 2 }
export const STATUS_LABEL = { active: 'Active', trial: 'In trial', 'at-risk': 'At risk', suspended: 'Suspended' }
export const PLATFORM_ORGS = 128
export const UNSUBSCRIBED = 4

// What counts as success for an announcement (Intercom banner goals). 'Clicks the button' is measured by the clicks.
export const GOALS = ['No goal', 'Clicks the button', 'Connects a payment gateway', 'Books a setup call', 'Connects WhatsApp', 'Verifies a sending domain']
export const EMAIL_KINDS = {
  service: { label: 'Service notice', from: 'notices@ezydesk.app' },
  update: { label: 'Product update', from: 'updates@ezydesk.app' },
}

let n = 100
export const nextId = (p) => { n += 1; return `${p}${n}` }

export const annStore = createStore([
  { id: 'a1', title: 'Payment links in chat are here', body: 'Send a payment request from the composer. Works with ShurjoPay, SSLCommerz, bKash and Stripe.', type: 'Banner', aud: { types: ['Ecommerce', 'SaaS + Ecommerce'], countries: [], statuses: ['active', 'trial'], roles: 'Owners and admins' }, when: 'Since 10 Nov', status: 'Live', reach: 46, seen: 38, clicked: 14, dismiss: 'dismissible', cta: { label: 'Set up payment links', url: '/integrations/connected' }, goal: 'Connects a payment gateway', goalHit: 9 },
  { id: 'a2', title: 'Scheduled maintenance on 23 Nov', body: 'Email sending may be delayed for up to 30 minutes between 02:00 and 02:30 UTC.', type: 'Banner', aud: { ...ALL, roles: 'Everyone in the org' }, when: '20 Nov, 09:00', at: '2026-11-20T09:00', status: 'Scheduled', reach: 128, seen: 0, clicked: 0, dismiss: 'sticky', cta: { label: 'See the status page', url: 'https://status.ezydesk.app' }, goal: 'No goal', goalHit: 0 },
  { id: 'a3', title: 'Your trial ends soon: book a setup call', body: 'Get a 30-minute call with our team to finish setting up channels and automations.', type: 'Modal', aud: { types: [], countries: [], statuses: ['trial'], roles: 'Owners only' }, when: 'Since 1 Nov', status: 'Live', reach: 14, seen: 12, clicked: 6, dismiss: 'dismissible', cta: { label: 'Book a setup call', url: 'https://ezydesk.app/setup-call' }, goal: 'Books a setup call', goalHit: 5 },
  { id: 'a4', title: 'Instagram story mentions now land in the inbox', body: 'Story replies and mentions arrive as conversations with the story attached.', type: 'Inbox message', aud: { ...ALL }, when: '28 Oct to 7 Nov', status: 'Ended', reach: 128, seen: 104, clicked: 41, dismiss: 'sticky', cta: { label: 'See how it works', url: '/kb/articles?q=story' }, goal: 'Clicks the button', goalHit: 41 },
  { id: 'a5', title: 'WhatsApp via Twilio (beta)', body: 'Connect WhatsApp through your Twilio account as a second route.', type: 'Banner', aud: { ...ALL }, when: 'Not scheduled', status: 'Draft', reach: 0, seen: 0, clicked: 0, dismiss: 'dismissible', cta: null, goal: 'No goal', goalHit: 0 },
])

export const changelogStore = createStore([
  { id: 'c1', title: 'Payment links in chat', date: '10 Nov 2026', tags: ['New'], status: 'Published', body: 'Agents and AI agents can send a payment request from the composer or with /payment.\n\nSupported gateways: ShurjoPay, SSLCommerz, bKash, Nagad (beta) and Stripe. The customer sees a card with a Pay button and the conversation shows when it is paid.' },
  { id: 'c2', title: 'Faster inbox search', date: '4 Nov 2026', tags: ['Improved'], status: 'Published', body: 'Search now returns results in under 300 ms for most workspaces and matches order numbers and phone numbers.' },
  { id: 'c3', title: 'Instagram story mentions', date: '28 Oct 2026', tags: ['New'], status: 'Published', body: 'Story replies and story mentions now arrive in the inbox with the story attached.' },
  { id: 'c4', title: 'Fixes for WhatsApp templates', date: '21 Oct 2026', tags: ['Fixed'], status: 'Published', body: 'Templates with a header image no longer fail to send from campaigns.' },
  { id: 'c5', title: 'WhatsApp via Twilio (beta)', date: 'Unpublished', tags: ['New'], status: 'Draft', body: 'Connect WhatsApp through your own Twilio account as a second route next to the WhatsApp Cloud API.' },
])
export const changelogEditsStore = createStore({})

// Recipients: owners only = 1 per org, owners and admins = 2 per org.
export const emailsStore = createStore([
  { id: 'e1', kind: 'service', subject: 'Action needed: verify your sending domain', aud: { types: [], countries: [], statuses: ['active', 'trial'], roles: 'Owners and admins' }, note: 'Organizations with an unverified sending domain', sent: '15 Nov 2026', month: 'Nov', recipients: 31, delivered: 31, opened: 22, status: 'Sent' },
  { id: 'e2', kind: 'service', subject: 'Meta Graph API v19 sunset: nothing to do, but here is what changes', aud: { ...ALL, roles: 'Owners only' }, note: 'Organizations with Meta channels', sent: '8 Nov 2026', month: 'Nov', recipients: 74, delivered: 73, opened: 51, status: 'Sent' },
  { id: 'e3', kind: 'update', subject: 'November product update', aud: { ...ALL }, note: '', sent: '1 Nov 2026', month: 'Nov', recipients: 252, delivered: 249, opened: 141, status: 'Sent' },
  { id: 'e4', kind: 'service', subject: 'Maintenance on 23 Nov, 02:00 to 02:30 UTC', aud: { ...ALL }, note: '', sent: 'Scheduled 21 Nov, 09:00', recipients: 256, delivered: 0, opened: 0, status: 'Scheduled' },
])
