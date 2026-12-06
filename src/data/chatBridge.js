// Bridge between Team chat and the rest of the app (Boards: "Open thread in a room").
// Team chat owns the room list and keeps `chatRoomsStore` in sync (src/pages/messages/store.js); other sections
// read it and call postToRoom().
import { createStore } from '../pages/settings/toast'

/** Rooms the viewer can post in: [{ id, name, type: 'public' | 'private' }]. Written by Team chat.
 *  This first value matches the rooms Rafi is a member of when the session starts. */
export const chatRoomsStore = createStore([
  { id: 'support', name: 'support', type: 'public' },
  { id: 'engineering', name: 'engineering', type: 'public' },
  { id: 'night-shift', name: 'night-shift', type: 'private' },
  { id: 'escalations', name: 'vip-escalations', type: 'private' },
])

/** Posts waiting to appear in a room: [{ id, roomId, text, card?: { id, title }, at }]. Team chat shows them as messages (each can start a thread). */
export const roomPostsStore = createStore([])

let seq = 0
/** Post a message into a room from another section. Returns the link that opens that room. */
export function postToRoom(roomId, post) {
  roomPostsStore.set((list) => [...list, { id: `rp${Date.now()}-${seq++}`, roomId, at: 'Just now', ...post }])
  return `/messages/chat?r=${roomId}`
}
