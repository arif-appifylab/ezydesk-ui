import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Clock, BellRing, ArrowRight, Phone, Settings } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, ListItem, Dot, Modal, Switch } from '../../components/ui'
import { toast } from '../settings/toast'
import { DEMO } from '../../data/clock'
import { ME } from '../../data/mock'
import { useShifts, usePresence } from '../../data/workspace'
import { useIncidentState, openIncidents, incidentHref } from '../../data/incidents'
import { postToRoom } from '../../data/chatBridge'
import { shiftTypes, shiftsToday, person, onShift, onCall } from './data'
import { useLeave, onLeave, useAttendanceSettings } from './store'
import { statusOf, useRouting, routingStore } from '../../designs/d4/status'

const SW = 1.8
const firstNames = (list) => list.join(', ')

// 24h strip: one row per shift type, bars placed by hour; Night wraps past midnight.
function Timeline({ types, today }) {
  const pct = (h) => `${(h / 24) * 100}%`
  const count = (c) => today.find((s) => s.id === c)?.members.length ?? 0
  const rows = ['M', 'E', 'N'].filter((c) => types[c]).map((c) => {
    const t = types[c]
    return { t, n: count(c), segs: t.end < t.start ? [[t.start, 24], [0, t.end]] : [[t.start, t.end]] }
  })
  if (types.O) rows.push({ t: types.O, segs: [[0, 24]], label: onCall() ?? 'Nobody' })
  return (
    <div className="team-tl">
      <div className="team-tl-axis">
        <span />
        <div className="team-tl-track">
          {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => <span key={h} style={{ left: pct(h) }}>{String(h).padStart(2, '0')}</span>)}
        </div>
      </div>
      {rows.map((r) => (
        <div key={r.t.id} className="team-tl-row">
          <span className="small">{r.t.name}</span>
          <div className="team-tl-track">
            {r.segs.map(([a, b]) => (
              <div key={a} className={`team-tl-bar ${r.t.tone}`} style={{ left: pct(a), width: pct(b - a) }}>
                {a !== 0 || r.segs.length === 1 ? (r.label ?? `${r.n} people`) : ''}
              </div>
            ))}
            <div className="team-tl-now" style={{ left: pct(DEMO.hour) }} />
          </div>
        </div>
      ))}
      <div className="xs muted team-tl-foot">Times in GMT+6 (your timezone) · line marks now, <span className="ez-mono">{DEMO.time}</span></div>
    </div>
  )
}

function ShiftCard({ s, t, onPing, pinged, leave, askReason }) {
  const working = s.members.filter((m) => !onLeave(m.name, DEMO.dateKey, leave))
  const clocked = working.filter((m) => m.clock).length
  return (
    <Panel
      title={<span className="row"><span>{t.name}</span><span className="ez-meta ez-mono">{t.hours}</span></span>}
      actions={s.state === 'active'
        ? (clocked >= s.min
          ? <span className="ez-meta"><span className="ez-mono">{clocked}/{working.length}</span> clocked in</span>
          : <Chip tone="warn">{clocked}/{working.length} clocked in</Chip>)
        : <span className="ez-meta">{s.starts ?? 'Later today'}</span>}
      pad={false}
    >
      <dl className="ez-facts vela-card__body team-facts">
        <dt>Lead</dt><dd>{s.lead}</dd>
        <dt>Coverage minimum</dt><dd className="ez-mono">{s.min}</dd>
        <dt>New chats</dt><dd>{s.products.join(', ')}</dd>
        <dt>Backlog checks</dt><dd className="ez-mono">{s.backlog}</dd>
      </dl>
      {s.members.map((m) => {
        const p = person(m.name)
        const away = onLeave(m.name, DEMO.dateKey, leave)
        const status = statusOf(m.name)
        const awayOnShift = s.state === 'active' && m.clock && !away && (status === 'away' || status === 'offline')
        let right
        if (away) right = <Chip tone="info">On leave</Chip>
        else if (s.state !== 'active') right = <span className="xs muted">Scheduled</span>
        else if (!m.clock) right = pinged[m.name]
          ? <span className="xs muted">Pinged</span>
          : <Button size="sm" icon={BellRing} onClick={() => onPing(m.name)}>Ping</Button>
        else right = <span className={`ez-row__time ${m.late ? 'warn' : ''}`}>{m.late ? `In ${m.clock} · ${m.late}m late` : `In ${m.clock}`}</span>
        return (
          <ListItem key={m.name}
            lead={<Avatar name={m.name} size={24} presence={s.state === 'active' && !away ? (m.clock ? status : 'offline') : undefined} />}
            title={<span className="row">{m.name}{s.state === 'active' && !m.clock && !away && <Chip tone="bad">Missing</Chip>}{awayOnShift && <Chip tone="warn">Away</Chip>}</span>}
            sub={m.late && askReason ? `${p?.role} · late: “${m.reason ?? 'no reason given'}”` : p?.role}
            right={right} />
        )
      })}
    </Panel>
  )
}

export default function OnNow({ go }) {
  const [pinged, setPinged] = useState({})
  const [paged, setPaged] = useState(false)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const rulesOpen = params.get('rules') === '1'
  const closeRules = () => setParams({}, { replace: true })
  const routing = useRouting()
  const setRule = (k, v, msg) => { routingStore.set((r) => ({ ...r, [k]: v })); toast(msg) }
  const shifts = useShifts()
  const leave = useLeave()
  usePresence() // my status shows on my row
  const { askReason } = useAttendanceSettings()
  const incidents = openIncidents(useIncidentState())
  const types = shiftTypes(shifts)
  const today = shiftsToday(shifts)
  const call = onCall()
  const nextCall = onCall(DEMO.dayIndex + 1)
  const evening = onShift('E')

  const changes = [
    types.E && { time: types.E.hours.slice(0, 5), title: `${types.E.name} shift starts`, sub: `${firstNames(evening)} · new chats split with ${types.M?.name ?? 'Morning'} until ${types.M?.hours.slice(6) ?? '17:00'}`, to: 'schedule' },
    types.M && types.E && { time: types.M.hours.slice(6), title: `Handover: ${types.M.name} → ${types.E.name}`, sub: `${types.M.lead} hands over · AI summary ready 16:45`, to: 'handover' },
    types.E && types.N && { time: types.E.hours.slice(6), title: `Handover: ${types.E.name} → ${types.N.name}`, sub: `Night lead ${types.N.lead} · backlog check ${types.N.backlog[0] ?? '02:00'}`, to: 'handover' },
    nextCall && nextCall !== call && { time: '09:00', title: `On-call passes to ${nextCall}`, sub: 'Wed 18 Nov · incident alerts follow on-call', to: 'schedule' },
  ].filter(Boolean)

  const ping = (name) => {
    setPinged((x) => ({ ...x, [name]: true }))
    toast(`${name} pinged in Team chat`, { label: 'Open chat', onClick: () => navigate(`/messages/chat?dm=${encodeURIComponent(name)}`) })
  }
  const page = () => {
    setPaged(true)
    const inc = incidents[0]
    const link = postToRoom('engineering', { text: `${ME.name} paged ${call} (on-call)${inc ? ` about ${inc.id} ${inc.title}` : ''}. Sent by push and SMS too.` })
    toast(`${call} paged by push, SMS and Team chat`, { label: 'Open Team chat', onClick: () => navigate(link) })
  }

  return (
    <div>
      <PageHeader title="Who's on now" subtitle={`${DEMO.short} · ${DEMO.time} GMT+6 · ${today.length} shifts today`}
        actions={<>
          <Button size="sm" variant="ghost" onClick={() => setParams({ rules: '1' })}>Status rules</Button>
          <Button size="sm" variant="ghost" icon={Settings} onClick={() => navigate('/settings/shifts')}>Edit shifts</Button>
        </>} />

      {/* How status affects assignment (Intercom away mode, Zendesk unified statuses). Read by round robin in My work and the inbox. */}
      <Modal open={rulesOpen} onClose={closeRules} title="Status rules" footer={<Button variant="primary" onClick={closeRules}>Done</Button>}>
        <div className="stack">
          {[
            ['awayStopsAssign', 'Away stops new assignments', 'People who are Away, In a meeting or Do not disturb get no new round-robin conversations or tasks.'],
            ['reassignAtShiftEnd', 'Reassign open conversations', 'When someone goes Away or their shift ends, their open conversations go back to the team.'],
            ['requireReason', 'Ask for a reason when going Away', 'Lunch, Break, Training, Coaching or Admin work. Shown to the team and in attendance.'],
          ].map(([k, label, hint]) => (
            <div key={k} className="row">
              <div className="grow"><div className="small strong">{label}</div><div className="xs muted">{hint}</div></div>
              <Switch on={routing[k]} label={label} onChange={(v) => setRule(k, v, `${label}: ${v ? 'on' : 'off'}`)} />
            </div>
          ))}
          <div className="row">
            <div className="grow"><div className="small strong">Automatic away</div><div className="xs muted">Sets a person to Away after this long without activity, and back to Online when they return.</div></div>
            <select className="vela-input ez-kit-control ez-kit-select select team-rule-select" aria-label="Automatic away" value={String(routing.autoAwayMins)}
              onChange={(e) => setRule('autoAwayMins', Number(e.target.value), Number(e.target.value) ? `Automatic away after ${e.target.value} minutes` : 'Automatic away is off')}>
              {[['0', 'Off'], ['5', 'After 5 minutes'], ['10', 'After 10 minutes'], ['15', 'After 15 minutes'], ['30', 'After 30 minutes']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
      </Modal>

      <Panel title="Today, 24 hours" className="team-block-gap"><Timeline types={types} today={today} /></Panel>

      <div className="grid team-shifts">
        {today.map((s) => <ShiftCard key={s.id} s={s} t={types[s.id]} pinged={pinged} onPing={ping} leave={leave} askReason={askReason} />)}
      </div>

      <div className="grid g21">
        <Panel title="Upcoming shift changes" pad={false}>
          {changes.map((c) => (
            <ListItem key={c.title} lead={<span className="team-time"><Clock size={14} strokeWidth={SW} aria-hidden="true" />{c.time}</span>}
              title={c.title} sub={c.sub} right={<ArrowRight size={16} strokeWidth={SW} className="muted" aria-hidden="true" />} onClick={() => go(c.to)} />
          ))}
        </Panel>
        <Panel title="On-call now" pad={false} actions={<Button size="sm" variant="ghost" onClick={() => navigate('/incidents/on-call')}>Open on-call</Button>}>
          {call
            ? <ListItem lead={<Avatar name={call} size={32} presence={person(call)?.status} />} title={call} sub={`${person(call)?.team} · until Wed 09:00`}
                right={<Button size="sm" icon={Phone} disabled={paged} onClick={page}>{paged ? 'Paged' : 'Page'}</Button>} />
            : <div className="vela-card__body small muted">Nobody is on call today.</div>}
          <div className="vela-card__body small stack sm">
            {incidents.map((i) => (
              <button key={i.id} className="row team-linkrow" onClick={() => navigate(incidentHref(i.id))}>
                <Dot tone="bad" /><span className="grow truncate">Open incident · <span className="ez-mono">{i.id}</span> {i.title}</span>
                <ArrowRight size={14} strokeWidth={SW} aria-hidden="true" />
              </button>
            ))}
            {incidents.length === 0 && <div className="row"><Dot tone="ok" /><span>No open incidents</span></div>}
            <div className="muted xs">Incident alerts and urgent cards go to the on-call person on the current shift.</div>
          </div>
        </Panel>
      </div>
    </div>
  )
}
