import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, ChevronLeft, ChevronRight, Clock, Video, Globe, CalendarDays, CircleCheck, Users, Bell, X, Check,
} from 'lucide-react'
import { Avatar, AvatarStack, Button, Field, Input, Textarea, Select, Segmented, cx } from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import './booking.css'

const TODAY = new Date(2026, 10, 17)
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const EVENTS = [
  { id: 'demo', name: 'Product demo', mins: 45, desc: 'A walkthrough of Acme CRM or Acme Pay for your team, with time for questions.', hosts: ['Sara Ali', 'Arif Sarkar'] },
  { id: 'onboarding', name: 'Onboarding call', mins: 30, desc: 'Set up your workspace with our team after you sign up.', hosts: ['Rafi Hasan', 'Tanvir Ahmed'] },
  { id: 'support', name: 'Support call', mins: 20, desc: 'Talk through an issue with a support agent.', hosts: ['Rafi Hasan', 'Tanvir Ahmed', 'Omar Faruk'] },
]

const ZONES = [
  { label: 'Asia/Kolkata (GMT+5:30)', off: 330 },
  { label: 'Europe/Rome (GMT+1)', off: 60 },
  { label: 'Europe/London (GMT+0)', off: 0 },
  { label: 'Asia/Dubai (GMT+4)', off: 240 },
]

// Host availability in UTC minutes (Morning + Evening shifts overlap, 06:00–13:15 UTC)
const BASE_UTC = [360, 405, 450, 495, 570, 615, 660, 705, 750]
const BOOKED_DAYS = ['2026-11-24', '2026-12-08']

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const isAvailable = (d) => d > TODAY && d.getDay() !== 0 && d.getDay() !== 6 && !BOOKED_DAYS.includes(key(d)) && d < new Date(2027, 0, 1)
const fmtDay = (d) => `${DOW[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`
function fmtTime(min, h24) {
  const m = ((min % 1440) + 1440) % 1440
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0')
  if (h24) return `${String(h).padStart(2, '0')}:${mm}`
  return `${h % 12 || 12}:${mm} ${h < 12 ? 'am' : 'pm'}`
}

// Who is booking. From the client portal (?from=portal) it is a signed-in client, otherwise a website visitor.
const VISITOR = { name: 'Priya Mehta', email: 'priya@kitehq.com', zone: 0 }
const CLIENT = { name: 'Marco Rossi', email: 'marco@rossilabs.it', zone: 1 }
const portalUrl = () => new URL('portal.html#/meetings', window.location.href.split('#')[0]).href

export default function Page() {
  const [params] = useSearchParams()
  const fromPortal = params.get('from') === 'portal'
  const who = fromPortal ? CLIENT : VISITOR
  const [eventId, setEventId] = useState('demo')
  const [step, setStep] = useState(fromPortal ? 'types' : 'pick') // types | pick | form | done | cancel | cancelled
  const [month, setMonth] = useState({ y: 2026, m: 10 })
  const [date, setDate] = useState(new Date(2026, 10, 19))
  const [time, setTime] = useState(null)
  const [zone, setZone] = useState(ZONES[who.zone])
  const [h24, setH24] = useState(false)
  const [form, setForm] = useState({ name: who.name, email: who.email, product: 'Acme CRM', size: '11–50', notes: '' })
  const [guests, setGuests] = useState(null) // null = hidden, string = shown
  const [added, setAdded] = useState([])
  const [resched, setResched] = useState(null)
  const ev = EVENTS.find((e) => e.id === eventId)
  const host = ev.id === 'demo' ? (form.product === 'Acme Pay' ? 'Arif Sarkar' : 'Sara Ali') : ev.hosts[0]
  const when = time != null ? `${fmtDay(date)} · ${fmtTime(time + zone.off, h24)}–${fmtTime(time + zone.off + ev.mins, h24)}` : ''

  const slots = useMemo(() => {
    if (!date) return []
    const seed = date.getDate() + date.getMonth()
    return BASE_UTC.filter((_, i) => (seed + i * 3) % 5 !== 0)
  }, [date])

  const pickTime = (t) => { setTime(t); setStep(resched ? 'done' : 'form') }

  if (step === 'types') {
    return (
      <Shell fromPortal={fromPortal}>
        <div className="booking-types">
          <div className="booking-org"><span className="booking-logo">A</span><div><h1>Acme</h1><p className="muted">{fromPortal ? `Book a call with the Acme team, ${who.name.split(' ')[0]}` : 'Book a call with our team'}</p></div></div>
          {EVENTS.map((e) => (
            <button key={e.id} className="booking-type" onClick={() => { setEventId(e.id); setTime(null); setStep('pick') }}>
              <div className="grow"><b>{e.name}</b><p className="small muted">{e.desc}</p>
                <div className="row" style={{ marginTop: 8 }}><span className="booking-pill"><Clock size={12} strokeWidth={1.8} /><span className="ez-mono">{e.mins}</span> min</span><span className="booking-pill"><Video size={12} strokeWidth={1.8} />Acme video</span></div></div>
              <ChevronRight size={18} className="faint" strokeWidth={1.8} />
            </button>
          ))}
        </div>
      </Shell>
    )
  }

  if (step === 'done' || step === 'cancel' || step === 'cancelled') {
    return (
      <Shell fromPortal={fromPortal}>
        <div className="booking-card booking-result">
          {step === 'cancelled' ? (
            <>
              <div className="booking-check bad"><X size={22} strokeWidth={1.8} /></div>
              <h2>This meeting is cancelled</h2>
              <p className="muted">{host} has been notified. No further reminders will be sent.</p>
              <Summary ev={ev} when={when} zone={zone} host={host} form={form} struck />
              <Button variant="primary" onClick={() => { setTime(null); setResched(null); setAdded([]); setStep('pick') }}>Book a new time</Button>
            </>
          ) : step === 'cancel' ? (
            <>
              <h2>Cancel this meeting?</h2>
              <Summary ev={ev} when={when} zone={zone} host={host} form={form} />
              <Field label="Reason for cancelling (optional)"><Textarea placeholder="Let the host know why" style={{ minHeight: 70 }} /></Field>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <Button onClick={() => setStep('done')}>Back</Button>
                <Button variant="danger" onClick={() => setStep('cancelled')}>Cancel meeting</Button>
              </div>
            </>
          ) : (
            <>
              <div className="booking-check"><CircleCheck size={22} strokeWidth={1.8} /></div>
              <h2>{resched ? 'Meeting rescheduled' : 'This meeting is scheduled'}</h2>
              <p className="muted">We sent a calendar invite to {form.email}.</p>
              <Summary ev={ev} when={when} zone={zone} host={host} form={form} prev={resched} />
              <div className="booking-join">
                <Video size={16} strokeWidth={1.8} />
                <div className="grow"><b className="small">Acme video meeting</b><div className="xs muted">The link is also in your invite. It opens 10 minutes before the start.</div></div>
                <a className="vela-btn vela-btn--primary vela-btn--sm" href={`#/meeting/room?${new URLSearchParams({ as: 'guest', m: ev.id, ...(fromPortal ? { org: 'rossi' } : {}), host, when: `${when} · ${zone.label.split(' ')[0]}` })}`}><Video strokeWidth={1.8} aria-hidden="true" />Join meeting</a>
              </div>
              <div className="booking-note"><Bell size={14} strokeWidth={1.8} />You will get a reminder by email 1 hour before the call.</div>
              <div className="row wrap" style={{ justifyContent: 'center' }}>
                <span className="small muted">Add to calendar</span>
                {['Google', 'Outlook', 'Apple (.ics)'].map((c) => (
                  <Button key={c} size="sm" icon={added.includes(c) ? Check : undefined} disabled={added.includes(c)} onClick={() => setAdded((a) => [...a, c])}>{added.includes(c) ? (c.startsWith('Apple') ? 'Downloaded' : 'Added') : c}</Button>
                ))}
              </div>
              <div className="divider" style={{ width: '100%' }} />
              <div className="small muted">Need to make a change?{' '}
                <button className="booking-link" onClick={() => { setResched(when); setTime(null); setAdded([]); setStep('pick') }}>Reschedule</button> or{' '}
                <button className="booking-link" onClick={() => setStep('cancel')}>Cancel</button>
              </div>
            </>
          )}
        </div>
      </Shell>
    )
  }

  return (
    <Shell fromPortal={fromPortal}>
      {resched && <div className="booking-banner">Rescheduling {ev.name} · was {resched}. Pick a new time.</div>}
      <div className={cx('booking-card booking-main', step === 'form' && 'is-form')}>
        <aside className="booking-info">
          <button className="booking-back" onClick={() => (step === 'form' ? setStep('pick') : setStep('types'))} aria-label="Back"><ArrowLeft size={16} strokeWidth={1.8} /></button>
          <AvatarStack names={ev.hosts} size={28} />
          <div className="small muted" style={{ marginTop: 10 }}>Acme {ev.id === 'demo' ? 'Sales' : 'Support'}</div>
          <h1>{ev.name}</h1>
          <div className="booking-meta">
            {step === 'form' && <div><CalendarDays size={16} strokeWidth={1.8} /><span className="ez-mono">{when}</span></div>}
            <div><Clock size={16} strokeWidth={1.8} /><span><span className="ez-mono">{ev.mins}</span> min</span></div>
            <div><Video size={16} strokeWidth={1.8} /><span>Acme video meeting · link sent after booking</span></div>
            <div><Globe size={16} strokeWidth={1.8} />
              <select className="booking-zone" value={zone.label} onChange={(e) => setZone(ZONES.find((z) => z.label === e.target.value))}>
                {ZONES.map((z) => <option key={z.label}>{z.label}</option>)}
              </select>
            </div>
          </div>
          <p className="small muted" style={{ marginTop: 14 }}>{ev.desc}</p>
        </aside>

        {step === 'pick' ? (
          <>
            <section className="booking-cal">
              <div className="row between" style={{ marginBottom: 14 }}>
                <b>{MONTHS[month.m]} <span className="muted ez-mono">{month.y}</span></b>
                <div className="row" style={{ gap: 2 }}>
                  <button className="booking-nav" aria-label="Previous month" disabled={month.y === 2026 && month.m === 10}
                    onClick={() => setMonth((x) => ({ y: x.m === 0 ? x.y - 1 : x.y, m: (x.m + 11) % 12 }))}><ChevronLeft size={16} strokeWidth={1.8} /></button>
                  <button className="booking-nav" aria-label="Next month" disabled={month.y === 2026 && month.m === 11}
                    onClick={() => setMonth((x) => ({ y: x.m === 11 ? x.y + 1 : x.y, m: (x.m + 1) % 12 }))}><ChevronRight size={16} strokeWidth={1.8} /></button>
                </div>
              </div>
              <MonthGrid month={month} date={date} onPick={(d) => { setDate(d); setTime(null) }} />
            </section>
            <section className="booking-slots">
              <div className="row between" style={{ marginBottom: 12 }}>
                <b>{date ? fmtDay(date) : 'Pick a date'}</b>
                <Segmented value={h24 ? '24h' : '12h'} onChange={(v) => setH24(v === '24h')} items={['12h', '24h']} />
              </div>
              <div className="booking-slot-list">
                {slots.map((t) => (
                  <button key={t} className={cx('booking-slot', time === t && 'on')} onClick={() => pickTime(t)}>
                    <span className="dot ok" />{fmtTime(t + zone.off, h24)}
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="booking-form">
            <div className="stack">
              <div className="grid g2">
                <Field label="Your name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
                <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              </div>
              {ev.id === 'demo' && (
                <Field label="Which product?" hint={`You will meet ${host} from the ${form.product} team.`}>
                  <div className="row">
                    {PRODUCTS.filter((p) => p.type !== 'ecommerce').map((p) => (
                      <button key={p.id} className={cx('booking-choice', form.product === p.name && 'on')} onClick={() => setForm({ ...form, product: p.name })}>
                        <span className="booking-pdot" style={{ background: p.color }} />{p.name}
                      </button>
                    ))}
                  </div>
                </Field>
              )}
              <Field label="Team size"><Select options={['1–10', '11–50', '51–200', '200+']} value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} /></Field>
              <Field label="What would you like to cover?"><Textarea placeholder="Optional" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
              {guests === null ? (
                <button className="booking-link row" style={{ alignSelf: 'flex-start' }} onClick={() => setGuests('')}><Users size={14} strokeWidth={1.8} />Add guests</button>
              ) : (
                <Field label="Guests" hint="Separate emails with commas. Each guest gets the invite.">
                  <div className="row"><Input placeholder="name@company.com" value={guests} autoFocus onChange={(e) => setGuests(e.target.value)} />
                    <Button variant="ghost" iconOnly icon={X} aria-label="Remove guests" onClick={() => setGuests(null)} /></div>
                </Field>
              )}
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <Button variant="ghost" onClick={() => setStep('pick')}>Back</Button>
                <Button variant="primary" disabled={!form.name.trim() || !form.email.includes('@')} onClick={() => setStep('done')}>Confirm booking</Button>
              </div>
            </div>
          </section>
        )}
      </div>
    </Shell>
  )
}

function Shell({ children, fromPortal }) {
  return (
    <div className="booking">
      {fromPortal && <a className="booking-portal-link" href={portalUrl()}><ArrowLeft size={14} strokeWidth={1.8} />Back to client portal</a>}
      <div className="booking-wrap">{children}</div>
      <div className="booking-foot">book.acme.com</div>
    </div>
  )
}

function MonthGrid({ month, date, onPick }) {
  const first = new Date(month.y, month.m, 1)
  const days = new Date(month.y, month.m + 1, 0).getDate()
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => new Date(month.y, month.m, i + 1))]
  return (
    <div className="booking-grid">
      {DOW.map((d) => <div key={d} className="booking-dow">{d}</div>)}
      {cells.map((d, i) => {
        if (!d) return <div key={`e${i}`} />
        const avail = isAvailable(d)
        const sel = date && key(d) === key(date)
        return (
          <button key={key(d)} disabled={!avail} onClick={() => onPick(d)}
            className={cx('booking-day', avail && 'avail', sel && 'sel', key(d) === key(TODAY) && 'today')}>
            {d.getDate()}
          </button>
        )
      })}
    </div>
  )
}

function Summary({ ev, when, zone, host, form, prev, struck }) {
  return (
    <dl className={cx('booking-sum', struck && 'struck')}>
      <dt>What</dt><dd>{ev.name} between {host} and {form.name}</dd>
      <dt>When</dt><dd>{prev && <s className="muted ez-mono" style={{ display: 'block' }}>{prev}</s>}<span className="ez-mono">{when}</span><span className="muted"> · {zone.label}</span></dd>
      <dt>Who</dt><dd>
        <div className="row"><Avatar name={host} size={20} />{host}<span className="xs muted">Host</span></div>
        <div className="row" style={{ marginTop: 4 }}><Avatar name={form.name || 'Guest'} size={20} />{form.name}<span className="xs muted">{form.email}</span></div>
      </dd>
      <dt>Where</dt><dd>Acme video meeting · link in your invite</dd>
      {ev.id === 'demo' && (<><dt>Product</dt><dd>{form.product} · team of {form.size}</dd></>)}
      {form.notes && (<><dt>Notes</dt><dd>{form.notes}</dd></>)}
    </dl>
  )
}
