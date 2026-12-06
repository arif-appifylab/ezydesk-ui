// The one demo clock. Every page that shows "now" reads it from here: Tue 17 Nov 2026, 10:40 (GMT+6).
export const DEMO = {
  dateKey: '2026-11-17',
  label: 'Tue 17 Nov 2026',
  short: 'Tue 17 Nov',
  dayIndex: 1,          // Mon 16 Nov = 0
  time: '10:40',
  minutes: 10 * 60 + 40,
  hour: 10 + 40 / 60,
  date: new Date(2026, 10, 17, 10, 40),
}
/** Minutes since midnight → "2h 20m". */
export const span = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`)
/** "14:00" → minutes from the demo "now" (negative when past). */
export const minutesUntil = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m - DEMO.minutes }
