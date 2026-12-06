// Where a linked record opens. Requests open their detail (?id=), cards their project space (?card=),
// threads the inbox view that lists them (?t=).
import { findDoc, docHref } from '../docs/store'
import { cardHref } from '../tickets/data'
import { THREADS } from '../inbox/data'
import { threadHref } from '../inbox/links'
import { contactHref } from '../../data/crm'

const threadByName = (name) => THREADS.find((t) => t.name === name)

export function hrefOf(label = '') {
  const req = label.match(/Request #(\d+)/)
  if (req) return `/tickets/all-open?id=${req[1]}`
  const card = label.match(/Card ([A-Z]{3}-\d+)/)
  if (card) return cardHref(card[1])
  const thread = label.match(/^Thread · (.+)$/)
  if (thread) { const t = threadByName(thread[1]); return t ? threadHref(t) : '/inbox/mine' }
  const contact = label.match(/^Contact · (.+)$/)
  if (contact) return contactHref(contact[1])
  if (label.startsWith('Deal')) return '/crm/deals'
  if (label.startsWith('Meeting')) return '/calendar/week'
  const doc = label.match(/^Doc · (.+)$/)
  if (doc) { const d = findDoc(doc[1]); return d ? docHref(d) : '/docs/support' }
  return null
}
