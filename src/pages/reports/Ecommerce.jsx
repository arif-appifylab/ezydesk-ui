import { useNavigate } from 'react-router-dom'
import { Panel, Table, Progress, Empty, Button, Alert, Avatar } from '../../components/ui'
import { Plug } from 'lucide-react'
import { useStore } from '../settings/toast'
import { appsStore } from '../integrations/store'
import { ReportShell, useFilters, Kpis, To } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, fmtPct, fmtMoney, scaled, pcts, split } from './data'

// Order-related contact reasons (per day, whole org). auto = share answered without an agent.
// Inbox search for each reason (Conversations reads ?q=).
const REASON_Q = { wismo: 'order', return: 'return', address: 'address', refund: 'refund', cancel: 'cancel', damaged: 'damaged', discount: 'code' }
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
// app = the Integrations app. Only connected gateways are listed; links and totals follow.
const GATEWAYS = [
  { id: 'Stripe', app: 'stripe', cur: 'USD', sent: 168, paid: 112, failed: 4, amounts: [['$', 112 * 62]] },
  { id: 'ShurjoPay', app: 'shurjopay', cur: 'BDT', sent: 72, paid: 46, failed: 3, amounts: [['৳', 46 * 3400]] },
  { id: 'SSLCommerz', app: 'sslcommerz', cur: 'BDT, USD', sent: 50, paid: 32, failed: 3, amounts: [['৳', 24 * 2900], ['$', 8 * 48]] },
]

// Conversations started from Meta click-to-message ads (per 7 days). aov = average order value ($).
const ADS = [
  { id: 'bf-early', name: 'Black Friday early access', from: 'Facebook', to: 'Messenger', convs: 64, resolved: 52, orders: 14, aov: 96 },
  { id: 'cta-wa', name: 'New arrivals · click to WhatsApp', from: 'Facebook', to: 'WhatsApp', convs: 38, resolved: 31, orders: 11, aov: 84 },
  { id: 'winter', name: 'Winter jackets retargeting', from: 'Instagram', to: 'Instagram DM', convs: 41, resolved: 33, orders: 9, aov: 142 },
  { id: 'freeship', name: 'Free shipping weekend', from: 'Instagram', to: 'WhatsApp', convs: 22, resolved: 17, orders: 4, aov: 71 },
]

const fmtCur = (sym, v) => `${sym}${Math.round(v).toLocaleString()}`

// One fixed attribution window, as Gorgias uses: an order counts when it is placed within 3 days of a chat.
const WINDOW = '3 days'
// Store support agents (Settings › Members and roles › Teams › Store support). share = of chats with an order;
// conv = share of their chats followed by an order. Converted chats and revenue add up to the KPIs.
const AGENTS = [
  { id: 'Rafi Hasan', share: 0.41, conv: 0.24 },
  { id: 'Mina Roy', share: 0.33, conv: 0.2 },
  { id: 'Omar Faruk', share: 0.26, conv: 0.18 },
]

export default function Ecommerce() {
  const [f, setF] = useFilters()
  const navigate = useNavigate()
  const [apps] = useStore(appsStore)
  const isOn = (id) => !!apps.find((a) => a.id === id)?.connected
  // Stores and gateways come from Integrations. A disconnected store or gateway drops out of the report.
  const storeApps = apps.filter((a) => a.cat === 'Ecommerce' && a.connected)
  const stores = ['All stores', ...storeApps.map((a) => `${a.connected.account} · ${a.name}`)]
  const off = GATEWAYS.filter((g) => !isOn(g.app))
  const live = GATEWAYS.filter((g) => isOn(g.app))
  const gwShare = sum(live.map((g) => g.sent)) / sum(GATEWAYS.map((g) => g.sent))
  const L = labels(f)
  const fs = { ...f, shift: 'All shifts' } // revenue is not split by shift
  const salt = `|${f.store}`
  const mult = storeApps.length ? 1 : 0
  const opts = { productable: false, mult, salt }
  const withOrders = counts(fs, 'ec-chats', 52, opts)
  const orders = counts(fs, 'ec-orders', 9, opts)
  const revenue = orders.map((o, i) => Math.round(o * (118 + ((i * 37) % 41))))
  const wismoAuto = rates({ ...f, shift: 'All shifts' }, 'ec-wismo', { all: 71 }, { noise: 0.06, salt })
  const sc = (v) => scaled(fs, v, { productable: false, mult })
  const reasonN = REASONS.map((r) => sc(r.perDay))
  const reasonPct = pcts(reasonN)
  const reasonRows = REASONS.map((r, i) => ({ ...r, n: reasonN[i], pct: reasonPct[i] }))
  const wismoN = reasonRows[0].n
  const gwRows = live.map((g) => ({ ...g, sent: sc(g.sent), paid: sc(g.paid), failed: sc(g.failed), amounts: g.amounts.map(([s, v]) => [s, sc(v)]) }))
  // The funnel adds up to the gateway table: sent, paid and failed are its totals.
  const link = { sent: sum(gwRows.map((g) => g.sent)), paid: sum(gwRows.map((g) => g.paid)), failed: sum(gwRows.map((g) => g.failed)), opened: sc(LINKS.opened * gwShare), expired: sc(LINKS.expired * gwShare) }
  const adRows = ADS.map((a) => ({ ...a, convs: sc(a.convs), resolved: sc(a.resolved), orders: sc(a.orders * 0.82) }))
  // Per agent: chats with an order, chats followed by an order (converted) and the revenue of those orders.
  const agChats = split(sum(withOrders), AGENTS.map((a) => a.share))
  const agConv = split(sum(orders), AGENTS.map((a) => a.share * a.conv))
  const agRev = split(sum(revenue), AGENTS.map((a) => a.share * a.conv))
  const agentRows = AGENTS.map((a, i) => ({ ...a, chats: agChats[i], conv: agConv[i], rev: agRev[i] }))

  const shell = { title: 'Ecommerce', subtitle: 'Orders, revenue and order questions from connected stores', f, setF, storeable: true, stores, fixedProduct: 'Acme Store', shiftable: false }
  if (!storeApps.length) return (
    <ReportShell {...shell}>
      <Panel><Empty icon={Plug} title="No store connected" action={<Button size="sm" onClick={() => navigate('/integrations/connected?app=shopify')}>Connect Shopify</Button>}>Shopify was disconnected in Integrations, so there are no orders to report on.</Empty></Panel>
    </ReportShell>
  )

  return (
    <ReportShell {...shell}>
      <Kpis items={[
        { label: 'Chats with an order', value: fmtN(sum(withOrders)), ...delta(fs, 'ec-chats', { salt }), to: '/inbox/acme-store' },
        { label: 'Revenue influenced', value: fmtMoney(sum(revenue)), ...delta(fs, 'ec-rev', { salt }) },
        { label: 'Pre-sale chat conversion', value: fmtPct(11.6), ...delta(fs, 'ec-conv', { spread: 0.08, unit: ' pts', salt }) },
        { label: 'WISMO automation rate', value: fmtPct(avg(wismoAuto)), ...delta(fs, 'ec-wismo', { spread: 0.06, unit: ' pts', salt }) },
      ]} />

      <div className="grid g2 rep-gap">
        <Panel title="Revenue influenced by support" actions={<span className="xs muted">Orders within {WINDOW} of a chat</span>}>
          <BarChart series={[{ name: 'Revenue', values: revenue }]} labels={L} yLabel="Orders placed after a chat ($)" fmt={fmtMoney} />
        </Panel>
        <Panel title="Chats with an order vs orders placed" actions={<Legend items={['Chats with an order', 'Orders after a chat']} />}>
          <LineChart series={[{ name: 'Chats with an order', values: withOrders }, { name: 'Orders after a chat', values: orders }]} labels={L} yLabel="Count" />
        </Panel>
      </div>

      <Panel title="By agent" pad={false} className="rep-gap" actions={<span className="xs muted">Converted = chat followed by an order within {WINDOW}</span>}>
        <Table rows={agentRows} onRowClick={() => navigate('/inbox/acme-store')} columns={[
          { key: 'id', label: 'Agent', render: (r) => <span className="row"><Avatar name={r.id} size={24} />{r.id}</span> },
          { key: 'chats', label: 'Chats with an order', align: 'right', render: (r) => fmtN(r.chats) },
          { key: 'conv', label: 'Converted', align: 'right', render: (r) => fmtN(r.conv) },
          { key: 'rate', label: 'Conversion', align: 'right', render: (r) => fmtPct((r.conv / (r.chats || 1)) * 100) },
          { key: 'rev', label: 'Revenue', align: 'right', render: (r) => <b className="rep-amt">{fmtMoney(r.rev)}</b> },
        ]} />
      </Panel>

      {off.length > 0 && (
        <Alert tone="warning" className="rep-notice">
          <span className="row wrap">{off.map((g) => g.id).join(', ')} {off.length === 1 ? 'is' : 'are'} not connected, so {off.length === 1 ? 'its' : 'their'} payment links are left out.
            {off.map((g) => <To key={g.app} to={`/integrations/connected?app=${g.app}`}>Connect {g.id}</To>)}</span>
        </Alert>
      )}
      <Panel title="Top order-related contact reasons" pad={false} className="rep-gap" actions={<span className="xs muted">Tagged automatically from the order lookup</span>}>
        <Table rows={reasonRows} onRowClick={(r) => navigate(`/inbox/acme-store?q=${encodeURIComponent(REASON_Q[r.id] ?? r.label)}`)} columns={[
          { key: 'label', label: 'Reason', render: (r) => <b>{r.label}</b> },
          { key: 'n', label: 'Conversations', align: 'right', render: (r) => fmtN(r.n) },
          { key: 'share', label: 'Share', align: 'right', render: (r) => `${r.pct}%` },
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
            { label: 'Opened', value: link.opened, note: fmtPct((link.opened / (link.sent || 1)) * 100) },
            { label: 'Paid', value: link.paid, note: fmtPct((link.paid / (link.sent || 1)) * 100) },
            { label: 'Expired', value: link.expired },
            { label: 'Failed', value: link.failed },
          ]} />
          <div className="row xs muted rep-gap16 rep-mt">
            <span>Conversion {fmtPct((link.paid / (link.sent || 1)) * 100)}</span>
            <span>{fmtPct(LINKS.byAi * 100)} sent by AI agents</span>
            <span>{fmtN(link.sent - link.paid - link.expired - link.failed)} still open</span>
          </div>
        </Panel>
        <Panel title="Collected by gateway" pad={false} actions={<span className="xs muted">Paid to Acme Inc. merchant accounts</span>}>
          {gwRows.length === 0 ? <Empty title="No gateway connected">Connect Stripe or another gateway in Integrations.</Empty> : (
          <Table rows={gwRows} onRowClick={(r) => navigate(`/integrations/connected?app=${r.app}`)} columns={[
            { key: 'id', label: 'Gateway', render: (r) => <><b>{r.id}</b><div className="muted xs">{r.cur}</div></> },
            { key: 'sent', label: 'Sent', align: 'right', render: (r) => fmtN(r.sent) },
            { key: 'paid', label: 'Paid', align: 'right', render: (r) => fmtN(r.paid) },
            { key: 'conv', label: 'Conversion', align: 'right', render: (r) => fmtPct((r.paid / (r.sent || 1)) * 100) },
            { key: 'amt', label: 'Collected', align: 'right', render: (r) => <b className="rep-amt">{r.amounts.map(([s, v]) => fmtCur(s, v)).join(' + ')}</b> },
            { key: 'failed', label: 'Failed', align: 'right', render: (r) => <span className="muted">{fmtN(r.failed)}</span> },
          ]} />
          )}
          <div className="xs faint rep-foot">Gateway fees are charged by each provider. Expired links are not counted as failed.</div>
        </Panel>
      </div>

      <Panel title="Ads → conversations" pad={false} className="rep-gap-top" actions={<span className="xs muted">Meta click-to-message ads · orders within {WINDOW}</span>}>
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
