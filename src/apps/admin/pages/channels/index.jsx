import './channels.css'
import { useEffect, useState } from 'react'
import {
  CircleCheck, TriangleAlert, RefreshCw, Plus, Search, Send, Ban, Play, ExternalLink, Webhook, Undo2, Rocket, Mail, Trash2,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Tabs, Segmented, Input, Select, Field, Textarea, Modal, Progress, Empty,
} from '../../../../components/ui'
import { ORGS, orgById } from '../../data'

/* ---------- helpers ---------- */
const fmt = (n) => n.toLocaleString('en-US')
const initials = (n) => n.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
const orgName = (id) => orgById(id)?.name ?? id

function Org({ id, sub }) {
  const name = orgName(id)
  return (
    <span className="adm-channels-org">
      <span className="adm-channels-logo">{initials(name)}</span>
      <span><span className="truncate">{name}</span>{sub && <span className="muted xs">{sub}</span>}</span>
    </span>
  )
}

function useToast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 2800); return () => clearTimeout(t) }, [msg])
  const node = msg ? <div className="adm-channels-toast" role="status"><CircleCheck />{msg}</div> : null
  return [node, setMsg]
}

/** c: { title, body, label, danger, reason, reasonLabel, onYes(reason) } */
function Confirm({ c, onClose }) {
  const [reason, setReason] = useState('')
  if (!c) return null
  return (
    <Modal open onClose={onClose} title={c.title} width={470}
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant={c.danger ? 'danger' : 'primary'} disabled={c.reason && !reason.trim()} onClick={() => { c.onYes(reason.trim()); onClose() }}>{c.label}</Button>
      </>}>
      <div className="stack">
        <div style={{ fontSize: 13.5 }}>{c.body}</div>
        {c.reason && <Field label={c.reasonLabel ?? 'Reason'}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} style={{ minHeight: 70 }} placeholder="Shown in the audit log" /></Field>}
      </div>
    </Modal>
  )
}

const statusTone = { ok: 'ok', warn: 'warn', bad: 'bad' }

/* ---------- incidents (shared across providers) ---------- */
const PROVIDER_LABEL = { meta: 'Meta', messaging: 'Telegram, Viber & Twilio', email: 'Email delivery', widget: 'Chat widget & CDN' }
const INCIDENTS = [
  { id: 'i1', provider: 'meta', title: 'Instagram DM webhooks delayed', severity: 'Minor', status: 'Investigating', since: 'Today 09:40', affected: ['hoshi', 'acme', 'daraz-mart'],
    updates: [
      { when: 'Today 10:05', by: 'Tom Becker', text: 'Meta confirms delayed delivery of Instagram messaging webhooks. Messages arrive 30 to 90 seconds late; none lost so far.' },
      { when: 'Today 09:40', by: 'Alerting', text: 'Instagram webhook p95 latency above 30 s for 10 minutes.' },
    ] },
  { id: 'i2', provider: 'messaging', title: 'Twilio SMS delays to Grameenphone numbers', severity: 'Minor', status: 'Resolved', since: '16 Nov 14:10', resolved: '16 Nov 15:02', affected: ['daraz-mart', 'shikho'],
    updates: [{ when: '16 Nov 15:02', by: 'Tom Becker', text: 'Carrier route restored by Twilio. Queued messages delivered.' }] },
  { id: 'i3', provider: 'email', title: 'Elevated bounces from Outlook.com', severity: 'Minor', status: 'Resolved', since: '12 Nov 08:20', resolved: '12 Nov 11:45', affected: ['acme', 'rossi', 'northwind'],
    updates: [{ when: '12 Nov 11:45', by: 'Nadia Karim', text: 'Outlook.com throttling lifted after IP warm-up pause. Bounce rate back under 1%.' }] },
]

function Incidents({ provider, incidents, setIncidents, toast, confirm }) {
  const list = incidents.filter((i) => i.provider === provider)
  const [updating, setUpdating] = useState(null)
  const [text, setText] = useState('')
  const patch = (id, fn) => setIncidents((all) => all.map((i) => (i.id === id ? fn(i) : i)))
  return (
    <Panel title="Incidents" pad={false} className="adm-channels-section">
      {list.length === 0 && <Empty icon={CircleCheck} title="No incidents">Nothing reported for this provider in the last 30 days.</Empty>}
      <div style={{ padding: list.length ? 14 : 0 }}>
        {list.map((i) => (
          <div key={i.id} className="adm-channels-inc">
            <div className="row wrap">
              <b className="grow">{i.title}</b>
              <Chip tone={i.status === 'Resolved' ? 'ok' : i.status === 'Monitoring' ? 'info' : 'warn'}>{i.status}</Chip>
              <Chip>{i.severity}</Chip>
            </div>
            <div className="muted small" style={{ marginTop: 3 }}>Started {i.since}{i.resolved && ` · resolved ${i.resolved}`}</div>
            <div className="row wrap small" style={{ marginTop: 8 }}>
              <span className="muted">Affected orgs</span>
              {i.affected.map((a) => <Chip key={a}>{orgName(a)}</Chip>)}
            </div>
            {i.updates.slice(0, 2).map((u, k) => <div key={k} className="upd"><small>{u.when} · {u.by}</small>{u.text}</div>)}
            {i.status !== 'Resolved' && (
              <div className="row wrap" style={{ marginTop: 10 }}>
                <Button size="sm" icon={Send} onClick={() => { setUpdating(i); setText('') }}>Post update</Button>
                <Button size="sm" icon={Mail} onClick={() => confirm({
                  title: 'Notify affected orgs', label: 'Send notice',
                  body: <>Owners and admins of {i.affected.length} organizations ({i.affected.map(orgName).join(', ')}) get an in-app notice and email with the latest update.</>,
                  onYes: () => toast(`Notice sent to ${i.affected.length} organizations`),
                })}>Notify affected orgs</Button>
                {i.status === 'Investigating' && <Button size="sm" onClick={() => { patch(i.id, (x) => ({ ...x, status: 'Monitoring', updates: [{ when: 'Just now', by: 'Nadia Karim', text: 'Fix in place, monitoring.' }, ...x.updates] })); toast('Status set to monitoring') }}>Mark monitoring</Button>}
                <Button size="sm" variant="primary" icon={CircleCheck} onClick={() => confirm({
                  title: 'Resolve incident', label: 'Resolve', body: <>Mark <b>{i.title}</b> as resolved. Affected orgs see it as resolved in their channel settings.</>,
                  onYes: () => { patch(i.id, (x) => ({ ...x, status: 'Resolved', resolved: 'Just now', updates: [{ when: 'Just now', by: 'Nadia Karim', text: 'Resolved.' }, ...x.updates] })); toast('Incident resolved') },
                })}>Resolve</Button>
              </div>
            )}
          </div>
        ))}
      </div>
      <Modal open={!!updating} onClose={() => setUpdating(null)} title="Post update" width={500}
        footer={<><Button onClick={() => setUpdating(null)}>Cancel</Button><Button variant="primary" disabled={!text.trim()} onClick={() => { patch(updating.id, (x) => ({ ...x, updates: [{ when: 'Just now', by: 'Nadia Karim', text: text.trim() }, ...x.updates] })); setUpdating(null); toast('Update posted') }}>Post update</Button></>}>
        <Field label={updating?.title} hint="Visible to affected orgs in Settings → Channels."><Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="What changed since the last update?" /></Field>
      </Modal>
    </Panel>
  )
}

function DeclareModal({ open, provider, onClose, onCreate }) {
  const [title, setTitle] = useState('')
  const [sev, setSev] = useState('Minor')
  const [aff, setAff] = useState([])
  if (!open) return null
  const flip = (id) => setAff((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))
  return (
    <Modal open onClose={onClose} title={`Declare incident · ${PROVIDER_LABEL[provider]}`} width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!title.trim()} onClick={() => onCreate({ title: title.trim(), severity: sev, affected: aff })}>Declare incident</Button></>}>
      <div className="stack">
        <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: WhatsApp template sends failing" /></Field>
        <Field label="Severity"><Segmented items={['Minor', 'Major', 'Critical']} value={sev} onChange={setSev} /></Field>
        <Field label="Affected organizations" hint={`${aff.length} selected. They see a notice on the affected channel.`}>
          <div className="adm-channels-pick">
            {ORGS.map((o) => (
              <label key={o.id}><input type="checkbox" checked={aff.includes(o.id)} onChange={() => flip(o.id)} />{o.name}</label>
            ))}
          </div>
        </Field>
      </div>
    </Modal>
  )
}

/* ---------- Meta ---------- */
const PERMS = [
  { id: 'pages_messaging', use: 'Messenger conversations', access: 'Advanced', status: 'Approved', date: '14 Mar 2025' },
  { id: 'pages_manage_metadata', use: 'Page webhooks', access: 'Advanced', status: 'Approved', date: '14 Mar 2025' },
  { id: 'pages_read_engagement', use: 'Facebook comments', access: 'Advanced', status: 'Approved', date: '2 Jun 2025' },
  { id: 'pages_manage_engagement', use: 'Reply, hide, delete comments', access: 'Advanced', status: 'Approved', date: '2 Jun 2025' },
  { id: 'instagram_manage_messages', use: 'Instagram DMs, story replies', access: 'Advanced', status: 'Approved', date: '2 Jun 2025' },
  { id: 'instagram_manage_comments', use: 'Instagram comments', access: 'Advanced', status: 'Approved', date: '2 Jun 2025' },
  { id: 'whatsapp_business_messaging', use: 'WhatsApp Cloud API messages', access: 'Advanced', status: 'Approved', date: '19 Aug 2025' },
  { id: 'whatsapp_business_management', use: 'WABA, numbers, templates', access: 'Advanced', status: 'Approved', date: '19 Aug 2025' },
  { id: 'ads_read', use: 'Ad attribution on conversations', access: 'Standard', status: 'In review', date: 'Submitted 11 Nov 2026' },
]
const HOOKS = [
  { id: 'messenger', name: 'Messenger', success: '99.96%', p95: '1.2 s', events: 184220, last: 'Just now', tone: 'ok' },
  { id: 'instagram', name: 'Instagram', success: '99.71%', p95: '41 s', events: 96410, last: '12 s ago', tone: 'warn' },
  { id: 'whatsapp', name: 'WhatsApp Cloud API', success: '99.93%', p95: '0.9 s', events: 412800, last: 'Just now', tone: 'ok' },
]
const WABA = [
  { id: 'w1', org: 'daraz-mart', number: '+880 1711-402219', name: 'Bazar Mart', quality: 'High', tier: '100K / day', status: 'Connected', tpl: [42, 3, 2] },
  { id: 'w2', org: 'daraz-mart', number: '+880 1819-554310', name: 'Bazar Mart Care', quality: 'Medium', tier: '10K / day', status: 'Connected', tpl: [18, 1, 4] },
  { id: 'w3', org: 'shikho', number: '+880 9606-112233', name: 'Pathshala', quality: 'High', tier: '10K / day', status: 'Connected', tpl: [27, 0, 1] },
  { id: 'w4', org: 'acme', number: '+1 415-555-0182', name: 'Acme Support', quality: 'High', tier: 'Unlimited', status: 'Connected', tpl: [31, 2, 0] },
  { id: 'w5', org: 'hoshi', number: '+81 3-5555-0141', name: 'Hoshi', quality: 'High', tier: '100K / day', status: 'Connected', tpl: [22, 1, 1] },
  { id: 'w6', org: 'rossi', number: '+39 02 5555 0198', name: 'Rossi Labs', quality: 'Medium', tier: '1K / day', status: 'Connected', tpl: [6, 0, 2] },
  { id: 'w7', org: 'northwind', number: '+44 20 5555 0110', name: 'Northwind', quality: 'Low', tier: '1K / day', status: 'Flagged', tpl: [4, 0, 3] },
  { id: 'w8', org: 'lopez', number: '+52 55 5555 0177', name: 'Lopez Partners', quality: 'Low', tier: '250 / day', status: 'Restricted', tpl: [2, 0, 5] },
  { id: 'w9', org: 'kite', number: '+91 80 5555 0123', name: 'Kite HQ', quality: 'Not rated', tier: '250 / day', status: 'Pending verification', tpl: [0, 2, 0] },
]
const qTone = { High: 'ok', Medium: 'warn', Low: 'bad' }
const wTone = { Connected: 'ok', Flagged: 'warn', Restricted: 'bad', Disconnected: undefined, 'Pending verification': 'info' }
const REJECT = [['Variable at start or end of body', 7], ['Promotional content in utility category', 6], ['Missing sample values', 4], ['Duplicate of an existing template', 2]]

function Meta({ toast, confirm }) {
  const [hooks, setHooks] = useState(HOOKS)
  const [numbers, setNumbers] = useState(WABA)
  const [q, setQ] = useState('')
  const [quality, setQuality] = useState('All quality ratings')
  const rows = numbers.filter((n) => (quality === 'All quality ratings' || n.quality === quality) && `${orgName(n.org)} ${n.number} ${n.name}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <KpiRow items={[
        { label: 'Permissions approved', value: '8 / 9' },
        { label: 'Webhook success (24h)', value: '99.88%' },
        { label: 'WhatsApp numbers', value: numbers.filter((n) => n.status !== 'Disconnected').length },
        { label: 'Template approval (30d)', value: '87%', delta: '+3 pts', trend: 'up' },
        { label: 'Low quality numbers', value: numbers.filter((n) => n.quality === 'Low' && n.status !== 'Disconnected').length },
      ]} />
      <div className="grid g21 adm-channels-section">
        <Panel title="App & permissions" pad={false} actions={<Button size="sm" icon={ExternalLink} onClick={() => toast('Opened Meta App Dashboard in a new tab')}>App dashboard</Button>}>
          <div className="panel-body" style={{ borderBottom: '1px solid var(--line-2)' }}>
            <dl className="adm-channels-kv">
              <dt>App</dt><dd>EzyDesk Messaging · <span className="mono">App ID 6142…0917</span></dd>
              <dt>Graph API</dt><dd>v21.0 <span className="muted">· v19.0 sunsets 12 Feb 2027</span></dd>
              <dt>Business verification</dt><dd><Chip tone="ok">Verified</Chip></dd>
              <dt>Tech provider</dt><dd><Chip tone="ok">Approved</Chip> <span className="muted">WhatsApp embedded signup on</span></dd>
            </dl>
          </div>
          <Table columns={[
            { key: 'id', label: 'Permission', render: (r) => <span className="mono">{r.id}</span> },
            { key: 'use', label: 'Used for', render: (r) => <span className="muted">{r.use}</span> },
            { key: 'access', label: 'Access' },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'Approved' ? 'ok' : 'info'}>{r.status}</Chip> },
            { key: 'date', label: '', render: (r) => <span className="muted small">{r.date}</span> },
          ]} rows={PERMS} />
        </Panel>
        <Panel title="Webhook health" pad={false}>
          {hooks.map((h) => (
            <div key={h.id} className="adm-channels-hook">
              <Dot tone={h.tone} /><b className="grow">{h.name}</b>
              <div className="stat"><small>Success 24h</small><b>{h.success}</b></div>
              <div className="stat"><small>p95 latency</small><b style={{ color: h.tone === 'warn' ? 'var(--warn)' : undefined }}>{h.p95}</b></div>
              <div className="stat"><small>Events 24h</small><b>{fmt(h.events)}</b></div>
              <div className="row" style={{ width: '100%' }}>
                <span className="muted small grow">Last event {h.last}</span>
                <Button size="sm" icon={Webhook} onClick={() => toast(`Test event delivered to ${h.name} webhook in 640 ms`)}>Send test</Button>
                <Button size="sm" icon={RefreshCw} onClick={() => confirm({
                  title: `Resubscribe ${h.name} webhooks`, label: 'Resubscribe',
                  body: 'Re-registers webhook subscriptions for every connected page or account. Events keep flowing; duplicates are de-duplicated by message ID.',
                  onYes: () => { setHooks((all) => all.map((x) => (x.id === h.id ? { ...x, last: 'Just now' } : x))); toast(`${h.name} subscriptions refreshed for all orgs`) },
                })}>Resubscribe</Button>
              </div>
            </div>
          ))}
        </Panel>
      </div>
      <Panel title="WhatsApp Business numbers" pad={false} className="adm-channels-section">
        <div className="adm-channels-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search org, number or name" />
          <Select value={quality} onChange={(e) => setQuality(e.target.value)} options={['All quality ratings', 'High', 'Medium', 'Low', 'Not rated']} />
          <span className="muted small grow" style={{ textAlign: 'right' }}>{rows.length} numbers</span>
        </div>
        <Table columns={[
          { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} sub={r.name} /> },
          { key: 'number', label: 'Number', render: (r) => <span className="mono">{r.number}</span> },
          { key: 'quality', label: 'Quality', render: (r) => <Chip tone={qTone[r.quality]}>{r.quality}</Chip> },
          { key: 'tier', label: 'Messaging limit' },
          { key: 'tpl', label: 'Templates', render: (r) => <span className="small"><span style={{ color: 'var(--ok)' }}>{r.tpl[0]} approved</span><span className="muted"> · {r.tpl[1]} pending · {r.tpl[2]} rejected</span></span> },
          { key: 'status', label: 'Status', render: (r) => <Chip tone={wTone[r.status]}>{r.status}</Chip> },
          { key: 'act', label: '', align: 'right', render: (r) => (
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button size="sm" variant="ghost" iconOnly icon={ExternalLink} aria-label="Open in WhatsApp Manager" title="Open in WhatsApp Manager" onClick={() => toast(`Opened ${r.number} in WhatsApp Manager`)} />
              {r.status === 'Disconnected'
                ? <Button size="sm" icon={Play} onClick={() => { setNumbers((all) => all.map((x) => (x.id === r.id ? { ...x, status: 'Connected' } : x))); toast(`${r.number} reconnected`) }}>Reconnect</Button>
                : <Button size="sm" variant="ghost" icon={Ban} onClick={() => confirm({
                  title: 'Disconnect WhatsApp number', label: 'Disconnect', danger: true, reason: true,
                  body: <>{orgName(r.org)} stops receiving and sending on <b>{r.number}</b>. The number stays registered with Meta, so the org can reconnect it.</>,
                  onYes: () => { setNumbers((all) => all.map((x) => (x.id === r.id ? { ...x, status: 'Disconnected' } : x))); toast(`${r.number} disconnected`) },
                })}>Disconnect</Button>}
            </div>
          ) },
        ]} rows={rows} />
        {rows.length === 0 && <Empty title="No numbers match" />}
      </Panel>
      <div className="grid g2 adm-channels-section">
        <Panel title="Template approvals · last 30 days">
          <div className="row between small"><span>214 submitted</span><span className="muted">median review 4 h 10 min</span></div>
          <div className="adm-channels-split">
            <span style={{ width: '87%', background: 'var(--ok)' }} /><span style={{ width: '9%', background: 'var(--bad)' }} /><span style={{ width: '4%', background: 'var(--info)' }} />
          </div>
          <div className="row wrap small" style={{ gap: 14 }}>
            <span className="row"><Dot tone="ok" />186 approved</span><span className="row"><Dot tone="bad" />19 rejected</span><span className="row"><Dot tone="info" />9 pending</span>
          </div>
        </Panel>
        <Panel title="Top rejection reasons">
          {REJECT.map(([r, n]) => (
            <div key={r} className="adm-channels-reason"><span className="grow">{r}</span><Progress value={(n / 7) * 100} tone="bad" /><b style={{ width: 20, textAlign: 'right' }}>{n}</b></div>
          ))}
        </Panel>
      </div>
    </>
  )
}

/* ---------- Telegram, Viber & Twilio ---------- */
const PROVIDERS = [
  { id: 'telegram', name: 'Telegram Bot API', tone: 'ok', status: 'Operational', a: ['Bots', '23'], b: ['Updates 24h', '41,200'], bars: [] },
  { id: 'viber', name: 'Viber bots', tone: 'ok', status: 'Operational', beta: true, a: ['Bots', '4'], b: ['Messages 24h', '1,310'], bars: [] },
  { id: 'sms', name: 'Twilio SMS', tone: 'ok', status: 'Operational', a: ['Senders', '11'], b: ['Delivered 24h', '97.4%'], bars: [27] },
  { id: 'twa', name: 'Twilio WhatsApp', tone: 'ok', status: 'Operational', a: ['Senders', '3'], b: ['Delivered 24h', '98.9%'], bars: [] },
]
const CONNS = [
  { id: 'c1', org: 'daraz-mart', provider: 'Telegram', identity: '@bazarmart_help_bot', route: 'Org bot token', hook: 'ok', msgs: 2140, last: '1 min ago', on: true },
  { id: 'c2', org: 'shikho', provider: 'Telegram', identity: '@pathshala_support_bot', route: 'Org bot token', hook: 'ok', msgs: 3820, last: 'Just now', on: true },
  { id: 'c3', org: 'hoshi', provider: 'Viber', identity: 'Hoshi Store', route: 'Org bot token', hook: 'ok', msgs: 210, last: '8 min ago', on: true },
  { id: 'c4', org: 'acme', provider: 'Twilio SMS', identity: '+1 415 555 0199', route: 'Org credentials', hook: 'ok', msgs: 610, last: '3 min ago', on: true },
  { id: 'c10', org: 'acme', provider: 'Twilio WhatsApp', identity: '+1 415 555 0142', route: 'Org credentials', hook: 'ok', msgs: 380, last: '6 min ago', on: true },
  { id: 'c11', org: 'acme', provider: 'Viber', identity: 'Acme Store', route: 'Org bot token', hook: 'ok', msgs: 46, last: '25 min ago', on: true },
  { id: 'c5', org: 'daraz-mart', provider: 'Twilio SMS', identity: 'BAZARMART (alphanumeric)', route: 'Org credentials', hook: 'ok', msgs: 5410, last: 'Just now', on: true },
  { id: 'c6', org: 'rossi', provider: 'Twilio WhatsApp', identity: '+39 02 5555 0144', route: 'Org credentials', hook: 'failing', msgs: 0, last: '2 h ago', on: true },
  { id: 'c7', org: 'northwind', provider: 'Twilio SMS', identity: '+44 7700 900412', route: 'EzyDesk subaccount', hook: 'ok', msgs: 44, last: '40 min ago', on: true },
  { id: 'c8', org: 'kite', provider: 'Telegram', identity: '@kitehq_bot', route: 'Org bot token', hook: 'ok', msgs: 18, last: '1 h ago', on: true },
  { id: 'c9', org: 'lopez', provider: 'Twilio WhatsApp', identity: '+52 55 5555 0199', route: 'Org credentials', hook: 'ok', msgs: 0, last: '9 days ago', on: false },
]
const ERRCODES = [['30003', 'Unreachable handset', 214], ['30005', 'Unknown destination', 88], ['30007', 'Carrier filtered', 41], ['63016', 'WhatsApp: outside 24-hour window', 12]]

function Uptime({ bad = [], warn = [] }) {
  return <div className="adm-channels-uptime">{Array.from({ length: 30 }, (_, i) => <i key={i} className={bad.includes(i) ? 'bad' : warn.includes(i) ? 'warn' : ''} />)}</div>
}

function Messaging({ toast, confirm }) {
  const [conns, setConns] = useState(CONNS)
  const [prov, setProv] = useState('all')
  const rows = conns.filter((c) => prov === 'all' || c.provider.startsWith(prov))
  return (
    <>
      <div className="adm-channels-cards">
        {PROVIDERS.map((p) => (
          <div key={p.id} className="adm-channels-card">
            <div className="row"><h4 className="grow">{p.name}</h4>{p.beta && <Chip tone="acc">Beta</Chip>}</div>
            <div className="row small"><Dot tone={p.tone} />{p.status}</div>
            <div className="meta"><div><small>{p.a[0]}</small>{p.a[1]}</div><div><small>{p.b[0]}</small>{p.b[1]}</div></div>
            <Uptime warn={p.bars} />
            <div className="muted xs">30 days · 99.9%+ uptime</div>
          </div>
        ))}
      </div>
      <Panel title="Connections by org" pad={false} className="adm-channels-section">
        <div className="adm-channels-toolbar">
          <Tabs value={prov} onChange={setProv} className="grow" items={[{ id: 'all', label: 'All' }, { id: 'Telegram', label: 'Telegram' }, { id: 'Viber', label: 'Viber' }, { id: 'Twilio', label: 'Twilio' }]} />
        </div>
        <Table columns={[
          { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} /> },
          { key: 'provider', label: 'Provider' },
          { key: 'identity', label: 'Bot / sender', render: (r) => <span><span className="mono">{r.identity}</span><div className="xs muted">{r.route}</div></span> },
          { key: 'hook', label: 'Webhook', render: (r) => (r.hook === 'ok' ? <Chip tone="ok">Healthy</Chip> : <Chip tone="bad">Failing · 401</Chip>) },
          { key: 'msgs', label: 'Messages 24h', align: 'right', render: (r) => fmt(r.msgs) },
          { key: 'last', label: 'Last event', render: (r) => <span className="muted small">{r.last}</span> },
          { key: 'act', label: '', align: 'right', render: (r) => (
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button size="sm" icon={RefreshCw} onClick={() => { setConns((all) => all.map((x) => (x.id === r.id ? { ...x, hook: 'ok', last: 'Just now' } : x))); toast(`Webhook re-registered for ${r.identity}`) }}>Reset webhook</Button>
              {r.on
                ? <Button size="sm" variant="ghost" onClick={() => confirm({ title: 'Disable connection', label: 'Disable', danger: true, reason: true, body: <>{orgName(r.org)} stops receiving {r.provider} messages on <b>{r.identity}</b> until re-enabled.</>, onYes: () => { setConns((all) => all.map((x) => (x.id === r.id ? { ...x, on: false } : x))); toast('Connection disabled') } })}>Disable</Button>
                : <Button size="sm" variant="ghost" onClick={() => { setConns((all) => all.map((x) => (x.id === r.id ? { ...x, on: true } : x))); toast('Connection enabled') }}>Enable</Button>}
            </div>
          ) },
        ]} rows={rows.map((r) => (r.on ? r : { ...r, identity: `${r.identity} (disabled)` }))} />
      </Panel>
      <div className="grid g2 adm-channels-section">
        <Panel title="Twilio account">
          <dl className="adm-channels-kv">
            <dt>Account SID</dt><dd className="mono">AC9f…7c21</dd>
            <dt>Subaccounts</dt><dd>6 orgs use the EzyDesk subaccount route</dd>
            <dt>WhatsApp senders</dt><dd>3 registered · second route next to Cloud API</dd>
            <dt>Status callback</dt><dd className="mono">hooks.ezydesk.app/twilio/status</dd>
          </dl>
        </Panel>
        <Panel title="Top Twilio error codes · 24h">
          {ERRCODES.map(([c, l, n]) => (
            <div key={c} className="adm-channels-reason"><span className="mono" style={{ width: 48 }}>{c}</span><span className="grow">{l}</span><Progress value={(n / 214) * 100} tone="warn" /><b style={{ width: 30, textAlign: 'right' }}>{n}</b></div>
          ))}
        </Panel>
      </div>
    </>
  )
}

/* ---------- Email delivery ---------- */
const DOMAINS = [
  { id: 'd1', org: 'acme', domain: 'support.acmecrm.com', spf: true, dkim: true, dmarc: true, status: 'Verified' },
  { id: 'd2', org: 'rossi', domain: 'help.rossilabs.it', spf: true, dkim: true, dmarc: false, status: 'Verified' },
  { id: 'd3', org: 'hoshi', domain: 'care.hoshi.jp', spf: true, dkim: true, dmarc: true, status: 'Verified' },
  { id: 'd4', org: 'daraz-mart', domain: 'support.bazarmart.com.bd', spf: true, dkim: true, dmarc: true, status: 'Verified' },
  { id: 'd5', org: 'shikho', domain: 'help.pathshala.app', spf: true, dkim: true, dmarc: true, status: 'Verified' },
  { id: 'd6', org: 'kite', domain: 'mail.kitehq.com', spf: true, dkim: false, dmarc: false, status: 'Pending' },
  { id: 'd7', org: 'northwind', domain: 'northwind.io', spf: false, dkim: false, dmarc: true, status: 'Failed' },
  { id: 'd8', org: 'carter', domain: 'carterco.us', spf: false, dkim: false, dmarc: false, status: 'Pending' },
]
const RATES = [
  { org: 'daraz-mart', sent: 48210, bounce: 0.8, complaint: 0.02, paused: false },
  { org: 'shikho', sent: 31400, bounce: 1.1, complaint: 0.03, paused: false },
  { org: 'acme', sent: 22950, bounce: 0.6, complaint: 0.01, paused: false },
  { org: 'hoshi', sent: 18300, bounce: 0.9, complaint: 0.04, paused: false },
  { org: 'rossi', sent: 6120, bounce: 1.9, complaint: 0.06, paused: false },
  { org: 'northwind', sent: 2410, bounce: 6.4, complaint: 0.21, paused: false },
  { org: 'kite', sent: 380, bounce: 2.4, complaint: 0, paused: false },
  { org: 'lopez', sent: 0, bounce: 0, complaint: 0, paused: true },
]
const SUPPRESS = [
  { id: 's1', email: 'j.howard@outlook.com', type: 'Hard bounce', org: 'northwind', when: 'Today 08:12', detail: '550 5.5.0 Mailbox unavailable' },
  { id: 's2', email: 'info@old-domain.co.uk', type: 'Hard bounce', org: 'northwind', when: 'Today 07:44', detail: '550 5.1.1 No such user' },
  { id: 's3', email: 'mehedi.k@gmail.com', type: 'Complaint', org: 'daraz-mart', when: 'Yesterday', detail: 'Marked as spam (Gmail FBL)' },
  { id: 's4', email: 'test@mailinator.com', type: 'Manual', org: null, when: '9 Nov', detail: 'Disposable domain, platform-wide' },
  { id: 's5', email: 'a.romano@libero.it', type: 'Hard bounce', org: 'rossi', when: '8 Nov', detail: '550 Mailbox full for 30+ days' },
  { id: 's6', email: 'billing@kitehq.dev', type: 'Complaint', org: 'kite', when: '6 Nov', detail: 'Marked as spam (Yahoo FBL)' },
]
const dnsChip = (ok, l) => <Chip tone={ok ? 'ok' : 'bad'}>{l}</Chip>

function EmailDelivery({ toast, confirm }) {
  const [domains, setDomains] = useState(DOMAINS)
  const [rates, setRates] = useState(RATES)
  const [list, setList] = useState(SUPPRESS)
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [addr, setAddr] = useState('')
  const sup = list.filter((s) => (type === 'all' || s.type === type) && s.email.includes(q.toLowerCase()))
  return (
    <>
      <KpiRow items={[
        { label: 'Sent 24h', value: '182,400' },
        { label: 'Delivered', value: '98.7%' },
        { label: 'Bounce rate', value: '1.1%', delta: '-0.3 pts', trend: 'up' },
        { label: 'Complaint rate', value: '0.03%' },
        { label: 'Suppressed addresses', value: fmt(11840 + list.length) },
      ]} />
      <Panel title="Sending infrastructure" className="adm-channels-section">
        <dl className="adm-channels-kv">
          <dt>Primary</dt><dd>Amazon SES · eu-west-1 and ap-south-1 <Chip tone="ok">Healthy</Chip></dd>
          <dt>Fallback</dt><dd>Postmark · used automatically if SES errors exceed 2% for 5 min</dd>
          <dt>Dedicated IPs</dt><dd>4 warm · 1 warming (day 9 of 30)</dd>
          <dt>Thresholds</dt><dd>Warn at 4% bounce or 0.1% complaints; auto-pause at 8% or 0.3%</dd>
        </dl>
      </Panel>
      <Panel title="Sending domains" pad={false} className="adm-channels-section">
        <Table columns={[
          { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} /> },
          { key: 'domain', label: 'Domain', render: (r) => <span className="mono">{r.domain}</span> },
          { key: 'dns', label: 'DNS', render: (r) => <span className="adm-channels-dns">{dnsChip(r.spf, 'SPF')}{dnsChip(r.dkim, 'DKIM')}{dnsChip(r.dmarc, 'DMARC')}</span> },
          { key: 'status', label: 'Status', render: (r) => <Chip tone={{ Verified: 'ok', Pending: 'info', Failed: 'bad' }[r.status]}>{r.status}</Chip> },
          { key: 'act', label: '', align: 'right', render: (r) => <Button size="sm" icon={RefreshCw} onClick={() => {
            const missing = [!r.spf && 'SPF', !r.dkim && 'DKIM'].filter(Boolean)
            setDomains((all) => all.map((x) => (x.id === r.id ? { ...x, checked: true } : x)))
            toast(missing.length ? `${r.domain}: ${missing.join(' and ')} record still missing` : `${r.domain}: all records valid`)
          }}>Re-check DNS</Button> },
        ]} rows={domains} />
      </Panel>
      <Panel title="Bounce & complaint rates by org · 7 days" pad={false} className="adm-channels-section">
        <Table columns={[
          { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} /> },
          { key: 'sent', label: 'Sent', align: 'right', render: (r) => fmt(r.sent) },
          { key: 'bounce', label: 'Bounce', align: 'right', render: (r) => <b style={{ fontWeight: 500, color: r.bounce >= 4 ? 'var(--bad)' : r.bounce >= 2 ? 'var(--warn)' : undefined }}>{r.bounce}%</b> },
          { key: 'complaint', label: 'Complaints', align: 'right', render: (r) => <b style={{ fontWeight: 500, color: r.complaint >= 0.1 ? 'var(--bad)' : undefined }}>{r.complaint}%</b> },
          { key: 'state', label: 'Sending', render: (r) => (r.paused ? <Chip tone="bad">Paused</Chip> : r.bounce >= 4 || r.complaint >= 0.1 ? <Chip tone="warn">Over threshold</Chip> : <Chip tone="ok">Normal</Chip>) },
          { key: 'act', label: '', align: 'right', render: (r) => (r.paused
            ? <Button size="sm" icon={Play} onClick={() => { setRates((all) => all.map((x) => (x.org === r.org ? { ...x, paused: false } : x))); toast(`Email sending resumed for ${orgName(r.org)}`) }}>Resume</Button>
            : <Button size="sm" variant={r.bounce >= 4 ? 'danger' : 'ghost'} onClick={() => confirm({
              title: 'Pause email sending', label: 'Pause sending', danger: true, reason: true,
              body: <>Outgoing email from <b>{orgName(r.org)}</b> is queued, not sent, until resumed. Incoming email still arrives in their inbox.</>,
              onYes: () => { setRates((all) => all.map((x) => (x.org === r.org ? { ...x, paused: true } : x))); toast(`Email sending paused for ${orgName(r.org)}`) },
            })}>Pause</Button>) },
        ]} rows={rates.map((r) => ({ ...r, id: r.org }))} />
      </Panel>
      <Panel title="Suppression list" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => { setAdding(true); setAddr('') }}>Add address</Button>} className="adm-channels-section">
        <div className="adm-channels-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email address" />
          <Segmented value={type} onChange={setType} items={[{ id: 'all', label: 'All' }, { id: 'Hard bounce', label: 'Bounces' }, { id: 'Complaint', label: 'Complaints' }, { id: 'Manual', label: 'Manual' }]} />
        </div>
        <Table columns={[
          { key: 'email', label: 'Address', render: (r) => <span className="mono">{r.email}</span> },
          { key: 'type', label: 'Reason', render: (r) => <Chip tone={r.type === 'Complaint' ? 'warn' : r.type === 'Manual' ? undefined : 'bad'}>{r.type}</Chip> },
          { key: 'org', label: 'Scope', render: (r) => (r.org ? orgName(r.org) : <span className="muted">Platform-wide</span>) },
          { key: 'detail', label: 'Detail', render: (r) => <span className="muted small">{r.detail}</span> },
          { key: 'when', label: 'Added', render: (r) => <span className="muted small">{r.when}</span> },
          { key: 'act', label: '', align: 'right', render: (r) => <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove" title="Remove from suppression list" onClick={() => confirm({
            title: 'Remove from suppression list', label: 'Remove', danger: true,
            body: <>EzyDesk will send to <b>{r.email}</b> again. Only do this if the owner confirmed the address works; repeat bounces hurt sender reputation for every org.</>,
            onYes: () => { setList((all) => all.filter((x) => x.id !== r.id)); toast(`${r.email} removed`) },
          })} /> },
        ]} rows={sup} />
        {sup.length === 0 && <Empty title="No suppressed addresses match" />}
      </Panel>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add to suppression list" width={460}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!/^\S+@\S+\.\S+$/.test(addr)} onClick={() => { setList((all) => [{ id: `s${Date.now()}`, email: addr.trim().toLowerCase(), type: 'Manual', org: null, when: 'Just now', detail: 'Added by Nadia Karim' }, ...all]); setAdding(false); toast(`${addr.trim()} suppressed platform-wide`) }}>Add address</Button></>}>
        <Field label="Email address" hint="No org on EzyDesk can send to this address until it is removed."><Input value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="name@example.com" autoFocus /></Field>
      </Modal>
    </>
  )
}

/* ---------- Chat widget & CDN ---------- */
const RELEASES = [
  { v: '3.15.0', date: '16 Nov 2026', notes: 'Product cards, Track my order block, smaller bundle (-11 KB)', status: 'Rolling out', pct: 25 },
  { v: '3.14.2', date: '4 Nov 2026', notes: 'Fix: unread badge on iOS Safari 18', status: 'Stable', pct: 75 },
  { v: '3.14.1', date: '28 Oct 2026', notes: 'Fix: identity verification with long user IDs', status: 'Previous', pct: 0 },
  { v: '3.13.4', date: '6 Oct 2026', notes: 'Last version without strict CSP nonce support', status: 'Pinned only', pct: 0 },
]
const REGIONS = [
  ['Asia South (Dhaka, Mumbai)', '182 ms', '98.9%', '0.12%'], ['Asia East (Tokyo, Singapore)', '141 ms', '99.2%', '0.06%'],
  ['Europe (Frankfurt, London, Milan)', '96 ms', '99.4%', '0.04%'], ['North America (Virginia, Oregon)', '88 ms', '99.5%', '0.05%'], ['Latin America (São Paulo, Mexico City)', '231 ms', '98.1%', '0.18%'],
]
const LOADERR = [
  { org: 'northwind', errors: 1840, rate: '4.1%', cause: 'Blocked by Content-Security-Policy', page: '/checkout' },
  { org: 'rossi', errors: 410, rate: '0.9%', cause: 'Script timeout (> 10 s)', page: '/pricing' },
  { org: 'daraz-mart', errors: 380, rate: '0.2%', cause: 'Blocked by ad blocker', page: '/' },
  { org: 'kite', errors: 96, rate: '0.6%', cause: 'Invalid identity hash', page: '/app/settings' },
  { org: 'acme', errors: 52, rate: '0.03%', cause: 'Blocked by ad blocker', page: '/docs' },
]

function Widget({ toast, confirm }) {
  const [rel, setRel] = useState(RELEASES)
  const [pct, setPct] = useState('25')
  const [pins, setPins] = useState([{ org: 'northwind', v: '3.13.4', why: 'Custom CSP without nonce support' }, { org: 'lopez', v: '3.14.1', why: 'Suspended org, frozen' }])
  const cur = rel[0]
  const setRollout = (p) => setRel((all) => all.map((r, i) => (i === 0 ? { ...r, pct: p, status: p === 100 ? 'Stable' : p === 0 ? 'Rolled back' : 'Rolling out' } : i === 1 ? { ...r, pct: 100 - p, status: p === 100 ? 'Previous' : 'Stable' } : r)))
  return (
    <>
      <KpiRow items={[
        { label: 'Widget loads 24h', value: '3.12M' },
        { label: 'Load error rate', value: '0.09%' },
        { label: 'p95 load time', value: '142 ms' },
        { label: 'CDN cache hit', value: '99.1%' },
        { label: 'Sites with widget', value: '412' },
      ]} />
      <div className="grid g21 adm-channels-section">
        <Panel title="Versions" pad={false}>
          <Table columns={[
            { key: 'v', label: 'Version', render: (r) => <b className="mono" style={{ fontSize: 13 }}>{r.v}</b> },
            { key: 'notes', label: 'Notes', render: (r) => <span className="muted small">{r.notes}</span> },
            { key: 'date', label: 'Released', render: (r) => <span className="small">{r.date}</span> },
            { key: 'pct', label: 'Traffic', width: 120, render: (r) => <div><Progress value={r.pct} /><span className="xs muted">{r.pct}%</span></div> },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={{ Stable: 'ok', 'Rolling out': 'info', 'Rolled back': 'bad' }[r.status]}>{r.status}</Chip> },
          ]} rows={rel.map((r) => ({ ...r, id: r.v }))} />
        </Panel>
        <Panel title={`Rollout · ${cur.v}`}>
          <div className="stack">
            <div className="muted small">Currently on {cur.pct}% of sites, chosen by stable hash of org ID. Pinned orgs are excluded.</div>
            <Field label="Target traffic"><Segmented value={pct} onChange={setPct} items={['5', '25', '50', '100'].map((x) => ({ id: x, label: `${x}%` }))} /></Field>
            <div className="row wrap">
              <Button variant="primary" icon={Rocket} disabled={Number(pct) === cur.pct} onClick={() => confirm({
                title: `Set ${cur.v} to ${pct}%`, label: 'Update rollout',
                body: <>About {Math.round(412 * Number(pct) / 100)} sites will load {cur.v} within 5 minutes (CDN cache TTL). Error rate is watched and the rollout auto-pauses above 0.5%.</>,
                onYes: () => { setRollout(Number(pct)); toast(`${cur.v} now on ${pct}% of sites`) },
              })}>Update rollout</Button>
              <Button variant="ghost" icon={Undo2} disabled={cur.pct === 0} onClick={() => confirm({
                title: `Roll back ${cur.v}`, label: 'Roll back', danger: true, reason: true,
                body: <>All sites go back to {rel[1].v}. Purges the CDN cache for the loader script.</>,
                onYes: () => { setRollout(0); setPct('5'); toast(`${cur.v} rolled back, all sites on ${rel[1].v}`) },
              })}>Roll back</Button>
            </div>
            <div className="muted xs">Error rate on {cur.v}: 0.07% · on {rel[1].v}: 0.09%</div>
          </div>
        </Panel>
      </div>
      <div className="grid g2 adm-channels-section">
        <Panel title="CDN regions · 24h" pad={false}>
          <Table columns={[{ key: 0, label: 'Region' }, { key: 1, label: 'p95 load', align: 'right' }, { key: 2, label: 'Cache hit', align: 'right' }, { key: 3, label: 'Errors', align: 'right' }]}
            rows={REGIONS.map((r) => ({ ...r, id: r[0] }))} />
        </Panel>
        <Panel title="Pinned versions" pad={false}>
          {pins.length === 0 && <Empty title="No orgs pinned">Every org follows the rollout.</Empty>}
          <Table columns={[
            { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} sub={r.why} /> },
            { key: 'v', label: 'Pinned to', render: (r) => <span className="mono">{r.v}</span> },
            { key: 'act', label: '', align: 'right', render: (r) => <Button size="sm" onClick={() => confirm({ title: 'Unpin widget version', label: 'Unpin', body: <>{orgName(r.org)} will follow the normal rollout and load {rel.find((x) => x.status === 'Stable')?.v ?? cur.v} next.</>, onYes: () => { setPins((all) => all.filter((x) => x.org !== r.org)); toast(`${orgName(r.org)} unpinned`) } })}>Unpin</Button> },
          ]} rows={pins.map((p) => ({ ...p, id: p.org }))} />
        </Panel>
      </div>
      <Panel title="Load errors by org · 24h" pad={false} className="adm-channels-section">
        <Table columns={[
          { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} /> },
          { key: 'errors', label: 'Errors', align: 'right', render: (r) => fmt(r.errors) },
          { key: 'rate', label: 'Rate', align: 'right', render: (r) => <span style={{ color: parseFloat(r.rate) > 1 ? 'var(--bad)' : undefined }}>{r.rate}</span> },
          { key: 'cause', label: 'Top cause' },
          { key: 'page', label: 'Top page', render: (r) => <span className="mono">{r.page}</span> },
          { key: 'act', label: '', align: 'right', render: (r) => <Button size="sm" icon={Mail} onClick={() => toast(`Setup guide for "${r.cause.toLowerCase()}" sent to ${orgName(r.org)} admins`)}>Send fix guide</Button> },
        ]} rows={LOADERR.map((r) => ({ ...r, id: r.org }))} />
      </Panel>
    </>
  )
}

/* ---------- page ---------- */
const VIEWS = { meta: Meta, messaging: Messaging, email: EmailDelivery, widget: Widget }
const SUBTITLE = {
  meta: 'Facebook, Instagram and WhatsApp Cloud API through the EzyDesk Meta app',
  messaging: 'Telegram and Viber bots, SMS and WhatsApp through Twilio',
  email: 'Outgoing email for every org: domains, reputation, suppression',
  widget: 'The chat widget loader, versions and CDN delivery',
}

export default function Page({ page }) {
  const [toastNode, toast] = useToast()
  const [c, confirm] = useState(null)
  const [incidents, setIncidents] = useState(INCIDENTS)
  const [declaring, setDeclaring] = useState(false)
  const View = VIEWS[page] ?? Meta
  const open = incidents.filter((i) => i.provider === page && i.status !== 'Resolved')
  return (
    <>
      <PageHeader title={{ meta: 'Meta', messaging: 'Telegram, Viber & Twilio', email: 'Email delivery', widget: 'Chat widget & CDN' }[page]} subtitle={SUBTITLE[page]}
        actions={<Button icon={TriangleAlert} onClick={() => setDeclaring(true)}>Declare incident</Button>} />
      {open.map((i) => (
        <div key={i.id} className="adm-channels-banner"><TriangleAlert /><span className="grow"><b>{i.title}</b> · {i.status.toLowerCase()} since {i.since} · {i.affected.length} orgs affected</span></div>
      ))}
      <View toast={toast} confirm={confirm} />
      <Incidents provider={page} incidents={incidents} setIncidents={setIncidents} toast={toast} confirm={confirm} />
      <DeclareModal open={declaring} provider={page} onClose={() => setDeclaring(false)} onCreate={(d) => {
        setIncidents((all) => [{ id: `i${Date.now()}`, provider: page, status: 'Investigating', since: 'Just now', updates: [{ when: 'Just now', by: 'Nadia Karim', text: 'Investigating.' }], ...d }, ...all])
        setDeclaring(false); toast('Incident declared')
      }} />
      <div className="adm-channels-layer"><Confirm key={c?.title} c={c} onClose={() => confirm(null)} /></div>
      {toastNode}
    </>
  )
}
