// Shared stores that also reach other open tabs (the chat widget, booking page, meeting room and
// client portal open in their own tab, so a plain module store would not reach them).
// Same API as createStore in pages/settings/toast.js: { get, set, sub }. Use with useStore().
// Values must be plain data (no functions, icons or React elements): they are posted between tabs.
// Nothing is saved: when every tab is closed or reloaded, the demo starts from the seed again.
import { createStore, useStore } from '../pages/settings/toast'

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ezydesk-demo') : null
const stores = new Map()
const post = (msg) => { try { channel?.postMessage(msg) } catch { /* not cloneable: stays local */ } }

if (channel) {
  channel.onmessage = ({ data }) => {
    const s = stores.get(data?.key)
    if (!s) return
    if (data.type === 'hello') { if (s.touched) post({ type: 'state', key: data.key, value: s.store.get() }) }
    else if (data.type === 'state') { s.touched = true; s.local.set(data.value) }
  }
}

/** A store that every open EzyDesk tab shares. `key` must be unique. */
export function sharedStore(key, initial) {
  const local = createStore(initial)
  const entry = { local, touched: false }
  const store = {
    get: local.get,
    sub: local.sub,
    set: (next) => { local.set(next); entry.touched = true; post({ type: 'state', key, value: local.get() }) },
  }
  entry.store = store
  stores.set(key, entry)
  post({ type: 'hello', key }) // a tab that has changes answers with its state
  return store
}

export { createStore, useStore }
