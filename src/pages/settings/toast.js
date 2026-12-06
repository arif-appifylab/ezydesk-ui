// Small shared helpers used across the app: the toast and the module-level stores.
import { useSyncExternalStore } from 'react'

/**
 * The one toast of the app: bottom left, design-system .ez-toast.
 * toast('Saved') or toast('Card archived', { label: 'Undo', onClick: restore }).
 * A toast with an action stays for 6 seconds, otherwise about 3.
 */
export function toast(text, action) {
  document.querySelectorAll('[data-ezy-toast]').forEach((n) => n.remove())
  const region = document.createElement('div')
  region.className = 'ez-toast-region'
  region.dataset.ezyToast = ''
  region.setAttribute('aria-live', 'polite')
  const el = document.createElement('div')
  el.className = 'ez-toast'
  el.setAttribute('role', 'status')
  el.style.maxWidth = 'calc(100vw - 48px)'
  el.style.transition = 'opacity var(--duration-normal) var(--ease-standard)'
  const span = document.createElement('span')
  span.textContent = text
  el.appendChild(span)
  const close = () => { el.style.opacity = '0'; setTimeout(() => region.remove(), 250) }
  if (action?.onClick) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'ez-toast__action'
    btn.textContent = action.label ?? 'Undo'
    btn.onclick = () => { region.remove(); action.onClick() }
    el.appendChild(btn)
  }
  region.appendChild(el)
  document.body.appendChild(region)
  setTimeout(close, action?.onClick ? 6000 : 3200)
}
/** toastUndo('Rule deleted', restore): the standard toast for a reversible action. */
export const toastUndo = (text, undo) => toast(text, { label: 'Undo', onClick: undo })

/** Module-level state that survives switching between a section's pages (each page remounts). */
export function createStore(initial) {
  let value = initial
  const subs = new Set()
  return {
    get: () => value,
    set: (next) => { value = typeof next === 'function' ? next(value) : next; subs.forEach((s) => s()) },
    sub: (s) => { subs.add(s); return () => subs.delete(s) },
  }
}
export function useStore(store) {
  return [useSyncExternalStore(store.sub, store.get), store.set]
}
