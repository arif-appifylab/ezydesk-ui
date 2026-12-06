// Acme's own EzyDesk subscription, as Acme sees it in Settings › Plan & billing, and the platform messages
// EzyDesk staff send to the workspace (the banner under the top bar).
//
// The super admin app (src/apps/admin) runs in its own document, so it cannot share stores with the dashboard.
// The numbers here are the same as its seeds; keep them in step:
//   plan, card, renewal  → apps/admin/store.js SUBS.acme, PLANS, PLAN_LIMITS.growth
//   usage                → apps/admin/data.js ORGS acme (13 seats, 3 products, 4,210 chats), CHANNELS_USED, STORAGE_USED
//   invoices             → apps/admin/store.js invoicesStore (INV-1198, INV-1150; INV-1205 is the 1,000-credit pack)
//   AI credits           → data/aiCredits.js (the plan includes 3,000 a month; packs bought show as invoices here)
//   disputes             → apps/admin/pages/payments/store.js DSP-2038 (Stripe, waiting for Acme's evidence)
//   support access       → apps/admin/store.js supportAccessStore.grants.acme, orgs/org-data.js IMP_HISTORY h1
//   banner               → apps/admin/pages/comms/store.js annStore a1 (live banner), comms/status-store.js MAINTENANCE m1
//
//   PLAN, PLAN_USAGE, planInvoices(ai)
//   disputesStore / useDisputes / submitEvidence(id, { note, files })
//   supportAccessStore / useSupportAccess / setSupportAccess(on, until) · SUPPORT_SESSIONS
//   PLATFORM_BANNERS, bannersStore / useBanner() / dismissBanner(id)
import { createStore, useStore } from '../pages/settings/toast'
import { sharedStore } from './shared'

export const BILLING_HREF = '/settings/billing'

export const PLAN = {
  name: 'Growth', price: 199, period: 'monthly', renews: 'Tue 1 Dec', card: 'Visa ending 4417', cardExpires: '08/28',
  since: '12 Feb 2026', billingEmail: 'arif@acme.com', aiIncluded: 3000,
}

/** Plan limits and what Acme uses now: [label, used, limit, unit?]. AI credits are shown on their own. */
export const PLAN_USAGE = [
  ['Seats', 13, 25],
  ['Products', 3, 3],
  ['Channels', 17, 20],
  ['Chats this month', 4210, 10000],
  ['Storage', 38, 50, 'GB'],
]
export const API_LIMIT = '600 requests a minute'

const PLAN_INVOICES = [
  { id: 'INV-1198', date: '1 Nov 2026', amount: 199, status: 'Paid', line: 'Growth plan · 1 – 30 Nov' },
  { id: 'INV-1150', date: '1 Oct 2026', amount: 199, status: 'Paid', line: 'Growth plan · 1 – 31 Oct' },
]
const dayOf = (d) => Number(String(d).split(' ')[0]) || 0
/** Plan invoices plus one invoice per AI credit pack bought (from aiCredits purchases), newest first. */
export function planInvoices(ai) {
  const packs = (ai?.purchases ?? []).map((p, i) => ({
    id: p.invoice ?? `INV-${1220 + i}`, date: `${p.on} 2026`, amount: p.price, status: 'Paid',
    line: `AI credit pack · ${p.credits.toLocaleString('en-US')} credits`, by: p.by,
  }))
  const nov = [...packs, PLAN_INVOICES[0]].sort((a, b) => dayOf(b.date) - dayOf(a.date))
  return [...nov, PLAN_INVOICES[1]]
}

/* ---------- payment disputes on Acme's own payment links (Acme answers them; EzyDesk asked for evidence) ---------- */
export const disputesStore = sharedStore('billing-disputes', [
  { id: 'DSP-2038', gw: 'Stripe', amount: '$249.00', customer: 'j•••@protonmail.com', reason: 'Fraudulent', opened: '14 Nov', due: '28 Nov', link: 'PL-86904',
    paid: '2 Nov 13:10 · card ending 0071', sentBy: 'Sara Ali in chat', status: 'waiting', asked: '14 Nov 09:10' },
])
export const useDisputes = () => useStore(disputesStore)[0]
export const disputeStatus = (d) => (d.status === 'submitted' ? `Evidence submitted ${d.submitted}` : `Waiting for evidence, due ${d.due}`)
export function submitEvidence(id, { note, files }) {
  disputesStore.set(disputesStore.get().map((d) => (d.id === id ? { ...d, status: 'submitted', submitted: 'Today 10:40', note, files } : d)))
}
export function withdrawEvidence(id) {
  disputesStore.set(disputesStore.get().map((d) => (d.id === id ? { ...d, status: 'waiting', submitted: null, note: null, files: null } : d)))
}

/* ---------- EzyDesk support access (Zendesk "grant temporary access") ---------- */
export const ACCESS_DURATIONS = [
  ['Until Fri 20 Nov 18:00', 'Fri 20 Nov 18:00'],
  ['For 24 hours', 'Wed 18 Nov 10:40'],
  ['For 7 days', 'Tue 24 Nov 10:40'],
  ['For 30 days', 'Thu 17 Dec 10:40'],
]
export const supportAccessStore = createStore({ on: true, by: 'Arif Sarkar', since: '16 Nov 14:50', until: 'Fri 20 Nov 18:00' })
export const useSupportAccess = () => useStore(supportAccessStore)[0]
export const setSupportAccess = (on, until, by = 'Rafi Hasan') => supportAccessStore.set(on
  ? { on: true, by, since: 'Today 10:40', until }
  : { ...supportAccessStore.get(), on: false })
/** EzyDesk staff sessions in this workspace (impersonation). Shown in Settings › Security and the audit log. */
export const SUPPORT_SESSIONS = [
  { id: 'imp1', by: 'Tom Becker', ticket: 'S-2280', reason: 'Help configuring SLA rules for Acme Store', start: '16 Nov 15:02', end: '16 Nov 15:21', access: 'Read-only', length: '19 min' },
]

/* ---------- platform banner: one at a time, under the top bar ---------- */
// kind: maintenance (service notice, first) | announcement. dismiss: 'dismissible' | 'sticky'.
export const PLATFORM_BANNERS = [
  { id: 'm1', kind: 'maintenance', text: 'Scheduled maintenance Mon 23 Nov, 08:00 to 08:30 your time. Email sending may be delayed.',
    cta: { label: 'See the status page', url: 'https://status.ezydesk.app' }, dismiss: 'dismissible' },
  { id: 'a1', kind: 'announcement', text: 'Payment links in chat are here. Send a payment request from the composer.',
    cta: { label: 'Set up payment links', url: '/integrations/connected' }, dismiss: 'dismissible' },
]
export const bannersStore = sharedStore('platform-banners', { dismissed: [] })
export const dismissBanner = (id) => bannersStore.set({ dismissed: [...bannersStore.get().dismissed, id] })
export const restoreBanner = (id) => bannersStore.set({ dismissed: bannersStore.get().dismissed.filter((x) => x !== id) })
/** The one banner to show now, or null. */
export function useBanner() {
  const [{ dismissed }] = useStore(bannersStore)
  return PLATFORM_BANNERS.find((b) => b.dismiss === 'sticky' || !dismissed.includes(b.id)) ?? null
}
