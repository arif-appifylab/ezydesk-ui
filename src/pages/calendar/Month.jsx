import { useEffect, useRef, useState } from 'react'
import { X, CheckSquare } from 'lucide-react'
import { Button } from '../../components/ui'
import { CALENDARS, TODAY_DATE, dateOf, sameDay, monthCells, fmtH } from './data'

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MAX = 3 // items listed per cell before "+N more"
const tone = (cal) => CALENDARS.find((c) => c.id === cal)?.tone ?? 'accent'
const order = (a, b) => (a.kind === 'allday' ? -1 : a.start) - (b.kind === 'allday' ? -1 : b.start)

function MonthChip({ e, onOpen }) {
  const t = tone(e.cal)
  if (e.kind === 'allday') {
    return <button className={`cal-mchip allday cal-t-${t}`} title={e.title} onClick={() => onOpen(e.id)}><span className="truncate">{e.title}</span></button>
  }
  if (e.kind === 'task') {
    return (
      <button className={`cal-mchip cal-mtask ${e.done ? 'done' : ''}`} title={`${fmtH(e.start)} ${e.title} · task block`} onClick={() => onOpen(e.id)}>
        <CheckSquare size={12} strokeWidth={1.8} aria-hidden="true" className="cal-mtask-ic" />
        <span className="cal-mtime">{fmtH(e.start)}</span>
        <span className="truncate">{e.title}</span>
      </button>
    )
  }
  return (
    <button className={`cal-mchip cal-t-${t} ${e.kind === 'focus' ? 'focus' : ''} ${e.done ? 'done' : ''}`} title={`${fmtH(e.start)} ${e.title}`} onClick={() => onOpen(e.id)}>
      <span className="cal-mdot" />
      <span className="cal-mtime">{fmtH(e.start)}</span>
      <span className="truncate">{e.title}</span>
    </button>
  )
}

export default function Month({ off, events, onOpen, onPickDay }) {
  const { first, cells } = monthCells(off)
  const rows = cells.length / 7
  const [more, setMore] = useState(null) // index of the cell whose "+N more" popover is open
  const pop = useRef(null)

  useEffect(() => setMore(null), [off])
  useEffect(() => {
    if (more === null) return
    const h = (ev) => { if (!pop.current?.contains(ev.target)) setMore(null) }
    const k = (ev) => ev.key === 'Escape' && setMore(null)
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [more])

  const byDay = (d) => events.filter((e) => sameDay(dateOf(e), d)).sort(order)
  const open = (id) => { setMore(null); onOpen(id) }

  return (
    <div className="cal-month">
      <div className="cal-month-head">{DOW.map((d) => <span key={d} className="xs muted">{d}</span>)}</div>
      <div className="cal-month-grid" style={{ gridTemplateRows: `repeat(${rows}, minmax(var(--cal-mrow, 112px), 1fr))` }}>
        {cells.map((d, i) => {
          const items = byDay(d)
          const out = d.getMonth() !== first.getMonth()
          const today = sameDay(d, TODAY_DATE)
          const shown = items.length > MAX ? items.slice(0, MAX) : items
          const row = Math.floor(i / 7), col = i % 7
          const label = d.getDate() === 1 ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : d.getDate()
          return (
            <div key={d.toISOString()} className={`cal-mcell ${out ? 'out' : ''} ${col >= 5 ? 'weekend' : ''}`}>
              <button className={`cal-mday ${today ? 'today' : ''}`} onClick={() => onPickDay(d)}
                aria-label={`Open week of ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`}>{label}</button>
              {shown.map((e, n) => <span key={e.id} className={n ? 'cal-mextra' : undefined} style={{ display: 'contents' }}><MonthChip e={e} onOpen={open} /></span>)}
              {items.length > MAX && (
                <button className="cal-mmore" onClick={() => setMore(more === i ? null : i)}>+{items.length - MAX} more</button>
              )}
              {items.length > 1 && items.length <= MAX && <button className="cal-mmore cal-mmore-narrow" onClick={() => setMore(more === i ? null : i)}>+{items.length - 1} more</button>}
              {more === i && (
                <div ref={pop} className="popover cal-mpop" role="dialog" aria-label={`Events on ${d.toDateString()}`}
                  style={{ [row >= rows - 2 ? 'bottom' : 'top']: 0, [col >= 5 ? 'right' : 'left']: 0 }}>
                  <div className="cal-mpop-head">
                    <span className="xs muted">{DOW[col]}</span>
                    <span className={`cal-daynum ${today ? 'today' : ''}`}>{d.getDate()}</span>
                    <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Close" className="cal-mpop-x" onClick={() => setMore(null)} />
                  </div>
                  {items.map((e) => <MonthChip key={e.id} e={e} onOpen={open} />)}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
