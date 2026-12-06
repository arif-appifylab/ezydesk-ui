// Drill-in (Zendesk Explore, Intercom chart drill-in): click a bar to see the conversations or requests it counts,
// open any of them, or download the list as CSV.
import { useNavigate } from 'react-router-dom'
import { Download, MessageSquare, Ticket } from 'lucide-react'
import { Drawer, Button, Avatar } from '../../components/ui'
import { THREADS } from '../inbox/data'
import { getRequests } from '../tickets/store'
import { getProducts } from '../../data/workspace'
import { downloadText } from '../team/links'

const SHOWN = 8
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

/** The rows a bar counts. Real threads and requests are repeated (with a running number) to reach the bar's count. */
function rowsFor(drill) {
  const productId = drill.product && drill.product !== 'All products' ? getProducts().find((p) => p.name === drill.product)?.id : null
  if (drill.kind === 'requests') {
    const base = getRequests().filter((r) => !productId || r.product === drill.product)
    const list = base.length ? base : getRequests()
    return Array.from({ length: drill.count }, (_, i) => {
      const r = list[i % list.length]
      return { key: `${r.id}-${i}`, real: i < list.length, who: r.contact?.name ?? '—', title: i < list.length ? `#${r.id} · ${r.subject}` : `${r.subject} (similar)`, meta: `${r.product} · ${r.status}`, href: `/tickets/all-open?id=${r.id}` }
    })
  }
  const base = THREADS.filter((t) => !productId || t.product === productId)
  const list = base.length ? base : THREADS
  return Array.from({ length: drill.count }, (_, i) => {
    const t = list[i % list.length]
    const product = getProducts().find((p) => p.id === t.product)?.name ?? t.product
    return { key: `${t.id}-${i}`, real: i < list.length, who: t.name, title: t.snippet, meta: `${product} · ${t.status === 'resolved' ? 'Resolved' : 'Open'}`, href: `/inbox/${t.product}?thread=${t.id}` }
  })
}

/** drill: { kind: 'chats' | 'requests', title, label (period), count, product, listHref } */
export function DrillDrawer({ drill, onClose }) {
  const navigate = useNavigate()
  if (!drill) return null
  const rows = rowsFor(drill)
  const Icon = drill.kind === 'requests' ? Ticket : MessageSquare
  const noun = drill.kind === 'requests' ? 'requests' : 'conversations'
  const exportCsv = () => {
    const lines = [['Contact', drill.kind === 'requests' ? 'Request' : 'Last message', 'Product and status', 'Period'].map(csvCell).join(',')]
    rows.forEach((r) => lines.push([r.who, r.title, r.meta, drill.label].map(csvCell).join(',')))
    downloadText(`${drill.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${drill.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, lines.join('\n'))
  }
  return (
    <Drawer open onClose={onClose} title={`${drill.title} · ${drill.label}`}
      footer={<>
        <Button icon={Download} disabled={!rows.length} onClick={exportCsv}>Download CSV</Button>
        <div className="grow" />
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" icon={Icon} onClick={() => { onClose(); navigate(drill.listHref) }}>{drill.kind === 'requests' ? 'Open requests' : 'Open inbox'}</Button>
      </>}>
      <div className="stack">
        <div className="small muted"><span className="ez-mono">{rows.length.toLocaleString()}</span> {noun} · {drill.product ?? 'All products'}</div>
        {rows.length === 0 ? <div className="small muted">Nothing in this period.</div> : rows.slice(0, SHOWN).map((r) => (
          <button key={r.key} type="button" className="rep-alert rep-row-link rep-widget-link" onClick={() => { onClose(); navigate(r.href) }}>
            <Avatar name={r.who} size={24} />
            <span className="grow rep-drill-text"><b className="small">{r.who}</b><span className="xs muted truncate">{r.title}</span></span>
            <span className="xs muted rep-hide-sm">{r.meta}</span>
          </button>
        ))}
        {rows.length > SHOWN && <div className="xs muted">Showing {SHOWN} of {rows.length.toLocaleString()}. Download the CSV for the full list.</div>}
      </div>
    </Drawer>
  )
}
