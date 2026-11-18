import { useState } from 'react'
import { Panel, KpiRow, Table, Select, Progress } from '../../components/ui'
import { ReportShell, useFilters } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, fmtPct, fmtMoney, scaled, storeShare } from './data'

// Order-related contact reasons (per day, whole org). auto = share answered without an agent.
const REASONS = [
  { id: 'wismo', label: 'Where is my order?', perDay: 21, auto: 0.71, res: 240, change: -6 },
  { id: 'return', label: 'Return or exchange', perDay: 9, auto: 0.22, res: 2280, change: 4 },
  { id: 'address', label: 'Change shipping address', perDay: 6, auto: 0.35, res: 610, change: 12 },
  { id: 'refund', label: 'Refund status', perDay: 5, auto: 0.4, res: 980, change: -3 },
  { id: 'cancel', label: 'Cancel order', perDay: 4, auto: 0.18, res: 540, change: 9 },
  { id: 'damaged', label: 'Damaged or wrong item', perDay: 2, auto: 0, res: 3100, change: 31 },
  { id: 'discount', label: 'Discount code not working', perDay: 2, auto: 0.5, res: 300, change: -18 },
]

// Actions performed in the store from the inbox (per day). value = average $ per action, if money moves.
const ACTIONS = [
  { label: 'Partial refund', perDay: 3.1, value: 38 },
  { label: 'Full refund', perDay: 1.4, value: 129 },
  { label: 'Cancel order', perDay: 2.2, value: 0 },
  { label: 'Edit shipping address', perDay: 4.3, value: 0 },
  { label: 'Resend tracking', perDay: 5.6, value: 0 },
  { label: 'Create discount code', perDay: 1.8, value: 0 },
]

// Payment links sent in chat (per 7 days, Acme Store). Amounts in each gateway's currency.
const LINKS = { sent: 290, opened: 252, paid: 190, expired: 74, failed: 10, byAi: 0.38 }
const GATEWAYS = [
  { id: 'Stripe', cur: 'USD', sent: 168, paid: 112, failed: 4, amounts: [['$', 112 * 62]] },
  { id: 'ShurjoPay', cur: 'BDT', sent: 72, paid: 46, failed: 3, amounts: [['৳', 46 * 3400]] },
  { id: 'SSLCommerz', cur: 'BDT, USD', sent: 50, paid: 32, failed: 3, amounts: [['৳', 24 * 2900], ['$', 8 * 48]] },
]

// Conversations started from Meta click-to-message ads (per 7 days). aov = average order value ($).
const ADS = [
  { id: 'bf-early', name: 'Black Friday early access', from: 'Facebook', to: 'Messenger', convs: 64, resolved: 52, orders: 14, aov: 96 },
  { id: 'cta-wa', name: 'New arrivals · click to WhatsApp', from: 'Facebook', to: 'WhatsApp', convs: 38, resolved: 31, orders: 11, aov: 84 },
  { id: 'winter', name: 'Winter jackets retargeting', from: 'Instagram', to: 'Instagram DM', convs: 41, resolved: 33, orders: 9, aov: 142 },
  { id: 'freeship', name: 'Free shipping weekend', from: 'Instagram', to: 'WhatsApp', convs: 22, resolved: 17, orders: 4, aov: 71 },
]

const fmtCur = (sym, v) => `${sym}${Math.round(v).toLocaleString()}`

const WINDOWS = ['Within 3 days of a chat', 'Within 5 days of a chat', 'Within 7 days of a chat']
const WINDOW_F = { 'Within 3 days of a chat': 0.82, 'Within 5 days of a chat': 1, 'Within 7 days of a chat': 1.13 }

export default function Ecommerce() {
  const [f, setF] = useFilters()
  const [win, setWin] = useState(WINDOWS[1])
  const L = labels(f)
  const salt = `|${f.store}`
  const mult = storeShare(f)
  const opts = { productable: false, mult, salt }
  const withOrders = counts(f, 'ec-chats', 52, opts)
  const orders = counts(f, 'ec-orders', 11 * WINDOW_F[win], opts)
  const revenue = orders.map((o, i) => Math.round(o * (118 + ((i * 37) % 41))))
  const wismoAuto = rates(f, 'ec-wismo', { all: 71, Morning: 68, Evening: 70, Night: 79 }, { noise: 0.06, salt })
  const sc = (v) => scaled(f, v, { productable: false, mult })
  const reasonRows = REASONS.map((r) => ({ ...r, n: sc(r.perDay) }))
  const totalReasons = sum(reasonRows.map((r) => r.n)) || 1
  const wismoN = reasonRows[0].n
  const link = Object.fromEntries(['sent', 'opened', 'paid', 'expired', 'failed'].map((k) => [k, sc(LINKS[k])]))
  const gwRows = GATEWAYS.map((g) => ({ ...g, sent: sc(g.sent), paid: sc(g.paid), failed: sc(g.failed), amounts: g.amounts.map(([s, v]) => [s, sc(v)]) }))
  const adRows = ADS.map((a) => ({ ...a, convs: sc(a.convs), resolved: sc(a.resolved), orders: sc(a.orders * WINDOW_F[win]) }))

  return (
    <ReportShell title="Ecommerce" subtitle="Orders, revenue and order questions from connected stores" f={f} setF={setF} storeable fixedProduct="Acme Store">
      <KpiRow items={[
        { label: 'Chats with an order', value: fmtN(sum(withOrders)), ...delta(f, 'ec-chats', { salt }) },
        { label: 'Revenue influenced', value: fmtMoney(sum(revenue)), ...delta(f, 'ec-rev', { salt }) },
        { label: 'Pre-sale chat conversion', value: fmtPct(14.2 * WINDOW_F[win]), ...delta(f, 'ec-conv', { spread: 0.08, unit: ' pts', salt }) },
        { label: 'WISMO automation rate', value: fmtPct(avg(wismoAuto)), ...delta(f, 'ec-wismo', { spread: 0.06, unit: ' pts', salt }) },
      ]} />

      <div className="grid g2 rep-gap">
        <Panel title="Revenue influenced by support"
          actions={<div className="rep-f-wide"><Select options={WINDOWS} value={win} onChange={(e) => setWin(e.target.value)} aria-label="Attribution window" /></div>}>
          <BarChart series={[{ name: 'Revenue', values: revenue }]} labels={L} yLabel="Orders placed after a chat ($)" fmt={fmtMoney} />
        </Panel>
        <Panel title="Chats with an order vs orders placed" actions={<Legend items={['Chats with an order', 'Orders after a chat']} />}>
          <LineChart series={[{ name: 'Chats with an order', values: withOrders }, { name: 'Orders after a chat', values: orders }]} labels={L} yLabel="Count" />
        </Panel>
      </div>

      <Panel title="Top order-related contact reasons" pad={false} className="rep-gap" actions={<span className="xs muted">Tagged automatically from the order lookup</span>}>
        <Table rows={reasonRows} columns={[
          { key: 'label', label: 'Reason', render: (r) => <b>{r.label}</b> },
          { key: 'n', label: 'Conversations', align: 'right', render: (r) => fmtN(r.n) },
          { key: 'share', label: 'Share', align: 'right', render: (r) => fmtPct((r.n / totalReasons) * 100) },
          { key: 'change', label: 'Change', align: 'right', render: (r) => <span className={r.change > 10 ? 'bad' : r.change < 0 ? 'ok' : 'muted'}>{r.change > 0 ? '+' : r.change < 0 ? '−' : ''}{Math.abs(r.change)}%</span> },
          { key: 'auto', label: 'Automated', width: 150, render: (r) => <div className="row rep-auto"><div className="grow"><Progress value={r.auto * 100} /></div><span className="xs muted ez-mono">{fmtPct(r.auto * 100)}</span></div> },
          { key: 'res', label: 'Median resolution', align: 'right', render: (r) => fmtDur(r.res) },
        ]} />
      </Panel>

      <div className="grid g2">
        <Panel title="WISMO automation" actions={<span className="xs muted">Track my order + chatbot</span>}>
          <LineChart series={[{ name: 'Automated', values: wismoAuto }]} labels={L} fmt={fmtPct} yLabel="“Where is my order?” answered without an agent" target={{ value: 75, label: 'Goal 75%' }} min={40} />
          <div className="row xs muted rep-gap16 rep-mt">
            <span>{fmtN(Math.round(wismoN * avg(wismoAuto) / 100))} answered automatically</span>
            <span>{fmtN(wismoN - Math.round(wismoN * avg(wismoAuto) / 100))} handed to an agent</span>
          </div>
        </Panel>
        <Panel title="Order actions from the inbox" actions={<span className="xs muted">Performed in the store</span>}>
          <HBars accentFirst rows={ACTIONS.map((a) => ({ label: a.label, value: sc(a.perDay), note: a.value ? fmtMoney(sc(a.perDay) * a.value) : '' }))} />
          <div className="xs faint rep-mt">Each action leaves a system note on the conversation.</div>
        </Panel>
      </div>

      <div className="grid g2 rep-gap-top">
        <Panel title="Payment links" actions={<span className="xs muted">Sent in chat by agents and AI agents</span>}>
          <HBars accentFirst rows={[
            { label: 'Sent', value: link.sent },
            { label: 'Opened', value: link.opened, note: fmtPct((link.opened / link.sent) * 100) },
            { label: 'Paid', value: link.paid, note: fmtPct((link.paid / link.sent) * 100) },
            { label: 'Expired', value: link.expired },
            { label: 'Failed', value: link.failed },
          ]} />
          <div className="row xs muted rep-gap16 rep-mt">
            <span>Conversion {fmtPct((link.paid / link.sent) * 100)}</span>
            <span>{fmtPct(LINKS.byAi * 100)} sent by AI agents</span>
            <span>{fmtN(link.sent - link.paid - link.expired - link.failed)} still open</span>
          </div>
        </Panel>
        <Panel title="Collected by gateway" pad={false} actions={<span className="xs muted">Paid to Acme Inc. merchant accounts</span>}>
          <Table rows={gwRows} columns={[
            { key: 'id', label: 'Gateway', render: (r) => <><b>{r.id}</b><div className="faint xs">{r.cur}</div></> },
            { key: 'sent', label: 'Sent', align: 'right', render: (r) => fmtN(r.sent) },
            { key: 'paid', label: 'Paid', align: 'right', render: (r) => fmtN(r.paid) },
            { key: 'conv', label: 'Conversion', align: 'right', render: (r) => fmtPct((r.paid / (r.sent || 1)) * 100) },
            { key: 'amt', label: 'Collected', align: 'right', render: (r) => <b className="rep-amt">{r.amounts.map(([s, v]) => fmtCur(s, v)).join(' + ')}</b> },
            { key: 'failed', label: 'Failed', align: 'right', render: (r) => <span className={r.failed ? 'muted' : 'faint'}>{fmtN(r.failed)}</span> },
          ]} />
          <div className="xs faint rep-foot">Gateway fees are charged by each provider. Expired links are not counted as failed.</div>
        </Panel>
      </div>

      <Panel title="Ads → conversations" pad={false} className="rep-gap-top" actions={<span className="xs muted">Meta click-to-message ads · orders within {win.replace('Within ', '').replace(' of a chat', '')}</span>}>
        <Table rows={adRows} columns={[
          { key: 'name', label: 'Campaign', render: (r) => <><b>{r.name}</b><div className="faint xs">{r.from} ad → {r.to}</div></> },
          { key: 'convs', label: 'Conversations started', align: 'right', render: (r) => fmtN(r.convs) },
          { key: 'resolved', label: 'Resolved', align: 'right', render: (r) => <>{fmtN(r.resolved)} <span className="muted xs">{fmtPct((r.resolved / (r.convs || 1)) * 100)}</span></> },
          { key: 'orders', label: 'Orders attributed', align: 'right', render: (r) => fmtN(r.orders) },
          { key: 'rate', label: 'Order rate', align: 'right', render: (r) => fmtPct((r.orders / (r.convs || 1)) * 100) },
          { key: 'rev', label: 'Revenue', align: 'right', render: (r) => fmtMoney(r.orders * r.aov) },
        ]} />
        <div className="row xs faint rep-foot rep-gap16">
          <span>{fmtN(sum(adRows.map((r) => r.convs)))} conversations from ads</span>
          <span>{fmtN(sum(adRows.map((r) => r.orders)))} orders · {fmtMoney(sum(adRows.map((r) => r.orders * r.aov)))}</span>
          <span>Campaign comes from the ad referral Meta sends with the first message.</span>
        </div>
      </Panel>
    </ReportShell>
  )
}
