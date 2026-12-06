// Client portal settings. A shared store (src/data/shared.js): the portal is a separate document (portal.html),
// so what an admin changes here (sections, sign-in, branding, people) shows in the open portal right away.
// Plain data only.
import { sharedStore, useStore } from '../../data/shared'

// Sub-options of each portal section, with their own default (not "the first two are on").
export const SECTION_OPTS = {
  req: [['newRequests', 'Clients can open new requests', true], ['assignee', 'Show assignee name', true], ['card', 'Show linked work status', true], ['company', 'Clients see their whole company’s requests', true], ['participants', 'Clients can add teammates to a request', true], ['csat', 'Clients can rate resolved requests', true]],
  proj: [['roadmap', 'Show milestones', true]],
  meet: [['summary', 'Show AI meeting summary', true], ['reschedule', 'Clients can reschedule', true]],
  kb: [],
  log: [],
  notif: [['digest', 'Email digest', false]],
}

const PEOPLE = [
  { id: 1, name: 'Marco Rossi', email: 'marco@rossilabs.it', company: 'Rossi Labs', role: 'Admin', status: 'Active', last: 'Today, 10:12', via: 'Deal won' },
  { id: 2, name: 'Giulia Bianchi', email: 'giulia@rossilabs.it', company: 'Rossi Labs', role: 'Member', status: 'Active', last: 'Yesterday', via: 'Invited by Marco Rossi' },
  { id: 3, name: 'Luca Ferri', email: 'luca@rossilabs.it', company: 'Rossi Labs', role: 'Member', status: 'Invited', last: '—', via: 'Invited by Marco Rossi' },
  { id: 4, name: 'John Carter', email: 'john@carterco.us', company: 'Carter & Co', role: 'Admin', status: 'Active', last: 'Mon 16 Nov', via: 'Deal won' },
  { id: 5, name: 'Ana Lopez', email: 'ana@lopezpartners.mx', company: 'Lopez Partners', role: 'Admin', status: 'Active', last: 'Fri 13 Nov', via: 'Added by Sara Ali' },
  { id: 6, name: 'Diego Ruiz', email: 'diego@lopezpartners.mx', company: 'Lopez Partners', role: 'Member', status: 'Active', last: '2 Nov', via: 'Invited by Ana Lopez' },
  { id: 7, name: 'Yuki Tanaka', email: 'yuki@hoshi.jp', company: 'Hoshi', role: 'Admin', status: 'Active', last: 'Sun 15 Nov', via: 'Deal won' },
  { id: 8, name: 'Kenji Mori', email: 'kenji@hoshi.jp', company: 'Hoshi', role: 'Member', status: 'Disabled', last: '28 Sep', via: 'Invited by Yuki Tanaka' },
]

export const BRAND_COLORS = { accent: { label: 'Workspace accent', value: null }, crm: { label: 'Acme CRM', value: '#6366f1' }, pay: { label: 'Acme Pay', value: '#15803d' } }

export const portalStore = sharedStore('portal-settings', {
  // Portal sections on or off for everyone.
  sections: { req: true, proj: true, meet: true, kb: true, log: true, notif: true },
  opts: Object.fromEntries(Object.values(SECTION_OPTS).flat().map(([k, , on]) => [k, on])),
  // Per company: board = the company's own board name, 'Milestones only' or 'Hidden'.
  companies: [
    { id: 'rossi', company: 'Rossi Labs', product: 'Acme CRM', boardName: 'Rossi Labs rollout', board: 'Rossi Labs rollout', meet: true, log: true },
    { id: 'carter', company: 'Carter & Co', product: 'Acme Pay', boardName: 'Carter onboarding', board: 'Hidden', meet: true, log: true },
    { id: 'lopez', company: 'Lopez Partners', product: 'Acme CRM', boardName: 'Lopez partner setup', board: 'Milestones only', meet: false, log: true },
    { id: 'hoshi', company: 'Hoshi', product: 'Acme Pay', boardName: 'Hoshi payouts migration', board: 'Hidden', meet: true, log: false },
  ],
  signin: { magic: true, password: true, twofa: false, session: '30 days' },
  access: { dealWon: true, clientTag: true, adminsInvite: true, domains: 'Company domain only' },
  brand: { name: 'Acme Customer Portal', welcome: 'Track your requests, project progress and meetings in one place.', color: 'accent', custom: '#4f46e5', logo: null, domain: 'portal.acme.com', from: 'support@acme.com', hidePowered: true },
  people: PEOPLE,
})
export const usePortalSettings = () => useStore(portalStore)[0]
export const getPortalSettings = () => portalStore.get()
/** patchPortal('brand', { name }) merges into one group. */
export const patchPortal = (group, patch) => portalStore.set((s) => ({ ...s, [group]: { ...s[group], ...patch } }))
export const setPortalPeople = (fn) => portalStore.set((s) => ({ ...s, people: fn(s.people) }))
export const patchPortalCompany = (id, patch) => portalStore.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
/** The brand colour as a CSS value, or null for the workspace accent. */
export const brandColor = (brand) => (brand.color === 'custom' ? brand.custom : BRAND_COLORS[brand.color]?.value ?? null)
