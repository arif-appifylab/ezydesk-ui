// Session state of the Customers section that is not contacts or deals (those are in data/crm.js):
// companies, segments, contact timelines, campaigns, sequences, templates, forms and scoring rules.
// Module level, so edits survive moving between the CRM pages and the rest of the app.
import { createStore, useStore } from '../settings/toast'
import { getRequests } from '../tickets/store'
import { templatesStore as waTemplatesStore } from '../settings/stores'
import { getContacts, patchContact, removeContact, getDeals, patchDeal, ME } from '../../data/crm'
import { getTasks, updateTask } from '../../data/tasks'
import {
  COMPANIES, SEGMENTS, TIMELINE, genericTimeline, CAMPAIGNS, CHANNELS, SEQUENCES, TEMPLATES, FORMS, SCORE_RULES, SCORE_DIST, HOT_ACTIONS, STATUS,
  SEQ_ENROLLED, PIPELINE_RULES, SCORE_HISTORY,
} from './data'

export const companiesStore = createStore(COMPANIES)
export const segmentsStore = createStore(SEGMENTS)
export const timelineStore = createStore({})
export const campaignsStore = createStore(CAMPAIGNS)
export const sequencesStore = createStore(SEQUENCES)
export const templatesStore = createStore(TEMPLATES)
export const formsStore = createStore(FORMS)
export const scoringStore = createStore({ rules: SCORE_RULES, hot: 60, actions: HOT_ACTIONS })
export const enrollStore = createStore(SEQ_ENROLLED)
export const pipelineStore = createStore(PIPELINE_RULES)
export const companySettingsStore = createStore({ auto: true, excluded: ['gmail.com', 'outlook.com', 'hotmail.com', 'yahoo.com', 'icloud.com'] })
export const messengerStore = createStore({ askOptIn: true })
export const use = (store) => useStore(store)[0]

/** Change one row of a list store. */
export const patchIn = (store, id, patch) => store.set((list) => list.map((x) => (x.id === id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x)))
/** Remove a row and return a function that puts it back in the same place (for Undo). */
export function removeIn(store, id) {
  const list = store.get()
  const index = list.findIndex((x) => x.id === id)
  if (index < 0) return () => {}
  const row = list[index]
  store.set((l) => l.filter((x) => x.id !== id))
  return () => store.set((l) => (l.some((x) => x.id === id) ? l : [...l.slice(0, index), row, ...l.slice(index)]))
}

/* ---------------- contact timeline ---------------- */
export const timelineOf = (all, c) => all[c.id] ?? TIMELINE[c.id] ?? genericTimeline(c)
/** Add an entry at the top of a contact's timeline. */
export function logActivity(c, item) {
  timelineStore.set((all) => ({ ...all, [c.id]: [{ id: `x${Date.now()}`, when: 'Today · just now', who: 'Rafi Hasan', ...item }, ...timelineOf(all, c)] }))
}

/* ---------------- companies ---------------- */
const domainOf = (email = '') => email.split('@')[1]?.toLowerCase()
/** Contacts of a company: same company name, or an email on its domain. */
export const companyContacts = (co, contacts) => contacts.filter((c) => c.company === co.name || (co.domain && co.domain !== '—' && domainOf(c.email) === co.domain.toLowerCase()))
export const companyOf = (c, companies) => companies.find((co) => co.name === c.company || (co.domain && domainOf(c.email) === co.domain.toLowerCase()))
const OPEN = (r) => !['Resolved', 'Closed'].includes(r.status)
/** Open requests of a company, read from the request list. */
export const companyRequests = (co, requests = getRequests()) => requests.filter((r) => OPEN(r) && r.contact?.company === co.name)

/* ---------------- segments ---------------- */
const num = (s) => Number(String(s ?? '').replace(/[^0-9.]/g, '')) || 0
const has = (list, v) => (list || []).some((x) => String(x).toLowerCase().includes(String(v).trim().toLowerCase()))
const statuses = (c) => Object.values(c.products || {}).map((p) => STATUS[p.s]?.label)
const plans = (c) => [...Object.values(c.products || {}).map((p) => p.plan), c.attrs?.plan].filter(Boolean)
/** Does the contact meet one condition of a saved segment? { f: field, op, v } */
export function meets(c, { f, op, v }) {
  const not = op.includes('not')
  const cmp = (n) => (op.startsWith('greater') ? n > num(v) : op.startsWith('less') ? n < num(v) : n === num(v))
  const yes = () => {
    switch (f) {
      case 'Status on product': return has(statuses(c), v)
      case 'Owner': return has([c.owner], v)
      case 'Country': return has([c.country], v)
      case 'Channel used': return has((c.channels || []).map((x) => x[0]), v)
      case 'Plan': return has(plans(c), v)
      case 'Event performed': return has(c.attrs?.events, v)
      case 'Product purchased': return has((c.orders?.recent || []).map((o) => o.items), v)
      case 'Abandoned cart': return !!c.orders?.cart === /^y/i.test(String(v).trim())
      default: return false
    }
  }
  if (f === 'Lead score') return c.score != null && cmp(c.score)
  if (f === 'Seats') return c.seats !== '—' && cmp(num(c.seats))
  if (f === 'Orders count') return cmp(c.orders?.count ?? 0)
  if (f === 'Total spent') return cmp(c.orders?.ltv ?? 0)
  return not ? !yes() : yes()
}
const RULES = {
  all: () => true,
  clients: (c) => Object.values(c.products).some((p) => ['client', 'vip'].includes(p.s)),
  leads: (c) => Object.values(c.products).some((p) => ['visitor', 'trial'].includes(p.s)) && !RULES.clients(c),
  'pay-clients': (c) => ['client', 'vip'].includes(c.products['acme-pay']?.s),
}
/** Is the contact in the segment? hot: the threshold from Lead scoring. */
export function inSegment(c, seg, hot = scoringStore.get().hot) {
  if (!seg) return true
  if (seg.id === 'hot') return c.score != null && c.score >= hot
  if (seg.conds) return seg.conds.length > 0 && (seg.match === 'any' ? seg.conds.some((x) => meets(c, x)) : seg.conds.every((x) => meets(c, x)))
  return RULES[seg.id] ? RULES[seg.id](c) : (c.segment || []).includes(seg.id)
}
/** Leads and trials at or above a score, from the score distribution. */
export const hotCount = (hot) => Math.round(SCORE_DIST.reduce((a, [range, n]) => {
  const [lo, hi] = range.split('–').map(Number)
  return a + (hot <= lo ? n : hot > hi ? 0 : (n * (hi + 1 - hot)) / (hi + 1 - lo))
}, 0))
export const segmentLabel = (seg, hot = scoringStore.get().hot) => (seg.id === 'hot' ? `Hot leads (score ${hot}+)` : seg.label)
/** How many contacts a campaign to this segment reaches on a channel. */
export function reach(seg, channel, contacts, hot = scoringStore.get().hot) {
  const size = !seg ? 0 : seg.id === 'hot' ? hotCount(hot) : seg.conds ? contacts.filter((c) => inSegment(c, seg, hot)).length : seg.size ?? 0
  return { size, can: Math.floor(size * CHANNELS[channel].rate) }
}

/* ---------------- campaigns ---------------- */
/** A count from a rate: 7.9% of 1,240 recipients → 98. */
export const countOf = (c, rate) => (rate == null ? null : Math.round((c.recipients * rate) / 100))
export const audienceLabel = (c) => `${c.segment} · ${c.recipients.toLocaleString('en-US')}${c.channel === 'email' ? '' : ' opted in'}`

/* ---------------- consent (email, SMS, WhatsApp) ---------------- */
export const CONSENT_CHANNELS = [['email', 'Email'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp']]
export const CONSENT_LABEL = { subscribed: ['Subscribed', 'ok'], never: ['Never subscribed', undefined], unsubscribed: ['Unsubscribed', 'bad'] }
const CH_NAME = { sms: 'SMS', whatsapp: 'WhatsApp' }
const PNAME_OF = { 'acme-crm': 'Acme CRM', 'acme-pay': 'Acme Pay', 'acme-store': 'Acme Store' }
/** Consent on one channel. Stored on the contact when known; otherwise worked out from how the contact came in. */
export function consentOf(c, ch) {
  if (c.consent?.[ch]) return c.consent[ch]
  // Email: people who signed up, bought, were imported with consent or added by sales. Chat-only contacts never opted in.
  if (ch === 'email') {
    const signedUp = Object.entries(c.products || {}).find(([, p]) => ['trial', 'client', 'vip', 'partner'].includes(p.s))
    if (signedUp) return { s: 'subscribed', when: c.created, how: `Signed up for ${PNAME_OF[signedUp[0]]}` }
    return /form|import|sales|shopify|invite|email|webinar/i.test(c.source) ? { s: 'subscribed', when: c.created, how: c.source } : { s: 'never' }
  }
  const used = (c.channels || []).find(([name]) => name === CH_NAME[ch])
  return used ? { s: 'subscribed', when: c.created, how: `Opted in on ${CH_NAME[ch]}` } : { s: 'never' }
}

/* ---------------- lead score: fit + engagement ---------------- */
/** { fit, eng, history: [[date, label, pts, part]] }. Fit + engagement adds up to the lead score. */
export function scoreParts(c) {
  const history = SCORE_HISTORY[c.id] ?? (c.score ? [[c.created.replace(/ \d{4}$/, ''), 'Activity before scoring was set up', c.score, 'eng']] : [])
  const fit = history.filter((h) => h[3] === 'fit').reduce((a, h) => a + h[2], 0)
  return { fit, eng: (c.score ?? 0) - fit, history }
}

/* ---------------- sequence enrollment ---------------- */
const enrolledName = (row) => getContacts().find((c) => c.id === row.contact)?.name ?? row.name ?? 'Deleted contact'
export const enrollRows = (all, seqId) => (all[seqId] || []).map((r) => ({ ...r, n: enrolledName(r) }))
/** Every sequence this contact is or was in: [{ seq, row }] */
export const enrollmentsOf = (all, seqs, contactId) => seqs.flatMap((seq) => (all[seq.id] || []).filter((r) => r.contact === contactId).map((row) => ({ seq, row })))
export const activeEnrollment = (contactId, all = enrollStore.get()) => Object.entries(all).find(([, rows]) => rows.some((r) => r.contact === contactId && r.st === 'Active'))?.[0]
/** Enroll contacts (ids). Those already active in a sequence are skipped (one sequence at a time). Returns the ids enrolled. */
export function enroll(seqId, ids) {
  const fresh = ids.filter((id) => !activeEnrollment(id))
  if (!fresh.length) return []
  enrollStore.set((all) => ({ ...all, [seqId]: [...fresh.map((id, i) => ({ id: `e${Date.now()}${i}`, contact: id, step: 'Email 1', next: 'Today · 11:00', st: 'Active' })), ...(all[seqId] || [])] }))
  patchIn(sequencesStore, seqId, (s) => ({ active: s.active + fresh.length, total: s.total + fresh.length }))
  return fresh
}
/** Take a contact out of a sequence. Returns an undo function. */
export function unenroll(seqId, contactId) {
  const before = enrollStore.get()[seqId] || []
  const seqBefore = sequencesStore.get().find((s) => s.id === seqId)
  enrollStore.set((all) => ({ ...all, [seqId]: (all[seqId] || []).filter((r) => !(r.contact === contactId && r.st === 'Active')) }))
  patchIn(sequencesStore, seqId, (s) => ({ active: Math.max(0, s.active - 1) }))
  return () => { enrollStore.set((all) => ({ ...all, [seqId]: before })); patchIn(sequencesStore, seqId, { active: seqBefore.active }) }
}

/* ---------------- duplicates and merge ---------------- */
const norm = (s) => (s || '').trim().toLowerCase()
const realPhone = (p) => (p && p !== '—' ? p.replace(/\D/g, '') : '')
/** Why two contacts look like the same person, or null. */
export function dupeReason(a, b) {
  if (realPhone(a.phone) && realPhone(a.phone) === realPhone(b.phone)) return 'Same phone number'
  if (norm(a.name) === norm(b.name)) return 'Same name'
  if (norm(a.email).split('@')[0].replace(/[^a-z]/g, '') === norm(b.email).split('@')[0].replace(/[^a-z]/g, '') && norm(a.email).split('@')[0].length > 4) return 'Similar email'
  return null
}
export const duplicatePairs = (contacts) => contacts.flatMap((a, i) => contacts.slice(i + 1).map((b) => [a, b, dupeReason(a, b)]).filter((x) => x[2]))
const dash = (v) => !v || v === '—'
/**
 * Merge `other` into `keep` (HubSpot: the primary record's values win, empty ones are filled from the other).
 * Deals, tasks, sequence enrollments and the timeline move to the kept contact; the other record is deleted.
 */
export function mergeContacts(keep, other) {
  const fill = {}
  ;['company', 'country', 'phone', 'role', 'seats', 'useCase', 'tz'].forEach((k) => { if (dash(keep[k]) && !dash(other[k])) fill[k] = other[k] })
  patchContact(keep.id, {
    ...fill,
    products: { ...other.products, ...keep.products },
    channels: [...(keep.channels || []), ...(other.channels || []).filter(([n]) => !(keep.channels || []).some(([m]) => m === n))],
    segment: [...new Set([...(keep.segment || []), ...(other.segment || [])])],
    score: keep.score == null && other.score == null ? null : Math.max(keep.score ?? 0, other.score ?? 0),
    consent: { ...(other.consent || {}), ...(keep.consent || {}) },
    emails: [...(keep.emails || []), other.email, ...(other.emails || [])],
    last: 'Merged · just now',
  })
  getDeals().filter((d) => d.contact === other.name).forEach((d) => patchDeal(d.id, { contact: keep.name }))
  getTasks().filter((t) => t.contactId === other.id).forEach((t) => updateTask(t.id, { contactId: keep.id, href: `/crm/contacts?id=${keep.id}`, source: `Contact · ${keep.name}` }))
  enrollStore.set((all) => Object.fromEntries(Object.entries(all).map(([k, rows]) => [k, rows.map((r) => (r.contact === other.id ? { ...r, contact: keep.id } : r))])))
  timelineStore.set((all) => ({
    ...all,
    [keep.id]: [
      { id: `x${Date.now()}`, kind: 'note', when: 'Today · just now', who: ME, title: `Merged with ${other.name}`, body: `${other.email} was merged into this contact. Its activity is below.` },
      ...[...timelineOf(all, keep), ...timelineOf(all, other)],
    ],
  }))
  removeContact(other.id)
}

/* ---------------- companies from email domains ---------------- */
const companyName = (domain) => domain.split('.')[0].replace(/[-_]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())
/**
 * Companies for contacts that have a work email and no company (HubSpot "create and associate companies").
 * Returns an undo function, or null when nothing changed. ids: only these contacts (default: all).
 */
export function linkCompanies(ids) {
  const { auto, excluded } = companySettingsStore.get()
  if (!auto) return null
  const companiesBefore = companiesStore.get()
  const linked = []
  const added = []
  getContacts().filter((c) => (!ids || ids.includes(c.id)) && dash(c.company)).forEach((c) => {
    const domain = domainOf(c.email)
    if (!domain || excluded.includes(domain)) return
    let co = [...companiesStore.get(), ...added].find((x) => (x.domain || '').toLowerCase() === domain)
    if (!co) {
      co = { id: `co${Date.now()}${added.length}`, name: companyName(domain), domain, health: 'new', status: `${STATUS[Object.values(c.products)[0]?.s]?.label ?? 'Lead'}`, owner: c.owner, country: c.country, employees: '—' }
      added.push(co)
    }
    linked.push([c.id, c.company])
    patchContact(c.id, { company: co.name })
  })
  if (added.length) companiesStore.set((cs) => [...added, ...cs])
  if (!linked.length) return null
  const undo = () => { companiesStore.set(companiesBefore); linked.forEach(([id, was]) => patchContact(id, { company: was })) }
  undo.counts = { companies: added.length, contacts: linked.length }
  return undo
}

/* ---------------- deals: idle days and required fields ---------------- */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayNo = (text) => { const m = /(\d{1,2}) (\w{3})/.exec(text || ''); return m ? Date.UTC(2026, MON.indexOf(m[2]), Number(m[1])) / 864e5 : null }
const TODAY_NO = Date.UTC(2026, 10, 17) / 864e5
/** Days since the deal's last activity (the newest line of its activity list). */
export const idleDays = (d) => { const n = dayNo(d.activity?.[0]?.[0]); return n == null ? 0 : Math.max(0, TODAY_NO - n) }
/** Idle beyond the stage's limit (open deals only). */
export const isIdle = (d, rules = pipelineStore.get()) => { const lim = rules[d.pipeline]?.rot?.[d.stage]; return !!lim && idleDays(d) > lim }
/** Fields this deal still needs before it can enter the stage. */
export const missingFor = (d, stage, rules = pipelineStore.get()) => (rules[d.pipeline]?.required?.[stage] || []).filter((k) => (k === 'value' ? !(Number(d.value) > 0) : !String(d[k] || '').trim()))

/* ---------------- WhatsApp templates (one list, kept in Settings › Channels; the campaign templates are seeded there) ---------------- */
export { waTemplatesStore }
/** Sample values for the template variables, by template name; others use a first name and plain samples. */
export const WA_VARS = {
  bf_early_access: [['first_name', 'Emma'], ['discount', '20%'], ['discount_code', 'EARLY20']],
  review_request: [['first_name', 'Emma'], ['order_number', '#4818']],
  order_shipped: [['first_name', 'Emma'], ['order_number', '#4818'], ['carrier', 'Royal Mail'], ['tracking_link', 'shop.acme.com/t/4818']],
  trial_ending: [['first_name', 'Priya'], ['trial_end_date', 'Fri 20 Nov']],
  abandoned_cart_reminder: [['cart_items', 'Reader Pro'], ['discount_code', 'COMEBACK10']],
}
export const waVars = (t) => WA_VARS[t.name] ?? [...new Set((t.body.match(/{{\d+}}/g) || []))].map((_, i) => (i === 0 ? ['first_name', 'Emma'] : [`value_${i + 1}`, `Sample ${i + 1}`]))
