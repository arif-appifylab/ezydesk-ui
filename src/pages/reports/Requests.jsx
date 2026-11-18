import { Panel, KpiRow, Table, Avatar } from '../../components/ui'
import { ReportShell, useFilters } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, fmtPct, scaled, PRODUCT_F } from './data'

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
  const L = labels(f)
  const created = counts(f, 'req-c', 34)
  const resolved = counts(f, 'req-r', 31)
  const sla = rates(f, 'sla', { all: 94, Morning: 97, Evening: 94, Night: 90 }, { noise: 0.025 })
  const resT = rates(f, 'req-res', { all: 19800, Morning: 15800, Evening: 19600, Night: 25200 })
  const open = Math.round(42 * PRODUCT_F[f.product])
  const tot = sum(created)

  return (
    <ReportShell title="Requests" subtitle="Tickets created, resolved and SLA performance" f={f} setF={setF}>
      <KpiRow items={[
        { label: 'Created', value: fmtN(tot), ...delta(f, 'rc') },
        { label: 'Resolved', value: fmtN(sum(resolved)), ...delta(f, 'rr') },
        { label: 'SLA met', value: fmtPct(avg(sla)), ...delta(f, 'sla', { spread: 0.06, unit: ' pts' }) },
        { label: 'Median resolution', value: fmtDur(avg(resT)), ...delta(f, 'rt', { lowerIsBetter: true }) },
      ]} />

      <div className="grid g2 rep-gap">
        <Panel title="Created vs resolved" actions={<Legend items={['Created', 'Resolved']} />}>
          <BarChart series={[{ name: 'Created', values: created }, { name: 'Resolved', values: resolved }]} labels={L} yLabel="Requests" />
        </Panel>
        <Panel title="SLA met" actions={<span className="xs muted">Target 95% · timers pause with no shift cover</span>}>
          <LineChart series={[{ name: 'SLA met', values: sla }]} labels={L} fmt={fmtPct} yLabel="Share of requests within SLA" target={{ value: 95, label: 'Target 95%' }} min={80} />
        </Panel>
      </div>

      <div className="grid g2 rep-gap">
        <Panel title="Open by status" actions={<span className="xs muted">{open} open now</span>}>
          <HBars accentFirst rows={[
            { label: 'In progress (card linked)', value: Math.round(open * 0.38) },
            { label: 'Open', value: Math.round(open * 0.29) },
            { label: 'Pending customer', value: Math.round(open * 0.21) },
            { label: 'On hold', value: Math.round(open * 0.12) },
          ]} />
        </Panel>
        <Panel title="Created by source">
          <HBars accentFirst rows={[
            { label: 'From chat (/create-ticket)', value: Math.round(tot * 0.44) },
            { label: 'Email', value: Math.round(tot * 0.21) },
            { label: 'Client portal', value: Math.round(tot * 0.17) },
            { label: 'Forms', value: Math.round(tot * 0.11) },
            { label: 'Slack / Discord', value: Math.round(tot * 0.07) },
          ]} />
        </Panel>
      </div>

      <Panel title="By agent" pad={false}>
        <Table rows={AGENTS.filter((a) => f.shift === 'All shifts' || a.shift === f.shift)} columns={[
          { key: 'id', label: 'Agent', render: (r) => <span className="row"><Avatar name={r.id} size={24} />{r.id}</span> },
          { key: 'shift', label: 'Shift', render: (r) => <span className="muted">{r.shift}</span> },
          { key: 'assigned', label: 'Assigned', align: 'right', render: (r) => scaled({ ...f, shift: 'All shifts' }, r.assigned) },
          { key: 'resolved', label: 'Resolved', align: 'right', render: (r) => scaled({ ...f, shift: 'All shifts' }, r.resolved) },
          { key: 'res', label: 'Median resolution', align: 'right', render: (r) => fmtDur(r.res) },
          { key: 'sla', label: 'SLA met', align: 'right', render: (r) => <span className={r.sla < 95 ? 'warn' : ''}>{r.sla}%</span> },
          { key: 'csat', label: 'CSAT', align: 'right', render: (r) => `${r.csat}%` },
        ]} />
      </Panel>
    </ReportShell>
  )
}
