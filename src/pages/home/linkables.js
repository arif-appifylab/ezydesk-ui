// Records a task can be linked to from "Add task": requests, conversations, cards, deals and contacts.
// Each becomes { key, type, label, source, href } — `type` matches My work's row icons, `source` is the task's meta line.
import { cardHref } from '../tickets/data'
import { getRequests } from '../tickets/store'
import { getContacts, getDeals } from '../../data/crm'
import { boardsStore } from '../projects/store'
const getBoards = () => boardsStore.get()
import { THREADS } from '../inbox/data'
import { SPACES } from '../projects/data'
import { money } from '../crm/data'
import { PRODUCTS } from '../../data/mock'
import { requestHref, threadHref } from '../inbox/links'

const productName = (id) => PRODUCTS.find((p) => p.id === id)?.name ?? id

export const LINK_KINDS = { request: 'Request', conversation: 'Conversation', card: 'Card', deal: 'Deal', contact: 'Contact' }

/** Read live, so records created in this session (requests, cards, deals, contacts) can be linked. */
export const linkables = () => [
  ...getRequests().map((r) => ({ key: `r${r.id}`, kind: 'request', type: 'request', label: `#${r.id} ${r.subject}`, source: `Request #${r.id} · ${r.product}`, href: requestHref(r.id, r.status) })),
  ...THREADS.map((t) => ({ key: `t${t.id}`, kind: 'conversation', type: 'comment', label: `${t.name} · ${t.snippet ?? ''}`.slice(0, 90), source: `Conversation · ${t.name} · ${productName(t.product)}`, href: threadHref(t) })),
  ...getBoards().cards.filter((c) => !c.archived).map((c) => ({ key: `k${c.id}`, kind: 'card', type: 'card', label: `${c.id} ${c.title}`, source: `Card ${c.id} · ${SPACES[c.space]?.name ?? c.space}`, href: cardHref(c.id) })),
  ...getDeals().map((d) => ({ key: `d${d.id}`, kind: 'deal', type: 'crm', label: d.name, source: `${d.company} · Deal ${money(d.value)}`, href: `/crm/deals?id=${d.id}` })),
  ...getContacts().map((c) => ({ key: `c${c.id}`, kind: 'contact', type: 'crm', label: `${c.name} · ${c.email}`, source: `Contact · ${c.name} · ${c.company}`, href: `/crm/contacts?id=${c.id}` })),
]

export function searchLinkables(q, limit = 8) {
  const s = q.trim().toLowerCase().replace(/^#/, '')
  if (!s) return []
  return linkables().filter((l) => l.label.toLowerCase().includes(s) || l.source.toLowerCase().includes(s)).slice(0, limit)
}
