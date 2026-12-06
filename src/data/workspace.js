// Workspace settings that other sections read. Settings pages write here; the shell, inbox, reports,
// Team and CRM read from here, so a change in Settings shows where it applies.
import { createStore, useStore, sharedStore } from './shared'
import { PRODUCTS, ME, setTagSource } from './mock'

/* ---------- Section names (Settings › Section names) ----------
 * { [sidebar item id]: 'Your name' }. Item ids are the ones in menu.js (inbox, requests, kb, portal…).
 * The shell shows names[id] ?? the default label in the sidebar, rail flyouts and breadcrumb. */
export const sectionNamesStore = sharedStore('section-names', {})
export const useSectionNames = () => useStore(sectionNamesStore)[0]
export const sectionName = (id, fallback) => sectionNamesStore.get()[id]?.trim() || fallback

/* ---------- Singular names (Settings › Section names, Zoho CRM's singular and plural) ----------
 * { [sidebar item id]: 'Case' }: what one item of a section is called, for buttons and messages
 * ("New case", "Case created"). Empty = the default from defaultSingular(). */
export const sectionSingularStore = sharedStore('section-singular', {})
export const useSectionSingular = () => useStore(sectionSingularStore)[0]
const SINGULAR = { inbox: 'Conversation', requests: 'Request', contacts: 'Contact', deals: 'Deal', campaigns: 'Campaign', boards: 'Card', calendar: 'Event', bookings: 'Booking', meetings: 'Meeting', docs: 'Doc', kb: 'Article', automations: 'Rule', ai: 'AI agent', reports: 'Report', announcements: 'Announcement', handover: 'Handover note', 'my-work': 'Task' }
/** The default singular for a sidebar item: a known noun, else the label without a plural "s". */
export const defaultSingular = (id, label = '') => SINGULAR[id] ?? (label.endsWith('ies') ? `${label.slice(0, -3)}y` : label.endsWith('s') && !label.endsWith('ss') ? label.slice(0, -1) : label)
export const sectionSingular = (id, label) => {
  const renamed = sectionNamesStore.get()[id]?.trim()
  return sectionSingularStore.get()[id]?.trim() || (renamed ? defaultSingular('', renamed) : defaultSingular(id, label))
}
/** Button text for a section's create action: newLabel('requests') → "New request" (or "New case" after a rename). */
export const newLabel = (id, verb = 'New') => `${verb} ${sectionSingular(id).toLowerCase()}`

/* ---------- Company holidays (Settings › General) ----------
 * [{ id, name, date: 'YYYY-MM-DD', applies }]. Settings › General edits them (saved with its save bar);
 * Team › Leave does not count them as leave days, SLA timers pause on them. */
export const holidaysStore = createStore([
  { id: 1, name: 'Victory Day', date: '2026-12-16', applies: 'All products' },
  { id: 2, name: 'Christmas Day', date: '2026-12-25', applies: 'All products' },
  { id: 3, name: 'New Year’s Day', date: '2027-01-01', applies: 'All products' },
])
export const getHolidays = () => holidaysStore.get()
export const useHolidays = () => useStore(holidaysStore)[0]
export const holidayOn = (iso) => holidaysStore.get().find((h) => h.date === iso)

/* ---------- Products (Settings › Products) ---------- */
/* Each product carries its setup next to the fields from data/mock PRODUCTS (id, name, domain, color, type):
 * key / secret (widget), team (routing team name), hours, board, greeting, identify,
 * statusTags ({ identify status: tag label }), rules ([{ id, type, value }]) and, for a store,
 * store: { platform: 'Shopify' | 'WooCommerce', shop }. Whether the store is connected is read from
 * Integrations (appsStore): Shopify → app 'shopify', WooCommerce → app 'woocommerce'. */
const STATUS_TAGS = { trialing: 'Trial user', active: 'Client', canceled: 'Churned', past_due: 'Client' }
const PRODUCT_SETUP = {
  'acme-crm': { key: 'ezy_pk_crm_8F2kQ7wL', secret: 'ezy_sk_crm_5b1e9a0c7d4f2e83', threads: 7, team: 'Support', hours: 'Default business hours', board: 'Web App',
    lastSeen: 'app.acmecrm.com/dashboard · 2 min ago', identify: true,
    greeting: 'Hello. Questions about Acme CRM? We usually reply in a few minutes.',
    rules: [{ id: 1, type: 'URL starts with', value: 'app.acmecrm.com/' }, { id: 2, type: 'URL is', value: 'acmecrm.com/pricing' }, { id: 3, type: 'Domain is', value: 'docs.acmecrm.com' }] },
  'acme-pay': { key: 'ezy_pk_pay_31CxN0vE', secret: 'ezy_sk_pay_9c3a77e1b20f4d16', threads: 5, team: 'Payments support', hours: 'Acme Pay hours (24/5)', board: 'Billing board',
    lastSeen: 'dashboard.acmepay.io/payouts · 11 min ago', identify: true,
    greeting: 'Hello. Need help with a payment or payout? Ask us here.',
    rules: [{ id: 1, type: 'Domain is', value: 'acmepay.io' }, { id: 2, type: 'URL starts with', value: 'dashboard.acmepay.io/' }] },
  'acme-store': { key: 'ezy_pk_sto_6Hd0Tq2m', secret: 'ezy_sk_sto_2d7f1c8e0a9b4e55', threads: 6, team: 'Store support', hours: 'Default business hours', board: 'Web App',
    lastSeen: 'shop.acme.com/cart · 1 min ago', identify: false,
    store: { platform: 'Shopify', shop: 'acme-store.myshopify.com' },
    greeting: 'Hello. Questions about an order, shipping or returns? We’re here.',
    rules: [{ id: 1, type: 'Domain is', value: 'shop.acme.com' }] },
}
export const productsStore = sharedStore('products', PRODUCTS.map((p) => ({ type: 'saas', statusTags: STATUS_TAGS, ...p, ...PRODUCT_SETUP[p.id] })))
/** The Integrations app a product's store runs on ('shopify' | 'woocommerce'), or null. */
export const storeAppId = (product) => (product?.store ? (product.store.platform === 'WooCommerce' ? 'woocommerce' : 'shopify') : null)
export const useProducts = () => useStore(productsStore)[0]
export const getProducts = () => productsStore.get()
export const productNames = () => getProducts().map((p) => p.name)

/* ---------- Identity tags (Settings › Identity tags) ----------
 * Highest priority first. `team` is a routing team name from Settings › Members and roles › Teams. */
export const identityTagsStore = sharedStore('identity-tags', [
  { id: 'blocked', label: 'Blocked', tone: 'bad', icon: 'ban', rule: 'Blocked by an agent', section: 'Hidden', team: '—', contacts: 14 },
  { id: 'vip', label: 'VIP', tone: 'info', icon: 'star', rule: 'Company MRR > $2,000', section: 'Own section', team: 'Senior agents', contacts: 38, skip: true },
  { id: 'partner', label: 'Partner', tone: 'acc', icon: 'handshake', custom: true, rule: 'Custom field “Partner” = yes', section: 'Own section', team: 'Sales', contacts: 52 },
  { id: 'reseller', label: 'Reseller', tone: 'acc', icon: 'store', custom: true, rule: 'Source / UTM = reseller', section: 'Grouped under Partner', team: 'Sales', contacts: 19 },
  { id: 'client', label: 'Client', tone: 'ok', icon: 'building', rule: 'CRM status = Active', section: 'Own section', team: 'Support', contacts: 1284 },
  { id: 'trial', label: 'Trial user', tone: 'warn', icon: 'clock', rule: 'Identify call status = trialing', section: 'Own section', team: 'Support', contacts: 211 },
  { id: 'beta', label: 'Beta tester', tone: 'info', icon: 'flask', custom: true, rule: 'Plan contains “Beta”', section: 'Grouped under Client', team: 'Support', contacts: 47 },
  { id: 'churned', label: 'Churned', tone: 'bad', icon: 'dollar', rule: 'CRM status = Canceled', section: 'Grouped under Lead', team: 'Sales', contacts: 96 },
  { id: 'known', label: 'Known lead', tone: '', icon: 'user', rule: 'Email known, no plan', section: 'Grouped under Lead', team: 'Sales', contacts: 402 },
  { id: 'lead', label: 'Lead', tone: '', icon: 'sparkles', rule: 'Lead score ≥ 20', section: 'Own section', team: 'Sales', contacts: 738 },
  { id: 'inactive', label: 'Inactive', tone: '', icon: 'clock', rule: 'No login for 60 days', section: 'Grouped under Client', team: 'Support', contacts: 165 },
  { id: 'visitor', label: 'Visitor / Lead', tone: '', icon: 'user', rule: 'Anyone not matched', section: 'Own section', team: 'Sales', contacts: 5310 },
])
export const useIdentityTags = () => useStore(identityTagsStore)[0]
/** Live lookup: the inbox, CRM and requests call tagById() from data/mock, which reads this. */
export const tagById = (id) => { const t = identityTagsStore.get().find((x) => x.id === id); return t ? { ...t, tone: t.tone || undefined } : undefined }
setTagSource(() => identityTagsStore.get().map((t) => ({ ...t, tone: t.tone || undefined })))

/* ---------- Shifts (Settings › Shifts) ----------
 * start / end are hours in the workspace timezone (Asia/Dhaka). Team › Schedule uses the same ids
 * through `code` (M, E, N, O). */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const shiftsStore = sharedStore('shifts', [
  { id: 'morning', code: 'M', name: 'Morning', tone: 'ok', start: 9, end: 17, tz: 'Asia/Dhaka', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], teams: ['Support', 'Engineering', 'Sales', 'Finance', 'Management'], products: ['Acme CRM', 'Acme Pay', 'Acme Store'], lead: 'Rafi Hasan', min: 3, backlog: ['09:00', '14:00'] },
  { id: 'evening', code: 'E', name: 'Evening', tone: 'warn', start: 14, end: 22, tz: 'Asia/Dhaka', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], teams: ['Support', 'Finance'], products: ['Acme CRM', 'Acme Pay'], lead: 'Tanvir Ahmed', min: 2, backlog: ['18:30'] },
  { id: 'night', code: 'N', name: 'Night', tone: 'info', start: 22, end: 6, tz: 'Asia/Dhaka', days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], teams: ['Support'], products: ['Acme CRM', 'Acme Pay'], lead: 'Mina Roy', min: 1, backlog: ['02:00'] },
  { id: 'oncall', code: 'O', name: 'On-call', tone: 'acc', start: 0, end: 24, tz: 'Asia/Dhaka', days: DAYS, teams: ['Engineering'], products: ['Acme CRM', 'Acme Pay'], lead: 'Kai Chen', min: 1, backlog: [], rotating: true },
])
export const useShifts = () => useStore(shiftsStore)[0]
export const getShifts = () => shiftsStore.get()
const pad = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`
export const shiftHours = (s) => (s.rotating ? 'Rotating, 24h' : `${pad(s.start)}–${pad(s.end)}`)
/** Shift names for filters (reports, products), without the on-call rotation. */
export const shiftNames = () => getShifts().filter((s) => !s.rotating).map((s) => s.name)

/* ---------- Branding (Settings › Branding) ----------
 * color is a CSS colour (a design token or a hex value), font a font-family name ('Geist' is the app's own). */
export const brandingStore = sharedStore('branding', { color: 'var(--color-primary)', font: 'Geist', logo: null, favicon: null })
export const useBranding = () => useStore(brandingStore)[0]

/* ---------- My presence (profile menu) ---------- */
export const presenceStore = createStore(ME.status ?? 'online')
export const usePresence = () => useStore(presenceStore)
