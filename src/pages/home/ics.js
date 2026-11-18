// iCalendar (RFC 5545) export for My calendar: task blocks and meetings, built and downloaded in the browser.
// Times are local "floating" times (no TZID), so the file opens at the same clock time the user sees here.
import { SOURCES, calTask, eventsOn } from './calData'

const pad = (n) => String(n).padStart(2, '0')
/** '2026-11-17' + 645 → '20261117T104500' */
const local = (dateKey, min) => `${dateKey.replace(/-/g, '')}T${pad(Math.floor(min / 60))}${pad(min % 60)}00`
const utcStamp = (d = new Date()) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const esc = (s = '') => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** Lines longer than 75 octets are folded: CRLF + one space. */
function fold(line) {
  const bytes = new TextEncoder().encode(line)
  if (bytes.length <= 75) return line
  const out = []
  let cur = '', size = 0
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length
    if (size + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; size = 0 }
    cur += ch; size += n
  }
  out.push(cur)
  return out.join('\r\n ')
}

/** events: [{ uid, date: 'YYYY-MM-DD', start, len (minutes), summary, description, location }] → .ics text */
export function buildIcs(events, name = 'EzyDesk · My calendar') {
  const stamp = utcStamp()
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EzyDesk//My calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(name)}`,
  ]
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@ezydesk.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${local(e.date, e.start)}`,
      `DTEND:${local(e.date, e.start + e.len)}`,
      `SUMMARY:${esc(e.summary)}`,
      ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
      ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
      ...(e.url ? [`URL:${e.url}`] : []),
      `CATEGORIES:${e.category ?? 'EzyDesk'}`,
      'TRANSP:OPAQUE',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** A task block as an iCalendar event. task is a store task (calTask is applied here). */
export function blockEvent(block, task) {
  const t = calTask(task)
  const link = `${window.location.href.split('#')[0]}#${t.href ?? '/home/my-work'}` // the app uses hash routing
  const description = [
    t.href ? `Linked to: ${t.source}` : `Source: ${t.source}`,
    t.note && `Notes: ${t.note}`,
    `Due: ${t.due}`,
    `Open in EzyDesk: ${link}`,
  ].filter(Boolean).join('\n')
  return { uid: `block-${block.uid}`, date: block.date, start: block.start, len: block.len, summary: t.title, description, url: link, category: `EzyDesk task,${SOURCES[t.src].label}` }
}

/** Meetings (not breaks) on a date as iCalendar events. */
export const meetingEvents = (dateKey) => eventsOn(dateKey).filter((e) => e.kind === 'meeting').map((e) => ({
  uid: `meeting-${e.id}-${dateKey}`, date: dateKey, start: e.start, len: e.len, summary: e.title, location: e.where,
  description: [e.who && `With: ${e.who.join(', ')}`, e.where && `Where: ${e.where}`].filter(Boolean).join('\n'), category: 'EzyDesk meeting',
}))

/** Save text as a file (Blob + object URL + a temporary link). */
export function downloadIcs(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
