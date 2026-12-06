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
    last: 'Chat · 21h ago', segment: ['trials-ending'], phone: '+91 98200 41123', role: 'Head of Operations', source: 'Chat widget', created: '2 Nov 2026', seats: '20' },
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
    last: 'Demo booked · today', segment: [], phone: '+44 20 7946 0321', role: 'Product manager', source: 'Lead form · Request a demo', created: '12 Nov 2026', seats: '—' },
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
  // People who write in through Conversations (same name, email, company, country, product and plan as the inbox)
  { id: 'c13', name: 'Nadia Hussain', email: 'nadia@brightlane.co', company: 'Brightlane', country: 'Bangladesh', owner: 'Sara Ali', score: 49,
    products: { 'acme-crm': { s: 'trial', plan: 'Starter', note: '9d left' } }, last: 'Chat · today', segment: [], phone: '—', role: 'Operations manager', source: 'Chat widget', created: '12 Nov 2026', seats: '6' },
  { id: 'c14', name: 'Elena Petrova', email: 'elena@fjordtech.no', company: 'Fjord Tech', country: 'Norway', owner: 'Sara Ali', score: 74,
    products: { 'acme-crm': { s: 'trial', plan: 'Business', note: '5d left' } }, last: 'Email · Mon 16 Nov', segment: [], phone: '—', role: 'Office manager', source: 'Email', created: '8 Nov 2026', seats: '15' },
  { id: 'c15', name: 'Tom Becker', email: 'tom@beckerbikes.de', company: 'Becker Bikes', country: 'Germany', owner: 'Sara Ali', score: null,
    products: { 'acme-pay': { s: 'client', plan: 'Growth' } }, last: 'Chat · Sun 15 Nov', segment: [], phone: '—', role: 'Owner', source: 'Chat widget', created: '9 Jun 2026', seats: '—' },
  { id: 'c16', name: 'David Kim', email: 'david@kimfoods.kr', company: 'Kim Foods', country: 'South Korea', owner: 'Sara Ali', score: null,
    products: { 'acme-pay': { s: 'client', plan: 'Growth' } }, last: 'Request #1024 resolved', segment: [], phone: '—', role: 'Finance manager', source: 'Sales', created: '20 Jan 2026', seats: '—' },
  { id: 'c17', name: 'Hannah Wright', email: 'hannah@wrightcoffee.co.uk', company: 'Wright Coffee', country: 'United Kingdom', owner: 'Sara Ali', score: null,
    products: { 'acme-store': { s: 'client', plan: 'Starter' }, 'acme-pay': { s: 'client', plan: 'Starter' } }, last: 'Email · today', segment: [], phone: '—', role: 'Shop owner', source: 'Email', created: '6 Oct 2026', seats: '—' },
  { id: 'c18', name: 'Carlos Mendes', email: 'carlos@mendestapas.es', company: 'Mendes Tapas', country: 'Spain', owner: 'Sara Ali', score: null,
    products: { 'acme-store': { s: 'client', plan: 'Starter' }, 'acme-pay': { s: 'client', plan: 'Starter' } }, last: 'WhatsApp · today', segment: [], phone: '—', role: 'Owner', source: 'WhatsApp', created: '3 Nov 2026', seats: '—' },
  { id: 'c19', name: 'Zoe Martin', email: 'hello@zoeflowers.studio', company: 'Zoe Flowers Studio', country: 'Ireland', owner: 'Sara Ali', score: null,
    products: { 'acme-store': { s: 'client', plan: 'Starter' }, 'acme-pay': { s: 'client', plan: 'Starter' } }, last: 'Instagram DM · today', segment: [], phone: '—', role: 'Owner', source: 'Instagram', created: '14 Sep 2026', seats: '—' },
  { id: 'c20', name: 'Ivan Petrov', email: 'ivan@tallinnpay.ee', company: 'Tallinn Pay', country: 'Estonia', owner: 'Sara Ali', score: null,
    products: { 'acme-pay': { s: 'client', plan: 'Growth' } }, last: 'Telegram · today', segment: [], phone: '—', role: 'Head of payments', source: 'Sales', created: '2 Jul 2026', seats: '—' },
  { id: 'c21', name: 'Beth Collins', email: 'beth@collinsflorals.com', company: 'Collins Florals', country: 'United States', owner: 'Sara Ali', score: null,
    products: { 'acme-store': { s: 'client', plan: 'Starter' }, 'acme-pay': { s: 'client', plan: 'Starter' } }, last: 'SMS · today', segment: [], phone: '—', role: 'Owner', source: 'SMS', created: '5 Nov 2026', seats: '—' },
  { id: 'c22', name: 'Farhana Rahman', email: 'farhana@dhakabrew.com.bd', company: 'Dhaka Brew', country: 'Bangladesh', owner: 'Rafi Hasan', score: null,
    products: { 'acme-store': { s: 'client' } }, last: 'WhatsApp · today', segment: [], phone: '—', role: 'Store customer', source: 'Shopify', created: '11 Nov 2026', seats: '—' },
  { id: 'c23', name: 'Olena Kovalenko', email: 'olena@kavakyiv.com.ua', company: 'Kava Kyiv', country: 'Ukraine', owner: 'Sara Ali', score: null,
    products: { 'acme-store': { s: 'client', plan: 'Starter' }, 'acme-pay': { s: 'client', plan: 'Starter' } }, last: 'Viber · today', segment: [], phone: '—', role: 'Owner', source: 'Viber', created: '9 Nov 2026', seats: '—' },
  { id: 'c24', name: 'Ravi Kumar', email: 'ravi@quantalabs.in', company: 'Quanta Labs', country: 'India', owner: 'Sara Ali', score: null,
    products: { 'acme-crm': { s: 'client', plan: 'Business' } }, last: 'Campaign reply · 12 Nov', segment: [], phone: '—', role: 'Engineering manager', source: 'Sales', created: '7 Apr 2025', seats: '20' },
  { id: 'c25', name: 'Mateo Alvarez', email: 'mateo@fintraq.mx', company: 'Fintraq', country: 'Mexico', owner: 'Sara Ali', score: null,
    products: { 'acme-pay': { s: 'client', plan: 'Growth' } }, last: 'Discord · today', segment: [], phone: '—', role: 'Developer', source: 'Discord', created: '18 Mar 2026', seats: '—' },
  // Created by lead forms, and the contact of the lost Orbit Labs deal
  { id: 'c26', name: 'Ivo Novak', email: 'ivo@novak.hr', company: '—', country: 'Croatia', owner: 'Sara Ali', score: 12,
    products: { 'acme-pay': { s: 'visitor' } }, last: 'Form · today 07:40', segment: [], phone: '—', role: '—', source: 'Lead form · Acme Pay waitlist', created: '17 Nov 2026', seats: '—' },
  { id: 'c27', name: 'Mei Lin', email: 'mei@lin.studio', company: '—', country: 'Singapore', owner: 'Sara Ali', score: 15,
    products: { 'acme-crm': { s: 'trial', plan: 'Starter', note: '6d left' } }, last: 'Email bounced · 10 Nov', segment: [], phone: '—', role: 'Designer', source: 'Lead form · Newsletter signup', created: '9 Nov 2026', seats: '1' },
  { id: 'c28', name: 'Tom Hale', email: 'tom@orbitlabs.io', company: 'Orbit Labs', country: 'United States', owner: 'Sara Ali', score: 22,
    products: { 'acme-crm': { s: 'visitor' } }, last: 'Deal lost · 4 Nov', segment: [], phone: '—', role: 'Head of sales', source: 'Sales', created: '6 Oct 2026', seats: '10' },
  // A second record for Priya from a webinar sign-up with her personal email (same phone): Manage duplicates finds it.
  { id: 'c29', name: 'P. Mehta', email: 'priya.mehta@gmail.com', company: '—', country: 'India', owner: 'Tanvir Ahmed', score: 6,
    products: { 'acme-crm': { s: 'visitor' } }, last: 'Webinar sign-up · 5 Nov', segment: [], phone: '+91 98200 41123', role: '—', source: 'Webinar sign-up', created: '5 Nov 2026', seats: '—' },
]

// Channels used, SaaS user attributes & events (from the identify call), store orders.
const CONTACT_EXTRA = {
  c1: { useCase: 'Sales pipeline + support', tz: 'GMT+5:30', channels: [['Website chat', 'Today'], ['Email', '15 Nov'], ['WhatsApp', '12 Nov']], attrs: { plan: 'Business (trial)', signup: '2 Nov 2026', seen: '2h ago', events: ['Imported contacts', 'Connected mailbox', 'Invited 4 teammates'] } },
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
  c13: { channels: [['Website chat', 'Today']], attrs: { plan: 'Starter (trial)', signup: '12 Nov 2026', seen: '1h ago', events: ['Imported contacts'] } },
  c14: { channels: [['Email', '16 Nov']], attrs: { plan: 'Business (trial)', signup: '8 Nov 2026', seen: '1d ago', events: ['Viewed pricing', 'Invited 3 teammates'] } },
  c15: { channels: [['Website chat', '15 Nov']] },
  c16: { channels: [['Website chat', '5 Nov']] },
  c17: { channels: [['Email', 'Today']] },
  c18: { channels: [['WhatsApp', 'Today']] },
  c19: { channels: [['Instagram DM', 'Today']] },
  c20: { channels: [['Telegram', 'Today']] },
  c21: { channels: [['SMS', 'Today']] },
  c22: { channels: [['WhatsApp', 'Today']], orders: { store: 'Acme Store · Shopify', count: 1, ltv: 116, aov: 116, last: '11 Nov', recent: [
    { n: '#4790', date: '11 Nov', items: 'Reader Mini, Charging dock', total: 116, pay: 'Paid', ful: 'Shipped', track: 'DHL 4790221835' },
  ] } },
  c23: { channels: [['Viber', 'Today']] },
  c24: { channels: [['Email', '12 Nov']], attrs: { plan: 'Business', signup: '7 Apr 2025', seen: '2d ago', events: ['Exported report'] } },
  c25: { channels: [['Discord', 'Today']] },
  c26: { channels: [] },
  c27: { channels: [['Email', '10 Nov']] },
  c28: { channels: [['Email', '4 Nov']] },
  c29: { channels: [['Email', '5 Nov']] },
  c12: { channels: [['Website chat', '1d ago'], ['Instagram DM', '15 Nov']],
    orders: { store: 'Acme Store · Shopify', count: 0, ltv: 0, aov: 0, last: '—', cart: { items: 'Reader Pro, Protective case', value: 149, when: '16 Nov · 21:14' }, recent: [] } },
}

// Marketing consent per channel (Klaviyo style). Contacts not listed here get theirs from how they came in (crm/store.js consentOf).
// s: subscribed | never | unsubscribed
const CONSENT = {
  c9: { email: { s: 'unsubscribed', when: '20 Oct 2026', how: 'Unsubscribe link in "October product update"' } },
  c11: { sms: { s: 'unsubscribed', when: '3 Nov 2026', how: 'Replied STOP' } },
  c27: { email: { s: 'subscribed', when: '9 Nov 2026', how: 'Double opt-in · Newsletter signup' } },
}
export const CONTACTS = BASE_CONTACTS.map((c) => ({ channels: [], ...c, ...CONTACT_EXTRA[c.id], ...(CONSENT[c.id] ? { consent: CONSENT[c.id] } : {}) }))

// size: contacts in the whole workspace (the list on this page is a sample of them). Campaign audiences use it.
// Membership on the Contacts page: `segment` on the contact, or a rule in crm/store.js (clients, leads, hot…).
export const SEGMENTS = [
  { id: 'all', label: 'All contacts', size: 2463 },
  { id: 'clients', label: 'All clients', size: 1240 },
  { id: 'leads', label: 'Leads and trials', size: 823 },
  { id: 'pay-clients', label: 'Acme Pay clients', size: 610 },
  { id: 'trials-ending', label: 'Trials ending this week', size: 38 },
  { id: 'hot', label: 'Hot leads' },
  { id: 'vip', label: 'VIP', size: 64 },
  { id: 'at-risk', label: 'At risk', size: 112 },
  { id: 'abandoned', label: 'Abandoned cart (7 days)', size: 86 },
  { id: 'repeat', label: 'Repeat buyers (3+ orders)', size: 940 },
  { id: 'paid-idle', label: 'Paid plan · not seen 14 days', size: 73 },
  // Saved by a person (conds): only its owner can change or delete it; others save a copy.
  { id: 'seg-uk-ie', label: 'UK and Ireland contacts', owner: 'Sara Ali', match: 'any', conds: [{ id: 1, f: 'Country', op: 'is', v: 'United Kingdom' }, { id: 2, f: 'Country', op: 'is', v: 'Ireland' }] },
]
// Segments a contact can be added to by hand (bulk action). The others are worked out from rules or conditions.
export const LIST_SEGMENTS = ['trials-ending', 'vip', 'at-risk', 'abandoned', 'repeat', 'paid-idle']

// Fields a segment can filter on, grouped the way the segment builder shows them. Each one is checked against the contact.
export const SEGMENT_FIELDS = [
  { group: 'Contact', fields: ['Status on product', 'Owner', 'Country', 'Lead score', 'Channel used'] },
  { group: 'User attributes & events', fields: ['Plan', 'Seats', 'Event performed'] },
  { group: 'Ecommerce', fields: ['Orders count', 'Total spent', 'Abandoned cart', 'Product purchased'] },
]

// How each scored contact got its score (newest first). Fit + engagement = the lead score; decay lowers engagement only.
// [date, rule label, points, 'fit' | 'eng']
export const SCORE_HISTORY = {
  c1: [['16 Nov', 'Booked a meeting · Product demo', 20, 'eng'], ['15 Nov', 'Opened a sequence email', 3, 'eng'], ['13 Nov', 'Opened a sequence email', 3, 'eng'], ['10 Nov', 'Booked a meeting · Discovery call', 20, 'eng'], ['5 Nov', 'Opened a sequence email', 3, 'eng'], ['2 Nov', 'Started a chat', 8, 'eng'], ['2 Nov', 'Job title contains Head', 10, 'fit'], ['2 Nov', 'Company size 50+ employees', 15, 'fit']],
  c5: [['Today', 'Started a chat', 8, 'eng'], ['16 Nov', 'Booked a meeting · Product demo', 20, 'eng'], ['16 Nov', 'Opened an email', 3, 'eng'], ['14 Nov', 'Opened an email', 3, 'eng'], ['13 Nov', 'Opened an email', 3, 'eng'], ['12 Nov', 'Submitted a lead form · Request a demo', 12, 'eng'], ['12 Nov', 'Company size 50+ employees', 15, 'fit']],
  c7: [['Today', 'Opened a sequence email', 3, 'eng'], ['16 Nov', 'Visited pricing page', 10, 'eng'], ['16 Nov', 'Replied to an email', 15, 'eng'], ['14 Nov', 'Opened a sequence email', 3, 'eng'], ['12 Nov', 'Replied to an email', 15, 'eng'], ['11 Nov', 'Opened a sequence email', 3, 'eng'], ['9 Nov', 'Visited pricing page', 10, 'eng'], ['9 Nov', 'Submitted a lead form · Request a demo', 12, 'eng']],
  c10: [['16 Nov', 'Visited pricing page', 10, 'eng'], ['16 Nov', 'Started a chat', 8, 'eng'], ['12 Nov', 'Opened a sequence email', 3, 'eng'], ['9 Nov', 'Opened a sequence email', 3, 'eng'], ['6 Nov', 'Opened a sequence email', 3, 'eng'], ['4 Nov', 'Opened a sequence email', 3, 'eng'], ['3 Nov', 'Opened a sequence email', 3, 'eng'], ['2 Nov', 'Company size 50+ employees', 15, 'fit']],
  c13: [['Today', 'Started a chat', 8, 'eng'], ['16 Nov', 'Started a chat', 8, 'eng'], ['14 Nov', 'Replied to an email', 15, 'eng'], ['12 Nov', 'Visited pricing page', 10, 'eng'], ['12 Nov', 'Started a chat', 8, 'eng']],
  c14: [['16 Nov', 'Replied to an email', 15, 'eng'], ['16 Nov', 'Opened an email', 3, 'eng'], ['13 Nov', 'Booked a meeting · Discovery call', 20, 'eng'], ['12 Nov', 'Replied to an email', 15, 'eng'], ['10 Nov', 'Opened an email', 3, 'eng'], ['9 Nov', 'Visited pricing page', 10, 'eng'], ['8 Nov', 'Started a chat', 8, 'eng']],
  c26: [['Today', 'Submitted a lead form · Acme Pay waitlist', 12, 'eng']],
  c27: [['9 Nov', 'Opened an email', 3, 'eng'], ['9 Nov', 'Submitted a lead form · Newsletter signup', 12, 'eng']],
  c28: [['21 Oct', 'Opened an email', 3, 'eng'], ['15 Oct', 'Opened an email', 3, 'eng'], ['9 Oct', 'Opened an email', 3, 'eng'], ['6 Oct', 'Opened an email', 3, 'eng'], ['6 Oct', 'Job title contains Head', 10, 'fit']],
  c29: [['5 Nov', 'Opened an email', 3, 'eng'], ['5 Nov', 'Opened an email', 3, 'eng'], ['5 Nov', 'Personal email domain', -10, 'fit'], ['5 Nov', 'Signed up for a webinar', 10, 'eng']],
}

// Leads and trials by score (823 in total). The hot threshold in Lead scoring decides how many count as hot.
export const SCORE_DIST = [['0–19', 214], ['20–39', 388], ['40–59', 162], ['60–79', 47], ['80–100', 12]]

// Timeline for the contact record (keyed by contact id; others get a short generic one)
export const TIMELINE = {
  c1: [
    { id: 't2', kind: 'chat', when: 'Yesterday · 16:42', title: 'Chat thread · "Does your platform support SAML SSO?"', body: 'Rafi Hasan shared the KB article "Setting up SAML SSO". Waiting on Priya\'s IdP metadata.', who: 'Rafi Hasan', thread: true },
    { id: 't1', kind: 'meeting', when: 'Yesterday · 16:30', title: 'Demo booked · Product demo (45 min)', body: 'Booked via chat with /book-call · Native EzyDesk meeting · Thu 19 Nov 11:00', who: 'Sara Ali' },
    { id: 't3', kind: 'email', when: '15 Nov · 09:10', title: 'Email opened 2x · "Moving your contacts over"', body: 'Sequence: Trial onboarding · email 2 of 3 · sent from sara@acme.com', who: 'Sara Ali' },
    { id: 't6', kind: 'deal', when: '12 Nov · 14:40', title: 'Deal stage changed · Kite HQ · 20 seats', body: 'Demo → Proposal (suggested by the meeting AI notes)', who: 'Sara Ali', deal: 'd1' },
    { id: 't9', kind: 'tag', when: '12 Nov · 14:35', title: 'Trial extended on Acme CRM', body: 'Ends Fri 20 Nov instead of Mon 16 Nov, to cover the demo on Thu 19 Nov', who: 'Sara Ali' },
    { id: 't4', kind: 'meeting', when: '12 Nov · 14:00', title: 'Meeting · Discovery call (32 min, recorded)', body: 'AI summary: evaluating 3 vendors, needs SSO and audit logs, decision by 30 Nov.', who: 'Sara Ali', rec: 'm1' },
    { id: 't5', kind: 'request', when: '10 Nov · 12:20', title: 'Request #1030 · Bulk import stuck at 80%', body: '5k-row CSV import stalls at 80%. Open, not assigned yet.', who: 'Chat widget', req: 1030 },
    { id: 't8', kind: 'note', when: '2 Nov · 08:31', title: 'Note', body: 'Came in through the pricing page widget. Team of ~20, moving off spreadsheets.', who: 'Sara Ali' },
    { id: 't7', kind: 'tag', when: '2 Nov · 08:30', title: 'Status changed on Acme CRM', body: 'Lead → Trial (Business, 14 days)', who: 'Automation' },
  ],
  c11: [
    { id: 't1', kind: 'chat', when: 'Today · 10:00', title: 'WhatsApp · reply to "Order delivered: how was it?"', body: 'Said everything arrived fine and asked if the Sage Reader Mini is back in stock. Open in the inbox, assigned to Rafi Hasan.', who: 'Emma Clarke', thread: true },
    { id: 't2', kind: 'chat', when: '9 Nov · 10:00', title: 'WhatsApp campaign · "Order delivered: how was it?"', body: 'Read · clicked Leave a review', who: 'Campaign' },
    { id: 't4', kind: 'chat', when: '6 Nov · 18:20', title: 'Instagram DM · story reply', body: 'Asked if the Reader Mini comes in sage. Sent product card.', who: 'Rafi Hasan' },
    { id: 't3', kind: 'request', when: '29 Oct · 14:05', title: 'Request #1019 · Return for order #4610', body: 'Return approved, full refund $98 issued in Shopify. System note added.', who: 'Rafi Hasan', req: 1019 },
    { id: 't5', kind: 'note', when: '4 Mar 2025', title: 'Contact created', body: 'Source: Shopify (first order #2214)', who: 'System' },
  ],
}
/** Contacts without a written history start with the one thing that is known: how they were created. */
export const genericTimeline = (c) => [
  { id: 'g4', kind: 'note', when: c.created, title: 'Contact created', body: `Source: ${c.source}`, who: 'System' },
]

// Seeds for the shared task list (data/crm.js adds them to data/tasks.js, so they also show in My work).
export const TASKS = [
  { id: 'k1', contact: 'c1', title: 'Send SSO setup docs', due: 'Today', owner: 'Rafi Hasan', from: 'Meeting action item', done: false },
  { id: 'k2', contact: 'c1', title: 'Pricing for 20 seats', due: 'Wed 18 Nov', owner: 'Sara Ali', from: 'Meeting action item', done: false },
  { id: 'k3', contact: 'c1', title: 'Check in before trial ends', due: 'Fri 20 Nov', owner: 'Sara Ali', from: 'Manual', done: false },
  { id: 'k4', contact: 'c5', title: 'Prepare Northwind demo workspace', due: 'Thu 19 Nov', owner: 'Sara Ali', from: 'Manual', done: false },
  { id: 'k5', contact: 'c9', title: 'Re-engagement call', due: 'Overdue · 13 Nov', owner: 'Rafi Hasan', from: 'Lead scoring rule', done: false },
]

// Contacts, open requests and open deals of a company are counted live from those lists (see crm/store.js), not stored here.
const BASE_COMPANIES = [
  { id: 'co1', name: 'Kite HQ', domain: 'kitehq.com', health: 'good', status: 'Trial · Acme CRM Business', owner: 'Sara Ali', country: 'India', employees: '50–100' },
  { id: 'co2', name: 'Carter & Co', domain: 'carterco.us', health: 'watch', status: 'Client · Acme Pay Business', owner: 'Sara Ali', country: 'United States', employees: '100–250' },
  { id: 'co3', name: 'Rossi Labs', domain: 'rossilabs.it', health: 'good', status: 'Client · Acme CRM Enterprise', owner: 'Rafi Hasan', country: 'Italy', employees: '250–500' },
  { id: 'co4', name: 'Lopez Partners', domain: 'lopezpartners.mx', health: 'good', status: 'Partner', owner: 'Tanvir Ahmed', country: 'Mexico', employees: '10–50' },
  { id: 'co5', name: 'Northwind', domain: 'northwind.io', health: 'new', status: 'Lead · Acme Pay', owner: 'Sara Ali', country: 'United Kingdom', employees: '100–250' },
  { id: 'co6', name: 'Hoshi', domain: 'hoshi.jp', health: 'good', status: 'Client · both products', owner: 'Arif Sarkar', country: 'Japan', employees: '500+' },
  { id: 'co7', name: 'Fjord Apps', domain: 'fjordapps.no', health: 'new', status: 'Trial · Acme CRM Business', owner: 'Sara Ali', country: 'Norway', employees: '1–10' },
  { id: 'co9', name: 'Lagos Made', domain: 'lagosmade.ng', health: 'watch', status: 'Client · Acme CRM Starter', owner: 'Tanvir Ahmed', country: 'Nigeria', employees: '10–50' },
  { id: 'co8', name: 'Weiss Digital', domain: 'weissdigital.de', health: 'risk', status: 'Inactive · Acme CRM Starter', owner: 'Rafi Hasan', country: 'Germany', employees: '10–50' },
  { id: 'co10', name: 'Brightway', domain: 'brightway.com', health: 'new', status: 'Lead · Acme CRM', owner: 'Tanvir Ahmed', country: 'Mexico', employees: '10–50' },
  { id: 'co11', name: 'Orbit Labs', domain: 'orbitlabs.io', health: 'new', status: 'Lead · Acme CRM', owner: 'Sara Ali', country: 'United States', employees: '10–50' },
]
const PNAME = { 'acme-crm': 'Acme CRM', 'acme-pay': 'Acme Pay', 'acme-store': 'Acme Store' }
// Every other contact with a company gets its account too (grouped by email domain).
const autoCompany = (c, i) => {
  const [pid, st] = Object.entries(c.products)[0] || []
  const s = STATUS[st?.s]?.label
  return {
    id: `co${20 + i}`, name: c.company, domain: c.email.split('@')[1], health: ['visitor', 'trial'].includes(st?.s) ? 'new' : 'good',
    status: [s, [PNAME[pid], st?.plan].filter(Boolean).join(' ')].filter(Boolean).join(' · '), owner: c.owner, country: c.country, employees: '—',
  }
}
export const COMPANIES = [
  ...BASE_COMPANIES,
  ...CONTACTS.filter((c) => c.company !== '—' && !BASE_COMPANIES.some((co) => co.name === c.company)).map(autoCompany),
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

// Per stage: days without activity before a deal shows as idle (Pipedrive "rotting"), and the fields a deal needs to enter it.
// boardCards: the cards the delivery board of a won deal starts with ({contact} is filled in).
export const DEAL_FIELDS = { value: 'Value', close: 'Close date', next: 'Next step' }
export const PIPELINE_RULES = {
  'new-business': {
    rot: { qualified: 14, demo: 7, proposal: 7, negotiation: 5 },
    required: { proposal: ['value', 'close'], negotiation: ['value', 'close', 'next'] },
  },
  expansion: {
    rot: { identified: 21, scoping: 10, agreed: 7 },
    required: { agreed: ['value', 'close'] },
  },
  boardCards: ['Kick-off call with {contact}', 'Set up the workspace and import data', 'Train the team', 'Check in after 30 days'],
}

// event: the calendar event behind "next". activity: newest first. wonAt / boardId are set when a deal is won.
export const DEALS = [
  { id: 'd1', pipeline: 'new-business', stage: 'proposal', name: 'Kite HQ · 20 seats', company: 'Kite HQ', contact: 'Priya Mehta', product: 'Acme CRM', value: 4800, owner: 'Sara Ali', close: '30 Nov', next: 'Demo · Thu 19 Nov 11:00', event: 'e12',
    activity: [['12 Nov', 'Moved from Demo to Proposal by Sara'], ['2 Nov', 'Deal created from a chat by Sara']] },
  { id: 'd2', pipeline: 'new-business', stage: 'demo', name: 'Northwind · payments rollout', company: 'Northwind', contact: 'Sam Patel', product: 'Acme Pay', value: 14000, owner: 'Sara Ali', close: '15 Dec', next: 'Demo · today 15:00', event: 'e8',
    activity: [['16 Nov', 'Moved from Qualified to Demo by Sara'], ['12 Nov', 'Deal created by the form "Request a demo"']] },
  { id: 'd3', pipeline: 'new-business', stage: 'qualified', name: 'Fjord Apps · team plan', company: 'Fjord Apps', contact: 'Leo Brandt', product: 'Acme CRM', value: 3200, owner: 'Sara Ali', close: '20 Dec', next: 'Sequence step 3',
    activity: [['9 Nov', 'Deal created by Sara']] },
  { id: 'd4', pipeline: 'new-business', stage: 'negotiation', name: 'Lagos Made · Acme Pay win-back', company: 'Lagos Made', contact: 'Grace Okafor', product: 'Acme Pay', value: 6500, owner: 'Tanvir Ahmed', close: '28 Nov', next: 'Send revised terms',
    activity: [['10 Nov', 'Moved from Proposal to Negotiation by Tanvir'], ['21 Oct', 'Deal created by Tanvir']] },
  { id: 'd5', pipeline: 'new-business', stage: 'qualified', name: 'Brightway · pilot', company: 'Brightway', contact: 'Ana Lopez', product: 'Acme CRM', value: 2400, owner: 'Tanvir Ahmed', close: '10 Jan', next: 'Intro call',
    activity: [['13 Nov', 'Deal created by Tanvir · referred by Lopez Partners']] },
  { id: 'd11', pipeline: 'new-business', stage: 'proposal', name: 'Fjord Tech · 15 seats', company: 'Fjord Tech', contact: 'Elena Petrova', product: 'Acme CRM', value: 7200, owner: 'Sara Ali', close: '27 Nov', next: 'Call about the annual quote',
    activity: [['16 Nov', 'Quote Q-2291 sent · moved to Proposal by Sara'], ['8 Nov', 'Deal created by Sara']] },
  { id: 'd6', pipeline: 'new-business', stage: 'won', name: 'Hoshi · Acme CRM add-on', company: 'Hoshi', contact: 'Yuki Tanaka', product: 'Acme CRM', value: 21000, owner: 'Arif Sarkar', close: '12 Nov', next: '', project: 'Hoshi onboarding', wonAt: '12 Nov',
    activity: [['12 Nov', 'Won · board "Hoshi onboarding" created'], ['29 Oct', 'Moved from Proposal to Negotiation by Arif'], ['6 Oct', 'Deal created by Arif']] },
  { id: 'd7', pipeline: 'new-business', stage: 'lost', name: 'Orbit Labs · 10 seats', company: 'Orbit Labs', contact: 'Tom Hale', product: 'Acme CRM', value: 4800, owner: 'Sara Ali', close: '4 Nov', next: '', reason: 'Went with competitor',
    activity: [['4 Nov', 'Marked lost by Sara · Went with competitor'], ['6 Oct', 'Deal created by Sara']] },
  { id: 'd8', pipeline: 'expansion', stage: 'scoping', name: 'Rossi Labs · +40 seats', company: 'Rossi Labs', contact: 'Marco Rossi', product: 'Acme CRM', value: 18000, owner: 'Rafi Hasan', close: '18 Dec', next: 'Phase 2 check-in · Thu 19 Nov 16:00', event: 'e13',
    activity: [['5 Nov', 'Moved from Identified to Scoping by Rafi'], ['3 Nov', 'Deal created after the consultation by Rafi']] },
  { id: 'd9', pipeline: 'expansion', stage: 'identified', name: 'Carter & Co · Acme CRM', company: 'Carter & Co', contact: 'John Carter', product: 'Acme CRM', value: 7200, owner: 'Sara Ali', close: '29 Jan', next: 'Book discovery call',
    activity: [['11 Nov', 'Deal created by Sara']] },
  { id: 'd10', pipeline: 'expansion', stage: 'agreed', name: 'Hoshi · Japan entity', company: 'Hoshi', contact: 'Yuki Tanaka', product: 'Acme Pay', value: 12500, owner: 'Arif Sarkar', close: '25 Nov', next: 'Countersign',
    activity: [['13 Nov', 'Moved from Scoping to Agreed by Arif'], ['20 Oct', 'Deal created by Arif']] },
]

// channel: email | whatsapp | sms | messenger. For chat channels "open" is the read rate. recipients: how many get it.
// Rates are percentages of recipients; links: [label, share of the clicks]. Counts on the page are worked out from these.
export const CAMPAIGNS = [
  { id: 'cp1', channel: 'email', name: "What's new in November", status: 'Sent', segment: 'All clients', recipients: 1240, sent: '12 Nov', sentKey: '2026-11-12', open: 48.2, click: 7.9, reply: 1.1, unsub: 0.3, product: 'Both',
    ab: true, abSize: 20, abMetric: 'Open rate', abWait: '4 hours', subject: "November at Acme: what's new", subjectB: 'Six updates you asked for', abOpen: [52.3, 43.9], links: [['acme.com/changelog', 0.62], ['help.acme.com/reports', 0.38]] },
  { id: 'cp6', channel: 'whatsapp', name: 'Black Friday early access', status: 'Scheduled', segment: 'Repeat buyers (3+ orders)', recipients: 310, sent: 'Fri 20 Nov · 09:00', date: '2026-11-20', time: '09:00', open: null, click: null, reply: null, unsub: null, ab: false, product: 'Acme Store', template: 'bf_early_access', from: 'Acme Store · +1 415 555 0142' },
  { id: 'cp2', channel: 'email', name: 'Acme Pay: faster payouts', status: 'Scheduled', segment: 'Acme Pay clients', recipients: 610, sent: 'Thu 19 Nov · 10:00', date: '2026-11-19', time: '10:00', open: null, click: null, reply: null, unsub: null, ab: false, product: 'Acme Pay',
    subject: 'Payouts now arrive the next business day', body: 'Hi {{first_name}},\n\nFrom 1 December, Acme Pay payouts reach your bank the next business day instead of in three.\n\nNothing to change on your side.\n\nThe Acme Pay team' },
  { id: 'cp3', channel: 'email', name: 'Trial ending: 3 tips', status: 'Sending', segment: 'Trials ending this week', recipients: 38, sent: 'Today', sentKey: '2026-11-17', open: 31.0, click: 9.4, reply: 2.6, unsub: 0, ab: false, product: 'Acme CRM',
    subject: 'Your trial ends Friday: 3 quick tips', links: [['acme.com/trial-tips', 0.75], ['acme.ezydesk.com/book/setup', 0.25]] },
  { id: 'cp7', channel: 'sms', name: 'Payout schedule change', status: 'Sent', segment: 'Acme Pay clients', recipients: 120, sent: '10 Nov', sentKey: '2026-11-10', delivered: 98.4, open: null, click: 4.1, reply: 3.2, unsub: 0.6, ab: false, product: 'Acme Pay', from: 'Acme Pay · Twilio +44 7700 900 245', links: [['acmepay.io/payouts', 1]] },
  { id: 'cp8', channel: 'whatsapp', name: 'Order delivered: how was it?', status: 'Sent', segment: 'Delivered last 7 days', recipients: 264, sent: '9 Nov', sentKey: '2026-11-09', delivered: 97.3, held: 5, open: 88.6, click: 21.3, reply: 9.8, unsub: 0.4, ab: false, product: 'Acme Store', template: 'review_request', from: 'Acme Store · +1 415 555 0142', links: [['Button: Leave a review', 1]] },
  { id: 'cp9', channel: 'messenger', name: 'Reporting webinar reminder', status: 'Draft', segment: 'All contacts', recipients: 146, sent: '—', open: null, click: null, reply: null, unsub: null, ab: false, product: 'Acme CRM',
    body: 'Hi {{first_name}}, our reporting webinar starts Thursday at 15:00 GMT. Want a seat?', button: 'Save my seat' },
  { id: 'cp4', channel: 'email', name: 'Webinar invite: reporting', status: 'Draft', segment: 'Leads and trials', recipients: 823, sent: '—', open: null, click: null, reply: null, unsub: null, ab: false, product: 'Acme CRM',
    subject: 'Live webinar: reports your team will read', body: 'Hi {{first_name}},\n\nJoin us on Thursday at 15:00 GMT for a 30-minute walk through the new reports.\n\n{{sender_name}}' },
  { id: 'cp5', channel: 'email', name: 'October product update', status: 'Sent', segment: 'All clients', recipients: 1198, sent: '14 Oct', sentKey: '2026-10-14', open: 45.6, click: 6.2, reply: 0.8, unsub: 0.4, ab: false, product: 'Both',
    subject: 'October at Acme: what changed', links: [['acme.com/changelog', 0.7], ['help.acme.com/imports', 0.3]] },
].map((c) => ({ ...c, audience: `${c.segment} · ${c.recipients.toLocaleString('en-US')}${c.channel === 'email' ? '' : ' opted in'}` }))

// rate: share of a segment that can be reached on the channel (opted in, with a number or a Page conversation).
export const CHANNELS = {
  email: { label: 'Email', from: ['Acme Team <hello@acme.com>', 'Sara Ali <sara@acme.com>'], rate: 1, optin: null, unsub: 'An unsubscribe link is added to every email. Unsubscribed contacts are skipped.' },
  whatsapp: { label: 'WhatsApp', from: ['Acme Store · +1 415 555 0142', 'Acme CRM · +1 415 555 0178', 'Acme Pay · +44 20 7946 0958'], rate: 0.33, optin: 812, unsub: 'Only contacts who opted in to WhatsApp marketing. Opt-outs are kept per number.' },
  sms: { label: 'SMS', from: ['Acme Store · Twilio +1 415 555 0199', 'Acme Pay · Twilio +44 7700 900 245'], rate: 0.1982, optin: 488, unsub: '"Reply STOP to opt out" is added to every message.' },
  messenger: { label: 'Messenger', from: ['Acme (Facebook page)', 'Acme Store (Facebook page)'], rate: 0.0593, optin: 146, unsub: 'People can turn off marketing messages from the conversation at any time.' },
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

// Email steps point at a template (tpl: id in TEMPLATES). total: everyone enrolled so far (the reply rate uses it).
const SEQ_SET = { stopReply: true, stopMeeting: true, stopChat: false, businessDays: true, window: '09:00–17:00 contact time' }
export const SEQUENCES = [
  { id: 's1', name: 'Trial onboarding', from: 'Contact owner\'s mailbox', trigger: 'Status on Acme CRM changes to Trial', active: 46, total: 58, replied: 12, meetings: 7, status: 'on', set: SEQ_SET, steps: [
    { id: 'st1', type: 'email', label: 'Welcome + setup guide', tpl: 'tp1' },
    { id: 'st2', type: 'wait', label: 'Wait 2 days', meta: 'Business hours only' },
    { id: 'st3', type: 'email', label: 'Import your contacts', tpl: 'tp2' },
    { id: 'st4', type: 'wait', label: 'Wait until weekday', meta: 'Next Tuesday, 09:00 contact time' },
    { id: 'st5', type: 'cond', label: 'If no meeting booked', meta: 'Else: exit' },
    { id: 'st6', type: 'email', label: 'Book a setup call', tpl: 'tp3' },
    { id: 'st7', type: 'task', label: 'Task for owner: call', meta: 'Due same day' },
  ] },
  { id: 's2', name: 'Demo follow-up', from: 'Contact owner\'s mailbox', trigger: 'Meeting of type Product demo completed', active: 14, total: 20, replied: 6, meetings: 3, status: 'on', set: SEQ_SET, steps: [
    { id: 'st1', type: 'email', label: 'Recap + recording link', tpl: 'tp4' },
    { id: 'st2', type: 'wait', label: 'Wait 3 days', meta: 'Any time' },
    { id: 'st3', type: 'email', label: 'Answer open questions', tpl: 'tp7' },
    { id: 'st4', type: 'wait', label: 'Wait until date', meta: 'Deal close date − 7 days' },
    { id: 'st5', type: 'email', label: 'Proposal nudge', tpl: 'tp8' },
  ] },
  { id: 's3', name: 'Inactive win-back', from: 'sara@acme.com', trigger: 'Status changes to Inactive', active: 22, total: 24, replied: 2, meetings: 0, status: 'on', set: SEQ_SET, steps: [
    { id: 'st1', type: 'email', label: 'We miss you', tpl: 'tp5' },
    { id: 'st2', type: 'wait', label: 'Wait until condition', meta: 'Until contact logs in, max 7 days' },
    { id: 'st3', type: 'email', label: 'What changed since you left', tpl: 'tp9' },
  ] },
  { id: 's4', name: 'Partner intro', from: 'tanvir@acme.com', trigger: 'Added by hand', active: 0, total: 0, replied: 0, meetings: 0, status: 'off', set: SEQ_SET, steps: [
    { id: 'st1', type: 'email', label: 'Partner programme intro', tpl: 'tp6' },
    { id: 'st2', type: 'wait', label: 'Wait until date + time', meta: '1 Dec 2026 · 10:00' },
    { id: 'st3', type: 'email', label: 'Partner kit', tpl: 'tp10' },
  ] },
]
// Who is in each sequence (latest first). contact: id in CONTACTS.
export const SEQ_ENROLLED = {
  s1: [
    { id: 'e1', contact: 'c1', step: 'Email 2', next: 'Exited', st: 'Replied' },
    { id: 'e2', contact: 'c10', step: 'Wait until weekday', next: 'Tue 24 Nov · 09:00', st: 'Active' },
    { id: 'e3', contact: 'c7', step: 'Email 2', next: 'Thu 19 Nov · 09:00', st: 'Active' },
    { id: 'e4', contact: 'c27', step: 'Email 1', next: '—', st: 'Bounced' },
  ],
  s2: [
    { id: 'e5', contact: 'c5', step: 'Email 1', next: 'After the demo today', st: 'Active' },
    { id: 'e6', contact: 'c4', step: 'Email 2', next: 'Exited', st: 'Replied' },
  ],
  s3: [
    { id: 'e7', contact: 'c9', step: 'Wait until condition', next: 'When he logs in, max Fri 20 Nov', st: 'Active' },
    { id: 'e8', contact: 'c8', step: 'Email 1', next: 'Exited', st: 'Replied' },
  ],
}
export const SEQ_TRIGGERS = ['Status on Acme CRM changes to Trial', 'Meeting of type Product demo completed', 'Status changes to Inactive', 'Lead form submitted', 'Lead score passes the hot threshold', 'Added by hand']

// used: emails sent with the template so far. They all come from the sequences in SEQUENCES (step 1 goes to
// everyone enrolled so far, later steps to fewer, as people reply or exit). open: open rate of those.
export const TEMPLATES = [
  { id: 'tp1', name: 'Trial welcome', folder: 'Onboarding', subject: 'Welcome to Acme CRM, {{first_name}}', used: 58, open: 62, updated: '3 Nov', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nThanks for starting your Acme CRM trial. Here are the three things most teams set up first:\n\n1. Import your contacts (CSV)\n2. Connect your mailbox\n3. Invite your team\n\nIf you want a hand, book 30 minutes with me: {{booking_link}}\n\n{{sender_name}}' },
  { id: 'tp2', name: 'Import tips', folder: 'Onboarding', subject: 'Moving your contacts over', used: 51, open: 54, updated: '3 Nov', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nMost teams bring their contacts over in under ten minutes. Export a CSV from your current tool and drop it into Contacts → Import.\n\n{{sender_name}}' },
  { id: 'tp3', name: 'Booking link', folder: 'Onboarding', subject: 'Want a quick setup call?', used: 34, open: 58, updated: '28 Oct', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nHappy to walk you through setup. Pick a time that works: {{booking_link}}\n\n{{sender_name}}' },
  { id: 'tp4', name: 'Demo recap', folder: 'Sales', subject: 'Recap from our call', used: 20, open: 71, updated: '10 Nov', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nThanks for your time today. Recording and notes: {{meeting_recording}}\n\nNext steps:\n{{meeting_action_items}}\n\n{{sender_name}}' },
  { id: 'tp7', name: 'Demo questions', folder: 'Sales', subject: 'Answers to your questions, {{first_name}}', used: 17, open: 64, updated: '10 Nov', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nYou asked a few things on the demo that I wanted to answer properly. Here they are, with links to the docs.\n\nAnything else {{company}} needs before deciding?\n\n{{sender_name}}' },
  { id: 'tp8', name: 'Proposal', folder: 'Sales', subject: 'Your Acme proposal', used: 9, open: 68, updated: '6 Nov', owner: 'Sara Ali',
    body: 'Hi {{first_name}},\n\nThe proposal for {{company}} is attached. It is valid for 14 days.\n\nHappy to go through it together: {{booking_link}}\n\n{{sender_name}}' },
  { id: 'tp5', name: 'Win-back', folder: 'Retention', subject: 'Still using Acme, {{first_name}}?', used: 24, open: 39, updated: '1 Oct', owner: 'Rafi Hasan',
    body: 'Hi {{first_name}},\n\nWe noticed your team hasn\'t logged in for a while. Is there anything we could do better?\n\n{{sender_name}}' },
  { id: 'tp9', name: 'Changelog digest', folder: 'Retention', subject: 'What changed at Acme since you left', used: 15, open: 36, updated: '1 Oct', owner: 'Rafi Hasan',
    body: 'Hi {{first_name}},\n\nA lot has shipped since {{company}} last logged in: faster imports, new reports and SSO.\n\nWorth another look?\n\n{{sender_name}}' },
  { id: 'tp6', name: 'Partner intro', folder: 'Partners', subject: 'Acme partner programme', used: 0, open: 0, updated: '22 Sep', owner: 'Tanvir Ahmed',
    body: 'Hi {{first_name}},\n\nThanks for your interest in partnering with Acme. Here is how the programme works.\n\n{{sender_name}}' },
  { id: 'tp10', name: 'Partner kit', folder: 'Partners', subject: 'Your Acme partner kit', used: 0, open: 0, updated: '22 Sep', owner: 'Tanvir Ahmed',
    body: 'Hi {{first_name}},\n\nYour partner kit is ready: logos, a demo workspace and the referral link for {{company}}.\n\n{{sender_name}}' },
]

const F = (id, label, type, req, map) => ({ id, label, type, req, map })
export const FIELD_TYPES = ['Text', 'Email', 'Phone', 'Dropdown', 'Long text', 'Checkbox']
export const FIELD_MAPS = ['Name', 'Email', 'Company', 'Phone', 'Country', 'Seats (custom)', 'Note']
export const DEFAULT_FIELDS = [
  F('f1', 'Full name', 'Text', true, 'Name'),
  F('f2', 'Work email', 'Email', true, 'Email'),
  F('f3', 'Company', 'Text', true, 'Company'),
  F('f4', 'Team size', 'Dropdown', false, 'Seats (custom)'),
  F('f5', 'What do you want to see?', 'Long text', false, 'Note'),
]
// on: what a submission does. The "On submit" column of the list is written from it.
export const FORMS = [
  { id: 'f1', name: 'Request a demo', where: 'acme.com/demo', subs: 184, conv: 12.4, status: 'Live', consent: true, spam: true, doubleOptIn: false, fields: DEFAULT_FIELDS,
    on: { product: 'Acme CRM', status: 'Lead', owner: 'Round-robin: Sales', sequence: 'None', also: 'Deal in New business', after: 'Show booking page: Product demo' } },
  { id: 'f2', name: 'Newsletter signup', where: 'acme.com footer', subs: 942, conv: 3.1, status: 'Live', consent: true, spam: true, doubleOptIn: true, fields: [F('f1', 'First name', 'Text', false, 'Name'), F('f2', 'Email', 'Email', true, 'Email')],
    on: { product: 'Both', status: 'Lead', owner: 'Round-robin: Sales', sequence: 'None', also: 'Nothing', after: 'Show thank-you message' } },
  { id: 'f3', name: 'Acme Pay waitlist', where: 'acmepay.io', subs: 310, conv: 8.7, status: 'Live', consent: true, spam: true, doubleOptIn: false, fields: [F('f1', 'Full name', 'Text', true, 'Name'), F('f2', 'Work email', 'Email', true, 'Email'), F('f3', 'Country', 'Dropdown', true, 'Country')],
    on: { product: 'Acme Pay', status: 'Lead', owner: 'Sara Ali', sequence: 'None', also: 'Nothing', after: 'Show thank-you message' } },
  { id: 'f4', name: 'Partner application', where: 'acme.com/partners', subs: 27, conv: 5.0, status: 'Paused', consent: true, spam: false, doubleOptIn: false, fields: [F('f1', 'Full name', 'Text', true, 'Name'), F('f2', 'Work email', 'Email', true, 'Email'), F('f3', 'Company', 'Text', true, 'Company'), F('f5', 'Tell us about your clients', 'Long text', false, 'Note')],
    on: { product: 'Both', status: 'Partner', owner: 'Tanvir Ahmed', sequence: 'Partner intro', also: 'Nothing', after: 'Show thank-you message' } },
]

// Every row points at a contact that exists (matched by email).
export const FORM_SUBMISSIONS = [
  { id: 'fs2', form: 'Acme Pay waitlist', name: 'Ivo Novak', email: 'ivo@novak.hr', when: 'Today · 07:40', result: 'Contact created' },
  { id: 'fs1', form: 'Request a demo', name: 'Sam Patel', email: 'sam@northwind.io', when: '12 Nov', result: 'Contact created · deal added' },
  { id: 'fs3', form: 'Request a demo', name: 'Leo Brandt', email: 'leo@fjordapps.no', when: '9 Nov', result: 'Matched existing contact' },
  { id: 'fs4', form: 'Newsletter signup', name: 'Mei Lin', email: 'mei@lin.studio', when: '9 Nov', result: 'Contact created · email confirmed' },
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
  { id: 'r12', group: 'Engagement', label: 'Signed up for a webinar', pts: 10, on: true },
  { id: 'r10', group: 'Decay', label: 'No activity for 30 days', pts: -20, on: true },
  { id: 'r11', group: 'Decay', label: 'Unsubscribed from email', pts: -25, on: false },
]

// What happens when a lead passes the hot threshold (settings; the work is done by the scoring job).
export const HOT_ACTIONS = [
  { id: 'notify', label: 'Notify the owner', on: true },
  { id: 'task', label: 'Create a follow-up task for the owner', on: true },
  { id: 'priority', label: 'Mark their open conversation as priority', on: false },
]

export const money = (n) => '$' + Number(n || 0).toLocaleString('en-US')
