// Projects, CRM & email, and Meetings reports. None of these are split by shift.
import { useNavigate } from 'react-router-dom'
import { Panel, KpiRow, Table, Chip, Progress, Avatar } from '../../components/ui'
import { ReportShell, useFilters } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtN, fmtPct, fmtDur, scaled } from './data'

const NS = { shiftable: false }

/* ---------------- Projects ---------------- */
const SPACES = [
  { id: 'Web App', slug: 'web-app', product: 'Acme CRM', progress: 68, open: 34, done: 21, overdue: 3, linked: 9, status: ['On track', 'ok'] },
  { id: 'Mobile App', slug: 'mobile-app', product: 'Acme CRM', progress: 41, open: 27, done: 12, overdue: 5, linked: 6, status: ['At risk', 'warn'] },
  { id: 'Billing board', slug: 'billing-board', product: 'Acme Pay', progress: 74, open: 19, done: 16, overdue: 1, linked: 11, status: ['On track', 'ok'] },
]

export function Projects() {
  const [f, setF] = useFilters()
  const navigate = useNavigate()
  const L = labels(f)
  const g = { ...f, shift: 'All shifts' }
  const done = counts(g, 'cards-d', 7, { ...NS, weekend: 0.15 })
  const made = counts(g, 'cards-c', 8, { ...NS, weekend: 0.2 })
  const cycle = rates(g, 'cycle', { all: 3.4 }, { round: 1, noise: 0.18 })
  const spaces = SPACES.filter((s) => f.product === 'All products' || s.product === f.product)
  const openAll = sum(spaces.map((s) => s.open))

  return (
    <ReportShell title="Projects" subtitle="Cards across every space, with a portfolio view" f={f} setF={setF} shiftable={false}>
      <KpiRow items={[
        { label: 'Cards completed', value: fmtN(sum(done)), ...delta(g, 'cd') },
        { label: 'Median cycle time', value: `${avg(cycle).toFixed(1)} days`, ...delta(g, 'ct', { lowerIsBetter: true }) },
        { label: 'Overdue cards', value: String(sum(spaces.map((s) => s.overdue))), ...delta(g, 'od', { lowerIsBetter: true }) },
        { label: 'Linked to customer requests', value: fmtPct((sum(spaces.map((s) => s.linked)) / openAll) * 100), delta: 'of open cards' },
      ]} />
      <div className="grid g2 rep-gap">
        <Panel title="Throughput" actions={<Legend items={['Completed', 'Created']} />}>
          <BarChart series={[{ name: 'Completed', values: done }, { name: 'Created', values: made }]} labels={L} yLabel="Cards" />
        </Panel>
        <Panel title="Median cycle time" actions={<span className="xs muted">In progress → Done</span>}>
          <LineChart series={[{ name: 'Cycle time', values: cycle }]} labels={L} fmt={(v) => `${v.toFixed(1)}d`} yLabel="Days" />
        </Panel>
      </div>
      <div className="grid g21">
        <Panel title="Portfolio" pad={false}>
          <Table rows={spaces} onRowClick={(r) => navigate(`/projects/${r.slug}`)} columns={[
            { key: 'id', label: 'Space', render: (r) => <div><b>{r.id}</b><div className="xs muted">{r.product}</div></div> },
            { key: 'progress', label: 'Milestone', width: '24%', render: (r) => <div className="row"><div className="grow"><Progress value={r.progress} /></div><span className="xs">{r.progress}%</span></div> },
            { key: 'open', label: 'Open', align: 'right' },
            { key: 'done', label: 'Done', align: 'right', render: (r) => scaled(g, r.done, { shiftable: false, productable: false }) },
            { key: 'overdue', label: 'Overdue', align: 'right', render: (r) => <span className={r.overdue > 2 ? 'warn' : ''}>{r.overdue}</span> },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status[1]}>{r.status[0]}</Chip> },
          ]} />
        </Panel>
        <Panel title="Open cards by column">
          <HBars accentFirst rows={[
            { label: 'Backlog', value: Math.round(openAll * 0.34) }, { label: 'To do', value: Math.round(openAll * 0.24) },
            { label: 'In progress', value: Math.round(openAll * 0.22) }, { label: 'In review', value: Math.round(openAll * 0.12) },
            { label: 'Done, not deployed', value: Math.round(openAll * 0.08) },
          ]} />
        </Panel>
      </div>
    </ReportShell>
  )
}

/* ---------------- CRM & email ---------------- */
const CAMPAIGNS = [
  { id: 'Trial day 3 check-in', type: 'Sequence', product: 'Acme CRM', sent: 64, open: 58, reply: 14, unsub: 0.4 },
  { id: 'Trial ending reminder', type: 'Sequence', product: 'Acme CRM', sent: 41, open: 63, reply: 11, unsub: 0.6 },
  { id: 'November product update', type: 'Campaign', product: 'Acme CRM', sent: 1240, open: 44, reply: 2, unsub: 0.9 },
  { id: 'Payout reports launch', type: 'Campaign', product: 'Acme Pay', sent: 860, open: 47, reply: 3, unsub: 0.5 },
  { id: 'Demo no-show follow-up', type: 'Sequence', product: 'Acme Pay', sent: 18, open: 61, reply: 22, unsub: 0 },
  { id: 'Order delivered: how was it?', type: 'Campaign', product: 'Acme Store', sent: 540, open: 88, reply: 9, unsub: 0.3 },
]

export function Crm() {
  const [f, setF] = useFilters()
  const L = labels(f)
  const g = { ...f, shift: 'All shifts' }
  const sent = counts(g, 'em-s', 320, { ...NS, weekend: 0.1, noise: 0.35 })
  const reply = rates(g, 'em-r', { all: 6.8 }, { round: 1, noise: 0.2, productAdj: { 'Acme Pay': -0.8 } })
  const contacts = counts(g, 'ct-new', 26, NS)
  const nc = sum(contacts)

  return (
    <ReportShell title="CRM & email" subtitle="Contacts, deals and email performance" f={f} setF={setF} shiftable={false}>
      <KpiRow items={[
        { label: 'New contacts', value: fmtN(nc), ...delta(g, 'nc') },
        { label: 'Emails sent', value: fmtN(sum(sent)), ...delta(g, 'es') },
        { label: 'Open rate', value: '46%', ...delta(g, 'or', { spread: 0.06, unit: ' pts' }) },
        { label: 'Reply rate', value: `${avg(reply).toFixed(1)}%`, ...delta(g, 'rr', { spread: 0.05, unit: ' pts' }) },
      ]} />
      <div className="grid g2 rep-gap">
        <Panel title="Emails sent" actions={<span className="xs muted">Campaigns + sequences</span>}>
          <BarChart series={[{ name: 'Emails sent', values: sent }]} labels={L} yLabel="Emails" />
        </Panel>
        <Panel title="Reply rate">
          <LineChart series={[{ name: 'Reply rate', values: reply }]} labels={L} fmt={(v) => `${v.toFixed(1)}%`} yLabel="Replies / emails sent" />
        </Panel>
      </div>
      <div className="grid g2 rep-gap">
        <Panel title="Open deals by stage" actions={<span className="xs muted">Count · value</span>}>
          <HBars accentFirst fmt={(v) => String(v)} rows={[
            { label: 'Lead', value: 38, note: '$61k' }, { label: 'Demo booked', value: 17, note: '$44k' },
            { label: 'Proposal', value: 9, note: '$39k' }, { label: 'Negotiation', value: 4, note: '$22k' },
            { label: 'Won this period', value: f.range === '7d' ? 3 : f.range === '30d' ? 11 : 29, note: f.range === '7d' ? '$14k' : f.range === '30d' ? '$52k' : '$131k' },
          ]} />
        </Panel>
        <Panel title="New contacts by identity tag">
          <HBars accentFirst rows={[
            { label: 'Visitor / Lead', value: Math.round(nc * 0.52) }, { label: 'Trial user', value: Math.round(nc * 0.27) },
            { label: 'Client', value: Math.round(nc * 0.13) }, { label: 'Partner', value: Math.round(nc * 0.06) }, { label: 'VIP', value: Math.round(nc * 0.02) },
          ]} />
        </Panel>
      </div>
      <Panel title="Campaigns and sequences" pad={false}>
        <Table rows={CAMPAIGNS.filter((c) => f.product === 'All products' || c.product === f.product)} columns={[
          { key: 'id', label: 'Name', render: (r) => <b>{r.id}</b> },
          { key: 'type', label: 'Type', render: (r) => <span className="small muted">{r.type}</span> },
          { key: 'product', label: 'Product', render: (r) => <span className="muted">{r.product}</span> },
          { key: 'sent', label: 'Sent', align: 'right', render: (r) => fmtN(r.sent) },
          { key: 'open', label: 'Opened', align: 'right', render: (r) => `${r.open}%` },
          { key: 'reply', label: 'Replied', align: 'right', render: (r) => `${r.reply}%` },
          { key: 'unsub', label: 'Unsubscribed', align: 'right', render: (r) => `${r.unsub}%` },
        ]} />
      </Panel>
    </ReportShell>
  )
}

/* ---------------- Meetings ---------------- */
const HOSTS = [
  { id: 'Sara Ali', meetings: 9, dur: 1860, noshow: 1, items: [14, 11] },
  { id: 'Rafi Hasan', meetings: 6, dur: 1320, noshow: 0, items: [8, 8] },
  { id: 'Arif Sarkar', meetings: 4, dur: 2400, noshow: 1, items: [7, 4] },
  { id: 'Lena Kraus', meetings: 2, dur: 1500, noshow: 0, items: [3, 2] },
]

export function Meetings() {
  const [f, setF] = useFilters()
  const L = labels(f)
  const g = { ...f, shift: 'All shifts' }
  const held = counts(g, 'mt', 4, { ...NS, weekend: 0.05, noise: 0.4 })
  const booked = counts(g, 'mtb', 5, { ...NS, weekend: 0.3, noise: 0.35 })
  const h = sum(held)

  return (
    <ReportShell title="Meetings" subtitle="Bookings, native meetings and AI notes" f={f} setF={setF} shiftable={false}>
      <KpiRow items={[
        { label: 'Meetings held', value: fmtN(h), ...delta(g, 'mh') },
        { label: 'Booked', value: fmtN(sum(booked)), ...delta(g, 'mb') },
        { label: 'No-show rate', value: '7%', ...delta(g, 'ns', { lowerIsBetter: true, spread: 0.06, unit: ' pts' }) },
        { label: 'Avg duration', value: fmtDur(1740), delta: 'Recorded with AI notes: 84%' },
      ]} />
      <div className="grid g2 rep-gap">
        <Panel title="Booked vs held" actions={<Legend items={['Held', 'Booked']} />}>
          <BarChart series={[{ name: 'Held', values: held }, { name: 'Booked', values: booked }]} labels={L} yLabel="Meetings" />
        </Panel>
        <Panel title="By event type">
          <HBars accentFirst rows={[
            { label: 'Product demo', value: Math.round(h * 0.41) }, { label: 'Onboarding call', value: Math.round(h * 0.26) },
            { label: 'Support call', value: Math.round(h * 0.21) }, { label: 'Quarterly review', value: Math.round(h * 0.12) },
          ]} />
        </Panel>
      </div>
      <div className="grid g21">
        <Panel title="By host" pad={false}>
          <Table rows={HOSTS} columns={[
            { key: 'id', label: 'Host', render: (r) => <span className="row"><Avatar name={r.id} size={24} />{r.id}</span> },
            { key: 'meetings', label: 'Meetings', align: 'right', render: (r) => scaled(g, r.meetings, NS) },
            { key: 'dur', label: 'Avg duration', align: 'right', render: (r) => fmtDur(r.dur) },
            { key: 'noshow', label: 'No-shows', align: 'right' },
            { key: 'items', label: 'Action items done', align: 'right', render: (r) => `${r.items[1]} of ${r.items[0]}` },
          ]} />
        </Panel>
        <Panel title="Where bookings come from">
          <HBars accentFirst rows={[
            { label: 'Booking page', value: Math.round(sum(booked) * 0.46) }, { label: 'Chat (/book-call)', value: Math.round(sum(booked) * 0.29) },
            { label: 'CRM personal link', value: Math.round(sum(booked) * 0.17) }, { label: 'Ticket or card', value: Math.round(sum(booked) * 0.08) },
          ]} />
        </Panel>
      </div>
    </ReportShell>
  )
}
