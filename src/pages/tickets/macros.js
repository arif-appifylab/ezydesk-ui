// The one macro list. The Macros page edits it; the request view and the list's bulk bar apply from it.
import { createStore, useStore } from '../settings/toast'
import { MACROS } from './data'

export const macrosStore = createStore(MACROS)
export const useMacros = () => useStore(macrosStore)[0]
export const getMacros = () => macrosStore.get()
let seq = 1
export const addMacro = (fields) => { const m = { id: `macro-new-${seq++}`, used: 0, updated: 'Just now', owner: 'Shared', category: 'General', actions: [], body: '', ...fields }; macrosStore.set((ms) => [m, ...ms]); return m }
export const patchMacro = (id, patch) => macrosStore.set((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch, updated: 'Just now' } : m)))
export const removeMacro = (id) => macrosStore.set((ms) => ms.filter((m) => m.id !== id))
export const restoreMacro = (m, index = 0) => macrosStore.set((ms) => { const next = ms.filter((x) => x.id !== m.id); next.splice(index, 0, m); return next })
/** Count one use (the "Used" column). */
export const countMacroUse = (id) => macrosStore.set((ms) => ms.map((m) => (m.id === id ? { ...m, used: m.used + 1 } : m)))
