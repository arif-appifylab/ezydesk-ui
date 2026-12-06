// Projects, CRM & email, and Meetings reports. None of these are split by shift.
import { useNavigate } from 'react-router-dom'
import { Panel, Table, Chip, Progress, Avatar, Empty } from '../../components/ui'
import { useDeals } from '../../data/crm'
import { CAMPAIGNS, SEQUENCES, PIPELINES } from '../crm/data'
import { EVENT_TYPES } from '../calendar/data'
import { topicCounts, topicsOf } from '../calendar/askMeetings'
import { useRecordings, recordingHref } from '../calendar/recStore'
import { ReportShell, useFilters, Kpis } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtN, fmtPct, fmtDur, scaled, split, fit } from './data'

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
      <Kpis items={[
        { label: 'Cards completed', value: fmtN(sum(done)), ...delta(g, 'cd') },
        { label: 'Median cycle time', value: `${avg(cycle).toFixed(1)} days`, ...delta(g, 'ct', { lowerIsBetter: true }) },
        { label: 'Overdue cards', value: String(sum(spaces.map((s) => s.overdue))), ...delta(g, 'od', { lowerIsBetter: true }), to: spaces[0] ? `/projects/${spaces[0].slug}` : undefined },
        { label: 'Linked to customer requests', value: openAll ? fmtPct((sum(spaces.map((s) => s.linked)) / openAll) * 100) : '—', delta: 'of open cards', to: '/tickets/all-open' },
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
          {spaces.length === 0 ? <Empty title="No boards for this product">Boards are linked to a product in Boards › settings.</Empty> : <Table rows={spaces} onRowClick={(r) => navigate(`/projects/${r.slug}`)} columns={[
            { key: 'id', label: 'Space', render: (r) => <div><b>{r.id}</b><div className="xs muted">{r.product}</div></div> },
            { key: 'progress', label: 'Milestone', width: '24%', render: (r) => <div className="row"><div className="grow"><Progress value={r.progress} /></div><span className="xs">{r.progress}%</span></div> },
            { key: 'open', label: 'Open', align: 'right' },
            { key: 'done', label: 'Done', align: 'right', render: (r) => scaled(g, r.done, { shiftable: false, productable: false }) },
            { key: 'overdue', label: 'Overdue', align: 'right', render: (r) => <span className={r.overdue > 2 ? 'warn' : ''}>{r.overdue}</span> },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status[1]}>{r.status[0]}</Chip> },
          ]} />}
        </Panel>
        <Panel title="Open cards by stage" actions={<span className="xs muted">Each board’s columns, grouped</span>}>
          {(() => { const v = split(openAll, [34, 24, 22, 12, 8]); return (
            <HBars accentFirst rows={['Not started', 'Ready', 'In progress', 'In review', 'Done, not deployed'].map((label, i) => ({ label, value: v[i] }))} />
          ) })()}
        </Panel>
      </div>
    </ReportShell>
  )
}

/* ---------------- CRM & email ---------------- */
// Campaigns and sequences from Customers › Campaigns (crm/data.js). A campaign counts in the period it was sent in.
const DAY0 = new Date(2026, 10, 17)
const ageOf = (key) => Math.round((DAY0 - new Date(`${key}T00:00:00`)) / 86400000)
// Sequence emails sent per week and their open / reply rates (sequences send every day).
const SEQ_WEEK = { s1: { sent: 64, open: 58, reply: 14, product: 'Acme CRM' }, s2: { sent: 21, open: 61, reply: 22, product: 'Acme Pay' }, s3: { sent: 18, open: 41, reply: 6, product: 'Acme CRM' } }
const CH = { email: 'Email', sms: 'SMS', whatsapp: 'WhatsApp', messenger: 'Messenger' }

export function Crm() {
  const [f, setF] = useFilters()
  const navigate = useNavigate()
  const deals = useDeals()
  const L = labels(f)
  const g = { ...f, shift: 'All shifts' }
  const days = f.range === '7d' ? 7 : f.range === '30d' ? 30 : 90
  const forProduct = (p) => f.product === 'All products' || p === f.product || p === 'Both'
  const campaigns = CAMPAIGNS.filter((c) => c.sentKey && ageOf(c.sentKey) < days && forProduct(c.product))
    .map((c) => ({ id: c.id, name: c.name, kind: 'Campaign', channel: CH[c.channel] ?? c.channel, product: c.product === 'Both' ? 'Acme CRM, Acme Pay' : c.product, sent: c.recipients, open: c.open, reply: c.reply, unsub: c.unsub, to: `/crm/campaigns?id=${c.id}` }))
  const sequences = SEQUENCES.filter((x) => SEQ_WEEK[x.id] && x.status === 'on' && forProduct(SEQ_WEEK[x.id].product))
    .map((x) => ({ id: x.id, name: x.name, kind: 'Sequence', channel: 'Email', product: SEQ_WEEK[x.id].product, sent: Math.round((SEQ_WEEK[x.id].sent * days) / 7), open: SEQ_WEEK[x.id].open, reply: SEQ_WEEK[x.id].reply, unsub: 0.3, to: `/crm/sequences?id=${x.id}` }))
  const rows = [...sequences, ...campaigns]
  const email = rows.filter((r) => r.channel === 'Email')
  const sentTotal = sum(email.map((r) => r.sent))
  const w = (k) => (sentTotal ? sum(email.map((r) => r.sent * (r[k] ?? 0))) / sentTotal : 0)
  const sent = fit(counts(g, 'em-s', 320, { weekend: 0.1, noise: 0.35, shiftable: false }), sentTotal)
  const reply = rates(g, 'em-r', { all: w('reply') || 1 }, { round: 1, noise: 0.2 })
  const contacts = counts(g, 'ct-new', 26, { shiftable: false })
  const nc = sum(contacts)
  const tags = split(nc, [52, 27, 13, 6, 2])
  // Open deals by stage, from Customers › Deals.
  const stages = PIPELINES['new-business'].stages.filter((st) => st.id !== 'lost')
  const dealRows = stages.map((st) => {
    const list = deals.filter((d) => d.stage === st.id && (f.product === 'All products' || d.product === f.product))
    return { label: st.id === 'won' ? 'Won' : st.label, value: list.length, note: `$${(sum(list.map((d) => d.value)) / 1000).toFixed(1)}k`, to: '/crm/deals' }
  })

  return (
    <ReportShell title="CRM & email" subtitle="Contacts, deals and email performance" f={f} setF={setF} shiftable={false}>
      <Kpis items={[
        { label: 'New contacts', value: fmtN(nc), ...delta(g, 'nc'), to: '/crm/contacts' },
        { label: 'Emails sent', value: fmtN(sentTotal), delta: 'campaigns and sequences', to: '/crm/campaigns' },
        { label: 'Open rate', value: sentTotal ? fmtPct(w('open')) : '—', delta: 'of emails sent' },
        { label: 'Reply rate', value: sentTotal ? `${w('reply').toFixed(1)}%` : '—', delta: 'of emails sent' },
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
        <Panel title="Deals by stage" actions={<span className="xs muted">Count · value · new business</span>}>
          <HBars accentFirst fmt={(v) => String(v)} rows={dealRows} />
        </Panel>
        <Panel title="New contacts by identity tag">
          <HBars accentFirst rows={['Visitor / Lead', 'Trial user', 'Client', 'Partner', 'VIP'].map((label, i) => ({ label, value: tags[i] }))} />
        </Panel>
      </div>
      <Panel title="Campaigns and sequences" pad={false}>
        {rows.length === 0 ? <Empty title="Nothing sent in this period">Campaigns and sequences for this product show here once they send.</Empty> : (
          <Table rows={rows} onRowClick={(r) => navigate(r.to)} columns={[
            { key: 'name', label: 'Name', render: (r) => <b>{r.name}</b> },
            { key: 'kind', label: 'Type', render: (r) => <span className="small muted">{r.kind} · {r.channel}</span> },
            { key: 'product', label: 'Product', render: (r) => <span className="muted">{r.product}</span> },
            { key: 'sent', label: 'Sent', align: 'right', render: (r) => fmtN(r.sent) },
            { key: 'open', label: 'Opened', align: 'right', render: (r) => (r.open == null ? '—' : `${r.open}%`) },
            { key: 'reply', label: 'Replied', align: 'right', render: (r) => (r.reply == null ? '—' : `${r.reply}%`) },
            { key: 'unsub', label: 'Unsubscribed', align: 'right', render: (r) => (r.unsub == null ? '—' : `${r.unsub}%`) },
          ]} />
        )}
        <div className="xs muted rep-foot rep-foot--line">Emails sent adds up the email rows. SMS and WhatsApp campaigns are listed but not counted as email.</div>
      </Panel>
    </ReportShell>
  )
}

/* ---------------- Meetings ---------------- */
// Share of meetings per host and their action items. All four host Product demo or Support call event types.
const HOSTS = [
  { id: 'Sara Ali', share: 9, dur: 1860, items: [14, 11] },
  { id: 'Rafi Hasan', share: 6, dur: 1320, items: [8, 8] },
  { id: 'Arif Sarkar', share: 4, dur: 2400, items: [7, 4] },
  { id: 'Lena Kraus', share: 2, dur: 1500, items: [3, 2] },
]
const TYPE_SHARE = { 'Product demo': 38, 'Support call': 24, Onboarding: 16, Consultation: 10, 'Onboarding workshop': 7, 'Enterprise security review': 5 }

export function Meetings() {
  const [f, setF] = useFilters()
  const navigate = useNavigate()
  const L = labels(f)
  const g = { ...f, shift: 'All shifts' }
  const held = counts(g, 'mt', 4, { weekend: 0.05, noise: 0.4, shiftable: false })
  const booked = counts(g, 'mtb', 5, { weekend: 0.3, noise: 0.35, shiftable: false })
  const h = sum(held)
  const b = sum(booked)
  const noShows = Math.round(b * 0.07)
  const hostN = split(h, HOSTS.map((x) => x.share))
  const hostNs = split(noShows, HOSTS.map((x) => x.share))
  const types = EVENT_TYPES.map((t) => t.name)
  const typeN = split(h, types.map((t) => TYPE_SHARE[t] ?? 3))
  const src = split(b, [46, 29, 17, 8])
  const avgDur = h ? sum(HOSTS.map((x, i) => x.dur * hostN[i])) / h : 0
  // Topic tracker (Gong trackers): how many recorded meetings mention each topic; a row opens the latest one.
  const recs = useRecordings()
  const topicRows = Object.entries(topicCounts(recs)).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    .map(([label, value]) => { const r = recs.find((x) => topicsOf(x).includes(label)); return { label, value, to: r ? recordingHref(r.id) : '/calendar/recordings' } })

  return (
    <ReportShell title="Meetings" subtitle="Bookings, meetings and their notes" f={f} setF={setF} shiftable={false}>
      <Kpis items={[
        { label: 'Meetings held', value: fmtN(h), ...delta(g, 'mh'), to: '/calendar/recordings' },
        { label: 'Booked', value: fmtN(b), ...delta(g, 'mb'), to: '/calendar/bookings' },
        { label: 'No-show rate', value: b ? fmtPct((noShows / b) * 100) : '—', delta: `${noShows} no-shows` },
        { label: 'Avg duration', value: fmtDur(avgDur), delta: 'Recorded with AI notes: 84%' },
      ]} />
      <div className="grid g2 rep-gap">
        <Panel title="Booked vs held" actions={<Legend items={['Held', 'Booked']} />}>
          <BarChart series={[{ name: 'Held', values: held }, { name: 'Booked', values: booked }]} labels={L} yLabel="Meetings" />
        </Panel>
        <Panel title="By event type">
          <HBars accentFirst rows={types.map((label, i) => ({ label, value: typeN[i], to: '/calendar/event-types' }))} />
        </Panel>
      </div>
      <div className="grid g21">
        <Panel title="By host" pad={false}>
          <Table rows={HOSTS.map((x, i) => ({ ...x, n: hostN[i], ns: hostNs[i] }))} onRowClick={(r) => navigate(`/team/directory?member=${encodeURIComponent(r.id)}`)} columns={[
            { key: 'id', label: 'Host', render: (r) => <span className="row"><Avatar name={r.id} size={24} />{r.id}</span> },
            { key: 'n', label: 'Meetings', align: 'right', render: (r) => fmtN(r.n) },
            { key: 'dur', label: 'Avg duration', align: 'right', render: (r) => fmtDur(r.dur) },
            { key: 'ns', label: 'No-shows', align: 'right', render: (r) => r.ns },
            { key: 'items', label: 'Action items done', align: 'right', render: (r) => `${r.items[1]} of ${r.items[0]}` },
          ]} />
        </Panel>
        <Panel title="Where bookings come from">
          <HBars accentFirst rows={['Booking page', 'Chat (/book-call)', 'CRM personal link', 'Request or card'].map((label, i) => ({ label, value: src[i], to: '/calendar/bookings' }))} />
        </Panel>
      </div>
      <Panel title="Topics in recorded meetings" className="rep-gap" actions={<span className="xs muted">Of {recs.length} recordings</span>}>
        {topicRows.length ? <HBars accentFirst rows={topicRows} /> : <Empty title="No topics yet">Topics show up once meetings are recorded.</Empty>}
      </Panel>
    </ReportShell>
  )
}
