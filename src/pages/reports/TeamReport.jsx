import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plug } from 'lucide-react'
import { Panel, Table, Avatar, Switch, Segmented, Empty } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { useShifts } from '../../data/workspace'
import { SCHEDULE, COVERAGE_MIN } from '../team/data'
import { ReportShell, useFilters, Kpis } from './Shell'
import { BarChart, LineChart, HBars, Legend } from './charts'
import { labels, periods, rates, fmtPct } from './data'

// This week so far (Mon 16 – Tue 17, 10:40): every shift that has started. From Team › Schedule and the staff tracker.
// Mon: Morning 7, Evening 3 (Omar Faruk off), Night 2. Tue: Morning 7 (Evening starts 14:00, Night 22:00).
// Late: Jay Das (Mon Evening, 9 min), Nadia Islam (Mon Night, 6 min), Kai Chen (Tue Morning, 14 min).
const ATT = [
  { id: 'Morning', code: 'M', sched: 14, ontime: 13, late: 1, noshow: 0, avgLate: 14, handovers: [1, 1] },
  { id: 'Evening', code: 'E', sched: 3, ontime: 2, late: 1, noshow: 0, avgLate: 9, handovers: [1, 1] },
  { id: 'Night', code: 'N', sched: 2, ontime: 1, late: 1, noshow: 0, avgLate: 6, handovers: [1, 1] },
]
const BOARD = {
  'All shifts': [['Rafi Hasan', 'Morning', 388, 96], ['Tanvir Ahmed', 'Evening', 341, 94], ['Omar Faruk', 'Evening', 296, 93], ['Jay Das', 'Evening', 270, 92], ['Mina Roy', 'Night', 212, 92]],
  Morning: [['Rafi Hasan', 'Morning', 388, 96], ['Sara Ali', 'Morning', 74, 97]],
  Evening: [['Tanvir Ahmed', 'Evening', 341, 94], ['Omar Faruk', 'Evening', 296, 93], ['Jay Das', 'Evening', 270, 92]],
  Night: [['Mina Roy', 'Night', 212, 92], ['Nadia Islam', 'Night', 6, '—']],
}
// Open cards + requests + conversations per person right now. All 13 members.
const WORKLOAD = { 'Rafi Hasan': 21, 'Lena Kraus': 18, 'Tanvir Ahmed': 16, 'Kai Chen': 14, 'Omar Faruk': 11, 'Jay Das': 9, 'Mina Roy': 8, 'Sara Ali': 7, 'Arif Sarkar': 6, 'Joel Martin': 6, 'Leila Noor': 5, 'Ines Duarte': 4, 'Nadia Islam': 2 }
const dayOf = (d) => (d.getDay() + 6) % 7 // Mon = 0
const peopleOn = (codes, day) => Object.values(SCHEDULE).filter((week) => week[day]?.some((c) => codes.includes(c))).length

export default function TeamReport() {
  const [f, setF] = useFilters()
  const navigate = useNavigate()
  const shifts = useShifts()
  const [board, setBoard] = useState(true)
  const [metric, setMetric] = useState('chats')
  const L = labels(f)
  const g = { ...f, product: 'All products' }
  const one = shifts.find((s) => s.name === f.shift)
  const codes = one ? [one.code] : ['M', 'E', 'N']
  // Scheduled people and the minimum per day, from the weekly schedule (the same pattern repeats each week).
  // A shift that does not run that day (Settings › Shifts) needs no cover.
  const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const runs = (c, day) => shifts.find((s) => s.code === c)?.days.includes(DOW[day])
  const minOn = (day) => codes.reduce((a, c) => a + (runs(c, day) ? COVERAGE_MIN[c]?.[day] ?? 0 : 0), 0)
  const per = periods(f.range)
  const weekly = f.range === '90d'
  const scheduled = per.map((p) => (weekly ? [0, 1, 2, 3, 4, 5, 6].reduce((a, d) => a + peopleOn(codes, d), 0) : peopleOn(codes, dayOf(p.date))))
  const min = per.map((p) => (weekly ? [0, 1, 2, 3, 4, 5, 6].reduce((a, d) => a + minOn(d), 0) : minOn(dayOf(p.date))))
  const ontime = rates(g, 'ontime', { all: 90, Morning: 93, Evening: 86, Night: 88 }, { noise: 0.04 })
  const rows = ATT.filter((a) => f.shift === 'All shifts' || a.id === f.shift)
  const totals = rows.reduce((s, r) => ({ sched: s.sched + r.sched, ontime: s.ontime + r.ontime, h: s.h + r.handovers[0], hd: s.hd + r.handovers[1] }), { sched: 0, ontime: 0, h: 0, hd: 0 })
  const covered = scheduled.filter((v, i) => v >= min[i]).length
  const lb = [...(BOARD[f.shift] ?? [])].sort((a, b) => (metric === 'chats' ? b[2] - a[2] : (b[3] === '—' ? 0 : b[3]) - (a[3] === '—' ? 0 : a[3])))
  const people = TEAM.filter((m) => !one || SCHEDULE[m.name]?.some((d) => d.includes(one.code)))

  return (
    <ReportShell title="Team & shifts" subtitle="Coverage, attendance, handovers and workload per shift" f={f} setF={setF} productable={false}>
      <Kpis items={[
        { label: 'Coverage met', value: `${covered} of ${scheduled.length}`, delta: weekly ? 'weeks at or above minimum' : 'days at or above minimum', to: '/team/schedule' },
        { label: 'On-time clock-ins', value: totals.sched ? fmtPct((totals.ontime / totals.sched) * 100) : '—', delta: `this week: ${totals.ontime} of ${totals.sched}`, to: '/team/attendance' },
        { label: 'Handovers sent', value: `${totals.h} of ${totals.hd}`, delta: 'this week so far', to: '/team/handover' },
        { label: 'Swap and leave requests', value: '4', delta: '3 waiting for approval', to: '/team/swaps' },
      ]} />

      <div className="grid g2 rep-gap">
        <Panel title="Scheduled vs minimum" actions={<Legend items={['Scheduled people', 'Coverage minimum']} />}>
          <BarChart series={[{ name: 'Scheduled', values: scheduled }, { name: 'Minimum', values: min }]} labels={L} yLabel={weekly ? 'Person-shifts per week' : 'People'} />
        </Panel>
        <Panel title="On-time clock-ins by day" actions={<span className="xs muted">Target 95%</span>}>
          <LineChart series={[{ name: 'On time', values: ontime }]} labels={L} fmt={fmtPct} yLabel="Share of shifts started on time" target={{ value: 95, label: 'Target 95%' }} min={70} />
        </Panel>
      </div>

      <Panel title="Attendance by shift" actions={<Link to="/integrations/connected?app=tracker" className="row xs muted rep-link"><Plug strokeWidth={1.8} size={12} aria-hidden="true" />From Staff tracker · this week so far</Link>} pad={false} className="rep-gap">
        {rows.length === 0 ? <Empty title="No clock-ins for this shift yet" /> : (
          <Table rows={rows} onRowClick={() => navigate('/team/attendance')} columns={[
            { key: 'id', label: 'Shift', render: (r) => <b>{r.id}</b> },
            { key: 'sched', label: 'Shifts started', align: 'right' },
            { key: 'ontime', label: 'On time', align: 'right' },
            { key: 'late', label: 'Late', align: 'right', render: (r) => <span className={r.late ? 'warn' : ''}>{r.late}</span> },
            { key: 'noshow', label: 'No-show', align: 'right', render: (r) => <span className={r.noshow ? 'bad' : ''}>{r.noshow}</span> },
            { key: 'avgLate', label: 'Avg late by', align: 'right', render: (r) => (r.late ? `${r.avgLate} min` : '—') },
            { key: 'rate', label: 'On-time rate', align: 'right', render: (r) => fmtPct((r.ontime / r.sched) * 100) },
          ]} />
        )}
        <div className="xs muted rep-foot rep-foot--line">
          Total <span className="ez-mono">{totals.ontime} of {totals.sched}</span> shifts started on time since Mon 16 Nov. Today’s Evening and Night shifts have not started yet.
        </div>
      </Panel>

      <div className="grid g2">
        <Panel title="Workload now" actions={<span className="xs muted">Open cards + requests + conversations</span>}>
          <HBars rows={people.map((m) => ({ label: m.name, value: WORKLOAD[m.name] ?? 0, to: `/team/directory?member=${encodeURIComponent(m.name)}` })).sort((a, b) => b.value - a.value)} />
        </Panel>
        <Panel title="Leaderboard" actions={<Switch on={board} onChange={setBoard} label="Show leaderboard" />} pad={false}>
          {board ? (
            <>
              <div className="row between wrap rep-lb-head">
                <span className="xs muted">{f.shift === 'All shifts' ? 'Support team' : `${f.shift} shift`} · last 30 days</span>
                <Segmented items={[{ id: 'chats', label: 'Chats' }, { id: 'csat', label: 'CSAT' }]} value={metric} onChange={setMetric} />
              </div>
              {lb.length === 0 && <div className="panel-body small muted">No rankings for this shift yet.</div>}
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
            <div className="panel-body small muted">The leaderboard is hidden in this report.</div>
          )}
        </Panel>
      </div>
    </ReportShell>
  )
}
