import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../projects/toast'
import { Clock, BellRing, ArrowRight, Phone } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, ListItem, Dot } from '../../components/ui'
import { NOW, SHIFT_TYPES, person } from './data'

const SW = 1.8

const SHIFTS_TODAY = [
  {
    id: 'M', lead: 'Rafi Hasan', min: 3, state: 'active', products: ['Acme CRM', 'Acme Pay'], backlog: '09:00 · 14:00',
    members: [
      { name: 'Rafi Hasan', clock: '08:56' }, { name: 'Arif Sarkar', clock: '08:50' }, { name: 'Lena Kraus', clock: '09:02' },
      { name: 'Kai Chen', clock: '09:14', late: 14 }, { name: 'Sara Ali', clock: null },
    ],
  },
  {
    id: 'E', lead: 'Tanvir Ahmed', min: 2, state: 'next', starts: 'Starts in 2h 20m', products: ['Acme CRM', 'Acme Pay'], backlog: '18:30',
    members: [{ name: 'Tanvir Ahmed' }, { name: 'Jay Das' }],
  },
  {
    id: 'N', lead: 'Mina Roy', min: 1, state: 'later', starts: 'Starts in 10h 20m', products: ['Acme CRM'], backlog: '02:00',
    members: [{ name: 'Mina Roy' }, { name: 'Nadia Islam' }], note: 'Acme Pay has no night cover. The widget shows the off-hours message.',
  },
]

const CHANGES = [
  { time: '14:00', title: 'Evening shift starts', sub: 'Tanvir Ahmed, Jay Das · new chats split with Morning until 17:00', to: 'schedule' },
  { time: '17:00', title: 'Handover: Morning → Evening', sub: 'Rafi Hasan hands over · AI summary ready 16:45', to: 'handover' },
  { time: '22:00', title: 'Handover: Evening → Night', sub: 'Night lead Mina Roy · Acme Pay goes to off-hours', to: 'handover' },
  { time: '09:00', title: 'On-call passes to Lena Kraus', sub: 'Wed 18 Nov · incident alerts follow on-call', to: 'schedule' },
]

// 24h strip: one row per shift type, bars placed by hour; Night wraps past midnight.
function Timeline() {
  const pct = (h) => `${(h / 24) * 100}%`
  const rows = [
    { t: SHIFT_TYPES.M, n: 5, segs: [[9, 17]] },
    { t: SHIFT_TYPES.E, n: 2, segs: [[14, 22]] },
    { t: SHIFT_TYPES.N, n: 2, segs: [[22, 24], [0, 6]] },
    { t: SHIFT_TYPES.O, n: 1, segs: [[0, 24]], label: 'Kai Chen' },
  ]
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
            <div className="team-tl-now" style={{ left: pct(NOW.minutes / 60) }} />
          </div>
        </div>
      ))}
      <div className="xs muted team-tl-foot">Times in GMT+6 (your timezone) · line marks now, <span className="ez-mono">11:40</span></div>
    </div>
  )
}

function ShiftCard({ s, onPing, pinged }) {
  const t = SHIFT_TYPES[s.id]
  const clocked = s.members.filter((m) => m.clock).length
  return (
    <Panel
      title={<span className="row"><span>{t.name}</span><span className="ez-meta ez-mono">{t.hours}</span></span>}
      actions={s.state === 'active'
        ? (clocked >= s.min
          ? <span className="ez-meta"><span className="ez-mono">{clocked}/{s.members.length}</span> clocked in</span>
          : <Chip tone="warn">{clocked}/{s.members.length} clocked in</Chip>)
        : <span className="ez-meta">{s.starts}</span>}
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
        let right
        if (s.state !== 'active') right = <span className="xs muted">Scheduled</span>
        else if (!m.clock) right = pinged[m.name]
          ? <span className="xs muted">Pinged</span>
          : <Button size="sm" icon={BellRing} onClick={() => onPing(m.name)}>Ping</Button>
        else right = <span className={`ez-row__time ${m.late ? 'warn' : ''}`}>{m.late ? `In ${m.clock} · ${m.late}m late` : `In ${m.clock}`}</span>
        return (
          <ListItem key={m.name}
            lead={<Avatar name={m.name} size={24} presence={s.state === 'active' ? (m.clock ? p.status : 'offline') : undefined} />}
            title={<span className="row">{m.name}{s.state === 'active' && !m.clock && <Chip tone="bad">Missing</Chip>}</span>}
            sub={p.role}
            right={right} />
        )
      })}
      {s.note && <div className="xs muted team-card-foot">{s.note}</div>}
    </Panel>
  )
}

export default function OnNow({ go }) {
  const [pinged, setPinged] = useState({})
  const [paged, setPaged] = useState(false)
  const [toast, show] = useToast()
  const navigate = useNavigate()
  return (
    <div>
      <PageHeader title="Who's on now" subtitle="Tue 17 Nov · 11:40 GMT+6 · 3 shifts today across Support, Engineering and Sales" />

      <Panel title="Today, 24 hours" className="team-block-gap"><Timeline /></Panel>

      <div className="grid team-shifts">
        {SHIFTS_TODAY.map((s) => <ShiftCard key={s.id} s={s} pinged={pinged} onPing={(n) => { setPinged((x) => ({ ...x, [n]: true })); show(`${n} pinged in Team chat and on mobile`) }} />)}
      </div>

      <div className="grid g21">
        <Panel title="Upcoming shift changes" pad={false}>
          {CHANGES.map((c) => (
            <ListItem key={c.title} lead={<span className="team-time"><Clock size={14} strokeWidth={SW} aria-hidden="true" />{c.time}</span>}
              title={c.title} sub={c.sub} right={<ArrowRight size={16} strokeWidth={SW} className="muted" aria-hidden="true" />} onClick={() => go(c.to)} />
          ))}
        </Panel>
        <Panel title="On-call now" pad={false}>
          <ListItem lead={<Avatar name="Kai Chen" size={32} presence="online" />} title="Kai Chen" sub="Engineering · until Wed 09:00"
            right={<Button size="sm" icon={Phone} disabled={paged} onClick={() => { setPaged(true); show('Kai Chen paged by push, SMS and Team chat') }}>{paged ? 'Paged' : 'Page'}</Button>} />
          <div className="vela-card__body small stack sm">
            <button className="row team-linkrow" onClick={() => navigate('/incidents/active')}>
              <Dot tone="bad" /><span className="grow truncate">1 open incident · <span className="ez-mono">INC-263</span> Webhook delivery delays</span>
              <ArrowRight size={14} strokeWidth={SW} aria-hidden="true" />
            </button>
            <div className="muted xs">Incident alerts and urgent cards go to the on-call person on the current shift.</div>
          </div>
        </Panel>
      </div>
      {toast}
    </div>
  )
}
