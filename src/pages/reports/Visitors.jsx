import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings2 } from 'lucide-react'
import { Panel, KpiRow, Table, Chip, Drawer, Button, Segmented } from '../../components/ui'
import { ReportShell, useFilters } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, counts, sum, delta, fmtN, fmtPct, scaled } from './data'

// Proactive triggers: the same messages as Settings → Messages & triggers (m = that message's id, used by
// "Edit trigger" → /settings/messaging?m=<id>). sent = per day, whole org; rates are shares of the previous step.
const TRIGGERS = [
  { id: 't1', m: 1, name: 'Help on the pricing page', type: 'Chat message', product: 'Acme CRM', sent: 64, open: 0.62, reply: 0.21, conv: 0.09, goal: 'Trial started', status: 'Live', audience: 'Page URL contains /pricing · anonymous visitors', cap: 'Once per person every 7 days' },
  { id: 't2', m: 2, name: 'Cart over $100, idle 2 min', type: 'Abandoned cart', product: 'Acme Store', sent: 22, open: 0.7, reply: 0.27, conv: 0.24, goal: 'Order placed', status: 'Live', audience: 'Cart value over $100 · shop.acme.com/cart', cap: 'Once per person every 30 days' },
  { id: 't3', m: 3, name: 'Exit intent: 10% off first order', type: 'Popup', product: 'Acme Store', sent: 31, open: 0.48, reply: 0.08, conv: 0.11, goal: 'Order placed', status: 'Live', audience: 'New visitors tagged Lead · shop.acme.com', cap: 'Once per person every 30 days' },
  { id: 't4', m: 6, name: 'Trial ending, returning user', type: 'Chat message', product: 'Acme CRM', sent: 48, open: 0.39, reply: 0.05, conv: 0.04, goal: 'Plan upgraded', status: 'Live', audience: 'Trial users with 3 days or less, returning', cap: 'Once per person' },
  { id: 't5', m: 5, name: 'Google Ads visitors: free migration', type: 'Banner', product: 'Acme Pay', sent: 37, open: 0.55, reply: 0.18, conv: 0.07, goal: 'Demo booked', status: 'Live', audience: 'UTM source = google · anonymous visitors', cap: 'Once per person' },
  { id: 't6', m: 9, name: 'CSAT after first payout', type: 'CSAT survey', product: 'Acme Pay', sent: 9, open: 0.81, reply: 0.12, conv: 0.19, goal: 'Survey answered', status: 'Paused', audience: 'Event payout.completed (first)', cap: 'Once per person' },
]

const PAGES = [['/pricing', 0.27], ['/checkout', 0.16], ['/docs/api', 0.12], ['/', 0.11], ['/card-readers', 0.09], ['/integrations', 0.07], ['Other', 0.18]]
const SOURCES = [['Google search', 0.34], ['Direct', 0.24], ['Google Ads', 0.14], ['Referral', 0.11], ['Email campaign', 0.09], ['Social', 0.08]]

export default function Visitors() {
  const [f, setF] = useFilters()
  const [open, setOpen] = useState(null)
  const [by, setBy] = useState('page')
  const navigate = useNavigate()
  const L = labels(f)
  const visitors = counts(f, 'vi-v', 3400, { weekend: 0.7 })
  const returning = visitors.map((v, i) => Math.round(v * (0.31 + (i % 3) * 0.02)))
  const chatsStarted = counts(f, 'vi-chats', 112)
  const proactiveSent = counts(f, 'vi-sent', 211, { weekend: 0.65 })
  const totalV = sum(visitors)
  const startRate = (sum(chatsStarted) / (totalV || 1)) * 100
  const rows = TRIGGERS.filter((t) => f.product === 'All products' || t.product === f.product).map((t) => ({ ...t, n: scaled(f, t.sent, { productable: false }) }))
  const sentN = sum(rows.map((r) => r.n))
  const openedN = sum(rows.map((r) => Math.round(r.n * r.open)))
  const repliedN = sum(rows.map((r) => Math.round(r.n * r.open * r.reply)))
  const convN = sum(rows.map((r) => Math.round(r.n * r.conv)))
  const split = (list, total) => list.map(([label, s]) => ({ label, value: Math.round(total * s) }))
  const t = TRIGGERS.find((x) => x.id === open)

  return (
    <ReportShell title="Visitors & proactive" subtitle="Website visitors, proactive messages and what they lead to" f={f} setF={setF}>
      <KpiRow items={[
        { label: 'Visitors', value: fmtN(totalV), ...delta(f, 'vi-v') },
        { label: 'Proactive messages sent', value: fmtN(sum(proactiveSent)), ...delta(f, 'vi-sent') },
        { label: 'Chat-start rate', value: `${startRate.toFixed(1)}%`, ...delta(f, 'vi-rate', { spread: 0.04, unit: ' pts' }) },
        { label: 'Proactive conversion', value: fmtPct((convN / (sentN || 1)) * 100), ...delta(f, 'vi-conv', { spread: 0.05, unit: ' pts' }) },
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
          <div className="xs faint rep-mt">Converted = trigger goal reached within 24 h.</div>
        </Panel>
      </div>

      <Panel title="Conversion by trigger" pad={false} className="rep-gap" actions={<span className="xs muted">Click a trigger for details</span>}>
        <Table rows={rows} onRowClick={(r) => setOpen(r.id)} columns={[
          { key: 'name', label: 'Trigger', render: (r) => <span><span className="ez-row-title">{r.name}</span><div className="ez-meta">{r.product}</div></span> },
          { key: 'type', label: 'Type', render: (r) => <span className="small muted">{r.type}</span> },
          { key: 'n', label: 'Sent', align: 'right', render: (r) => fmtN(r.n) },
          { key: 'open', label: 'Opened', align: 'right', render: (r) => fmtPct(r.open * 100) },
          { key: 'reply', label: 'Replied', align: 'right', render: (r) => fmtPct(r.open * r.reply * 100) },
          { key: 'conv', label: 'Converted', align: 'right', render: (r) => <b>{fmtPct(r.conv * 100)}</b> },
          { key: 'goal', label: 'Goal', render: (r) => <span className="small muted">{r.goal}</span> },
          { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'Live' ? 'ok' : undefined}>{r.status}</Chip> },
        ]} />
      </Panel>

      <div className="grid g2">
        <Panel title="Chats started" actions={<span className="xs muted">{f.range === '90d' ? 'per week' : 'per day'}</span>}>
          <BarChart series={[{ name: 'Chats started', values: chatsStarted }]} labels={L} yLabel="Chats started from the website" />
        </Panel>
        <Panel title="Where visitors start chats" actions={<Segmented items={[{ id: 'page', label: 'Page' }, { id: 'source', label: 'Source' }]} value={by} onChange={setBy} />}>
          <HBars accentFirst rows={split(by === 'page' ? PAGES : SOURCES, sum(chatsStarted))} />
        </Panel>
      </div>

      <Drawer open={!!t} onClose={() => setOpen(null)} title={t?.name ?? ''}
        footer={<><Button onClick={() => setOpen(null)}>Close</Button><Button variant="primary" icon={Settings2} onClick={() => navigate(`/settings/messaging?m=${t.m}`)}>Edit trigger</Button></>}>
        {t && (
          <div className="stack">
            <div className="rep-kv">
              <span>Type</span><span>{t.type}</span>
              <span>Product</span><span>{t.product}</span>
              <span>Audience</span><span>{t.audience}</span>
              <span>Frequency cap</span><span>{t.cap}</span>
              <span>Goal</span><span>{t.goal}</span>
              <span>Status</span><span><Chip tone={t.status === 'Live' ? 'ok' : undefined}>{t.status}</Chip></span>
            </div>
            <div className="divider" />
            <HBars accentFirst rows={(() => {
              const n = scaled(f, t.sent, { productable: false })
              return [
                { label: 'Sent', value: n },
                { label: 'Opened', value: Math.round(n * t.open) },
                { label: 'Replied', value: Math.round(n * t.open * t.reply) },
                { label: 'Converted', value: Math.round(n * t.conv) },
              ]
            })()} />
            <div className="xs faint">Same date range and shift filter as the report.</div>
          </div>
        )}
      </Drawer>
    </ReportShell>
  )
}
