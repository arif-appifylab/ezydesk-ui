// Small confirmation toast for actions that would hit a backend. Shared by the CRM, Calendar,
// Knowledge Base, Client Portal and Incidents pages: const [flash, flashNode] = useFlash()
// It is the one toast of the app (pages/settings/toast.js); flashNode stays in the signature and renders nothing.
import { toast, toastUndo } from '../settings/toast'

/** flash('Saved') · flash('Step removed', undoFn) · flash('Board created', { label: 'Open board', onClick }) */
const flash = (msg, action) => (typeof action === 'function' ? toastUndo(msg, action) : toast(msg, action))

export function useFlash() {
  return [flash, null]
}

// Opens the client portal app (portal.html) in a new tab.
export const openPortal = (hash = '') => window.open(new URL('portal.html' + hash, window.location.href.split('#')[0]).href, '_blank', 'noopener')
