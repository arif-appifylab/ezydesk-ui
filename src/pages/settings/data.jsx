// Imports, API & webhooks, Audit log
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Download, SquareKanban, FileSpreadsheet, ListChecks, CircleCheckBig, Layers, Send, TriangleAlert, Bot, KeyRound } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Table, Avatar, Modal, Drawer, Field, Checkbox, Progress, Empty } from '../../components/ui'
import { SettingsPage, Group, Row, Code, KeyField, CopyButton } from './kit'
import { toast } from './toast'

/* ---------------- Imports ---------------- */
const SOURCES = [
  { id: 'Trello', icon: SquareKanban, what: 'Boards, lists, cards, labels, comments' },
  { id: 'Jira', icon: Layers, what: 'Projects, issues, sprints, epics' },
  { id: 'Asana', icon: ListChecks, what: 'Projects, sections, tasks, subtasks' },
  { id: 'ClickUp', icon: CircleCheckBig, what: 'Spaces, lists, tasks, docs' },
  { id: 'CSV', icon: FileSpreadsheet, what: 'Contacts, companies, requests or cards' },
]
const HISTORY0 = [
  { id: 1, source: 'Trello', what: 'Board “Web App roadmap” → Web App', items: '412 cards', status: 'done', by: 'Lena Kraus', when: '12 Nov 2026' },
  { id: 2, source: 'CSV', what: 'contacts-export.csv → CRM contacts', items: '2,318 contacts', status: 'warn', note: '14 rows skipped', by: 'Sara Ali', when: '3 Nov 2026' },
  { id: 3, source: 'Jira', what: 'Project MOB → Mobile App', items: '1,096 issues', status: 'done', by: 'Kai Chen', when: '28 Oct 2026' },
  { id: 4, source: 'Asana', what: 'Billing ops → Billing board', items: '183 tasks', status: 'done', by: 'Arif Sarkar', when: '21 Oct 2026' },
]

function ImportWizard({ source, onClose, onStart }) {
  const [step, setStep] = useState(0)
  const [src, setSrc] = useState(source ?? 'Trello')
  const [file, setFile] = useState(null)
  const steps = ['Source', 'Map', 'Review']
  return (
    <Modal open onClose={onClose} title={`Import from ${src}`} width={560}
      footer={<>
        {step > 0 && <Button onClick={() => setStep(step - 1)} style={{ marginRight: 'auto' }}>Back</Button>}
        <Button onClick={onClose}>Cancel</Button>
        {step < 2 ? <Button variant="primary" disabled={step === 0 && src === 'CSV' && !file} onClick={() => setStep(step + 1)}>Continue</Button> : <Button variant="primary" onClick={() => onStart(src)}>Start import</Button>}
      </>}>
      <div className="settings-steps">{steps.map((s, i) => <span key={s} className={i <= step ? 'on' : ''} />)}</div>
      <div className="muted xs settings-stepline">Step <span className="ez-mono">{step + 1} of 3</span> · {steps[step]}</div>
      {step === 0 && (
        <div className="stack">
          <Field label="Source"><Select value={src} onChange={(e) => setSrc(e.target.value)} options={SOURCES.map((s) => s.id)} /></Field>
          {src === 'CSV'
            ? <Field label="File" hint="UTF-8, first row is the header.">{file ? <span className="row small"><FileSpreadsheet strokeWidth={1.8} size={16} className="faint" aria-hidden="true" />{file}<Button size="sm" variant="ghost" onClick={() => setFile(null)}>Change</Button></span> : <Button icon={FileSpreadsheet} onClick={() => setFile('store-customers-nov.csv · 1,204 rows')}>Choose CSV file</Button>}</Field>
            : <Field label="Account" hint={`Connected as lena@acme.com`}><Chip tone="ok">{src} connected</Chip></Field>}
          {src !== 'CSV' && <Field label={src === 'Trello' ? 'Board' : 'Project'}><Select options={src === 'Trello' ? ['Mobile release plan', 'Design backlog', 'Support escalations'] : ['WEB — Web platform', 'API — Public API', 'OPS — Operations']} /></Field>}
        </div>
      )}
      {step === 1 && (
        <div className="stack">
          <Field label="Import into"><Select options={src === 'CSV' ? ['CRM contacts', 'CRM companies', 'Requests', 'Project cards'] : ['New space: Mobile release plan', 'Web App', 'Mobile App', 'Billing board']} /></Field>
          <div className="vela-card settings-card">
            <Table rows={[{ id: 1, a: 'To do', b: 'Backlog' }, { id: 2, a: 'Doing', b: 'In progress' }, { id: 3, a: 'Review', b: 'In review' }, { id: 4, a: 'Done', b: 'Done' }]} columns={[
              { key: 'a', label: src === 'CSV' ? 'Column' : `${src} list / status` },
              { key: 'b', label: 'EzyDesk status', width: 200, render: (r) => <Select defaultValue={r.b} options={['Backlog', 'In progress', 'In review', 'Done', 'Deployed']} /> },
            ]} />
          </div>
          <label className="row small"><Checkbox checked label="Match members by email" />Match members by email</label>
          <label className="row small"><Checkbox checked label="Import comments and attachments" />Import comments and attachments</label>
        </div>
      )}
      {step === 2 && (
        <div className="stack">
          <dl className="settings-kv">
            <dt>Source</dt><dd>{src}</dd>
            <dt>Items</dt><dd>{src === 'CSV' ? '~1,200 rows' : '238 cards · 61 comments · 19 attachments'}</dd>
            <dt>{src === 'CSV' ? 'Matching' : 'Members'}</dt><dd>{src === 'CSV' ? 'By email · existing contacts are updated, not duplicated' : '5 matched · 1 will be added as guest'}</dd>
            <dt>Into</dt><dd>{src === 'CSV' ? 'CRM contacts' : 'New space: Mobile release plan'}</dd>
          </dl>
          <div className="muted small">Imports run in the background. You’ll get a notification when it’s done.</div>
        </div>
      )}
    </Modal>
  )
}

export function Imports() {
  const [history, setHistory] = useState(HISTORY0)
  const [wizard, setWizard] = useState(null)
  return (
    <SettingsPage form={false} title="Imports" subtitle="Bring in work from other tools"
      actions={<Button variant="primary" icon={Plus} onClick={() => setWizard('Trello')}>New import</Button>}>
      <Group title="Import from">
        <div className="grid settings-sources">
          {SOURCES.map((s) => (
            <div key={s.id} className="settings-source">
              <div className="row"><span className="settings-source-ic"><s.icon strokeWidth={1.8} aria-hidden="true" /></span><b>{s.id}</b></div>
              <div className="muted small grow">{s.what}</div>
              <div><Button size="sm" onClick={() => setWizard(s.id)}>Import</Button></div>
            </div>
          ))}
        </div>
      </Group>
      <Group title="History">
        <Table rows={history} columns={[
          { key: 'what', label: 'Import', render: (r) => <span><span className="settings-name">{r.what}</span><span className="ez-meta">{r.source} · <span className="ez-mono">{r.when}</span> · {r.by}</span></span> },
          { key: 'items', label: 'Items', width: 130, render: (r) => <span className="muted">{r.items}</span> },
          { key: 'status', label: 'Status', width: 150, render: (r) => r.status === 'running'
            ? <span className="stack sm settings-gap4"><span className="small">Importing… <span className="ez-mono">38%</span></span><Progress value={38} /></span>
            : r.status === 'warn' ? <Chip tone="warn">{r.note}</Chip> : <span className="small muted">Completed</span> },
        ]} />
      </Group>
      {wizard && <ImportWizard source={wizard} onClose={() => setWizard(null)} onStart={(src) => {
        const id = Date.now()
        setTimeout(() => { setHistory((h) => h.map((x) => (x.id === id ? { ...x, status: 'done' } : x))); toast(`${src} import finished`) }, 4000)
        setHistory([{ id, source: src, what: src === 'CSV' ? 'upload.csv → CRM contacts' : 'Board “Mobile release plan” → new space', items: src === 'CSV' ? '~1,200 rows' : '238 cards', status: 'running', by: 'Rafi Hasan', when: 'Just now' }, ...history])
        setWizard(null)
        toast(`${src} import started. You will be notified when it is done.`)
      }} />}
    </SettingsPage>
  )
}

/* ---------------- API & webhooks ---------------- */
const KEYS0 = [
  { id: 1, name: 'Website signup sync', key: 'ezy_live_…4f2a', scopes: 'CRM: write', by: 'Sara Ali', created: '2 Sep 2026', used: '3 min ago' },
  { id: 2, name: 'Billing service', key: 'ezy_live_…9c1d', scopes: 'Requests, CRM: write', by: 'Lena Kraus', created: '18 Jul 2026', used: '1 hour ago' },
  { id: 3, name: 'Data warehouse export', key: 'ezy_live_…02be', scopes: 'All: read', by: 'Arif Sarkar', created: '4 May 2026', used: 'Yesterday' },
  { id: 4, name: 'Old Zapier key', key: 'ezy_live_…7a90', scopes: 'All: write', by: 'Rafi Hasan', created: '9 Jan 2026', used: '64 days ago' },
]
const EVENTS = {
  Chat: ['thread.created', 'thread.assigned', 'thread.resolved', 'thread.product_changed'],
  Requests: ['request.created', 'request.status_changed', 'request.resolved'],
  Projects: ['card.created', 'card.moved', 'card.comment_added'],
  CRM: ['contact.created', 'contact.tag_changed', 'deal.stage_changed'],
  Team: ['shift.started', 'shift.ended', 'handover.created'],
  Other: ['meeting.completed', 'incident.created'],
}
const HOOKS0 = [
  { id: 1, url: 'https://api.acme.com/hooks/ezydesk', events: ['request.created', 'request.status_changed', 'card.moved', 'contact.tag_changed'], status: 'ok', rate: '99.8%', last: '200 · 1 min ago' },
  { id: 2, url: 'https://hooks.slack.com/services/T04…/B07…', events: ['incident.created'], status: 'ok', rate: '100%', last: '200 · 6 days ago' },
  { id: 3, url: 'https://warehouse.acme.com/ingest', events: ['thread.resolved', 'meeting.completed'], status: 'bad', rate: '72.4%', last: '503 · 14 min ago' },
]
const DELIVERIES = [
  { id: 1, ev: 'request.status_changed', code: 200, ms: 182, when: '11:28:04' },
  { id: 2, ev: 'card.moved', code: 200, ms: 140, when: '11:27:51' },
  { id: 3, ev: 'request.created', code: 500, ms: 2012, when: '11:02:37' },
  { id: 4, ev: 'contact.tag_changed', code: 200, ms: 96, when: '10:58:12' },
]

function KeysTab({ keys, setKeys }) {
  const [revoke, setRevoke] = useState(null)
  return (
    <>
      <div className="vela-card settings-card">
        <Table rows={keys} columns={[
          { key: 'name', label: 'Name', render: (k) => <span><span className="settings-name">{k.name}</span><span className="ez-meta">Created <span className="ez-mono">{k.created}</span> by {k.by}</span></span> },
          { key: 'key', label: 'Key', width: 140, render: (k) => <span className="mono muted">{k.key}</span> },
          { key: 'scopes', label: 'Access', width: 170, render: (k) => <span className="small">{k.scopes}</span> },
          { key: 'used', label: 'Last used', width: 110, render: (k) => <span className={`ez-mono ${k.used.includes('days') ? 'warn small' : 'muted small'}`}>{k.used}</span> },
          { key: 'a', label: '', width: 80, align: 'right', render: (k) => <Button size="sm" variant="ghost" className="danger" onClick={() => setRevoke(k)}>Revoke</Button> },
        ]} />
      </div>
      <Modal open={!!revoke} onClose={() => setRevoke(null)} title="Revoke API key" width={440}
        footer={<><Button onClick={() => setRevoke(null)}>Cancel</Button><Button variant="primary" onClick={() => { setKeys(keys.filter((k) => k.id !== revoke.id)); toast(`${revoke.name} revoked`); setRevoke(null) }}>Revoke key</Button></>}>
        <p>Apps using <b>{revoke?.name}</b> will stop working immediately. This can’t be undone.</p>
      </Modal>
    </>
  )
}

function HookDrawer({ hook, onClose, onSave }) {
  const [tab, setTab] = useState('events')
  const [url, setUrl] = useState(hook.url ?? '')
  const [events, setEvents] = useState(hook.events ?? [])
  const [log, setLog] = useState(DELIVERIES)
  const toggle = (e, on) => setEvents((xs) => (on ? [...xs, e] : xs.filter((x) => x !== e)))
  return (
    <Drawer open onClose={onClose} title={hook.id ? 'Webhook endpoint' : 'Add endpoint'}
      footer={<>{hook.id && <Button icon={Send} style={{ marginRight: 'auto' }} onClick={() => { setLog([{ id: Date.now(), ev: 'test.ping', code: hook.status === 'bad' ? 503 : 200, ms: 120, when: 'Just now' }, ...log]); setTab('log'); toast(hook.status === 'bad' ? 'Test event failed: 503 from the endpoint' : 'Test event delivered: 200 OK') }}>Send test event</Button>}<Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!/^https:\/\/.+/.test(url) || !events.length} onClick={() => onSave({ ...hook, url, events })}>{hook.id ? 'Save' : 'Add endpoint'}</Button></>}>
      <div className="stack settings-gap16">
        <Field label="Endpoint URL"><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className="mono" /></Field>
        {hook.id && <Field label="Signing secret" hint="Verify the EzyDesk-Signature header with this secret."><KeyField value="whsec_7Pq2xL9vRk3mN8sT" display="whsec_••••••••••••8sT" /></Field>}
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
          <div className="vela-card settings-card">
            {log.map((x) => (
              <div key={x.id} className="settings-list-row">
                <Chip tone={x.code < 300 ? 'ok' : 'bad'}><span className="ez-mono">{x.code}</span></Chip>
                <span className="mono small grow">{x.ev}</span>
                <span className="muted xs ez-mono">{x.ms} ms</span>
                <span className="muted xs ez-mono">{x.when}</span>
                {x.code >= 300 && <Button size="sm" variant="ghost" onClick={() => { setLog(log.map((y) => (y.id === x.id ? { ...y, code: 200, ms: 164, when: 'Just now' } : y))); toast('Delivered on retry: 200 OK') }}>Retry</Button>}
              </div>
            ))}
          </div>
        )}
      </div>
    </Drawer>
  )
}

function HooksTab({ hooks, onOpen }) {
  return (
    <div className="vela-card settings-card">
      <Table rows={hooks} onRowClick={onOpen} columns={[
        { key: 'url', label: 'Endpoint', render: (h) => <span className="mono truncate settings-url">{h.url}</span> },
        { key: 'events', label: 'Events', width: 90, render: (h) => <span className="muted ez-mono">{h.events.length}</span> },
        { key: 'rate', label: 'Success (7d)', width: 110, render: (h) => <span className={`ez-mono ${h.status === 'bad' ? 'bad' : 'muted'}`}>{h.rate}</span> },
        { key: 'last', label: 'Last delivery', width: 150, render: (h) => <span className="row small">{h.status === 'bad' && <TriangleAlert strokeWidth={1.8} size={14} className="bad" aria-hidden="true" />}<span className="muted ez-mono">{h.last}</span></span> },
      ]} />
    </div>
  )
}

function SandboxTab() {
  const [on, setOn] = useState(true)
  const [reset, setReset] = useState('2 Nov 2026')
  return (
    <div className="stack settings-gap20">
      <Group title="Sandbox workspace" desc="A copy of your workspace with test data. Webhooks and emails never reach real customers.">
        <Row label="Sandbox"><Switch on={on} onChange={setOn} label="Sandbox" /></Row>
        {on && <>
          <Row label="Sandbox URL" auto><KeyField value="acme-sandbox.ezydesk.app" /></Row>
          <Row label="Test key" auto><KeyField value="ezy_test_3c9Fh2kWq8Lm" display="ezy_test_…q8Lm" /></Row>
          <Row label="Last reset" desc="Copies products, tags, shifts and settings. No customer data." auto><span className="muted small ez-mono">{reset}</span><Button size="sm" onClick={() => { setReset('Today, just now'); toast('Sandbox reset from your live settings') }}>Reset sandbox</Button></Row>
        </>}
      </Group>
      <Group title="Quick start" pad>
        <Code>{`curl https://api.ezydesk.app/v1/requests \\
  -H "Authorization: Bearer ezy_test_3c9Fh2kWq8Lm" \\
  -d product=acme-crm -d subject="Export fails"`}</Code>
      </Group>
    </div>
  )
}

const SCOPE_AREAS = ['Chat', 'Requests', 'Projects', 'CRM', 'Calendar', 'Team & shifts', 'Knowledge Base', 'Reports']

export function Api() {
  const [tab, setTab] = useState('keys')
  const [keys, setKeys] = useState(KEYS0)
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState(null)
  const [name, setName] = useState('')
  const [hook, setHook] = useState(null)
  const [hooks, setHooks] = useState(HOOKS0)
  const create = () => {
    const full = 'ezy_live_' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12)
    setKeys([{ id: Date.now(), name, key: `ezy_live_…${full.slice(-4)}`, scopes: 'Requests: write', by: 'Rafi Hasan', created: '17 Nov 2026', used: 'Never' }, ...keys])
    setCreated(full)
  }
  const close = () => { setCreating(false); setCreated(null); setName('') }
  return (
    <SettingsPage wide form={false} title="API & webhooks" subtitle="Connect your own systems to EzyDesk"
      actions={tab === 'keys' ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Create API key</Button>
        : tab === 'hooks' ? <Button variant="primary" icon={Plus} onClick={() => setHook({})}>Add endpoint</Button> : null}>
      <div>
        <Tabs value={tab} onChange={setTab} items={[{ id: 'keys', label: 'API keys' }, { id: 'hooks', label: 'Webhooks' }, { id: 'sandbox', label: 'Sandbox' }]} />
        {tab === 'keys' && <KeysTab keys={keys} setKeys={setKeys} />}
        {tab === 'hooks' && <HooksTab hooks={hooks} onOpen={setHook} />}
        {tab === 'sandbox' && <SandboxTab />}
      </div>
      {hook && <HookDrawer hook={hook} onClose={() => setHook(null)} onSave={(h) => {
        setHooks(h.id ? hooks.map((x) => (x.id === h.id ? h : x)) : [...hooks, { ...h, id: Date.now(), status: 'ok', rate: '—', last: 'No deliveries yet' }])
        setHook(null); toast(h.id ? 'Endpoint saved' : 'Endpoint added')
      }} />}
      <Modal open={creating} onClose={close} title={created ? 'Copy your API key' : 'Create API key'} width={520}
        footer={created ? <Button variant="primary" onClick={close}>Done</Button>
          : <><Button onClick={close}>Cancel</Button><Button variant="primary" disabled={!name} onClick={create}>Create key</Button></>}>
        {created ? (
          <div className="stack">
            <div className="row small"><KeyRound strokeWidth={1.8} size={16} className="warn" aria-hidden="true" /><span>You won’t see this key again. Store it somewhere safe.</span></div>
            <div className="row"><Input readOnly value={created} className="mono" /><CopyButton text={created} variant="default" size="md" /></div>
          </div>
        ) : (
          <div className="stack">
            <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Billing service" autoFocus /></Field>
            <Field label="Access">
              <div className="vela-card settings-card">
                <Table rows={SCOPE_AREAS.map((a) => ({ id: a, a }))} columns={[
                  { key: 'a', label: 'Area' },
                  { key: 'r', label: 'Read', width: 70, align: 'center', render: () => <span className="settings-inline"><Checkbox checked label="Read" /></span> },
                  { key: 'w', label: 'Write', width: 70, align: 'center', render: (r) => <span className="settings-inline"><Checkbox checked={r.a === 'Requests'} label="Write" /></span> },
                ]} />
              </div>
            </Field>
            <Field label="Expires"><Select options={['Never', 'In 30 days', 'In 90 days', 'In 1 year']} /></Field>
          </div>
        )}
      </Modal>
    </SettingsPage>
  )
}

/* ---------------- Audit log ---------------- */
const AUDIT = [
  { id: 1, t: 'Today 10:38', actor: 'Rafi Hasan', kind: 'member', cat: 'Settings', action: 'Renamed section', target: 'Tickets → Requests', ip: '103.92.84.17', before: 'Tickets', after: 'Requests' },
  { id: 2, t: 'Today 10:32', actor: 'Triage agent', kind: 'ai', cat: 'AI agents', action: 'Updated card', target: 'WEB-258 · priority → High', ip: '—', before: 'Priority: none', after: 'Priority: High' },
  { id: 3, t: 'Today 10:15', actor: 'Arif Sarkar', kind: 'member', cat: 'Members', action: 'Changed role', target: 'Kai Chen · Agent → Developer', ip: '103.92.84.22', before: 'Agent', after: 'Developer' },
  { id: 4, t: 'Today 09:40', actor: 'Rafi Hasan', kind: 'member', cat: 'Products', action: 'Added URL rule', target: 'Acme CRM · docs.acmecrm.com', ip: '103.92.84.17', before: '—', after: 'Domain is docs.acmecrm.com' },
  { id: 5, t: 'Today 08:40', actor: 'Website forms', kind: 'key', cat: 'API', action: 'Created request', target: '#1028 · API rate limit errors on /payments', ip: '34.118.2.90', before: '—', after: 'Request #1028' },
  { id: 6, t: 'Yesterday 18:31', actor: 'Rafi Hasan', kind: 'member', cat: 'Identity tags', action: 'Created tag', target: 'Beta tester', ip: '103.92.84.17', before: '—', after: 'Beta tester (Plan contains “Beta”)' },
  { id: 7, t: 'Yesterday 17:05', actor: 'Arif Sarkar', kind: 'member', cat: 'Shifts', action: 'Changed shift hours', target: 'Evening · 14:00–22:00', ip: '103.92.84.22', before: '15:00–23:00', after: '14:00–22:00' },
  { id: 8, t: 'Yesterday 14:48', actor: 'Lena Kraus', kind: 'member', cat: 'API', action: 'Added webhook', target: 'warehouse.acme.com/ingest', ip: '103.92.84.31', before: '—', after: '2 events' },
  { id: 9, t: 'Yesterday 09:12', actor: 'Arif Sarkar', kind: 'member', cat: 'Security', action: 'Required 2FA', target: 'Admins', ip: '103.92.84.22', before: 'Nobody', after: 'Admins' },
  { id: 10, t: '15 Nov 22:40', actor: 'Mina Roy', kind: 'member', cat: 'Security', action: 'Signed in from new device', target: 'Chrome on Android', ip: '45.251.231.8', before: '—', after: '—' },
  { id: 11, t: '15 Nov 16:03', actor: 'Sara Ali', kind: 'member', cat: 'Members', action: 'Invited member', target: 'nadia@acme.com · Agent', ip: '103.92.84.40', before: '—', after: 'Invite sent' },
  { id: 12, t: '14 Nov 11:20', actor: 'CRM updater', kind: 'ai', cat: 'AI agents', action: 'Changed identity tag', target: 'Marco Rossi · Acme CRM → Client', ip: '—', before: 'Trial', after: 'Client' },
]
const ActorIcon = ({ r }) => r.kind === 'member' ? <Avatar name={r.actor} size={24} />
  : <span className="settings-source-ic settings-source-ic--sm">{r.kind === 'ai' ? <Bot strokeWidth={1.8} size={14} aria-hidden="true" /> : <KeyRound strokeWidth={1.8} size={14} aria-hidden="true" />}</span>

export function Audit() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All categories')
  const [actor, setActor] = useState('Anyone')
  const [open, setOpen] = useState(null)
  const actors = ['Anyone', ...new Set(AUDIT.map((a) => a.actor))]
  const rows = AUDIT.filter((r) => (cat === 'All categories' || r.cat === cat) && (actor === 'Anyone' || r.actor === actor)
    && `${r.action} ${r.target}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <SettingsPage wide form={false} title="Audit log" subtitle="Every change by members, API keys and AI agents"
      actions={<Button icon={Download} onClick={() => toast(`Exported ${rows.length} events as CSV`)}>Export CSV</Button>}>
      <div className="vela-card settings-card">
        <div className="settings-toolbar">
          <Input icon={Search} placeholder="Search actions" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select value={actor} onChange={(e) => setActor(e.target.value)} options={actors} />
          <Select value={cat} onChange={(e) => setCat(e.target.value)} options={['All categories', 'Settings', 'Members', 'Security', 'Products', 'Identity tags', 'Shifts', 'API', 'AI agents']} />
          <span className="grow" />
          <Segmented items={['7 days', '30 days', '90 days']} />
        </div>
        {rows.length ? (
          <Table rows={rows} onRowClick={setOpen} columns={[
            { key: 't', label: 'Time', width: 130, render: (r) => <span className="muted small ez-mono">{r.t}</span> },
            { key: 'actor', label: 'Actor', width: 190, render: (r) => <span className="row"><ActorIcon r={r} /><span className="truncate">{r.actor}</span></span> },
            { key: 'action', label: 'Action', render: (r) => <span><span className="settings-b">{r.action}</span> <span className="muted">· {r.target}</span></span> },
            { key: 'cat', label: 'Category', width: 120, render: (r) => <span className="small muted">{r.cat}</span> },
          ]} />
        ) : <Empty title="No matching events">Try another filter.</Empty>}
      </div>
      {open && (
        <Drawer open onClose={() => setOpen(null)} title={open.action}>
          <div className="stack settings-gap18">
            <dl className="settings-kv">
              <dt>When</dt><dd>{open.t} · Asia/Dhaka</dd>
              <dt>Actor</dt><dd className="row"><ActorIcon r={open} />{open.actor}{open.kind === 'ai' && <Chip tone="acc">AI agent</Chip>}{open.kind === 'key' && <Chip>API key</Chip>}</dd>
              <dt>Category</dt><dd>{open.cat}</dd>
              <dt>Target</dt><dd>{open.target}</dd>
              <dt>IP address</dt><dd className="mono">{open.ip}</dd>
            </dl>
            <Field label="Change">
              <div className="settings-diff"><div className="old">− {open.before}</div><div className="new">+ {open.after}</div></div>
            </Field>
            {open.kind === 'ai' && <div className="row between"><span className="muted small">Ran with the permissions of the member who assigned the agent. Undo from AI & MCP → Action log.</span><Button size="sm" onClick={() => navigate('/ai/log')}>Action log</Button></div>}
          </div>
        </Drawer>
      )}
    </SettingsPage>
  )
}
