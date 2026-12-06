import { useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, Download, Plug, LogIn, Timer, UserX, Activity, Settings, Check, CircleCheck } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, Segmented, KpiRow, Table, Select, Alert, Modal, Field, Switch, Empty } from '../../components/ui'
import { toast, toastUndo, useStore } from '../settings/toast'
import { DEMO, span } from '../../data/clock'
import { useShifts, usePresence } from '../../data/workspace'
import { statusOf } from '../../designs/d4/status'
import { WEEK, PEOPLE, shiftTypes, shiftsToday, weekStart, addDays, isoOf } from './data'
import {
  attendanceStore, useLeave, useSwaps, useOffers, onLeave, gridFor, useTimesheets, timesheetStore, sheetFacts, patchSheet, fillScheduledTimes,
  useAttendanceSettings, attendanceSettingsStore,
} from './store'
import { downloadText, csv } from './links'

// Clock data comes from the org's staff tracker integration. EzyDesk compares it with the schedule and with
// each person's EzyDesk status (adherence: on shift and available, not Away or offline).
const STATUS = {
  ontime: { label: 'On time', tone: 'ok' }, late: { label: 'Late', tone: 'warn' }, missing: { label: 'Not clocked in', tone: 'bad' },
  noshow: { label: 'No-show', tone: 'bad' }, upcoming: { label: 'Upcoming', tone: undefined }, leave: { label: 'On leave', tone: 'info' }, off: { label: 'Off' },
}
const NOW_STATUS = { online: ['Available', 'ok'], busy: ['Busy', 'ok'], meeting: ['In a meeting', 'ok'], dnd: ['Do not disturb', 'ok'], away: ['Away', 'warn'], offline: ['Offline', 'bad'] }
const adherent = (s) => NOW_STATUS[s]?.[1] === 'ok'
const hm = (m) => (m ? span(m) : '0m')
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const dash = <span className="muted">—</span>

export default function Attendance() {
  const [view, setView] = useState('today')
  const [shift, setShift] = useState('All shifts')
  const [setup, setSetup] = useState(false)
  const [{ synced }, setAtt] = useStore(attendanceStore)
  const settings = useAttendanceSettings()
  const sheets = useTimesheets()
  usePresence() // my status changes the "Now" column
  const shifts = useShifts()
  const leave = useLeave()
  const swaps = useSwaps()
  const offers = useOffers()
  const types = shiftTypes(shifts)
  const today = shiftsToday(shifts)
  const grid = gridFor(0, swaps, undefined, offers)
  const GRACE = settings.grace

  // One row per person scheduled today, in shift order.
  const all = today.flatMap((s) => s.members.map((m) => {
    const away = onLeave(m.name, DEMO.dateKey, leave)
    const t = types[s.id]
    const after = m.clock ? toMin(m.clock) - t.start * 60 : 0
    const late = after > GRACE ? after : 0
    const status = away ? 'leave' : s.state !== 'active' ? 'upcoming' : !m.clock ? 'missing' : late ? 'late' : 'ontime'
    const now = status === 'upcoming' || status === 'leave' ? null : statusOf(m.name)
    return { id: m.name, name: m.name, shift: s.id, in: m.clock ?? null, late, status, now,
      worked: m.clock && s.state === 'active' ? DEMO.minutes - toMin(m.clock) : 0,
      note: away ? `${away.type} leave`
        : late ? (settings.askReason ? (m.reason ? `“${m.reason}”` : 'No reason given') : 'Reason not asked')
          : status === 'ontime' && after > 0 ? `Within ${GRACE} min grace` : '' }
  }))
  const rows = all.filter((r) => shift === 'All shifts' || types[r.shift].name === shift)
  const due = all.filter((r) => ['ontime', 'late', 'missing'].includes(r.status))
  const clocked = due.filter((r) => r.in)
  const late = due.filter((r) => r.status === 'late')
  const missing = due.filter((r) => r.status === 'missing')
  const inAdh = clocked.filter((r) => adherent(r.now))

  // Week: Monday from approved/pending timesheets, Tuesday from today's clock-ins.
  const monday = Object.fromEntries(sheets.map((r) => [r.name, r]))
  const cellStatus = (name, day, codes) => {
    if (!codes.length) return 'off'
    if (onLeave(name, isoOf(addDays(weekStart(0), day)), leave)) return 'leave'
    if (day > DEMO.dayIndex) return 'upcoming'
    if (day === DEMO.dayIndex) return all.find((r) => r.name === name)?.status ?? 'upcoming'
    const r = monday[name]
    if (day === 0 && r) return !r.in ? 'missing' : sheetFacts(r).late > GRACE ? 'late' : 'ontime'
    return 'ontime'
  }
  const weekRows = PEOPLE.map((p) => {
    const cells = grid[p.name].map((s, i) => cellStatus(p.name, i, s))
    const done = cells.filter((c) => ['ontime', 'late', 'missing', 'noshow'].includes(c))
    const mon = monday[p.name] ? sheetFacts(monday[p.name]) : null
    const tue = all.find((r) => r.name === p.name)
    const worked = (mon?.worked ?? 0) + (tue?.worked ?? 0)
    return { name: p.name, cells, on: done.filter((c) => c === 'ontime').length, done: done.length, worked,
      adherence: mon && mon.worked ? Math.round(((mon.scheduled - mon.late - mon.early) / mon.scheduled) * 100) : null }
  })

  const pendingSheets = sheets.filter((r) => r.status === 'pending')
  const approveSheet = (r) => { patchSheet(r.id, { status: 'approved' }); toastUndo(`${r.name}'s timesheet approved`, () => patchSheet(r.id, { status: 'pending' })) }
  const approveAll = () => {
    const before = timesheetStore.get()
    const ready = pendingSheets.filter((r) => r.in)
    timesheetStore.set((xs) => xs.map((x) => (x.status === 'pending' && x.in ? { ...x, status: 'approved' } : x)))
    toastUndo(`${ready.length} timesheets approved${pendingSheets.length > ready.length ? ` · ${pendingSheets.length - ready.length} still need times` : ''}`, () => timesheetStore.set(before))
  }
  const fillTimes = (r) => {
    const before = timesheetStore.get()
    fillScheduledTimes(r.id)
    toastUndo(`${r.name}: scheduled times used for Mon 16 Nov`, () => timesheetStore.set(before))
  }

  const exportCsv = () => {
    if (view === 'today') {
      downloadText(`attendance-${DEMO.dateKey}.csv`, csv([
        ['Member', 'Shift', 'Scheduled', 'Clock in', 'Status', 'Minutes late', 'Status now', 'Note'],
        ...rows.map((r) => [r.name, types[r.shift].name, types[r.shift].hours, r.in ?? '', STATUS[r.status].label, r.late || '', r.now ? NOW_STATUS[r.now]?.[0] : '', r.note]),
      ]))
    } else if (view === 'week') {
      downloadText('attendance-week-2026-11-16.csv', csv([
        ['Member', ...WEEK.map((d) => `${d.short} ${d.date} Nov`), 'On time', 'Hours worked', 'Adherence Mon'],
        ...weekRows.map((r) => [r.name, ...r.cells.map((c) => STATUS[c].label), r.done ? `${r.on}/${r.done}` : '', hm(r.worked), r.adherence == null ? '' : `${r.adherence}%`]),
      ]))
    } else {
      downloadText('timesheets-2026-11-16.csv', csv([
        ['Member', 'Shift', 'Clock in', 'Clock out', 'Worked', 'Late (min)', 'Left early (min)', 'Reason', 'Status'],
        ...sheets.map((r) => { const f = sheetFacts(r); return [r.name, types[r.shift]?.name, r.in ?? '', r.out ?? '', hm(f.worked), f.late || '', f.early || '', r.lateReason ?? r.earlyReason ?? '', r.status] }),
      ]))
    }
    toast('Attendance downloaded as CSV')
  }

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Scheduled shifts compared with clock-ins from your staff tracker and EzyDesk status"
        actions={<>
          <Button size="sm" icon={RefreshCw} onClick={() => { setAtt({ synced: `today ${DEMO.time}` }); toast('Synced with Staff tracker. No new clock-ins.') }}>Sync now</Button>
          <Button size="sm" variant="ghost" icon={Download} onClick={exportCsv}>Export CSV</Button>
          <Button size="sm" variant="ghost" iconOnly icon={Settings} aria-label="Attendance settings" title="Attendance settings" onClick={() => setSetup(true)} />
        </>} />

      <Alert tone="info" icon={Plug} className="team-alert">
        Connected to <Link to="/integrations/connected?app=tracker" className="team-idlink">Staff tracker</Link> · last sync {synced}. Clock-ins and clock-outs come from the tracker; status comes from EzyDesk.
      </Alert>

      <KpiRow items={[
        { label: 'Clocked in', value: `${clocked.length}/${due.length}`, delta: `${all.length - due.length} start later`, icon: LogIn },
        { label: 'Late', value: String(late.length), delta: late.length ? late.map((r) => `${r.name} · ${r.late} min`).join(', ') : `Grace ${GRACE} min`, trend: late.length ? 'down' : undefined, icon: Timer },
        { label: 'Not clocked in', value: String(missing.length), delta: missing.length ? missing.map((r) => r.name).join(', ') : 'Everyone is in', trend: missing.length ? 'down' : undefined, icon: UserX },
        { label: 'Adherence now', value: clocked.length ? `${Math.round((inAdh.length / clocked.length) * 100)}%` : '—', delta: clocked.length - inAdh.length ? `${clocked.length - inAdh.length} away while on shift` : 'Everyone on shift is available', trend: clocked.length - inAdh.length ? 'down' : undefined, icon: Activity },
      ]} />

      <div className="row wrap between team-toolbar">
        <Segmented size="sm" items={[{ id: 'today', label: 'Today' }, { id: 'week', label: 'This week' }, { id: 'sheets', label: 'Timesheets' }]} value={view} onChange={setView} />
        {view === 'today' && <div className="team-w-160"><Select options={['All shifts', ...today.map((s) => types[s.id].name)]} value={shift} onChange={(e) => setShift(e.target.value)} aria-label="Shift" /></div>}
        {view === 'sheets' && <Button size="sm" variant="primary" icon={Check} disabled={!pendingSheets.some((r) => r.in)} onClick={approveAll}>Approve all</Button>}
      </div>

      {view === 'today' && (
        <Panel pad={false}>
          <Table rows={rows} columns={[
            { key: 'name', label: 'Member', render: (r) => <span className="row"><Avatar name={r.name} size={24} />{r.name}</span> },
            { key: 'shift', label: 'Shift', render: (r) => <span className="row"><span className={`team-sw ${types[r.shift].tone}`} />{types[r.shift].name}</span> },
            { key: 'sched', label: 'Scheduled', render: (r) => <span className="ez-mono xs muted">{types[r.shift].hours}</span> },
            { key: 'in', label: 'Clock in', render: (r) => (r.in ? <span className="ez-mono xs">{r.in}</span> : dash) },
            { key: 'out', label: 'Clock out', render: (r) => (r.in ? <span className="xs muted">On shift</span> : dash) },
            { key: 'worked', label: 'Worked', align: 'right', render: (r) => (r.worked ? <span className="ez-mono xs">{hm(r.worked)}</span> : dash) },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={STATUS[r.status].tone}>{STATUS[r.status].label}{r.status === 'late' ? ` · ${r.late}m` : ''}</Chip> },
            { key: 'now', label: 'Now', render: (r) => (r.now && r.in ? <span className={`xs ${adherent(r.now) ? 'muted' : 'warn'}`}>{NOW_STATUS[r.now]?.[0]}</span> : dash) },
            { key: 'note', label: 'Note', render: (r) => <span className="small muted">{r.note}</span> },
          ]} />
        </Panel>
      )}

      {view === 'week' && (
        <Panel pad={false}>
          <div className="ez-table-scroll">
            <table className="ez-table team-att-week">
              <thead><tr><th>Member</th>{WEEK.map((d) => <th key={d.id}>{d.short} <span className="ez-mono">{d.date}</span></th>)}<th className="ez-num">On time</th><th className="ez-num">Worked</th><th className="ez-num">Adherence</th></tr></thead>
              <tbody>
                {weekRows.map((r) => (
                  <tr key={r.name}>
                    <td><span className="row"><Avatar name={r.name} size={24} /><span className="truncate">{r.name}</span></span></td>
                    {r.cells.map((c, i) => (
                      <td key={i}>
                        {c === 'off' ? <span className="muted xs">Off</span>
                          : c === 'leave' ? <span className="xs muted">Leave</span>
                            : c === 'upcoming' ? <span className="team-att upcoming" title="Upcoming" />
                              : <span className={`team-att ${STATUS[c].tone}`} title={STATUS[c].label} />}
                      </td>
                    ))}
                    <td className="ez-num">{r.done ? `${r.on}/${r.done}` : '—'}</td>
                    <td className="ez-num">{r.worked ? hm(r.worked) : '—'}</td>
                    <td className="ez-num">{r.adherence == null ? '—' : `${r.adherence}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row wrap xs muted ez-table-footer team-legend">
            <span className="row"><span className="team-att ok" />On time</span>
            <span className="row"><span className="team-att warn" />Late</span>
            <span className="row"><span className="team-att bad" />Not clocked in / no-show</span>
            <span className="row"><span className="team-att upcoming" />Upcoming</span>
            <span>Worked: Monday plus today so far. Adherence: share of Monday's scheduled time worked, after late starts and early leaves.</span>
          </div>
        </Panel>
      )}

      {view === 'sheets' && (
        <Panel pad={false} title="Timesheets · Mon 16 Nov" actions={<span className="ez-meta">{pendingSheets.length ? `${pendingSheets.length} to approve` : 'All approved'}</span>}>
          {sheets.length === 0 ? <Empty icon={CircleCheck} title="No timesheets">Clock-ins from the staff tracker show here after each shift.</Empty> : (
            <Table rows={sheets} columns={[
              { key: 'name', label: 'Member', render: (r) => <span className="row"><Avatar name={r.name} size={24} />{r.name}</span> },
              { key: 'shift', label: 'Shift', render: (r) => <span className="row"><span className={`team-sw ${types[r.shift]?.tone}`} />{types[r.shift]?.name}</span> },
              { key: 'in', label: 'In', render: (r) => (r.in ? <span className="ez-mono xs">{r.in}</span> : <Chip tone="bad">Missed</Chip>) },
              { key: 'out', label: 'Out', render: (r) => (r.out ? <span className="ez-mono xs">{r.out}</span> : dash) },
              { key: 'worked', label: 'Worked', align: 'right', render: (r) => (r.in ? <span className="ez-mono xs">{hm(sheetFacts(r).worked)}</span> : dash) },
              { key: 'flags', label: 'Late / early', render: (r) => { const f = sheetFacts(r); return (
                <span className="row wrap">{f.late > GRACE && <Chip tone="warn">Late {f.late}m</Chip>}{f.early > settings.earlyFlag && <Chip tone="warn">Left {f.early}m early</Chip>}{r.imported && <span className="xs muted">Scheduled times used</span>}{!(f.late > GRACE) && !(f.early > settings.earlyFlag) && !r.imported && r.in && <span className="xs muted">On schedule</span>}</span>) } },
              { key: 'reason', label: 'Reason', render: (r) => <span className="small muted">{r.lateReason ?? r.earlyReason ?? ''}</span> },
              { key: 'x', label: '', align: 'right', render: (r) => (r.status === 'approved'
                ? <span className="xs ok row"><Check size={14} strokeWidth={1.8} aria-hidden="true" />Approved</span>
                : !r.in ? <Button size="sm" onClick={() => fillTimes(r)}>Use scheduled times</Button>
                  : <Button size="sm" variant="ghost" onClick={() => approveSheet(r)}>Approve</Button>) },
            ]} />
          )}
        </Panel>
      )}

      <Modal open={setup} onClose={() => setSetup(false)} title="Attendance settings"
        footer={<Button variant="primary" onClick={() => setSetup(false)}>Done</Button>}>
        <div className="stack">
          <Field label="Grace period" hint="Clock-ins within this many minutes of the shift start count as on time.">
            <Select options={['0', '5', '10', '15']} value={String(settings.grace)} onChange={(e) => attendanceSettingsStore.set((s) => ({ ...s, grace: Number(e.target.value) }))} />
          </Field>
          <Field label="Flag leaving early after" hint="Minutes before the shift ends.">
            <Select options={['5', '10', '15', '30']} value={String(settings.earlyFlag)} onChange={(e) => attendanceSettingsStore.set((s) => ({ ...s, earlyFlag: Number(e.target.value) }))} />
          </Field>
          <div className="row">
            <div className="grow">
              <div className="small strong">Ask for a reason when late</div>
              <div className="xs muted">The staff tracker asks at clock-in when someone is past the grace period. The reason shows here and in Who's on now.</div>
            </div>
            <Switch on={settings.askReason} label="Ask for a reason when late" onChange={(v) => attendanceSettingsStore.set((s) => ({ ...s, askReason: v }))} />
          </div>
        </div>
      </Modal>
    </div>
  )
}
