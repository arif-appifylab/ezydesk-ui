import { useState } from 'react'
import { Panel, KpiRow, Table, Segmented, Button } from '../../components/ui'
import { ReportShell, useFilters } from './Shell'
import { BarChart, LineChart, HBars, StackBars } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, fmtPct, scaled, CHANNELS, WA_NUMBERS, channelShare } from './data'

// Facebook + Instagram comments on posts and ads (Additions §1: social comments).
const SOCIAL = [
  { id: 'Facebook', received: 46, publicReply: 0.58, toDm: 0.17, hidden: 0.14, fr: 1140 },
  { id: 'Instagram', received: 38, publicReply: 0.51, toDm: 0.22, hidden: 0.11, fr: 1560 },
]

export default function Channels() {
  const [f, setF] = useFilters()
  const [metric, setMetric] = useState('volume')
  const L = labels(f)
  const salt = `|${f.channel}`
  const one = f.channel !== 'All channels' ? CHANNELS.find((c) => c.id === f.channel) : null
  const convs = counts(f, 'ch-conv', 260, { mult: channelShare(f), salt })
  const frLevel = one ? one.fr : 1460
  const fr = rates(f, 'ch-fr', { all: frLevel, Morning: frLevel * 0.8, Evening: frLevel * 1.05, Night: frLevel * 1.6 }, { salt })
  const comments = counts(f, 'ch-com', 12, { weekend: 0.9, productable: false })
  const comFr = rates(f, 'ch-comfr', { all: 1320, Morning: 1080, Evening: 1300, Night: 2400 }, { noise: 0.14 })

  // Channel mix: per-period volume for each channel (largest first)
  const mix = CHANNELS.map((c) => ({ name: c.id, values: counts(f, `ch-mix-${c.id}`, 260 * c.share, { noise: 0.25 }) }))

  const rows = CHANNELS.filter((c) => !one || c.id === one.id).map((c) => ({
    ...c,
    convs: scaled(f, 260 * 7 * c.share),
    shareTxt: `${Math.round(c.share * 100)}%`,
  }))

  const wa = CHANNELS.find((c) => c.id === 'WhatsApp')
  const waRows = WA_NUMBERS.filter((n) => f.product === 'All products' || n.product === f.product).map((n) => ({
    ...n,
    id: n.num,
    convs: scaled(f, 260 * 7 * wa.share * n.share, { productable: false }),
    shareTxt: `${Math.round(n.share * 100)}%`,
  }))

  return (
    <ReportShell title="Channels" subtitle="Volume and response time across chat, email, social and messaging" f={f} setF={setF} channelable>
      <KpiRow items={[
        { label: one ? `${one.id} conversations` : 'Conversations', value: fmtN(sum(convs)), ...delta(f, 'ch-conv', { salt }) },
        { label: 'Median first response', value: fmtDur(avg(fr)), ...delta(f, 'ch-fr', { lowerIsBetter: true, salt }) },
        { label: 'Social comments', value: fmtN(sum(comments)), ...delta(f, 'ch-com') },
        { label: 'Median comment response', value: fmtDur(avg(comFr)), ...delta(f, 'ch-comfr', { lowerIsBetter: true }) },
      ]} />

      <div className="grid g2 rep-gap">
        <Panel title={one ? `${one.id} volume` : 'Channel mix'} actions={<span className="xs muted">{f.range === '90d' ? 'per week' : 'per day'}</span>}>
          {one
            ? <BarChart series={[{ name: 'Conversations', values: convs }]} labels={L} yLabel="Conversations" />
            : <StackBars series={mix} labels={L} />}
        </Panel>
        <Panel title="Median first response" actions={one ? <span className="xs muted">Target {fmtDur(one.target)}</span> : <span className="xs muted">All channels</span>}>
          <LineChart series={[{ name: 'First response', values: fr }]} labels={L} fmt={fmtDur} yLabel="Time to first response"
            target={one ? { value: one.target, label: `Target ${fmtDur(one.target)}` } : undefined} />
        </Panel>
      </div>

      <Panel title="By channel" pad={false} className="rep-gap"
        actions={one ? <Button size="sm" variant="ghost" onClick={() => setF((x) => ({ ...x, channel: 'All channels' }))}>Show all channels</Button> : <span className="xs muted">Click a row to filter</span>}>
        <Table rows={rows} onRowClick={one ? undefined : (r) => setF((x) => ({ ...x, channel: r.id }))} columns={[
          { key: 'id', label: 'Channel', render: (r) => <b>{r.id}</b> },
          { key: 'convs', label: 'Conversations', align: 'right', render: (r) => fmtN(r.convs) },
          { key: 'shareTxt', label: 'Share', align: 'right' },
          { key: 'fr', label: 'First response', align: 'right', render: (r) => <span className={r.fr > r.target ? 'bad' : ''}>{fmtDur(r.fr)}</span> },
          { key: 'target', label: 'Target', align: 'right', render: (r) => <span className="muted">{fmtDur(r.target)}</span> },
          { key: 'res', label: 'Resolution', align: 'right', render: (r) => fmtDur(r.res) },
          { key: 'csat', label: 'CSAT', align: 'right', render: (r) => `${r.csat}%` },
        ]} />
      </Panel>

      {(!one || one.id === 'WhatsApp') && (
        <Panel title="WhatsApp by number" pad={false} className="rep-gap" actions={<span className="xs muted">{['Meta Cloud API', 'Twilio'].map((route) => `${route} ${fmtPct(sum(WA_NUMBERS.filter((n) => n.route === route).map((n) => n.share)) * 100)}`).join(' · ')}</span>}>
          <Table rows={waRows} columns={[
            { key: 'num', label: 'Number', render: (r) => <b className="ez-mono">{r.num}</b> },
            { key: 'product', label: 'Product', render: (r) => <span className="muted">{r.product}</span> },
            { key: 'route', label: 'Route', render: (r) => <span className="small muted">{r.route === 'Twilio' ? 'via Twilio' : 'Meta Cloud API'}</span> },
            { key: 'convs', label: 'Conversations', align: 'right', render: (r) => fmtN(r.convs) },
            { key: 'shareTxt', label: 'Share of WhatsApp', align: 'right' },
            { key: 'fr', label: 'First response', align: 'right', render: (r) => fmtDur(r.fr) },
            { key: 'templates', label: 'Templates sent', align: 'right', render: (r) => fmtN(scaled(f, r.templates / 7, { productable: false })) },
          ]} />
          <div className="xs faint rep-foot">Same inbox, templates and 24-hour window on both routes. Twilio numbers are billed by Twilio.</div>
        </Panel>
      )}

      <div className="grid g2">
        <Panel title="Compare channels" actions={<Segmented items={[{ id: 'volume', label: 'Volume' }, { id: 'fr', label: 'First response' }]} value={metric} onChange={setMetric} />}>
          {metric === 'volume'
            ? <HBars accentFirst rows={[...CHANNELS].sort((a, b) => b.share - a.share).map((c) => ({ label: c.id, value: scaled(f, 260 * 7 * c.share) }))} />
            : <HBars fmt={fmtDur} rows={[...CHANNELS].sort((a, b) => a.fr - b.fr).map((c) => ({ label: c.id, value: c.fr, note: c.fr > c.target ? 'over target' : '' }))} />}
        </Panel>
        <Panel title="Social comments" pad={false} actions={<span className="xs muted">Posts and ads</span>}>
          <Table rows={SOCIAL} columns={[
            { key: 'id', label: 'Source', render: (r) => <b>{r.id}</b> },
            { key: 'received', label: 'Comments', align: 'right', render: (r) => fmtN(scaled(f, r.received, { productable: false })) },
            { key: 'publicReply', label: 'Replied', align: 'right', render: (r) => fmtPct(r.publicReply * 100) },
            { key: 'toDm', label: 'Moved to DM', align: 'right', render: (r) => fmtPct(r.toDm * 100) },
            { key: 'hidden', label: 'Auto-hidden', align: 'right', render: (r) => fmtPct(r.hidden * 100) },
            { key: 'fr', label: 'Median response', align: 'right', render: (r) => fmtDur(r.fr) },
          ]} />
          <div className="xs faint rep-foot">Auto-hidden by spam and keyword rules. Comments are not split by product.</div>
        </Panel>
      </div>
    </ReportShell>
  )
}
