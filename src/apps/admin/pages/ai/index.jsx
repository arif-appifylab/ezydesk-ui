import './ai.css'
import { useEffect, useState } from 'react'
import { CircleCheck, Search, KeyRound, Ban, Mail, RefreshCw, Gauge, Undo2, ShieldAlert } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Tabs, Input, Select, Field, Textarea, Modal, Empty,
} from '../../../../components/ui'
import { ORGS, orgById } from '../../data'

/* ---------- helpers ---------- */
const fmt = (n) => Math.round(n).toLocaleString('en-US')
const initials = (n) => n.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
const orgName = (id) => orgById(id)?.name ?? id
function Org({ id, sub }) {
  const name = orgName(id)
  return <span className="adm-ai-org"><span className="adm-ai-logo">{initials(name)}</span><span><span className="truncate">{name}</span>{sub && <span className="muted xs">{sub}</span>}</span></span>
}
function useToast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 2800); return () => clearTimeout(t) }, [msg])
  return [msg ? <div className="adm-ai-toast" role="status"><CircleCheck />{msg}</div> : null, setMsg]
}
function Confirm({ c, onClose }) {
  const [reason, setReason] = useState('')
  if (!c) return null
  return (
    <Modal open onClose={onClose} title={c.title} width={470}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={c.danger ? 'danger' : 'primary'} disabled={c.reason && !reason.trim()} onClick={() => { c.onYes(reason.trim()); onClose() }}>{c.label}</Button></>}>
      <div className="stack">
        <div style={{ fontSize: 13.5 }}>{c.body}</div>
        {c.reason && <Field label={c.reasonLabel ?? 'Reason'}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} style={{ minHeight: 70 }} placeholder="Shown in the audit log" /></Field>}
      </div>
    </Modal>
  )
}
const Toggle = ({ on, onChange, label }) => <button role="switch" aria-checked={on} aria-label={label} className={`switch${on ? ' on' : ''}`} onClick={(e) => { e.stopPropagation(); onChange(!on) }} />

/* ---------- MCP server ---------- */
const TOOLS = [
  { id: 'conversations.search', scope: 'inbox:read', kind: 'Read', approval: 'Never', calls: 21400, on: true },
  { id: 'conversations.reply', scope: 'inbox:write', kind: 'Write', approval: 'Org setting', calls: 9800, on: true },
  { id: 'conversations.assign', scope: 'inbox:write', kind: 'Write', approval: 'Org setting', calls: 3100, on: true },
  { id: 'contacts.get', scope: 'contacts:read', kind: 'Read', approval: 'Never', calls: 12600, on: true },
  { id: 'contacts.update', scope: 'contacts:write', kind: 'Write', approval: 'Org setting', calls: 1900, on: true },
  { id: 'requests.create', scope: 'requests:write', kind: 'Write', approval: 'Org setting', calls: 2400, on: true },
  { id: 'orders.refund', scope: 'commerce:write', kind: 'Write', approval: 'Always', calls: 310, on: true },
  { id: 'payments.create_link', scope: 'payments:write', kind: 'Write', approval: 'Always', calls: 640, on: true },
  { id: 'kb.search', scope: 'kb:read', kind: 'Read', approval: 'Never', calls: 15200, on: true },
  { id: 'reports.query', scope: 'reports:read', kind: 'Read', approval: 'Never', calls: 820, on: true },
  { id: 'automations.run', scope: 'automations:write', kind: 'Write', approval: 'Always', calls: 0, on: false },
]
const CLIENTS = [
  { id: 'claude', name: 'Claude', conns: 312, orgs: 61, calls: 48200, err: '0.4%', on: true },
  { id: 'chatgpt', name: 'ChatGPT', conns: 148, orgs: 34, calls: 12900, err: '0.7%', on: true },
  { id: 'codex', name: 'Codex', conns: 57, orgs: 19, calls: 6300, err: '0.3%', on: true },
  { id: 'other', name: 'Other MCP clients', conns: 22, orgs: 9, calls: 1120, err: '1.8%', on: true },
]
const LIMIT_FIELDS = [
  ['org', 'Requests per minute per org', 600], ['conn', 'Requests per minute per connection', 120], ['write', 'Write actions per hour per org', 500], ['burst', 'Burst allowance', 50],
]

function Mcp({ toast, confirm }) {
  const [tools, setTools] = useState(TOOLS)
  const [clients, setClients] = useState(CLIENTS)
  const [saved, setSaved] = useState(Object.fromEntries(LIMIT_FIELDS.map(([k, , v]) => [k, v])))
  const [limits, setLimits] = useState(saved)
  const dirty = LIMIT_FIELDS.some(([k]) => String(limits[k]) !== String(saved[k]))
  const setTool = (t, on) => {
    const apply = () => { setTools((all) => all.map((x) => (x.id === t.id ? { ...x, on } : x))); toast(`${t.id} ${on ? 'exposed' : 'hidden'} for all orgs`) }
    if (on) return apply()
    return confirm({ title: `Hide ${t.id}`, label: 'Hide tool', danger: true, reason: true, body: <>Connected AI clients stop seeing this tool on their next tools/list call. Agents relying on it will tell users it is unavailable. {fmt(t.calls)} calls in the last 24 h.</>, onYes: apply })
  }
  return (
    <>
      <KpiRow items={[
        { label: 'Status', value: 'Operational' },
        { label: 'Active connections', value: fmt(clients.filter((c) => c.on).reduce((a, c) => a + c.conns, 0)) },
        { label: 'Tool calls 24h', value: '68,520' },
        { label: 'p95 latency', value: '310 ms' },
        { label: 'Error rate', value: '0.5%' },
      ]} />
      <div className="grid g2 adm-ai-section">
        <Panel title="Server" actions={<Button size="sm" icon={RefreshCw} onClick={() => toast('Health check passed: 11 tools listed in 84 ms')}>Health check</Button>}>
          <dl className="adm-ai-kv">
            <dt>Endpoint</dt><dd className="mono">https://mcp.ezydesk.app/v1</dd>
            <dt>Version</dt><dd>1.8.3 <span className="muted">· deployed 13 Nov 2026</span></dd>
            <dt>Protocol</dt><dd>MCP 2025-06-18 · Streamable HTTP</dd>
            <dt>Auth</dt><dd>OAuth 2.1 per user, scoped to one org; tokens expire after 30 days idle</dd>
            <dt>Uptime 30d</dt><dd>99.97%</dd>
          </dl>
        </Panel>
        <Panel title="Rate limits" actions={dirty && <Button size="sm" variant="ghost" onClick={() => setLimits(saved)}>Discard</Button>}>
          <div className="adm-ai-limits">
            {LIMIT_FIELDS.map(([k, l]) => <Field key={k} label={l}><Input type="number" min="1" value={limits[k]} onChange={(e) => setLimits({ ...limits, [k]: e.target.value })} /></Field>)}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <span className="muted small grow">Org-level overrides live in Limits & quotas. Exceeding returns HTTP 429 with retry-after.</span>
            <Button variant="primary" icon={Gauge} disabled={!dirty} onClick={() => confirm({ title: 'Apply new rate limits', label: 'Apply', body: 'New limits apply to every org without an override within one minute.', onYes: () => { setSaved(limits); toast('Rate limits updated') } })}>Save limits</Button>
          </div>
        </Panel>
      </div>
      <div className="adm-ai-clients">
        {clients.map((c) => (
          <div key={c.id} className="adm-ai-client">
            <div className="row"><h4 className="grow">{c.name}</h4><Toggle on={c.on} label={`Allow ${c.name}`} onChange={(on) => (on
              ? (setClients((all) => all.map((x) => (x.id === c.id ? { ...x, on } : x))), toast(`${c.name} connections allowed`))
              : confirm({ title: `Block ${c.name}`, label: 'Block client', danger: true, reason: true, body: <>{c.conns} active connections across {c.orgs} orgs are disconnected and new {c.name} connections are refused.</>, onYes: () => { setClients((all) => all.map((x) => (x.id === c.id ? { ...x, on: false } : x))); toast(`${c.name} blocked`) } }))} /></div>
            <div className="row small">{c.on ? <><Dot tone="ok" />Allowed</> : <><Dot tone="bad" />Blocked</>}</div>
            <div className="meta">
              <div><small>Connections</small>{c.on ? c.conns : 0}</div><div><small>Orgs</small>{c.on ? c.orgs : 0}</div>
              <div><small>Calls 24h</small>{fmt(c.calls)}</div><div><small>Errors</small>{c.err}</div>
            </div>
          </div>
        ))}
      </div>
      <Panel title="Tools exposed" pad={false} className="adm-ai-section">
        <Table columns={[
          { key: 'id', label: 'Tool', render: (t) => <span className="mono" style={{ opacity: t.on ? 1 : 0.55 }}>{t.id}</span> },
          { key: 'scope', label: 'Scope', render: (t) => <span className="mono muted">{t.scope}</span> },
          { key: 'kind', label: 'Type', render: (t) => <Chip tone={t.kind === 'Write' ? 'warn' : undefined}>{t.kind}</Chip> },
          { key: 'approval', label: 'Human approval', render: (t) => <span className="small">{t.approval === 'Always' ? 'Always required' : t.approval === 'Never' ? 'Not needed' : "Org's approval mode"}</span> },
          { key: 'calls', label: 'Calls 24h', align: 'right', render: (t) => fmt(t.calls) },
          { key: 'on', label: 'Exposed', align: 'right', render: (t) => <Toggle on={t.on} label={`Expose ${t.id}`} onChange={(on) => setTool(t, on)} /> },
        ]} rows={tools} />
      </Panel>
    </>
  )
}

/* ---------- AI usage by org ---------- */
const USAGE = {
  acme: { mcp: 64, req: 410, ok: 388, rej: 22, tokens: '41.2M', provider: 'Anthropic' },
  rossi: { mcp: 80, req: 96, ok: 90, rej: 6, tokens: null, provider: null },
  kite: { mcp: 100, req: 12, ok: 12, rej: 0, tokens: null, provider: null },
  hoshi: { mcp: 41, req: 520, ok: 470, rej: 50, tokens: '58.9M', provider: 'OpenAI' },
  northwind: { mcp: 100, req: 9, ok: 3, rej: 6, tokens: null, provider: null },
  'daraz-mart': { mcp: 22, req: 1310, ok: 1240, rej: 70, tokens: '182.4M', provider: 'Anthropic' },
  shikho: { mcp: 35, req: 640, ok: 610, rej: 30, tokens: '77.0M', provider: 'Anthropic' },
  lopez: { mcp: 100, req: 0, ok: 0, rej: 0, tokens: null, provider: null },
  fjord: { mcp: 0, req: 0, ok: 0, rej: 0, tokens: null, provider: null },
  carter: { mcp: 100, req: 8, ok: 7, rej: 1, tokens: null, provider: null },
}
function Usage() {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('Most actions')
  const rows = ORGS.map((o) => ({ ...o, ...USAGE[o.id] }))
    .filter((o) => o.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'Most actions' ? b.aiActions30 - a.aiActions30 : sort === 'Most rejections' ? b.rej - a.rej : a.name.localeCompare(b.name)))
  const total = ORGS.reduce((a, o) => a + o.aiActions30, 0)
  return (
    <>
      <KpiRow items={[
        { label: 'AI actions 30d (these orgs)', value: fmt(total) },
        { label: 'Platform-wide 30d', value: '268,400', delta: '+18%', trend: 'up' },
        { label: 'Approval requests', value: fmt(rows.reduce((a, r) => a + r.req, 0)) },
        { label: 'Rejected by humans', value: `${Math.round((rows.reduce((a, r) => a + r.rej, 0) / rows.reduce((a, r) => a + r.req, 0)) * 100)}%` },
        { label: 'Orgs with own API key', value: rows.filter((r) => r.provider).length },
      ]} />
      <Panel pad={false} className="adm-ai-section">
        <div className="adm-ai-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search organization" />
          <Select value={sort} onChange={(e) => setSort(e.target.value)} options={['Most actions', 'Most rejections', 'Name']} />
        </div>
        <Table columns={[
          { key: 'name', label: 'Organization', render: (r) => <Org id={r.id} sub={r.type} /> },
          { key: 'a', label: 'Actions 30d', align: 'right', render: (r) => fmt(r.aiActions30) },
          { key: 'src', label: 'Source', width: 170, render: (r) => (r.aiActions30 ? <div><div className="adm-ai-bar"><span style={{ width: `${r.mcp}%`, background: 'var(--accent)' }} /><span style={{ width: `${100 - r.mcp}%`, background: 'var(--info)' }} /></div><span className="xs muted">{r.mcp}% MCP · {100 - r.mcp}% in-app agents</span></div> : <span className="muted">–</span>) },
          { key: 'req', label: 'Approvals', render: (r) => (r.req ? <span className="small">{r.req} asked · <span style={{ color: 'var(--ok)' }}>{r.ok} approved</span> · <span style={{ color: r.rej / r.req > 0.3 ? 'var(--bad)' : 'var(--muted)' }}>{r.rej} rejected</span></span> : <span className="muted small">None</span>) },
          { key: 'tokens', label: 'Tokens 30d', align: 'right', render: (r) => (r.tokens ? <span>{r.tokens} <span className="muted xs">{r.provider}</span></span> : <span className="muted small" title="Tokens are only known when the org uses its own API key for in-app agents">Client-side</span>) },
        ]} rows={rows} />
      </Panel>
      <div className="muted xs">Tokens are tracked only for in-app AI agents running on an org&apos;s own API key. MCP usage is metered by the AI client on the user&apos;s side.</div>
    </>
  )
}

/* ---------- org API keys ---------- */
const KEYS = [
  { id: 'k1', org: 'daraz-mart', provider: 'Anthropic', label: 'Production agents', mask: 'sk-ant-api03-…9f2a', status: 'Active', last: '2 min ago', by: 'Rakib Hasan', created: '3 Sep 2025' },
  { id: 'k2', org: 'shikho', provider: 'Anthropic', label: 'Support agent', mask: 'sk-ant-api03-…71cd', status: 'Active', last: '5 min ago', by: 'Tahmina Akter', created: '14 Oct 2025' },
  { id: 'k3', org: 'acme', provider: 'Anthropic', label: 'Acme AI', mask: 'sk-ant-api03-…0b44', status: 'Active', last: '11 min ago', by: 'Arif Sarkar', created: '20 Feb 2026' },
  { id: 'k4', org: 'hoshi', provider: 'OpenAI', label: 'Hoshi assistants', mask: 'sk-proj-…e83f', status: 'Active', last: '1 min ago', by: 'Yuki Tanaka', created: '29 Jan 2026' },
  { id: 'k5', org: 'northwind', provider: 'OpenAI', label: 'Main', mask: 'sk-proj-…2a10', status: 'Invalid', last: '6 days ago', by: 'Sam Patel', created: '9 May 2026', note: '401 from provider since 11 Nov' },
  { id: 'k6', org: 'lopez', provider: 'OpenAI', label: 'Agency key', mask: 'sk-proj-…c771', status: 'Revoked', last: '19 days ago', by: 'Farhan Hossain', created: '20 Jun 2026', note: 'Revoked during suspension' },
]
function Keys({ toast, confirm }) {
  const [keys, setKeys] = useState(KEYS)
  const [f, setF] = useState('all')
  const rows = keys.filter((k) => f === 'all' || k.status === f)
  return (
    <>
      <div className="adm-ai-banner" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}><KeyRound /><span className="grow">Keys are encrypted at rest and never shown in full, including to platform staff. Revoking removes the key from EzyDesk only; the org should also rotate it with the provider.</span></div>
      <Panel pad={false} className="adm-ai-section">
        <div className="adm-ai-toolbar">
          <Tabs value={f} onChange={setF} className="grow" items={[{ id: 'all', label: 'All' }, ...['Active', 'Invalid', 'Revoked'].map((s) => ({ id: s, label: s }))]} />
        </div>
        <Table columns={[
          { key: 'org', label: 'Organization', render: (k) => <Org id={k.org} sub={k.label} /> },
          { key: 'provider', label: 'Provider' },
          { key: 'mask', label: 'Key', render: (k) => <span className="mono">{k.mask}</span> },
          { key: 'status', label: 'Status', render: (k) => <span><Chip tone={{ Active: 'ok', Invalid: 'warn', Revoked: undefined }[k.status]}>{k.status}</Chip>{k.note && <div className="xs muted" style={{ marginTop: 2 }}>{k.note}</div>}</span> },
          { key: 'last', label: 'Last used', render: (k) => <span className="small muted">{k.last}</span> },
          { key: 'by', label: 'Added by', render: (k) => <span className="small">{k.by}<div className="xs muted">{k.created}</div></span> },
          { key: 'act', label: '', align: 'right', render: (k) => (
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              {k.status === 'Invalid' && <Button size="sm" icon={Mail} onClick={() => toast(`${orgName(k.org)} owner asked to replace the key`)}>Notify owner</Button>}
              {k.status !== 'Revoked' && <Button size="sm" variant="ghost" icon={Ban} onClick={() => confirm({
                title: 'Revoke API key', label: 'Revoke key', danger: true, reason: true,
                body: <>In-app AI agents at <b>{orgName(k.org)}</b> stop working until a new key is added. MCP connections are not affected. The org owner is emailed.</>,
                onYes: (r) => { setKeys((all) => all.map((x) => (x.id === k.id ? { ...x, status: 'Revoked', note: `Revoked by Nadia Karim: ${r}` } : x))); toast(`Key for ${orgName(k.org)} revoked`) },
              })}>Revoke</Button>}
            </div>
          ) },
        ]} rows={rows} />
        {rows.length === 0 && <Empty title="No keys" />}
      </Panel>
    </>
  )
}

/* ---------- agent actions & safety ---------- */
const BLOCKED = [
  { id: 'b1', when: 'Today 10:12', org: 'northwind', client: 'ChatGPT', tool: 'orders.refund', reason: 'Refund £640 above org cap of £200 without approval' },
  { id: 'b2', when: 'Today 09:48', org: 'lopez', client: 'Other MCP client', tool: 'conversations.reply', reason: 'Org suspended' },
  { id: 'b3', when: 'Today 08:30', org: 'daraz-mart', client: 'In-app agent', tool: 'contacts.update', reason: 'Bulk update of 1,200 contacts exceeds 100 per call' },
  { id: 'b4', when: 'Yesterday 22:05', org: 'kite', client: 'Claude', tool: 'payments.create_link', reason: 'Gateway in sandbox mode for a live conversation' },
  { id: 'b5', when: 'Yesterday 16:40', org: 'northwind', client: 'In-app agent', tool: 'conversations.reply', reason: 'Prompt-injection pattern in customer message, reply held' },
]
const OVERRIDES = [
  { id: 'o1', org: 'daraz-mart', tool: 'conversations.reply', from: 'Require approval', to: 'Auto', by: 'Rakib Hasan', when: '2 Nov' },
  { id: 'o2', org: 'hoshi', tool: 'requests.create', from: 'Require approval', to: 'Auto', by: 'Yuki Tanaka', when: '28 Oct' },
  { id: 'o3', org: 'northwind', tool: 'contacts.update', from: 'Require approval', to: 'Auto', by: 'Sam Patel', when: '10 Nov' },
]
const FLAGS = [
  { id: 'f1', org: 'lopez', signal: '4,100 WhatsApp sends via MCP in one hour from a single token', sev: 'High', status: 'Open' },
  { id: 'f2', org: 'northwind', signal: 'Repeated refund attempts after prompt-injection-like customer messages', sev: 'Medium', status: 'Open' },
  { id: 'f3', org: 'kite', signal: 'One MCP token used from 6 countries within an hour', sev: 'Low', status: 'Open' },
]
function Safety({ toast, confirm }) {
  const [tab, setTab] = useState('blocked')
  const [blocked, setBlocked] = useState(BLOCKED)
  const [ovr, setOvr] = useState(OVERRIDES)
  const [flags, setFlags] = useState(FLAGS)
  const setFlag = (id, status) => setFlags((all) => all.map((x) => (x.id === id ? { ...x, status } : x)))
  return (
    <>
      <KpiRow items={[
        { label: 'Blocked actions 7d', value: 186 },
        { label: 'Approval-mode overrides', value: ovr.length },
        { label: 'Open abuse flags', value: flags.filter((f) => f.status === 'Open').length },
        { label: 'Held for prompt injection 7d', value: 23 },
      ]} />
      <Panel pad={false} className="adm-ai-section">
        <div className="adm-ai-toolbar">
          <Tabs value={tab} onChange={setTab} items={[{ id: 'blocked', label: 'Blocked actions' }, { id: 'overrides', label: 'Approval overrides' }, { id: 'flags', label: 'Abuse flags' }]} />
        </div>
        {tab === 'blocked' && <Table columns={[
          { key: 'when', label: 'When', render: (b) => <span className="small muted">{b.when}</span> },
          { key: 'org', label: 'Organization', render: (b) => <Org id={b.org} /> },
          { key: 'client', label: 'Client', render: (b) => <Chip tone={b.client === 'In-app agent' ? 'acc' : undefined}>{b.client}</Chip> },
          { key: 'tool', label: 'Tool', render: (b) => <span className="mono">{b.tool}</span> },
          { key: 'reason', label: 'Why blocked', render: (b) => <span className="small">{b.reason}</span> },
          { key: 'act', label: '', align: 'right', render: (b) => (b.reviewed ? <Chip tone="ok">Reviewed</Chip> : <Button size="sm" onClick={() => { setBlocked((all) => all.map((x) => (x.id === b.id ? { ...x, reviewed: true } : x))); toast('Marked reviewed') }}>Mark reviewed</Button>) },
        ]} rows={blocked} />}
        {tab === 'overrides' && (ovr.length ? <Table columns={[
          { key: 'org', label: 'Organization', render: (o) => <Org id={o.org} /> },
          { key: 'tool', label: 'Tool', render: (o) => <span className="mono">{o.tool}</span> },
          { key: 'chg', label: 'Change', render: (o) => <span className="small">{o.from} → <b style={{ color: 'var(--warn)' }}>{o.to}</b></span> },
          { key: 'by', label: 'Changed by', render: (o) => <span className="small">{o.by} · <span className="muted">{o.when}</span></span> },
          { key: 'act', label: '', align: 'right', render: (o) => (
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              {o.accepted ? <Chip tone="ok">Accepted</Chip> : <Button size="sm" variant="ghost" onClick={() => { setOvr((all) => all.map((x) => (x.id === o.id ? { ...x, accepted: true } : x))); toast('Override accepted') }}>Accept</Button>}
              <Button size="sm" icon={Undo2} onClick={() => confirm({ title: 'Revert approval mode', label: 'Revert', reason: true, body: <><span className="mono">{o.tool}</span> at {orgName(o.org)} goes back to requiring human approval. Org admins are told why.</>, onYes: () => { setOvr((all) => all.filter((x) => x.id !== o.id)); toast(`Approval required again for ${o.tool} at ${orgName(o.org)}`) } })}>Revert</Button>
            </div>
          ) },
        ]} rows={ovr} /> : <Empty icon={CircleCheck} title="No overrides">Every org uses the default approval mode.</Empty>)}
        {tab === 'flags' && <Table columns={[
          { key: 'org', label: 'Organization', render: (f) => <Org id={f.org} /> },
          { key: 'signal', label: 'Signal', render: (f) => <span className="small">{f.signal}</span> },
          { key: 'sev', label: 'Severity', render: (f) => <Chip tone={{ High: 'bad', Medium: 'warn', Low: 'info' }[f.sev]}>{f.sev}</Chip> },
          { key: 'status', label: 'Status', render: (f) => <Chip tone={f.status === 'Open' ? 'warn' : f.status === 'Dismissed' ? undefined : 'bad'}>{f.status}</Chip> },
          { key: 'act', label: '', align: 'right', render: (f) => f.status === 'Open' ? (
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button size="sm" icon={Gauge} onClick={() => { setFlag(f.id, 'Throttled'); toast(`MCP limited to 10 requests per minute for ${orgName(f.org)}`) }}>Throttle</Button>
              <Button size="sm" variant="danger" icon={ShieldAlert} onClick={() => confirm({ title: 'Suspend MCP access', label: 'Suspend access', danger: true, reason: true, body: <>All MCP tokens for <b>{orgName(f.org)}</b> are revoked and new connections refused. The rest of their workspace keeps working.</>, onYes: () => { setFlag(f.id, 'MCP suspended'); toast(`MCP access suspended for ${orgName(f.org)}`) } })}>Suspend</Button>
              <Button size="sm" variant="ghost" onClick={() => { setFlag(f.id, 'Dismissed'); toast('Flag dismissed') }}>Dismiss</Button>
            </div>
          ) : <Button size="sm" variant="ghost" onClick={() => { setFlag(f.id, 'Open'); toast('Flag reopened, restrictions lifted') }}>Undo</Button> },
        ]} rows={flags} />}
      </Panel>
    </>
  )
}

const VIEWS = { mcp: Mcp, usage: Usage, keys: Keys, safety: Safety }
const HEAD = {
  mcp: ['MCP server', 'The EzyDesk MCP server that Claude, ChatGPT, Codex and other AI clients connect to'],
  usage: ['AI usage by org', 'AI agent actions and approvals, last 30 days'],
  keys: ['Org API keys', 'Model provider keys orgs added for in-app AI agents'],
  safety: ['Agent actions & safety', 'What AI agents were stopped from doing, and why'],
}
export default function Page({ page }) {
  const [toastNode, toast] = useToast()
  const [c, confirm] = useState(null)
  const View = VIEWS[page] ?? Mcp
  const [t, s] = HEAD[page] ?? HEAD.mcp
  return (
    <>
      <PageHeader title={t} subtitle={s} />
      <View toast={toast} confirm={confirm} />
      <div className="adm-ai-layer"><Confirm key={c?.title} c={c} onClose={() => confirm(null)} /></div>
      {toastNode}
    </>
  )
}
