// Org support: the one store for support requests, feature requests and NPS answers.
// Module-level, so nothing is lost when staff leave the section, and other admin pages can open or create requests.
//
//   supportStore                    { requests, features, nps }
//   useSupport()                    -> { requests, features, nps }
//   getSupportRequests(), findSupportRequest(id), supportRequestFor(source)
//   addSupportRequest({ org, subject, body, from?, source?, topic?, priority?, assignee?, by? }) -> the new request (S-22xx)
//     body is the first message. by: 'staff' (default: the viewer writes to the org, the request waits on them) or 'org'.
//     from: the person on the org side (default: the org owner). source: a short label such as 'NPS follow-up' or 'Dispute DSP-2041'.
//   patchSupportRequest(id, patch), addSupportMessage(id, { text, kind? })
//   supportHref(id)                 -> '/support/inbox?thread=<id>' (the inbox opens exactly that request)
//   openSupportCount()              requests that are not resolved (the sidebar count)
//   feature requests                addFeature, patchFeature, mergeFeatures(srcId, dstId), FEATURE_COLS
//   NPS                             patchNps(id, patch)
import { createStore, useStore } from '../../../../pages/settings/toast'
import { STAFF_ME } from '../../data'
import { findOrg, nowLabel, setNavCount } from '../../store'

/* ---------------- seeds ---------------- */
// status: open | pending (waiting on the org) | resolved. msg.kind: org | staff | note
const REQUESTS = [
  { id: 'S-2291', org: 'daraz-mart', from: 'Rakib Hasan', role: 'Owner', subject: 'WhatsApp messages delayed by 10+ minutes since this morning', topic: 'Channels', priority: 'high', status: 'open', assignee: 'Tom Becker', updated: 'Today 09:41', unread: true,
    msgs: [
      { by: 'Rakib Hasan', kind: 'org', at: 'Today 09:12', text: 'Since around 8:30 our WhatsApp chats arrive in the inbox 10 to 15 minutes late. Customers are sending the same message three times. Website chat is fine.' },
      { by: 'Tom Becker', kind: 'note', at: 'Today 09:20', text: 'Only this org: their number is hitting the Meta Cloud API rate limit (429) after this morning\'s campaign, so its webhook queue backed up to 1,240. WhatsApp is operational platform-wide; this is not INC-58 (Instagram and Messenger).' },
      { by: 'Tom Becker', kind: 'staff', at: 'Today 09:24', text: 'Thanks Rakib, we can see the delay on our side and are working on it. Nothing is lost; delayed messages will land in order. I will update you within 30 minutes.' },
      { by: 'Rakib Hasan', kind: 'org', at: 'Today 09:41', text: 'Still seeing delays. Can you tell us if we should switch customers to website chat for now?' },
    ] },
  { id: 'S-2290', org: 'kite', from: 'Priya Mehta', role: 'Owner', subject: 'Help importing 3 Jira projects before trial ends', topic: 'Data import', priority: 'normal', status: 'open', assignee: null, updated: 'Today 09:20', unread: true,
    msgs: [
      { by: 'Priya Mehta', kind: 'org', at: 'Today 08:55', text: 'We want to bring over 3 Jira projects (about 4,800 issues) into Projects. The importer stops at 2,000 items. Can the limit be raised for us during the trial?' },
      { by: 'Nadia Karim', kind: 'note', at: 'Today 09:20', text: 'Raised their import limit to 6,000 items per job until 23 Nov. Someone please reply and take this one.' },
    ] },
  { id: 'S-2288', org: 'hoshi', from: 'Yuki Tanaka', role: 'Owner', subject: 'AI agent replied in English to Japanese customers', topic: 'AI & MCP', priority: 'normal', status: 'open', assignee: 'Lina Haque', updated: 'Today 08:10',
    msgs: [
      { by: 'Yuki Tanaka', kind: 'org', at: 'Mon 16 Nov', text: 'Our Order help agent answered several Japanese chats in English. Agent language is set to "Match customer". Examples: chats 88213, 88240.' },
      { by: 'Lina Haque', kind: 'staff', at: 'Today 08:10', text: 'Thanks Yuki, I have the chat IDs and passed them to the AI team. Short-term fix: add Japanese as a fixed reply language on that agent.' },
    ] },
  { id: 'S-2286', org: 'northwind', from: 'Sam Patel', role: 'Owner', subject: 'How do we pause the workspace instead of cancelling?', topic: 'Account', priority: 'normal', status: 'pending', assignee: 'Lina Haque', updated: 'Mon 16 Nov',
    msgs: [
      { by: 'Sam Patel', kind: 'org', at: 'Mon 16 Nov', text: 'We are quiet until January. Is there a way to pause everything so the team does not lose data?' },
      { by: 'Lina Haque', kind: 'staff', at: 'Mon 16 Nov', text: 'Hi Sam, yes. I can set the workspace to read-only until 6 January; data, channels and help center stay as they are. Would you like that?' },
    ] },
  { id: 'S-2284', org: 'rossi', from: 'Giulia Conti', role: 'Admin', subject: 'Chat widget not loading on our checkout page', topic: 'Widget', priority: 'high', status: 'open', assignee: null, updated: 'Today 06:02',
    msgs: [{ by: 'Giulia Conti', kind: 'org', at: 'Today 06:02', text: 'Widget loads on the homepage but not on /checkout. Console shows "Refused to load script" from widget.ezydesk.app. We added your domain to our CSP last week.' }] },
  { id: 'S-2281', org: null, email: 'ops@brightlane.co', from: 'Kofi Mensah', role: 'Unknown sender', subject: 'Cannot log in after domain change', topic: 'Account', priority: 'normal', status: 'open', assignee: null, updated: 'Mon 16 Nov',
    msgs: [{ by: 'Kofi Mensah', kind: 'org', at: 'Mon 16 Nov', text: 'We changed our company email domain from brightlane.io to brightlane.co and now nobody can log in with SSO.' }] },
  { id: 'S-2279', org: 'shikho', from: 'Tahmina Akter', role: 'Owner', subject: 'Campaign stuck at 62% sending', topic: 'Campaigns', priority: 'normal', status: 'resolved', assignee: 'Tom Becker', updated: 'Mon 16 Nov',
    msgs: [
      { by: 'Tahmina Akter', kind: 'org', at: 'Sun 15 Nov', text: 'Our "Exam week" email campaign has been at 62% for two hours.' },
      { by: 'Tom Becker', kind: 'staff', at: 'Mon 16 Nov', text: 'The job was retried and finished: 18,420 of 18,420 sent. Sorry for the delay.' },
    ] },
  { id: 'S-2275', org: 'carter', from: 'John Carter', role: 'Owner', subject: 'Can we connect two Instagram accounts?', topic: 'Channels', priority: 'low', status: 'pending', assignee: 'Lina Haque', updated: 'Sun 15 Nov',
    msgs: [
      { by: 'John Carter', kind: 'org', at: 'Sat 14 Nov', text: 'We run two brands. Can both Instagram accounts go into one inbox?' },
      { by: 'Lina Haque', kind: 'staff', at: 'Sun 15 Nov', text: 'Yes, add the second one under Settings, Channels, Instagram. Each account can route to its own team. Let me know once it is connected.' },
    ] },
]

export const FEATURE_COLS = [
  { id: 'review', label: 'Under review' }, { id: 'planned', label: 'Planned' }, { id: 'progress', label: 'In progress' }, { id: 'shipped', label: 'Shipped' },
]
const FEATURES = [
  { id: 'FR-118', title: 'Shopify order edits from the inbox', area: 'Integrations', status: 'planned', votes: ['acme', 'hoshi', 'daraz-mart', 'northwind', 'fjord'], notes: 'Planned for January. Needs write scope on Shopify app.' },
  { id: 'FR-121', title: 'WhatsApp Flows support', area: 'Channels', status: 'review', votes: ['daraz-mart', 'shikho', 'kite'], notes: '' },
  { id: 'FR-109', title: 'Agent-level CSAT breakdown in reports', area: 'Reports', status: 'progress', votes: ['acme', 'rossi', 'shikho', 'carter'], notes: 'Design done, in build.' },
  { id: 'FR-124', title: 'Japanese help center theme', area: 'Help center', status: 'review', votes: ['hoshi'], notes: '' },
  { id: 'FR-102', title: 'Round-robin by shift for requests', area: 'Requests', status: 'shipped', votes: ['acme', 'rossi', 'daraz-mart', 'shikho', 'northwind', 'hoshi'], notes: 'Shipped 4 Nov. Announced in changelog.' },
  { id: 'FR-125', title: 'Pause workspace instead of cancelling', area: 'Account', status: 'review', votes: ['northwind', 'fjord'], notes: '' },
  { id: 'FR-126', title: 'Edit Shopify orders inside chat', area: 'Integrations', status: 'review', votes: ['carter'], notes: 'Looks like a duplicate of FR-118.' },
  { id: 'FR-113', title: 'Telegram channel bots in campaigns', area: 'Campaigns', status: 'planned', votes: ['kite', 'shikho'], notes: '' },
  { id: 'FR-097', title: 'MCP tool to create invoices', area: 'AI & MCP', status: 'progress', votes: ['acme', 'carter', 'kite'], notes: '' },
  { id: 'FR-090', title: 'Help center article versions', area: 'Help center', status: 'shipped', votes: ['acme', 'shikho'], notes: '' },
]
const NPS = [
  { id: 1, org: 'hoshi', by: 'Yuki Tanaka', score: 10, at: '16 Nov', text: 'The AI agent handles most order questions now. Setup took one afternoon.', followed: false },
  { id: 2, org: 'northwind', by: 'Sam Patel', score: 4, at: '15 Nov', text: 'Too many sections we do not use. Hard to find settings.', followed: false },
  { id: 3, org: 'daraz-mart', by: 'Rakib Hasan', score: 7, at: '15 Nov', text: 'Good overall but WhatsApp reliability this month was not great.', followed: false },
  { id: 4, org: 'acme', by: 'Arif Sarkar', score: 9, at: '14 Nov', text: 'Inbox plus projects in one place is why we moved.', followed: true },
  { id: 5, org: 'rossi', by: 'Marco Rossi', score: 8, at: '12 Nov', text: 'Would love better reports per agent.', followed: false },
  { id: 6, org: 'shikho', by: 'Tahmina Akter', score: 9, at: '11 Nov', text: 'Support team is quick to reply.', followed: false },
  { id: 7, org: 'carter', by: 'John Carter', score: 6, at: '10 Nov', text: 'Still learning it. Onboarding emails helped.', followed: false },
  { id: 8, org: 'kite', by: 'Priya Mehta', score: 10, at: '10 Nov', text: '', followed: false },
  { id: 9, org: 'fjord', by: 'Ingrid Berg', score: 3, at: '8 Nov', text: 'Moving to a simpler tool, we are a small shop.', followed: true },
]

/* ---------------- store ---------------- */
export const supportStore = createStore({ requests: REQUESTS, features: FEATURES, nps: NPS })
export const useSupport = () => useStore(supportStore)[0]

const isOpen = (r) => r.status !== 'resolved'
export const getSupportRequests = () => supportStore.get().requests
export const findSupportRequest = (id) => getSupportRequests().find((r) => r.id === id)
/** The request another page already opened for the same thing (same source label), if it is not resolved. */
export const supportRequestFor = (source) => getSupportRequests().find((r) => r.source === source && isOpen(r))
export const openSupportCount = () => getSupportRequests().filter(isOpen).length
export const supportHref = (id) => `/support/inbox?thread=${id}`

// The sidebar count follows the list: open and pending requests (7 in the seed).
supportStore.sub(() => setNavCount('support/inbox', openSupportCount()))

const setRequests = (fn) => supportStore.set((s) => ({ ...s, requests: fn(s.requests) }))
export const patchSupportRequest = (id, patch) => setRequests((list) => list.map((r) => (r.id === id ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r)))

/** Adds a message by the viewer. kind: 'staff' (emailed to the requester) or 'note' (staff only). */
export function addSupportMessage(id, { text, kind = 'staff', by = STAFF_ME.name }) {
  const at = nowLabel()
  patchSupportRequest(id, (r) => ({ msgs: [...r.msgs, { by, kind, at, text }], updated: at, status: kind === 'staff' && r.status === 'open' ? 'pending' : r.status }))
}

let seq = 2291
/** Creates a support request and returns it. Ids continue the S-22xx series. */
export function addSupportRequest({ org = null, subject, body, from, source, topic = 'Account', priority = 'normal', assignee, by = 'staff', email }) {
  seq += 1
  const o = org ? findOrg(org) : null
  const person = from ?? o?.owner ?? 'Unknown sender'
  const staff = by !== 'org'
  const at = nowLabel()
  const request = {
    id: `S-${seq}`, org, email, from: person, role: o && person === o.owner ? 'Owner' : o ? 'Member' : 'Unknown sender', subject, topic, priority, source,
    status: staff ? 'pending' : 'open', assignee: assignee === undefined ? (staff ? STAFF_ME.name : null) : assignee, updated: at, unread: !staff,
    msgs: body ? [{ by: staff ? STAFF_ME.name : person, kind: staff ? 'staff' : 'org', at, text: body }] : [],
  }
  setRequests((list) => [request, ...list])
  return request
}

/* ---------------- feature requests ---------------- */
const setFeatures = (fn) => supportStore.set((s) => ({ ...s, features: fn(s.features) }))
let featureSeq = 126
export function addFeature({ title, area, org }) {
  featureSeq += 1
  const row = { id: `FR-${featureSeq}`, title, area, status: 'review', votes: org ? [org] : [], notes: '' }
  setFeatures((list) => [row, ...list])
  return row
}
export const patchFeature = (id, patch) => setFeatures((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))
/** Moves the votes of src to dst (an org that voted on both counts once) and removes src. Returns the merged request. */
export function mergeFeatures(srcId, dstId) {
  const { features } = supportStore.get()
  const src = features.find((r) => r.id === srcId)
  const dst = features.find((r) => r.id === dstId)
  if (!src || !dst) return null
  const merged = { ...dst, votes: [...new Set([...dst.votes, ...src.votes])], notes: [dst.notes, `Merged ${src.id} "${src.title}" on 17 Nov.`].filter(Boolean).join(' ') }
  setFeatures((list) => list.filter((r) => r.id !== src.id).map((r) => (r.id === dst.id ? merged : r)))
  return merged
}

/* ---------------- NPS ---------------- */
export const patchNps = (id, patch) => supportStore.set((s) => ({ ...s, nps: s.nps.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))

/* ---------------- what the support pages were showing (survives leaving the section) ---------------- */
export const supportUiStore = createStore({ view: 'open', q: '', sel: 'S-2291', mode: 'reply', drafts: {}, area: 'All areas', seg: 'all' })
export const useSupportUi = () => {
  const [ui, set] = useStore(supportUiStore)
  return [ui, (patch) => set((s) => ({ ...s, ...patch }))]
}
