// Channel providers: seed data and one module-level store, so changes survive switching sub-pages and sections.
// Incidents are NOT kept here: they live in pages/comms/status-store.js (one incident system for the whole admin).
import { createStore, useStore } from '../../../../pages/settings/toast'

/* ---------- Meta ---------- */
export const PERMS = [
  { id: 'pages_messaging', use: 'Messenger conversations', access: 'Advanced', status: 'Approved', date: '14 Mar 2025' },
  { id: 'pages_manage_metadata', use: 'Page webhooks', access: 'Advanced', status: 'Approved', date: '14 Mar 2025' },
  { id: 'pages_read_engagement', use: 'Facebook comments', access: 'Advanced', status: 'Approved', date: '2 Jun 2025' },
  { id: 'pages_manage_engagement', use: 'Reply, hide, delete comments', access: 'Advanced', status: 'Approved', date: '2 Jun 2025' },
  { id: 'instagram_manage_messages', use: 'Instagram DMs, story replies', access: 'Advanced', status: 'Approved', date: '2 Jun 2025' },
  { id: 'instagram_manage_comments', use: 'Instagram comments', access: 'Advanced', status: 'Approved', date: '2 Jun 2025' },
  { id: 'whatsapp_business_messaging', use: 'WhatsApp Cloud API messages', access: 'Advanced', status: 'Approved', date: '19 Aug 2025' },
  { id: 'whatsapp_business_management', use: 'WABA, numbers, templates', access: 'Advanced', status: 'Approved', date: '19 Aug 2025' },
  { id: 'ads_read', use: 'Ad attribution on conversations', access: 'Standard', status: 'In review', date: 'Submitted 11 Nov 2026' },
]

// Today's incident (INC-58): Meta delays Messenger and Instagram webhooks. WhatsApp Cloud API is not affected.
// comp: the status page component (pages/comms/status-store.js) the webhook follows. While that component is not
// operational the `slow` numbers show; once the incident is resolved the normal ones do.
const HOOKS = [
  { id: 'messenger', name: 'Messenger', comp: 'social', okPct: 99.96, p95: '1.2 s', events: 184220, last: 'Just now', testMs: 610, slow: { okPct: 99.74, p95: '38 s', last: '9 s ago', testMs: 37400 } },
  { id: 'instagram', name: 'Instagram', comp: 'social', okPct: 99.95, p95: '1.4 s', events: 96410, last: 'Just now', testMs: 720, slow: { okPct: 99.71, p95: '41 s', last: '12 s ago', testMs: 40800 } },
  { id: 'whatsapp', name: 'WhatsApp Cloud API', comp: 'wa', okPct: 99.93, p95: '0.9 s', events: 412800, last: 'Just now', testMs: 640, slow: { okPct: 99.6, p95: '22 s', last: '15 s ago', testMs: 21500 } },
]

// business-initiated conversations in 24 hours), so numbers of one org share it.
// business-initiated conversations in 24 hours), so numbers of one org share the same value.
// tplSent / tplFailed: template messages in the last 7 days (delivery only; approvals live in Templates).
const WABA = [
  { id: 'w1', org: 'daraz-mart', number: '+880 1711-402219', name: 'Bazar Mart', quality: 'High', status: 'Connected', tplSent: 61200, tplFailed: 1410 },
  { id: 'w2', org: 'daraz-mart', number: '+880 1819-554310', name: 'Bazar Mart Care', quality: 'Medium', status: 'Connected', tplSent: 14800, tplFailed: 620 },
  { id: 'w3', org: 'shikho', number: '+880 9606-112233', name: 'Pathshala', quality: 'High', status: 'Connected', tplSent: 22400, tplFailed: 540 },
  { id: 'w4', org: 'acme', number: '+1 415 555 0178', name: 'Acme CRM', quality: 'High', status: 'Connected', tplSent: 9800, tplFailed: 190 },
  { id: 'w10', org: 'acme', number: '+44 20 7946 0958', name: 'Acme Pay', quality: 'Medium', status: 'Connected', tplSent: 4300, tplFailed: 210 },
  { id: 'w5', org: 'hoshi', number: '+81 3-5555-0141', name: 'Hoshi', quality: 'High', status: 'Connected', tplSent: 18600, tplFailed: 300 },
  { id: 'w6', org: 'rossi', number: '+39 02 5555 0198', name: 'Rossi Labs', quality: 'Medium', status: 'Connected', tplSent: 1900, tplFailed: 95 },
  { id: 'w7', org: 'northwind', number: '+44 20 5555 0110', name: 'Northwind', quality: 'Low', status: 'Flagged', tplSent: 860, tplFailed: 148 },
  { id: 'w8', org: 'lopez', number: '+52 55 5555 0177', name: 'Lopez Partners', quality: 'Low', status: 'Restricted', tplSent: 0, tplFailed: 0 },
  { id: 'w9', org: 'kite', number: '+91 80 5555 0123', name: 'Kite HQ', quality: 'Not rated', status: 'Pending verification', tplSent: 0, tplFailed: 0 },
]
// One row per business portfolio (one per organization here). used24h: business-started conversations in the last
// 24 hours, against the portfolio's tier. Meta moves a portfolio up a tier after it uses half its limit with good quality.
export const WA_TIERS = ['250', '2,000', '10,000', '100,000', 'Unlimited']
export const PORTFOLIOS = [
  { org: 'daraz-mart', name: 'Bazar Mart Ltd', tier: '100,000', used24h: 10860, verified: true },
  { org: 'shikho', name: 'Pathshala Education', tier: '10,000', used24h: 3200, verified: true },
  { org: 'hoshi', name: 'Hoshi K.K.', tier: '100,000', used24h: 2660, verified: true },
  { org: 'acme', name: 'Acme Inc.', tier: '100,000', used24h: 2010, verified: true },
  { org: 'rossi', name: 'Rossi Labs S.r.l.', tier: '2,000', used24h: 270, verified: true },
  { org: 'northwind', name: 'Northwind Ltd', tier: '2,000', used24h: 120, verified: true },
  { org: 'lopez', name: 'Lopez Partners', tier: '250', used24h: 0, verified: true },
  { org: 'kite', name: 'Kite HQ', tier: '250', used24h: 0, verified: false },
]

// Share of failed template messages by Meta error code (percent of failures, adds up to 100).
export const TPL_FAILS = [
  ['131026', 'Message undeliverable (not on WhatsApp or old app version)', 46],
  ['131049', 'Meta per-user marketing limit reached', 31],
  ['131047', 'More than 24 hours since the customer replied', 14],
  ['132001', 'Template name or language does not exist', 9],
]

/* ---------- Telegram, Viber & Twilio ---------- */
export const PROVIDERS = [
  { id: 'Telegram', name: 'Telegram Bot API', unit: 'Bots', warn: [] },
  { id: 'Viber', name: 'Viber bots', unit: 'Bots', beta: true, warn: [] },
  { id: 'Twilio SMS', name: 'Twilio SMS', unit: 'Senders', warn: [28] }, // 16 Nov: carrier delay, about 50 minutes
  { id: 'Twilio WhatsApp', name: 'Twilio WhatsApp', unit: 'Senders', warn: [] },
]
const CONNS = [
  { id: 'c1', org: 'daraz-mart', provider: 'Telegram', identity: '@bazarmart_help_bot', route: 'Org bot token', hook: 'ok', msgs: 2140, last: '1 min ago', on: true },
  { id: 'c2', org: 'shikho', provider: 'Telegram', identity: '@pathshala_support_bot', route: 'Org bot token', hook: 'ok', msgs: 3820, last: 'Just now', on: true },
  { id: 'c12', org: 'acme', provider: 'Telegram', identity: '@AcmePayBot', route: 'Org bot token', hook: 'ok', msgs: 264, last: '4 min ago', on: true },
  { id: 'c8', org: 'kite', provider: 'Telegram', identity: '@kitehq_bot', route: 'Org bot token', hook: 'ok', msgs: 18, last: '1 h ago', on: true },
  { id: 'c3', org: 'hoshi', provider: 'Viber', identity: 'Hoshi Store', route: 'Org bot token', hook: 'ok', msgs: 210, last: '8 min ago', on: true },
  { id: 'c11', org: 'acme', provider: 'Viber', identity: 'Acme Store', route: 'Org bot token', hook: 'ok', msgs: 46, last: '25 min ago', on: true },
  { id: 'c4', org: 'acme', provider: 'Twilio SMS', identity: '+1 415 555 0199', route: 'Org credentials', hook: 'ok', msgs: 610, last: '3 min ago', on: true },
  { id: 'c5', org: 'daraz-mart', provider: 'Twilio SMS', identity: 'BAZARMART', route: 'Org credentials', hook: 'ok', msgs: 5410, last: 'Just now', on: true },
  { id: 'c7', org: 'northwind', provider: 'Twilio SMS', identity: '+44 7700 900412', route: 'EzyDesk subaccount', hook: 'ok', msgs: 44, last: '40 min ago', on: true },
  { id: 'c13', org: 'kite', provider: 'Twilio SMS', identity: '+91 80 5555 0166', route: 'EzyDesk subaccount', hook: 'ok', msgs: 12, last: '2 h ago', on: true },
  { id: 'c14', org: 'carter', provider: 'Twilio SMS', identity: '+1 212 555 0131', route: 'EzyDesk subaccount', hook: 'ok', msgs: 9, last: '3 h ago', on: true },
  { id: 'c10', org: 'acme', provider: 'Twilio WhatsApp', identity: '+1 415 555 0142', route: 'Org credentials', hook: 'ok', msgs: 380, last: '6 min ago', on: true },
  { id: 'c6', org: 'rossi', provider: 'Twilio WhatsApp', identity: '+39 02 5555 0144', route: 'Org credentials', hook: 'failing', msgs: 0, last: '2 h ago', on: true },
  { id: 'c9', org: 'lopez', provider: 'Twilio WhatsApp', identity: '+52 55 5555 0199', route: 'Org credentials', hook: 'ok', msgs: 0, last: '11 Nov', on: false },
]
// Twilio delivery errors in the last 24 hours, connections above only.
export const ERRCODES = [['30003', 'Unreachable handset', 96], ['30005', 'Unknown destination', 41], ['30007', 'Carrier filtered', 18], ['63016', 'WhatsApp: outside the 24-hour window', 7]]

/* ---------- Email delivery ---------- */
const DOMAINS = [
  { id: 'd1', org: 'acme', domain: 'support.acmecrm.com', spf: true, dkim: true, dmarc: true, status: 'Verified', checked: 'Today 06:00' },
  { id: 'd2', org: 'rossi', domain: 'help.rossilabs.it', spf: true, dkim: true, dmarc: false, status: 'Verified', checked: 'Today 06:00' },
  { id: 'd3', org: 'hoshi', domain: 'care.hoshi.jp', spf: true, dkim: true, dmarc: true, status: 'Verified', checked: 'Today 06:00' },
  { id: 'd4', org: 'daraz-mart', domain: 'support.bazarmart.com.bd', spf: true, dkim: true, dmarc: true, status: 'Verified', checked: 'Today 06:00' },
  { id: 'd5', org: 'shikho', domain: 'help.pathshala.app', spf: true, dkim: true, dmarc: true, status: 'Verified', checked: 'Today 06:00' },
  { id: 'd6', org: 'kite', domain: 'mail.kitehq.com', spf: true, dkim: false, dmarc: false, status: 'Pending', checked: 'Today 06:00' },
  { id: 'd7', org: 'northwind', domain: 'northwind.io', spf: false, dkim: false, dmarc: true, status: 'Failed', checked: 'Today 06:00' },
  { id: 'd8', org: 'carter', domain: 'carterco.us', spf: false, dkim: false, dmarc: false, status: 'Pending', checked: 'Today 06:00' },
]
// Platform totals (all 128 organizations). The per-org table lists the eight largest senders plus flagged orgs.
export const EMAIL_TOTALS = { sent24h: 182400, sent7d: 1268300, suppressed: 11840 }
// EzyDesk's own Amazon SES account (shared by every organization), as AWS's reputation dashboard shows it.
// AWS reviews an account at 5% bounces or 0.1% complaints and may pause it at 10% or 0.5%.
export const SES_STANDING = { status: 'Healthy', bounce: 1.1, complaint: 0.03, bounceReview: 5, bouncePause: 10, complaintReview: 0.1, complaintPause: 0.5, quota: '2,000,000 / day', rate: '500 / second' }
// Org thresholds stay inside the AWS lines so one organization cannot put the shared account under review.
export const ORG_EMAIL_LIMITS = { bounceWarn: 2, bouncePause: 5, complaintWarn: 0.05, complaintPause: 0.1 }
const RATES = [
  { org: 'daraz-mart', sent: 212400, bounce: 0.8, complaint: 0.02, paused: false },
  { org: 'shikho', sent: 148900, bounce: 1.1, complaint: 0.03, paused: false },
  { org: 'acme', sent: 96200, bounce: 0.6, complaint: 0.01, paused: false },
  { org: 'hoshi', sent: 81500, bounce: 0.9, complaint: 0.04, paused: false },
  { org: 'rossi', sent: 24800, bounce: 1.9, complaint: 0.06, paused: false },
  { org: 'northwind', sent: 9640, bounce: 6.4, complaint: 0.21, paused: true, auto: 'Paused automatically today 07:50: bounce rate over 5%' },
  { org: 'kite', sent: 1520, bounce: 2.4, complaint: 0, paused: false },
  { org: 'lopez', sent: 0, bounce: 0, complaint: 0, paused: false }, // suspended on 11 Nov: shown as paused from the live org status
]
const SUPPRESS = [
  { id: 's1', email: 'j.howard@outlook.com', type: 'Hard bounce', org: 'northwind', when: 'Today 08:12', detail: '550 5.5.0 Mailbox unavailable' },
  { id: 's2', email: 'info@old-domain.co.uk', type: 'Hard bounce', org: 'northwind', when: 'Today 07:44', detail: '550 5.1.1 No such user' },
  { id: 's3', email: 'mehedi.k@gmail.com', type: 'Complaint', org: 'daraz-mart', when: '16 Nov', detail: 'Marked as spam (Gmail feedback loop)' },
  { id: 's4', email: 'test@mailinator.com', type: 'Manual', org: null, when: '9 Nov', detail: 'Disposable domain, platform-wide' },
  { id: 's5', email: 'a.romano@libero.it', type: 'Hard bounce', org: 'rossi', when: '8 Nov', detail: '550 Mailbox full for 30+ days' },
  { id: 's6', email: 'billing@kitehq.dev', type: 'Complaint', org: 'kite', when: '6 Nov', detail: 'Marked as spam (Yahoo feedback loop)' },
]

/* ---------- Chat widget & CDN ---------- */
export const WIDGET_SITES = 214 // sites with the widget installed, across 128 organizations
const RELEASES = [
  { v: '3.15.0', date: '16 Nov 2026', notes: 'Product cards, Track my order block, smaller bundle (-11 KB)', status: 'Rolling out', pct: 25 },
  { v: '3.14.2', date: '4 Nov 2026', notes: 'Fix: unread badge on iOS Safari 18', status: 'Stable', pct: 75 },
  { v: '3.14.1', date: '28 Oct 2026', notes: 'Fix: identity verification with long user IDs', status: 'Previous', pct: 0 },
  { v: '3.13.4', date: '6 Oct 2026', notes: 'Last version without strict CSP nonce support', status: 'Pinned only', pct: 0 },
]
export const REGIONS = [
  { id: 'as', region: 'Asia South (Dhaka, Mumbai)', p95: '182 ms', hit: '98.9%', err: '0.12%' },
  { id: 'ae', region: 'Asia East (Tokyo, Singapore)', p95: '141 ms', hit: '99.2%', err: '0.06%' },
  { id: 'eu', region: 'Europe (Frankfurt, London, Milan)', p95: '96 ms', hit: '99.4%', err: '0.04%' },
  { id: 'na', region: 'North America (Virginia, Oregon)', p95: '88 ms', hit: '99.5%', err: '0.05%' },
  { id: 'la', region: 'Latin America (São Paulo, Mexico City)', p95: '231 ms', hit: '98.1%', err: '0.18%' },
]
const LOADERR = [
  { org: 'northwind', errors: 1840, rate: 4.1, cause: 'Blocked by Content-Security-Policy', page: '/checkout' },
  { org: 'rossi', errors: 410, rate: 0.9, cause: 'Script timeout (over 10 s)', page: '/pricing' },
  { org: 'daraz-mart', errors: 380, rate: 0.2, cause: 'Blocked by ad blocker', page: '/' },
  { org: 'kite', errors: 96, rate: 0.6, cause: 'Invalid identity hash', page: '/app/settings' },
  { org: 'acme', errors: 52, rate: 0.03, cause: 'Blocked by ad blocker', page: '/docs' },
]
const PINS = [
  { org: 'northwind', v: '3.13.4', why: 'Custom CSP without nonce support' },
  { org: 'lopez', v: '3.14.1', why: 'Suspended org, frozen' },
]

export const channelsStore = createStore({
  hooks: HOOKS, numbers: WABA, portfolios: PORTFOLIOS, conns: CONNS, domains: DOMAINS, rates: RATES, suppress: SUPPRESS, releases: RELEASES, pins: PINS, loadErrors: LOADERR,
})
export const useChannels = () => useStore(channelsStore)[0]
/** patchList('conns', (list) => next) */
export const patchList = (key, fn) => channelsStore.set((s) => ({ ...s, [key]: fn(s[key]) }))
/** patchRow('conns', 'c6', { hook: 'ok' }, 'id') */
export const patchRow = (key, id, patch, idKey = 'id') => patchList(key, (list) => list.map((x) => (x[idKey] === id ? { ...x, ...patch } : x)))
