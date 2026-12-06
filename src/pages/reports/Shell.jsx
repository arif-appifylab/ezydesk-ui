import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Download, CalendarClock, Link2, FileText, FileSpreadsheet, Check, ArrowUpRight, ListChecks, Mail } from 'lucide-react'
import { PageHeader, Button, Segmented, Select, Menu, MenuItem, MenuLabel, MenuSep, Modal, Field, Input, Switch, Checkbox, Empty } from '../../components/ui'
import { downloadText } from '../team/links'
import { DEMO } from '../../data/clock'
import { useProducts, useShifts } from '../../data/workspace'
import { useStore, createStore, toast, toastUndo } from '../settings/toast'
import { appsStore, chatAppsStore } from '../integrations/store'
import { SLACK_CHANNELS, DISCORD_CHANNELS, isPrivateChannel } from '../integrations/data'
import { channelsStore } from '../settings/stores'
import { RANGES, DEFAULT_FILTERS, filterOptions, labels, counts } from './data'

const KEYS = Object.keys(DEFAULT_FILTERS)
/** Report filters live in the URL (?range=30d&product=Acme+Pay…), so Share link and links between reports keep them. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const f = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? DEFAULT_FILTERS[k]]))
  const setF = (fn) => {
    const next = typeof fn === 'function' ? fn(f) : fn
    const p = new URLSearchParams(params)
    KEYS.forEach((k) => { if (next[k] && next[k] !== DEFAULT_FILTERS[k]) p.set(k, next[k]); else p.delete(k) })
    setParams(p, { replace: true })
  }
  return [f, setF]
}
/** The current filters as a query string, to carry them to another report. */
export const filterQuery = (f) => { const p = new URLSearchParams(); KEYS.forEach((k) => { if (f[k] !== DEFAULT_FILTERS[k]) p.set(k, f[k]) }); const s = p.toString(); return s ? `?${s}` : '' }

/** KPI tiles; a tile with `to` links to the list it counts. */
export const Kpis = ({ items }) => (
  <div className="ez-stats ez-kit-stats">
    {items.map((k) => {
      const body = (
        <>
          <div className="ez-stat-cell__label"><span className="truncate">{k.label}</span>{k.to && <ArrowUpRight strokeWidth={1.8} size={14} className="faint" aria-hidden="true" />}</div>
          <div className="ez-stat-cell__value">
            <span className="ez-stat">{k.value}</span>
            {k.delta && <span className={k.trend === 'up' ? 'ez-delta-up' : k.trend === 'down' ? 'ez-delta-bad' : 'ez-meta'}>{k.delta}</span>}
          </div>
        </>
      )
      return k.to ? <Link key={k.label} to={k.to} className="ez-stat-cell rep-stat-link" title={k.title ?? `Open ${k.label.toLowerCase()}`}>{body}</Link> : <div key={k.label} className="ez-stat-cell">{body}</div>
    })}
  </div>
)
/** A table cell or label that opens the record or list it names. */
export const To = ({ to, children }) => <Link to={to} className="rep-link" onClick={(e) => e.stopPropagation()}>{children}</Link>

// Saved schedules, one per report (title → settings). Survives page changes; listed in "Scheduled deliveries",
// where each can be edited or stopped. path + query = the report and the filters it is sent with.
// cols: the CSV columns (CSV format only).
export const schedulesStore = createStore({
  Overview: { freq: 'Weekly', day: 'Mon', time: '09:00', to: 'Arif Sarkar, Rafi Hasan', format: 'PDF', post: 'None', path: '/reports/overview', query: '', by: 'Rafi Hasan' },
  'Team & shifts': { freq: 'Daily', day: 'Mon', time: '17:00', to: 'Rafi Hasan, Tanvir Ahmed', format: 'CSV', post: 'None', path: '/reports/team', query: '?shift=Morning', by: 'Rafi Hasan', cols: ['Date', 'Scheduled', 'On time', 'Handovers sent'] },
})
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const TIMES = ['08:00', '09:00', '12:00', '17:00']
const when = (s) => (s.freq === 'Daily' ? `daily at ${s.time}` : s.freq === 'Weekly' ? `every ${s.day} at ${s.time}` : `on the 1st at ${s.time}`)

// Columns a CSV export can include, per report (Intercom: pick the columns). The first is always the period.
const EXPORT_COLS = {
  Overview: ['Date', 'Chats', 'Median first reply', 'Requests created', 'Requests resolved', 'Product', 'Shift'],
  Chat: ['Date', 'Chats', 'Median first reply', 'Median resolution', 'CSAT', 'Product', 'Shift'],
  Requests: ['Date', 'Created', 'Resolved', 'SLA met', 'Median resolution', 'Product', 'Shift'],
  'Team & shifts': ['Date', 'Scheduled', 'Minimum', 'On time', 'Handovers sent', 'Shift'],
  Channels: ['Date', 'Conversations', 'Median first response', 'Social comments', 'Channel', 'Product'],
  Ecommerce: ['Date', 'Chats with an order', 'Orders after a chat', 'Revenue influenced', 'Store'],
}
const colsOf = (title) => EXPORT_COLS[title] ?? ['Date', 'Count', 'Product', 'Shift']
const isText = (c) => ['Date', 'Product', 'Shift', 'Channel', 'Store'].includes(c)
/** A CSV of the report's series with the chosen columns and the filters shown now. */
function reportCsv(title, f, cols) {
  const L = labels(f)
  const series = Object.fromEntries(cols.filter((c) => !isText(c)).map((c) => [c, counts(f, `x|${title}|${c}`, /time|reply|resolution|response/i.test(c) ? 140 : /SLA|CSAT|On time/.test(c) ? 94 : 60, { noise: 0.15 })]))
  const val = (c, i) => (c === 'Date' ? L[i] : c === 'Product' ? f.product : c === 'Shift' ? f.shift : c === 'Channel' ? f.channel : c === 'Store' ? f.store : series[c][i])
  return [cols.join(','), ...L.map((_, i) => cols.map((c) => `"${String(val(c, i)).replace(/"/g, '""')}"`).join(','))].join('\n')
}
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Page header + filter bar shared by every report. shiftable=false hides the shift filter for data that isn't per shift.
 *  channelable / storeable add the channel and store filters (off by default). fixedProduct shows a chip instead of the product filter.
 *  stores: options for the store filter (connected stores). */
export function ReportShell({ title, subtitle, f, setF, shiftable = true, productable = true, channelable = false, storeable = false, stores = ['All stores'], fixedProduct, primary, children }) {
  useProducts(); useShifts(); useStore(channelsStore)
  const opts = filterOptions()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [schedules, setSchedules] = useStore(schedulesStore)
  const [apps] = useStore(appsStore)
  const [chat] = useStore(chatAppsStore)
  const saved = schedules[title]
  const [sched, setSched] = useState(null) // { title, ...settings } being edited
  const [list, setList] = useState(false)
  const [exp, setExp] = useState(null) // { cols } for the CSV export dialog
  const [share, setShare] = useState(false)
  const [pub, setPub] = useState(false)
  const [copied, setCopied] = useState(false)
  const rangeLabel = RANGES.find((r) => r.id === f.range).label.toLowerCase()
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))
  const on = (id) => !!apps.find((a) => a.id === id)?.connected
  // "Also post to": channels of the connected Slack and Discord apps only.
  const postTo = ['None',
    ...(on('slack') ? SLACK_CHANNELS.filter((c) => !isPrivateChannel(c) || chat.slack.joined.includes(c)).map((c) => `Slack ${c.replace(' (private)', '')}`) : []),
    ...(on('discord') ? DISCORD_CHANNELS.map((c) => `Discord ${c}`) : [])]
  const url = `https://acme.ezydesk.app/r/${slug(title)}-7f3k2${filterQuery(f)}`
  const opt = (list, v) => (list.includes(v) ? list : [...list, v])
  const here = { path: pathname, query: filterQuery(f) }
  const newSchedule = (extra = {}) => setSched({ title, freq: 'Weekly', day: 'Mon', time: '09:00', to: 'Rafi Hasan', format: 'PDF', post: 'None', by: 'Rafi Hasan', ...here, ...extra })
  const editSchedule = (t) => { setList(false); setSched({ title: t, ...schedules[t] }) }
  const stop = (t) => {
    const old = schedules[t]
    setSchedules((s) => { const n = { ...s }; delete n[t]; return n }); setSched(null)
    toastUndo(`${t} is no longer sent`, () => schedulesStore.set((s) => ({ ...s, [t]: old })))
  }
  const saveSchedule = () => {
    const { title: t, ...rest } = sched
    setSchedules((s) => ({ ...s, [t]: rest })); setSched(null)
    toast(`${t} will be sent ${when(rest)}`, { label: 'View all', onClick: () => setList(true) })
  }
  const download = () => { downloadText(`${slug(title)}-${f.range}.csv`, reportCsv(title, f, exp.cols)); toast(`${title} exported as CSV · ${rangeLabel}`); setExp(null) }
  const scheduleList = Object.entries(schedules)
  const filtersText = `${rangeLabel}, ${(fixedProduct ?? f.product).toLowerCase()}, ${shiftable ? f.shift.toLowerCase() : 'all shifts'}${channelable ? `, ${f.channel.toLowerCase()}` : ''}${storeable ? `, ${f.store === 'All stores' ? 'all stores' : f.store}` : ''}`

  const exportMenu = (
    <Menu align="right" width={230} trigger={<Button variant="secondary" icon={Download}>Export</Button>}>
      <MenuLabel>Current filters</MenuLabel>
      <MenuItem icon={FileSpreadsheet} onClick={() => setExp({ cols: colsOf(title) })}>CSV…</MenuItem>
      <MenuItem icon={FileText} onClick={() => toast(`${title} exported as PDF · ${rangeLabel}`)}>PDF</MenuItem>
      <MenuSep />
      <MenuItem icon={Mail} onClick={() => newSchedule({ format: 'CSV', cols: colsOf(title) })}>Email on a schedule…</MenuItem>
    </Menu>
  )
  const scheduleMenu = (
    <Menu align="right" width={240} trigger={<Button variant="ghost" icon={saved ? Check : CalendarClock}>{saved ? `Sent ${when(saved)}` : 'Schedule'}</Button>}>
      <MenuItem icon={CalendarClock} onClick={() => (saved ? editSchedule(title) : newSchedule())}>{saved ? 'Edit this schedule' : 'Schedule this report'}</MenuItem>
      <MenuItem icon={ListChecks} onClick={() => setList(true)}>Scheduled deliveries</MenuItem>
    </Menu>
  )
  const cols = sched?.format === 'CSV' ? (sched.cols ?? colsOf(sched.title)) : null

  return (
    <div className="rep-page">
      <PageHeader title={title} subtitle={subtitle}
        actions={<>
          {scheduleMenu}
          <Button variant="ghost" icon={Link2} onClick={() => { setShare(true); setCopied(false) }}>Share link</Button>
          {exportMenu}
          {primary}
        </>} />

      <div className="rep-filters">
        <Segmented items={RANGES} value={f.range} onChange={set('range')} />
        {storeable && <div className="rep-f-wide"><Select options={opt(stores, f.store)} value={f.store} onChange={set('store')} aria-label="Store" /></div>}
        {fixedProduct ? <span className="small strong">{fixedProduct}</span> : productable
          ? <div className="rep-f"><Select options={opt(opts.products, f.product)} value={f.product} onChange={set('product')} aria-label="Product" /></div>
          : <span className="small muted">All products</span>}
        {channelable && <div className="rep-f"><Select options={opt(opts.channels, f.channel)} value={f.channel} onChange={set('channel')} aria-label="Channel" /></div>}
        {shiftable
          ? <div className="rep-f"><Select options={opt(opts.shifts, f.shift)} value={f.shift} onChange={set('shift')} aria-label="Shift" /></div>
          : <span className="xs muted">Not split by shift</span>}
        <span className="row small rep-compare"><Switch on={f.compare !== 'off'} onChange={(v) => setF((x) => ({ ...x, compare: v ? 'on' : 'off' }))} label="Compare to previous period" /><span>Compare to previous period</span></span>
        <span className="grow" />
        <span className="xs muted rep-updated">Updated <span className="ez-mono">{DEMO.time}</span> · times in <span className="ez-mono">GMT+6</span></span>
      </div>

      {children}

      <Modal open={!!exp} onClose={() => setExp(null)} title={`Export “${title}” as CSV`} width={480}
        footer={<>
          <Button variant="ghost" icon={Mail} style={{ marginRight: 'auto' }} onClick={() => { const c = exp.cols; setExp(null); newSchedule({ format: 'CSV', cols: c }) }}>Email on a schedule</Button>
          <Button onClick={() => setExp(null)}>Cancel</Button>
          <Button variant="primary" icon={Download} disabled={exp?.cols.length < 2} onClick={download}>Download CSV</Button>
        </>}>
        {exp && (
          <div className="stack">
            <Field label="Columns" hint="One row per day (per week for 90 days). The date is always the first column.">
              <div className="rep-cols">
                {colsOf(title).slice(1).map((c) => <label key={c} className="row small"><Checkbox checked={exp.cols.includes(c)} label={c} onChange={(v) => setExp((x) => ({ cols: v ? colsOf(title).filter((y) => x.cols.includes(y) || y === c) : x.cols.filter((y) => y !== c) }))} /><span>{c}</span></label>)}
              </div>
            </Field>
            <div className="xs muted">Uses the filters shown now: {filtersText}.</div>
          </div>
        )}
      </Modal>

      <Modal open={!!sched} onClose={() => setSched(null)} title={`Schedule “${sched?.title}”`}
        footer={<>
          {sched && schedules[sched.title] && <Button variant="ghost" className="danger" style={{ marginRight: 'auto' }} onClick={() => stop(sched.title)}>Stop schedule</Button>}
          <Button onClick={() => setSched(null)}>Cancel</Button>
          <Button variant="primary" disabled={!sched?.to.trim() || (cols && cols.length < 2)} onClick={saveSchedule}>Save schedule</Button>
        </>}>
        {sched && (
          <div className="stack">
            <div className="grid g3">
              <Field label="Frequency"><Select value={sched.freq} onChange={(e) => setSched({ ...sched, freq: e.target.value })} options={['Daily', 'Weekly', 'Monthly']} /></Field>
              {sched.freq === 'Weekly' && <Field label="Day"><Select value={sched.day} onChange={(e) => setSched({ ...sched, day: e.target.value })} options={DAYS} /></Field>}
              {sched.freq === 'Monthly' && <Field label="Day"><Select value="1st of the month" options={['1st of the month']} disabled /></Field>}
              <Field label="Send at"><Select value={sched.time} onChange={(e) => setSched({ ...sched, time: e.target.value })} options={TIMES} /></Field>
            </div>
            <Field label="Recipients" hint="Team members or email addresses."><Input value={sched.to} onChange={(e) => setSched({ ...sched, to: e.target.value })} /></Field>
            <div className="grid g2">
              <Field label="Format"><Select value={sched.format} onChange={(e) => setSched({ ...sched, format: e.target.value })} options={['PDF', 'CSV', 'Link only']} /></Field>
              <Field label="Also post to" hint={postTo.length === 1 ? 'Connect Slack or Discord in Integrations to post there.' : undefined}><Select value={postTo.includes(sched.post) ? sched.post : 'None'} onChange={(e) => setSched({ ...sched, post: e.target.value })} options={postTo} /></Field>
            </div>
            {cols && (
              <Field label="CSV columns" hint="The date is always the first column.">
                <div className="rep-cols">
                  {colsOf(sched.title).slice(1).map((c) => <label key={c} className="row small"><Checkbox checked={cols.includes(c)} label={c} onChange={(v) => setSched((x) => ({ ...x, cols: v ? colsOf(x.title).filter((y) => cols.includes(y) || y === c) : cols.filter((y) => y !== c) }))} /><span>{c}</span></label>)}
                </div>
              </Field>
            )}
            <div className="xs muted">{sched.title === title ? `Uses the filters shown now: ${filtersText}.` : `Uses the filters it was saved with${sched.query ? `: ${decodeURIComponent(sched.query.slice(1)).replace(/\+/g, ' ').replace(/&/g, ', ').replace(/=/g, ' ')}` : ' (defaults)'}.`}</div>
          </div>
        )}
      </Modal>

      <Modal open={list} onClose={() => setList(false)} title="Scheduled deliveries" width={560}
        footer={<>{!saved && <Button variant="ghost" icon={CalendarClock} style={{ marginRight: 'auto' }} onClick={() => { setList(false); newSchedule() }}>Schedule this report</Button>}<Button variant="primary" onClick={() => setList(false)}>Done</Button></>}>
        {scheduleList.length === 0 ? <Empty icon={CalendarClock} title="No scheduled deliveries">Schedule a report to have it emailed on a regular day and time.</Empty> : (
          <div>
            {scheduleList.map(([t, s]) => (
              <div key={t} className="rep-sched-row">
                <CalendarClock strokeWidth={1.8} size={16} className="faint" aria-hidden="true" />
                <div className="grow">
                  <div className="small strong truncate">{t}</div>
                  <div className="xs muted truncate">{s.format} {when(s)} to {s.to}{s.post !== 'None' ? ` · ${s.post}` : ''}</div>
                </div>
                {s.path && s.path !== pathname && <Button size="sm" variant="ghost" onClick={() => { setList(false); navigate(`${s.path}${s.query ?? ''}`) }}>Open report</Button>}
                <Button size="sm" variant="ghost" onClick={() => editSchedule(t)}>Edit</Button>
                <Button size="sm" variant="ghost" className="danger" onClick={() => stop(t)}>Stop</Button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={share} onClose={() => setShare(false)} title="Share link"
        footer={<Button variant="primary" onClick={() => setShare(false)}>Done</Button>}>
        <div className="stack">
          <div className="row">
            <div className="grow"><Input className="ez-mono" readOnly value={url} aria-label="Report link" /></div>
            <Button icon={copied ? Check : Link2} onClick={() => { navigator.clipboard?.writeText(url).catch(() => {}); setCopied(true) }}>{copied ? 'Copied' : 'Copy link'}</Button>
          </div>
          <div className="xs muted">The link keeps the filters shown now. {pub ? 'Anyone with the link can view it without signing in.' : 'Only members who are signed in can open it.'}</div>
          <div className="row small"><span className="grow">Anyone with the link can view (no sign-in)</span><Switch on={pub} onChange={setPub} label="Public link" /></div>
          {pub && <Field label="Public link expires"><Select options={['In 7 days', 'In 30 days', 'Never']} /></Field>}
        </div>
      </Modal>
    </div>
  )
}
