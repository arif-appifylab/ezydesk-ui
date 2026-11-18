// Small confirmation toast for local-only actions (export, copy, send…). Used by projects, docs, messages, team and reports.
// Renders the design-system toast (.ez-toast, bottom left) with an optional action link.
import { useCallback, useEffect, useRef, useState } from 'react'

/** const [toast, show] = useToast(); show('Exported', { label: 'Open', onClick }) ; render {toast} */
export function useToast() {
  const [t, setT] = useState(null)
  const timer = useRef(null)
  const show = useCallback((text, action) => {
    clearTimeout(timer.current)
    setT({ text, action, k: Date.now() })
    timer.current = setTimeout(() => setT(null), action ? 6000 : 3200)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  const node = t && (
    <div className="ez-toast-region" aria-live="polite">
      <div key={t.k} className="ez-toast projects-toast" role="status">
        <span>{t.text}</span>
        {t.action && <button type="button" className="ez-toast__action" onClick={() => { setT(null); t.action.onClick() }}>{t.action.label}</button>}
      </div>
    </div>
  )
  return [node, show]
}

/** Where a card id lives (WEB-, MOB-, PAY-). */
export const cardSpace = (id = '') => ({ WEB: 'web-app', MOB: 'mobile-app', PAY: 'billing-board' }[id.split('-')[0]] ?? 'web-app')
/** App-wide deep links: a card opens in its space (?card=), a request opens its detail (?id=). */
export const cardHref = (id) => `/projects/${cardSpace(id)}?card=${id}`
export const requestHref = (id, closed = false) => `/tickets/${closed ? 'resolved' : 'all-open'}?id=${String(id).replace('#', '')}`
