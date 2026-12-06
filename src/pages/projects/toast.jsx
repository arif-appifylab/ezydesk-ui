// Small confirmation toast for local-only actions (export, copy, send…). Used by projects, docs, messages, team and reports.
// Renders the design-system toast (.ez-toast, bottom left) with an optional action link.
import { toast as appToast } from '../settings/toast'
import { cardLink } from './store'

/** const [toast, show] = useToast(); show('Exported', { label: 'Open', onClick }). Shows the app's one toast; `toast` is null (kept so callers can still render it). */
const show = (text, action) => appToast(text, action)
export function useToast() {
  return [null, show]
}

/** Where a card id lives (WEB-, MOB-, PAY-). */
export const cardSpace = (id = '') => ({ WEB: 'web-app', MOB: 'mobile-app', PAY: 'billing-board' }[id.split('-')[0]] ?? 'web-app')
/** App-wide deep links: a card opens on its board (?card=), a request opens its detail (?id=). */
export const cardHref = (id) => cardLink(id) ?? `/projects/${cardSpace(id)}?card=${id}`
export const requestHref = (id, closed = false) => `/tickets/${closed ? 'resolved' : 'all-open'}?id=${String(id).replace('#', '')}`
