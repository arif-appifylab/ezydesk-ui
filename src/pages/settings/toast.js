// Small shared helpers for the Automations, AI & MCP, Integrations and Settings pages.
import { useSyncExternalStore } from 'react'

/** Brief confirmation at the bottom of the screen, for actions that would run on the server. */
export function toast(text) {
  document.querySelectorAll('[data-ezy-toast]').forEach((n) => n.remove())
  // Design-system toast (.ez-toast), bottom left, in the shared toast region.
  const region = document.createElement('div')
  region.className = 'ez-toast-region'
  region.dataset.ezyToast = ''
  const el = document.createElement('div')
  el.className = 'ez-toast'
  el.setAttribute('role', 'status')
  el.textContent = text
  el.style.maxWidth = 'calc(100vw - 48px)'
  el.style.transition = 'opacity var(--duration-normal) var(--ease-standard)'
  region.appendChild(el)
  document.body.appendChild(region)
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => region.remove(), 250) }, 2400)
}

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
