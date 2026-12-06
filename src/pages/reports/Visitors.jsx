import { useNavigate, useSearchParams } from 'react-router-dom'
import { Settings2 } from 'lucide-react'
import { Panel, Table, Chip, Drawer, Button, Segmented, Empty } from '../../components/ui'
import { productById } from '../settings/catalog'
import { useMessages } from '../settings/stores'
import { useState } from 'react'
import { ReportShell, useFilters, Kpis } from './Shell'
import { LineChart, BarChart, HBars, Legend } from './charts'
import { labels, counts, sum, delta, fmtN, fmtPct, split, CHANNELS, CONVERSATIONS_PER_DAY } from './data'

// Proactive messages are the ones in Settings › Messages and triggers (same names, same numbers).
// The store keeps last-30-day totals; other ranges scale them per day.
const TYPE = { chat: 'Chat message', banner: 'Banner', popup: 'Popup', inapp: 'In-app message', changelog: 'Changelog', tour: 'Product tour', nps: 'NPS survey', csat: 'CSAT survey', cart: 'Abandoned cart', post: 'Post-purchase' }
const PAGES = [['/pricing', 27], ['/checkout', 16], ['/docs/api', 12], ['/', 11], ['/card-readers', 9], ['/integrations', 7], ['Other', 18]]
const SOURCES = [['Google search', 34], ['Direct', 24], ['Google Ads', 14], ['Referral', 11], ['Email campaign', 9], ['Social', 8]]
const WEB = CHANNELS.find((c) => c.id === 'Website chat')

export default function Visitors() {
  const [f, setF] = useFilters()
  const [params, setParams] = useSearchParams()
  const [by, setBy] = useState('page')
  const navigate = useNavigate()
  const messages = useMessages()
  const L = labels(f)
  const g = { ...f, shift: 'All shifts' } // not split by shift
  const visitors = counts(g, 'vi-v', 3400, { weekend: 0.7 })
  const returning = visitors.map((v, i) => Math.round(v * (0.31 + (i % 3) * 0.02)))
  // Chats started on the website = the Website chat channel (Reports › Channels).
  const chatsStarted = counts(g, 'vi-chats', CONVERSATIONS_PER_DAY * WEB.share)
  const totalV = sum(visitors)
  const startRate = (sum(chatsStarted) / (totalV || 1)) * 100
  const days = f.range === '7d' ? 7 : f.range === '30d' ? 30 : 90
  const k = (v) => Math.round((v / 30) * days)
  const rows = messages.filter((m) => m.sent > 0 && (f.product === 'All products' || productById(m.product)?.name === f.product))
    .map((m) => ({ ...m, n: k(m.sent), o: k(m.opened), r: k(m.replied), c: k(m.converted ?? 0), productName: productById(m.product)?.name ?? '—' }))
  const sentN = sum(rows.map((r) => r.n))
  const openedN = sum(rows.map((r) => r.o))
  const repliedN = sum(rows.map((r) => r.r))
  const convN = sum(rows.map((r) => r.c))
  const parts = (list, total) => { const v = split(total, list.map(([, x]) => x)); return list.map(([label], i) => ({ label, value: v[i] })) }
  const open = rows.find((x) => String(x.id) === params.get('m')) ?? null
  const setOpen = (id) => { const p = new URLSearchParams(params); if (id) p.set('m', id); else p.delete('m'); setParams(p, { replace: true }) }

  return (
    <ReportShell title="Visitors & proactive" subtitle="Website visitors, proactive messages and what they lead to" f={f} setF={setF} shiftable={false}>
      <Kpis items={[
        { label: 'Visitors', value: fmtN(totalV), ...delta(g, 'vi-v'), to: '/inbox/visitors' },
        { label: 'Proactive messages sent', value: fmtN(sentN), delta: `${rows.length} messages`, to: '/settings/messaging' },
        { label: 'Chat-start rate', value: `${startRate.toFixed(1)}%`, ...delta(g, 'vi-rate', { spread: 0.04, unit: ' pts' }) },
        { label: 'Proactive conversion', value: fmtPct((convN / (sentN || 1)) * 100), ...delta(g, 'vi-conv', { spread: 0.05, unit: ' pts' }) },
      ]} />

      <div className="grid g21 rep-gap">
        <Panel title="Visitors" actions={<Legend items={['All visitors', 'Returning']} />}>
          <LineChart series={[{ name: 'All visitors', values: visitors }, { name: 'Returning', values: returning }]} labels={L} yLabel="Unique visitors" />
        </Panel>
        <Panel title="Proactive funnel">
          <HBars accentFirst rows={[
            { label: 'Sent', value: sentN },
            { label: 'Opened', value: openedN, note: fmtPct((openedN / (sentN || 1)) * 100) },
            { label: 'Replied', value: repliedN, note: fmtPct((repliedN / (sentN || 1)) * 100) },
            { label: 'Converted', value: convN, note: fmtPct((convN / (sentN || 1)) * 100) },
          ]} />
          <div className="xs muted rep-mt">Converted = the message’s goal reached within 24 h.</div>
        </Panel>
      </div>

      <Panel title="Conversion by message" pad={false} className="rep-gap" actions={<span className="xs muted">Open a message for details</span>}>
        {rows.length === 0 ? <Empty title="No proactive messages sent">Messages for this product show here once they are live.</Empty> : (
          <Table rows={rows} onRowClick={(r) => setOpen(r.id)} columns={[
            { key: 'name', label: 'Message', render: (r) => <span><span className="ez-row-title">{r.name}</span><div className="ez-meta">{r.productName}</div></span> },
            { key: 'type', label: 'Type', render: (r) => <span className="small muted">{TYPE[r.type]}</span> },
            { key: 'n', label: 'Sent', align: 'right', render: (r) => fmtN(r.n) },
            { key: 'open', label: 'Opened', align: 'right', render: (r) => fmtPct((r.o / (r.n || 1)) * 100) },
            { key: 'reply', label: 'Replied', align: 'right', render: (r) => fmtPct((r.r / (r.n || 1)) * 100) },
            { key: 'conv', label: 'Converted', align: 'right', render: (r) => (r.goal && r.goal !== 'None' ? <b>{fmtPct((r.c / (r.n || 1)) * 100)}</b> : '—') },
            { key: 'goal', label: 'Goal', render: (r) => <span className="small muted">{r.goal ?? 'None'}</span> },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'Live' ? 'ok' : undefined}>{r.status}</Chip> },
          ]} />
        )}
      </Panel>

      <div className="grid g2">
        <Panel title="Chats started on the website" actions={<span className="xs muted">{f.range === '90d' ? 'per week' : 'per day'}</span>}>
          <BarChart series={[{ name: 'Chats started', values: chatsStarted }]} labels={L} yLabel="Same as Website chat in Reports › Channels" />
        </Panel>
        <Panel title="Where visitors start chats" actions={<Segmented items={[{ id: 'page', label: 'Page' }, { id: 'source', label: 'Source' }]} value={by} onChange={setBy} />}>
          <HBars accentFirst rows={parts(by === 'page' ? PAGES : SOURCES, sum(chatsStarted))} />
        </Panel>
      </div>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''}
        footer={open && <><Button onClick={() => setOpen(null)}>Close</Button><Button variant="primary" icon={Settings2} onClick={() => navigate(`/settings/messaging?m=${open.id}`)}>Edit message</Button></>}>
        {open && (
          <div className="stack">
            <div className="rep-kv">
              <span>Type</span><span>{TYPE[open.type]}</span>
              <span>Product</span><span>{open.productName}</span>
              <span>Audience</span><span>{open.audience.map((a) => `${a[0]} ${a[1]} ${a[2]}`).join(' · ')}</span>
              <span>Trigger</span><span>{open.trigger[0]}{open.trigger[1] ? ` · ${open.trigger[1]}` : ''}</span>
              <span>Frequency cap</span><span>{open.cap}</span>
              <span>Goal</span><span>{open.goal ?? 'None'}</span>
              <span>Status</span><span><Chip tone={open.status === 'Live' ? 'ok' : undefined}>{open.status}</Chip></span>
            </div>
            <div className="divider" />
            <HBars accentFirst rows={[
              { label: 'Sent', value: open.n },
              { label: 'Opened', value: open.o },
              { label: 'Replied', value: open.r },
              { label: 'Converted', value: open.c },
            ]} />
            <div className="xs muted">Same date range as the report. Settings › Messages and triggers shows the last 30 days.</div>
          </div>
        )}
      </Drawer>
    </ReportShell>
  )
}
