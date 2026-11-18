import './dashboard.css'
import { useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, AlertOctagon, Info, CheckCircle2, ArrowRight } from 'lucide-react'
import { PageHeader, Panel, KpiRow, Segmented, Button, Chip, Table, Tabs, Empty, Avatar, Progress } from '../../../../components/ui'
import { ORG_TOTALS, STAFF_ME } from '../../data'
import { OrgName, StatusChip, BarChart, fmt, useOrgs, STATUS, Health } from '../../admin-kit'
import { toast } from '../../Shell'

/* ---------- data ---------- */
const DAYS = ['4 Nov', '5 Nov', '6 Nov', '7 Nov', '8 Nov', '9 Nov', '10 Nov', '11 Nov', '12 Nov', '13 Nov', '14 Nov', '15 Nov', '16 Nov', '17 Nov']
const CHATS = [19840, 20310, 21020, 20480, 14210, 13650, 20990, 21420, 21880, 22050, 21610, 15020, 14380, 22410]
const AI = [6420, 6810, 7020, 7110, 5030, 4880, 7640, 7920, 8210, 8390, 8120, 5960, 5710, 8930]
const STATUS_COUNTS = { active: 105, trial: 14, 'at-risk': 6, suspended: 2, deletion: 1 }

const WEEKS = ['25 Aug', '1 Sep', '8 Sep', '15 Sep', '22 Sep', '29 Sep', '6 Oct', '13 Oct', '20 Oct', '27 Oct', '3 Nov', '10 Nov']
const SIGNUPS = [3, 5, 4, 6, 4, 7, 5, 6, 8, 5, 6, 7]
const WAU = [3120, 3180, 3240, 3310, 3350, 3420, 3480, 3560, 3640, 3720, 3810, 3940]
const BY_COUNTRY = [['Bangladesh', 31], ['United States', 24], ['United Kingdom', 12], ['India', 11], ['Italy', 7], ['Japan', 6], ['Other (19 countries)', 37]]
const BY_TYPE = [['Ecommerce', 46], ['SaaS', 41], ['SaaS + Ecommerce', 18], ['Agency', 13], ['Services', 10]]
const BY_CHANNEL = [['Website chat', 41], ['WhatsApp', 22], ['Email', 16], ['Messenger', 9], ['Instagram', 7], ['Telegram & SMS', 5]]
const FUNNEL = [['Signed up', 41, 100], ['Connected a channel', 33, 80], ['Invited a teammate', 27, 66], ['First chat answered', 24, 59], ['Became active', 17, 41]]

const ALERTS0 = [
  { id: 'a1', sev: 'bad', title: 'Meta webhook deliveries delayed', detail: 'p95 delivery time 4m 10s for Messenger and Instagram (normal under 5s). 38 organizations affected.', area: 'Channel providers', to: '/channels/meta', when: '18 min ago' },
  { id: 'a2', sev: 'bad', title: '3 new abuse reports against Lopez Partners', detail: 'Recipients reported WhatsApp broadcast messages as spam. Organization is already suspended.', area: 'Security', to: '/security/abuse', when: '5 h ago', org: 'lopez' },
  { id: 'a3', sev: 'warn', title: 'Bazar Mart at 96% of monthly AI actions', detail: '5,120 of 5,300 AI actions used with 13 days left in the cycle. Agents pause at 100%.', area: 'Limits', to: '/limits/usage', when: '1 h ago', org: 'daraz-mart' },
  { id: 'a4', sev: 'warn', title: 'Northwind health score fell to 38', detail: 'Chats down 71% over 30 days, no agent sign-ins for 9 days, AI agent disabled.', area: 'Organizations', to: '/orgs/at-risk', when: '3 h ago', org: 'northwind' },
  { id: 'a5', sev: 'info', title: 'Fjord Apparel deletion runs on 24 Nov', detail: 'Owner requested deletion on 10 Nov. Data export was delivered on 11 Nov.', area: 'Organizations', to: '/orgs/deletion', when: 'Yesterday', org: 'fjord', ack: { by: 'Lina Haque', when: 'Yesterday 16:20' } },
  { id: 'a6', sev: 'info', title: 'Email delivery bounce rate back to normal', detail: 'Bounce rate on the shared sending domain returned to 0.8% after the 12 Nov spike.', area: 'Channel providers', to: '/channels/email', when: '12 Nov', ack: { by: 'Tom Becker', when: '12 Nov 18:05' } },
]
/* acknowledgements live for the tab, shared by Overview and Alerts */
let alerts = ALERTS0
const subs = new Set()
const useAlerts = () => useSyncExternalStore((s) => { subs.add(s); return () => subs.delete(s) }, () => alerts)
const acknowledge = (id) => {
  const t = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  alerts = alerts.map((a) => (a.id === id ? { ...a, ack: { by: STAFF_ME.name, when: `Today ${t}` } } : a)); subs.forEach((s) => s())
}

const SEV = { bad: { icon: AlertOctagon, label: 'Critical' }, warn: { icon: AlertTriangle, label: 'Warning' }, info: { icon: Info, label: 'Info' } }

function AlertRow({ a, compact }) {
  const navigate = useNavigate()
  const I = SEV[a.sev].icon
  return (
    <div className={`adm-dashboard-alert ${a.ack ? 'acked' : ''}`}>
      <span className={`adm-dashboard-sev ${a.sev}`} title={SEV[a.sev].label}><I /></span>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row wrap" style={{ gap: 6 }}><b>{a.title}</b>{!compact && <Chip tone={a.sev}>{SEV[a.sev].label}</Chip>}</div>
        {!compact && <div className="small muted" style={{ marginTop: 2 }}>{a.detail}</div>}
        <div className="xs faint" style={{ marginTop: 3 }}>
          {a.area} · {a.when}{a.ack && <> · Acknowledged by {a.ack.by}, {a.ack.when}</>}
        </div>
        {compact && (
          <div className="row" style={{ marginTop: 8 }}>
            <Button size="sm" onClick={() => { acknowledge(a.id); toast(`Acknowledged: ${a.title}`) }}>Acknowledge</Button>
            <Button size="sm" variant="ghost" onClick={() => navigate(a.to)}>Open</Button>
          </div>
        )}
      </div>
      {!compact && (
        <div className="row" style={{ flex: 'none' }}>
          <Button size="sm" variant="ghost" onClick={() => navigate(a.to)}>Open</Button>
          {a.ack
            ? <span className="row small muted"><CheckCircle2 size={14} />Acknowledged</span>
            : <Button size="sm" onClick={() => { acknowledge(a.id); toast(`Acknowledged: ${a.title}`) }}>Acknowledge</Button>}
        </div>
      )}
    </div>
  )
}

/* ---------- Platform overview ---------- */
function Home() {
  const [metric, setMetric] = useState('chats')
  const [orgs] = useOrgs()
  const list = useAlerts()
  const open = list.filter((a) => !a.ack)
  const series = (metric === 'chats' ? CHATS : AI).map((value, i) => ({ label: DAYS[i], value }))
  const total = Object.values(STATUS_COUNTS).reduce((a, b) => a + b, 0)
  const top = [...orgs].sort((a, b) => b.chats30 - a.chats30).slice(0, 5)
  const newest = [...orgs].sort((a, b) => new Date(b.created) - new Date(a.created)).slice(0, 5)
  return (
    <>
      <PageHeader title="Platform overview" subtitle="Tuesday 17 November · all organizations on EzyDesk"
        actions={<Link className="btn" to="/dashboard/growth">Growth & activity <ArrowRight size={14} /></Link>} />
      <KpiRow items={[
        { label: 'Organizations', value: fmt(ORG_TOTALS.orgs), delta: '+9 this month', trend: 'up' },
        { label: 'Active users (7 days)', value: fmt(ORG_TOTALS.activeUsers), delta: '+3.4% vs last week', trend: 'up' },
        { label: 'Chats today', value: fmt(ORG_TOTALS.chatsToday), delta: '+6.5% vs last Tuesday', trend: 'up' },
        { label: 'AI agent actions today', value: fmt(ORG_TOTALS.aiActionsToday), delta: '+11% vs last Tuesday', trend: 'up' },
        { label: 'Open alerts', value: open.length, delta: `${open.filter((a) => a.sev === 'bad').length} critical` },
      ]} />

      <div className="grid g21" style={{ marginTop: 14 }}>
        <Panel title={metric === 'chats' ? 'Chats per day · last 14 days' : 'AI agent actions per day · last 14 days'}
          actions={<Segmented value={metric} onChange={setMetric} items={[{ id: 'chats', label: 'Chats' }, { id: 'ai', label: 'AI actions' }]} />}>
          <BarChart data={series} height={190} highlightLast />
          <div className="small muted" style={{ marginTop: 10 }}>Weekends dip by about a third. Today so far: <b className="strong">{fmt(series.at(-1).value)}</b>.</div>
        </Panel>
        <Panel title="Organizations by status" actions={<Link className="small muted" to="/orgs/all">All organizations</Link>}>
          <div className="adm-dashboard-stack" role="img" aria-label={Object.entries(STATUS_COUNTS).map(([k, v]) => `${STATUS[k].label} ${v}`).join(', ')}>
            {Object.entries(STATUS_COUNTS).map(([k, v]) => <span key={k} className={`adm-dashboard-s-${k}`} style={{ flexGrow: v }} title={`${STATUS[k].label}: ${v}`} />)}
          </div>
          <div className="adm-dashboard-legend">
            {Object.entries(STATUS_COUNTS).map(([k, v]) => (
              <Link key={k} to={`/orgs/${k === 'active' ? 'all' : k === 'trial' ? 'trials' : k}`} className="adm-dashboard-legend-row">
                <i className={`adm-dashboard-s-${k}`} /><span className="grow">{STATUS[k].label}</span><b>{v}</b><span className="muted small" style={{ width: 38, textAlign: 'right' }}>{Math.round((v / total) * 100)}%</span>
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid g21" style={{ marginTop: 14 }}>
        <Panel title="Top organizations · chats in the last 30 days" pad={false} actions={<Link className="small muted" to="/limits/usage">Usage vs limits</Link>}>
          <Table rows={top} onRowClick={undefined} columns={[
            { key: 'name', label: 'Organization', render: (o) => <Link to={`/orgs/all?org=${o.id}`}><OrgName org={o} sub={o.country} size="sm" /></Link> },
            { key: 'chats30', label: 'Chats', align: 'right', render: (o) => fmt(o.chats30) },
            { key: 'aiActions30', label: 'AI actions', align: 'right', render: (o) => fmt(o.aiActions30) },
            { key: 'seats', label: 'Seats', align: 'right' },
            { key: 'health', label: 'Health', width: 120, render: (o) => <Health value={o.health} /> },
          ]} />
        </Panel>
        <Panel title="Open alerts" pad={false} actions={<Link className="small muted" to="/dashboard/alerts">All alerts</Link>}>
          {open.length === 0 ? <Empty icon={CheckCircle2} title="No open alerts">Everything has been acknowledged.</Empty>
            : <div className="adm-dashboard-alerts compact">{open.slice(0, 4).map((a) => <AlertRow key={a.id} a={a} compact />)}</div>}
        </Panel>
      </div>

      <Panel title="Newest organizations" pad={false} style={{ marginTop: 14 }} actions={<Link className="small muted" to="/orgs/onboarding">Onboarding & setup</Link>}>
        <Table rows={newest} columns={[
          { key: 'name', label: 'Organization', render: (o) => <Link to={`/orgs/all?org=${o.id}`}><OrgName org={o} size="sm" /></Link> },
          { key: 'type', label: 'Type' },
          { key: 'country', label: 'Country' },
          { key: 'owner', label: 'Owner', render: (o) => <span className="row"><Avatar name={o.owner} size={22} />{o.owner}</span> },
          { key: 'status', label: 'Status', render: (o) => <StatusChip status={o.status} /> },
          { key: 'created', label: 'Signed up', align: 'right', render: (o) => <span className="muted adm-kit-nowrap">{o.created}</span> },
        ]} />
      </Panel>
    </>
  )
}

/* ---------- Growth & activity ---------- */
function HBars({ rows, unit = '' }) {
  const max = Math.max(...rows.map((r) => r[1]))
  return (
    <div className="adm-dashboard-hbars">
      {rows.map(([label, v]) => (
        <div key={label} className="adm-dashboard-hbar" title={`${label}: ${v}${unit}`}>
          <span className="truncate">{label}</span>
          <div className="adm-dashboard-hbar-track"><i style={{ width: `${(v / max) * 100}%` }} /></div>
          <b>{v}{unit}</b>
        </div>
      ))}
    </div>
  )
}

function Growth() {
  const [range, setRange] = useState('12w')
  return (
    <>
      <PageHeader title="Growth & activity" subtitle="How the platform is growing and how organizations use it"
        actions={<Segmented value={range} onChange={setRange} items={[{ id: '4w', label: '4 weeks' }, { id: '12w', label: '12 weeks' }]} />} />
      <KpiRow items={[
        { label: 'New organizations (30 days)', value: '24', delta: '+4 vs previous 30 days', trend: 'up' },
        { label: 'Trial to active', value: '42%', delta: '+3 pts', trend: 'up' },
        { label: 'Left the platform (30 days)', value: '2', delta: 'Same as previous', },
        { label: 'Weekly active users', value: fmt(3940), delta: '+26% in 12 weeks', trend: 'up' },
        { label: 'Median time to first chat', value: '1.6 days', delta: '-0.4 days', trend: 'up' },
      ]} />
      <div className="grid g2" style={{ marginTop: 14 }}>
        <Panel title="New organizations per week">
          <BarChart data={SIGNUPS.slice(range === '4w' ? -4 : 0).map((value, i, arr) => ({ label: WEEKS.slice(-arr.length)[i], value }))} height={180} />
        </Panel>
        <Panel title="Weekly active users">
          <BarChart data={WAU.slice(range === '4w' ? -4 : 0).map((value, i, arr) => ({ label: WEEKS.slice(-arr.length)[i], value }))} height={180} />
        </Panel>
      </div>
      <div className="grid g3" style={{ marginTop: 14 }}>
        <Panel title="Organizations by country"><HBars rows={BY_COUNTRY} /></Panel>
        <Panel title="Organizations by type"><HBars rows={BY_TYPE} /></Panel>
        <Panel title="Chats by channel · 30 days"><HBars rows={BY_CHANNEL} unit="%" /></Panel>
      </div>
      <Panel title="Activation of organizations that signed up in the last 90 days" style={{ marginTop: 14 }}>
        <div className="adm-dashboard-funnel">
          {FUNNEL.map(([label, n, pct]) => (
            <div key={label} className="adm-dashboard-funnel-step">
              <div className="row between small"><span>{label}</span><span className="muted">{pct}%</span></div>
              <div className="adm-dashboard-funnel-bar"><i style={{ width: `${pct}%` }} /></div>
              <b>{n}</b>
            </div>
          ))}
        </div>
      </Panel>
    </>
  )
}

/* ---------- Alerts ---------- */
function Alerts() {
  const list = useAlerts()
  const [tab, setTab] = useState('open')
  const rows = list.filter((a) => (tab === 'open' ? !a.ack : tab === 'ack' ? a.ack : true))
  const openCount = list.filter((a) => !a.ack).length
  return (
    <>
      <PageHeader title="Alerts" subtitle="Platform signals that need a person: provider incidents, limits, abuse and at-risk organizations"
        actions={openCount > 0 && <Button onClick={() => { list.filter((a) => !a.ack).forEach((a) => acknowledge(a.id)); toast(`${openCount} alerts acknowledged`) }}>Acknowledge all</Button>} />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'open', label: 'Open' }, { id: 'ack', label: 'Acknowledged' }, { id: 'all', label: 'All' }]} />
      <Panel pad={false} style={{ marginTop: 12 }}>
        {rows.length === 0 ? <Empty icon={CheckCircle2} title="Nothing open">New alerts appear here and on the overview.</Empty>
          : <div className="adm-dashboard-alerts">{rows.map((a) => <AlertRow key={a.id} a={a} />)}</div>}
      </Panel>
      <p className="small muted" style={{ marginTop: 10 }}>Alerts also go to the #platform-alerts channel in Team chat. Acknowledging records your name in the audit log.</p>
    </>
  )
}

export default function Page({ page }) {
  if (page === 'growth') return <Growth />
  if (page === 'alerts') return <Alerts />
  return <Home />
}
