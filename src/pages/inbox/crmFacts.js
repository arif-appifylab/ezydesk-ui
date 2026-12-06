// The CRM facts the conversation panel shows, read from the Customers section (data/crm.js), so the
// inbox and the CRM always agree. A person who is not a CRM contact keeps the thread's own facts.
import { findContact, getDeals, patchContact } from '../../data/crm'
import { PIPELINES, money } from '../crm/data'

const CLOSED = ['won', 'lost']
const stageLabel = (d) => PIPELINES[d.pipeline]?.stages.find((s) => s.id === d.stage)?.label ?? d.stage

/** { crm: { plan, trialLeft, owner, deal, score } | null, rec: the CRM contact or null } */
export function crmFacts(contact, productId) {
  const rec = (contact?.email && findContact(contact.email)) || null
  const own = contact?.crm ?? null
  if (!rec) return { crm: own, rec: null }
  const p = rec.products?.[productId] ?? Object.values(rec.products ?? {})[0] ?? {}
  const trial = p.s === 'trial'
  const seats = rec.seats && rec.seats !== '—' ? ` · ${rec.seats} seats` : ''
  const plan = p.plan ? (trial ? `${p.plan} (trial)` : `${p.plan}${seats}`) : own?.plan ?? 'None'
  const trialLeft = trial ? (parseInt(p.note, 10) || own?.trialLeft || null) : null
  const deals = getDeals().filter((d) => d.contact === rec.name)
  const d = deals.find((x) => !CLOSED.includes(x.stage)) ?? deals[0]
  const deal = d ? `${stageLabel(d)} · ${money(d.value)}` : own?.deal ?? '—'
  return { crm: { plan, trialLeft, owner: rec.owner, deal, score: rec.score ?? null }, rec }
}

/** Convert to paid: the trial on this product becomes a client in the CRM too. */
export function markPaid(rec, productId) {
  if (!rec) return
  const cur = rec.products?.[productId] ?? {}
  patchContact(rec.id, { products: { ...rec.products, [productId]: { ...cur, s: 'client', note: undefined } }, last: 'Converted to paid · just now' })
}
export const saveCrmFields = (rec, fields) => rec && patchContact(rec.id, fields)
