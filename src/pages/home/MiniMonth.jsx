import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, Panel, cx } from '../../components/ui'
import { meetingDays, OVERDUE_DATES } from './calData'
import { useAllEvents as useEvents } from '../../data/calendarStore'
import { MONTHS, TODAY, addDays, dkey, sameDay } from './dates'

/** Small month picker. range: [from, to] dates highlighted as the visible span. */
export default function MiniMonth({ value, range, onPick }) {
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1))
  const withMeetings = meetingDays(useEvents())
  const lead = (month.getDay() + 6) % 7
  const first = addDays(month, -lead)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i))
  const weeks = cells[35].getMonth() === month.getMonth() ? 6 : 5
  const shift = (n) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1))

  return (
    <Panel className="home-mm" title={`${MONTHS[month.getMonth()]} ${month.getFullYear()}`} actions={<>
      <Button size="sm" variant="ghost" iconOnly icon={ChevronLeft} aria-label="Previous month" onClick={() => shift(-1)} />
      <Button size="sm" variant="ghost" iconOnly icon={ChevronRight} aria-label="Next month" onClick={() => shift(1)} />
    </>}>
      <div className="home-mm-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="home-mm-wd">{d}</span>)}
        {cells.slice(0, weeks * 7).map((d) => {
          const k = dkey(d)
          const out = d.getMonth() !== month.getMonth()
          const inRange = d >= range[0] && d <= range[1]
          return (
            <button key={k} onClick={() => onPick(d)} aria-label={d.toDateString()}
              className={cx('home-mm-day', out && 'out', inRange && 'range', sameDay(d, value) && 'sel', sameDay(d, TODAY) && 'today')}>
              {d.getDate()}
              <span className="home-mm-dots">
                {withMeetings.has(k) && <i />}
                {OVERDUE_DATES.has(k) && <i className="bad" />}
              </span>
            </button>
          )
        })}
      </div>
      <div className="row xs faint home-mm-key">
        <span className="row"><i className="home-mm-dot" />Meetings</span>
        <span className="row"><i className="home-mm-dot bad" />Overdue</span>
      </div>
    </Panel>
  )
}
