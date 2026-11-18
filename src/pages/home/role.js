// Which numbers My work shows depends on the person's role. For the demo, the profile menu can preview
// My work as another role ("Preview My work as"); that choice is kept per browser (localStorage, if allowed).
import { useSyncExternalStore } from 'react'
import { ME, TEAM } from '../../data/mock'

export const ROLES = {
  support: { label: 'Support', team: 'Support team' },
  developer: { label: 'Developer', team: 'Engineering team' },
  sales: { label: 'Sales', team: 'Sales team' },
  manager: { label: 'Manager', team: 'Management' },
  shift: { label: 'Shift staff', team: 'Support · Morning shift' },
}

/** Role key for a job title: "Support lead" → support, "Support agent" → shift, "Developer" → developer… */
export function roleOf(title = '') {
  if (/develop|engineer/i.test(title)) return 'developer'
  if (/sales|account exec/i.test(title)) return 'sales'
  if (/manager|head|director/i.test(title)) return 'manager'
  if (/agent|shift/i.test(title)) return 'shift'
  return 'support'
}
export const MY_ROLE = roleOf(ME.role)
export const myTeamLabel = () => {
  const t = TEAM.find((p) => p.name === ME.name)?.team
  return MY_ROLE === 'support' && t ? `${t} team` : ROLES[MY_ROLE].team
}

const KEY = 'ezydesk.previewRole'
let preview = null
try { const v = localStorage.getItem(KEY); if (ROLES[v] && v !== MY_ROLE) preview = v } catch { /* storage blocked */ }
const listeners = new Set()
/** null = your own role. */
export function setPreviewRole(r) {
  preview = r && r !== MY_ROLE ? r : null
  try { preview ? localStorage.setItem(KEY, preview) : localStorage.removeItem(KEY) } catch { /* storage blocked */ }
  listeners.forEach((l) => l())
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const usePreviewRole = () => useSyncExternalStore(subscribe, () => preview)
