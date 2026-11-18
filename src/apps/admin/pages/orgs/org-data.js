// Organization detail demo data (orgs page only). Keys are ORGS ids from ../../data.js.

export const DEFAULT_LIMITS = { seats: 25, products: 3, channels: 10, chats: 10000, ai: 3000, storage: 50, api: 600 }
export const LIMIT_LABELS = { seats: 'Seats', products: 'Products', channels: 'Channels', chats: 'Chats / month', ai: 'AI actions / month', storage: 'Storage', api: 'API requests / min' }
export const LIMIT_UNITS = { storage: ' GB' }

/* org-specific overrides of the defaults */
export const ORG_LIMITS = {
  'daraz-mart': { seats: 30, chats: 15000, ai: 5300, storage: 120 },
  shikho: { seats: 25, chats: 12000, ai: 4000 },
  acme: { ai: 3000 },
  kite: { seats: 5, products: 1, channels: 3, chats: 1000, ai: 300, storage: 5 },
  carter: { seats: 5, products: 1, channels: 3, chats: 1000, ai: 300, storage: 5 },
}
export const STORAGE_USED = { acme: 38, rossi: 11, kite: 1.2, hoshi: 29, northwind: 6, 'daraz-mart': 104, shikho: 47, lopez: 3, fjord: 2, carter: 0.4 }
export const CHANNELS_USED = { acme: 7, rossi: 3, kite: 2, hoshi: 6, northwind: 2, 'daraz-mart': 9, shikho: 6, lopez: 2, fjord: 1, carter: 1 }

const FIRST = ['Lena Kraus', 'Tanvir Ahmed', 'Sofia Alvarez', 'Omar Faruk', 'Mei Chen', 'Daniel Okoye', 'Hannah Weber', 'Rafiq Islam', 'Chloe Martin', 'Imran Khan', 'Nora Lind', 'Kenji Mori', 'Aisha Rahman', 'Luca Bianchi', 'Sara Novak', 'Ravi Kumar', 'Emma Schulz', 'Jonas Berg', 'Fatima Noor', 'Leo Costa', 'Mina Park', 'Ahmed Sultan']
const ROLES = ['Admin', 'Agent', 'Agent', 'Agent', 'Manager', 'Agent', 'Developer', 'Agent']
const SEEN = ['Online now', '5 min ago', '20 min ago', '1 h ago', 'Today 09:12', 'Yesterday', '2 days ago', '9 days ago']
export function membersOf(org) {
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
  acme: [['Acme Cloud', 'SaaS'], ['Acme Store', 'Ecommerce'], ['Acme Mobile', 'SaaS']],
  hoshi: [['Hoshi Store', 'Ecommerce'], ['Hoshi Wholesale', 'Ecommerce']],
  'daraz-mart': [['Bazar Mart', 'Ecommerce'], ['Bazar Seller Center', 'SaaS']],
  shikho: [['Pathshala app', 'SaaS'], ['Pathshala Books', 'Ecommerce']],
}
export const productsOf = (org) => PRODUCTS[org.id] ?? [[org.name.replace(/ (Inc\.|HQ|Labs|& Co)$/, '') || org.name, org.type.includes('Ecommerce') ? 'Ecommerce' : 'SaaS']]

const ALL_CH = [['Website chat', 'widget'], ['Email', 'support@'], ['WhatsApp', '+1 415 555 0144'], ['Messenger', 'Facebook page'], ['Instagram', '@handle'], ['Telegram', '@bot'], ['SMS', 'Twilio'], ['Viber', 'Bot']]
export function channelsOf(org) {
  const n = CHANNELS_USED[org.id] ?? 2
  return ALL_CH.slice(0, n).map(([name, addr], i) => ({
    name,
    addr: name === 'Email' ? `support@${org.domain}` : name === 'Instagram' ? `@${org.id.replace('-', '')}` : name === 'Website chat' ? org.domain : addr,
    status: org.status === 'suspended' ? (name === 'WhatsApp' ? 'Blocked by EzyDesk' : 'Paused') : org.id === 'northwind' && i === 1 ? 'Disconnected' : 'Connected',
  }))
}

export const MODULES = ['Inbox', 'Requests', 'Projects', 'CRM & deals', 'Campaigns', 'Calendar & meetings', 'Docs', 'Team chat', 'Shifts', 'Help center', 'Client portal', 'Status page', 'Automations', 'AI agents & MCP', 'Integrations', 'Reports']
export const ORG_FLAGS = [
  ['ai-agent-v2', 'AI agent v2 (multi-step actions)'], ['wa-flows', 'WhatsApp Flows in chat'], ['new-composer', 'New reply composer'],
  ['co-browse', 'Co-browsing'], ['voice-notes', 'Voice notes in inbox'],
]

export const NOTES = {
  acme: [{ by: 'Lina Haque', when: '3 Nov 2026', text: 'Quarterly check-in with Arif. Wants SSO for the team and asked about a second WhatsApp number for Acme Store.' }],
  northwind: [
    { by: 'Lina Haque', when: '14 Nov 2026', text: 'Two emails to Sam, no reply. Their email channel disconnected on 6 Nov (Google app password revoked).' },
    { by: 'Tom Becker', when: '6 Nov 2026', text: 'Support ticket: AI agent answered with outdated return policy, they switched it off.' },
  ],
  lopez: [{ by: 'Farhan Hossain', when: '11 Nov 2026', text: 'Suspended after 14 spam reports on their WhatsApp number in 48 hours. Owner told to remove purchased contact lists before review.' }],
  fjord: [{ by: 'Lina Haque', when: '10 Nov 2026', text: 'Owner is closing the shop. Requested full export and deletion. Export sent 11 Nov.' }],
  'daraz-mart': [{ by: 'Nadia Karim', when: '2 Nov 2026', text: 'Raised AI actions to 5,300 until 31 Dec for the 11.11 campaign. Review after.' }],
}

export const ACTIVITY = {
  default: [
    ['Today 10:42', 'Agent signed in from a new device', 'Security'],
    ['Yesterday', 'Connected Instagram account', 'Channels'],
    ['14 Nov', 'Invited 2 teammates', 'Members'],
    ['9 Nov', 'Published 4 help center articles', 'Content'],
    ['2 Nov', 'Created automation "Route VIP chats"', 'Automations'],
  ],
  lopez: [['11 Nov', 'Suspended by Farhan Hossain: spam reports on WhatsApp number', 'EzyDesk staff'], ['10 Nov', 'Sent WhatsApp broadcast to 4,800 contacts', 'Campaigns'], ['9 Nov', 'Imported 5,200 contacts from CSV', 'CRM']],
  fjord: [['11 Nov', 'Data export delivered to owner', 'EzyDesk staff'], ['10 Nov', 'Owner requested organization deletion', 'Settings']],
  northwind: [['8 Nov', 'Last agent sign-in', 'Security'], ['6 Nov', 'Email channel disconnected', 'Channels'], ['6 Nov', 'AI agent turned off', 'AI agents']],
}

export const IMP_HISTORY = [
  { id: 'h1', org: 'acme', by: 'Tom Becker', reason: 'Ticket #4810: help configuring SLA rules for Acme Store', startedAt: '16 Nov 15:02', endedAt: '16 Nov 15:21', pages: 9 },
  { id: 'h2', org: 'kite', by: 'Lina Haque', reason: 'Onboarding call: connect WhatsApp and website widget', startedAt: '13 Nov 11:30', endedAt: '13 Nov 12:05', pages: 14 },
  { id: 'h3', org: 'lopez', by: 'Farhan Hossain', reason: 'Abuse review: check broadcast content and contact source', startedAt: '11 Nov 09:14', endedAt: '11 Nov 09:40', pages: 6 },
  { id: 'h4', org: 'daraz-mart', by: 'Nadia Karim', reason: 'AI agent answering in English for Bangla chats', startedAt: '8 Nov 17:45', endedAt: '8 Nov 18:02', pages: 5 },
  { id: 'h5', org: 'hoshi', by: 'Tom Becker', reason: 'Ticket #4766: Shopify orders not showing in chat sidebar', startedAt: '4 Nov 08:20', endedAt: '4 Nov 08:31', pages: 4 },
]

export const SETUP_STEPS = ['Verify email domain', 'Invite the team', 'Connect a channel', 'Install chat widget', 'Add a product', 'Set up AI agent', 'Create help center']
export const SETUP = {
  carter: { done: [0, 1], csm: null, lastSeen: 'Today 08:40', stuck: 'No channel connected after 5 days' },
  kite: { done: [0, 1, 2, 3, 4], csm: 'Lina Haque', lastSeen: 'Today 10:05', stuck: null },
  northwind: { done: [0, 1, 2, 3, 4], csm: 'Lina Haque', lastSeen: '9 days ago', stuck: 'AI agent switched off after a wrong answer' },
  fjord: { done: [0, 2, 3], csm: null, lastSeen: '10 Nov', stuck: null },
}

/* which modules each org has on (deterministic demo pattern) */
const MODULES_OFF = {
  acme: [], rossi: ['Shifts', 'Campaigns', 'Status page'], kite: ['Shifts', 'Client portal', 'Status page', 'Campaigns'],
  hoshi: ['Projects', 'Status page'], northwind: ['Projects', 'Shifts', 'Client portal', 'Status page', 'AI agents & MCP'],
  'daraz-mart': ['Status page'], shikho: ['Client portal'], lopez: ['CRM & deals', 'Team chat', 'Status page', 'Reports'],
  fjord: ['Projects', 'Shifts', 'Status page', 'Campaigns'], carter: ['Automations', 'AI agents & MCP', 'Integrations', 'Reports', 'Shifts'],
}
export const modulesOf = (o) => Object.fromEntries(MODULES.map((m) => [m, !(MODULES_OFF[o.id] ?? []).includes(m)]))
