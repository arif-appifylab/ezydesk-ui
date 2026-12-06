// Imports, API & webhooks, Audit log. State lives in stores.js (importsStore, apiStore, auditStore).
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Download, SquareKanban, FileSpreadsheet, ListChecks, CircleCheckBig, Layers, Send, TriangleAlert, Bot, KeyRound, ArrowRight, Headset, MessagesSquare, LifeBuoy, Mail, RotateCcw } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Table, Avatar, Modal, Drawer, Field, Checkbox, Progress, Empty, Confirm, Alert } from '../../components/ui'
import { downloadText } from '../team/links'
import { useTeamNames } from './catalog'
import { SettingsPage, Group, Row, Code, KeyField, CopyButton } from './kit'
import { toast, toastUndo, useStore } from './toast'
import { appsStore } from '../integrations/store'
import { importsStore, apiStore, auditStore, logAudit } from './stores'

/* ---------------- Imports ---------------- */
// app: the Integrations app that holds the connection, when there is one. Asana and ClickUp use a one-time sign-in.
const SOURCES = [
  { id: 'Trello', icon: SquareKanban, what: 'Boards, lists, cards, labels, comments', app: 'trello', containers: ['Acme Support board', 'Mobile release plan', 'Design backlog'], unit: 'cards' },
  { id: 'Jira', icon: Layers, what: 'Projects, issues, epics, comments', app: 'jira', containers: ['WEB · Web platform', 'API · Public API', 'OPS · Operations'], unit: 'issues' },
  { id: 'Asana', icon: ListChecks, what: 'Projects, sections, tasks, subtasks', containers: ['Billing ops', 'Marketing launches'], unit: 'tasks' },
  { id: 'ClickUp', icon: CircleCheckBig, what: 'Spaces, lists, tasks, docs', containers: ['Product space', 'Support space'], unit: 'tasks' },
  { id: 'CSV', icon: FileSpreadsheet, what: 'Contacts, companies, requests or cards', unit: 'rows' },
  // Help desks: past conversations and tickets come in as resolved conversations and requests (Help Scout, Front).
  { id: 'Zendesk', icon: LifeBuoy, helpdesk: true, what: 'Tickets with replies and notes, users, organizations, tags', containers: ['acme.zendesk.com'], unit: 'tickets',
    statuses: { New: 'Open', Open: 'Open', Pending: 'Pending customer', 'On-hold': 'In progress', Solved: 'Resolved', Closed: 'Closed' }, groups: ['Support', 'Billing', 'Tier 2'] },
  { id: 'Intercom', icon: MessagesSquare, helpdesk: true, what: 'Conversations, tickets, contacts, companies, tags', containers: ['Acme (app id x7k2…)'], unit: 'conversations',
    statuses: { Open: 'Open', Snoozed: 'Pending customer', Closed: 'Resolved' }, groups: ['Support', 'Sales'] },
  { id: 'Freshdesk', icon: Headset, helpdesk: true, what: 'Tickets with conversations, contacts, companies, tags', containers: ['acme.freshdesk.com'], unit: 'tickets',
    statuses: { Open: 'Open', Pending: 'Pending customer', Resolved: 'Resolved', Closed: 'Closed' }, groups: ['Customer support', 'Payments'] },
]
const HISTORY = { 'Last 12 months': 1, 'Last 2 years': 1.8, Everything: 2.6 }
const HELPDESK_ITEMS = { Zendesk: 18240, Intercom: 9612, Freshdesk: 7385 }
const REQUEST_STATUSES = ['Open', 'In progress', 'Pending customer', 'Resolved', 'Closed']
const ITEMS = { 'Acme Support board': 184, 'Mobile release plan': 238, 'Design backlog': 96, 'WEB · Web platform': 642, 'API · Public API': 311, 'OPS · Operations': 127, 'Billing ops': 183, 'Marketing launches': 74, 'Product space': 205, 'Support space': 119 }
const CSV_TARGETS = { Contacts: ['Name', 'Email', 'Phone', 'Company', 'Identity tag', 'Skip'], Companies: ['Company name', 'Domain', 'Industry', 'Skip'], Requests: ['Subject', 'Requester email', 'Product', 'Priority', 'Skip'], 'Board cards': ['Title', 'Description', 'Assignee email', 'Due date', 'Skip'] }
const CSV_COLUMNS = [['full_name', 0], ['email', 1], ['phone', 2], ['company', 3], ['segment', 4], ['created_at', -1]]
const TARGET_TO = { 'Conversations and requests': '/inbox/resolved', Contacts: '/crm/contacts', Companies: '/crm/companies', Requests: '/tickets/all-open', 'Board cards': '/projects/web-app', 'Web App': '/projects/web-app', 'Mobile App': '/projects/mobile-app', 'Billing board': '/projects/billing-board' }

function ImportWizard({ source, onClose, onStart }) {
  const [apps, setApps] = useStore(appsStore)
  const [step, setStep] = useState(0)
  const [src, setSrc] = useState(source)
  const s = SOURCES.find((x) => x.id === src)
  const app = s.app ? apps.find((a) => a.id === s.app) : null
  const [signedIn, setSignedIn] = useState([])
  const [file, setFile] = useState(null)
  const [container, setContainer] = useState(s.containers?.[0])
  const [target, setTarget] = useState(source === 'CSV' ? 'Contacts' : SOURCES.find((x) => x.id === source)?.helpdesk ? 'Conversations and requests' : 'New board')
  const [map, setMap] = useState({})
  const [statusMap, setStatusMap] = useState(s.statuses ?? { 'To do': 'Backlog', Doing: 'In progress', Review: 'In review', Done: 'Done' })
  const teamNames = useTeamNames()
  const [groupMap, setGroupMap] = useState({})
  const [history, setHistory] = useState('Last 12 months')
  const connected = src === 'CSV' ? !!file : app ? !!app.connected : signedIn.includes(src)
  const targetFor = (id) => (id === 'CSV' ? 'Contacts' : SOURCES.find((x) => x.id === id).helpdesk ? 'Conversations and requests' : 'New board')
  const pickSource = (id) => { const n = SOURCES.find((x) => x.id === id); setSrc(id); setContainer(n.containers?.[0]); setTarget(targetFor(id)); setMap({}); setGroupMap({}); setStatusMap(n.statuses ?? { 'To do': 'Backlog', Doing: 'In progress', Review: 'In review', Done: 'Done' }) }
  const connect = () => {
    if (app) { setApps((as) => as.map((a) => (a.id === app.id ? { ...a, connected: { account: 'Acme Inc.', by: 'Rafi Hasan', since: '17 Nov', last: 'Just now', used: ['Imports'], status: 'ok' } } : a))); toast(`${app.name} connected. It also shows in Integrations.`) }
    else setSignedIn((x) => [...x, src])
  }
  const fieldsFor = CSV_TARGETS[target] ?? []
  const count = src === 'CSV' ? 1204 : s.helpdesk ? Math.round(HELPDESK_ITEMS[src] * HISTORY[history]) : ITEMS[container] ?? 100
  const into = target === 'New board' ? `New board: ${container}` : target
  const steps = ['Source', 'Map', 'Review']
  return (
    <Modal open onClose={onClose} title={`Import from ${src}`} width={560}
      footer={<>
        {step > 0 && <Button onClick={() => setStep(step - 1)} style={{ marginRight: 'auto' }}>Back</Button>}
        <Button onClick={onClose}>Cancel</Button>
        {step < 2 ? <Button variant="primary" disabled={step === 0 && !connected} onClick={() => setStep(step + 1)}>Continue</Button>
          : <Button variant="primary" onClick={() => onStart({ source: src, what: `${src === 'CSV' ? file : container} → ${into}`, items: `${count.toLocaleString()} ${src === 'CSV' ? target.toLowerCase() : s.unit}`, to: TARGET_TO[target] ?? '/projects/web-app' })}>Start import</Button>}
      </>}>
      <div className="settings-steps">{steps.map((x, i) => <span key={x} className={i <= step ? 'on' : ''} />)}</div>
      <div className="muted xs settings-stepline">Step <span className="ez-mono">{step + 1} of 3</span> · {steps[step]}</div>
      {step === 0 && (
        <div className="stack">
          <Field label="Source"><Select value={src} onChange={(e) => pickSource(e.target.value)} options={SOURCES.map((x) => x.id)} /></Field>
          {src === 'CSV'
            ? <Field label="File" hint="UTF-8, first row is the header.">{file ? <span className="row small"><FileSpreadsheet strokeWidth={1.8} size={16} className="faint" aria-hidden="true" />{file}<Button size="sm" variant="ghost" onClick={() => setFile(null)}>Change</Button></span> : <Button icon={FileSpreadsheet} onClick={() => setFile('store-customers-nov.csv')}>Choose CSV file</Button>}</Field>
            : (
              <Field label="Account" hint={app ? (app.connected ? 'Uses the connection in Integrations.' : `${src} is not connected. Connecting it here also adds it to Integrations.`) : 'A one-time sign-in, used for this import only.'}>
                {connected ? <span className="row small"><Chip tone="ok">Connected</Chip>{app?.connected?.account}</span>
                  : <div><Button onClick={connect}>{app ? `Connect ${src}` : s.helpdesk ? `Connect ${src} with an API token` : `Sign in with ${src}`}</Button></div>}
              </Field>
            )}
          {src !== 'CSV' && connected && <Field label={s.helpdesk ? 'Account' : src === 'Trello' ? 'Board' : 'Project'}><Select value={container} onChange={(e) => setContainer(e.target.value)} options={s.containers} /></Field>}
          {s.helpdesk && connected && <Field label="History" hint="Older conversations come in as resolved, with every reply, note and attachment."><Select value={history} onChange={(e) => setHistory(e.target.value)} options={Object.keys(HISTORY)} /></Field>}
        </div>
      )}
      {step === 1 && s.helpdesk && (
        <div className="stack">
          <div className="small muted">{src} tickets become requests with their whole conversation. Chats without a ticket become resolved conversations.</div>
          <div className="vela-card settings-card">
            <Table rows={Object.keys(statusMap).map((a) => ({ id: a, a }))} columns={[
              { key: 'a', label: `${src} status` },
              { key: 'b', label: 'EzyDesk status', width: 200, render: (r) => <Select value={statusMap[r.a]} onChange={(e) => setStatusMap({ ...statusMap, [r.a]: e.target.value })} options={REQUEST_STATUSES} aria-label={`Status for ${r.a}`} /> },
            ]} />
          </div>
          <div className="vela-card settings-card">
            <Table rows={s.groups.map((g) => ({ id: g, g }))} columns={[
              { key: 'g', label: `${src} ${src === 'Intercom' ? 'team' : 'group'}` },
              { key: 't', label: 'EzyDesk team', width: 200, render: (r) => <Select value={groupMap[r.g] ?? (teamNames.includes(r.g) ? r.g : teamNames[0])} onChange={(e) => setGroupMap({ ...groupMap, [r.g]: e.target.value })} options={teamNames} aria-label={`Team for ${r.g}`} /> },
            ]} />
          </div>
          <label className="row small"><Checkbox checked label="Match contacts by email" />Match contacts by email</label>
          <label className="row small"><Checkbox checked label="Keep tags" />Keep tags</label>
        </div>
      )}
      {step === 1 && !s.helpdesk && (
        <div className="stack">
          <Field label="Import into"><Select value={target} onChange={(e) => { setTarget(e.target.value); setMap({}) }} options={src === 'CSV' ? Object.keys(CSV_TARGETS) : ['New board', 'Web App', 'Mobile App', 'Billing board']} /></Field>
          <div className="vela-card settings-card">
            {src === 'CSV' ? (
              <Table rows={CSV_COLUMNS.map(([c, i]) => ({ id: c, c, i }))} columns={[
                { key: 'c', label: 'CSV column', render: (r) => <span className="mono small">{r.c}</span> },
                { key: 'f', label: 'EzyDesk field', width: 220, render: (r) => <Select value={map[r.c] ?? fieldsFor[r.i] ?? 'Skip'} onChange={(e) => setMap({ ...map, [r.c]: e.target.value })} options={fieldsFor} aria-label={`Field for ${r.c}`} /> },
              ]} />
            ) : (
              <Table rows={Object.keys(statusMap).map((a) => ({ id: a, a }))} columns={[
                { key: 'a', label: `${src} ${src === 'Trello' ? 'list' : 'status'}` },
                { key: 'b', label: 'Board column', width: 200, render: (r) => <Select value={statusMap[r.a]} onChange={(e) => setStatusMap({ ...statusMap, [r.a]: e.target.value })} options={['Backlog', 'In progress', 'In review', 'Done']} aria-label={`Column for ${r.a}`} /> },
              ]} />
            )}
          </div>
          {src !== 'CSV' && <label className="row small"><Checkbox checked label="Match members by email" />Match members by email</label>}
          <label className="row small"><Checkbox checked label={src === 'CSV' ? 'Update existing records with the same email' : 'Import comments and attachments'} />{src === 'CSV' ? 'Update existing records with the same email' : 'Import comments and attachments'}</label>
        </div>
      )}
      {step === 2 && (
        <div className="stack">
          <dl className="settings-kv">
            <dt>Source</dt><dd>{src}{src === 'CSV' ? ` · ${file}` : ` · ${container}`}</dd>
            <dt>Items</dt><dd className="ez-mono">{count.toLocaleString()} {src === 'CSV' ? 'rows' : s.unit}</dd>
            {s.helpdesk && <><dt>History</dt><dd>{history}</dd></>}
            <dt>{src === 'CSV' || s.helpdesk ? 'Matching' : 'Members'}</dt><dd>{src === 'CSV' ? 'By email · existing records are updated, not duplicated' : s.helpdesk ? 'Contacts by email · agents by email, others become “Former agent”' : 'Matched by email · people not found are added as guests'}</dd>
            <dt>Into</dt><dd>{into}</dd>
          </dl>
          <div className="muted small">Imports run in the background. You get a notification when it is done.</div>
        </div>
      )}
    </Modal>
  )
}

// The skipped rows of an import, with the reason for each (HubSpot's import error file).
const SKIP_REASONS = [['Email is not valid', 'jane.doe@', ''], ['Email is missing', '', 'Lopez Partners'], ['Duplicate email in the file', 'tom@orbitlabs.io', 'Orbit Labs'], ['Identity tag does not exist', 'mei@brightway.co', 'Brightway'], ['Phone number is not valid', 'ivo@novak.cz', '']]
function downloadErrors(r) {
  const rows = Array.from({ length: r.skipped }, (_, i) => { const [reason, email, company] = SKIP_REASONS[i % SKIP_REASONS.length]; return [i * 97 + 14, email, company, reason] })
  downloadText(`${r.what.split(' ')[0].replace(/\.csv$/, '')}-errors.csv`, ['Row,Email,Company,Reason', ...rows.map((x) => x.map((v) => `"${v}"`).join(','))].join('\n'))
  toast(`${r.skipped} skipped rows downloaded with the reason for each`)
}

export function Imports() {
  const navigate = useNavigate()
  const [history, setHistory] = useStore(importsStore)
  const [wizard, setWizard] = useState(null)
  const start = (r) => {
    const id = Date.now()
    setHistory((h) => [{ id, ...r, status: 'running', by: 'Rafi Hasan', when: 'Today 10:40' }, ...h])
    setTimeout(() => { importsStore.set((h) => h.map((x) => (x.id === id ? { ...x, status: 'done' } : x))); toast(`${r.source} import finished`, { label: 'Open', onClick: () => navigate(r.to) }) }, 4000)
    logAudit('Settings', 'Started import', r.what, { after: r.items, to: '/settings/imports' })
    setWizard(null); toast(`${r.source} import started. You will be notified when it is done.`)
  }
  return (
    <SettingsPage title="Imports" subtitle="Bring in work and contacts from other tools"
      actions={<Button variant="primary" icon={Plus} onClick={() => setWizard('CSV')}>New import</Button>}>
      <Group title="Help desks" desc="Bring your conversation history from another help desk.">
        <div className="grid settings-sources">
          {SOURCES.filter((s) => s.helpdesk).map((s) => (
            <div key={s.id} className="settings-source">
              <div className="row"><span className="settings-source-ic"><s.icon strokeWidth={1.8} aria-hidden="true" /></span><b>{s.id}</b></div>
              <div className="muted small grow">{s.what}</div>
              <div><Button size="sm" onClick={() => setWizard(s.id)}>Import from {s.id}</Button></div>
            </div>
          ))}
        </div>
      </Group>
      <Group title="Work tools and files">
        <div className="grid settings-sources">
          {SOURCES.filter((s) => !s.helpdesk).map((s) => (
            <div key={s.id} className="settings-source">
              <div className="row"><span className="settings-source-ic"><s.icon strokeWidth={1.8} aria-hidden="true" /></span><b>{s.id}</b></div>
              <div className="muted small grow">{s.what}</div>
              <div><Button size="sm" onClick={() => setWizard(s.id)}>Import from {s.id}</Button></div>
            </div>
          ))}
        </div>
      </Group>
      <Group title="History">
        {history.length === 0 ? <Empty title="No imports yet">Your imports show here with their progress.</Empty> : (
          <Table rows={history} onRowClick={(r) => r.status !== 'running' && navigate(r.to)} columns={[
            { key: 'what', label: 'Import', render: (r) => <span><span className="settings-name">{r.what}</span><span className="ez-meta">{r.source} · <span className="ez-mono">{r.when}</span> · {r.by}</span></span> },
            { key: 'items', label: 'Items', width: 130, render: (r) => <span className="muted">{r.items}</span> },
            { key: 'status', label: 'Status', width: 170, render: (r) => r.status === 'running'
              ? <span className="stack sm settings-gap4"><span className="small">Importing…</span><Progress value={38} /></span>
              : r.status === 'warn' ? <span className="stack sm settings-gap4"><Chip tone="warn">{r.note}</Chip>{r.skipped > 0 && <Button size="sm" variant="ghost" icon={Download} onClick={(e) => { e.stopPropagation(); downloadErrors(r) }}>Download errors</Button>}</span> : <span className="small muted">Completed</span> },
            { key: 'go', label: '', width: 40, render: (r) => r.status !== 'running' && <ArrowRight strokeWidth={1.8} size={16} className="faint" aria-label="Open" /> },
          ]} />
        )}
      </Group>
      {wizard && <ImportWizard key={wizard} source={wizard} onClose={() => setWizard(null)} onStart={start} />}
    </SettingsPage>
  )
}

/* ---------------- API & webhooks ---------------- */
const EVENTS = {
  Conversations: ['thread.created', 'thread.assigned', 'thread.resolved', 'thread.product_changed'],
  Requests: ['request.created', 'request.status_changed', 'request.resolved'],
  Boards: ['card.created', 'card.moved', 'card.comment_added'],
  CRM: ['contact.created', 'contact.tag_changed', 'deal.stage_changed'],
  Team: ['shift.started', 'shift.ended', 'handover.created'],
  Other: ['meeting.completed', 'incident.created'],
}
const SCOPE_AREAS = ['Conversations', 'Requests', 'Boards', 'CRM', 'Calendar', 'Team and shifts', 'Help center', 'Reports']
const scopeText = (sc) => {
  const w = SCOPE_AREAS.filter((a) => sc[a] === 'write'); const r = SCOPE_AREAS.filter((a) => sc[a] === 'read')
  if (w.length === SCOPE_AREAS.length) return 'All: write'
  if (!w.length && r.length === SCOPE_AREAS.length) return 'All: read'
  return [w.length && `${w.join(', ')}: write`, r.length && r.length < SCOPE_AREAS.length - w.length ? `${r.join(', ')}: read` : r.length ? 'Others: read' : ''].filter(Boolean).join(' · ') || 'No access'
}
const EXPIRES = { Never: 'Never', 'In 30 days': '17 Dec 2026', 'In 90 days': '15 Feb 2027', 'In 1 year': '17 Nov 2027' }

function KeysTab({ keys, setApi }) {
  const [revoke, setRevoke] = useState(null)
  return (
    <>
      <div className="vela-card settings-card">
        {keys.length === 0 ? <Empty icon={KeyRound} title="No API keys">Create a key to connect your own systems.</Empty> : (
          <Table rows={keys} columns={[
            { key: 'name', label: 'Name', render: (k) => <span><span className="settings-name">{k.name}</span><span className="ez-meta">Created <span className="ez-mono">{k.created}</span> by {k.by}</span></span> },
            { key: 'key', label: 'Key', width: 140, render: (k) => <span className="mono muted">{k.key}</span> },
            { key: 'scopes', label: 'Access', width: 190, render: (k) => <span className="small">{k.scopes}</span> },
            { key: 'expires', label: 'Expires', width: 110, render: (k) => <span className="muted small ez-mono">{k.expires}</span> },
            { key: 'used', label: 'Last used', width: 110, render: (k) => <span className={`ez-mono ${k.used.includes('days') ? 'warn small' : 'muted small'}`}>{k.used}</span> },
            { key: 'a', label: '', width: 80, align: 'right', render: (k) => <Button size="sm" variant="ghost" className="danger" onClick={() => setRevoke(k)}>Revoke</Button> },
          ]} />
        )}
      </div>
      <Confirm open={!!revoke} onClose={() => setRevoke(null)} title={`Revoke ${revoke?.name}?`} confirmLabel="Revoke key" danger
        onConfirm={() => { setApi((a) => ({ ...a, keys: a.keys.filter((k) => k.id !== revoke.id) })); logAudit('API', 'Revoked API key', revoke.name, { to: '/settings/api' }); toast(`${revoke.name} revoked`) }}>
        Apps using this key stop working immediately. This can’t be undone.
      </Confirm>
    </>
  )
}

const RESEND = { 'Last hour': 12, 'Last 24 hours': 96, 'Last 3 days': 240 }
function HookDrawer({ hook, onClose, onSave, onDelete, onToggle, onLog }) {
  const [tab, setTab] = useState('events')
  const [resend, setResend] = useState(null) // { period, failedOnly }
  const [url, setUrl] = useState(hook.url ?? '')
  const [events, setEvents] = useState(hook.events ?? [])
  const log = hook.log ?? []
  const toggle = (e, on) => setEvents((xs) => (on ? [...xs, e] : xs.filter((x) => x !== e)))
  return (
    <Drawer open onClose={onClose} title={hook.id ? 'Webhook endpoint' : 'Add endpoint'}
      footer={<>
        {hook.id && <Button variant="ghost" className="danger" onClick={onDelete}>Delete</Button>}
        {hook.id && <Button icon={Send} disabled={!hook.on} onClick={() => { onLog([{ id: Date.now(), ev: 'test.ping', code: hook.status === 'bad' ? 503 : 200, ms: 120, when: '10:40:00' }, ...log]); setTab('log'); toast(hook.status === 'bad' ? 'Test event failed: 503 from the endpoint' : 'Test event delivered: 200 OK') }}>Send test event</Button>}
        <div className="grow" />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!/^https:\/\/.+/.test(url) || !events.length} onClick={() => onSave({ ...hook, url, events })}>{hook.id ? 'Save endpoint' : 'Add endpoint'}</Button>
      </>}>
      <div className="stack settings-gap16">
        <Field label="Endpoint URL"><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className="mono" /></Field>
        {hook.id && <div className="row between"><div><b style={{ fontWeight: 500 }}>Send events</b><div className="muted small">Turn off to pause deliveries without deleting the endpoint.</div></div><Switch on={hook.on} onChange={onToggle} label="Send events" /></div>}
        {hook.id && hook.status === 'bad' && hook.on && (
          <Alert tone="danger">Failing since {hook.failingSince ?? 'today'}. Failed events are retried for 3 days. If it still fails then, the endpoint is turned off and {hook.owner ?? 'its owner'} is emailed.</Alert>
        )}
        {hook.id && <Field label="Signing secret" hint="Verify the EzyDesk-Signature header with this secret."><KeyField value="whsec_7Pq2xL9vRk3mN8sT" display="whsec_••••••••••••8sT" /></Field>}
        {hook.id && <div className="muted small">Owner: {hook.owner ?? 'Rafi Hasan'} · Failed deliveries are retried up to 8 times over 3 days.</div>}
        {hook.id && <Tabs value={tab} onChange={setTab} items={[{ id: 'events', label: 'Events' }, { id: 'log', label: 'Recent deliveries' }]} />}
        {(tab === 'events' || !hook.id) && Object.entries(EVENTS).map(([g, evs]) => (
          <div key={g} className="stack sm">
            <b className="small">{g}</b>
            <div className="grid g2 settings-gap6">
              {evs.map((e) => <label key={e} className="row small mono"><Checkbox checked={events.includes(e)} label={e} onChange={(v) => toggle(e, v)} />{e}</label>)}
            </div>
          </div>
        ))}
        {tab === 'log' && hook.id && (
          <div className="row between small">
            <span className="muted">Send past events again, for example after the endpoint was down.</span>
            <Button size="sm" icon={RotateCcw} disabled={!hook.on} onClick={() => setResend({ period: 'Last 24 hours', failedOnly: true })}>Resend events</Button>
          </div>
        )}
        {tab === 'log' && hook.id && resend && (
          <div className="vela-card settings-card settings-pad stack sm">
            <div className="grid g2">
              <Field label="Events from"><Select value={resend.period} onChange={(e) => setResend({ ...resend, period: e.target.value })} options={Object.keys(RESEND)} /></Field>
              <Field label="Which"><Segmented value={resend.failedOnly ? 'failed' : 'all'} onChange={(v) => setResend({ ...resend, failedOnly: v === 'failed' })} items={[{ id: 'failed', label: 'Failed only' }, { id: 'all', label: 'All' }]} /></Field>
            </div>
            <div className="row settings-end">
              <Button size="sm" variant="ghost" onClick={() => setResend(null)}>Cancel</Button>
              <Button size="sm" variant="primary" onClick={() => {
                const n = Math.round(RESEND[resend.period] * hook.events.length * (resend.failedOnly ? (hook.status === 'bad' ? 0.28 : 0.01) : 1)) || 0
                if (n) onLog([{ id: Date.now(), ev: `${n} events resent`, code: hook.status === 'bad' ? 503 : 200, ms: 140, when: '10:40:00', ...(hook.status === 'bad' ? { attempt: 1, next: '10:41' } : {}) }, ...log])
                setResend(null); toast(n ? `${n} event${n === 1 ? '' : 's'} queued for resend` : 'No failed events in that period')
              }}>Resend</Button>
            </div>
          </div>
        )}
        {tab === 'log' && hook.id && (
          <div className="vela-card settings-card">
            {log.length === 0 && <div className="settings-pad muted small">No deliveries yet.</div>}
            {log.map((x) => (
              <div key={x.id} className="settings-list-row">
                <Chip tone={x.code < 300 ? 'ok' : 'bad'}><span className="ez-mono">{x.code}</span></Chip>
                <span className="grow" style={{ minWidth: 0 }}><span className="mono small">{x.ev}</span>{x.code >= 300 && x.attempt && <span className="ez-meta">Attempt {x.attempt} of 8 · next retry <span className="ez-mono">{x.next}</span></span>}</span>
                <span className="muted xs ez-mono">{x.ms} ms</span>
                <span className="muted xs ez-mono">{x.when}</span>
                {x.code >= 300 && <Button size="sm" variant="ghost" onClick={() => { onLog(log.map((y) => (y.id === x.id ? { ...y, code: 200, ms: 164, when: '10:40:00', attempt: undefined } : y))); toast('Delivered on retry: 200 OK') }}>Retry now</Button>}
              </div>
            ))}
          </div>
        )}
      </div>
    </Drawer>
  )
}

const API_TABS = [{ id: 'keys', label: 'API keys' }, { id: 'hooks', label: 'Webhooks' }, { id: 'sandbox', label: 'Sandbox' }]
const blankScopes = () => Object.fromEntries(SCOPE_AREAS.map((a) => [a, a === 'Requests' ? 'write' : 'read']))

export function Api() {
  const [params, setParams] = useSearchParams()
  const tab = API_TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'keys'
  const setTab = (t) => setParams(t === 'keys' ? {} : { tab: t }, { replace: true })
  const [api, setApi] = useStore(apiStore)
  const [creating, setCreating] = useState(null) // { name, scopes, expires }
  const [created, setCreated] = useState(null)
  const [hookId, setHookId] = useState(null) // id, or 'new'
  const [delHook, setDelHook] = useState(null)
  const hook = hookId === 'new' ? {} : api.hooks.find((h) => h.id === hookId)
  const patchHook = (id, p) => setApi((a) => ({ ...a, hooks: a.hooks.map((h) => (h.id === id ? { ...h, ...p } : h)) }))
  const create = () => {
    const full = 'ezy_live_' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12)
    const scopes = scopeText(creating.scopes)
    setApi((a) => ({ ...a, keys: [{ id: Date.now(), name: creating.name.trim(), key: `ezy_live_…${full.slice(-4)}`, scopes, expires: EXPIRES[creating.expires], by: 'Rafi Hasan', created: '17 Nov 2026', used: 'Never' }, ...a.keys] }))
    logAudit('API', 'Created API key', creating.name.trim(), { after: scopes, to: '/settings/api' })
    setCreated(full)
  }
  const close = () => { setCreating(null); setCreated(null) }
  return (
    <SettingsPage wide title="API & webhooks" subtitle="Connect your own systems to EzyDesk"
      actions={tab === 'keys' ? <Button variant="primary" icon={Plus} onClick={() => setCreating({ name: '', scopes: blankScopes(), expires: 'Never' })}>Create API key</Button>
        : tab === 'hooks' ? <Button variant="primary" icon={Plus} onClick={() => setHookId('new')}>Add endpoint</Button> : null}>
      <div>
        <Tabs value={tab} onChange={setTab} items={API_TABS} />
        {tab === 'keys' && <KeysTab keys={api.keys} setApi={setApi} />}
        {tab === 'hooks' && api.hooks.filter((h) => h.status === 'bad' && h.on).map((h) => (
          <Alert key={h.id} tone="danger" className="settings-mb">
            <span className="row wrap"><span className="grow">{h.url.replace('https://', '')} is failing since {h.failingSince ?? 'today'}. Retries continue for 3 days, then it is turned off and {h.owner} is emailed.</span><Button size="sm" onClick={() => setHookId(h.id)}>Open endpoint</Button></span>
          </Alert>
        ))}
        {tab === 'hooks' && (
          <div className="vela-card settings-card">
            {api.hooks.length === 0 ? <Empty title="No endpoints">Add an endpoint to receive events.</Empty> : (
              <Table rows={api.hooks} onRowClick={(h) => setHookId(h.id)} columns={[
                { key: 'url', label: 'Endpoint', render: (h) => <span className="row"><span className="mono truncate settings-url">{h.url}</span>{!h.on && <Chip>Paused</Chip>}</span> },
                { key: 'events', label: 'Events', width: 90, render: (h) => <span className="muted ez-mono">{h.events.length}</span> },
                { key: 'rate', label: 'Success (7d)', width: 110, render: (h) => <span className={`ez-mono ${h.status === 'bad' ? 'bad' : 'muted'}`}>{h.rate}</span> },
                { key: 'last', label: 'Last delivery', width: 160, render: (h) => <span className="row small">{h.status === 'bad' && <TriangleAlert strokeWidth={1.8} size={14} className="bad" aria-hidden="true" />}<span className="muted ez-mono">{h.last}</span></span> },
              ]} />
            )}
          </div>
        )}
        {tab === 'sandbox' && (
          <div className="stack settings-gap20">
            <Group title="Sandbox workspace" desc="A copy of your workspace with test data. Webhooks and emails never reach real customers.">
              <Row label="Sandbox"><Switch on={api.sandbox.on} onChange={(v) => { setApi((a) => ({ ...a, sandbox: { ...a.sandbox, on: v } })); toast(v ? 'Sandbox turned on' : 'Sandbox turned off') }} label="Sandbox" /></Row>
              {api.sandbox.on && <>
                <Row label="Sandbox URL" auto><KeyField value="acme-sandbox.ezydesk.app" /></Row>
                <Row label="Test key" auto><KeyField value="ezy_test_3c9Fh2kWq8Lm" display="ezy_test_…q8Lm" /></Row>
                <Row label="Last reset" desc="Copies products, tags, shifts and settings. No customer data." auto><span className="muted small ez-mono">{api.sandbox.reset}</span><Button size="sm" onClick={() => { setApi((a) => ({ ...a, sandbox: { ...a.sandbox, reset: 'Today 10:40' } })); toast('Sandbox reset from your live settings') }}>Reset sandbox</Button></Row>
              </>}
            </Group>
            <Group title="Quick start" pad>
              <Code>{`curl https://api.ezydesk.app/v1/requests \\
  -H "Authorization: Bearer ezy_test_3c9Fh2kWq8Lm" \\
  -d product=acme-crm -d subject="Export fails"`}</Code>
            </Group>
          </div>
        )}
      </div>
      {hook && <HookDrawer key={hookId} hook={hook} onClose={() => setHookId(null)}
        onToggle={(on) => { patchHook(hook.id, { on }); toast(on ? 'Endpoint resumed' : 'Endpoint paused. No events are sent to it.') }}
        onLog={(log) => patchHook(hook.id, { log })}
        onDelete={() => { setDelHook(hook); setHookId(null) }}
        onSave={(h) => {
          if (h.id) patchHook(h.id, { url: h.url, events: h.events })
          else { setApi((a) => ({ ...a, hooks: [...a.hooks, { ...h, id: Date.now(), on: true, status: 'ok', rate: '—', last: 'No deliveries yet', owner: 'Rafi Hasan', log: [] }] })); logAudit('API', 'Added webhook', h.url.replace('https://', ''), { after: `${h.events.length} events`, to: '/settings/api?tab=hooks' }) }
          setHookId(null); toast(h.id ? 'Endpoint saved' : 'Endpoint added')
        }} />}
      <Confirm open={!!delHook} onClose={() => setDelHook(null)} title="Delete this endpoint?" confirmLabel="Delete endpoint" danger
        onConfirm={() => { setApi((a) => ({ ...a, hooks: a.hooks.filter((h) => h.id !== delHook.id) })); toast('Endpoint deleted') }}>
        No more events are sent to {delHook?.url}. Its delivery log is removed. This can’t be undone.
      </Confirm>
      <Modal open={!!creating} onClose={close} title={created ? 'Copy your API key' : 'Create API key'} width={520}
        footer={created ? <Button variant="primary" onClick={close}>Done</Button>
          : <><Button onClick={close}>Cancel</Button><Button variant="primary" disabled={!creating?.name.trim()} onClick={create}>Create key</Button></>}>
        {created ? (
          <div className="stack">
            <div className="row small"><KeyRound strokeWidth={1.8} size={16} className="warn" aria-hidden="true" /><span>You won’t see this key again. Store it somewhere safe.</span></div>
            <div className="row"><Input readOnly value={created} className="mono" aria-label="New API key" /><CopyButton text={created} variant="default" size="md" /></div>
          </div>
        ) : creating && (
          <div className="stack">
            <Field label="Name"><Input value={creating.name} onChange={(e) => setCreating({ ...creating, name: e.target.value })} placeholder="e.g. Billing service" autoFocus /></Field>
            <Field label="Access">
              <div className="vela-card settings-card">
                <Table rows={SCOPE_AREAS.map((a) => ({ id: a, a }))} columns={[
                  { key: 'a', label: 'Area' },
                  { key: 's', label: 'Access', width: 220, render: (r) => <Segmented size="sm" value={creating.scopes[r.a]} onChange={(v) => setCreating({ ...creating, scopes: { ...creating.scopes, [r.a]: v } })} items={[{ id: 'none', label: 'None' }, { id: 'read', label: 'Read' }, { id: 'write', label: 'Write' }]} /> },
                ]} />
              </div>
            </Field>
            <Field label="Expires"><Select value={creating.expires} onChange={(e) => setCreating({ ...creating, expires: e.target.value })} options={Object.keys(EXPIRES)} /></Field>
          </div>
        )}
      </Modal>
    </SettingsPage>
  )
}

/* ---------------- Audit log ---------------- */
const ACTOR_IC = { ai: Bot, key: KeyRound, support: Headset }
const ActorIcon = ({ r }) => {
  if (r.kind === 'member') return <Avatar name={r.actor} size={24} />
  const Ic = ACTOR_IC[r.kind] ?? KeyRound
  return <span className="settings-source-ic settings-source-ic--sm"><Ic strokeWidth={1.8} size={14} aria-hidden="true" /></span>
}
const ACTOR_TYPE = { ai: 'AI agent', key: 'API key', support: 'EzyDesk support', member: 'Member' }
const CATS = ['All categories', 'Settings', 'Members', 'Security', 'Support access', 'Products', 'Identity tags', 'Shifts', 'API', 'AI agents']
const RANGE = { '7d': 7, '30d': 30, '90d': 90 }

export function Audit() {
  const navigate = useNavigate()
  const [audit] = useStore(auditStore)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All categories')
  const [actor, setActor] = useState('Anyone')
  const [range, setRange] = useState('30d')
  const [open, setOpen] = useState(null)
  const [exp, setExp] = useState(false)
  const actors = ['Anyone', ...new Set(audit.map((a) => a.actor))]
  const rows = audit.filter((r) => r.age < RANGE[range] && (cat === 'All categories' || r.cat === cat) && (actor === 'Anyone' || r.actor === actor)
    && `${r.action} ${r.target}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <SettingsPage wide title="Audit log" subtitle="Every change by members, API keys, AI agents and EzyDesk support"
      actions={<Button icon={Download} disabled={!rows.length} onClick={() => setExp(true)}>Export CSV</Button>}>
      <div className="vela-card settings-card">
        <div className="settings-toolbar">
          <Input icon={Search} placeholder="Search actions" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search actions" />
          <Select value={actor} onChange={(e) => setActor(e.target.value)} options={actors} aria-label="Actor" />
          <Select value={cat} onChange={(e) => setCat(e.target.value)} options={CATS} aria-label="Category" />
          <span className="grow" />
          <Segmented value={range} onChange={setRange} items={[{ id: '7d', label: '7 days' }, { id: '30d', label: '30 days' }, { id: '90d', label: '90 days' }]} />
        </div>
        {rows.length ? (
          <Table rows={rows} onRowClick={setOpen} columns={[
            { key: 't', label: 'Time', width: 130, render: (r) => <span className="muted small ez-mono">{r.t}</span> },
            { key: 'actor', label: 'Actor', width: 190, render: (r) => <span className="row"><ActorIcon r={r} /><span className="truncate">{r.actor}</span></span> },
            { key: 'action', label: 'Action', render: (r) => <span><span className="settings-b">{r.action}</span> <span className="muted">· {r.target}</span></span> },
            { key: 'cat', label: 'Category', width: 120, render: (r) => <span className="small muted">{r.cat}</span> },
          ]} />
        ) : <Empty title="No matching events">Try another filter or a longer period.</Empty>}
      </div>
      <Modal open={exp} onClose={() => setExp(false)} title="Export audit log" width={460}
        footer={<>
          <Button icon={Download} style={{ marginRight: 'auto' }} onClick={() => {
            const cell = (v) => `"${String(v).replace(/"/g, '""')}"`
            downloadText(`audit-log-${range}.csv`, ['Time,Actor,Actor type,Category,Action,Target,Before,After,IP address', ...rows.map((r) => [r.t, r.actor, ACTOR_TYPE[r.kind] ?? 'Member', r.cat, r.action, r.target, r.before, r.after, r.ip].map(cell).join(','))].join('\n'))
            setExp(false); toast(`${rows.length} events downloaded`)
          }}>Download now</Button>
          <Button onClick={() => setExp(false)}>Cancel</Button>
          <Button variant="primary" icon={Mail} onClick={() => { setExp(false); logAudit('Security', 'Exported audit log', `${rows.length} events`, { to: '/settings/audit' }); toast(`The CSV of ${rows.length} events will be emailed to rafi@acme.com in a few minutes`) }}>Email CSV</Button>
        </>}>
        <div className="stack">
          <div className="small">The export has the <span className="ez-mono">{rows.length}</span> events that match the filters shown now:</div>
          <dl className="settings-kv">
            <dt>Period</dt><dd>Last {RANGE[range]} days</dd>
            <dt>Actor</dt><dd>{actor}</dd>
            <dt>Category</dt><dd>{cat}</dd>
            {q && <><dt>Search</dt><dd>“{q}”</dd></>}
          </dl>
          <div className="xs muted">Emailed as a CSV link that works for 3 days. Large exports are emailed only.</div>
        </div>
      </Modal>
      {open && (
        <Drawer open onClose={() => setOpen(null)} title={open.action}
          footer={<><Button onClick={() => setOpen(null)}>Close</Button>{open.to && <Button variant="primary" icon={ArrowRight} onClick={() => navigate(open.to)}>Open {open.cat === 'AI agents' && open.to.startsWith('/projects') ? 'card' : 'target'}</Button>}</>}>
          <div className="stack settings-gap18">
            <dl className="settings-kv">
              <dt>When</dt><dd>{open.t} · Asia/Dhaka</dd>
              <dt>Actor</dt><dd className="row"><ActorIcon r={open} />{open.actor}{open.kind === 'ai' && <Chip tone="acc">AI agent</Chip>}{open.kind === 'key' && <Chip>API key</Chip>}{open.kind === 'support' && <Chip>EzyDesk support</Chip>}</dd>
              <dt>Category</dt><dd>{open.cat}</dd>
              <dt>Target</dt><dd>{open.target}</dd>
              <dt>IP address</dt><dd className="mono">{open.ip}</dd>
            </dl>
            <Field label="Change">
              <div className="settings-diff"><div className="old">− {open.before}</div><div className="new">+ {open.after}</div></div>
            </Field>
            {open.kind === 'support' && <span className="muted small">EzyDesk staff can open your workspace only while support access is on. Turn it off in Settings › Security.</span>}
            {open.kind === 'ai' && <div className="row between"><span className="muted small">Ran with the permissions of the member who assigned the agent. Undo from AI agents › Action log.</span><Button size="sm" onClick={() => navigate(open.entry ? `/ai/log?entry=${open.entry}` : '/ai/log')}>Open in action log</Button></div>}
          </div>
        </Drawer>
      )}
    </SettingsPage>
  )
}
