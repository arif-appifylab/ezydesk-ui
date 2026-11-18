import { useState } from 'react'
import { Plug } from 'lucide-react'
import { Panel, KpiRow, Table, Avatar, Switch, Segmented } from '../../components/ui'
import { ReportShell, useFilters } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, periods, counts, rates, avg, delta, fmtPct } from './data'

const ATT = [
  { id: 'Morning', sched: 25, ontime: 23, late: 1, noshow: 1, avgLate: 14, handovers: '5/5' },
  { id: 'Evening', sched: 15, ontime: 13, late: 2, noshow: 0, avgLate: 9, handovers: '5/5' },
  { id: 'Night', sched: 10, ontime: 9, late: 1, noshow: 0, avgLate: 6, handovers: '4/5' },
]
const BOARD = {
  'All shifts': [['Rafi Hasan', 'Morning', 388, 96], ['Tanvir Ahmed', 'Evening', 341, 94], ['Omar Faruk', 'Evening', 296, 93], ['Jay Das', 'Evening', 270, 92], ['Mina Roy', 'Night', 212, 92]],
  Morning: [['Rafi Hasan', 'Morning', 388, 96], ['Sara Ali', 'Morning', 74, 97]],
  Evening: [['Tanvir Ahmed', 'Evening', 341, 94], ['Omar Faruk', 'Evening', 296, 93], ['Jay Das', 'Evening', 270, 92]],
  Night: [['Mina Roy', 'Night', 212, 92], ['Nadia Islam', 'Night', 6, '—']],
}

export default function TeamReport() {
  const [f, setF] = useFilters()
  const [board, setBoard] = useState(true)
  const [metric, setMetric] = useState('chats')
  const L = labels(f)
  const g = { ...f, product: 'All products' }
  const per = f.shift === 'All shifts' ? 1 : 0.4
  const min = periods(f.range).map((p) => Math.round((f.range === '90d' ? 36 : p.weekend ? 2 : 6) * per))
  const scheduled = counts(g, 'sched', 10, { weekend: 0.4, noise: 0.05, productable: false, shiftable: false }).map((v) => Math.round(v * per))
  const ontime = rates(g, 'ontime', { all: 92, Morning: 92, Evening: 87, Night: 90 }, { noise: 0.04 })
  const rows = ATT.filter((a) => f.shift === 'All shifts' || a.id === f.shift)
  const totals = rows.reduce((s, r) => ({ sched: s.sched + r.sched, ontime: s.ontime + r.ontime }), { sched: 0, ontime: 0 })
  const covered = scheduled.filter((v, i) => v >= min[i]).length
  const lb = [...BOARD[f.shift]].sort((a, b) => (metric === 'chats' ? b[2] - a[2] : (b[3] === '—' ? 0 : b[3]) - (a[3] === '—' ? 0 : a[3])))

  return (
    <ReportShell title="Team & shifts" subtitle="Coverage, attendance, handovers and workload per shift" f={f} setF={setF} productable={false}>
      <KpiRow items={[
        { label: 'Coverage met', value: `${covered} of ${scheduled.length}`, delta: f.range === '90d' ? 'weeks at or above minimum' : 'days at or above minimum' },
        { label: 'On-time clock-ins', value: fmtPct(avg(ontime)), ...delta(g, 'ot', { spread: 0.06, unit: ' pts' }) },
        { label: 'Handovers sent', value: f.shift === 'All shifts' ? '14 of 15' : rows[0].handovers, delta: 'Night Sun 22:00 missed' },
        { label: 'Swap and leave requests', value: f.range === '7d' ? '4' : f.range === '30d' ? '13' : '31', delta: '3 waiting for approval' },
      ]} />

      <div className="grid g2 rep-gap">
        <Panel title="Scheduled vs minimum" actions={<Legend items={['Scheduled people', 'Coverage minimum']} />}>
          <BarChart series={[{ name: 'Scheduled', values: scheduled }, { name: 'Minimum', values: min }]} labels={L} yLabel={f.range === '90d' ? 'Person-shifts per week' : 'People'} />
        </Panel>
        <Panel title="On-time clock-ins" actions={<span className="xs muted">Target 95%</span>}>
          <LineChart series={[{ name: 'On time', values: ontime }]} labels={L} fmt={fmtPct} yLabel="Share of shifts started on time" target={{ value: 95, label: 'Target 95%' }} min={80} />
        </Panel>
      </div>

      <Panel title="Attendance by shift" actions={<span className="row xs muted"><Plug strokeWidth={1.8} size={12} aria-hidden="true" />From Staff tracker · this week</span>} pad={false} className="rep-gap">
        <Table rows={rows} columns={[
          { key: 'id', label: 'Shift', render: (r) => <b>{r.id}</b> },
          { key: 'sched', label: 'Scheduled shifts', align: 'right' },
          { key: 'ontime', label: 'On time', align: 'right' },
          { key: 'late', label: 'Late', align: 'right', render: (r) => <span className={r.late ? 'warn' : ''}>{r.late}</span> },
          { key: 'noshow', label: 'No-show', align: 'right', render: (r) => <span className={r.noshow ? 'bad' : ''}>{r.noshow}</span> },
          { key: 'avgLate', label: 'Avg late by', align: 'right', render: (r) => `${r.avgLate} min` },
          { key: 'rate', label: 'On-time rate', align: 'right', render: (r) => fmtPct((r.ontime / r.sched) * 100) },
        ]} />
        <div className="xs muted rep-foot rep-foot--line">
          Total <span className="ez-mono">{totals.ontime} of {totals.sched}</span> shifts started on time. Clock-in times come from the staff tracker integration.
        </div>
      </Panel>

      <div className="grid g2">
        <Panel title="Workload now" actions={<span className="xs muted">Open cards + requests + chats</span>}>
          <HBars rows={[
            { label: 'Rafi Hasan', value: 21 }, { label: 'Lena Kraus', value: 18 }, { label: 'Tanvir Ahmed', value: 16 }, { label: 'Kai Chen', value: 14 },
            { label: 'Omar Faruk', value: 11 }, { label: 'Jay Das', value: 9 }, { label: 'Mina Roy', value: 8 }, { label: 'Nadia Islam', value: 2 },
          ]} />
        </Panel>
        <Panel title="Leaderboard" actions={<><span className="xs muted">{board ? 'On' : 'Off'}</span><Switch on={board} onChange={setBoard} label="Show leaderboard" /></>} pad={false}>
          {board ? (
            <>
              <div className="row between wrap rep-lb-head">
                <span className="xs muted">{f.shift === 'All shifts' ? 'Support team' : `${f.shift} shift`} · last 30 days</span>
                <Segmented items={[{ id: 'chats', label: 'Chats' }, { id: 'csat', label: 'CSAT' }]} value={metric} onChange={setMetric} />
              </div>
              {lb.map(([name, shift, chats, csat], i) => (
                <div key={name} className="rep-lb">
                  <span className="rep-rank ez-mono">{i + 1}</span><Avatar name={name} size={24} />
                  <span className="grow truncate">{name} <span className="xs muted">{shift}</span></span>
                  <span className={`small ez-mono rep-lb-n ${metric === 'chats' ? 'strong' : 'muted'}`}>{chats}</span>
                  <span className={`small ez-mono rep-lb-p ${metric === 'csat' ? 'strong' : 'muted'}`}>{csat === '—' ? '—' : `${csat}%`}</span>
                </div>
              ))}
            </>
          ) : (
            <div className="panel-body small muted">The leaderboard is turned off. Members won't see rankings.</div>
          )}
        </Panel>
      </div>
    </ReportShell>
  )
}
