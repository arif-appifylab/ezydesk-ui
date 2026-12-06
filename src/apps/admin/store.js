// Super admin shared state: one module-level store per thing, so an action on one admin page shows on every other.
// Any admin page may import from here. Stores owned by one section live next to it:
//   pages/comms/status-store.js (status page), pages/support/store.js (support requests).
//
//   orgs            useOrgs() -> [orgs, updateOrg], getOrgs(), findOrg(id), updateOrg(id, patch), suspendOrg, reactivateOrg
//   audit log       logAudit({ action, target, org?, reason?, before?, after?, detail? }), useAuditLog()
//   limits          useLimits() -> { defaults, trial, overrides }, limitsOf(org, limits), usageOf(org),
//                   addOverride, removeOverride, restoreOverride, setOrgLimits, savePlanLimits, OVERRIDE_KEYS, baseLimitsOf
//   feature flags   useFlags(), flagOnFor(flag, orgId), setFlagForOrg(key, orgId, on), saveFlag(flag)
//   modules         useModules(), setModule(orgId, module, on)
//   data requests   useDataRequests(), addDataRequest(fields), patchDataRequest(id, patch)
//   sidebar counts  useNavCounts(), setNavCount('section/page', n)
//   plans/billing   PLANS, PLAN_LIMITS, useSubs(), subOf, changePlan, cancelSub, useInvoices(), refundInvoice, useRecovery(), retryPayment…
//   AI credits      creditsOf(org), grantCredits(orgId, n, reason), useCreditGrants(), AI_SOURCE, platformAi()
//   support access  useSupportAccess(), accessStateOf(org), requestSupportAccess(orgId, ticket, reason)
//   approvals       requestApproval({ kind, title, org, reason, changes, apply }), useApprovals(), decideApproval, cancelApproval
//   flag schedules  useFlagSchedule(), applyFlagRollout, cancelFlagSchedule, FLAG_HISTORY
import { DEMO } from '../../data/clock'
import { createStore, useStore } from '../../pages/settings/toast'
import { ORGS, STAFF_ME } from './data'
import { getAi } from '../../data/aiCredits'

export const nowLabel = () => `Today ${DEMO.time}`
const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

/* ================= organizations ================= */
export const orgsStore = createStore(ORGS.map((o) => ({ ...o })))
export const getOrgs = () => orgsStore.get()
export const findOrg = (id) => getOrgs().find((o) => o.id === id) ?? ORGS.find((o) => o.id === id)
export function updateOrg(id, patch) {
  orgsStore.set((list) => list.map((o) => (o.id === id ? { ...o, ...(typeof patch === 'function' ? patch(o) : patch) } : o)))
}
export function useOrgs() {
  const [orgs] = useStore(orgsStore)
  return [orgs, updateOrg]
}

/* ================= audit log (rows added in this session; pages/audit shows them above the seeded history) ================= */
export const auditStore = createStore([])
let auditSeq = 1042
/** Adds one row to the platform audit log. Call it from every sensitive action. */
export function logAudit({ action, target, org = null, reason = '', before = null, after = null, detail }) {
  auditSeq += 1
  const row = { id: `a${auditSeq}`, day: 0, t: DEMO.time, actor: STAFF_ME.name, action, org, target, reason, ip: '203.0.113.12', before, after, detail }
  auditStore.set((list) => [row, ...list])
  return row
}
export const useAuditLog = () => useStore(auditStore)[0]

/** Suspend / reactivate: the same change whichever page starts it (Organizations, Abuse reports). */
export function suspendOrg(id, reason, category = 'Abuse or spam') {
  const o = findOrg(id)
  if (!o || o.status === 'suspended') return
  updateOrg(id, { prevStatus: o.status, status: 'suspended', suspendReason: reason, suspendedOn: '17 Nov' })
  logAudit({ action: 'Suspended', org: id, target: o.name, reason, before: { status: o.status }, after: { status: 'suspended', category } })
}
export function reactivateOrg(id, reason) {
  const o = findOrg(id)
  if (!o) return
  const status = o.prevStatus && o.prevStatus !== 'suspended' && o.prevStatus !== 'deletion' ? o.prevStatus : 'active'
  updateOrg(id, { status, suspendReason: null, deletionOn: null })
  logAudit({ action: 'Reactivated', org: id, target: o.name, reason, before: { status: o.status }, after: { status } })
}

/* ================= plans, limits and billing =================
   Limits come from the organization's plan (Stripe Entitlements pattern): Starter, Growth or Business, or the trial
   column while it is in trial. Org overrides sit on top. AI credits are not overridden here: staff grant extra
   credits instead (grantCredits), so there is one way to give an organization more AI. */
export const LIMIT_KEYS = ['seats', 'products', 'channels', 'chats', 'ai', 'storage', 'api']
/** Limits staff can override per organization (AI credits use grantCredits). */
export const OVERRIDE_KEYS = LIMIT_KEYS.filter((k) => k !== 'ai')
export const LIMIT_LABELS = { seats: 'Seats', products: 'Products', channels: 'Channels', chats: 'Chats / month', ai: 'AI credits / month', storage: 'Storage', api: 'API requests / min' }
export const LIMIT_UNITS = { storage: ' GB' }
export const PLANS = [
  { id: 'starter', name: 'Starter', monthly: 49, yearly: 490 },
  { id: 'growth', name: 'Growth', monthly: 199, yearly: 1990 },
  { id: 'business', name: 'Business', monthly: 499, yearly: 4990 },
]
export const planById = (id) => PLANS.find((p) => p.id === id) ?? PLANS[1]
export const PLAN_LIMITS = {
  starter: { seats: 5, products: 1, channels: 5, chats: 2000, ai: 500, storage: 10, api: 120 },
  growth: { seats: 25, products: 3, channels: 20, chats: 10000, ai: 3000, storage: 50, api: 600 },
  business: { seats: 50, products: 10, channels: 50, chats: 30000, ai: 10000, storage: 200, api: 1000 },
}
/** Kept for older imports: the Growth plan is the most common plan. */
export const DEFAULT_LIMITS = PLAN_LIMITS.growth
export const TRIAL_LIMITS = { seats: 5, products: 1, channels: 3, chats: 1000, ai: 300, storage: 5, api: 120 }
export const STORAGE_USED = { acme: 38, rossi: 11, kite: 1.2, hoshi: 29, northwind: 6, 'daraz-mart': 104, shikho: 47, lopez: 3, fjord: 2, carter: 0.4 }
export const CHANNELS_USED = { acme: 17, rossi: 3, kite: 2, hoshi: 6, northwind: 2, 'daraz-mart': 9, shikho: 6, lopez: 2, fjord: 1, carter: 1 }

export const limitsStore = createStore({
  plans: { starter: { ...PLAN_LIMITS.starter }, growth: { ...PLAN_LIMITS.growth }, business: { ...PLAN_LIMITS.business } },
  trial: { ...TRIAL_LIMITS },
  // one row per org and resource
  overrides: [
    { id: 'o2', org: 'daraz-mart', res: 'seats', value: 30, expires: '31 Jan 2027', by: 'Lina Haque', reason: 'Seasonal agents for the sale period' },
    { id: 'o3', org: 'daraz-mart', res: 'chats', value: 15000, expires: '31 Dec 2026', by: 'Nadia Karim', reason: '11.11 and year-end sale campaigns' },
    { id: 'o4', org: 'daraz-mart', res: 'storage', value: 120, expires: 'Never', by: 'Tom Becker', reason: 'Product image library migrated from previous helpdesk' },
    { id: 'o5', org: 'shikho', res: 'chats', value: 12000, expires: '28 Feb 2027', by: 'Lina Haque', reason: 'Admission season, 3x normal chat volume' },
    { id: 'o7', org: 'hoshi', res: 'api', value: 1200, expires: '30 Nov 2026', by: 'Tom Becker', reason: 'One-time order history sync from Shopify', soon: true },
  ],
})
export const useLimits = () => useStore(limitsStore)[0]
export const usageOf = (o) => ({ seats: o.seats, products: o.products, channels: CHANNELS_USED[o.id] ?? 1, chats: o.chats30, ai: o.aiActions30, storage: STORAGE_USED[o.id] ?? 1, api: Math.round(o.chats30 / 40) })
/** The plan limits an org starts from: the trial column while in trial, otherwise its plan's column. */
export function baseLimitsOf(o, limits = limitsStore.get()) {
  if (o.status === 'trial') return limits.trial
  return limits.plans[subOf(o.id)?.plan ?? 'growth'] ?? limits.plans.growth
}
/** The limits one org really has: its plan (trial column while in trial) plus its override rows. */
export function limitsOf(o, limits = limitsStore.get()) {
  return { ...baseLimitsOf(o, limits), ...Object.fromEntries(limits.overrides.filter((r) => r.org === o.id).map((r) => [r.res, r.value])) }
}
export const overridesOf = (orgId, limits = limitsStore.get()) => limits.overrides.filter((r) => r.org === orgId)

export function addOverride({ org, res, value, expires, reason }) {
  const o = findOrg(org)
  const before = limitsOf(o)[res]
  const row = { id: uid('o'), org, res, value: Number(value), expires, by: STAFF_ME.name, reason }
  limitsStore.set((s) => ({ ...s, overrides: [row, ...s.overrides.filter((r) => !(r.org === org && r.res === res))] }))
  logAudit({ action: 'Limit changed', org, target: LIMIT_LABELS[res], reason, before: { [res]: String(before) }, after: { [res]: String(row.value), expires } })
  return row
}
export function removeOverride(id, reason = '') {
  const row = limitsStore.get().overrides.find((r) => r.id === id)
  if (!row) return null
  limitsStore.set((s) => ({ ...s, overrides: s.overrides.filter((r) => r.id !== id) }))
  logAudit({ action: 'Limit changed', org: row.org, target: `${LIMIT_LABELS[row.res]} override removed`, reason, before: { [row.res]: String(row.value) }, after: { [row.res]: 'plan limit' } })
  return row
}
export function restoreOverride(row) {
  limitsStore.set((s) => ({ ...s, overrides: [row, ...s.overrides.filter((r) => r.id !== row.id)] }))
  logAudit({ action: 'Limit changed', org: row.org, target: `${LIMIT_LABELS[row.res]} override restored`, after: { [row.res]: String(row.value) } })
}
/** Org page "Change limits": every value that differs from the org's plan becomes (or replaces) an override row. */
export function setOrgLimits(orgId, values, expires, reason) {
  const o = findOrg(orgId)
  const s = limitsStore.get()
  const base = baseLimitsOf(o, s)
  const cur = limitsOf(o, s)
  const changed = OVERRIDE_KEYS.filter((k) => values[k] != null && Number(values[k]) !== cur[k])
  if (!changed.length) return 0
  const rows = changed.filter((k) => Number(values[k]) !== base[k]).map((k) => ({ id: uid('o'), org: orgId, res: k, value: Number(values[k]), expires, by: STAFF_ME.name, reason }))
  limitsStore.set((st) => ({ ...st, overrides: [...rows, ...st.overrides.filter((r) => !(r.org === orgId && changed.includes(r.res)))] }))
  logAudit({ action: 'Limit changed', org: orgId, target: changed.map((k) => LIMIT_LABELS[k]).join(', '), reason,
    before: Object.fromEntries(changed.map((k) => [k, String(cur[k])])), after: { ...Object.fromEntries(changed.map((k) => [k, String(values[k])])), expires } })
  return changed.length
}
/** Plan limits page. plans: { starter, growth, business }, trial. Runs after a second person approves. */
export function savePlanLimits(plans, trial, reason, approvedBy) {
  const s = limitsStore.get()
  const num = (obj) => Object.fromEntries(LIMIT_KEYS.map((k) => [k, Number(obj[k])]))
  const next = { plans: Object.fromEntries(PLANS.map((p) => [p.id, num(plans[p.id])])), trial: num(trial) }
  const diff = (a, b, p) => LIMIT_KEYS.filter((k) => a[k] !== b[k]).map((k) => [`${p}.${k}`, [String(a[k]), String(b[k])]])
  const changes = [...PLANS.flatMap((p) => diff(s.plans[p.id], next.plans[p.id], p.id)), ...diff(s.trial, next.trial, 'trial')]
  limitsStore.set((st) => ({ ...st, ...next }))
  logAudit({ action: 'Limit changed', target: 'Plan limits', reason, detail: approvedBy ? `Approved by ${approvedBy}` : undefined,
    before: Object.fromEntries(changes.map(([k, v]) => [k, v[0]])), after: Object.fromEntries(changes.map(([k, v]) => [k, v[1]])) })
}
/** Human list of what changes between two plan-limit drafts, e.g. ["Growth seats 25 → 30"]. */
export function planLimitChanges(fromPlans, fromTrial, toPlans, toTrial) {
  const out = []
  PLANS.forEach((p) => LIMIT_KEYS.forEach((k) => { if (Number(fromPlans[p.id][k]) !== Number(toPlans[p.id][k])) out.push(`${p.name} ${LIMIT_LABELS[k].toLowerCase()} ${Number(fromPlans[p.id][k]).toLocaleString('en-US')} → ${Number(toPlans[p.id][k]).toLocaleString('en-US')}`) }))
  LIMIT_KEYS.forEach((k) => { if (Number(fromTrial[k]) !== Number(toTrial[k])) out.push(`Trial ${LIMIT_LABELS[k].toLowerCase()} ${Number(fromTrial[k]).toLocaleString('en-US')} → ${Number(toTrial[k]).toLocaleString('en-US')}`) })
  return out
}

/* ---------- subscriptions (Stripe Billing states: trialing, active, past_due, paused, canceled) ---------- */
export const SUB_STATUS = { trialing: ['Trial', 'info'], active: ['Active', 'ok'], past_due: ['Past due', 'bad'], paused: ['Paused', 'warn'], canceled: ['Canceled', undefined] }
export const subsStore = createStore({
  acme: { plan: 'growth', period: 'monthly', status: 'active', renews: '1 Dec 2026', card: 'Visa ending 4417', since: '12 Feb 2026' },
  rossi: { plan: 'growth', period: 'yearly', status: 'active', renews: '3 Mar 2027', card: 'Mastercard ending 2210', since: '3 Mar 2026' },
  kite: { plan: 'growth', period: 'monthly', status: 'trialing', renews: null, card: null, since: '9 Nov 2026' },
  hoshi: { plan: 'business', period: 'monthly', status: 'past_due', renews: '15 Dec 2026', card: 'Visa ending 0931 (expired 10/26)', since: '21 Jan 2026' },
  northwind: { plan: 'growth', period: 'monthly', status: 'past_due', renews: '9 Dec 2026', card: 'Mastercard ending 5521', since: '2 May 2026' },
  'daraz-mart': { plan: 'growth', period: 'yearly', status: 'active', renews: '14 Aug 2027', card: 'Visa ending 8802', since: '14 Aug 2025' },
  shikho: { plan: 'growth', period: 'yearly', status: 'active', renews: '30 Sep 2027', card: 'Amex ending 1007', since: '30 Sep 2025' },
  lopez: { plan: 'starter', period: 'monthly', status: 'paused', renews: null, card: 'Visa ending 3390', since: '18 Jun 2026', note: 'Billing paused while the organization is suspended' },
  fjord: { plan: 'starter', period: 'monthly', status: 'canceled', renews: null, card: 'Visa ending 6120', since: '7 Jul 2026', note: 'Ends on 24 Nov with the scheduled deletion' },
  carter: { plan: 'starter', period: 'monthly', status: 'trialing', renews: null, card: null, since: '12 Nov 2026' },
})
export const useSubs = () => useStore(subsStore)[0]
export const subOf = (orgId) => subsStore.get()[orgId]
export const priceOf = (sub) => (sub ? planById(sub.plan)[sub.period] : 0)
/** Monthly recurring revenue of one subscription (yearly plans count as a twelfth). Trials, paused and canceled count 0. */
export const mrrOf = (sub) => (sub && (sub.status === 'active' || sub.status === 'past_due') ? Math.round(sub.period === 'yearly' ? priceOf(sub) / 12 : priceOf(sub)) : 0)
export const money = (n) => `$${Number(n).toLocaleString('en-US')}`
export function patchSub(orgId, patch) { subsStore.set((s) => ({ ...s, [orgId]: { ...s[orgId], ...patch } })) }
export function changePlan(orgId, { plan, period, when }, reason) {
  const before = subOf(orgId)
  const o = findOrg(orgId)
  if (when === 'renewal') patchSub(orgId, { pendingPlan: { plan, period } })
  else patchSub(orgId, { plan, period, pendingPlan: null })
  logAudit({ action: 'Plan changed', org: orgId, target: o.name, reason,
    before: { plan: `${planById(before.plan).name} · ${before.period}` },
    after: { plan: `${planById(plan).name} · ${period}`, takes_effect: when === 'renewal' ? (before.renews ?? 'at renewal') : 'now, prorated' } })
}
export function cancelSub(orgId, reason) {
  const before = subOf(orgId)
  patchSub(orgId, { cancelAt: before.renews ?? 'end of period' })
  logAudit({ action: 'Subscription canceled', org: orgId, target: findOrg(orgId).name, reason, before: { status: before.status }, after: { cancels_on: before.renews ?? 'end of period' } })
  return before
}
export function undoCancelSub(orgId) {
  patchSub(orgId, { cancelAt: null })
  logAudit({ action: 'Subscription resumed', org: orgId, target: findOrg(orgId).name, detail: 'Cancellation undone' })
}

/* ---------- invoices ---------- */
// status: paid | open | failed | refunded | void
const inv = (id, org, date, amount, status, line) => ({ id, org, date, amount, status, lines: [[line, amount]] })
export const invoicesStore = createStore([
  inv('INV-1214', 'hoshi', '15 Nov 2026', 499, 'failed', 'Business plan · monthly · 15 Nov – 14 Dec'),
  inv('INV-1209', 'fjord', '7 Nov 2026', 49, 'paid', 'Starter plan · monthly · 7 Nov – 6 Dec'),
  inv('INV-1205', 'acme', '9 Nov 2026', 20, 'paid', 'AI credit pack · 1,000 credits'),
  inv('INV-1203', 'northwind', '9 Nov 2026', 199, 'failed', 'Growth plan · monthly · 9 Nov – 8 Dec'),
  inv('INV-1198', 'acme', '1 Nov 2026', 199, 'paid', 'Growth plan · monthly · 1 – 30 Nov'),
  inv('INV-1176', 'lopez', '18 Oct 2026', 49, 'paid', 'Starter plan · monthly · 18 Oct – 17 Nov'),
  inv('INV-1171', 'hoshi', '15 Oct 2026', 499, 'paid', 'Business plan · monthly · 15 Oct – 14 Nov'),
  inv('INV-1163', 'northwind', '9 Oct 2026', 199, 'paid', 'Growth plan · monthly · 9 Oct – 8 Nov'),
  inv('INV-1150', 'acme', '1 Oct 2026', 199, 'paid', 'Growth plan · monthly · 1 – 31 Oct'),
  inv('INV-1142', 'shikho', '30 Sep 2026', 1990, 'paid', 'Growth plan · yearly · 30 Sep 2026 – 29 Sep 2027'),
  inv('INV-1108', 'daraz-mart', '14 Aug 2026', 1990, 'paid', 'Growth plan · yearly · 14 Aug 2026 – 13 Aug 2027'),
  inv('INV-0962', 'rossi', '3 Mar 2026', 1990, 'paid', 'Growth plan · yearly · 3 Mar 2026 – 2 Mar 2027'),
])
export const useInvoices = () => useStore(invoicesStore)[0]
export const patchInvoice = (id, patch) => invoicesStore.set((l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)))
export function refundInvoice(id, reason) {
  const i = invoicesStore.get().find((x) => x.id === id)
  patchInvoice(id, { status: 'refunded', refunded: nowLabel() })
  logAudit({ action: 'Invoice refunded', org: i.org, target: `${i.id} · ${money(i.amount)}`, reason, before: { status: 'paid' }, after: { status: 'refunded' } })
}

/* ---------- failed payments (Stripe Smart Retries + dunning emails) ---------- */
export const recoveryStore = createStore({
  settings: { smart: true, tries: '4 tries', window: '2 weeks', after: 'Cancel the subscription', emailFailed: true, emailCard: true },
  cases: {
    northwind: { invoice: 'INV-1203', attempts: [['9 Nov', 'Card declined: insufficient funds'], ['12 Nov', 'Card declined: insufficient funds'], ['15 Nov', 'Card declined: insufficient funds']], next: '19 Nov', final: '19 Nov',
      emails: [['9 Nov', 'Payment failed'], ['12 Nov', 'Reminder: update your card'], ['15 Nov', 'Last reminder before cancellation']] },
    hoshi: { invoice: 'INV-1214', attempts: [['15 Nov', 'Card expired']], next: '18 Nov', final: '29 Nov', emails: [['15 Nov', 'Payment failed: card expired']] },
  },
})
export const useRecovery = () => useStore(recoveryStore)[0]
const patchCase = (orgId, patch) => recoveryStore.set((s) => ({ ...s, cases: { ...s.cases, [orgId]: { ...s.cases[orgId], ...patch } } }))
export function retryPayment(orgId) {
  const c = recoveryStore.get().cases[orgId]
  const why = c.attempts.at(-1)?.[1] ?? 'Card declined'
  patchCase(orgId, { attempts: [...c.attempts, [`Today ${DEMO.time}`, why, 'manual']] })
  logAudit({ action: 'Payment retried', org: orgId, target: c.invoice, after: { result: `failed: ${why.toLowerCase()}` } })
  return why
}
export function sendCardLink(orgId) {
  const c = recoveryStore.get().cases[orgId]
  patchCase(orgId, { emails: [...c.emails, [`Today ${DEMO.time}`, 'Update your card (link sent by EzyDesk staff)']] })
  logAudit({ action: 'Card update link sent', org: orgId, target: c.invoice, detail: `Emailed to ${findOrg(orgId).owner}` })
}
export function extendGrace(orgId, days, reason) {
  const c = recoveryStore.get().cases[orgId]
  const d = new Date(`${c.final} 2026`); d.setDate(d.getDate() + days)
  const label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  patchCase(orgId, { final: label })
  logAudit({ action: 'Grace period extended', org: orgId, target: c.invoice, reason, before: { last_try: c.final }, after: { last_try: label } })
  return label
}
/** Paid outside the card flow (bank transfer): the invoice is paid and the subscription is active again. */
export function markPaid(orgId, reason) {
  const c = recoveryStore.get().cases[orgId]
  patchInvoice(c.invoice, { status: 'paid', paidNote: 'Marked paid by EzyDesk staff' })
  patchSub(orgId, { status: 'active' })
  recoveryStore.set((s) => { const { [orgId]: _gone, ...rest } = s.cases; return { ...s, cases: rest } })
  logAudit({ action: 'Invoice marked paid', org: orgId, target: c.invoice, reason, before: { status: 'past due' }, after: { status: 'active' } })
}
export function saveRecoverySettings(settings, reason) {
  const before = recoveryStore.get().settings
  const keys = Object.keys(settings).filter((k) => settings[k] !== before[k])
  recoveryStore.set((s) => ({ ...s, settings }))
  logAudit({ action: 'Billing settings changed', target: 'Failed payment recovery', reason, before: Object.fromEntries(keys.map((k) => [k, String(before[k])])), after: Object.fromEntries(keys.map((k) => [k, String(settings[k])])) })
}

/* ---------- AI credits (one credit = one AI action; see src/data/aiCredits.js for the dashboard side) ----------
   Every plan includes a monthly number of credits (the "ai" plan limit). Organizations can buy more, staff can
   grant more (with a reason, logged), or the organization can switch to its own Anthropic or OpenAI key, in which
   case its AI actions do not use credits. Acme's numbers match the dashboard: 3,000 included, 1,000 added, 2,140 used. */
const ACME_AI = getAi()
export const AI_SOURCE = {
  acme: { source: ACME_AI.source, key: { provider: ACME_AI.ownKey.provider, state: ACME_AI.source === 'own-key' ? 'In use' : 'Saved, not in use' } },
  hoshi: { source: 'own-key', key: { provider: 'OpenAI', state: 'In use' } },
  shikho: { source: 'own-key', key: { provider: 'Anthropic', state: 'In use' } },
  northwind: { source: 'credits', key: { provider: 'OpenAI', state: 'Invalid' } },
}
export const creditGrantsStore = createStore([
  { id: 'g1', org: 'acme', amount: ACME_AI.added, kind: 'bought', by: 'Arif Sarkar', when: '9 Nov', reason: 'Credit pack (INV-1205)' },
  { id: 'g2', org: 'daraz-mart', amount: 2300, kind: 'granted', by: 'Nadia Karim', when: '2 Nov', reason: '11.11 and year-end sale campaigns' },
])
export const useCreditGrants = () => useStore(creditGrantsStore)[0]
/** AI credits of one org this cycle: { included, added, used, left, ownKey, provider, keyState, actions }. */
export function creditsOf(o, limits = limitsStore.get(), grants = creditGrantsStore.get()) {
  const src = AI_SOURCE[o.id]
  const ownKey = src?.source === 'own-key'
  const included = limitsOf(o, limits).ai
  const added = grants.filter((g) => g.org === o.id).reduce((n, g) => n + g.amount, 0)
  const used = ownKey ? 0 : o.aiActions30
  return { included, added, used, left: Math.max(0, included + added - used), ownKey, provider: src?.key?.provider ?? null, keyState: src?.key?.state ?? null, actions: o.aiActions30 }
}
export function grantCredits(orgId, amount, reason) {
  const o = findOrg(orgId)
  const before = creditsOf(o)
  const row = { id: uid('g'), org: orgId, amount: Number(amount), kind: 'granted', by: STAFF_ME.name, when: nowLabel(), reason }
  creditGrantsStore.set((l) => [row, ...l])
  logAudit({ action: 'AI credits granted', org: orgId, target: `${Number(amount).toLocaleString('en-US')} AI credits`, reason,
    before: { credits_added: before.added.toLocaleString('en-US') }, after: { credits_added: (before.added + Number(amount)).toLocaleString('en-US'), valid_until: '30 Nov (end of cycle)' } })
  return row
}
export function removeGrant(id) {
  const row = creditGrantsStore.get().find((g) => g.id === id)
  creditGrantsStore.set((l) => l.filter((g) => g.id !== id))
  if (row) logAudit({ action: 'AI credits granted', org: row.org, target: 'Grant undone', detail: `${row.amount} credits removed` })
}
/** Platform-wide AI this cycle (all 128 organizations). The 10 demo organizations are part of these totals. */
export const PLATFORM_AI_BASE = { included: 151500, added: 8300, used: 12480, ownKeyActions: 5040, ownKeyOrgs: 9 }
const SEED_ADDED = ACME_AI.added + 2300
/** Platform totals moved by grants made in this session. */
export function platformAi(grants = creditGrantsStore.get()) {
  const added = grants.reduce((n, g) => n + g.amount, 0)
  return { ...PLATFORM_AI_BASE, added: PLATFORM_AI_BASE.added - SEED_ADDED + added }
}

/* ================= feature flags ================= */
export const flagsStore = createStore([
  { key: 'ai-agent-v2', name: 'AI agent v2', desc: 'Multi-step actions: refunds, order edits and bookings through MCP tools, with approval steps.', owner: 'Nadia Karim', rollout: 35, include: ['acme', 'daraz-mart', 'hoshi'], exclude: ['northwind'], killed: false, updated: '15 Nov', env: 'Production' },
  { key: 'wa-flows', name: 'WhatsApp Flows in chat', desc: 'Send WhatsApp Flows (forms, bookings) from the composer and read answers in the sidebar.', owner: 'Tom Becker', rollout: 10, include: ['daraz-mart', 'shikho'], exclude: [], killed: false, updated: '12 Nov', env: 'Production' },
  { key: 'new-composer', name: 'New reply composer', desc: 'Unified composer with snippets, AI rewrite and channel-aware formatting.', owner: 'Lina Haque', rollout: 100, include: [], exclude: [], killed: false, updated: '2 Nov', env: 'Production' },
  { key: 'co-browse', name: 'Co-browsing', desc: 'Agents view and point on the visitor page from a live chat, with visitor consent.', owner: 'Tom Becker', rollout: 0, include: ['acme', 'rossi'], exclude: [], killed: false, updated: '9 Nov', env: 'Production' },
  { key: 'voice-notes', name: 'Voice notes in inbox', desc: 'Record and send voice notes on WhatsApp, Messenger and Telegram, with transcripts.', owner: 'Lina Haque', rollout: 60, include: [], exclude: ['lopez'], killed: false, updated: '6 Nov', env: 'Production' },
  { key: 'meta-batch-webhooks', name: 'Batched Meta webhooks', desc: 'Process Messenger and Instagram webhooks in batches of 50. Turned off during the Instagram delay on 17 Nov.', owner: 'Farhan Hossain', rollout: 50, include: [], exclude: [], killed: true, updated: 'Today 09:58', env: 'Production' },
  { key: 'kb-ai-search', name: 'AI answers in help center search', desc: 'Show a cited AI answer above help center search results.', owner: 'Nadia Karim', rollout: 25, include: ['shikho'], exclude: [], killed: false, updated: '28 Oct', env: 'Production' },
])
export const useFlags = () => useStore(flagsStore)[0]
/* Organizations are bucketed by id, so the same ones stay in as the percentage grows. */
const bucket = (key, orgId) => { let h = 0; for (const c of `${key}:${orgId}`) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % 100 }
export function flagOnFor(f, orgId) {
  if (f.killed || f.exclude.includes(orgId)) return false
  if (f.include.includes(orgId) || f.rollout >= 100) return true
  return bucket(f.key, orgId) < f.rollout
}
/** Why the flag has this value for the org: 'killed' | 'always on' | 'always off' | 'rollout'. */
export const flagSource = (f, orgId) => (f.killed ? 'Killed' : f.include.includes(orgId) ? 'Always on' : f.exclude.includes(orgId) ? 'Always off' : `Rollout ${f.rollout}%`)
export function saveFlag(next, reason = '') {
  const prev = flagsStore.get().find((f) => f.key === next.key)
  flagsStore.set((list) => list.map((f) => (f.key === next.key ? { ...next, updated: nowLabel() } : f)))
  const names = (ids) => ids.map((id) => findOrg(id)?.name ?? id).join(', ') || 'none'
  const pick = (f) => ({ rollout: `${f.rollout}%`, killed: f.killed ? 'yes' : 'no', always_on: names(f.include), always_off: names(f.exclude) })
  const a = pick(prev); const b = pick(next)
  const keys = Object.keys(a).filter((k) => a[k] !== b[k])
  if (keys.length) logAudit({ action: 'Flag changed', target: next.key, reason, before: Object.fromEntries(keys.map((k) => [k, a[k]])), after: Object.fromEntries(keys.map((k) => [k, b[k]])) })
}
/** Org page switch: puts the org on the flag's "always on" or "always off" list. */
export function setFlagForOrg(key, orgId, on) {
  const f = flagsStore.get().find((x) => x.key === key)
  if (!f) return
  const without = (l) => l.filter((id) => id !== orgId)
  const next = { ...f, include: on ? [...without(f.include), orgId] : without(f.include), exclude: on ? without(f.exclude) : [...without(f.exclude), orgId], updated: nowLabel() }
  flagsStore.set((list) => list.map((x) => (x.key === key ? next : x)))
  logAudit({ action: 'Flag changed', org: orgId, target: key, before: { [orgId]: on ? 'off' : 'on' }, after: { [orgId]: on ? 'always on' : 'always off' } })
}

/* ================= modules per org ================= */
export const MODULES = ['Inbox', 'Requests', 'Projects', 'CRM & deals', 'Campaigns', 'Calendar & meetings', 'Docs', 'Team chat', 'Shifts', 'Help center', 'Client portal', 'Status page', 'Automations', 'AI agents & MCP', 'Integrations', 'Reports']
const MODULES_OFF = {
  acme: [], rossi: ['Shifts', 'Campaigns', 'Status page'], kite: ['Shifts', 'Client portal', 'Status page', 'Campaigns'],
  hoshi: ['Projects', 'Status page'], northwind: ['Projects', 'Shifts', 'Client portal', 'Status page', 'AI agents & MCP'],
  'daraz-mart': ['Status page'], shikho: ['Client portal'], lopez: ['CRM & deals', 'Team chat', 'Status page', 'Reports'],
  fjord: ['Projects', 'Shifts', 'Status page', 'Campaigns'], carter: ['Automations', 'AI agents & MCP', 'Integrations', 'Reports', 'Shifts'],
}
export const modulesStore = createStore(Object.fromEntries(ORGS.map((o) => [o.id, Object.fromEntries(MODULES.map((m) => [m, !(MODULES_OFF[o.id] ?? []).includes(m)]))])))
export const useModules = () => useStore(modulesStore)[0]
export function setModule(orgId, mod, on, { log = true } = {}) {
  modulesStore.set((s) => ({ ...s, [orgId]: { ...s[orgId], [mod]: on } }))
  if (log) logAudit({ action: 'Module changed', org: orgId, target: mod, before: { [mod]: on ? 'off' : 'on' }, after: { [mod]: on ? 'on' : 'off' } })
}

/* ================= data requests (export / delete): Security, Data requests shows them; Organizations adds rows ================= */
// type: export | delete · scope: org | contact · status: received | processing | ready | confirm | scheduled | done | cancelled
export const dataRequestsStore = createStore([
  { id: 'DR-208', type: 'export', scope: 'org', org: 'fjord', subject: 'Whole workspace', by: 'Ingrid Berg (owner)', received: '10 Nov', due: '10 Dec', status: 'ready', size: '1.8 GB', note: 'Built 16 Nov. Link sent to the owner, valid until 23 Nov.' },
  { id: 'DR-207', type: 'delete', scope: 'contact', org: 'acme', subject: 'lena.vogel@gmx.de', by: 'Acme Inc. on behalf of contact', received: '14 Nov', due: '14 Dec', status: 'confirm' },
  { id: 'DR-206', type: 'export', scope: 'contact', org: 'hoshi', subject: 'k.sato@example.jp', by: 'Hoshi on behalf of contact', received: '13 Nov', due: '13 Dec', status: 'processing', progress: 64 },
  { id: 'DR-205', type: 'delete', scope: 'org', org: 'fjord', subject: 'Whole workspace (after export)', by: 'Ingrid Berg (owner)', received: '10 Nov', due: '24 Nov', status: 'scheduled' },
  { id: 'DR-201', type: 'delete', scope: 'contact', org: 'rossi', subject: 'm.bianchi@libero.it', by: 'Contact via privacy@ezydesk.app', received: '2 Nov', due: '2 Dec', status: 'received' },
  { id: 'DR-196', type: 'export', scope: 'org', org: 'northwind', subject: 'Whole workspace', by: 'Sam Patel (owner)', received: '28 Oct', due: '27 Nov', status: 'done' },
])
export const useDataRequests = () => useStore(dataRequestsStore)[0]
let drSeq = 208
export function addDataRequest(fields) {
  drSeq += 1
  const row = { id: `DR-${drSeq}`, received: '17 Nov', due: '17 Dec', status: 'received', scope: 'org', subject: 'Whole workspace', ...fields }
  dataRequestsStore.set((list) => [row, ...list])
  return row
}
export const patchDataRequest = (id, patch) => dataRequestsStore.set((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))
/** Days from today (17 Nov 2026) to a "24 Nov" style date. */
export function daysUntil(label) {
  const d = new Date(`${label} ${/ (Oct|Nov|Dec)$/.test(label) ? 2026 : 2027}`)
  return Math.round((d - new Date(2026, 10, 17)) / 86400000)
}

/* ================= sidebar counts (open work only; pages keep them current) ================= */
export const navCountsStore = createStore({ 'dashboard/alerts': 4, 'support/inbox': 7, 'security/abuse': 3, 'staff/approvals': 0 })
export const useNavCounts = () => useStore(navCountsStore)[0]
export const setNavCount = (key, n) => { if (navCountsStore.get()[key] !== n) navCountsStore.set((s) => ({ ...s, [key]: n })) }

/* ================= impersonation policy (Staff & roles sets it; every impersonation dialog follows it) ================= */
export const impPolicyStore = createStore({ notify: true, readOnly: true, maxMinutes: 60, requireGrant: true })
export const useImpPolicy = () => useStore(impPolicyStore)[0]

/* ================= organization counts by status (platform totals moved by changes made in this session) ================= */
export const STATUS_TOTALS = { active: 105, trial: 14, 'at-risk': 6, suspended: 2, deletion: 1 }
export function statusCountsOf(orgs) {
  const c = { ...STATUS_TOTALS }
  orgs.forEach((o) => { const seed = ORGS.find((x) => x.id === o.id); if (seed && seed.status !== o.status) { c[seed.status] -= 1; c[o.status] = (c[o.status] ?? 0) + 1 } })
  return c
}
export const useStatusCounts = () => statusCountsOf(useStore(orgsStore)[0])

/** Downloads rows as a CSV file (local only). columns: [[header, row => value]]. */
export function downloadCsv(name, columns, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const text = [columns.map(([h]) => esc(h)).join(','), ...rows.map((r) => columns.map(([, f]) => esc(f(r))).join(','))].join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Undo for setFlagForOrg: puts the flag's org lists back. */
export function restoreFlagTargets(key, { include, exclude }) {
  flagsStore.set((list) => list.map((f) => (f.key === key ? { ...f, include, exclude } : f)))
  logAudit({ action: 'Flag changed', target: key, detail: 'Org targeting change undone' })
}

/** Cancels an organization's scheduled deletion (Organizations "Cancel deletion" and Data requests "Cancel purge"). */
export function cancelOrgDeletion(orgId, reason) {
  const o = findOrg(orgId)
  const status = o.prevStatus && o.prevStatus !== 'deletion' ? o.prevStatus : 'active'
  updateOrg(orgId, { status, deletionOn: null })
  dataRequestsStore.get().filter((r) => r.org === orgId && r.type === 'delete' && r.scope === 'org' && r.status === 'scheduled')
    .forEach((r) => patchDataRequest(r.id, { status: 'cancelled', note: reason }))
  logAudit({ action: 'Deletion cancelled', org: orgId, target: o.name, reason, before: { status: o.status }, after: { status } })
}

/* ================= customer-granted support access (Zendesk "grant temporary access" pattern) =================
   An org admin turns on EzyDesk support access in their dashboard for a set time. Impersonation checks it.
   Suspended or pending-deletion organizations can be opened read-only for a trust and safety review without it. */
export const supportAccessStore = createStore({
  grants: {
    acme: { by: 'Arif Sarkar', since: '16 Nov 14:50', until: 'Fri 20 Nov 18:00' },
    'daraz-mart': { by: 'Rakib Hasan', since: 'Today 09:30', until: 'Today 18:00' },
    kite: { by: 'Priya Mehta', since: '13 Nov 11:20', until: 'Mon 23 Nov 23:59' },
  },
  requests: {},
})
export const useSupportAccess = () => useStore(supportAccessStore)[0]
/** 'granted' | 'review' (suspended or deleting: read-only review allowed) | 'requested' | 'none' | 'not-required' */
export function accessStateOf(o, s = supportAccessStore.get(), policy = impPolicyStore.get()) {
  if (!policy.requireGrant) return 'not-required'
  if (s.grants[o.id]) return 'granted'
  if (o.status === 'suspended' || o.status === 'deletion') return 'review'
  return s.requests[o.id] ? 'requested' : 'none'
}
export function requestSupportAccess(orgId, ticket, reason) {
  const o = findOrg(orgId)
  supportAccessStore.set((s) => ({ ...s, requests: { ...s.requests, [orgId]: { by: STAFF_ME.name, when: nowLabel(), ticket, reason } } }))
  logAudit({ action: 'Support access requested', org: orgId, target: o.name, reason: ticket ? `${ticket} · ${reason}` : reason, detail: `Emailed to ${o.owner} and workspace admins` })
}

/* ================= second-person approval (Forest Admin approval workflows) =================
   The riskiest actions are requested by one staff member and applied only when someone else approves:
   scheduling an organization's deletion, confirming a data deletion, plan limits, retention defaults and
   percentage changes on production feature flags. Requests and decisions go to the audit log. */
export const APPROVAL_KINDS = {
  deletion: 'Schedule organization deletion', 'data-delete': 'Confirm data deletion', 'plan-limits': 'Change plan limits',
  retention: 'Change retention defaults', flag: 'Feature flag rollout',
}
const approvalApply = new Map()
export const approvalsStore = createStore([])
export const useApprovals = () => useStore(approvalsStore)[0]
let apSeq = 30
/** Files a request. apply(approverName) runs when someone else approves. Returns the request. */
export function requestApproval({ kind, title, org = null, reason, changes = [], apply, by = STAFF_ME.name, when = nowLabel(), ref = null }) {
  apSeq += 1
  const row = { id: `AP-${apSeq}`, kind, title, org, reason, changes, by, when, ref, status: 'pending' }
  approvalApply.set(row.id, apply)
  approvalsStore.set((l) => [row, ...l])
  if (by === STAFF_ME.name) logAudit({ action: 'Approval requested', org, target: `${row.id} · ${title}`, reason })
  return row
}
export const pendingApprovalFor = (ref) => approvalsStore.get().find((a) => a.ref === ref && a.status === 'pending')
export function decideApproval(id, approve, note = '') {
  const row = approvalsStore.get().find((a) => a.id === id)
  if (!row || row.status !== 'pending' || row.by === STAFF_ME.name) return false
  approvalsStore.set((l) => l.map((a) => (a.id === id ? { ...a, status: approve ? 'approved' : 'rejected', decidedBy: STAFF_ME.name, decidedAt: nowLabel(), note } : a)))
  logAudit({ action: approve ? 'Approved' : 'Approval rejected', org: row.org, target: `${row.id} · ${row.title}`, reason: note, detail: `Requested by ${row.by}` })
  if (approve) approvalApply.get(id)?.(STAFF_ME.name, row)
  return true
}
export function cancelApproval(id) {
  const row = approvalsStore.get().find((a) => a.id === id)
  approvalsStore.set((l) => l.map((a) => (a.id === id ? { ...a, status: 'cancelled', decidedAt: nowLabel() } : a)))
  if (row) logAudit({ action: 'Approval cancelled', org: row.org, target: `${row.id} · ${row.title}` })
}
approvalsStore.sub(() => setNavCount('staff/approvals', approvalsStore.get().filter((a) => a.status === 'pending' && a.by !== STAFF_ME.name).length))

/* ================= feature flag schedules and history (LaunchDarkly) ================= */
/** Scheduled flag changes: { id, key, when, rollout, by, approvedBy }. A rollout change needs approval first. */
export const flagScheduleStore = createStore([
  { id: 'fs1', key: 'wa-flows', when: 'Mon 23 Nov 09:00', rollout: 25, by: 'Tom Becker', approvedBy: 'Nadia Karim' },
])
export const useFlagSchedule = () => useStore(flagScheduleStore)[0]
export function cancelFlagSchedule(id) {
  const row = flagScheduleStore.get().find((s) => s.id === id)
  flagScheduleStore.set((l) => l.filter((s) => s.id !== id))
  if (row) logAudit({ action: 'Flag changed', target: row.key, detail: `Scheduled change to ${row.rollout}% on ${row.when} cancelled` })
  return row
}
export const restoreFlagSchedule = (row) => flagScheduleStore.set((l) => [row, ...l])
/** Applies a rollout change that was approved: now, or as a scheduled change. */
export function applyFlagRollout(key, rollout, when, reason, approvedBy, requestedBy) {
  const f = flagsStore.get().find((x) => x.key === key)
  if (!f) return
  if (when && when !== 'now') {
    flagScheduleStore.set((l) => [{ id: uid('fs'), key, when, rollout, by: requestedBy, approvedBy }, ...l])
    logAudit({ action: 'Flag changed', target: key, reason, detail: `Scheduled for ${when}. Requested by ${requestedBy}, approved by ${approvedBy}`, before: { rollout: `${f.rollout}%` }, after: { rollout: `${rollout}% on ${when}` } })
  } else {
    flagsStore.set((list) => list.map((x) => (x.key === key ? { ...x, rollout, updated: nowLabel() } : x)))
    logAudit({ action: 'Flag changed', target: key, reason, detail: `Requested by ${requestedBy}, approved by ${approvedBy}`, before: { rollout: `${f.rollout}%` }, after: { rollout: `${rollout}%` } })
  }
}
/** Earlier changes per flag, older than this session (the audit log adds this session's). */
export const FLAG_HISTORY = [
  { key: 'meta-batch-webhooks', when: 'Today 09:58', by: 'Farhan Hossain', reason: 'INC-58: Instagram and Messenger webhooks delayed', before: { killed: 'no' }, after: { killed: 'yes' } },
  { key: 'wa-flows', when: '12 Nov 15:20', by: 'Tom Becker', reason: 'First 10% after Bazar Mart and Pathshala pilot', before: { rollout: '0%' }, after: { rollout: '10%' }, approvedBy: 'Nadia Karim' },
  { key: 'ai-agent-v2', when: '15 Nov 11:05', by: 'Nadia Karim', reason: 'Second wave of the beta', before: { rollout: '20%' }, after: { rollout: '35%' }, approvedBy: 'Arif Rahman' },
  { key: 'ai-agent-v2', when: '10 Nov 16:40', by: 'Lina Haque', reason: 'Owner asked to opt out after a wrong refund', before: { always_off: 'none' }, after: { always_off: 'Northwind' } },
  { key: 'new-composer', when: '2 Nov 10:00', by: 'Lina Haque', reason: 'General release', before: { rollout: '50%' }, after: { rollout: '100%' }, approvedBy: 'Nadia Karim' },
  { key: 'co-browse', when: '9 Nov 13:12', by: 'Tom Becker', reason: 'Beta orgs only until widget 4.2 is everywhere', before: { always_on: 'none' }, after: { always_on: 'Acme Inc., Rossi Labs' } },
  { key: 'voice-notes', when: '6 Nov 09:30', by: 'Lina Haque', reason: 'Transcripts fixed for Bangla', before: { rollout: '40%' }, after: { rollout: '60%' }, approvedBy: 'Nadia Karim' },
  { key: 'kb-ai-search', when: '28 Oct 14:00', by: 'Nadia Karim', reason: 'Start with a quarter of help centers', before: { rollout: '0%' }, after: { rollout: '25%' }, approvedBy: 'Arif Rahman' },
]

/* ================= seeded requests from other staff, waiting for a second person ================= */
requestApproval({ kind: 'flag', title: 'voice-notes rollout 60% → 100%', ref: 'flag:voice-notes', by: 'Lina Haque', when: 'Today 08:55',
  reason: 'No transcript errors for 10 days at 60%', changes: ['Rollout 60% → 100%, applied now'],
  apply: (approver) => applyFlagRollout('voice-notes', 100, 'now', 'No transcript errors for 10 days at 60%', approver, 'Lina Haque') })
requestApproval({ kind: 'data-delete', title: 'Delete contact lena.vogel@gmx.de', org: 'acme', ref: 'DR-207', by: 'Tom Becker', when: 'Today 09:12',
  reason: 'GDPR erasure request DR-207, identity confirmed by Acme on 14 Nov', changes: ['Contact, conversations, requests and files removed from Acme Inc.'],
  apply: (approver) => { patchDataRequest('DR-207', { status: 'done' }); logAudit({ action: 'Data deleted', org: 'acme', target: 'Contact lena.vogel@gmx.de', reason: 'GDPR erasure request (DR-207)', detail: `Requested by Tom Becker, approved by ${approver}` }) } })
