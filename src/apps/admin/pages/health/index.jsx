import './health.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, RotateCcw, XCircle, Plus, ExternalLink, Power, CheckCircle2, Send } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Textarea, Field, Input, Modal, Drawer, Empty, Progress, Segmented,
} from '../../../../components/ui'
import { ORGS, STAFF_ME, orgById } from '../../data'
import { useToast, OrgTag, Confirm, SelectV, fmt } from '../support/kit'

/* ---------------- services ---------------- */
// 90-day uptime bars, deterministic
const bars = (seed, bad = [], warn = []) => Array.from({ length: 90 }, (_, i) => (bad.includes(i) ? 'bad' : warn.includes(i) ? 'warn' : ((i * 7 + seed) % 97 === 0 ? 'warn' : '')))
const SERVICES = [
  { id: 'api', name: 'Core API', sub: 'api.ezydesk.app', status: 'ok', uptime: '99.99%', p50: 82, p95: 210, bars: bars(3), regions: [['Frankfurt', 'ok', 78], ['Virginia', 'ok', 91], ['Singapore', 'ok', 88]] },
  { id: 'rt', name: 'Realtime', sub: 'Websockets for inbox, presence, typing', status: 'ok', uptime: '99.98%', p50: 34, p95: 120, bars: bars(11, [], [61]), regions: [['Frankfurt', 'ok', 30], ['Virginia', 'ok', 38], ['Singapore', 'ok', 41]] },
  { id: 'cdn', name: 'Widget CDN', sub: 'widget.ezydesk.app', status: 'ok', uptime: '100%', p50: 18, p95: 46, bars: bars(5), regions: [['Global edge', 'ok', 18]] },
  { id: 'mcp', name: 'MCP server', sub: 'mcp.ezydesk.app, AI agent tools', status: 'ok', uptime: '99.95%', p50: 140, p95: 620, bars: bars(17, [], [72, 73]), regions: [['Frankfurt', 'ok', 132], ['Virginia', 'ok', 151]] },
  { id: 'email', name: 'Email sending & inbound', sub: 'Campaigns, notifications, email channel', status: 'ok', uptime: '99.97%', p50: 410, p95: 1900, bars: bars(23), regions: [['Primary provider', 'ok', 410], ['Fallback provider', 'ok', 520]] },
  { id: 'hooks', name: 'Channel webhooks', sub: 'Meta, Telegram, Viber, Twilio inbound', status: 'warn', uptime: '99.81%', p50: 260, p95: 9800, bars: bars(29, [], [88, 89]), note: 'WhatsApp inbound delayed for some numbers since 08:30. Queue draining.', regions: [['Meta (WhatsApp)', 'warn', 8400], ['Meta (Messenger, Instagram)', 'ok', 240], ['Telegram', 'ok', 190], ['Twilio SMS', 'ok', 220]] },
  { id: 'pay', name: 'Payment links', sub: 'Gateway callbacks for org payment links', status: 'ok', uptime: '99.99%', p50: 190, p95: 540, bars: bars(31), regions: [['Stripe', 'ok', 180], ['SSLCommerz', 'ok', 260], ['PayPal', 'ok', 210]] },
  { id: 'jobs', name: 'Background jobs', sub: 'Imports, exports, campaigns, AI jobs', status: 'ok', uptime: '99.96%', p50: 0, p95: 0, bars: bars(37, [], [40]), regions: [['Worker pool A', 'ok', 0], ['Worker pool B', 'ok', 0]] },
]
const sTone = { ok: 'ok', warn: 'warn', bad: 'bad' }
const sLabel = { ok: 'Operational', warn: 'Degraded', bad: 'Outage' }

function Services() {
  const [open, setOpen] = useState(null)
  const [checked, setChecked] = useState('2 min ago')
  const [toast, toastNode] = useToast()
  const cur = SERVICES.find((s) => s.id === open)
  return (
    <>
      <PageHeader title="Services" subtitle={`Health checks every 60 seconds from 3 regions. Last check ${checked}.`}
        actions={<><Link to="/comms/status" className="btn"><ExternalLink />Status page</Link><Button icon={RefreshCw} onClick={() => { setChecked('just now'); toast('All checks re-run: 7 operational, 1 degraded') }}>Run checks</Button></>} />
      <div className="adm-health-banner warn"><Dot tone="warn" /><span className="grow"><b>Channel webhooks degraded.</b> {SERVICES.find((s) => s.id === 'hooks').note}</span><Link to="/health/incidents" className="btn sm">View incident</Link></div>
      <KpiRow items={[
        { label: 'Services operational', value: '7 of 8' },
        { label: 'API uptime, 30 days', value: '99.99%' },
        { label: 'API p95 latency', value: '210 ms', delta: '-12 ms', trend: 'up' },
        { label: 'Error rate, 1 hour', value: '0.04%' },
      ]} />
      <Panel pad={false}>
        {SERVICES.map((s) => (
          <button key={s.id} className="adm-health-svc" onClick={() => setOpen(s.id)}>
            <Dot tone={sTone[s.status]} />
            <div className="adm-health-name"><b>{s.name}</b><small>{s.sub}</small></div>
            <div className="adm-health-bars" aria-label="90 day uptime">{s.bars.map((b, i) => <i key={i} className={b} />)}</div>
            <div className="adm-health-num"><b>{s.uptime}</b><small>90 days</small></div>
            <div className="adm-health-num"><b>{s.p95 ? `${fmt(s.p95)} ms` : 'n/a'}</b><small>p95</small></div>
            <Chip tone={sTone[s.status]}>{sLabel[s.status]}</Chip>
          </button>
        ))}
      </Panel>
      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur?.name}
        footer={<Button icon={RefreshCw} onClick={() => toast(`${cur.name}: check passed from 3 regions`)}>Run check</Button>}>
        {cur && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row"><Chip tone={sTone[cur.status]}>{sLabel[cur.status]}</Chip><span className="muted small">{cur.sub}</span></div>
            {cur.note && <div className="adm-health-banner warn" style={{ margin: 0 }}>{cur.note}</div>}
            <dl className="adm-support-kv">
              <dt>Uptime, 90 days</dt><dd>{cur.uptime}</dd>
              <dt>p50 latency</dt><dd>{cur.p50 ? `${cur.p50} ms` : 'n/a'}</dd>
              <dt>p95 latency</dt><dd>{cur.p95 ? `${fmt(cur.p95)} ms` : 'n/a'}</dd>
            </dl>
            <div><b className="small">By region or provider</b>
              <div className="panel" style={{ marginTop: 6, boxShadow: 'none' }}>
                {cur.regions.map(([n, st, ms]) => <div key={n} className="list-item"><Dot tone={sTone[st]} /><span className="grow">{n}</span><span className="muted small">{ms ? `${fmt(ms)} ms` : ''}</span></div>)}
              </div>
            </div>
          </div>
        )}
      </Drawer>
      {toastNode}
    </>
  )
}

/* ---------------- queues & jobs ---------------- */
const QUEUES = [
  { name: 'channel-inbound', backlog: 1240, running: 48, failed: 3, wait: '9m 40s', rate: '310/s', tone: 'warn' },
  { name: 'campaign-send', backlog: 18200, running: 32, failed: 0, wait: '4s', rate: '1,200/s', tone: 'ok' },
  { name: 'imports', backlog: 2, running: 3, failed: 1, wait: '12s', rate: 'n/a', tone: 'ok' },
  { name: 'ai-jobs', backlog: 86, running: 24, failed: 2, wait: '6s', rate: '40/s', tone: 'ok' },
  { name: 'exports', backlog: 0, running: 1, failed: 0, wait: '0s', rate: 'n/a', tone: 'ok' },
  { name: 'webhooks-out', backlog: 410, running: 16, failed: 27, wait: '22s', rate: '180/s', tone: 'warn' },
]
const JOBS = [
  { id: 'job_8f21', kind: 'Campaign send', name: '"Mega sale week 2" email', org: 'daraz-mart', status: 'running', progress: 58, started: '09:02', detail: '13,240 of 22,800 sent' },
  { id: 'job_8f17', kind: 'Import', name: 'Jira import, 3 projects', org: 'kite', status: 'failed', progress: 41, started: '08:50', detail: 'Stopped at item limit (2,000)' },
  { id: 'job_8f12', kind: 'AI job', name: 'Re-index help center for AI agent', org: 'hoshi', status: 'running', progress: 82, started: '08:41', detail: '412 of 502 articles' },
  { id: 'job_8f0c', kind: 'AI job', name: 'Summarize 30 days of chats', org: 'acme', status: 'failed', progress: 0, started: '08:30', detail: 'Model timeout after 3 attempts' },
  { id: 'job_8ef9', kind: 'Campaign send', name: '"New course" WhatsApp broadcast', org: 'shikho', status: 'queued', progress: 0, started: 'Scheduled 10:00', detail: '6,120 recipients' },
  { id: 'job_8ef1', kind: 'Export', name: 'Workspace export DR-208', org: 'fjord', status: 'done', progress: 100, started: '07:12', detail: '1.8 GB' },
  { id: 'job_8ee4', kind: 'Import', name: 'Contacts CSV, 9,400 rows', org: 'rossi', status: 'done', progress: 100, started: '06:55', detail: '9,388 imported, 12 skipped' },
]
const jTone = { running: 'info', failed: 'bad', queued: undefined, done: 'ok', cancelled: undefined }

function Jobs() {
  const [jobs, setJobs] = useState(JOBS)
  const [filter, setFilter] = useState('all')
  const [cancel, setCancel] = useState(null)
  const [toast, toastNode] = useToast()
  const patch = (id, p) => setJobs((js) => js.map((j) => (j.id === id ? { ...j, ...p } : j)))
  const list = jobs.filter((j) => filter === 'all' || j.status === filter)
  const target = jobs.find((j) => j.id === cancel)
  return (
    <>
      <PageHeader title="Queues & jobs" subtitle="Background work across all organizations"
        actions={<Button icon={RotateCcw} disabled={!jobs.some((j) => j.status === 'failed')} onClick={() => { setJobs(jobs.map((j) => (j.status === 'failed' ? { ...j, status: 'running', progress: Math.max(5, j.progress), detail: 'Retrying' } : j))); toast('All failed jobs re-queued') }}>Retry all failed</Button>} />
      <Panel title="Queues" pad={false}>
        <Table rows={QUEUES.map((q) => ({ ...q, id: q.name }))} columns={[
          { key: 'name', label: 'Queue', render: (q) => <span className="row"><Dot tone={q.tone} /><span className="mono">{q.name}</span></span> },
          { key: 'backlog', label: 'Backlog', align: 'right', render: (q) => <span className={q.tone === 'warn' ? 'strong' : ''}>{fmt(q.backlog)}</span> },
          { key: 'running', label: 'Running', align: 'right' },
          { key: 'failed', label: 'Failed, 1 h', align: 'right', render: (q) => <span style={{ color: q.failed ? 'var(--bad)' : undefined }}>{q.failed}</span> },
          { key: 'wait', label: 'Oldest waiting', align: 'right' },
          { key: 'rate', label: 'Throughput', align: 'right', render: (q) => <span className="muted">{q.rate}</span> },
        ]} />
      </Panel>
      <div style={{ height: 14 }} />
      <Panel pad={false}>
        <div className="adm-support-toolbar"><b className="small grow">Recent jobs</b><Segmented value={filter} onChange={setFilter} items={[{ id: 'all', label: 'All' }, { id: 'running', label: 'Running' }, { id: 'failed', label: 'Failed' }, { id: 'queued', label: 'Queued' }]} /></div>
        {list.length === 0 ? <Empty title="No jobs">Nothing in this state right now.</Empty> : (
          <Table rows={list} columns={[
            { key: 'name', label: 'Job', render: (j) => <div><div className="strong">{j.name}</div><div className="xs muted"><span className="mono">{j.id}</span> · {j.kind}</div></div> },
            { key: 'org', label: 'Organization', render: (j) => <OrgTag id={j.org} /> },
            { key: 'progress', label: 'Progress', width: 200, render: (j) => <div><Progress value={j.progress} tone={j.status === 'failed' ? 'bad' : j.status === 'done' ? 'ok' : undefined} /><div className="xs muted" style={{ marginTop: 4 }}>{j.detail}</div></div> },
            { key: 'started', label: 'Started', render: (j) => <span className="muted">{j.started}</span> },
            { key: 'status', label: 'Status', render: (j) => <Chip tone={jTone[j.status]}>{j.status[0].toUpperCase() + j.status.slice(1)}</Chip> },
            { key: 'a', label: '', align: 'right', render: (j) => (
              j.status === 'failed' ? <Button size="sm" icon={RotateCcw} onClick={() => { patch(j.id, { status: 'running', detail: 'Retrying', progress: Math.max(5, j.progress) }); toast(`${j.id} retried`) }}>Retry</Button>
                : j.status === 'running' || j.status === 'queued' ? <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setCancel(j.id)}>Cancel</Button> : null) },
          ]} />
        )}
      </Panel>
      <Confirm open={!!target} onClose={() => setCancel(null)} danger confirmLabel="Cancel job" title={`Cancel ${target?.name}?`}
        onConfirm={() => { patch(target.id, { status: 'cancelled', detail: `Cancelled by ${STAFF_ME.name}` }); toast(`${target.id} cancelled; ${orgById(target.org).name} admins notified`); setCancel(null) }}>
        <p className="small">Work already done is kept (for campaigns, messages already sent stay sent). The org's admins get a notification.</p>
      </Confirm>
      {toastNode}
    </>
  )
}

/* ---------------- webhooks ---------------- */
const ENDPOINTS = [
  { id: 'wh_1', org: 'acme', url: 'https://hooks.acme.com/ezydesk', events: 'conversation.*, request.*', rate: 99.8, fails: 2, last: '3h ago, 503', status: 'healthy' },
  { id: 'wh_2', org: 'northwind', url: 'https://api.northwind.io/webhooks/support', events: 'request.created', rate: 41.2, fails: 182, last: '2 min ago, timeout', status: 'failing' },
  { id: 'wh_3', org: 'daraz-mart', url: 'https://erp.bazarmart.com.bd/ezy', events: 'order.*, contact.updated', rate: 97.4, fails: 26, last: '18 min ago, 500', status: 'healthy' },
  { id: 'wh_4', org: 'rossi', url: 'https://n8n.rossilabs.it/webhook/ezy', events: 'conversation.closed', rate: 100, fails: 0, last: 'None', status: 'healthy' },
  { id: 'wh_5', org: 'lopez', url: 'https://lopezpartners.mx/hooks', events: 'conversation.*', rate: 0, fails: 0, last: 'Org suspended', status: 'disabled' },
  { id: 'wh_6', org: 'hoshi', url: 'https://hoshi.jp/api/ezydesk-events', events: 'payment_link.paid', rate: 100, fails: 0, last: 'None', status: 'healthy' },
]
const DELIVERIES = [
  { id: 'evt_91a', ep: 'wh_2', event: 'request.created', at: '09:44:12', code: 'Timeout (10s)', attempts: 6 },
  { id: 'evt_919', ep: 'wh_2', event: 'request.created', at: '09:41:03', code: 'Timeout (10s)', attempts: 6 },
  { id: 'evt_90f', ep: 'wh_3', event: 'order.updated', at: '09:26:47', code: 'HTTP 500', attempts: 3 },
  { id: 'evt_8fd', ep: 'wh_2', event: 'request.created', at: '09:20:30', code: 'Timeout (10s)', attempts: 6 },
  { id: 'evt_8e2', ep: 'wh_1', event: 'conversation.assigned', at: '06:41:09', code: 'HTTP 503', attempts: 2 },
]
const epTone = { healthy: 'ok', failing: 'bad', disabled: undefined }

function Webhooks() {
  const [eps, setEps] = useState(ENDPOINTS)
  const [dels, setDels] = useState(DELIVERIES)
  const [open, setOpen] = useState(null)
  const [disable, setDisable] = useState(null)
  const [toast, toastNode] = useToast()
  const cur = eps.find((e) => e.id === open)
  const patch = (id, p) => setEps((es) => es.map((e) => (e.id === id ? { ...e, ...p } : e)))
  const retry = (d) => { setDels((ds) => ds.filter((x) => x.id !== d.id)); toast(`${d.id} redelivered: HTTP 200`) }
  const retryAll = (epId) => { const n = dels.filter((d) => d.ep === epId).length; setDels((ds) => ds.filter((d) => d.ep !== epId)); toast(`${n} failed deliveries queued for retry`) }
  const target = eps.find((e) => e.id === disable)
  return (
    <>
      <PageHeader title="Webhook deliveries" subtitle="Events EzyDesk sends to endpoints that organizations configured" />
      <KpiRow items={[
        { label: 'Deliveries, 24 h', value: '1.42M' },
        { label: 'Success rate', value: '99.6%' },
        { label: 'Failing endpoints', value: eps.filter((e) => e.status === 'failing').length },
        { label: 'Failed, waiting retry', value: dels.length },
      ]} />
      <Panel title="Endpoints" pad={false}>
        <Table onRowClick={(e) => setOpen(e.id)} rows={eps} columns={[
          { key: 'url', label: 'Endpoint', render: (e) => <div style={{ minWidth: 0 }}><div className="mono truncate" style={{ maxWidth: 320 }}>{e.url}</div><div className="xs muted">{e.events}</div></div> },
          { key: 'org', label: 'Organization', render: (e) => <OrgTag id={e.org} /> },
          { key: 'rate', label: 'Success, 24 h', align: 'right', render: (e) => e.status === 'disabled' ? <span className="faint">n/a</span> : <span style={{ color: e.rate < 90 ? 'var(--bad)' : undefined }}>{e.rate}%</span> },
          { key: 'last', label: 'Last failure', render: (e) => <span className="muted">{e.last}</span> },
          { key: 'st', label: 'Status', render: (e) => <Chip tone={epTone[e.status]}>{e.status[0].toUpperCase() + e.status.slice(1)}</Chip> },
        ]} />
      </Panel>
      <div style={{ height: 14 }} />
      <Panel title="Failed deliveries" pad={false}>
        {dels.length === 0 ? <Empty icon={CheckCircle2} title="No failed deliveries">Everything was delivered.</Empty> : (
          <Table rows={dels} columns={[
            { key: 'id', label: 'Event', render: (d) => <div><span className="mono">{d.id}</span><div className="xs muted">{d.event}</div></div> },
            { key: 'ep', label: 'Organization', render: (d) => <OrgTag id={eps.find((e) => e.id === d.ep).org} /> },
            { key: 'at', label: 'Time', render: (d) => <span className="muted">Today {d.at}</span> },
            { key: 'code', label: 'Response', render: (d) => <Chip tone="bad">{d.code}</Chip> },
            { key: 'attempts', label: 'Attempts', align: 'right' },
            { key: 'a', label: '', align: 'right', render: (d) => <Button size="sm" icon={RotateCcw} onClick={() => retry(d)}>Retry</Button> },
          ]} />
        )}
      </Panel>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title="Webhook endpoint"
        footer={cur && <>
          {cur.status === 'disabled'
            ? <Button icon={Power} onClick={() => { patch(cur.id, { status: 'healthy', last: 'None' }); toast('Endpoint re-enabled') }} style={{ marginRight: 'auto' }}>Enable</Button>
            : <Button variant="danger" icon={Power} onClick={() => setDisable(cur.id)} style={{ marginRight: 'auto' }}>Disable endpoint</Button>}
          <Button icon={Send} disabled={cur.status === 'disabled'} onClick={() => toast(`Test ping sent to ${cur.url}: ${cur.status === 'failing' ? 'timeout after 10s' : 'HTTP 200 in 140 ms'}`)}>Send test</Button>
          <Button variant="primary" icon={RotateCcw} disabled={!dels.some((d) => d.ep === cur.id)} onClick={() => retryAll(cur.id)}>Retry failed</Button>
        </>}>
        {cur && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row between"><OrgTag id={cur.org} sub={orgById(cur.org).domain} lg /><Chip tone={epTone[cur.status]}>{cur.status}</Chip></div>
            <dl className="adm-support-kv">
              <dt>URL</dt><dd className="mono" style={{ wordBreak: 'break-all' }}>{cur.url}</dd>
              <dt>Events</dt><dd>{cur.events}</dd>
              <dt>Success, 24 h</dt><dd>{cur.status === 'disabled' ? 'n/a' : `${cur.rate}%`}</dd>
              <dt>Failures, 24 h</dt><dd>{cur.fails}</dd>
              <dt>Retry policy</dt><dd>6 attempts over 2 hours, then auto-disable after 24 h of failures</dd>
            </dl>
            <div><b className="small">Waiting retry ({dels.filter((d) => d.ep === cur.id).length})</b>
              {dels.filter((d) => d.ep === cur.id).map((d) => <div key={d.id} className="row small" style={{ padding: '6px 0', borderBottom: '1px solid var(--line-2)' }}><span className="mono grow">{d.id}</span><span className="muted">{d.at}</span><Chip tone="bad">{d.code}</Chip></div>)}
            </div>
          </div>
        )}
      </Drawer>
      <Confirm open={!!target} onClose={() => setDisable(null)} danger confirmLabel="Disable endpoint" reason
        title={target ? `Disable webhook for ${orgById(target.org).name}?` : ''}
        onConfirm={() => { patch(target.id, { status: 'disabled' }); toast(`Endpoint disabled; ${orgById(target.org).owner} emailed`); setDisable(null) }}>
        <p className="small">Events stop being sent and are not queued. The org sees a notice in Settings, Integrations and can re-enable it after fixing the endpoint.</p>
      </Confirm>
      {toastNode}
    </>
  )
}

/* ---------------- incidents ---------------- */
const INCIDENTS = [
  { id: 'INC-58', title: 'WhatsApp inbound messages delayed', sev: 'minor', status: 'monitoring', started: 'Today 08:30', component: 'Channel webhooks', orgs: ['daraz-mart', 'shikho', 'kite', 'hoshi'], public: true,
    timeline: [
      { at: '09:35', st: 'monitoring', by: 'Tom Becker', text: 'Extra workers added to channel-inbound. Backlog is draining, current delay about 9 minutes.' },
      { at: '08:52', st: 'identified', by: 'Tom Becker', text: 'Meta Cloud API returned rate limit errors for a subset of numbers; retries piled up in our queue.' },
      { at: '08:41', st: 'investigating', by: 'Nadia Karim', text: 'We are looking into delayed WhatsApp messages for some workspaces.' },
    ] },
  { id: 'INC-57', title: 'Help center search returned no results', sev: 'minor', status: 'resolved', started: '12 Nov 14:10', component: 'Core API', orgs: ['acme', 'rossi', 'shikho'], public: true, duration: '38 min',
    timeline: [
      { at: '14:48', st: 'resolved', by: 'Tom Becker', text: 'Search index rebuilt. All help centers return results again.' },
      { at: '14:10', st: 'investigating', by: 'Tom Becker', text: 'Help center search is returning empty results for some workspaces.' },
    ] },
  { id: 'INC-55', title: 'Realtime disconnects in Singapore', sev: 'major', status: 'resolved', started: '3 Nov 02:20', component: 'Realtime', orgs: ['hoshi', 'kite'], public: true, duration: '1 h 12 min',
    timeline: [{ at: '03:32', st: 'resolved', by: 'Nadia Karim', text: 'Load balancer replaced. Connections stable.' }, { at: '02:20', st: 'investigating', by: 'Nadia Karim', text: 'Agents in Asia see the inbox reconnecting.' }] },
]
const incTone = { investigating: 'bad', identified: 'warn', monitoring: 'info', resolved: 'ok' }
const sevTone = { minor: 'warn', major: 'bad', critical: 'bad' }
const cap = (s) => s[0].toUpperCase() + s.slice(1)

function Incidents() {
  const [incs, setIncs] = useState(INCIDENTS)
  const [sel, setSel] = useState('INC-58')
  const [upd, setUpd] = useState({ st: 'monitoring', text: '' })
  const [resolve, setResolve] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ title: '', component: 'Core API', sev: 'minor', orgs: 'All organizations', text: '' })
  const [toast, toastNode] = useToast()
  const cur = incs.find((i) => i.id === sel)
  const patch = (id, fn) => setIncs((xs) => xs.map((i) => (i.id === id ? fn(i) : i)))
  const post = (st, text) => patch(cur.id, (i) => ({ ...i, status: st, timeline: [{ at: 'Just now', st, by: STAFF_ME.name, text }, ...i.timeline] }))

  return (
    <>
      <PageHeader title="Incidents" subtitle="Platform incidents. Public ones are posted to the EzyDesk status page."
        actions={<><Link to="/comms/status" className="btn"><ExternalLink />Status page</Link><Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Declare incident</Button></>} />
      <div className="adm-health-inc">
        <Panel pad={false}>
          {incs.map((i) => (
            <button key={i.id} className={`adm-health-inc-item ${sel === i.id ? 'on' : ''}`} onClick={() => setSel(i.id)}>
              <div className="row between"><span className="xs muted">{i.id} · {i.started}</span><Chip tone={incTone[i.status]}>{cap(i.status)}</Chip></div>
              <div className="strong" style={{ margin: '4px 0' }}>{i.title}</div>
              <div className="xs muted">{i.component} · {i.orgs.length} orgs affected{i.duration ? ` · ${i.duration}` : ''}</div>
            </button>
          ))}
        </Panel>
        {cur && (
          <Panel pad={false}>
            <div className="panel-head" style={{ alignItems: 'flex-start' }}>
              <div><h3 style={{ fontSize: 15 }}>{cur.title}</h3>
                <div className="row small muted" style={{ marginTop: 4, gap: 6 }}><Chip tone={sevTone[cur.sev]}>{cap(cur.sev)}</Chip><Chip tone={incTone[cur.status]}>{cap(cur.status)}</Chip><span>{cur.component} · started {cur.started}</span></div>
              </div>
              {cur.status !== 'resolved' && <Button variant="primary" size="sm" icon={CheckCircle2} onClick={() => setResolve(true)}>Resolve</Button>}
            </div>
            <div className="panel-body stack" style={{ gap: 16 }}>
              <div>
                <b className="small">Affected organizations ({cur.orgs.length})</b>
                <div className="row wrap" style={{ marginTop: 6 }}>{cur.orgs.map((o) => <Chip key={o}>{orgById(o).name}</Chip>)}</div>
                <div className="xs muted" style={{ marginTop: 6 }}>Admins of affected orgs get each update by email and in-app banner.{cur.public && <> Also on <Link to="/comms/status">the status page</Link>.</>}</div>
              </div>
              {cur.status !== 'resolved' && (
                <div className="adm-health-upd">
                  <div className="row" style={{ marginBottom: 8 }}><b className="small grow">Post update</b><SelectV value={upd.st} onChange={(v) => setUpd({ ...upd, st: v })} options={['investigating', 'identified', 'monitoring'].map((s) => ({ value: s, label: cap(s) }))} style={{ width: 'auto' }} /></div>
                  <Textarea value={upd.text} onChange={(e) => setUpd({ ...upd, text: e.target.value })} placeholder="What changed? Customers will read this." style={{ minHeight: 64 }} />
                  <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}><Button size="sm" variant="primary" icon={Send} disabled={!upd.text.trim()} onClick={() => { post(upd.st, upd.text.trim()); setUpd({ ...upd, text: '' }); toast(`Update posted to status page and ${cur.orgs.length} orgs`) }}>Post update</Button></div>
                </div>
              )}
              <div className="adm-health-tl">
                {cur.timeline.map((t, i) => (
                  <div key={i} className="adm-health-tl-item"><span className={`adm-health-tl-dot ${incTone[t.st]}`} />
                    <div><div className="row small" style={{ gap: 6 }}><b>{cap(t.st)}</b><span className="muted">{t.at} · {t.by}</span></div><div style={{ marginTop: 2 }}>{t.text}</div></div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        )}
      </div>

      <Confirm open={resolve} onClose={() => setResolve(false)} confirmLabel="Resolve incident" title={`Resolve ${cur?.id}?`}
        onConfirm={() => { post('resolved', 'This incident is resolved. Thank you for your patience.'); patch(cur.id, (i) => ({ ...i, duration: 'Just resolved' })); setResolve(false); toast(`${cur.id} resolved; status page updated`) }}>
        <p className="small">Posts a final update to the status page and the affected orgs. A post-mortem task is created for the team.</p>
      </Confirm>
      <Modal open={creating} onClose={() => setCreating(false)} title="Declare incident" width={500}
        footer={<><Button onClick={() => setCreating(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim() || !form.text.trim()} onClick={() => {
          const id = `INC-${59 + incs.length - INCIDENTS.length}`
          const orgs = form.orgs === 'All organizations' ? ORGS.filter((o) => o.status !== 'suspended').map((o) => o.id) : [form.orgs]
          setIncs([{ id, title: form.title.trim(), sev: form.sev, status: 'investigating', started: 'Just now', component: form.component, orgs, public: true, timeline: [{ at: 'Just now', st: 'investigating', by: STAFF_ME.name, text: form.text.trim() }] }, ...incs])
          setSel(id); setCreating(false); setForm({ title: '', component: 'Core API', sev: 'minor', orgs: 'All organizations', text: '' }); toast(`${id} declared and posted to the status page`)
        }}>Declare and post</Button></>}>
        <div className="stack">
          <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Short, customer-facing" /></Field>
          <div className="grid g2">
            <Field label="Component"><SelectV value={form.component} onChange={(v) => setForm({ ...form, component: v })} options={SERVICES.map((s) => s.name)} /></Field>
            <Field label="Severity"><SelectV value={form.sev} onChange={(v) => setForm({ ...form, sev: v })} options={[{ value: 'minor', label: 'Minor' }, { value: 'major', label: 'Major' }, { value: 'critical', label: 'Critical' }]} /></Field>
          </div>
          <Field label="Affected"><SelectV value={form.orgs} onChange={(v) => setForm({ ...form, orgs: v })} options={[{ value: 'All organizations', label: 'All organizations' }, ...ORGS.map((o) => ({ value: o.id, label: o.name }))]} /></Field>
          <Field label="First update"><Textarea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="We are investigating…" style={{ minHeight: 70 }} /></Field>
        </div>
      </Modal>
      {toastNode}
    </>
  )
}

export default function HealthPage({ page }) {
  if (page === 'jobs') return <Jobs />
  if (page === 'webhooks') return <Webhooks />
  if (page === 'incidents') return <Incidents />
  return <Services />
}
