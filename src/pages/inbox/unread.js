// Live unread count for the sidebar. The inbox pushes its number here as conversations are read;
// until the inbox has been opened the shell falls back to the static count in menu.js.
import { useSyncExternalStore } from 'react'

let n = null
const subs = new Set()
const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn) }

export function setConvUnread(count) {
  if (count === n) return
  n = count
  subs.forEach((fn) => fn())
}
export const useConvUnread = () => useSyncExternalStore(subscribe, () => n)
