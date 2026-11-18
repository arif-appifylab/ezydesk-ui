// Small confirmation toast for actions that would hit a backend. Shared by the CRM, Calendar,
// Knowledge Base, Client Portal and Incidents pages: const [flash, flashNode] = useFlash()
// Uses the design-system toast (.ez-toast, bottom left).
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export function useFlash() {
  const [msg, setMsg] = useState('')
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const flash = useCallback((m) => {
    setMsg(m)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMsg(''), 2800)
  }, [])
  const node = msg
    ? createPortal(
      <div className="ez-toast-region" aria-live="polite">
        <div className="ez-toast" role="status" style={{ maxWidth: 'min(520px, calc(100vw - 48px))' }}>{msg}</div>
      </div>, document.body)
    : null
  return [flash, node]
}

// Opens the client portal app (portal.html) in a new tab.
export const openPortal = (hash = '') => window.open(new URL('portal.html' + hash, window.location.href.split('#')[0]).href, '_blank', 'noopener')
