import { useState } from 'react'
import { RefreshCw, Download, Plug, CalendarClock, LogIn, Timer, UserX } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, Segmented, KpiRow, Table, Select, Alert } from '../../components/ui'
import { WEEK, SHIFT_TYPES, PEOPLE, SCHEDULE } from './data'
import { useToast } from '../projects/toast'

// Clock data from the org's staff tracker integration. EzyDesk only compares it with the schedule.
const TODAY = [
  { name: 'Arif Sarkar', shift: 'M', in: '08:50', status: 'ontime' },
  { name: 'Rafi Hasan', shift: 'M', in: '08:56', status: 'ontime' },
  { name: 'Lena Kraus', shift: 'M', in: '09:02', status: 'ontime', note: 'Within 5 min grace' },
  { name: 'Kai Chen', shift: 'M', in: '09:14', status: 'late', late: 14 },
  { name: 'Sara Ali', shift: 'M', in: null, status: 'missing', note: 'Pinged 09:30 · no reply' },
  { name: 'Tanvir Ahmed', shift: 'E', in: null, status: 'upcoming' },
  { name: 'Jay Das', shift: 'E', in: null, status: 'upcoming' },
  { name: 'Mina Roy', shift: 'N', in: null, status: 'upcoming' },
  { name: 'Nadia Islam', shift: 'N', in: null, status: 'upcoming' },
]

const STATUS = {
  ontime: { label: 'On time', tone: 'ok' }, late: { label: 'Late', tone: 'warn' }, missing: { label: 'Not clocked in', tone: 'bad' },
  noshow: { label: 'No-show', tone: 'bad' }, upcoming: { label: 'Upcoming', tone: undefined }, leave: { label: 'Leave', tone: 'info' },
}

// Week matrix: status per scheduled day. Only Mon and Tue morning have happened.
const WEEK_STATUS = {
  'Jay Das-0': 'late', 'Kai Chen-1': 'late', 'Sara Ali-1': 'missing', 'Nadia Islam-0': 'late',
}
const cellStatus = (name, day, shifts) => {
  if (!shifts.length) return 'off'
  if (WEEK_STATUS[`${name}-${day}`]) return WEEK_STATUS[`${name}-${day}`]
  if (day === 0) return 'ontime'
  if (day === 1 && shifts.includes('M')) return 'ontime'
  return 'upcoming'
}

const dash = <span className="muted">—</span>

export default function Attendance() {
  const [view, setView] = useState('today')
  const [shift, setShift] = useState('All shifts')
  const [synced, setSynced] = useState('2 min ago')
  const [toast, show] = useToast()
  const sf = { 'All shifts': null, Morning: 'M', Evening: 'E', Night: 'N' }[shift]
  const rows = TODAY.filter((r) => !sf || r.shift === sf).map((r, i) => ({ ...r, id: i }))

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Scheduled shifts compared with clock-ins from your staff tracker"
        actions={<>
          <Button size="sm" icon={RefreshCw} onClick={() => { setSynced('just now'); show('Synced with Staff tracker. No new clock-ins.') }}>Sync</Button>
          <Button size="sm" variant="ghost" icon={Download} onClick={() => show(`Attendance exported as CSV · ${view === 'today' ? 'today' : 'week of 16 Nov'}`)}>Export CSV</Button>
        </>} />

      <Alert tone="info" icon={Plug} className="team-alert">
        Connected to <b>Staff tracker</b> · last sync {synced}. EzyDesk doesn't track time itself; clock-in and clock-out come from the tracker.
      </Alert>

      <KpiRow items={[
        { label: 'Scheduled so far today', value: '5', delta: 'Morning + on-call', icon: CalendarClock },
        { label: 'Clocked in', value: '4', delta: '80%', icon: LogIn },
        { label: 'Late', value: '1', delta: 'Kai Chen · 14 min', trend: 'down', icon: Timer },
        { label: 'Not clocked in', value: '1', delta: 'Sara Ali', trend: 'down', icon: UserX },
      ]} />

      <div className="row wrap between team-toolbar">
        <Segmented size="sm" items={[{ id: 'today', label: 'Today' }, { id: 'week', label: 'This week' }]} value={view} onChange={setView} />
        {view === 'today' && <div className="team-w-160"><Select options={['All shifts', 'Morning', 'Evening', 'Night']} value={shift} onChange={(e) => setShift(e.target.value)} aria-label="Shift" /></div>}
      </div>

      {view === 'today' ? (
        <Panel pad={false}>
          <Table rows={rows} columns={[
            { key: 'name', label: 'Member', render: (r) => <span className="row"><Avatar name={r.name} size={24} />{r.name}</span> },
            { key: 'shift', label: 'Shift', render: (r) => <span className="row"><span className={`team-sw ${SHIFT_TYPES[r.shift].tone}`} />{SHIFT_TYPES[r.shift].name}</span> },
            { key: 'sched', label: 'Scheduled', render: (r) => <span className="ez-mono xs muted">{SHIFT_TYPES[r.shift].hours}</span> },
            { key: 'in', label: 'Clock in', render: (r) => (r.in ? <span className="ez-mono xs">{r.in}</span> : dash) },
            { key: 'out', label: 'Clock out', render: (r) => (r.out ? <span className="ez-mono xs">{r.out}</span> : dash) },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={STATUS[r.status].tone}>{STATUS[r.status].label}{r.late ? ` · ${r.late}m` : ''}</Chip> },
            { key: 'note', label: 'Note', render: (r) => <span className="small muted">{r.note ?? ''}</span> },
          ]} />
        </Panel>
      ) : (
        <Panel pad={false}>
          <div className="ez-table-scroll">
            <table className="ez-table team-att-week">
              <thead><tr><th>Member</th>{WEEK.map((d) => <th key={d.id}>{d.short} <span className="ez-mono">{d.date}</span></th>)}<th className="ez-num">On time</th></tr></thead>
              <tbody>
                {PEOPLE.map((p) => {
                  const cells = SCHEDULE[p.name].map((s, i) => cellStatus(p.name, i, s))
                  const done = cells.filter((c) => ['ontime', 'late', 'missing', 'noshow'].includes(c))
                  const on = done.filter((c) => c === 'ontime').length
                  return (
                    <tr key={p.name}>
                      <td><span className="row"><Avatar name={p.name} size={24} /><span className="truncate">{p.name}</span></span></td>
                      {cells.map((c, i) => (
                        <td key={i}>
                          {c === 'off' ? <span className="muted xs">Off</span>
                            : c === 'upcoming' ? <span className="team-att upcoming" title="Upcoming" />
                              : <span className={`team-att ${STATUS[c].tone}`} title={STATUS[c].label} />}
                        </td>
                      ))}
                      <td className="ez-num">{done.length ? `${on}/${done.length}` : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="row wrap xs muted ez-table-footer team-legend">
            <span className="row"><span className="team-att ok" />On time</span>
            <span className="row"><span className="team-att warn" />Late</span>
            <span className="row"><span className="team-att bad" />Not clocked in / no-show</span>
            <span className="row"><span className="team-att upcoming" />Upcoming</span>
          </div>
        </Panel>
      )}
      {toast}
    </div>
  )
}
