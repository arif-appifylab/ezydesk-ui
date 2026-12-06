// Cards sent into the thread from the header: meeting (start now / schedule) and the feedback rating.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Video, CalendarDays, Star } from 'lucide-react'
import { Chip } from '../../components/ui'
import { firstName } from './bits'

const SW = 1.8
export const durLabel = (secs) => (secs < 60 ? `${secs} sec` : `${Math.floor(secs / 60)} min ${secs % 60} sec`)

/** Meeting card. Start now: Live with a Join button, then Ended with the duration. Schedule: an invite. */
export function MeetingCard({ m, t, onEnd }) {
  const mt = m.meeting
  const [, tick] = useState(0)
  useEffect(() => {
    if (mt.state !== 'live') return
    const h = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(h)
  }, [mt.state])
  const live = mt.state === 'live'
  const elapsed = Math.max(0, Math.round((Date.now() - mt.startedAt) / 1000))
  return (
    <div className="ez-thread-card inbox-card">
      <div className="inbox-card-body">
        <div className="row between">
          <span className="row ez-row-title" style={{ gap: 6 }}>{mt.state === 'scheduled' ? <CalendarDays size={16} strokeWidth={SW} className="inbox-icon" aria-hidden="true" /> : <Video size={16} strokeWidth={SW} className="inbox-icon" aria-hidden="true" />}{mt.state === 'scheduled' ? 'Meeting invite' : 'Meeting'}</span>
          {live && <Chip tone="ok">Live</Chip>}
          {mt.state === 'ended' && <Chip>Ended</Chip>}
        </div>
        <div className="ez-meta">
          {mt.state === 'scheduled' ? <><span className="ez-mono">{mt.when}</span> · 30 min · native meeting</>
            : live ? <>With {firstName(t.name)} · <span className="ez-mono">{durLabel(elapsed)}</span></>
              : <>With {firstName(t.name)} · lasted <span className="ez-mono">{durLabel(mt.dur)}</span></>}
        </div>
        {live && (
          <div className="row" style={{ gap: 6, marginTop: 10 }}>
            <Link to={`/meeting/room?with=${encodeURIComponent(t.name)}&title=${encodeURIComponent(`Call with ${t.name}`)}&thread=${t.id}`} target="_blank" rel="noreferrer" className="vela-btn vela-btn--primary vela-btn--sm"><Video strokeWidth={SW} aria-hidden="true" />Join</Link>
            <button type="button" className="vela-btn vela-btn--ghost vela-btn--sm" onClick={onEnd}>End meeting</button>
          </div>
        )}
        {mt.state === 'scheduled' && (
          <div className="row" style={{ gap: 6, marginTop: 10 }}>
            <Link to={`/calendar/week?event=${mt.event}`} className="vela-btn vela-btn--secondary vela-btn--sm"><CalendarDays strokeWidth={SW} aria-hidden="true" />Open in calendar</Link>
          </div>
        )}
      </div>
      <div className="inbox-card-foot">{mt.state === 'scheduled' ? 'Invite sent' : 'Started'} by {m.by} · <span className="ez-mono">{m.at}</span>{mt.state === 'scheduled' ? ' · added to the calendar' : ''}</div>
    </div>
  )
}

/** Feedback request: a 1–5 rating. The customer's answer shows on the card and counts toward CSAT. */
export function RatingCard({ m, t }) {
  const r = m.rating
  return (
    <div className="ez-thread-card inbox-card">
      <div className="inbox-card-body">
        <div className="ez-row-title">How was your experience?</div>
        <div className="row" style={{ gap: 4, marginTop: 8 }} role="img" aria-label={r.score ? `Rated ${r.score} out of 5` : 'Not rated yet'}>
          {[1, 2, 3, 4, 5].map((n) => <Star key={n} strokeWidth={SW} className={r.score && n <= r.score ? 'inbox-star inbox-star--lg on' : 'inbox-star inbox-star--lg'} />)}
        </div>
      </div>
      <div className="inbox-card-foot">
        {r.score ? <>{firstName(t.name).replace(/^t/, 'T')} rated <span className="ez-mono">{r.score}/5</span> · counts toward CSAT</> : <>Feedback requested by {m.by} · <span className="ez-mono">{m.at}</span> · waiting for {firstName(t.name)}</>}
      </div>
    </div>
  )
}
