// System health: services, queues and jobs, webhook deliveries, incidents.
// Component levels and incidents come from the one status store (pages/comms/status-store.js), so Health,
// the EzyDesk status page and Channel providers always agree. Jobs and webhooks live in ./store.js.
import './health.css'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { RefreshCw, RotateCcw, XCircle, Power, CheckCircle2, Send, TriangleAlert, ListChecks, Webhook, CircleCheck } from 'lucide-react'
import { PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Drawer, Empty, Progress, Segmented } from '../../../../components/ui'
import { useStore } from '../../../../pages/settings/toast'
import { DEMO } from '../../../../data/clock'
import { ConfirmModal, OrgLink, useOrgs, fmt } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import { logAudit, findOrg } from '../../store'
import { jobsStore, endpointsStore, deliveriesStore, checksStore } from './store'
import { useStatus, isOpen, levelLabel, levelTone, statusTone, severityTone, sourceLabel, needsPostmortem } from '../comms/status-store'
import { DeclareIncidentDialog, IncidentUpdateDialog, ResolveIncidentDialog, PostmortemDrawer, PostmortemView, cap } from '../comms/status-kit'

const statusLink = <Link to="/comms/status" className="vela-btn vela-btn--secondary">Open status page</Link>

/* ---------------- services ---------------- */
// 90-day uptime bars, deterministic. Day 89 (today) follows the live component level.
const bars = (seed, bad = [], warn = []) => Array.from({ length: 90 }, (_, i) => (bad.includes(i) ? 'bad' : warn.includes(i) ? 'warn' : ((i * 7 + seed) % 97 === 0 ? 'warn' : '')))
// comps: status page components the service follows. Region: [name, component it follows (none = operational), value when operational, text when not].
const SERVICES = [
  { id: 'api', name: 'Core API', sub: 'api.ezydesk.app', comps: ['api'], uptime: '99.99%', p50: 82, p95: 210, bars: bars(3), regions: [['Frankfurt', null, '78 ms'], ['Virginia', null, '91 ms'], ['Singapore', null, '88 ms']] },
  { id: 'rt', name: 'Realtime', sub: 'Websockets for inbox, presence, typing', comps: ['app'], uptime: '99.98%', p50: 34, p95: 120, bars: bars(11, [75], [84]), regions: [['Frankfurt', null, '30 ms'], ['Virginia', null, '38 ms'], ['Singapore', null, '41 ms']] },
  { id: 'cdn', name: 'Widget CDN', sub: 'widget.ezydesk.app', comps: ['widget'], uptime: '99.99%', p50: 18, p95: 46, bars: bars(5, [], [12]), regions: [['Global edge', null, '18 ms']] },
  { id: 'mcp', name: 'MCP server', sub: 'mcp.ezydesk.app, AI agent tools', comps: ['mcp'], uptime: '99.95%', p50: 140, p95: 310, bars: bars(17, [], [72, 73]), regions: [['Frankfurt', null, '132 ms'], ['Virginia', null, '151 ms']] },
  { id: 'email', name: 'Email sending & inbound', sub: 'Campaigns, notifications, email channel', comps: ['email'], uptime: '99.97%', p50: 410, p95: 1900, bars: bars(23, [], [53]), regions: [['Primary provider', null, '410 ms'], ['Fallback provider', null, '520 ms']] },
  { id: 'hooks', name: 'Channel webhooks', sub: 'Meta, Telegram, Viber, Twilio inbound', comps: ['wa', 'social', 'sms'], uptime: '99.81%', p50: 260, p95: 1400, bars: bars(29, [], [40, 61]),
    regions: [['Meta (WhatsApp)', 'wa', '240 ms'], ['Meta (Messenger, Instagram)', 'social', '250 ms', 'Webhooks arrive about 4 min late'], ['Telegram', 'sms', '190 ms'], ['Viber', 'sms', '210 ms'], ['Twilio SMS', 'sms', '220 ms']] },
  { id: 'pay', name: 'Payment links', sub: 'Gateway callbacks for org payment links', comps: ['pay'], uptime: '99.96%', p50: 190, p95: 540, bars: bars(31),
    regions: [['Stripe', null, '180 ms'], ['ShurjoPay', null, '240 ms'], ['SSLCommerz', 'pay', '260 ms', 'IPN callbacks delayed since about 10:00'], ['bKash', null, '230 ms'], ['Nagad (beta)', null, '260 ms']] },
  { id: 'jobs', name: 'Background jobs', sub: 'Imports, exports, campaigns, AI jobs', comps: [], uptime: '99.96%', p50: 0, p95: 0, bars: bars(37, [], [40]), regions: [['Worker pool A', null, ''], ['Worker pool B', null, '']] },
]
const RANK = { operational: 0, maintenance: 1, degraded: 2, partial: 3, major: 4 }
const worst = (levels) => levels.reduce((w, l) => (RANK[l] > RANK[w] ? l : w), 'operational')
const levelOf = (components, id) => components.find((c) => c.id === id)?.level ?? 'operational'

function Services() {
  const { components, incidents } = useStatus()
  const [checks, setChecks] = useStore(checksStore)
  const [open, setOpen] = useState(null)
  const svc = SERVICES.map((s) => ({ ...s, level: worst(s.comps.map((id) => levelOf(components, id))) }))
  const cur = svc.find((s) => s.id === open)
  const okCount = svc.filter((s) => s.level === 'operational').length
  const active = incidents.filter(isOpen)
  const covered = new Set(active.flatMap((i) => i.components))
  const loose = components.filter((c) => c.level !== 'operational' && !covered.has(c.name))
  const runAll = () => {
    setChecks({ all: DEMO.time, byId: {} })
    toast(`Checks finished: ${okCount} of ${svc.length} services operational`)
  }
  const runOne = (s) => {
    setChecks((c) => ({ ...c, byId: { ...c.byId, [s.id]: DEMO.time } }))
    toast(`${s.name}: ${levelLabel(s.level).toLowerCase()} from every region`)
  }
  return (
    <>
      <PageHeader title="Services" subtitle={`Health checks every 60 seconds from 3 regions. Last run at ${checks.all}. Levels match the EzyDesk status page.`}
        actions={<>{statusLink}<Button icon={RefreshCw} onClick={runAll}>Run checks now</Button></>} />
      {active.map((i) => (
        <div key={i.id} className="adm-health-banner warn"><Dot tone={statusTone(i.status)} />
          <span className="grow"><b>{i.id} {i.title}.</b> {cap(i.status)} since {i.updates[0]?.at.replace('Today ', '')}. {i.components.join(', ')}.</span>
          <Link to={`/health/incidents?incident=${i.id}`} className="vela-btn vela-btn--secondary vela-btn--sm">Open incident</Link>
        </div>
      ))}
      {loose.map((c) => (
        <div key={c.id} className="adm-health-banner warn"><Dot tone={levelTone(c.level)} />
          <span className="grow"><b>{c.name}: {levelLabel(c.level).toLowerCase()}.</b> {c.note ?? 'No incident declared.'}</span>
        </div>
      ))}
      <KpiRow items={[
        { label: 'Services operational', value: `${okCount} of ${svc.length}` },
        { label: 'API uptime, 30 days', value: '99.99%' },
        { label: 'API p95 latency', value: '210 ms' },
        { label: 'Error rate, 1 hour', value: '0.04%' },
      ]} />
      <Panel pad={false}>
        {svc.map((s) => (
          <button key={s.id} type="button" className="adm-health-svc" onClick={() => setOpen(s.id)}>
            <Dot tone={levelTone(s.level)} />
            <div className="adm-health-name"><b>{s.name}</b><small>{s.sub}</small></div>
            <div className="adm-health-bars" aria-hidden="true">{s.bars.map((b, i) => <i key={i} className={i === 89 && s.level !== 'operational' ? 'warn' : b} />)}</div>
            <div className="adm-health-num"><b className="ez-mono">{s.uptime}</b><small>90 days</small></div>
            <div className="adm-health-num"><b className="ez-mono">{s.p95 ? `${fmt(s.p95)} ms` : 'n/a'}</b><small>p95</small></div>
            <Chip tone={levelTone(s.level)}>{s.level === 'operational' ? 'Operational' : levelLabel(s.level)}</Chip>
          </button>
        ))}
      </Panel>
      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur?.name}
        footer={cur && <Button icon={RefreshCw} onClick={() => runOne(cur)}>Run check now</Button>}>
        {cur && (
          <div className="stack adm-health-gap">
            <div className="row"><Chip tone={levelTone(cur.level)}>{levelLabel(cur.level)}</Chip><span className="ez-meta">{cur.sub}</span></div>
            {cur.comps.map((id) => components.find((c) => c.id === id)).filter((c) => c && c.level !== 'operational' && c.note).map((c) => <div key={c.id} className="adm-health-banner warn adm-health-flush">{c.note}</div>)}
            <dl className="adm-health-kv">
              <dt>Uptime, 90 days</dt><dd className="ez-mono">{cur.uptime}</dd>
              <dt>p50 latency</dt><dd className="ez-mono">{cur.p50 ? `${cur.p50} ms` : 'n/a'}</dd>
              <dt>p95 latency</dt><dd className="ez-mono">{cur.p95 ? `${fmt(cur.p95)} ms` : 'n/a'}</dd>
              <dt>Last check</dt><dd className="ez-mono">{checks.byId[cur.id] ?? checks.all}</dd>
              {cur.comps.length > 0 && <><dt>Status page</dt><dd>{cur.comps.map((id) => components.find((c) => c.id === id)?.name).filter(Boolean).join(', ')}</dd></>}
            </dl>
            <div><b className="ez-section-title">By region or provider</b>
              <div className="adm-health-box">
                {cur.regions.map(([n, comp, val, issue]) => { const lv = comp ? levelOf(components, comp) : 'operational'; const bad = lv !== 'operational'; return (
                  <div key={n} className="list-item"><Dot tone={levelTone(lv)} /><span className="grow">{n}</span><span className={bad ? 'ez-meta' : 'ez-meta ez-mono'}>{bad ? issue ?? levelLabel(lv) : val}</span></div>
                ) })}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </>
  )
}

/* ---------------- queues & jobs ---------------- */
const QUEUES = [
  { name: 'channel-inbound', backlog: 620, running: 48, failed: 3, wait: '4m 10s', rate: '310/s', tone: 'warn' },
  { name: 'campaign-send', backlog: 18200, running: 32, failed: 0, wait: '4s', rate: '1,200/s', tone: 'ok' },
  { name: 'imports', backlog: 2, running: 3, failed: 1, wait: '12s', rate: 'n/a', tone: 'ok' },
  { name: 'ai-jobs', backlog: 86, running: 24, failed: 2, wait: '6s', rate: '40/s', tone: 'ok' },
  { name: 'exports', backlog: 0, running: 1, failed: 0, wait: '0s', rate: 'n/a', tone: 'ok' },
  { name: 'webhooks-out', backlog: 410, running: 16, failed: 27, wait: '22s', rate: '180/s', tone: 'warn' },
]
const jTone = { running: 'info', failed: 'bad', done: 'ok' }
const JOB_FILTERS = ['all', 'running', 'failed', 'queued', 'done', 'cancelled'].map((s) => ({ id: s, label: s === 'all' ? 'All' : cap(s) }))

function Jobs() {
  const [jobs, setJobs] = useStore(jobsStore)
  const [filter, setFilter] = useState('all')
  const [cancelId, setCancelId] = useState(null)
  const [retryAll, setRetryAll] = useState(false)
  const patch = (id, p) => setJobs((js) => js.map((j) => (j.id === id ? { ...j, ...p } : j)))
  const failed = jobs.filter((j) => j.status === 'failed')
  const list = jobs.filter((j) => filter === 'all' || j.status === filter)
  const target = jobs.find((j) => j.id === cancelId)
  const retried = (j) => ({ status: 'running', progress: Math.max(5, j.progress), detail: `Retried at ${DEMO.time}` })
  return (
    <>
      <PageHeader title="Queues & jobs" subtitle="Background work across all organizations"
        actions={<Button icon={RotateCcw} disabled={!failed.length} onClick={() => setRetryAll(true)}>Retry all failed jobs</Button>} />
      <Panel title="Queues" pad={false}>
        <Table rows={QUEUES.map((q) => ({ ...q, id: q.name }))} columns={[
          { key: 'name', label: 'Queue', render: (q) => <span className="row"><Dot tone={q.tone} /><span className="ez-mono">{q.name}</span></span> },
          { key: 'backlog', label: 'Backlog', align: 'right', render: (q) => <span className="ez-mono">{fmt(q.backlog)}</span> },
          { key: 'running', label: 'Running', align: 'right', render: (q) => <span className="ez-mono">{q.running}</span> },
          { key: 'failed', label: 'Failed, 1 h', align: 'right', render: (q) => <span className={q.failed ? 'ez-mono adm-health-bad' : 'ez-mono'}>{q.failed}</span> },
          { key: 'wait', label: 'Oldest waiting', align: 'right', render: (q) => <span className="ez-mono">{q.wait}</span> },
          { key: 'rate', label: 'Throughput', align: 'right', render: (q) => <span className="ez-mono ez-meta">{q.rate}</span> },
        ]} />
      </Panel>
      <Panel pad={false} className="adm-health-section">
        <div className="adm-health-toolbar"><b className="grow">Recent jobs</b><Segmented value={filter} onChange={setFilter} items={JOB_FILTERS} /></div>
        {list.length === 0 ? <Empty icon={ListChecks} title={jobs.length ? `No ${filter} jobs` : 'No jobs'}>{jobs.length ? 'Nothing in this state right now.' : 'Imports, exports, campaigns and AI jobs show here.'}</Empty> : (
          <Table rows={list} columns={[
            { key: 'name', label: 'Job', render: (j) => <span className="ez-row-title truncate adm-health-cell" title={`${j.id} · ${j.kind}`}>{j.name}</span> },
            { key: 'org', label: 'Organization', render: (j) => <OrgLink id={j.org} /> },
            { key: 'progress', label: 'Progress', width: 200, render: (j) => <Progress value={j.progress} tone={j.status === 'failed' ? 'bad' : j.status === 'done' ? 'ok' : undefined} /> },
            { key: 'detail', label: 'Detail', render: (j) => <span className="ez-meta truncate adm-health-cell">{j.detail}</span> },
            { key: 'started', label: 'Started', align: 'right', render: (j) => <span className="ez-mono ez-meta">{j.started}</span> },
            { key: 'status', label: 'Status', render: (j) => <Chip tone={jTone[j.status]}>{cap(j.status)}</Chip> },
            { key: 'a', label: '', align: 'right', render: (j) => (
              j.status === 'failed' ? <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => { patch(j.id, retried(j)); toastUndo(`${j.id} retried`, () => patch(j.id, { status: j.status, progress: j.progress, detail: j.detail })) }}>Retry</Button>
                : j.status === 'running' || j.status === 'queued' ? <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setCancelId(j.id)}>Cancel</Button> : null) },
          ]} />
        )}
      </Panel>
      <ConfirmModal open={retryAll} onClose={() => setRetryAll(false)} title={`Retry ${failed.length} failed ${failed.length === 1 ? 'job' : 'jobs'}?`} confirmLabel="Retry all failed jobs"
        body={<>{failed.map((j) => j.name).join(', ')} start again from where they stopped. Jobs that failed on a limit or a model timeout may fail again.</>}
        onConfirm={(reason) => {
          setJobs((js) => js.map((j) => (j.status === 'failed' ? { ...j, ...retried(j) } : j)))
          logAudit({ action: 'Failed jobs retried', target: failed.map((j) => j.id).join(', '), reason, after: { jobs: String(failed.length) } })
          setRetryAll(false); toast(`${failed.length} failed ${failed.length === 1 ? 'job' : 'jobs'} re-queued`)
        }} />
      <ConfirmModal open={!!target} onClose={() => setCancelId(null)} danger confirmLabel="Cancel job" title={target ? `Cancel ${target.name}?` : ''}
        body={target && <>Work already done is kept (for campaigns, messages already sent stay sent). The job cannot be resumed; {findOrg(target.org)?.name ?? 'the org'} has to start it again.</>}
        onConfirm={(reason) => {
          patch(target.id, { status: 'cancelled', detail: `Cancelled at ${DEMO.time}` })
          logAudit({ action: 'Job cancelled', target: `${target.id} ${target.name}`, org: target.org, reason, before: { status: target.status }, after: { status: 'cancelled' } })
          setCancelId(null); toast(`${target.id} cancelled`)
        }} />
    </>
  )
}

/* ---------------- webhooks ---------------- */
const epTone = { healthy: 'ok', failing: 'bad' }
const EP_LABEL = { healthy: 'Healthy', failing: 'Failing', disabled: 'Disabled', paused: 'Paused' }

function Webhooks() {
  const [orgs] = useOrgs()
  const [rawEps, setEps] = useStore(endpointsStore)
  const [dels, setDels] = useStore(deliveriesStore)
  const [open, setOpen] = useState(null)
  const [disableId, setDisableId] = useState(null)
  // An endpoint of a suspended org (or one pending deletion) is paused: nothing is sent while it is suspended.
  const eps = rawEps.map((e) => { const o = orgs.find((x) => x.id === e.org); return { ...e, eff: o && (o.status === 'suspended' || o.status === 'deletion') ? 'paused' : e.status } })
  const cur = eps.find((e) => e.id === open)
  const patch = (id, p) => setEps((es) => es.map((e) => (e.id === id ? { ...e, ...p } : e)))
  const epOf = (d) => eps.find((e) => e.id === d.ep)
  const at = `${DEMO.time}:00`
  const retry = (list) => {
    const failing = list.filter((d) => epOf(d)?.eff === 'failing')
    const ok = list.filter((d) => epOf(d)?.eff === 'healthy')
    setDels((ds) => ds.filter((d) => !ok.includes(d)).map((d) => (failing.includes(d) ? { ...d, at, attempts: d.attempts + 1 } : d)))
    if (ok.length && !failing.length) toast(ok.length === 1 ? `${ok[0].id} delivered: HTTP 200` : `${ok.length} deliveries delivered: HTTP 200`)
    else if (failing.length && !ok.length) toast(failing.length === 1 ? `${failing[0].id} retried: ${failing[0].code.toLowerCase()} again` : `${failing.length} retries failed again: the endpoint still times out`)
    else toast(`${ok.length} delivered, ${failing.length} failed again`)
  }
  const sendTest = (e) => {
    const result = e.eff === 'failing' ? 'Timeout after 10 s' : 'HTTP 200 in 140 ms'
    patch(e.id, { test: { at: DEMO.time, result } })
    toast(`Test event sent: ${result.toLowerCase()}`)
  }
  const enable = (e) => {
    patch(e.id, { status: 'healthy' })
    logAudit({ action: 'Webhook endpoint enabled', target: e.url, org: e.org, before: { status: 'disabled' }, after: { status: 'enabled' } })
    toastUndo('Endpoint enabled', () => { patch(e.id, { status: 'disabled' }); logAudit({ action: 'Webhook endpoint disabled', target: e.url, org: e.org, detail: 'Enable undone' }) })
  }
  const target = eps.find((e) => e.id === disableId)
  const waiting = cur ? dels.filter((d) => d.ep === cur.id) : []
  return (
    <>
      <PageHeader title="Webhook deliveries" subtitle="Events EzyDesk sends to endpoints that organizations configured" />
      <KpiRow items={[
        { label: 'Deliveries, 24 h', value: '1.42M' },
        { label: 'Success rate', value: '99.6%' },
        { label: 'Failing endpoints', value: eps.filter((e) => e.eff === 'failing').length },
        { label: 'Failed, waiting retry', value: dels.length },
      ]} />
      <Panel title="Endpoints" pad={false}>
        {eps.length === 0 ? <Empty icon={Webhook} title="No webhook endpoints">Endpoints that organizations add in their settings show here.</Empty> : (
          <Table onRowClick={(e) => setOpen(e.id)} rows={eps} columns={[
            { key: 'url', label: 'Endpoint', render: (e) => <span className="ez-mono truncate adm-health-cell" title={e.events}>{e.url}</span> },
            { key: 'org', label: 'Organization', render: (e) => <OrgLink id={e.org} /> },
            { key: 'rate', label: 'Success, 24 h', align: 'right', render: (e) => (e.eff === 'disabled' || e.eff === 'paused' || !e.rate ? <span className="ez-meta">n/a</span> : <span className={e.rate < 90 ? 'ez-mono adm-health-bad' : 'ez-mono'}>{e.rate}%</span>) },
            { key: 'last', label: 'Last failure', render: (e) => <span className="ez-meta">{e.last}</span> },
            { key: 'st', label: 'Status', render: (e) => <Chip tone={epTone[e.eff]}>{EP_LABEL[e.eff]}</Chip> },
          ]} />
        )}
      </Panel>
      <Panel title="Failed deliveries" pad={false} className="adm-health-section">
        {dels.length === 0 ? <Empty icon={CheckCircle2} title="No failed deliveries">Everything was delivered.</Empty> : (
          <Table rows={dels} columns={[
            { key: 'id', label: 'Event', render: (d) => <span className="ez-mono" title={d.event}>{d.id}</span> },
            { key: 'event', label: 'Type', render: (d) => <span className="ez-meta">{d.event}</span> },
            { key: 'ep', label: 'Organization', render: (d) => <OrgLink id={epOf(d)?.org} /> },
            { key: 'at', label: 'Last attempt', align: 'right', render: (d) => <span className="ez-mono ez-meta">{d.at}</span> },
            { key: 'code', label: 'Response', render: (d) => <Chip tone="bad">{d.code}</Chip> },
            { key: 'attempts', label: 'Attempts', align: 'right', render: (d) => <span className="ez-mono">{d.attempts}</span> },
            { key: 'a', label: '', align: 'right', render: (d) => <Button size="sm" variant="ghost" icon={RotateCcw} disabled={!['healthy', 'failing'].includes(epOf(d)?.eff)} onClick={() => retry([d])}>Retry</Button> },
          ]} />
        )}
      </Panel>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title="Webhook endpoint"
        footer={cur && <>
          {cur.status === 'disabled'
            ? <Button icon={Power} onClick={() => enable(cur)} className="adm-health-left">Enable endpoint</Button>
            : <Button icon={Power} disabled={cur.eff === 'paused'} onClick={() => setDisableId(cur.id)} className="adm-health-left">Disable endpoint</Button>}
          <Button icon={Send} disabled={cur.eff === 'disabled' || cur.eff === 'paused'} onClick={() => sendTest(cur)}>Send test event</Button>
          <Button variant="primary" icon={RotateCcw} disabled={!waiting.length || !['healthy', 'failing'].includes(cur.eff)} onClick={() => retry(waiting)}>Retry failed deliveries</Button>
        </>}>
        {cur && (
          <div className="stack adm-health-gap">
            <div className="row between"><OrgLink id={cur.org} sub={findOrg(cur.org)?.domain} /><Chip tone={epTone[cur.eff]}>{EP_LABEL[cur.eff]}</Chip></div>
            {cur.eff === 'paused' && <div className="adm-health-banner warn adm-health-flush">The organization is {findOrg(cur.org)?.status === 'deletion' ? 'pending deletion' : 'suspended'}, so nothing is sent to this endpoint.</div>}
            <dl className="adm-health-kv">
              <dt>URL</dt><dd className="ez-mono adm-health-break">{cur.url}</dd>
              <dt>Events</dt><dd>{cur.events}</dd>
              <dt>Success, 24 h</dt><dd className="ez-mono">{cur.eff === 'disabled' || cur.eff === 'paused' || !cur.rate ? 'n/a' : `${cur.rate}%`}</dd>
              <dt>Failures, 24 h</dt><dd className="ez-mono">{cur.fails}</dd>
              <dt>Retry policy</dt><dd>6 attempts over 2 hours, then auto-disable after 24 h of failures</dd>
              {cur.test && <><dt>Last test</dt><dd><span className="ez-mono">{cur.test.at}</span> · {cur.test.result}</dd></>}
            </dl>
            <div><b className="ez-section-title">Waiting retry</b>
              {waiting.length === 0 ? <p className="ez-meta">No failed deliveries for this endpoint.</p> : waiting.map((d) => (
                <div key={d.id} className="list-item"><span className="ez-mono grow">{d.id}</span><span className="ez-mono ez-meta">{d.at}</span><Chip tone="bad">{d.code}</Chip></div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
      <ConfirmModal open={!!target} onClose={() => setDisableId(null)} danger confirmLabel="Disable endpoint"
        title={target ? `Disable webhook endpoint for ${findOrg(target.org)?.name ?? target.org}?` : ''}
        body={target && <>Events to <span className="ez-mono">{target.url}</span> stop and are not queued. The org is not told automatically: let the owner know from Org support. You can enable it again here.</>}
        onConfirm={(reason) => {
          patch(target.id, { status: 'disabled' })
          logAudit({ action: 'Webhook endpoint disabled', target: target.url, org: target.org, reason, before: { status: target.status }, after: { status: 'disabled' } })
          setDisableId(null); toast('Endpoint disabled')
        }} />
    </>
  )
}

/* ---------------- incidents ---------------- */
function Incidents() {
  const { incidents } = useStatus()
  const [params, setParams] = useSearchParams()
  const [declaring, setDeclaring] = useState(false)
  const [updating, setUpdating] = useState(null)
  const [resolving, setResolving] = useState(null)
  const [pmFor, setPmFor] = useState(null)
  const wanted = params.get('incident')
  const cur = incidents.find((i) => i.id === wanted) ?? incidents.find(isOpen) ?? incidents[0]
  const select = (id) => setParams((p) => { const n = new URLSearchParams(p); n.set('incident', id); return n }, { replace: true })
  return (
    <>
      <PageHeader title="Incidents" subtitle="Platform incidents. Every incident is public on the EzyDesk status page; the same list shows there and in Channel providers."
        actions={<>{statusLink}<Button variant="primary" icon={TriangleAlert} onClick={() => setDeclaring(true)}>Declare incident</Button></>} />
      {incidents.length === 0 ? <Panel><Empty icon={CircleCheck} title="No incidents">Incidents declared here, on the status page or in Channel providers show here.</Empty></Panel> : (
        <div className="adm-health-inc">
          <Panel pad={false}>
            {incidents.map((i) => (
              <button key={i.id} type="button" aria-pressed={cur?.id === i.id} className={`adm-health-inc-item ${cur?.id === i.id ? 'on' : ''}`} onClick={() => select(i.id)}>
                <div className="row between"><span className="ez-meta"><span className="ez-mono">{i.id}</span> · {i.startedAt}</span><Chip tone={statusTone(i.status)}>{cap(i.status)}</Chip></div>
                <div className="ez-row-title adm-health-inc-title">{i.title}</div>
                <div className="ez-meta">{i.components.join(', ') || 'No component'}{i.duration ? ` · ${i.duration}` : ''}</div>
              </button>
            ))}
          </Panel>
          {cur && (
            <Panel title={cur.title}
              actions={isOpen(cur) && <><Button size="sm" icon={Send} onClick={() => setUpdating(cur)}>Post update</Button><Button size="sm" icon={CheckCircle2} onClick={() => setResolving(cur)}>Resolve</Button></>}>
              <div className="stack adm-health-gap">
                <div className="row wrap"><Chip tone={severityTone(cur.severity)}>{cap(cur.severity)}</Chip><Chip tone={statusTone(cur.status)}>{cap(cur.status)}</Chip>
                  <span className="ez-meta">{cur.components.join(', ') || 'No component'} · started {cur.startedAt} · declared in {sourceLabel(cur.source)} by {cur.by}{cur.resolvedAt ? ` · resolved ${cur.resolvedAt}` : ''}</span></div>
                <div>
                  <b className="ez-section-title">Affected organizations</b>
                  {cur.orgs?.length ? (
                    <>
                      <div className="row wrap adm-health-orgs">{cur.orgs.map((o) => <OrgLink key={o} id={o} />)}</div>
                      {cur.affected > cur.orgs.length && <div className="ez-meta">{cur.affected} organizations affected; {cur.orgs.length} shown.</div>}
                    </>
                  ) : <p className="ez-meta">Every organization using {cur.components.join(', ') || 'these components'}. Not broken down yet.</p>}
                  <div className="ez-meta adm-health-note">Each update is public on <Link to="/comms/status">the status page</Link>. Subscribers of the affected components are emailed when the person posting chooses to.</div>
                </div>
                <div className="adm-health-tl">
                  {cur.updates.map((u, k) => (
                    <div key={k} className="adm-health-tl-item"><span className={`adm-health-tl-dot ${statusTone(u.status)}`} />
                      <div><div className="row"><b>{cap(u.status)}</b><span className="ez-meta">{u.at} · {u.by}{u.notified ? ` · emailed up to ${fmt(u.notified)} subscribers` : u.notified === 0 ? ' · subscribers not emailed' : ''}</span></div><div>{u.message}</div></div>
                    </div>
                  ))}
                </div>
                {!isOpen(cur) && (
                  <div className="adm-health-pm">
                    <div className="row between"><b className="ez-section-title">Postmortem</b>
                      {cur.postmortem?.status === 'published'
                        ? <Button size="sm" variant="ghost" onClick={() => setPmFor(cur)}>Edit postmortem</Button>
                        : <Button size="sm" onClick={() => setPmFor(cur)}>{cur.postmortem ? 'Finish postmortem' : 'Write postmortem'}</Button>}
                    </div>
                    {cur.postmortem?.status === 'published'
                      ? <><div className="ez-meta">Published {cur.postmortem.at} by {cur.postmortem.by} · public on the status page</div><PostmortemView pm={cur.postmortem} /></>
                      : <p className="ez-meta">{cur.postmortem ? `Draft saved ${cur.postmortem.at} by ${cur.postmortem.by}. Not public yet.` : needsPostmortem(cur) ? 'Due: major incidents get a public postmortem.' : 'Optional for minor incidents.'}</p>}
                  </div>
                )}
              </div>
            </Panel>
          )}
        </div>
      )}
      <DeclareIncidentDialog open={declaring} onClose={() => setDeclaring(false)} source="health" onDeclared={(inc) => select(inc.id)} />
      <IncidentUpdateDialog incident={updating} onClose={() => setUpdating(null)} />
      <ResolveIncidentDialog incident={resolving} onClose={() => setResolving(null)} />
      <PostmortemDrawer incident={pmFor && incidents.find((x) => x.id === pmFor.id)} onClose={() => setPmFor(null)} />
    </>
  )
}

export default function HealthPage({ page }) {
  if (page === 'jobs') return <Jobs />
  if (page === 'webhooks') return <Webhooks />
  if (page === 'incidents') return <Incidents />
  return <Services />
}
