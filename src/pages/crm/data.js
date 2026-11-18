// CRM mock data. Names line up with src/data/mock.js (Acme CRM / Acme Pay, TEAM, CUSTOMERS).
import { IDENTITY_TAGS } from '../../data/mock'

// Per-product status. Identity tags from mock + lifecycle statuses the CRM adds.
export const STATUS = {
  ...Object.fromEntries(IDENTITY_TAGS.map((t) => [t.id, { label: t.label === 'Visitor / Lead' ? 'Lead' : t.label === 'Trial user' ? 'Trial' : t.label, tone: t.id === 'visitor' ? 'info' : t.tone }])),
  inactive: { label: 'Inactive', tone: undefined },
  churned: { label: 'Churned', tone: 'bad' },
}

// products: { 'acme-crm': {s, plan, note}, 'acme-pay': {...} }
const BASE_CONTACTS = [
  { id: 'c1', name: 'Priya Mehta', email: 'priya@kitehq.com', company: 'Kite HQ', country: 'India', owner: 'Sara Ali', score: 82,
    products: { 'acme-crm': { s: 'trial', plan: 'Business', note: '3d left' }, 'acme-pay': { s: 'visitor' } },
    last: 'Chat · 21h ago', segment: ['trials-ending', 'hot'], phone: '+91 98200 41123', role: 'Head of Operations', source: 'Chat widget', created: '2 Nov 2026', seats: '20' },
  { id: 'c2', name: 'John Carter', email: 'john@carterco.us', company: 'Carter & Co', country: 'United States', owner: 'Sara Ali', score: null,
    products: { 'acme-pay': { s: 'client', plan: 'Business' } },
    last: 'Request #1042 · 2h ago', segment: [], phone: '+1 415 555 0182', role: 'CFO', source: 'Import (CSV)', created: '14 Mar 2025', seats: '45' },
  { id: 'c3', name: 'Marco Rossi', email: 'marco@rossilabs.it', company: 'Rossi Labs', country: 'Italy', owner: 'Rafi Hasan', score: null,
    products: { 'acme-crm': { s: 'client', plan: 'Enterprise' }, 'acme-pay': { s: 'vip' } },
    last: 'Card #247 moved · 5h ago', segment: ['vip'], phone: '+39 02 555 1934', role: 'CTO', source: 'Sales', created: '8 Jan 2025', seats: '120' },
  { id: 'c4', name: 'Ana Lopez', email: 'ana@lopezpartners.mx', company: 'Lopez Partners', country: 'Mexico', owner: 'Tanvir Ahmed', score: null,
    products: { 'acme-crm': { s: 'partner' } },
    last: 'Meeting · 15 Nov', segment: [], phone: '+52 55 5555 0147', role: 'Managing partner', source: 'Partner referral', created: '20 Jun 2025', seats: '—' },
  { id: 'c5', name: 'Sam Patel', email: 'sam@northwind.io', company: 'Northwind', country: 'United Kingdom', owner: 'Sara Ali', score: 64,
    products: { 'acme-pay': { s: 'visitor' } },
    last: 'Demo booked · today', segment: ['hot'], phone: '+44 20 7946 0321', role: 'Product manager', source: 'Booking page', created: '12 Nov 2026', seats: '—' },
  { id: 'c6', name: 'Yuki Tanaka', email: 'yuki@hoshi.jp', company: 'Hoshi', country: 'Japan', owner: 'Arif Sarkar', score: null,
    products: { 'acme-pay': { s: 'vip', plan: 'Enterprise' }, 'acme-crm': { s: 'client', plan: 'Business' } },
    last: 'Email opened · 1d ago', segment: ['vip'], phone: '+81 3 5555 0199', role: 'COO', source: 'Sales', created: '2 Sep 2024', seats: '300' },
  { id: 'c7', name: 'Leo Brandt', email: 'leo@fjordapps.no', company: 'Fjord Apps', country: 'Norway', owner: 'Sara Ali', score: 71,
    products: { 'acme-crm': { s: 'trial', plan: 'Business', note: '9d left' } },
    last: 'Sequence step 2 · 3h ago', segment: [], phone: '—', role: 'Founder', source: 'Lead form', created: '9 Nov 2026', seats: '8' },
  { id: 'c8', name: 'Grace Okafor', email: 'grace@lagosmade.ng', company: 'Lagos Made', country: 'Nigeria', owner: 'Tanvir Ahmed', score: null,
    products: { 'acme-crm': { s: 'client', plan: 'Starter' }, 'acme-pay': { s: 'churned' } },
    last: 'Chat resolved · Sun 15 Nov', segment: [], phone: '—', role: 'Finance lead', source: 'Chat widget', created: '3 Feb 2025', seats: '—' },
  { id: 'c9', name: 'Daniel Weiss', email: 'daniel@weissdigital.de', company: 'Weiss Digital', country: 'Germany', owner: 'Rafi Hasan', score: null,
    products: { 'acme-crm': { s: 'inactive', plan: 'Starter' } },
    last: 'Login · 34d ago', segment: ['at-risk'], phone: '—', role: 'Agency owner', source: 'Import (CSV)', created: '11 Jul 2025', seats: '5' },
  { id: 'c10', name: 'Hana Kim', email: 'hana@kitehq.com', company: 'Kite HQ', country: 'South Korea', owner: 'Sara Ali', score: 48,
    products: { 'acme-crm': { s: 'trial', plan: 'Business', note: '3d left' } },
    last: 'Page view · pricing · 1d', segment: ['trials-ending'], phone: '—', role: 'Engineer', source: 'Invite', created: '2 Nov 2026', seats: '—' },
  // Acme Store customers (shop.acme.com on Shopify, the Acme Store product)
  { id: 'c11', name: 'Emma Clarke', email: 'emma.clarke@gmail.com', company: '—', country: 'United Kingdom', owner: 'Rafi Hasan', score: null,
    products: { 'acme-store': { s: 'client' } }, last: 'WhatsApp · 40m ago', segment: ['repeat', 'vip'], phone: '+44 7700 900 381', role: 'Store customer', source: 'Shopify', created: '4 Mar 2025', seats: '—' },
  { id: 'c12', name: 'Omar Haddad', email: 'omar.h@outlook.com', company: '—', country: 'United Arab Emirates', owner: 'Rafi Hasan', score: null,
    products: { 'acme-store': { s: 'visitor' } }, last: 'Cart abandoned · 1d ago', segment: ['abandoned'], phone: '+971 50 555 0192', role: 'Store customer', source: 'Website chat', created: '15 Nov 2026', seats: '—' },
]

// Channels used, SaaS user attributes & events (from the identify call), store orders.
const CONTACT_EXTRA = {
  c1: { channels: [['Website chat', 'Today'], ['Email', '15 Nov'], ['WhatsApp', '12 Nov']], attrs: { plan: 'Business (trial)', signup: '2 Nov 2026', seen: '2h ago', events: ['Imported contacts', 'Connected mailbox', 'Invited 4 teammates'] } },
  c2: { channels: [['Email', '2h ago'], ['Website chat', '3 Nov']], attrs: { plan: 'Business', signup: '14 Mar 2025', seen: '3h ago', events: ['Created payout'] } },
  c3: { channels: [['Email', '5h ago'], ['Website chat', '9 Nov']], attrs: { plan: 'Enterprise', signup: '8 Jan 2025', seen: '20 min ago', events: ['Used API', 'Exported report'] } },
  c4: { channels: [['Email', '15 Nov']] },
  c5: { channels: [['Website chat', 'Today'], ['Email', 'Today']] },
  c6: { channels: [['Email', '1d ago'], ['Messenger', '4 Nov']], attrs: { plan: 'Enterprise', signup: '2 Sep 2024', seen: '1d ago', events: ['Exported report'] } },
  c7: { channels: [['Email', '3h ago']], attrs: { plan: 'Business (trial)', signup: '9 Nov 2026', seen: '5h ago', events: ['Imported contacts'] } },
  c8: { channels: [['Website chat', '15 Nov'], ['Email', '12 Oct'], ['SMS', '2 Oct']] },
  c9: { channels: [['Email', '13 Oct']], attrs: { plan: 'Starter', signup: '11 Jul 2025', seen: '34d ago', events: [] }, segment: ['at-risk', 'paid-idle'] },
  c10: { channels: [['Website chat', '1d ago']], attrs: { plan: 'Business (trial)', signup: '2 Nov 2026', seen: '1d ago', events: ['Viewed pricing'] } },
  c11: { channels: [['WhatsApp', '40m ago'], ['Instagram DM', '6 Nov'], ['Email', '2 Nov']],
    orders: { store: 'Acme Store · Shopify', count: 5, ltv: 452, aov: 90, last: '13 Nov', recent: [
      { n: '#4818', date: '13 Nov', items: 'Reader Pro, Protective case', total: 149, pay: 'Paid', ful: 'Delivered', track: 'Royal Mail RM481822104GB' },
      { n: '#4610', date: '28 Oct', items: 'Reader Mini · Charcoal ×2', total: 98, pay: 'Refunded', ful: 'Returned', track: null },
      { n: '#4377', date: '2 Oct', items: 'Charging dock', total: 29, pay: 'Paid', ful: 'Delivered', track: 'Royal Mail RM437710385GB' },
    ] } },
  c12: { channels: [['Website chat', '1d ago'], ['Instagram DM', '15 Nov']],
    orders: { store: 'Acme Store · Shopify', count: 0, ltv: 0, aov: 0, last: '—', cart: { items: 'Reader Pro, Protective case', value: 149, when: '16 Nov · 21:14' }, recent: [] } },
}

export const CONTACTS = BASE_CONTACTS.map((c) => ({ channels: [], ...c, ...CONTACT_EXTRA[c.id] }))

export const SEGMENTS = [
  { id: 'all', label: 'All contacts' },
  { id: 'trials-ending', label: 'Trials ending this week' },
  { id: 'hot', label: 'Hot leads (score 60+)' },
  { id: 'vip', label: 'VIP' },
  { id: 'at-risk', label: 'At risk' },
  { id: 'abandoned', label: 'Abandoned cart (7 days)' },
  { id: 'repeat', label: 'Repeat buyers (3+ orders)' },
  { id: 'paid-idle', label: 'Paid plan · not seen 14 days' },
]

// Fields a segment can filter on, grouped the way the segment builder shows them.
export const SEGMENT_FIELDS = [
  { group: 'Contact', fields: ['Status on product', 'Owner', 'Country', 'Lead score', 'Channel used'] },
  { group: 'User attributes & events', fields: ['Plan', 'Signup date', 'Last seen', 'Seats', 'Event performed', 'Event not performed'] },
  { group: 'Ecommerce', fields: ['Orders count', 'Total spent', 'Last order date', 'Abandoned cart', 'Product purchased'] },
]

// Timeline for the contact record (keyed by contact id; others get a short generic one)
export const TIMELINE = {
  c1: [
    { id: 't2', kind: 'chat', when: 'Yesterday · 16:42', title: 'Chat thread · "Does your platform support SAML SSO?"', body: 'Rafi Hasan shared the KB article "Setting up SAML SSO". Waiting on Priya\'s IdP metadata.', who: 'Rafi Hasan', thread: true },
    { id: 't1', kind: 'meeting', when: 'Yesterday · 16:30', title: 'Demo booked · Product demo (45 min)', body: 'Booked via chat with /book-call · Native EzyDesk meeting · Thu 19 Nov 11:00', who: 'Sara Ali' },
    { id: 't3', kind: 'email', when: '15 Nov · 09:10', title: 'Email opened 2x · "Your Acme trial guide"', body: 'Sequence: Trial onboarding · email 2 of 3 · sent from sara@acme.com', who: 'Sara Ali' },
    { id: 't4', kind: 'meeting', when: '12 Nov · 14:00', title: 'Meeting · Discovery call (32 min, recorded)', body: 'AI summary: evaluating 3 vendors, needs SSO and audit logs, decision by 30 Nov.', who: 'Sara Ali', rec: 'm1' },
    { id: 't5', kind: 'request', when: '10 Nov · 12:20', title: 'Request #1030 · Bulk import stuck at 80%', body: '5k-row CSV import stalls at 80%. Open, not assigned yet.', who: 'Chat widget', req: 1030 },
    { id: 't6', kind: 'deal', when: '12 Nov · 14:40', title: 'Deal stage changed · Kite HQ · 20 seats', body: 'Demo → Proposal (suggested by the meeting AI notes)', who: 'Sara Ali', deal: 'd1' },
    { id: 't7', kind: 'tag', when: '2 Nov · 08:30', title: 'Status changed on Acme CRM', body: 'Lead → Trial (Business, 14 days)', who: 'Automation' },
    { id: 't8', kind: 'note', when: '2 Nov · 08:31', title: 'Note', body: 'Came in through the pricing page widget. Team of ~20, moving off spreadsheets.', who: 'Sara Ali' },
  ],
  c11: [
    { id: 't1', kind: 'chat', when: 'Today · 10:00', title: 'WhatsApp · reply to "Order delivered: how was it?"', body: 'Said everything arrived fine and asked if the Sage Reader Mini is back in stock. Open in the inbox, assigned to Rafi Hasan.', who: 'Emma Clarke', thread: true },
    { id: 't2', kind: 'email', when: '9 Nov · 10:00', title: 'WhatsApp campaign · "Order delivered: how was it?"', body: 'Read · clicked Leave a review', who: 'Campaign' },
    { id: 't3', kind: 'request', when: '29 Oct · 14:05', title: 'Request #1019 · Return for order #4610', body: 'Return approved, full refund $98 issued in Shopify. System note added.', who: 'Rafi Hasan', req: 1019 },
    { id: 't4', kind: 'chat', when: '6 Nov · 18:20', title: 'Instagram DM · story reply', body: 'Asked if the Reader Mini comes in sage. Sent product card.', who: 'Rafi Hasan' },
    { id: 't5', kind: 'note', when: '4 Mar 2025', title: 'Contact created', body: 'Source: Shopify (first order #2214)', who: 'System' },
  ],
}
export const genericTimeline = (c) => [
  { id: 'g1', kind: 'chat', when: '2 days ago', title: 'Chat thread · general question', body: `Handled by ${c.owner}. Resolved.`, who: c.owner },
  { id: 'g2', kind: 'email', when: '1 week ago', title: 'Email sent · "What\'s new in November"', body: 'Campaign · opened', who: 'Campaign' },
  { id: 'g3', kind: 'request', when: '3 weeks ago', title: 'Request #988 · export question', body: 'Resolved in 4h', who: 'Tanvir Ahmed' },
  { id: 'g4', kind: 'note', when: c.created, title: 'Contact created', body: `Source: ${c.source}`, who: 'System' },
]

export const TASKS = [
  { id: 'k1', contact: 'c1', title: 'Send SSO setup docs', due: 'Today', owner: 'Rafi Hasan', from: 'Meeting action item', done: false },
  { id: 'k2', contact: 'c1', title: 'Pricing for 20 seats', due: 'Wed 18 Nov', owner: 'Sara Ali', from: 'Meeting action item', done: false },
  { id: 'k3', contact: 'c1', title: 'Check in before trial ends', due: 'Fri 20 Nov', owner: 'Sara Ali', from: 'Manual', done: false },
  { id: 'k4', contact: 'c5', title: 'Prepare Northwind demo workspace', due: 'Thu 19 Nov', owner: 'Sara Ali', from: 'Manual', done: false },
  { id: 'k5', contact: 'c9', title: 'Re-engagement call', due: 'Overdue · 13 Nov', owner: 'Rafi Hasan', from: 'Lead scoring rule', done: false },
]

export const COMPANIES = [
  { id: 'co1', name: 'Kite HQ', domain: 'kitehq.com', contacts: ['Priya Mehta', 'Hana Kim'], health: 'good', status: 'Trial · Acme CRM Business', tickets: 2, owner: 'Sara Ali', country: 'India', employees: '50–100' },
  { id: 'co2', name: 'Carter & Co', domain: 'carterco.us', contacts: ['John Carter'], health: 'watch', status: 'Client · Acme Pay Business', tickets: 2, owner: 'Sara Ali', country: 'United States', employees: '100–250' },
  { id: 'co3', name: 'Rossi Labs', domain: 'rossilabs.it', contacts: ['Marco Rossi'], health: 'good', status: 'Client · Acme CRM Enterprise', tickets: 0, owner: 'Rafi Hasan', country: 'Italy', employees: '250–500' },
  { id: 'co4', name: 'Lopez Partners', domain: 'lopezpartners.mx', contacts: ['Ana Lopez'], health: 'good', status: 'Partner', tickets: 0, owner: 'Tanvir Ahmed', country: 'Mexico', employees: '10–50' },
  { id: 'co5', name: 'Northwind', domain: 'northwind.io', contacts: ['Sam Patel'], health: 'new', status: 'Lead · Acme Pay', tickets: 0, owner: 'Sara Ali', country: 'United Kingdom', employees: '100–250' },
  { id: 'co6', name: 'Hoshi', domain: 'hoshi.jp', contacts: ['Yuki Tanaka'], health: 'good', status: 'Client · both products', tickets: 1, owner: 'Arif Sarkar', country: 'Japan', employees: '500+' },
  { id: 'co7', name: 'Fjord Apps', domain: 'fjordapps.no', contacts: ['Leo Brandt'], health: 'new', status: 'Trial · Acme CRM Business', tickets: 0, owner: 'Sara Ali', country: 'Norway', employees: '1–10' },
  { id: 'co9', name: 'Lagos Made', domain: 'lagosmade.ng', contacts: ['Grace Okafor'], health: 'watch', status: 'Client · Acme CRM Starter', tickets: 0, owner: 'Tanvir Ahmed', country: 'Nigeria', employees: '10–50' },
  { id: 'co8', name: 'Weiss Digital', domain: 'weissdigital.de', contacts: ['Daniel Weiss'], health: 'risk', status: 'Inactive · Acme CRM Starter', tickets: 3, owner: 'Rafi Hasan', country: 'Germany', employees: '10–50' },
]

export const PIPELINES = {
  'new-business': {
    label: 'New business',
    stages: [
      { id: 'qualified', label: 'Qualified', prob: 20 },
      { id: 'demo', label: 'Demo', prob: 40 },
      { id: 'proposal', label: 'Proposal', prob: 60 },
      { id: 'negotiation', label: 'Negotiation', prob: 80 },
      { id: 'won', label: 'Won', prob: 100 },
      { id: 'lost', label: 'Lost', prob: 0 },
    ],
  },
  expansion: {
    label: 'Expansion',
    stages: [
      { id: 'identified', label: 'Identified', prob: 25 },
      { id: 'scoping', label: 'Scoping', prob: 50 },
      { id: 'agreed', label: 'Agreed', prob: 90 },
      { id: 'won', label: 'Won', prob: 100 },
      { id: 'lost', label: 'Lost', prob: 0 },
    ],
  },
}

export const DEALS = [
  { id: 'd1', pipeline: 'new-business', stage: 'proposal', name: 'Kite HQ · 20 seats', company: 'Kite HQ', contact: 'Priya Mehta', product: 'Acme CRM', value: 4800, owner: 'Sara Ali', close: '30 Nov', next: 'Demo · Thu 19 Nov' },
  { id: 'd2', pipeline: 'new-business', stage: 'demo', name: 'Northwind · payments rollout', company: 'Northwind', contact: 'Sam Patel', product: 'Acme Pay', value: 14000, owner: 'Sara Ali', close: '15 Dec', next: 'Demo · today 15:00' },
  { id: 'd3', pipeline: 'new-business', stage: 'qualified', name: 'Fjord Apps · team plan', company: 'Fjord Apps', contact: 'Leo Brandt', product: 'Acme CRM', value: 3200, owner: 'Sara Ali', close: '20 Dec', next: 'Sequence step 3' },
  { id: 'd4', pipeline: 'new-business', stage: 'negotiation', name: 'Lagos Made · Acme Pay win-back', company: 'Lagos Made', contact: 'Grace Okafor', product: 'Acme Pay', value: 6500, owner: 'Tanvir Ahmed', close: '28 Nov', next: 'Send revised terms' },
  { id: 'd5', pipeline: 'new-business', stage: 'qualified', name: 'Brightway · pilot', company: 'Brightway', contact: 'Ana Lopez', product: 'Acme CRM', value: 2400, owner: 'Tanvir Ahmed', close: '10 Jan', next: 'Intro call' },
  { id: 'd6', pipeline: 'new-business', stage: 'won', name: 'Hoshi · Acme CRM add-on', company: 'Hoshi', contact: 'Yuki Tanaka', product: 'Acme CRM', value: 21000, owner: 'Arif Sarkar', close: '12 Nov', next: '', project: 'Hoshi onboarding' },
  { id: 'd7', pipeline: 'new-business', stage: 'lost', name: 'Orbit Labs · 10 seats', company: 'Orbit Labs', contact: 'Tom Hale', product: 'Acme CRM', value: 4800, owner: 'Sara Ali', close: '4 Nov', next: '', reason: 'Went with competitor' },
  { id: 'd8', pipeline: 'expansion', stage: 'scoping', name: 'Rossi Labs · +40 seats', company: 'Rossi Labs', contact: 'Marco Rossi', product: 'Acme CRM', value: 18000, owner: 'Rafi Hasan', close: '18 Dec', next: 'Phase 2 check-in · Thu 19 Nov' },
  { id: 'd9', pipeline: 'expansion', stage: 'identified', name: 'Carter & Co · Acme CRM', company: 'Carter & Co', contact: 'John Carter', product: 'Acme CRM', value: 7200, owner: 'Sara Ali', close: 'Jan', next: 'Book discovery call' },
  { id: 'd10', pipeline: 'expansion', stage: 'agreed', name: 'Hoshi · Japan entity', company: 'Hoshi', contact: 'Yuki Tanaka', product: 'Acme Pay', value: 12500, owner: 'Arif Sarkar', close: '25 Nov', next: 'Countersign' },
]

// channel: email | whatsapp | sms | messenger. For chat channels "open" is the read rate.
export const CAMPAIGNS = [
  { id: 'cp1', channel: 'email', name: "What's new in November", status: 'Sent', audience: 'All clients · 1,240', sent: '12 Nov', open: 48.2, click: 7.9, reply: 1.1, unsub: 0.3, ab: true, product: 'Both' },
  { id: 'cp6', channel: 'whatsapp', name: 'Black Friday early access', status: 'Scheduled', audience: 'Repeat buyers · 812 opted in', sent: 'Fri 20 Nov · 09:00', open: null, click: null, reply: null, unsub: null, ab: false, product: 'Acme Store', template: 'bf_early_access' },
  { id: 'cp2', channel: 'email', name: 'Acme Pay: faster payouts', status: 'Scheduled', audience: 'Acme Pay clients · 610', sent: 'Thu 19 Nov · 10:00', open: null, click: null, reply: null, unsub: null, ab: false, product: 'Acme Pay' },
  { id: 'cp3', channel: 'email', name: 'Trial ending: 3 tips', status: 'Sending', audience: 'Trials ending this week · 38', sent: 'Today', open: 31.0, click: 9.4, reply: 2.6, unsub: 0, ab: true, product: 'Acme CRM' },
  { id: 'cp7', channel: 'sms', name: 'Payout schedule change', status: 'Sent', audience: 'Acme Pay clients · 488 opted in', sent: '10 Nov', open: null, click: 4.1, reply: 3.2, unsub: 0.6, ab: false, product: 'Acme Pay' },
  { id: 'cp8', channel: 'whatsapp', name: 'Order delivered: how was it?', status: 'Sent', audience: 'Delivered last 7 days · 264 opted in', sent: '9 Nov', open: 88.6, click: 21.3, reply: 9.8, unsub: 0.4, ab: false, product: 'Acme Store', template: 'review_request' },
  { id: 'cp9', channel: 'messenger', name: 'Reporting webinar reminder', status: 'Draft', audience: 'Messenger subscribers · 146', sent: '—', open: null, click: null, reply: null, unsub: null, ab: false, product: 'Acme CRM' },
  { id: 'cp4', channel: 'email', name: 'Webinar invite: reporting', status: 'Draft', audience: 'Leads · 2,030', sent: '—', open: null, click: null, reply: null, unsub: null, ab: false, product: 'Acme CRM' },
  { id: 'cp5', channel: 'email', name: 'October product update', status: 'Sent', audience: 'All clients · 1,198', sent: '14 Oct', open: 45.6, click: 6.2, reply: 0.8, unsub: 0.4, ab: false, product: 'Both' },
]

export const CHANNELS = {
  email: { label: 'Email', from: ['Acme Team <hello@acme.com>', 'Sara Ali <sara@acme.com>'], optin: null, unsub: 'An unsubscribe link is added to every email.' },
  whatsapp: { label: 'WhatsApp', from: ['Acme Store · +1 415 555 0142', 'Acme Pay · +44 20 7946 0958'], optin: 812, unsub: 'Only contacts who opted in to WhatsApp marketing. Opt-outs are kept per number.' },
  sms: { label: 'SMS', from: ['Acme Store · Twilio +1 415 555 0199'], optin: 488, unsub: '"Reply STOP to opt out" is added to every message.' },
  messenger: { label: 'Messenger', from: ['Acme (Facebook page)', 'Acme Store (Facebook page)'], optin: 146, unsub: 'People can turn off marketing messages from the conversation at any time.' },
}

// Approved WhatsApp message templates (Meta approval). Variables are {{1}}, {{2}}…
export const WA_TEMPLATES = [
  { id: 'bf_early_access', category: 'Marketing', lang: 'English (US)', status: 'Approved',
    body: 'Hi {{1}}, Black Friday starts early for you. Get {{2}} off everything until Sunday with code {{3}}.', vars: ['first_name', 'discount', 'discount_code'], sample: ['Emma', '20%', 'EARLY20'], button: 'Shop now' },
  { id: 'review_request', category: 'Marketing', lang: 'English (US)', status: 'Approved',
    body: 'Hi {{1}}, your order {{2}} was delivered. How did we do? It takes 30 seconds.', vars: ['first_name', 'order_number'], sample: ['Emma', '#4818'], button: 'Leave a review' },
  { id: 'order_update', category: 'Utility', lang: 'English (US)', status: 'Approved',
    body: 'Hi {{1}}, order {{2}} is on its way with {{3}}. Track it here: {{4}}', vars: ['first_name', 'order_number', 'carrier', 'tracking_link'], sample: ['Emma', '#4818', 'Royal Mail', 'shop.acme.com/t/4818'], button: null },
  { id: 'trial_ending', category: 'Marketing', lang: 'English (US)', status: 'Approved',
    body: 'Hi {{1}}, your Acme CRM trial ends in {{2}} days. Want a quick setup call before it does?', vars: ['first_name', 'days_left'], sample: ['Priya', '3'], button: 'Book a call' },
  { id: 'cart_reminder', category: 'Marketing', lang: 'English (US)', status: 'Pending review',
    body: 'Hi {{1}}, you left {{2}} in your cart. It is still saved for you.', vars: ['first_name', 'cart_items'], sample: ['Omar', 'Reader Pro'], button: 'View cart' },
]

export const SEQUENCES = [
  { id: 's1', name: 'Trial onboarding', from: 'Contact owner\'s mailbox', active: 46, replied: 12, meetings: 7, status: 'on', steps: [
    { id: 'st1', type: 'email', label: 'Welcome + setup guide', meta: 'Template: Trial welcome' },
    { id: 'st2', type: 'wait', label: 'Wait 2 days', meta: 'Business hours only' },
    { id: 'st3', type: 'email', label: 'Import your contacts', meta: 'Template: Import tips' },
    { id: 'st4', type: 'wait', label: 'Wait until weekday', meta: 'Next Tuesday, 09:00 contact time' },
    { id: 'st5', type: 'cond', label: 'If no meeting booked', meta: 'Else: exit' },
    { id: 'st6', type: 'email', label: 'Book a setup call', meta: 'Template: Booking link' },
    { id: 'st7', type: 'task', label: 'Task for owner: call', meta: 'Due same day' },
  ] },
  { id: 's2', name: 'Demo follow-up', from: 'Contact owner\'s mailbox', active: 14, replied: 6, meetings: 3, status: 'on', steps: [
    { id: 'st1', type: 'email', label: 'Recap + recording link', meta: 'Template: Demo recap' },
    { id: 'st2', type: 'wait', label: 'Wait 3 days', meta: 'Any time' },
    { id: 'st3', type: 'email', label: 'Answer open questions', meta: 'Template: Demo questions' },
    { id: 'st4', type: 'wait', label: 'Wait until date', meta: 'Deal close date − 7 days' },
    { id: 'st5', type: 'email', label: 'Proposal nudge', meta: 'Template: Proposal' },
  ] },
  { id: 's3', name: 'Inactive win-back', from: 'sara@acme.com', active: 22, replied: 2, meetings: 0, status: 'on', steps: [
    { id: 'st1', type: 'email', label: 'We miss you', meta: 'Template: Win-back' },
    { id: 'st2', type: 'wait', label: 'Wait until condition', meta: 'Until contact logs in, max 7 days' },
    { id: 'st3', type: 'email', label: 'What changed since you left', meta: 'Template: Changelog digest' },
  ] },
  { id: 's4', name: 'Partner intro', from: 'tanvir@acme.com', active: 0, replied: 0, meetings: 0, status: 'off', steps: [
    { id: 'st1', type: 'email', label: 'Partner programme intro', meta: 'Template: Partner intro' },
    { id: 'st2', type: 'wait', label: 'Wait until date + time', meta: '1 Dec 2026 · 10:00' },
    { id: 'st3', type: 'email', label: 'Partner kit', meta: 'Template: Partner kit' },
  ] },
]

export const TEMPLATES = [
  { id: 'tp1', name: 'Trial welcome', folder: 'Onboarding', subject: 'Welcome to Acme CRM, {{first_name}}', used: 412, open: 62, updated: '3 Nov', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nThanks for starting your Acme CRM trial. Here are the three things most teams set up first:\n\n1. Import your contacts (CSV)\n2. Connect your mailbox\n3. Invite your team\n\nIf you want a hand, book 30 minutes with me: {{booking_link}}\n\n{{sender_name}}' },
  { id: 'tp2', name: 'Import tips', folder: 'Onboarding', subject: 'Moving your contacts over', used: 380, open: 54, updated: '3 Nov', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nMost teams bring their contacts over in under ten minutes. Export a CSV from your current tool and drop it into Contacts → Import.\n\n{{sender_name}}' },
  { id: 'tp3', name: 'Booking link', folder: 'Onboarding', subject: 'Want a quick setup call?', used: 201, open: 58, updated: '28 Oct', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nHappy to walk you through setup. Pick a time that works: {{booking_link}}\n\n{{sender_name}}' },
  { id: 'tp4', name: 'Demo recap', folder: 'Sales', subject: 'Recap from our call', used: 96, open: 71, updated: '10 Nov', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nThanks for your time today. Recording and notes: {{meeting_recording}}\n\nNext steps:\n{{meeting_action_items}}\n\n{{sender_name}}' },
  { id: 'tp5', name: 'Win-back', folder: 'Retention', subject: 'Still using Acme, {{first_name}}?', used: 58, open: 39, updated: '1 Oct', owner: 'Rafi Hasan',
    body: 'Hi {{first_name}},\n\nWe noticed your team hasn\'t logged in for a while. Is there anything we could do better?\n\n{{sender_name}}' },
  { id: 'tp6', name: 'Partner intro', folder: 'Partners', subject: 'Acme partner programme', used: 12, open: 66, updated: '22 Sep', owner: 'Tanvir Ahmed',
    body: 'Hi {{first_name}},\n\nThanks for your interest in partnering with Acme. Here is how the programme works.\n\n{{sender_name}}' },
]

export const FORMS = [
  { id: 'f1', name: 'Request a demo', where: 'acme.com/demo', subs: 184, conv: 12.4, creates: 'Contact (Lead) + Deal', status: 'Live', product: 'Acme CRM' },
  { id: 'f2', name: 'Newsletter signup', where: 'acme.com footer', subs: 942, conv: 3.1, creates: 'Contact (Lead)', status: 'Live', product: 'Both' },
  { id: 'f3', name: 'Acme Pay waitlist', where: 'acmepay.io', subs: 310, conv: 8.7, creates: 'Contact (Lead) + sequence', status: 'Live', product: 'Acme Pay' },
  { id: 'f4', name: 'Partner application', where: 'acme.com/partners', subs: 27, conv: 5.0, creates: 'Contact (Partner)', status: 'Paused', product: 'Both' },
]

export const FORM_SUBMISSIONS = [
  { id: 'fs1', form: 'Request a demo', name: 'Sam Patel', email: 'sam@northwind.io', when: 'Today · 08:12', result: 'Contact created · deal added' },
  { id: 'fs2', form: 'Acme Pay waitlist', name: 'Ivo Novak', email: 'ivo@novak.hr', when: 'Today · 07:40', result: 'Contact created' },
  { id: 'fs3', form: 'Request a demo', name: 'Leo Brandt', email: 'leo@fjordapps.no', when: '9 Nov', result: 'Matched existing contact' },
  { id: 'fs4', form: 'Newsletter signup', name: 'Mei Lin', email: 'mei@lin.studio', when: '9 Nov', result: 'Contact created' },
]

export const SCORE_RULES = [
  { id: 'r1', group: 'Fit', label: 'Company size 50+ employees', pts: 15, on: true },
  { id: 'r2', group: 'Fit', label: 'Job title contains Head, Director, VP, C-level', pts: 10, on: true },
  { id: 'r3', group: 'Fit', label: 'Personal email domain (gmail, outlook)', pts: -10, on: true },
  { id: 'r4', group: 'Engagement', label: 'Visited pricing page', pts: 10, on: true },
  { id: 'r5', group: 'Engagement', label: 'Opened a campaign or sequence email', pts: 3, on: true },
  { id: 'r6', group: 'Engagement', label: 'Replied to an email', pts: 15, on: true },
  { id: 'r7', group: 'Engagement', label: 'Started a chat', pts: 8, on: true },
  { id: 'r8', group: 'Engagement', label: 'Booked a meeting', pts: 20, on: true },
  { id: 'r9', group: 'Engagement', label: 'Submitted a lead form', pts: 12, on: true },
  { id: 'r10', group: 'Decay', label: 'No activity for 30 days', pts: -20, on: true },
  { id: 'r11', group: 'Decay', label: 'Unsubscribed from email', pts: -25, on: false },
]

export const money = (n) => '$' + n.toLocaleString('en-US')
