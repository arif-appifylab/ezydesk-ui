// Actions on a request that also touch another section.
import { addCard, getCard, getBoard } from '../projects/store'
import { patchRequest } from './store'

const CARD_PRIORITY = { Urgent: 'Urgent', High: 'High', Normal: 'Medium', Low: 'Low' }

/** Create a real card on the product's board (Boards store) and link it to the request. Returns the link { id, column, board }. */
export function createLinkedCard(r) {
  const boardId = r.product === 'Acme CRM' ? 'web-app' : 'billing-board'
  const board = getBoard(boardId)
  const id = addCard(boardId, undefined, r.subject, {
    ticket: `#${r.id}`, contact: r.contact.name, source: 'Request', priority: CARD_PRIORITY[r.priority] ?? 'Medium',
    description: `Reported by ${r.contact.name} in request #${r.id}. Steps and screenshots are in the linked request.`,
  })
  const card = { id, column: getCard(id)?.status ?? board.lists[0]?.name, board: board.name }
  patchRequest(r.id, { card })
  return card
}
