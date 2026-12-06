import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DrillDrawer } from './drill'
import { Panel, Table, Avatar, Empty } from '../../components/ui'
import { ReportShell, useFilters, Kpis } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, fmtPct, split, PRODUCT_F } from './data'

// assigned / resolved = each agent's share of the requests created and resolved in the period.
const AGENTS = [
  { id: 'Rafi Hasan', shift: 'Morning', assigned: 9, resolved: 8, res: 15840, sla: 97, csat: 96 },
  { id: 'Sara Ali', shift: 'Morning', assigned: 2, resolved: 2, res: 10800, sla: 100, csat: 97 },
  { id: 'Tanvir Ahmed', shift: 'Evening', assigned: 7, resolved: 6, res: 19800, sla: 94, csat: 94 },
  { id: 'Omar Faruk', shift: 'Evening', assigned: 6, resolved: 6, res: 18000, sla: 95, csat: 93 },
  { id: 'Jay Das', shift: 'Evening', assigned: 5, resolved: 5, res: 21600, sla: 92, csat: 92 },
  { id: 'Mina Roy', shift: 'Night', assigned: 5, resolved: 4, res: 25200, sla: 90, csat: 92 },
]

export default function Requests() {
  const [f, setF] = useFilters()
  const [drill, setDrill] = useState(null)
  const L = labels(f)
  const created = counts(f, 'req-c', 34)
  const resolved = counts(f, 'req-r', 31)
  const sla = rates(f, 'sla', { all: 94, Morning: 97, Evening: 94, Night: 90 }, { noise: 0.025 })
  const resT = rates(f, 'req-res', { all: 19800, Morning: 15800, Evening: 19600, Night: 25200 })
  const open = Math.round(42 * PRODUCT_F[f.product])
  const tot = sum(created)
  const navigate = useNavigate()
  const agents = AGENTS.filter((a) => f.shift === 'All shifts' || a.shift === f.shift)
  const asg = split(tot, agents.map((a) => a.assigned))
  const rsv = split(sum(resolved), agents.map((a) => a.resolved))
  const agentRows = agents.map((a, i) => ({ ...a, a: asg[i], r: rsv[i] }))
  const status = split(open, [38, 29, 21, 12])
  const source = split(tot, [44, 21, 17, 11, 7])

  return (
    <ReportShell title="Requests" subtitle="Tickets created, resolved and SLA performance" f={f} setF={setF}>
      <Kpis items={[
        { label: 'Created', value: fmtN(tot), ...delta(f, 'rc'), to: '/tickets/all-open' },
        { label: 'Resolved', value: fmtN(sum(resolved)), ...delta(f, 'rr'), to: '/tickets/resolved' },
        { label: 'SLA met', value: fmtPct(avg(sla)), ...delta(f, 'sla', { spread: 0.06, unit: ' pts' }), to: '/tickets/sla-breached', title: 'Open the requests that breached SLA' },
        { label: 'Median resolution', value: fmtDur(avg(resT)), ...delta(f, 'rt', { lowerIsBetter: true }) },
      ]} />

      <div className="grid g2 rep-gap">
        <Panel title="Created vs resolved" actions={<Legend items={['Created', 'Resolved']} />}>
          <BarChart series={[{ name: 'Created', values: created }, { name: 'Resolved', values: resolved }]} labels={L} yLabel="Requests" onBarClick={(i) => setDrill({ kind: 'requests', title: 'Requests created', label: L[i], count: created[i], product: f.product, listHref: '/tickets/all-open' })} />
        </Panel>
        <Panel title="SLA met" actions={<span className="xs muted">Target 95% · timers pause with no shift cover</span>}>
          <LineChart series={[{ name: 'SLA met', values: sla }]} labels={L} fmt={fmtPct} yLabel="Share of requests within SLA" target={{ value: 95, label: 'Target 95%' }} min={80} />
        </Panel>
      </div>

      <div className="grid g2 rep-gap">
        <Panel title="Open by status" actions={<span className="xs muted">{open} open now</span>}>
          <HBars accentFirst rows={[
            { label: 'In progress (card linked)', value: status[0], to: '/tickets/all-open' },
            { label: 'Open', value: status[1], to: '/tickets/all-open' },
            { label: 'Pending customer', value: status[2], to: '/tickets/pending' },
            { label: 'On hold', value: status[3], to: '/tickets/all-open' },
          ]} />
        </Panel>
        <Panel title="Created by source">
          <HBars accentFirst rows={[
            { label: 'From chat (/create-ticket)', value: source[0] },
            { label: 'Email', value: source[1] },
            { label: 'Client portal', value: source[2] },
            { label: 'Forms', value: source[3] },
            { label: 'Slack / Discord', value: source[4] },
          ]} />
        </Panel>
      </div>

      <Panel title="By agent" pad={false}>
        {agentRows.length === 0 ? <Empty title="No requests for this shift yet" /> : (
        <Table rows={agentRows} onRowClick={(r) => navigate(`/team/directory?member=${encodeURIComponent(r.id)}`)} columns={[
          { key: 'id', label: 'Agent', render: (r) => <span className="row"><Avatar name={r.id} size={24} />{r.id}</span> },
          { key: 'shift', label: 'Shift', render: (r) => <span className="muted">{r.shift}</span> },
          { key: 'assigned', label: 'Assigned', align: 'right', render: (r) => fmtN(r.a) },
          { key: 'resolved', label: 'Resolved', align: 'right', render: (r) => fmtN(r.r) },
          { key: 'res', label: 'Median resolution', align: 'right', render: (r) => fmtDur(r.res) },
          { key: 'sla', label: 'SLA met', align: 'right', render: (r) => <span className={r.sla < 95 ? 'warn' : ''}>{r.sla}%</span> },
          { key: 'csat', label: 'CSAT', align: 'right', render: (r) => `${r.csat}%` },
        ]} />
        )}
        <div className="xs muted rep-foot rep-foot--line">Agents who work requests. Assigned adds up to the requests created in the period.</div>
      </Panel>
      <DrillDrawer drill={drill} onClose={() => setDrill(null)} />
    </ReportShell>
  )
}
