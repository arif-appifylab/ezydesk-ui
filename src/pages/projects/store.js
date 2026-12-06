// Boards state for the session: boards (lists, labels, members, settings) and every card.
// Module level, so it survives moving between board pages. All changes go through the functions below.
import { createStore, useStore } from '../settings/toast'
import { SPACES, CARDS, CARD_DETAIL, TYPES } from './data'

export const TODAY = '2026-11-17'
export const ME = 'Rafi Hasan'
export const DONE = ['Done', 'Deployed', 'Released', 'Resolved']
export const TEAM = ['Rafi Hasan', 'Lena Kraus', 'Kai Chen', 'Tanvir Ahmed', 'Omar Faruk', 'Arif Sarkar']
/** Label, cover and background colours. Each maps to a design-system colour family in projects.css. */
export const COLORS = ['green', 'amber', 'red', 'blue', 'indigo', 'cyan', 'gray']
export const SLACK_CHANNELS = ['#eng', '#support', '#billing', '#releases']
export const REMINDERS = ['None', 'At time of due date', '1 hour before', '1 day before', '2 days before']
export const ALERT_EVENTS = [
  ['created', 'Card created'], ['moved', 'Card moved to another list'], ['done', 'Card marked done'],
  ['due', 'Due date is near'], ['comment', 'New comment'], ['archived', 'Card archived'],
]

let seq = 0
export const uid = (p = 'x') => `${p}${++seq}`
const TONE_COLOR = { bad: 'red', acc: 'indigo', warn: 'amber', info: 'blue', ok: 'green' }

/** Board templates: starting lists and labels. */
export const TEMPLATES = [
  { id: 'kanban', name: 'Simple kanban', about: 'Three lists for any small project.', bg: 'blue', lists: ['To do', 'Doing', 'Done'], labels: [['Important', 'red'], ['Nice to have', 'green']] },
  { id: 'bugs', name: 'Bug tracker', about: 'From report to release, with severity labels.', bg: 'red', lists: ['Reported', 'Confirmed', 'Fix in progress', 'In review', 'Released'], labels: [['Critical', 'red'], ['Major', 'amber'], ['Minor', 'blue'], ['Regression', 'indigo']] },
  { id: 'escalations', name: 'Support escalations', about: 'Customer issues handed to engineering.', bg: 'amber', lists: ['New', 'Investigating', 'Waiting on customer', 'Resolved'], labels: [['VIP', 'indigo'], ['Billing', 'green'], ['Outage', 'red']] },
  { id: 'launch', name: 'Product launch', about: 'Plan, build and announce a release.', bg: 'green', lists: ['Ideas', 'Planned', 'In progress', 'Ready', 'Launched'], labels: [['Marketing', 'cyan'], ['Product', 'indigo'], ['Docs', 'gray']] },
]

const defaultAlerts = () => ({ on: false, channel: '#eng', events: { created: true, moved: true, done: true, due: false, comment: false, archived: false } })

function seedBoard(slug, sp) {
  const tags = [...new Set(CARDS.filter((c) => c.space === slug).flatMap((c) => c.tags))]
  return {
    id: slug, key: sp.key, name: sp.name, product: sp.product, path: sp.path, seeded: true,
    about: `${sp.product} work for the ${sp.path[0].toLowerCase()} team. Cards linked to a request keep the customer up to date.`,
    bg: { 'web-app': 'indigo', 'mobile-app': 'cyan', 'billing-board': 'green' }[slug] ?? 'none',
    starred: slug === 'web-app',
    members: sp.members, owner: sp.members[0],
    lists: sp.statuses.map((name) => ({ id: `${slug}:${name}`, name, limit: name === 'In progress' && slug === 'web-app' ? 3 : null, archived: false })),
    labels: [
      ...Object.keys(TYPES).map((name) => ({ id: `${slug}:${name}`, name, color: TONE_COLOR[TYPES[name]] ?? 'gray' })),
      ...tags.map((name) => ({ id: `${slug}:${name}`, name, color: 'cyan' })),
    ],
    fields: [
      { id: 'priority', name: 'Priority', type: 'dropdown', options: ['Urgent', 'High', 'Medium', 'Low'] },
      { id: 'estimate', name: 'Estimate', type: 'text' },
    ],
    alerts: slug === 'web-app' ? { ...defaultAlerts(), on: true } : defaultAlerts(),
    activity: [
      { text: 'Lena Kraus moved WEB-247 to Code review', when: '08:55' },
      { text: `${sp.members[0]} created this board`, when: '3 Aug' },
    ].filter((a) => slug === 'web-app' || !a.text.includes('WEB-')),
  }
}

function seedCard(card) {
  const d = CARD_DETAIL[card.id] ?? {}
  const untouched = ['To do', 'Backlog', 'New'].includes(card.status)
  return {
    ...card,
    list: `${card.space}:${card.status}`,
    labels: [`${card.space}:${card.type}`, ...card.tags.map((t) => `${card.space}:${t}`)],
    members: card.assignee ? [card.assignee] : [],
    watchers: d.watchers ?? (card.assignee ? [card.assignee] : []),
    description: d.description ?? (card.ticket
      ? `Reported by ${card.contact} in request ${card.ticket}. Steps and screenshots are in the linked thread.`
      : card.contact ? `Raised from ${card.contact}'s chat. The conversation is linked below.` : ''),
    checklists: d.subtasks?.length ? [{ id: uid('cl'), name: 'Sub-tasks', items: d.subtasks.map((s) => ({ id: uid('i'), t: s.t, done: s.done, who: s.who })) }] : [],
    attachments: (d.attachments ?? []).map((a) => ({ id: uid('a'), ...a })),
    related: d.related ?? [], docs: d.docs ?? [], links: [],
    aiReview: d.aiReview ?? (card.pr ? 'Change looks safe. Tests updated for the touched module.' : null),
    comments: d.comments ?? (card.contact ? [{ who: card.contact, when: 'Yesterday', text: 'Any update on this?', customer: true }] : []),
    activity: d.activity ?? [`Created${card.source ? ` from ${card.source.toLowerCase()}` : ''} · ${card.ticket ? '12 Nov' : '10 Nov'}`],
    fields: { estimate: d.estimate ?? (untouched ? '' : '4h') },
    reminder: d.reminder ?? 'None',
    cover: card.cover ?? null,
    done: DONE.includes(card.status), archived: false, template: false,
    slack: null, rooms: [],
  }
}

export const boardsStore = createStore({
  boards: Object.entries(SPACES).map(([slug, sp]) => seedBoard(slug, sp)),
  cards: CARDS.map(seedCard),
  recent: ['web-app', 'billing-board'],
})
export const useBoards = () => useStore(boardsStore)[0]

const get = () => boardsStore.get()
export const getBoard = (id) => get().boards.find((b) => b.id === id)
export const getCard = (id) => get().cards.find((c) => c.id === id)
/** Where a board opens: the three starter boards have their own slug, created boards use ?board=. */
export const boardHref = (id) => (SPACES[id] ? `/projects/${id}` : `/projects/boards?board=${id}`)
export const cardLink = (cardId) => {
  const c = getCard(cardId)
  if (!c) return null
  return SPACES[c.space] ? `/projects/${c.space}?card=${cardId}` : `/projects/boards?board=${c.space}&card=${cardId}`
}

/** Keep the fields other sections read (status, assignee, type) in step with list, members and labels. */
function norm(card, board) {
  const list = board?.lists.find((l) => l.id === card.list)
  const first = board?.labels.find((l) => l.id === card.labels[0])
  return { ...card, status: list?.name ?? card.status, assignee: card.members[0] ?? null, type: first?.name ?? '' }
}
const setCards = (fn) => boardsStore.set((s) => ({ ...s, cards: fn(s.cards, s) }))
const setBoard = (id, fn) => boardsStore.set((s) => {
  const boards = s.boards.map((b) => (b.id === id ? { ...b, ...(typeof fn === 'function' ? fn(b) : fn) } : b))
  const board = boards.find((b) => b.id === id)
  return { ...s, boards, cards: s.cards.map((c) => (c.space === id ? norm(c, board) : c)) }
})

export const logBoard = (id, text) => setBoard(id, (b) => ({ activity: [{ text, when: 'Just now' }, ...b.activity] }))
/** " · posted to #eng" when the board sends this kind of event to Slack. */
export const alertNote = (boardId, event) => {
  const a = getBoard(boardId)?.alerts
  return a?.on && a.events[event] ? ` · posted to Slack ${a.channel}` : ''
}

/* ---------------- boards ---------------- */
export function addBoard({ name, bg, template }) {
  const t = TEMPLATES.find((x) => x.id === template)
  const id = uid('b')
  const letters = name.replace(/[^a-z]/gi, '').toUpperCase()
  let key = (letters.slice(0, 3) || 'BRD').padEnd(3, 'X')
  while (get().boards.some((b) => b.key === key)) key = `${key.slice(0, 2)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`
  const board = {
    id, key, name, product: 'Private board', path: ['Boards'], about: t ? t.about : '', bg, starred: false,
    members: [ME], owner: ME,
    lists: (t?.lists ?? ['To do', 'Doing', 'Done']).map((n) => ({ id: uid('l'), name: n, limit: null, archived: false })),
    labels: (t?.labels ?? [['Important', 'red'], ['Idea', 'indigo'], ['Blocked', 'amber']]).map(([n, color]) => ({ id: uid('lb'), name: n, color })),
    fields: [{ id: 'priority', name: 'Priority', type: 'dropdown', options: ['Urgent', 'High', 'Medium', 'Low'] }],
    alerts: defaultAlerts(),
    activity: [{ text: `${ME} created this board${t ? ` from the ${t.name} template` : ''}`, when: 'Just now' }],
  }
  boardsStore.set((s) => ({ ...s, boards: [...s.boards, board] }))
  return id
}
export const patchBoard = (id, patch) => setBoard(id, patch)
export const touchRecent = (id) => boardsStore.set((s) => (s.recent[0] === id ? s : { ...s, recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 4) }))

/* ---------------- lists ---------------- */
export function addList(boardId, name) {
  setBoard(boardId, (b) => ({ lists: [...b.lists, { id: uid('l'), name, limit: null, archived: false }], activity: [{ text: `${ME} added list ${name}`, when: 'Just now' }, ...b.activity] }))
}
export const patchList = (boardId, listId, patch) => setBoard(boardId, (b) => ({ lists: b.lists.map((l) => (l.id === listId ? { ...l, ...patch } : l)) }))
export function archiveList(boardId, listId, archived = true) {
  setBoard(boardId, (b) => {
    const l = b.lists.find((x) => x.id === listId)
    return { lists: b.lists.map((x) => (x.id === listId ? { ...x, archived } : x)), activity: [{ text: `${ME} ${archived ? 'archived' : 'restored'} list ${l?.name}`, when: 'Just now' }, ...b.activity] }
  })
}
export function moveList(boardId, listId, beforeId) {
  if (listId === beforeId) return
  setBoard(boardId, (b) => {
    const moving = b.lists.find((l) => l.id === listId)
    const rest = b.lists.filter((l) => l.id !== listId)
    const at = beforeId ? rest.findIndex((l) => l.id === beforeId) : rest.length
    rest.splice(at < 0 ? rest.length : at, 0, moving)
    return { lists: rest }
  })
}
const SORTS = {
  due: (a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'),
  title: (a, b) => a.title.localeCompare(b.title),
  newest: (a, b) => Number(b.id.split('-')[1]) - Number(a.id.split('-')[1]),
}
export function sortList(listId, by) {
  setCards((cards) => {
    const sorted = cards.filter((c) => c.list === listId && !c.archived).sort(SORTS[by])
    let i = 0
    return cards.map((c) => (c.list === listId && !c.archived ? sorted[i++] : c))
  })
}
export function moveAllCards(boardId, from, to) {
  const board = getBoard(boardId)
  setCards((cards) => {
    const moving = cards.filter((c) => c.list === from && !c.archived).map((c) => norm({ ...c, list: to }, board))
    return [...cards.filter((c) => !(c.list === from && !c.archived)), ...moving]
  })
}
export function copyList(boardId, listId) {
  const board = getBoard(boardId)
  const src = board.lists.find((l) => l.id === listId)
  const id = uid('l')
  setBoard(boardId, (b) => {
    const lists = [...b.lists]
    lists.splice(lists.findIndex((l) => l.id === listId) + 1, 0, { ...src, id, name: `${src.name} copy` })
    return { lists }
  })
  const fresh = getBoard(boardId)
  setCards((cards) => {
    const out = [...cards]
    cards.filter((c) => c.list === listId && !c.archived).forEach((c) => {
      out.push(norm({ ...c, id: nextId(board.key, [...CARDS, ...out]), list: id, comments: [], activity: [`Copied from ${c.id} · just now`], ticket: undefined, pr: undefined, branch: undefined, slack: null, rooms: [] }, fresh))
    })
    return out
  })
}

/* ---------------- labels ---------------- */
export function saveLabel(boardId, label) {
  const id = label.id ?? uid('lb')
  setBoard(boardId, (b) => ({ labels: label.id ? b.labels.map((l) => (l.id === id ? { ...l, ...label } : l)) : [...b.labels, { ...label, id }] }))
  return id
}
export function deleteLabel(boardId, id) {
  boardsStore.set((s) => ({ ...s, cards: s.cards.map((c) => (c.space === boardId && c.labels.includes(id) ? { ...c, labels: c.labels.filter((l) => l !== id) } : c)) }))
  setBoard(boardId, (b) => ({ labels: b.labels.filter((l) => l.id !== id) }))
}

/* ---------------- cards ---------------- */
export const nextId = (key, cards) => `${key}-${Math.max(0, ...cards.filter((c) => c.id.startsWith(`${key}-`)).map((c) => Number(c.id.split('-')[1]) || 0)) + 1}`

export function addCard(boardId, listId, title, extra = {}) {
  const board = getBoard(boardId)
  const id = nextId(board.key, [...CARDS, ...get().cards])
  const card = norm({
    id, space: boardId, title, list: listId ?? board.lists.find((l) => !l.archived)?.id, priority: 'Medium', tags: [], subtasks: [],
    labels: [], members: [], watchers: [ME], description: '', checklists: [], attachments: [], related: [], docs: [], links: [], aiReview: null,
    comments: [], activity: [`${ME} created this card · just now`], fields: {}, reminder: 'None', cover: null,
    done: false, archived: false, template: false, slack: null, rooms: [], ...extra,
  }, board)
  setCards((cards) => [...cards, card])
  logBoard(boardId, `${ME} added ${id} to ${card.status}`)
  return id
}

/** patch: object or (card) => object. note: a line for the card's activity. */
export function patchCard(id, patch, note) {
  boardsStore.set((s) => ({
    ...s,
    cards: s.cards.map((c) => {
      if (c.id !== id) return c
      const p = typeof patch === 'function' ? patch(c) : patch
      return norm({ ...c, ...p, activity: note ? [`${note} · just now`, ...c.activity] : c.activity }, s.boards.find((b) => b.id === c.space))
    }),
  }))
}

/** Put a card in a list, before another card (or at the end). Also used to reorder inside one list. */
export function moveCard(id, listId, beforeId) {
  if (id === beforeId) return null
  const card = getCard(id)
  if (!card) return null
  const board = getBoard(card.space)
  const list = board.lists.find((l) => l.id === listId)
  if (!list) return null
  const changed = card.list !== listId
  setCards((cards) => {
    const rest = cards.filter((c) => c.id !== id)
    const moved = norm({
      ...card, list: listId, done: changed && DONE.includes(list.name) ? true : card.done,
      activity: changed ? [`${ME} moved to ${list.name} · just now`, ...card.activity] : card.activity,
    }, board)
    let at = beforeId ? rest.findIndex((c) => c.id === beforeId) : -1
    if (at < 0) {
      const last = rest.reduce((acc, c, i) => (c.list === listId ? i : acc), -1)
      at = last < 0 ? rest.length : last + 1
    }
    rest.splice(at, 0, moved)
    return rest
  })
  if (changed) logBoard(board.id, `${ME} moved ${id} to ${list.name}`)
  return changed ? list.name : null
}

export function copyCard(id, { listId, title, keep = true } = {}) {
  const src = getCard(id)
  const board = getBoard(src.space)
  const newId = nextId(board.key, [...CARDS, ...get().cards])
  const card = norm({
    ...src, id: newId, title: title ?? src.title, list: listId ?? src.list, template: false, archived: false, done: false,
    checklists: keep ? src.checklists.map((cl) => ({ ...cl, id: uid('cl'), items: cl.items.map((i) => ({ ...i, id: uid('i'), done: false })) })) : [],
    comments: [], activity: [`Copied from ${src.id} · just now`], ticket: undefined, newTicket: undefined, contact: undefined,
    pr: undefined, build: undefined, branch: undefined, version: undefined, slack: null, rooms: [], fromSlack: undefined, links: [],
  }, board)
  setCards((cards) => [...cards, card])
  logBoard(board.id, `${ME} copied ${src.id} to ${newId}`)
  return newId
}
export function deleteCard(id) {
  const c = getCard(id)
  if (!c) return
  setCards((cards) => cards.filter((x) => x.id !== id))
  logBoard(c.space, `${ME} deleted ${id}`)
}
export function archiveCard(id, archived = true) {
  const c = getCard(id)
  if (!c) return
  patchCard(id, { archived }, `${ME} ${archived ? 'archived' : 'restored'} this card`)
  logBoard(c.space, `${ME} ${archived ? 'archived' : 'restored'} ${id}`)
}

/* ---------------- Slack thread on a card (side conversation) ---------------- */
const SLACK_REPLIES = [
  ['Lena Kraus', 'Looking at this now. I will post what I find here.'],
  ['Kai Chen', 'I can pair on it after standup if that helps.'],
  ['Tanvir Ahmed', 'Two more customers asked about this today, adding them to the request.'],
  ['Lena Kraus', 'Found it. A fix is on the way, I will link the pull request.'],
]
const pushReply = (id, who, text) => {
  if (!getCard(id)?.slack) return
  patchCard(id, (c) => ({ slack: { ...c.slack, replies: [...c.slack.replies, { id: uid('s'), who, when: 'Just now', text }] } }))
}
const fakeReply = (id, delay) => setTimeout(() => {
  const c = getCard(id)
  if (!c?.slack) return
  const n = c.slack.replies.filter((r) => r.who !== ME).length
  const [who, text] = SLACK_REPLIES[n % SLACK_REPLIES.length]
  pushReply(id, who, text)
}, delay)

export function openSlackThread(id, channel) {
  const c = getCard(id)
  patchCard(id, { slack: { channel, replies: [{ id: uid('s'), who: ME, when: 'Just now', text: `Started a thread for ${c.id} · ${c.title}`, root: true }] } }, `${ME} opened a Slack thread in ${channel}`)
  fakeReply(id, 2600)
  fakeReply(id, 7000)
}
export function replySlack(id, text) {
  pushReply(id, ME, text)
  fakeReply(id, 3200)
}
