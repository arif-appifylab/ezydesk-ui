// "Add to my calendar" fields (date, start, length), shared by the task form and the task panel.
import { Field, Input, cx } from '../../components/ui'
import { nextFreeSlot } from './calData'
import { TODAY_KEY } from '../../data/tasks'
import { NOW, WD, MON, fmt } from './dates'

export const LENGTHS = [15, 30, 45, 60, 90]
const toMin = (s) => { const [hh, mm] = s.split(':').map(Number); return hh * 60 + mm }

/** Default start: the next free 15-minute slot after now today, from 09:00 on other days. */
export const autoStart = (dateKey, len) => nextFreeSlot(dateKey, len, dateKey === TODAY_KEY ? NOW : 9 * 60)
/** slot: { date, start: 'HH:MM' | '', len } → minutes from 00:00 */
export const slotStart = (slot) => (slot.start ? toMin(slot.start) : autoStart(slot.date, slot.len))
/** "Tue 17 Nov 10:45–11:15" */
export function slotLabel(date, start, len) {
  const d = new Date(`${date}T00:00`)
  return `${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${fmt(start)}–${fmt(start + len)}`
}

/** showDate: also ask for the date (when the task has none). */
export function SlotFields({ slot, setSlot, showDate }) {
  const set = (k) => (e) => setSlot((s) => ({ ...s, [k]: k === 'len' ? Number(e.target.value) : e.target.value }))
  return (
    <div className={cx('home-addtask__row', showDate && 'three')}>
      {showDate && (
        <Field label="Date">
          <Input type="date" aria-label="Calendar date" value={slot.date} onChange={set('date')} />
        </Field>
      )}
      <Field label="Start">
        <Input type="time" step={900} aria-label="Start time" value={slot.start || fmt(slotStart(slot))} onChange={set('start')} />
      </Field>
      <Field label="Length">
        <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Length" value={slot.len} onChange={set('len')}>
          {LENGTHS.map((m) => <option key={m} value={m}>{m} min</option>)}
        </select>
      </Field>
    </div>
  )
}
