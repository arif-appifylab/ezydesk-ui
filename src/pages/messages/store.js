// Team chat state for the session (module level, so it survives leaving the page) and every action on it.
// Timers fake the other side: "seen", typing, a reply, a join request being accepted, scheduled sends.
import { createStore, toast } from '../settings/toast'
import { TEAM } from '../../data/mock'
import { nowStamp } from '../../data/tasks'
import { chatRoomsStore, roomPostsStore } from '../../data/chatBridge'
import { ME, SEED_CONVS, DM_REPLIES, ROOM_REPLIES } from './data'

/** { convs, drafts: { convId: text }, scheduled: [{ id, convId, text, label, dueAt }], typing: { convId: [names] },
 *    pane: { conv, type: 'pins' | 'files' | 'members' | 'thread', id } | null } */
export const chat = createStore({ convs: SEED_CONVS, drafts: {}, scheduled: [], typing: {}, pane: null })

let n = 0
const uid = (p = 'x') => `${p}${Date.now().toString(36)}${n++}`
export const clock = () => nowStamp().slice(11)
const statusOf = (name) => TEAM.find((t) => t.name === name)?.status ?? 'offline'
export const convLabel = (c) => (c.kind === 'dm' ? c.name : `#${c.name}`)
export const isMember = (c) => c.kind === 'dm' || c.members.includes(ME)
export const isAdmin = (c, who = ME) => c.kind === 'room' && (c.owner === who || c.admins.includes(who))

const getConv = (id) => chat.get().convs[id]
const upConv = (id, fn) => chat.set((s) => (s.convs[id] ? { ...s, convs: { ...s.convs, [id]: fn(s.convs[id]) } } : s))
const upMsg = (cid, mid, fn) => upConv(cid, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === mid ? fn(m) : m)) }))

// ---- which conversation is on screen (so incoming messages there do not count as unread)
let activeId = null
export const setActive = (id) => { activeId = id }

let bump = 100000
function push(cid, msg) {
  upConv(cid, (c) => {
    const incoming = !msg.event && msg.who !== ME
    const away = cid !== activeId
    return {
      ...c, ts: ++bump, messages: [...c.messages, msg],
      unread: incoming && away ? c.unread + 1 : c.unread,
      unreadFrom: incoming && away ? (c.unreadFrom ?? msg.id) : c.unreadFrom,
    }
  })
}
const event = (cid, text) => push(cid, { id: uid('ev'), event: text, day: 'Today', time: clock() })

// ---- typing
export function setTyping(cid, who, on) {
  chat.set((s) => {
    const cur = s.typing[cid] ?? []
    const next = on ? [...new Set([...cur, who])] : cur.filter((w) => w !== who)
    return { ...s, typing: { ...s.typing, [cid]: next } }
  })
}

// ---- the fake other side
const busy = new Set()
const answered = new Set()
let replyAt = 0
function fakeReply(cid, who, text, after = 2200) {
  if (busy.has(cid)) return
  busy.add(cid)
  setTimeout(() => setTyping(cid, who, true), after)
  setTimeout(() => {
    setTyping(cid, who, false)
    busy.delete(cid)
    const c = getConv(cid)
    if (!c || c.archived || c.blocked || !c.members.includes(who)) return
    push(cid, { id: uid('m'), who, day: 'Today', time: clock(), text, status: 'sent' })
  }, after + 2600)
}
function simulate(cid, mid) {
  const c = getConv(cid)
  if (!c) return
  if (c.kind === 'dm') {
    if (c.blocked) return
    setTimeout(() => upMsg(cid, mid, (m) => ({ ...m, seenBy: [c.name] })), 1400)
    fakeReply(cid, c.name, DM_REPLIES[replyAt++ % DM_REPLIES.length])
    return
  }
  const here = c.members.filter((w) => w !== ME && statusOf(w) !== 'offline')
  here.forEach((w, i) => setTimeout(() => upMsg(cid, mid, (m) => ({ ...m, seenBy: [...new Set([...(m.seenBy ?? []), w])] })), 1200 + i * 900))
  // One teammate answers the first message you send in each room.
  if (here.length && !answered.has(cid)) {
    answered.add(cid)
    fakeReply(cid, here[0], ROOM_REPLIES[replyAt++ % ROOM_REPLIES.length], 2600)
  }
}

let demoStarted = false
/** A teammate writes to you shortly after Team chat opens for the first time. */
export function startDemo() {
  if (demoStarted) return
  demoStarted = true
  fakeReply('dm:Tanvir Ahmed', 'Tanvir Ahmed', 'Are you free at 11:00 for a quick call about the refund email?', 7000)
}

// ---- messages
export function sendMessage(cid, payload) {
  const id = uid('m')
  const failed = typeof navigator !== 'undefined' && navigator.onLine === false
  push(cid, { id, who: ME, day: 'Today', time: clock(), text: '', ...payload, status: failed ? 'failed' : 'sending' })
  if (!failed) {
    setTimeout(() => upMsg(cid, id, (m) => ({ ...m, status: 'sent' })), 400)
    simulate(cid, id)
  }
  return id
}
export function retryMessage(cid, mid) {
  upMsg(cid, mid, (m) => ({ ...m, status: 'sending', day: 'Today', time: clock() }))
  setTimeout(() => upMsg(cid, mid, (m) => ({ ...m, status: 'sent' })), 600)
  simulate(cid, mid)
}
export const editMessage = (cid, mid, text) => upMsg(cid, mid, (m) => ({ ...m, text, edited: true }))
export function deleteMessage(cid, mid) {
  upConv(cid, (c) => ({
    ...c,
    // A message with replies stays as a placeholder so its thread is not lost.
    messages: c.messages.flatMap((m) => (m.id !== mid ? [m] : m.thread?.length ? [{ ...m, deleted: true, text: '', files: undefined, voice: undefined, poll: undefined, pinned: false, saved: false, reactions: undefined }] : [])),
  }))
}
export function react(cid, mid, key) {
  upMsg(cid, mid, (m) => {
    const r = { ...(m.reactions ?? {}) }
    const who = r[key] ?? []
    r[key] = who.includes(ME) ? who.filter((w) => w !== ME) : [...who, ME]
    if (!r[key].length) delete r[key]
    return { ...m, reactions: r }
  })
}
export const togglePin = (cid, mid) => upMsg(cid, mid, (m) => ({ ...m, pinned: !m.pinned }))
export const toggleSave = (cid, mid) => upMsg(cid, mid, (m) => ({ ...m, saved: !m.saved }))
export const toggleFollow = (cid, mid, on) => upMsg(cid, mid, (m) => ({ ...m, following: on }))
export const setTaskLabel = (cid, mid, label) => upMsg(cid, mid, (m) => ({ ...m, task: label }))
export const addLink = (cid, mid, label) => upMsg(cid, mid, (m) => ({ ...m, links: [...new Set([...(m.links ?? []), label])] }))
export function votePoll(cid, mid, optId) {
  upMsg(cid, mid, (m) => ({
    ...m,
    poll: { ...m.poll, options: m.poll.options.map((o) => {
      const rest = o.votes.filter((w) => w !== ME)
      return { ...o, votes: o.id === optId && !o.votes.includes(ME) ? [...rest, ME] : rest }
    }) },
  }))
}
export function addReply(cid, mid, payload) {
  upMsg(cid, mid, (m) => ({ ...m, following: true, thread: [...(m.thread ?? []), { id: uid('r'), who: ME, time: clock(), text: '', ...payload }] }))
}
export const deleteReply = (cid, mid, rid) => upMsg(cid, mid, (m) => ({ ...m, thread: (m.thread ?? []).filter((r) => r.id !== rid) }))
/** Forward a message into another conversation, with an optional note. */
export function forwardMessage(targetId, m, from, note) {
  return sendMessage(targetId, {
    text: note ?? '',
    fwd: { from: convLabel(from), fromId: from.id, mid: m.id, who: m.who ?? m.bot, time: m.time, text: m.text, files: m.files, voice: m.voice, poll: m.poll ? { q: m.poll.q } : undefined },
  })
}

// ---- read state, mute, block
export const markRead = (cid) => { const c = getConv(cid); if (c && (c.unread || c.unreadFrom)) upConv(cid, (x) => ({ ...x, unread: 0, unreadFrom: null })) }
export function markUnread(cid) {
  upConv(cid, (c) => {
    const last = [...c.messages].reverse().find((m) => !m.event && m.who !== ME) ?? c.messages[c.messages.length - 1]
    return { ...c, unread: Math.max(1, c.unread), unreadFrom: c.unreadFrom ?? last?.id ?? null }
  })
}
export const setMuted = (cid, on) => upConv(cid, (c) => ({ ...c, muted: on }))
export const setBlocked = (cid, on) => upConv(cid, (c) => ({ ...c, blocked: on }))

// ---- direct messages
/** Make sure a DM with this person exists and return its id. */
export function openDm(name) {
  const id = `dm:${name}`
  if (!getConv(id)) {
    chat.set((s) => ({ ...s, convs: { ...s.convs, [id]: { id, kind: 'dm', type: 'dm', name, topic: '', admins: [], members: [ME, name], requests: [], myRequest: null, muted: false, blocked: false, archived: false, unread: 0, unreadFrom: null, ts: ++bump, messages: [] } } }))
  }
  return id
}

// ---- rooms
export function createRoom({ name, topic, icon, type, people }) {
  const base = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'room'
  let id = base
  for (let i = 2; getConv(id); i++) id = `${base}-${i}`
  const room = { id, kind: 'room', name: name.trim(), topic: topic.trim(), icon, type, owner: ME, admins: [], members: [ME, ...people], requests: [], myRequest: null, muted: false, blocked: false, archived: false, unread: 0, unreadFrom: null, ts: ++bump,
    messages: [{ id: uid('ev'), event: `${ME} created this room`, day: 'Today', time: clock() }] }
  chat.set((s) => ({ ...s, convs: { ...s.convs, [id]: room } }))
  return id
}
export const updateRoom = (cid, patch) => upConv(cid, (c) => ({ ...c, ...patch }))
export const archiveRoom = (cid) => upConv(cid, (c) => ({ ...c, archived: true }))
export function joinRoom(cid) {
  upConv(cid, (c) => ({ ...c, members: [...new Set([...c.members, ME])], myRequest: null }))
  event(cid, `${ME} joined`)
}
export function leaveRoom(cid) {
  event(cid, `${ME} left`)
  upConv(cid, (c) => {
    const members = c.members.filter((w) => w !== ME)
    const admins = c.admins.filter((w) => w !== ME)
    // An owner who leaves hands the room to the next admin (or the longest-standing member).
    const owner = c.owner === ME ? (admins[0] ?? members[0] ?? c.owner) : c.owner
    return { ...c, members, admins: admins.filter((w) => w !== owner), owner, unread: 0, unreadFrom: null, muted: false }
  })
}
export function requestJoin(cid, note) {
  upConv(cid, (c) => ({ ...c, myRequest: { note: note.trim(), at: clock() } }))
  const c = getConv(cid)
  if (c?.autoAccept) {
    // The room's owner accepts after a short while.
    setTimeout(() => {
      const cur = getConv(cid)
      if (!cur?.myRequest || cur.members.includes(ME)) return
      upConv(cid, (x) => ({ ...x, members: [...x.members, ME], myRequest: null }))
      event(cid, `${ME} joined · accepted by ${cur.owner}`)
      toast(`${cur.owner} accepted your request to join #${cur.name}`)
    }, 12000)
  }
}
export const withdrawRequest = (cid) => upConv(cid, (c) => ({ ...c, myRequest: null }))
export function acceptRequest(cid, who) {
  upConv(cid, (c) => ({ ...c, requests: c.requests.filter((r) => r.who !== who), members: [...new Set([...c.members, who])] }))
  event(cid, `${who} joined · accepted by ${ME}`)
}
export const declineRequest = (cid, who) => upConv(cid, (c) => ({ ...c, requests: c.requests.filter((r) => r.who !== who) }))
export function addMembers(cid, names) {
  if (!names.length) return
  upConv(cid, (c) => ({ ...c, members: [...new Set([...c.members, ...names])], requests: c.requests.filter((r) => !names.includes(r.who)) }))
  event(cid, `${ME} added ${names.join(', ')}`)
}
export function removeMember(cid, who) {
  upConv(cid, (c) => ({ ...c, members: c.members.filter((w) => w !== who), admins: c.admins.filter((w) => w !== who) }))
  event(cid, `${ME} removed ${who}`)
}
export const setAdmin = (cid, who, on) => upConv(cid, (c) => ({ ...c, admins: on ? [...new Set([...c.admins, who])] : c.admins.filter((w) => w !== who) }))

// ---- drafts, right pane
export const setDraft = (cid, text) => { if ((chat.get().drafts[cid] ?? '') !== text) chat.set((s) => ({ ...s, drafts: { ...s.drafts, [cid]: text } })) }
export const setPane = (pane) => chat.set((s) => ({ ...s, pane }))

// ---- scheduled messages
export function scheduleMessage(cid, text, label, dueAt) {
  chat.set((s) => ({ ...s, scheduled: [...s.scheduled, { id: uid('sc'), convId: cid, text, label, dueAt }] }))
}
export const updateScheduled = (id, patch) => chat.set((s) => ({ ...s, scheduled: s.scheduled.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
export const cancelScheduled = (id) => chat.set((s) => ({ ...s, scheduled: s.scheduled.filter((x) => x.id !== id) }))
export function sendScheduledNow(id) {
  const item = chat.get().scheduled.find((x) => x.id === id)
  if (!item) return
  cancelScheduled(id)
  const c = getConv(item.convId)
  if (c && !c.archived && !c.blocked && isMember(c)) sendMessage(item.convId, { text: item.text })
}
if (typeof window !== 'undefined') {
  setInterval(() => {
    const due = chat.get().scheduled.filter((x) => x.dueAt <= Date.now())
    due.forEach((x) => sendScheduledNow(x.id))
  }, 5000)
}

// ---- bridge to the rest of the app (src/data/chatBridge.js)
function syncRooms() {
  const rooms = Object.values(chat.get().convs)
    .filter((c) => c.kind === 'room' && !c.archived && c.members.includes(ME))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ id, name, type }) => ({ id, name, type }))
  if (JSON.stringify(rooms) !== JSON.stringify(chatRoomsStore.get())) chatRoomsStore.set(rooms)
}
chat.sub(syncRooms)
syncRooms()

const taken = new Set()
/** Posts made from other sections (a card's "Open thread in a room") become messages in their room. */
function drainPosts() {
  roomPostsStore.get().forEach((p) => {
    if (taken.has(p.id)) return
    taken.add(p.id)
    if (!getConv(p.roomId)) return
    const clean = (t = '') => String(t).replace(/[{}|]/g, ' ').trim()
    const token = p.card ? `{card:${clean(p.card.id)}|${clean(p.card.title)}}` : ''
    push(p.roomId, { id: p.id, who: ME, day: 'Today', time: clock(), text: [p.text, token].filter(Boolean).join(' '), status: 'sent', following: true, fromBoard: !!p.card })
  })
}
roomPostsStore.sub(drainPosts)
drainPosts()
