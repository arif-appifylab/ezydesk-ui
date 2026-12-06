// AI & MCP for EzyDesk staff.
//   credits  platform AI credit usage, and per organization: included, added, used, own API key; staff grant credits
//   keys     the Anthropic or OpenAI keys organizations added to run built-in AI on their own account
//   mcp      the EzyDesk MCP server people connect their own Claude, ChatGPT or Codex app to (separate from credits)
//   safety   what AI was stopped from doing, approval-mode changes and abuse signals
// EzyDesk's built-in AI runs on AI credits (one credit = one AI action) or on the organization's own API key.
// A person's own AI app connected through MCP runs on their own subscription and powers nothing inside EzyDesk.
import './ai.css'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleCheck, Search, KeyRound, Ban, Mail, RefreshCw, Gauge, ShieldAlert, MoreHorizontal, Sparkles, Info } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Tabs, Input, Field, Empty, Alert, Menu, MenuItem, Switch,
} from '../../../../components/ui'
import { OrgLink, ConfirmModal, Meter, SelectV, useOrgs, fmt } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import { createStore, useStore } from '../../../../pages/settings/toast'
import { getAi } from '../../../../data/aiCredits'
import { useLimits, useCreditGrants, creditsOf, platformAi, useSubs, planById, findOrg, logAudit } from '../../store'
import { GrantCreditsDialog, aiSourceText } from '../billing/kit'

const orgName = (id) => findOrg(id)?.name ?? id

/* ================= AI credits ================= */
function Credits() {
  const navigate = useNavigate()
  const [orgs] = useOrgs()
  const limits = useLimits()
  const grants = useCreditGrants()
  const subs = useSubs()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('left')
  const [granting, setGranting] = useState(null)
  const p = platformAi(grants)
  const pool = p.included + p.added
  const rows = orgs.filter((o) => o.status !== 'deletion').map((o) => ({ ...o, c: creditsOf(o, limits, grants) }))
    .filter((o) => !q || o.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'used' ? b.c.used - a.c.used : sort === 'name' ? a.name.localeCompare(b.name)
      : (a.c.ownKey ? 1 : 0) - (b.c.ownKey ? 1 : 0) || (b.c.used / (b.c.included + b.c.added || 1)) - (a.c.used / (a.c.included + a.c.added || 1))))
  return (
    <>
      <KpiRow items={[
        { label: 'Credits used this month', value: fmt(p.used) },
        { label: 'Included in plans', value: fmt(p.included) },
        { label: 'Added (bought or granted)', value: fmt(p.added) },
        { label: 'Organizations on their own key', value: p.ownKeyOrgs },
      ]} />
      <Panel title="Platform usage against credits · 1–17 November" className="adm-ai-section">
        <Meter used={p.used} limit={pool} />
        <p className="ez-meta adm-ai-gap">All 128 organizations. Organizations on their own Anthropic or OpenAI key ran another {fmt(p.ownKeyActions)} AI actions without using credits. MCP tool calls from people's own AI apps do not use credits. Credits reset on 1 Dec.</p>
      </Panel>
      <Panel pad={false} className="adm-ai-section">
        <div className="adm-ai-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search organization" aria-label="Search organization" />
          <SelectV value={sort} onChange={setSort} aria-label="Sort" options={[{ value: 'left', label: 'Closest to running out' }, { value: 'used', label: 'Most used' }, { value: 'name', label: 'Name' }]} />
          <span className="grow" /><span className="small muted">10 demo organizations of 128</span>
        </div>
        {rows.length === 0 ? <Empty title="No organizations match">Try another name.</Empty> : (
          <Table rows={rows} onRowClick={(o) => navigate(`/orgs/all?org=${o.id}&tab=billing`)} columns={[
            { key: 'name', label: 'Organization', render: (o) => <OrgLink id={o.id} /> },
            { key: 'plan', label: 'Plan', render: (o) => <span className="small">{o.status === 'trial' ? 'Trial' : planById(subs[o.id]?.plan).name}</span> },
            { key: 'src', label: 'Runs on', render: (o) => <span className="small">{aiSourceText(o.c)}</span> },
            { key: 'inc', label: 'Included', align: 'right', render: (o) => <span className="ez-mono">{fmt(o.c.included)}</span> },
            { key: 'add', label: 'Added', align: 'right', render: (o) => <span className="ez-mono">{o.c.added ? fmt(o.c.added) : '–'}</span> },
            { key: 'used', label: 'Used this month', width: 190, render: (o) => (o.c.ownKey ? <span className="small muted">{fmt(o.c.actions)} actions on own key</span> : <Meter compact used={o.c.used} limit={o.c.included + o.c.added} />) },
            { key: 'x', label: '', align: 'right', render: (o) => (
              <span onClick={(e) => e.stopPropagation()}>
                <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${o.name}`} />}>
                  <MenuItem icon={Sparkles} onClick={() => setGranting(o)}>Grant credits…</MenuItem>
                </Menu>
              </span>
            ) },
          ]} />
        )}
      </Panel>
      <p className="ez-meta">Every plan includes AI credits each month (Starter 500, Growth 3,000, Business 10,000); change them in Limits & quotas, Plan limits. One credit is one AI action: a reply draft, a summary, an Ask AI answer or an AI agent step.</p>
      <GrantCreditsDialog org={granting} onClose={() => setGranting(null)} />
    </>
  )
}

/* ================= org API keys ================= */
const ACME_KEY = getAi().ownKey
const keysStore = createStore([
  { id: 'k2', org: 'shikho', provider: 'Anthropic', label: 'Support agent', mask: 'sk-ant-api03-…71cd', status: 'In use', last: '5 min ago', by: 'Tahmina Akter', created: '14 Oct 2025' },
  { id: 'k4', org: 'hoshi', provider: 'OpenAI', label: 'Hoshi assistants', mask: 'sk-proj-…e83f', status: 'In use', last: '1 min ago', by: 'Yuki Tanaka', created: '29 Jan 2026' },
  { id: 'k3', org: 'acme', provider: ACME_KEY.provider, label: 'Acme AI', mask: `sk-ant-api03-…${ACME_KEY.tail}`, status: 'Not in use', last: '2 Nov', by: 'Arif Sarkar', created: '20 Feb 2026', note: 'Saved; the workspace uses AI credits' },
  { id: 'k5', org: 'northwind', provider: 'OpenAI', label: 'Main', mask: 'sk-proj-…2a10', status: 'Invalid', last: '6 days ago', by: 'Sam Patel', created: '9 May 2026', note: '401 from OpenAI since 11 Nov; back on AI credits' },
  { id: 'k6', org: 'lopez', provider: 'OpenAI', label: 'Agency key', mask: 'sk-proj-…c771', status: 'Revoked', last: '19 days ago', by: 'Farhan Hossain', created: '20 Jun 2026', note: 'Revoked during suspension' },
])
const KEY_TONE = { 'In use': 'ok', 'Not in use': undefined, Invalid: 'warn', Revoked: undefined }
function Keys() {
  const [keys, setKeys] = useStore(keysStore)
  const [f, setF] = useState('all')
  const [revoke, setRevoke] = useState(null)
  const rows = keys.filter((k) => f === 'all' || k.status === f)
  return (
    <>
      <Alert icon={KeyRound} className="adm-ai-section">Keys are encrypted at rest and never shown in full, including to EzyDesk staff. An organization on its own key does not use AI credits. Revoking removes the key from EzyDesk only; the organization should also rotate it with the provider.</Alert>
      <Panel pad={false} className="adm-ai-section">
        <div className="adm-ai-toolbar">
          <Tabs value={f} onChange={setF} className="grow" items={[{ id: 'all', label: 'All' }, ...['In use', 'Not in use', 'Invalid', 'Revoked'].map((s) => ({ id: s, label: s }))]} />
        </div>
        {rows.length === 0 ? <Empty icon={KeyRound} title="No keys here">Keys organizations add in AI settings show here.</Empty> : (
          <Table rows={rows} columns={[
            { key: 'org', label: 'Organization', render: (k) => <OrgLink id={k.org} /> },
            { key: 'provider', label: 'Provider' },
            { key: 'mask', label: 'Key', render: (k) => <span className="ez-mono small">{k.mask}</span> },
            { key: 'status', label: 'Status', render: (k) => <span title={k.note}><Chip tone={KEY_TONE[k.status]}>{k.status}</Chip></span> },
            { key: 'last', label: 'Last used', render: (k) => <span className="small muted adm-kit-nowrap">{k.last}</span> },
            { key: 'by', label: 'Added by', render: (k) => <span className="small">{k.by}</span> },
            { key: 'act', label: '', align: 'right', render: (k) => k.status !== 'Revoked' && (
              <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${orgName(k.org)} key`} />}>
                {k.status === 'Invalid' && <MenuItem icon={Mail} onClick={() => { logAudit({ action: 'Owner notified', org: k.org, target: `${k.provider} key ${k.mask}`, detail: 'Asked to replace an invalid key' }); toast(`${findOrg(k.org)?.owner} asked to replace the key`) }}>Ask owner to replace</MenuItem>}
                <MenuItem icon={Ban} onClick={() => setRevoke(k)}>Revoke key…</MenuItem>
              </Menu>
            ) },
          ]} />
        )}
      </Panel>
      <ConfirmModal open={!!revoke} onClose={() => setRevoke(null)} danger title="Revoke API key" confirmLabel="Revoke key"
        body={revoke && <>{revoke.status === 'In use' ? <>Built-in AI at <b>{orgName(revoke.org)}</b> switches to the organization's AI credits until a new key is added.</> : <>The key is removed from {orgName(revoke.org)}.</>} MCP connections are not affected. The owner is emailed.</>}
        onConfirm={(r) => {
          setKeys((all) => all.map((x) => (x.id === revoke.id ? { ...x, status: 'Revoked', note: `Revoked by EzyDesk staff: ${r}` } : x)))
          logAudit({ action: 'API key revoked', org: revoke.org, target: `${revoke.provider} key ${revoke.mask}`, reason: r, before: { status: revoke.status }, after: { status: 'revoked' } })
          toast(`Key for ${orgName(revoke.org)} revoked`); setRevoke(null)
        }} />
    </>
  )
}

/* ================= MCP server ================= */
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
const LIMIT_FIELDS = [['org', 'Requests per minute per org', 600], ['conn', 'Requests per minute per connection', 120], ['write', 'Write actions per hour per org', 500], ['burst', 'Burst allowance', 50]]
const mcpStore = createStore({ tools: TOOLS, clients: CLIENTS, limits: Object.fromEntries(LIMIT_FIELDS.map(([k, , v]) => [k, v])) })

function Mcp() {
  const [st, setSt] = useStore(mcpStore)
  const [draft, setDraft] = useState(st.limits)
  const [ask, setAsk] = useState(null) // { kind: 'tool' | 'client' | 'limits', item }
  const dirty = LIMIT_FIELDS.some(([k]) => String(draft[k]) !== String(st.limits[k]))
  const setTool = (id, on) => setSt((s) => ({ ...s, tools: s.tools.map((x) => (x.id === id ? { ...x, on } : x)) }))
  const setClient = (id, on) => setSt((s) => ({ ...s, clients: s.clients.map((x) => (x.id === id ? { ...x, on } : x)) }))
  const it = ask?.item
  return (
    <>
      <Alert icon={Info} className="adm-ai-section">People connect their own Claude, ChatGPT or Codex app to EzyDesk through this server. Those apps run on the person's own AI subscription: they do not use AI credits and do not power anything inside EzyDesk's own screens.</Alert>
      <KpiRow items={[
        { label: 'Status', value: 'Operational' },
        { label: 'Active connections', value: fmt(st.clients.filter((c) => c.on).reduce((a, c) => a + c.conns, 0)) },
        { label: 'Tool calls 24h', value: '68,520' },
        { label: 'p95 latency', value: '310 ms' },
        { label: 'Error rate', value: '0.5%' },
      ]} />
      <div className="grid g2 adm-ai-section">
        <Panel title="Server" actions={<Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => toast('Health check passed: 11 tools listed in 84 ms')}>Run health check</Button>}>
          <dl className="adm-ai-kv">
            <dt>Endpoint</dt><dd className="ez-mono">https://mcp.ezydesk.app/v1</dd>
            <dt>Version</dt><dd>1.8.3 <span className="muted">· deployed 13 Nov 2026</span></dd>
            <dt>Protocol</dt><dd>MCP 2025-06-18 · Streamable HTTP</dd>
            <dt>Auth</dt><dd>OAuth 2.1 per user, scoped to one org; tokens expire after 30 days idle</dd>
            <dt>Uptime 30d</dt><dd>99.95%</dd>
          </dl>
        </Panel>
        <Panel title="Rate limits" actions={dirty && <Button size="sm" variant="ghost" onClick={() => setDraft(st.limits)}>Discard</Button>}>
          <div className="adm-ai-limits">
            {LIMIT_FIELDS.map(([k, l]) => <Field key={k} label={l}><Input type="number" min="1" value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} /></Field>)}
          </div>
          <div className="row adm-ai-gap">
            <span className="muted small grow">Going over returns HTTP 429 with retry-after.</span>
            <Button variant="primary" icon={Gauge} disabled={!dirty} onClick={() => setAsk({ kind: 'limits' })}>Save limits</Button>
          </div>
        </Panel>
      </div>
      <div className="adm-ai-clients">
        {st.clients.map((c) => (
          <div key={c.id} className="adm-ai-client">
            <div className="row"><h4 className="grow">{c.name}</h4><Switch on={c.on} label={`Allow ${c.name}`} onChange={(on) => (on ? (setClient(c.id, true), logAudit({ action: 'MCP client allowed', target: c.name }), toast(`${c.name} connections allowed`)) : setAsk({ kind: 'client', item: c }))} /></div>
            <div className="row small">{c.on ? <><Dot tone="ok" />Allowed</> : <><Dot tone="bad" />Blocked</>}</div>
            <div className="meta">
              <div><small>Connections</small><span className="ez-mono">{c.on ? c.conns : 0}</span></div><div><small>Orgs</small><span className="ez-mono">{c.on ? c.orgs : 0}</span></div>
              <div><small>Calls 24h</small><span className="ez-mono">{fmt(c.calls)}</span></div><div><small>Errors</small><span className="ez-mono">{c.err}</span></div>
            </div>
          </div>
        ))}
      </div>
      <p className="ez-meta adm-ai-section">Clients are told apart by their registered OAuth client ID, so "Other MCP clients" can only be blocked as a group.</p>
      <Panel title="Tools exposed" pad={false} className="adm-ai-section">
        <Table rows={st.tools} columns={[
          { key: 'id', label: 'Tool', render: (t) => <span className={t.on ? 'ez-mono' : 'ez-mono muted'}>{t.id}</span> },
          { key: 'scope', label: 'Scope', render: (t) => <span className="ez-mono muted">{t.scope}</span> },
          { key: 'kind', label: 'Type', render: (t) => <Chip tone={t.kind === 'Write' ? 'warn' : undefined}>{t.kind}</Chip> },
          { key: 'approval', label: 'Human approval', render: (t) => <span className="small">{t.approval === 'Always' ? 'Always required' : t.approval === 'Never' ? 'Not needed' : "Org's approval mode"}</span> },
          { key: 'calls', label: 'Calls 24h', align: 'right', render: (t) => <span className="ez-mono">{fmt(t.calls)}</span> },
          { key: 'on', label: 'Exposed', align: 'right', render: (t) => <Switch on={t.on} label={`Expose ${t.id}`} onChange={(on) => (on ? (setTool(t.id, true), logAudit({ action: 'MCP tool exposed', target: t.id }), toast(`${t.id} exposed for all orgs`)) : setAsk({ kind: 'tool', item: t }))} /> },
        ]} />
      </Panel>
      <ConfirmModal open={ask?.kind === 'tool'} onClose={() => setAsk(null)} danger title={it ? `Hide ${it.id}` : ''} confirmLabel="Hide tool"
        body={it && <>Connected AI apps stop seeing this tool on their next tools/list call; agents relying on it tell people it is unavailable. {fmt(it.calls)} calls in the last 24 hours.</>}
        onConfirm={(r) => { setTool(it.id, false); logAudit({ action: 'MCP tool hidden', target: it.id, reason: r }); toastUndo(`${it.id} hidden for all orgs`, () => setTool(it.id, true)); setAsk(null) }} />
      <ConfirmModal open={ask?.kind === 'client'} onClose={() => setAsk(null)} danger title={it ? `Block ${it.name}` : ''} confirmLabel="Block client"
        body={it && <>{it.conns} active connections across {it.orgs} orgs are disconnected and new {it.name} connections are refused. Built-in AI in EzyDesk is not affected.</>}
        onConfirm={(r) => { setClient(it.id, false); logAudit({ action: 'MCP client blocked', target: it.name, reason: r }); toast(`${it.name} blocked`); setAsk(null) }} />
      <ConfirmModal open={ask?.kind === 'limits'} onClose={() => setAsk(null)} title="Apply new rate limits" confirmLabel="Save limits"
        body="New limits apply to every org within one minute."
        onConfirm={(r) => {
          const keys = LIMIT_FIELDS.map(([k]) => k).filter((k) => String(draft[k]) !== String(st.limits[k]))
          setSt((s) => ({ ...s, limits: { ...draft } }))
          logAudit({ action: 'MCP rate limits changed', target: 'MCP server', reason: r, before: Object.fromEntries(keys.map((k) => [k, String(st.limits[k])])), after: Object.fromEntries(keys.map((k) => [k, String(draft[k])])) })
          toast('Rate limits saved'); setAsk(null)
        }} />
    </>
  )
}

/* ================= agent actions & safety ================= */
const safetyStore = createStore({
  blocked: [
    { id: 'b1', when: 'Today 10:12', org: 'northwind', client: 'ChatGPT', tool: 'orders.refund', reason: 'Refund £640 above org cap of £200 without approval' },
    { id: 'b2', when: 'Today 09:48', org: 'lopez', client: 'Other MCP client', tool: 'conversations.reply', reason: 'Org suspended' },
    { id: 'b3', when: 'Today 08:30', org: 'daraz-mart', client: 'Built-in AI agent', tool: 'contacts.update', reason: 'Bulk update of 1,200 contacts exceeds 100 per call' },
    { id: 'b4', when: 'Yesterday 22:05', org: 'kite', client: 'Claude', tool: 'payments.create_link', reason: 'Gateway in sandbox mode for a live conversation' },
    { id: 'b5', when: 'Yesterday 16:40', org: 'northwind', client: 'Built-in AI agent', tool: 'conversations.reply', reason: 'Prompt-injection pattern in customer message, reply held' },
  ],
  modes: [
    { id: 'm1', org: 'daraz-mart', tool: 'conversations.reply', from: 'Ask first', to: 'Auto', by: 'Rakib Hasan', when: '2 Nov' },
    { id: 'm2', org: 'hoshi', tool: 'requests.create', from: 'Ask first', to: 'Auto', by: 'Yuki Tanaka', when: '28 Oct' },
    { id: 'm3', org: 'northwind', tool: 'contacts.update', from: 'Ask first', to: 'Auto', by: 'Sam Patel', when: '10 Nov' },
  ],
  flags: [
    { id: 'f1', org: 'lopez', signal: '4,100 WhatsApp sends via MCP in one hour from a single token', sev: 'High', status: 'Open' },
    { id: 'f2', org: 'northwind', signal: 'Repeated refund attempts after prompt-injection-like customer messages', sev: 'Medium', status: 'Open' },
    { id: 'f3', org: 'kite', signal: 'One MCP token used from 6 countries within an hour', sev: 'Low', status: 'Open' },
  ],
})
const SEV = { High: 'bad', Medium: 'warn', Low: 'info' }
function Safety() {
  const [st, setSt] = useStore(safetyStore)
  const [tab, setTab] = useState('blocked')
  const [ask, setAsk] = useState(null) // { kind: 'throttle' | 'suspend' | 'dismiss', flag }
  const patch = (list, id, p) => setSt((s) => ({ ...s, [list]: s[list].map((x) => (x.id === id ? { ...x, ...p } : x)) }))
  const f = ask?.flag
  const ACT = {
    throttle: { title: 'Throttle MCP', label: 'Throttle', status: 'Throttled', msg: (o) => `MCP limited to 10 requests per minute for ${o}`, body: (o) => <>MCP requests from <b>{o}</b> are limited to 10 per minute until you lift it. Built-in AI keeps working.</> },
    suspend: { title: 'Suspend MCP access', label: 'Suspend access', status: 'MCP suspended', danger: true, msg: (o) => `MCP access suspended for ${o}`, body: (o) => <>All MCP tokens for <b>{o}</b> are revoked and new connections refused. The rest of their workspace keeps working.</> },
    dismiss: { title: 'Dismiss flag', label: 'Dismiss flag', status: 'Dismissed', msg: () => 'Flag dismissed', body: (o) => <>The signal for {o} is closed without action.</> },
  }
  const a = ask && ACT[ask.kind]
  return (
    <>
      <KpiRow items={[
        { label: 'Blocked actions 7d', value: 186 },
        { label: 'Approval mode changes', value: st.modes.filter((m) => !m.reviewed).length },
        { label: 'Open abuse flags', value: st.flags.filter((x) => x.status === 'Open').length },
        { label: 'Held for prompt injection 7d', value: 23 },
      ]} />
      <Panel pad={false} className="adm-ai-section">
        <div className="adm-ai-toolbar">
          <Tabs value={tab} onChange={setTab} items={[{ id: 'blocked', label: 'Blocked actions' }, { id: 'modes', label: 'Approval mode changes' }, { id: 'flags', label: 'Abuse flags' }]} />
        </div>
        {tab === 'blocked' && <Table rows={st.blocked} columns={[
          { key: 'when', label: 'When', render: (b) => <span className="small muted adm-kit-nowrap">{b.when}</span> },
          { key: 'org', label: 'Organization', render: (b) => <OrgLink id={b.org} /> },
          { key: 'client', label: 'From', render: (b) => <span className="small">{b.client}</span> },
          { key: 'tool', label: 'Tool', render: (b) => <span className="ez-mono small">{b.tool}</span> },
          { key: 'reason', label: 'Why blocked', render: (b) => <span className="small">{b.reason}</span> },
          { key: 'act', label: '', align: 'right', render: (b) => (b.reviewed ? <Chip tone="ok">Reviewed</Chip> : <Button size="sm" variant="ghost" onClick={() => { patch('blocked', b.id, { reviewed: true }); toastUndo('Marked reviewed', () => patch('blocked', b.id, { reviewed: false })) }}>Mark reviewed</Button>) },
        ]} />}
        {tab === 'modes' && (st.modes.length ? <Table rows={st.modes} columns={[
          { key: 'org', label: 'Organization', render: (m) => <OrgLink id={m.org} /> },
          { key: 'tool', label: 'Tool', render: (m) => <span className="ez-mono small">{m.tool}</span> },
          { key: 'chg', label: 'Change', render: (m) => <span className="small">{m.from} → <b>{m.to}</b></span> },
          { key: 'by', label: 'Changed by', render: (m) => <span className="small">{m.by} · <span className="muted">{m.when}</span></span> },
          { key: 'act', label: '', align: 'right', render: (m) => (m.reviewed ? <Chip tone="ok">Reviewed</Chip> : (
            <div className="row adm-ai-end">
              <Button size="sm" variant="ghost" icon={Mail} onClick={() => { logAudit({ action: 'Owner notified', org: m.org, target: m.tool, detail: 'Recommended turning approval back on' }); toast(`${findOrg(m.org)?.owner} emailed a recommendation`) }}>Email owner</Button>
              <Button size="sm" variant="ghost" onClick={() => { patch('modes', m.id, { reviewed: true }); toastUndo('Marked reviewed', () => patch('modes', m.id, { reviewed: false })) }}>Mark reviewed</Button>
            </div>
          )) },
        ]} /> : <Empty icon={CircleCheck} title="No changes">Every org asks first for write tools.</Empty>)}
        {tab === 'modes' && <p className="ez-meta adm-ai-pad">Organizations choose their own approval mode. EzyDesk staff can recommend a change but cannot change it for them.</p>}
        {tab === 'flags' && <Table rows={st.flags} columns={[
          { key: 'org', label: 'Organization', render: (x) => <OrgLink id={x.org} /> },
          { key: 'signal', label: 'Signal', render: (x) => <span className="small">{x.signal}</span> },
          { key: 'sev', label: 'Severity', render: (x) => <Chip tone={SEV[x.sev]}>{x.sev}</Chip> },
          { key: 'status', label: 'Status', render: (x) => <Chip tone={x.status === 'Open' ? 'warn' : x.status === 'Dismissed' ? undefined : 'bad'}>{x.status}</Chip> },
          { key: 'act', label: '', align: 'right', render: (x) => (x.status === 'Open' ? (
            <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${orgName(x.org)}`} />}>
              <MenuItem icon={Gauge} onClick={() => setAsk({ kind: 'throttle', flag: x })}>Throttle MCP…</MenuItem>
              <MenuItem icon={ShieldAlert} onClick={() => setAsk({ kind: 'suspend', flag: x })}>Suspend MCP access…</MenuItem>
              <MenuItem onClick={() => setAsk({ kind: 'dismiss', flag: x })}>Dismiss…</MenuItem>
            </Menu>
          ) : <Button size="sm" variant="ghost" onClick={() => { patch('flags', x.id, { status: 'Open' }); logAudit({ action: 'AI abuse flag reopened', org: x.org, target: x.signal }); toast('Flag reopened, restrictions lifted') }}>Reopen</Button>) },
        ]} />}
      </Panel>
      <ConfirmModal open={!!a} onClose={() => setAsk(null)} danger={a?.danger} title={a?.title} confirmLabel={a?.label} body={a && f && a.body(orgName(f.org))}
        onConfirm={(r) => { patch('flags', f.id, { status: a.status }); logAudit({ action: `AI abuse flag: ${a.status.toLowerCase()}`, org: f.org, target: f.signal, reason: r }); toast(a.msg(orgName(f.org))); setAsk(null) }} />
    </>
  )
}

const VIEWS = { usage: Credits, keys: Keys, mcp: Mcp, safety: Safety }
const HEAD = {
  usage: ['AI credits', 'Built-in AI usage against AI credits, platform-wide and per organization, this month'],
  keys: ['Org API keys', 'Anthropic and OpenAI keys organizations added to run built-in AI on their own account'],
  mcp: ['MCP server', 'The EzyDesk MCP server people connect their own Claude, ChatGPT or Codex app to'],
  safety: ['Agent actions & safety', 'What AI was stopped from doing, and why'],
}
export default function Page({ page }) {
  const View = VIEWS[page] ?? Credits
  const [t, s] = HEAD[page] ?? HEAD.usage
  return (
    <>
      <PageHeader title={t} subtitle={s} />
      <View />
    </>
  )
}
