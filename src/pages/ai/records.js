// Writes an approved AI change to the real record (card, contact, deal, conversation) and can undo it.
// apply() returns an undo function.
import { getCard, patchCard } from '../projects/store'
import { cardHref } from '../projects/toast'
import { findContact, patchContact, findDeal, patchDeal, contactHref, dealHref } from '../../data/crm'
import { saved } from '../inbox/threadStore'
import { findRequest, patchRequest } from '../tickets/store'
import { THREADS } from '../inbox/data'

const BY = 'Rafi Hasan'

function patchThread(id, fn) {
  saved.threads = (saved.threads ?? structuredClone(THREADS)).map((t) => (t.id === id ? { ...t, ...fn(t) } : t))
}

/** Link to the record a change touches. */
export function changeHref(apply) {
  if (!apply) return null
  if (apply.kind === 'card') return cardHref(apply.id)
  if (apply.kind === 'contact-tag' || apply.kind === 'contact-field') return contactHref(apply.id)
  if (apply.kind === 'deal-note') return dealHref(apply.id)
  return null
}

export function applyChange(apply, agent) {
  if (apply.kind === 'card') {
    const prev = getCard(apply.id)?.[apply.field] ?? null
    patchCard(apply.id, { [apply.field]: apply.value }, `${agent} set ${apply.field === 'assignee' ? 'owner' : apply.field} to ${apply.value} (approved by ${BY})`)
    return () => patchCard(apply.id, { [apply.field]: prev }, `${BY} undid the ${agent} change`)
  }
  if (apply.kind === 'contact-field') {
    const c = findContact(apply.id)
    if (!c) return () => {}
    const prev = c[apply.field]
    patchContact(c.id, { [apply.field]: apply.value })
    return () => patchContact(c.id, { [apply.field]: prev })
  }
  if (apply.kind === 'contact-tag') {
    const c = findContact(apply.id)
    if (!c) return () => {}
    const prev = c.products?.[apply.product]
    patchContact(c.id, (x) => ({ products: { ...x.products, [apply.product]: { ...(x.products?.[apply.product] ?? {}), s: apply.value } } }))
    return () => patchContact(c.id, (x) => ({ products: { ...x.products, [apply.product]: prev } }))
  }
  if (apply.kind === 'request') {
    const prev = findRequest(apply.id)?.[apply.field]
    patchRequest(apply.id, { [apply.field]: apply.value })
    return () => patchRequest(apply.id, { [apply.field]: prev })
  }
  if (apply.kind === 'deal-field') {
    const prev = findDeal(apply.id)?.[apply.field]
    patchDeal(apply.id, { [apply.field]: apply.value })
    return () => patchDeal(apply.id, { [apply.field]: prev })
  }
  if (apply.kind === 'deal-note') {
    const d = findDeal(apply.id)
    if (!d) return () => {}
    const prev = d.activity
    patchDeal(d.id, (x) => ({ activity: [['17 Nov', apply.value], ...(x.activity || [])] }))
    return () => patchDeal(d.id, { activity: prev })
  }
  return () => {}
}

/** Send an approved reply draft in the conversation. Returns an undo (puts the draft back). */
export function sendReply(threadId, text) {
  let before = null
  patchThread(threadId, (t) => {
    before = { messages: t.messages, draft: t.draft, snippet: t.snippet }
    return { messages: [...t.messages, { k: 'out', by: BY, text, at: '10:40', ai: 'Chat draft agent' }], draft: null, snippet: text }
  })
  return () => before && patchThread(threadId, () => before)
}
