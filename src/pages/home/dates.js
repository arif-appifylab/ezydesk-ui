// Date + time helpers for the time-blocking calendar. Today is Tue 17 Nov 2026, now 10:40.
import { DEMO } from '../../data/clock'

export const TODAY = new Date(DEMO.date.getFullYear(), DEMO.date.getMonth(), DEMO.date.getDate())
export const NOW = DEMO.minutes
export const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const MON = MONTHS.map((m) => m.slice(0, 3))

const pad = (n) => String(n).padStart(2, '0')
export const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const monday = (d) => addDays(d, -((d.getDay() + 6) % 7))
export const sameDay = (a, b) => dkey(a) === dkey(b)
export const isWeekend = (d) => d.getDay() % 6 === 0

export const fmt = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
export const snap = (m) => Math.round(m / 15) * 15
export const ceil15 = (m) => Math.max(15, Math.ceil(m / 15) * 15)
/** 485 -> "8h 05m", 45 -> "45m", 480 -> "8h" */
export const dur = (m) => {
  const hh = Math.floor(m / 60), mm = m % 60
  if (!hh) return `${mm}m`
  return mm ? `${hh}h ${pad(mm)}m` : `${hh}h`
}
