// Turns record ids inside a sentence into links: cards (WEB-232, PAY-257), incidents (INC-263) and requests (#1036).
import { Link } from 'react-router-dom'
import { cardHref, requestHref } from '../projects/toast'
import { incidentHref } from '../../data/incidents'

const ID = /(\b(?:WEB|MOB|PAY)-\d+\b|\bINC-\d+\b|#\d{4}\b)/g
const hrefFor = (id) => (id.startsWith('#') ? requestHref(id) : id.startsWith('INC-') ? incidentHref(id) : cardHref(id))

/** <Linked text="Fix on card WEB-232" /> */
export function Linked({ text = '' }) {
  return text.split(ID).map((part, i) => (i % 2
    ? <Link key={i} to={hrefFor(part)} className="team-idlink ez-mono">{part}</Link>
    : part))
}

/** Save text as a file (Blob + object URL + a temporary link), the same way Home downloads .ics. */
export function downloadText(filename, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const csv = (rows) => rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n') + '\r\n'
