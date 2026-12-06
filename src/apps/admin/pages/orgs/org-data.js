// Organization detail demo data (orgs page only). Keys are ORGS ids from ../../data.js.

import { TEAM } from '../../../../data/mock'

// Limits, modules and usage live in ../../store.js (one source for Organizations, Limits and Feature flags).
import { CHANNELS_USED } from '../../store'
export { DEFAULT_LIMITS, LIMIT_LABELS, LIMIT_UNITS, STORAGE_USED, CHANNELS_USED, MODULES } from '../../store'

const FIRST = ['Lena Kraus', 'Tanvir Ahmed', 'Sofia Alvarez', 'Omar Faruk', 'Mei Chen', 'Daniel Okoye', 'Hannah Weber', 'Rafiq Islam', 'Chloe Martin', 'Imran Khan', 'Nora Lind', 'Kenji Mori', 'Aisha Rahman', 'Luca Bianchi', 'Sara Novak', 'Ravi Kumar', 'Emma Schulz', 'Jonas Berg', 'Fatima Noor', 'Leo Costa', 'Mina Park', 'Ahmed Sultan']
const ROLES = ['Admin', 'Agent', 'Agent', 'Agent', 'Manager', 'Agent', 'Developer', 'Agent']
const SEEN = ['Online now', '5 min ago', '20 min ago', '1 h ago', 'Today 09:12', 'Yesterday', '2 days ago', '9 days ago']
/* Acme Inc. is the dashboard's demo workspace: its members are the dashboard team (src/data/mock.js). */
const ACME_ROLE = { 'Arif Sarkar': 'Owner', 'Rafi Hasan': 'Admin', 'Lena Kraus': 'Admin', 'Leila Noor': 'Manager', 'Kai Chen': 'Developer' }
export function membersOf(org) {
  if (org.id === 'acme') {
    const team = [...TEAM].sort((a, b) => (a.name === 'Arif Sarkar' ? -1 : b.name === 'Arif Sarkar' ? 1 : 0))
    return team.map((t) => ({ name: t.name, email: `${t.name.split(' ')[0].toLowerCase()}@acme.com`, role: ACME_ROLE[t.name] ?? 'Agent', twofa: t.name !== 'Tanvir Ahmed', seen: t.status === 'online' ? 'Online now' : t.status === 'offline' ? 'Yesterday' : '20 min ago' }))
  }
  const dom = org.domain
  const mail = (n) => `${n.split(' ')[0].toLowerCase()}@${dom}`
  const n = Math.min(org.seats, 8)
  const offset = org.name.length % 6
  const list = [{ name: org.owner, email: mail(org.owner), role: 'Owner', twofa: true, seen: org.status === 'suspended' ? '6 days ago' : org.status === 'at-risk' ? '9 days ago' : 'Online now' }]
  for (let i = 1; i < n; i++) {
    const name = FIRST[(i + offset * 3) % FIRST.length]
    list.push({ name, email: mail(name), role: ROLES[i % ROLES.length], twofa: (i + offset) % 3 !== 0, seen: org.status === 'at-risk' ? SEEN[6 + (i % 2)] : SEEN[i % 6] })
  }
  return list
}

export const PRODUCTS = {
  acme: [['Acme CRM', 'SaaS'], ['Acme Pay', 'SaaS'], ['Acme Store', 'Ecommerce']],
  hoshi: [['Hoshi Store', 'Ecommerce'], ['Hoshi Wholesale', 'Ecommerce']],
  'daraz-mart': [['Bazar Mart', 'Ecommerce'], ['Bazar Seller Center', 'SaaS']],
  shikho: [['Pathshala app', 'SaaS'], ['Pathshala Books', 'Ecommerce']],
}
export const productsOf = (org) => PRODUCTS[org.id] ?? [[org.name.replace(/ (Inc\.|HQ|Labs|& Co)$/, '') || org.name, org.type.includes('Ecommerce') ? 'Ecommerce' : 'SaaS']]

const ALL_CH = [['Website chat', 'widget'], ['Email', 'support@'], ['WhatsApp', '+1 415 555 0144'], ['Messenger', 'Facebook page'], ['Instagram', '@handle'], ['Telegram', '@bot'], ['SMS', 'Twilio'], ['Viber', 'Bot']]
/* Acme's channels as its dashboard shows them (Settings, Channels). */
const ACME_CH = [
  ['Website chat', 'Acme CRM widget · app.acmecrm.com'], ['Website chat', 'Acme Pay widget · acmepay.io'], ['Website chat', 'Acme Store widget · shop.acme.com'],
  ['Email', 'support@acmecrm.com'], ['Email', 'help@acmepay.io'], ['Email', 'orders@shop.acme.com'],
  ['Messenger', 'Acme Store page'], ['Messenger', 'Acme CRM page'], ['Instagram', '@acme.store'], ['Instagram', '@acmepay'],
  ['WhatsApp', '+1 415 555 0142 · Acme Store · via Twilio'], ['WhatsApp', '+1 415 555 0178 · Acme CRM · Meta Cloud API'], ['WhatsApp', '+44 20 7946 0958 · Acme Pay · Meta Cloud API'],
  ['Telegram', '@AcmePayBot'], ['Viber', 'Acme Store bot'], ['Discord', 'Acme Dev server'], ['SMS', '+1 415 555 0199 · Twilio'],
]
export function channelsOf(org) {
  if (org.id === 'acme') return ACME_CH.map(([name, addr]) => ({ name, addr, status: org.status === 'suspended' ? 'Paused' : name === 'Instagram' && addr === '@acmepay' ? 'Token expires soon' : 'Connected' }))
  const n = CHANNELS_USED[org.id] ?? 2
  return ALL_CH.slice(0, n).map(([name, addr], i) => ({
    name,
    addr: name === 'Email' ? `support@${org.domain}` : name === 'Instagram' ? `@${org.id.replace('-', '')}` : name === 'Website chat' ? org.domain : addr,
    status: org.status === 'suspended' ? (name === 'WhatsApp' ? 'Blocked by EzyDesk' : 'Paused') : org.id === 'northwind' && i === 1 ? 'Disconnected' : 'Connected',
  }))
}


export const NOTES = {
  acme: [{ by: 'Lina Haque', when: '3 Nov 2026', text: 'Quarterly check-in with Arif. Wants SSO for the team and asked about a second WhatsApp number for Acme Store.' }],
  northwind: [
    { by: 'Lina Haque', when: '14 Nov 2026', text: 'Two emails to Sam, no reply. Their email channel disconnected on 6 Nov (Google app password revoked).' },
    { by: 'Tom Becker', when: '6 Nov 2026', text: 'Support ticket: AI agent answered with outdated return policy, they switched it off.' },
  ],
  lopez: [{ by: 'Farhan Hossain', when: '11 Nov 2026', text: 'Suspended after 14 spam reports on their WhatsApp number in 48 hours. Owner told to remove purchased contact lists before review.' }],
  fjord: [{ by: 'Lina Haque', when: '10 Nov 2026', text: 'Owner is closing the shop. Requested full export and deletion. Export DR-208 built 16 Nov, link sent to the owner.' }],
  'daraz-mart': [{ by: 'Nadia Karim', when: '2 Nov 2026', text: 'Granted 2,300 extra AI credits for November for the 11.11 campaign. Review before December.' }],
}

export const ACTIVITY = {
  default: [
    ['Today 09:42', 'Agent signed in from a new device', 'Security'],
    ['Yesterday', 'Connected Instagram account', 'Channels'],
    ['14 Nov', 'Invited 2 teammates', 'Members'],
    ['9 Nov', 'Published 4 help center articles', 'Content'],
    ['2 Nov', 'Created automation "Route VIP chats"', 'Automations'],
  ],
  lopez: [['11 Nov', 'Suspended by Farhan Hossain: spam reports on WhatsApp number', 'EzyDesk staff'], ['10 Nov', 'Sent WhatsApp broadcast to 4,800 contacts', 'Campaigns'], ['9 Nov', 'Imported 5,200 contacts from CSV', 'CRM']],
  fjord: [['16 Nov', 'Data export DR-208 built, link sent to owner', 'EzyDesk staff'], ['10 Nov', 'Owner requested organization deletion', 'Settings']],
  northwind: [['8 Nov', 'Last agent sign-in', 'Security'], ['6 Nov', 'Email channel disconnected', 'Channels'], ['6 Nov', 'AI agent turned off', 'AI agents']],
}

export const IMP_HISTORY = [
  { id: 'h0', org: 'daraz-mart', by: 'Tom Becker', ticket: 'S-2291', reason: 'Checking the Instagram delay', startedAt: 'Today 09:36', endedAt: 'Today 09:50', access: 'Read-only', length: '14 min' },
  { id: 'h1', org: 'acme', by: 'Tom Becker', ticket: 'S-2280', reason: 'Help configuring SLA rules for Acme Store', startedAt: '16 Nov 15:02', endedAt: '16 Nov 15:21', access: 'Read-only', length: '19 min' },
  { id: 'h2', org: 'kite', by: 'Lina Haque', reason: 'Onboarding call: connect WhatsApp and website widget', startedAt: '13 Nov 11:30', endedAt: '13 Nov 12:05', access: 'Read and write', length: '35 min' },
  { id: 'h3', org: 'lopez', by: 'Farhan Hossain', reason: 'Abuse review: check broadcast content and contact source', startedAt: '11 Nov 09:14', endedAt: '11 Nov 09:40', access: 'Read-only', length: '26 min' },
  { id: 'h4', org: 'daraz-mart', by: 'Nadia Karim', reason: 'AI agent answering in English for Bangla chats', startedAt: '8 Nov 17:45', endedAt: '8 Nov 18:02', access: 'Read-only', length: '17 min' },
  { id: 'h5', org: 'rossi', by: 'Lina Haque', reason: 'Walkthrough of automations on onboarding call', startedAt: '5 Nov 09:48', endedAt: '5 Nov 10:20', access: 'Read and write', length: '32 min' },
  { id: 'h6', org: 'hoshi', by: 'Tom Becker', ticket: 'S-2266', reason: 'Shopify orders not showing in chat sidebar', startedAt: '4 Nov 08:20', endedAt: '4 Nov 08:31', access: 'Read-only', length: '11 min' },
]

export const SETUP_STEPS = ['Verify email domain', 'Invite the team', 'Connect a channel', 'Install chat widget', 'Add a product', 'Set up AI agent', 'Create help center']
export const SETUP = {
  carter: { done: [0, 1], csm: null, lastSeen: 'Today 08:40', stuck: 'No channel connected after 5 days' },
  kite: { done: [0, 1, 2, 3, 4], csm: 'Lina Haque', lastSeen: 'Today 10:05', stuck: null },
  northwind: { done: [0, 1, 2, 3, 4], csm: 'Lina Haque', lastSeen: '9 days ago', stuck: 'AI agent switched off after a wrong answer' },
  fjord: { done: [0, 2, 3], csm: null, lastSeen: '10 Nov', stuck: null },
}

