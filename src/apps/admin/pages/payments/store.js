// Payment gateways organizations use for their own payment links (not EzyDesk billing).
// Module-level, so a paused gateway, a resolved dispute or a chosen filter survives leaving the section.
//   paymentsStore { gateways, issues }, usePayments(), patchGateway(id, patch), patchGatewayOrg(id, orgId, patch),
//   patchIssue(id, patch), addIssueEvent(id, text, patch?), gatewayStatus(g), usePaymentsUi()
import { createStore, useStore } from '../../../../pages/settings/toast'
import { nowLabel } from '../../store'

// The same five gateways the dashboard offers (src/pages/integrations/data.js). health: ok | degraded.
const GATEWAYS = [
  { id: 'stripe', name: 'Stripe', tint: 'ez-tint-indigo', region: 'Global', currencies: '135+ currencies', methods: 'Cards, Apple Pay, Google Pay, Link', enabled: true, health: 'ok', success: 98.4, ms: 212, checked: 'Today 10:30, automatic: responded in 212 ms',
    fee: 'Connected via Stripe Connect Standard; Stripe bills the org. EzyDesk adds no application fee.',
    orgs: [{ org: 'acme', mode: 'Live', since: '20 Feb 2026', last: '9 min ago', vol: '$ 128.4K', paused: false }, { org: 'rossi', mode: 'Live', since: '8 Mar 2026', last: '1 h ago', vol: '€ 21.9K', paused: false }, { org: 'hoshi', mode: 'Live', since: '2 Feb 2026', last: '12 min ago', vol: '¥ 6.1M', paused: false }, { org: 'northwind', mode: 'Live', since: '9 May 2026', last: '4 days ago', vol: '£ 2.3K', paused: false }, { org: 'carter', mode: 'Sandbox', since: '13 Nov 2026', last: 'Today', vol: 'Test only', paused: false }] },
  { id: 'shurjopay', name: 'ShurjoPay', tint: 'ez-tint-green', region: 'Bangladesh', currencies: 'BDT', methods: 'Cards, bKash, Nagad, Rocket, net banking', enabled: true, health: 'ok', success: 96.8, ms: 388, checked: 'Today 10:30, automatic: responded in 388 ms',
    fee: 'ShurjoPay charges the org directly, about 1.5% to 2.5% per payment depending on method.',
    orgs: [{ org: 'daraz-mart', mode: 'Live', since: '2 Sep 2025', last: '4 min ago', vol: '৳ 6.82M', paused: false }, { org: 'shikho', mode: 'Live', since: '11 Oct 2025', last: '18 min ago', vol: '৳ 2.14M', paused: false }, { org: 'acme', mode: 'Live', since: '14 Apr 2026', last: '26 min ago', vol: '৳ 672.5K', paused: false }, { org: 'kite', mode: 'Sandbox', since: '12 Nov 2026', last: '16 Nov', vol: 'Test only', paused: false }] },
  { id: 'sslcommerz', name: 'SSLCommerz', tint: 'ez-tint-blue', region: 'Bangladesh', currencies: 'BDT, USD', methods: 'Cards, mobile banking, net banking, EMI', enabled: true, health: 'degraded', success: 93.1, ms: 640, checked: 'Today 10:30, automatic: API responds, IPN callbacks about 6 minutes late',
    note: 'IPN callbacks delayed by up to 6 minutes since about 10:00. Payments go through; links show Paid late.',
    fee: 'SSLCommerz charges the org directly, about 2.0% to 2.5% per payment; EMI costs extra.',
    orgs: [{ org: 'daraz-mart', mode: 'Live', since: '14 Aug 2025', last: '1 min ago', vol: '৳ 4.30M', paused: false }, { org: 'acme', mode: 'Live', since: '22 Jun 2026', last: '1 h ago', vol: '৳ 299.3K + $ 1.7K', paused: false }, { org: 'shikho', mode: 'Sandbox', since: '3 Nov 2026', last: '15 Nov', vol: 'Test only', paused: false }] },
  { id: 'bkash', name: 'bKash', tint: 'ez-tint-red', region: 'Bangladesh', currencies: 'BDT', methods: 'bKash wallet (tokenized checkout)', enabled: true, health: 'ok', success: 97.9, ms: 301, checked: 'Today 10:30, automatic: responded in 301 ms',
    fee: 'bKash merchant fees apply to the org, about 1.5% per payment.',
    orgs: [{ org: 'daraz-mart', mode: 'Live', since: '20 Jan 2026', last: 'Just now', vol: '৳ 3.96M', paused: false }, { org: 'shikho', mode: 'Live', since: '6 Feb 2026', last: '7 min ago', vol: '৳ 1.27M', paused: false }] },
  { id: 'nagad', name: 'Nagad', tint: 'ez-tint-amber', region: 'Bangladesh', currencies: 'BDT', methods: 'Nagad wallet', enabled: true, beta: true, health: 'ok', success: 95.2, ms: 455, checked: 'Today 10:30, automatic: responded in 455 ms',
    fee: 'Nagad merchant fees apply to the org, about 1.4% per payment.',
    orgs: [{ org: 'daraz-mart', mode: 'Sandbox', since: '9 Nov 2026', last: '3 h ago', vol: 'Test only', paused: false }] },
]

// kind: Disputed | Failed. timeline: newest first, [when, text].
// evidence (disputes only): null = not asked yet · { state: 'waiting' | 'submitted', askedAt, submittedAt? }.
// The org submits evidence in its own EzyDesk dashboard (Settings, Payments, Disputes). For Stripe that screen is
// Stripe's embedded disputes component for connected accounts; for other gateways it shows the steps for their merchant panel.
// Either way the chat transcript and payment link history are attached for the org.
const ISSUES = [
  { id: 'DSP-2041', kind: 'Disputed', org: 'daraz-mart', gw: 'SSLCommerz', amount: '৳ 12,450', customer: 'r•••••@gmail.com', reason: 'Chargeback: product not received', opened: '15 Nov', due: '22 Nov', link: 'PL-87120',
    timeline: [['15 Nov 11:20', 'Chargeback notice from the issuing bank (City Bank) received through SSLCommerz'], ['9 Nov 16:02', 'Paid by card ending 4417'], ['9 Nov 15:58', 'Payment link sent by AI agent in a WhatsApp conversation']] },
  { id: 'DSP-2038', kind: 'Disputed', org: 'acme', gw: 'Stripe', amount: '$ 249.00', customer: 'j•••@protonmail.com', reason: 'Dispute: fraudulent', opened: '14 Nov', due: '28 Nov', link: 'PL-86904',
    evidence: { state: 'waiting', askedAt: '14 Nov 09:10' },
    timeline: [['14 Nov 09:10', 'Arif Sarkar asked to submit evidence in the Acme Inc. dashboard'], ['14 Nov 08:41', 'Stripe dispute opened (reason: fraudulent)'], ['2 Nov 13:10', 'Paid by card ending 0071'], ['2 Nov 13:02', 'Payment link sent by Sara Ali in chat']] },
  { id: 'PL-88412', kind: 'Failed', org: 'shikho', gw: 'ShurjoPay', amount: '৳ 1,500', customer: '+880 17•• •••219', reason: 'Paid at gateway, IPN not received. Link still shows Opened.', opened: 'Today 09:12', link: 'PL-88412',
    timeline: [['Today 09:14', 'ShurjoPay reports transaction SP-55102 successful'], ['Today 09:12', 'Customer opened link']] },
  { id: 'PL-88390', kind: 'Failed', org: 'daraz-mart', gw: 'bKash', amount: '৳ 3,200', customer: '+880 18•• •••441', reason: 'Insufficient wallet balance (2 attempts)', opened: 'Today 08:40', link: 'PL-88390',
    timeline: [['Today 08:44', 'Second attempt declined'], ['Today 08:40', 'First attempt declined: insufficient balance']] },
  { id: 'PL-88301', kind: 'Failed', org: 'hoshi', gw: 'Stripe', amount: '¥ 8,800', customer: 'k•••@yahoo.co.jp', reason: 'Card declined: do_not_honor', opened: '16 Nov 21:03', link: 'PL-88301',
    timeline: [['16 Nov 21:03', 'Card declined by issuer']] },
  { id: 'PL-88277', kind: 'Failed', org: 'rossi', gw: 'Stripe', amount: '€ 120.00', customer: 'm•••@libero.it', reason: 'Webhook signature invalid: org rotated Stripe secret', opened: '16 Nov 17:30', link: 'PL-88277',
    timeline: [['16 Nov 17:30', '14 webhook deliveries rejected (signature mismatch)']] },
]

export const paymentsStore = createStore({ gateways: GATEWAYS, issues: ISSUES })
export const usePayments = () => useStore(paymentsStore)[0]

const apply = (row, patch) => ({ ...row, ...(typeof patch === 'function' ? patch(row) : patch) })
export const patchGateway = (id, patch) => paymentsStore.set((s) => ({ ...s, gateways: s.gateways.map((g) => (g.id === id ? apply(g, patch) : g)) }))
export const patchGatewayOrg = (id, orgId, patch) => patchGateway(id, (g) => ({ orgs: g.orgs.map((o) => (o.org === orgId ? apply(o, patch) : o)) }))
export const patchIssue = (id, patch) => paymentsStore.set((s) => ({ ...s, issues: s.issues.map((i) => (i.id === id ? apply(i, patch) : i)) }))
/** Adds a timeline line dated now, with optional other changes to the item. */
export const addIssueEvent = (id, text, patch = {}) => patchIssue(id, (i) => ({ ...patch, timeline: [[nowLabel(), text], ...i.timeline] }))

/** What a gateway shows as its status: turned off here, or its real health. */
export const gatewayStatus = (g) => (!g.enabled ? { label: 'Off platform-wide', tone: 'bad' } : g.health === 'degraded' ? { label: 'Degraded', tone: 'warn' } : { label: 'Operational', tone: 'ok' })

export const paymentsUiStore = createStore({ period: '30d', status: 'All statuses', tab: 'Disputed', q: '' })
export const usePaymentsUi = () => {
  const [ui, set] = useStore(paymentsUiStore)
  return [ui, (patch) => set((s) => ({ ...s, ...patch }))]
}

/** Evidence state of a dispute, for a chip: { label, tone }. */
export const evidenceStatus = (i) => (i.kind !== 'Disputed' ? null
  : i.evidence?.state === 'submitted' ? { label: `Evidence submitted ${i.evidence.submittedAt}`, tone: 'ok' }
    : i.evidence?.state === 'waiting' ? { label: `Waiting for org evidence · due ${i.due}`, tone: 'warn' }
      : { label: `Not requested · due ${i.due}`, tone: 'bad' })
