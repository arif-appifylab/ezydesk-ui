// Cross-section links from the inbox. Requests open their detail via ?id= (?request= also works), threads via
// ?thread= (?t= also works), cards go to their project space.
import { cardHref } from '../tickets/data'

const num = (id) => String(id).replace('#', '')

export const requestHref = (id, status = 'Open') =>
  `/tickets/${/resolved|closed/i.test(status) ? 'resolved' : 'all-open'}?id=${num(id)}`

export const cardLink = (id) => cardHref(String(id).replace('#', ''))

// Inbox view that lists a thread, so a deep link lands on a list containing it.
export const threadHref = (t) => {
  const view = t.status === 'resolved' ? 'resolved' : t.status === 'snoozed' ? 'snoozed'
    : !t.assignee ? 'unassigned' : t.assignee === 'Rafi Hasan' ? 'mine' : 'team'
  return `/inbox/${view}?thread=${t.id}`
}
