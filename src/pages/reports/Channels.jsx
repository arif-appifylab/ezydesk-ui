import { useState } from 'react'
import { Panel, Table, Segmented, Button, Empty } from '../../components/ui'
import { useStore } from '../settings/toast'
import { channelsStore } from '../settings/stores'
import { ReportShell, useFilters, Kpis, To } from './Shell'
import { BarChart, LineChart, HBars, StackBars } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, fmtPct, scaled, split, pcts, liveChannels, WA_NUMBERS, channelShare, CONVERSATIONS_PER_DAY as PER_DAY } from './data'

// Facebook + Instagram comments on posts and ads (Additions §1: social comments).
const SOCIAL = [
  { id: 'Facebook', received: 46, publicReply: 0.58, toDm: 0.17, hidden: 0.14, fr: 1140 },
  { id: 'Instagram', received: 38, publicReply: 0.51, toDm: 0.22, hidden: 0.11, fr: 1560 },
]

export default function Channels() {
  const [f, setF] = useFilters()
  const [metric, setMetric] = useState('volume')
  const [settings] = useStore(channelsStore)
  const CHANNELS = liveChannels(settings)
  const L = labels(f)
  const salt = `|${f.channel}`
  const one = f.channel !== 'All channels' ? CHANNELS.find((c) => c.id === f.channel) ?? null : null
  const convs = counts(f, 'ch-conv', PER_DAY, { mult: channelShare(f), salt })
  const frLevel = one ? one.fr : 1460
  const fr = rates(f, 'ch-fr', { all: frLevel, Morning: frLevel * 0.8, Evening: frLevel * 1.05, Night: frLevel * 1.6 }, { salt })
  const comments = counts(f, 'ch-com', 12, { weekend: 0.9, productable: false })
  const comFr = rates(f, 'ch-comfr', { all: 1320, Morning: 1080, Evening: 1300, Night: 2400 }, { noise: 0.14 })

  // Channel mix: per-period volume for each channel (largest first)
  const mix = CHANNELS.map((c) => ({ name: c.id, values: counts(f, `ch-mix-${c.id}`, PER_DAY * c.share, { noise: 0.25 }) }))

  // Rows add up to the Conversations KPI; shares add up to 100%.
  const listed = CHANNELS.filter((c) => !one || c.id === one.id)
  const conv = split(sum(convs), listed.map((c) => c.share))
  const share = pcts(listed.map((c) => c.share))
  const rows = listed.map((c, i) => ({ ...c, convs: conv[i], shareTxt: `${share[i]}%` }))

  const wa = CHANNELS.find((c) => c.id === 'WhatsApp')
  // Numbers connected in Settings › Channels; they add up to the WhatsApp row.
  const nums = WA_NUMBERS.filter((n) => settings.some((c) => c.type === 'whatsapp' && c.name === n.num))
  const waTotal = rows.find((r) => r.id === 'WhatsApp')?.convs ?? 0
  const waConv = split(waTotal, nums.map((n) => n.share))
  const waShare = pcts(nums.map((n) => n.share))
  const waRows = nums.map((n, i) => ({ ...n, id: n.num, convs: waConv[i], shareTxt: `${waShare[i]}%` })).filter((n) => f.product === 'All products' || n.product === f.product)

  return (
    <ReportShell title="Channels" subtitle="Volume and response time across chat, email, social and messaging" f={f} setF={setF} channelable>
      <Kpis items={[
        { label: one ? `${one.id} conversations` : 'Conversations', value: fmtN(sum(convs)), ...delta(f, 'ch-conv', { salt }), to: '/inbox/all' },
        { label: 'Median first response', value: fmtDur(avg(fr)), ...delta(f, 'ch-fr', { lowerIsBetter: true, salt }) },
        { label: 'Social comments', value: fmtN(sum(comments)), ...delta(f, 'ch-com'), to: '/inbox/comments' },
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

      {wa && (!one || one.id === 'WhatsApp') && (
        <Panel title="WhatsApp by number" pad={false} className="rep-gap" actions={<span className="xs muted">{['Meta Cloud API', 'Twilio'].map((route) => `${route} ${fmtPct(sum(WA_NUMBERS.filter((n) => n.route === route).map((n) => n.share)) * 100)}`).join(' · ')}</span>}>
          {waRows.length === 0 ? <Empty title="No WhatsApp number for this product">Connect one in Settings › Channels.</Empty> : (
          <Table rows={waRows} columns={[
            { key: 'num', label: 'Number', render: (r) => <To to="/settings/channels?type=whatsapp"><b className="ez-mono">{r.num}</b></To> },
            { key: 'product', label: 'Product', render: (r) => <span className="muted">{r.product}</span> },
            { key: 'route', label: 'Route', render: (r) => <span className="small muted">{r.route === 'Twilio' ? 'via Twilio' : 'Meta Cloud API'}</span> },
            { key: 'convs', label: 'Conversations', align: 'right', render: (r) => fmtN(r.convs) },
            { key: 'shareTxt', label: 'Share of WhatsApp', align: 'right' },
            { key: 'fr', label: 'First response', align: 'right', render: (r) => fmtDur(r.fr) },
            { key: 'templates', label: 'Templates sent', align: 'right', render: (r) => fmtN(scaled(f, r.templates / 7, { productable: false })) },
          ]} />
          )}
          <div className="xs muted rep-foot">Same inbox, templates and 24-hour window on both routes. Twilio numbers are billed by Twilio.</div>
        </Panel>
      )}

      <div className="grid g2">
        <Panel title="Compare channels" actions={<Segmented items={[{ id: 'volume', label: 'Volume' }, { id: 'fr', label: 'First response' }]} value={metric} onChange={setMetric} />}>
          {metric === 'volume'
            ? <HBars accentFirst rows={[...rows].sort((a, b) => b.convs - a.convs).map((c) => ({ label: c.id, value: c.convs }))} />
            : <HBars fmt={fmtDur} rows={[...listed].sort((a, b) => a.fr - b.fr).map((c) => ({ label: c.id, value: c.fr, note: c.fr > c.target ? 'over target' : '' }))} />}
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
          <div className="xs muted rep-foot">Auto-hidden by the <To to="/inbox/comments">comment rules</To>. Comments are not split by product.</div>
        </Panel>
      </div>
    </ReportShell>
  )
}
