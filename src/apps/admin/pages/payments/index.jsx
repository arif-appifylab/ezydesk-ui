// Payment gateways: the gateways organizations connect to take payments from their own customers through payment links.
// EzyDesk never holds that money and does not bill organizations here.
import './payments.css'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleCheck, RefreshCw, Search, Mail, Flag, Pause, Play, TriangleAlert, Download, MessageSquare, FileText, Info } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Tabs, Segmented, Input, Select, Field, Textarea, Modal, Drawer, Progress, Empty,
} from '../../../../components/ui'
import { toast } from '../../Shell'
import { ConfirmModal, OrgLink, StatusChip, useOrgs } from '../../admin-kit'
import { logAudit, findOrg, nowLabel } from '../../store'
import { Toggle } from '../support/kit'
import { addSupportRequest, addSupportMessage, findSupportRequest, supportRequestFor, supportHref } from '../support/store'
import { usePayments, usePaymentsUi, patchGateway, patchGatewayOrg, patchIssue, addIssueEvent, gatewayStatus, evidenceStatus } from './store'

/* ---------- helpers ---------- */
const fmt = (n) => Math.round(n).toLocaleString('en-US')
const orgName = (id) => findOrg(id)?.name ?? id

/* ---------- data: payment links, last 30 days ---------- */
const BYORG = [
  { org: 'daraz-mart', sent: 9120, opened: 7840, paid: 6410, expired: 1980, failed: 214, vol: '৳ 15.1M', top: 'ShurjoPay' },
  { org: 'shikho', sent: 4310, opened: 3720, paid: 3050, expired: 940, failed: 96, vol: '৳ 3.41M', top: 'bKash' },
  { org: 'acme', sent: 2280, opened: 2010, paid: 1540, expired: 560, failed: 48, vol: '$ 130.1K + ৳ 971.8K', top: 'Stripe' },
  { org: 'hoshi', sent: 1940, opened: 1700, paid: 1380, expired: 470, failed: 32, vol: '¥ 6.1M', top: 'Stripe' },
  { org: 'rossi', sent: 410, opened: 350, paid: 250, expired: 140, failed: 14, vol: '€ 21.9K', top: 'Stripe' },
  { org: 'northwind', sent: 120, opened: 84, paid: 41, expired: 70, failed: 8, vol: '£ 2.3K', top: 'Stripe' },
  { org: 'kite', sent: 42, opened: 40, paid: 31, expired: 9, failed: 0, vol: 'Sandbox', top: 'ShurjoPay' },
]
const RECENT = [
  { id: 'PL-88431', org: 'daraz-mart', amount: '৳ 2,850', gw: 'ShurjoPay', status: 'Paid', when: '2 min ago', by: 'AI agent' },
  { id: 'PL-88430', org: 'acme', amount: '$ 49.00', gw: 'Stripe', status: 'Opened', when: '6 min ago', by: 'Sara Ali' },
  { id: 'PL-88428', org: 'shikho', amount: '৳ 1,500', gw: 'bKash', status: 'Paid', when: '9 min ago', by: 'Rafi Islam' },
  { id: 'PL-88425', org: 'hoshi', amount: '¥ 12,400', gw: 'Stripe', status: 'Sent', when: '14 min ago', by: 'Yuki Tanaka' },
  { id: 'PL-88419', org: 'daraz-mart', amount: '৳ 640', gw: 'SSLCommerz', status: 'Failed', when: '21 min ago', by: 'AI agent' },
  { id: 'PL-88402', org: 'rossi', amount: '€ 120.00', gw: 'Stripe', status: 'Expired', when: '1 h ago', by: 'Giulia Conti' },
]
const stTone = { Paid: 'ok', Opened: 'info', Sent: undefined, Failed: 'bad', Expired: 'warn' }

/* ---------- gateways ---------- */
function GwName({ g, sub }) {
  return (
    <span className="adm-payments-gw">
      <span className={`adm-payments-gwlogo ${g.tint}`} aria-hidden="true">{g.name.slice(0, 2)}</span>
      <span className="adm-payments-gwtext"><span className="ez-row-title">{g.name}{g.beta && <Chip tone="acc" className="adm-payments-beta">Beta</Chip>}</span>{sub && <span className="ez-meta">{sub}</span>}</span>
    </span>
  )
}

function Gateways() {
  const { gateways: gws } = usePayments()
  const [orgs] = useOrgs()
  const [openId, setOpenId] = useState(null)
  const [ask, setAsk] = useState(null)
  const open = gws.find((g) => g.id === openId)
  const live = (g) => g.orgs.filter((o) => o.mode === 'Live').length
  const sandbox = (g) => g.orgs.filter((o) => o.mode === 'Sandbox').length

  const setEnabled = (g, on) => setAsk(on ? {
    title: `Turn ${g.name} back on for all organizations?`, label: `Turn on ${g.name}`,
    body: <>Agents and AI agents can send {g.name} payment links again. The {g.orgs.length} connected organizations keep their own keys, so nothing has to be set up again.</>,
    run: (reason) => {
      patchGateway(g.id, { enabled: true })
      logAudit({ action: 'Gateway enabled', target: g.name, reason, before: { platform: 'off' }, after: { platform: 'on' }, detail: `${g.orgs.length} organizations connected` })
      toast(`${g.name} is on for all organizations`)
    },
  } : {
    title: `Turn off ${g.name} for all organizations?`, label: `Turn off ${g.name}`, danger: true,
    body: <>{g.orgs.length} organizations have {g.name} connected ({live(g)} live). Payment links already sent keep working until they expire; nobody can send new {g.name} links. Owners of the connected organizations get an email with your reason.</>,
    run: (reason) => {
      patchGateway(g.id, { enabled: false })
      logAudit({ action: 'Gateway disabled', target: g.name, reason, before: { platform: 'on' }, after: { platform: 'off' }, detail: `${g.orgs.length} organizations affected, owners emailed` })
      toast(`${g.name} turned off platform-wide`)
    },
  })
  const pause = (g, o) => setAsk({
    title: `Pause ${g.name} for ${orgName(o.org)}?`, label: 'Pause gateway', danger: true,
    body: <>New payment links from {orgName(o.org)} cannot use {g.name} until you resume it. Links already paid are not affected. The owner gets an email with your reason.</>,
    run: (reason) => {
      patchGatewayOrg(g.id, o.org, { paused: true, pausedReason: reason })
      logAudit({ action: 'Gateway paused', org: o.org, target: g.name, reason, before: { [g.id]: 'active' }, after: { [g.id]: 'paused' } })
      toast(`${g.name} paused for ${orgName(o.org)}`)
    },
  })
  const resume = (g, o) => {
    patchGatewayOrg(g.id, o.org, { paused: false, pausedReason: null })
    logAudit({ action: 'Gateway resumed', org: o.org, target: g.name, before: { [g.id]: 'paused' }, after: { [g.id]: 'active' } })
    toast(`${g.name} resumed for ${orgName(o.org)}`)
  }
  const healthCheck = (g) => {
    const result = g.health === 'degraded' ? 'API responds, IPN callbacks about 6 minutes late' : `responded in ${g.ms} ms`
    patchGateway(g.id, { checked: `${nowLabel()}, by you: ${result}` })
    toast(g.health === 'degraded' ? `${g.name} is still degraded: IPN callbacks are late` : `${g.name} health check passed in ${g.ms} ms`)
  }

  return (
    <>
      <KpiRow items={[
        { label: 'Gateways on', value: `${gws.filter((g) => g.enabled).length} of ${gws.length}` },
        { label: 'Live connections', value: gws.reduce((a, g) => a + live(g), 0) },
        { label: 'Sandbox connections', value: gws.reduce((a, g) => a + sandbox(g), 0) },
        { label: 'Payment success (7d)', value: '96.9%' },
      ]} />
      <div className="adm-payments-banner info">
        <Info /><span className="grow">Organizations connect these gateways with their own merchant accounts and send payment links to their customers in chat. EzyDesk never holds the money, and this is not how organizations pay EzyDesk.</span>
      </div>
      <Panel pad={false} className="adm-payments-section">
        <Table onRowClick={(r) => setOpenId(r.id)} columns={[
          { key: 'name', label: 'Gateway', render: (g) => <GwName g={g} sub={g.region} /> },
          { key: 'methods', label: 'Methods', render: (g) => <span className="muted small">{g.methods}</span> },
          { key: 'status', label: 'Status', render: (g) => { const s = gatewayStatus(g); return <span className="row small"><Dot tone={s.tone} />{s.label}</span> } },
          { key: 'live', label: 'Live orgs', align: 'right', render: (g) => <span className="ez-mono">{live(g)}</span> },
          { key: 'sandbox', label: 'Sandbox orgs', align: 'right', render: (g) => <span className="ez-mono">{sandbox(g)}</span> },
          { key: 'success', label: 'Success 7d', align: 'right', render: (g) => <span className="ez-mono">{g.success}%</span> },
          { key: 'enabled', label: 'On for all orgs', align: 'right', render: (g) => <span className="adm-payments-onoff" onClick={(e) => e.stopPropagation()}><Toggle on={g.enabled} label={`${g.name} on for all organizations`} onChange={(on) => setEnabled(g, on)} /></span> },
        ]} rows={gws} />
      </Panel>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.name} gateway` : ''}
        footer={open && <><Button icon={RefreshCw} style={{ marginRight: 'auto' }} onClick={() => healthCheck(open)}>Run health check</Button><Button onClick={() => setOpenId(null)}>Close</Button></>}>
        {open && (
          <div className="stack adm-payments-drawer">
            <div className="row"><GwName g={open} sub={`${open.region} · ${open.currencies}`} /><span className="grow" /><Chip tone={open.enabled ? 'ok' : 'bad'}>{open.enabled ? 'On for all orgs' : 'Off platform-wide'}</Chip></div>
            {open.note && open.enabled && <div className="adm-payments-banner flat"><TriangleAlert /><span className="grow">{open.note}</span></div>}
            <dl className="adm-payments-kv">
              <dt>Status</dt><dd className="row"><Dot tone={gatewayStatus(open).tone} />{gatewayStatus(open).label}</dd>
              <dt>Last health check</dt><dd>{open.checked}</dd>
              <dt>Methods</dt><dd>{open.methods}</dd>
              <dt>Callback URL</dt><dd className="mono">pay.ezydesk.app/cb/{open.id}</dd>
              <dt>IPN / webhook</dt><dd className="mono">hooks.ezydesk.app/pay/{open.id}</dd>
              <dt>Credentials</dt><dd>Each organization's own keys, stored encrypted. Sandbox and live keys are separate.</dd>
            </dl>
            <div className="adm-payments-note"><b>Fees · </b>{open.fee}</div>
            <div>
              <h3 className="ez-section-title adm-payments-h">Connected organizations</h3>
              {open.orgs.length === 0 ? <Empty title="No organizations connected">Organizations connect {open.name} from Integrations in their workspace.</Empty> : (
                <Panel pad={false}>
                  <Table columns={[
                    { key: 'org', label: 'Organization', render: (o) => <OrgLink id={o.org} /> },
                    { key: 'mode', label: 'Mode', render: (o) => { const st = orgs.find((x) => x.id === o.org)?.status; return <span className="row">{o.paused ? <Chip tone="warn">Paused</Chip> : <Chip tone={o.mode === 'Live' ? 'ok' : 'info'}>{o.mode}</Chip>}{(st === 'suspended' || st === 'deletion') && <StatusChip status={st} />}</span> } },
                    { key: 'vol', label: 'Volume 30d', align: 'right', render: (o) => <span className="small">{o.vol}</span> },
                    { key: 'act', label: '', align: 'right', render: (o) => (o.paused
                      ? <Button size="sm" icon={Play} onClick={() => resume(open, o)}>Resume</Button>
                      : <Button size="sm" variant="ghost" icon={Pause} onClick={() => pause(open, o)}>Pause</Button>) },
                  ]} rows={open.orgs.map((o) => ({ ...o, id: o.org }))} />
                </Panel>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmModal open={!!ask} onClose={() => setAsk(null)} title={ask?.title} body={ask?.body} confirmLabel={ask?.label} danger={ask?.danger}
        reasonPlaceholder="For example: gateway asked us to stop new payments while they fix duplicate callbacks"
        onConfirm={(reason) => { ask.run(reason); setAsk(null) }} />
    </>
  )
}

/* ---------- payment links activity ---------- */
const PERIODS = [{ id: '7d', label: '7 days' }, { id: '30d', label: '30 days' }, { id: '90d', label: '90 days' }]
const NUMS = ['sent', 'opened', 'paid', 'expired', 'failed']

function Links() {
  const [ui, setUi] = usePaymentsUi()
  const { period, status } = ui
  const k = { '7d': 0.24, '30d': 1, '90d': 2.9 }[period]
  // Scale each row first, then add the rows up, so the KPIs always equal the table.
  const rows = BYORG.map((r) => ({ ...r, id: r.org, ...Object.fromEntries(NUMS.map((n) => [n, Math.round(r[n] * k)])) }))
  const tot = Object.fromEntries(NUMS.map((n) => [n, rows.reduce((a, r) => a + r[n], 0)]))
  const recent = RECENT.filter((r) => status === 'All statuses' || r.status === status)
  const exportCsv = () => {
    const head = ['Organization', 'Top gateway', ...NUMS.map((n) => n[0].toUpperCase() + n.slice(1)), 'Volume (30 days)']
    const body = rows.map((r) => [orgName(r.org), r.top, ...NUMS.map((n) => r[n]), r.vol])
    const csv = [head, ...body].map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = `payment-links-by-org-${period}.csv`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast(`Downloaded payment-links-by-org-${period}.csv`)
  }
  return (
    <>
      <div className="row adm-payments-filters"><Segmented value={period} onChange={(p) => setUi({ period: p })} items={PERIODS} /><span className="grow" /><Button size="sm" icon={Download} onClick={exportCsv}>Export CSV</Button></div>
      <KpiRow items={[
        { label: 'Links sent', value: fmt(tot.sent) },
        { label: 'Paid', value: fmt(tot.paid), delta: `${Math.round((tot.paid / tot.sent) * 100)}% conversion`, trend: 'up' },
        { label: 'Expired', value: fmt(tot.expired) },
        { label: 'Failed', value: fmt(tot.failed) },
        { label: 'Sent by AI agents', value: '38%' },
      ]} />
      <div className="grid g21 adm-payments-section">
        <Panel title="By organization" pad={false}>
          <Table columns={[
            { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
            { key: 'top', label: 'Top gateway', render: (r) => <span className="small">{r.top}</span> },
            { key: 'sent', label: 'Sent', align: 'right', render: (r) => <span className="ez-mono">{fmt(r.sent)}</span> },
            { key: 'paid', label: 'Paid', align: 'right', render: (r) => <span className="ez-mono">{fmt(r.paid)}</span> },
            { key: 'expired', label: 'Expired', align: 'right', render: (r) => <span className="ez-mono">{fmt(r.expired)}</span> },
            { key: 'failed', label: 'Failed', align: 'right', render: (r) => <span className="ez-mono">{fmt(r.failed)}</span> },
            { key: 'conv', label: 'Conversion', align: 'right', render: (r) => { const c = r.sent ? Math.round((r.paid / r.sent) * 100) : 0; return <Chip tone={c < 50 ? 'warn' : undefined}>{c}%</Chip> } },
            { key: 'vol', label: 'Volume 30d', align: 'right', render: (r) => <span className="small">{r.vol}</span> },
          ]} rows={rows} />
          <div className="muted xs adm-payments-foot">All {rows.length} organizations that sent payment links in this period. Volume is always the last 30 days, in each organization's own currency.</div>
        </Panel>
        <Panel title="Funnel">
          <div className="adm-payments-funnel">
            {[['Sent', tot.sent], ['Opened', tot.opened], ['Paid', tot.paid], ['Expired', tot.expired], ['Failed', tot.failed]].map(([l, v]) => (
              <div key={l}><span className="muted">{l}</span><Progress value={tot.sent ? (v / tot.sent) * 100 : 0} tone={l === 'Failed' ? 'bad' : l === 'Expired' ? 'warn' : l === 'Paid' ? 'ok' : undefined} /><b className="ez-mono">{fmt(v)}</b></div>
            ))}
          </div>
          <div className="muted xs adm-payments-funnel-note">Links expire after 24 hours unless the organization changes it. Links still open are neither paid, expired nor failed.</div>
        </Panel>
      </div>
      <Panel title="Latest links" pad={false} actions={<Select value={status} aria-label="Filter by status" onChange={(e) => setUi({ status: e.target.value })} options={['All statuses', 'Sent', 'Opened', 'Paid', 'Failed', 'Expired']} />} className="adm-payments-section">
        {recent.length === 0 ? <Empty title="No recent links with this status">Pick another status to see the latest links.</Empty> : (
          <Table columns={[
            { key: 'id', label: 'Link', render: (r) => <span className="mono">{r.id}</span> },
            { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
            { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="ez-mono">{r.amount}</span> },
            { key: 'gw', label: 'Gateway' },
            { key: 'by', label: 'Sent by', render: (r) => (r.by === 'AI agent' ? <Chip tone="acc">AI agent</Chip> : r.by) },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={stTone[r.status]}>{r.status}</Chip> },
            { key: 'when', label: 'Updated', render: (r) => <span className="muted small">{r.when}</span> },
          ]} rows={recent} />
        )}
      </Panel>
    </>
  )
}

/* ---------- failed & disputed ---------- */
function Disputes() {
  const { issues: items } = usePayments()
  useOrgs() // re-render when an org changes (names, status)
  const [ui, setUi] = usePaymentsUi()
  const { tab, q } = ui
  const navigate = useNavigate()
  const [openId, setOpenId] = useState(null)
  const [esc, setEsc] = useState(null)
  const [escText, setEscText] = useState('')
  const [resolving, setResolving] = useState(null)
  const open = items.find((i) => i.id === openId)
  const rows = items.filter((i) => (tab === 'Resolved' ? i.resolved : !i.resolved && i.kind === tab) && `${i.id} ${orgName(i.org)} ${i.gw}`.toLowerCase().includes(q.toLowerCase()))

  const resync = (i) => {
    const ok = i.reason.startsWith('Paid at gateway')
    addIssueEvent(i.id, ok ? `Re-synced with ${i.gw}: transaction successful, link marked Paid` : `Re-synced with ${i.gw}: status unchanged`, ok ? { resolved: true, reason: 'Status synced: paid' } : { synced: nowLabel() })
    if (ok) logAudit({ action: 'Payment link re-synced', org: i.org, target: i.link, before: { status: 'Opened' }, after: { status: 'Paid' }, detail: `Status read again from ${i.gw}` })
    toast(ok ? `${i.id} synced from ${i.gw}: marked Paid` : `${i.gw} confirms the status is unchanged`)
  }
  // The conversation with the org about one item is a support request (Org support, Support inbox).
  const source = (i) => `${i.kind === 'Disputed' ? 'Dispute' : 'Failed payment'} ${i.id}`
  const requestOf = (i) => (i.request && findSupportRequest(i.request)) || supportRequestFor(source(i))
  const openConversation = (i) => {
    const existing = requestOf(i)
    if (existing) { navigate(supportHref(existing.id)); return }
    const owner = findOrg(i.org)?.owner ?? 'the owner'
    const body = i.kind === 'Disputed'
      ? `Hi ${owner.split(' ')[0]}, a customer payment of ${i.amount} (payment link ${i.link}, via ${i.gw}) was disputed: ${i.reason}. Evidence is due ${i.due}. You can answer it from your EzyDesk dashboard under Settings, Payments, Disputes, where the chat transcript and the link history are attached. Reply here if you need anything.`
      : `Hi ${owner.split(' ')[0]}, payment link ${i.link} (${i.amount}, via ${i.gw}) has a problem: ${i.reason}. Reply here if you would like us to look into it with you.`
    const request = addSupportRequest({ org: i.org, topic: 'Payments', priority: i.kind === 'Disputed' ? 'high' : 'normal', source: source(i), subject: `${source(i)}: ${i.amount} via ${i.gw}`, body })
    addIssueEvent(i.id, `${owner} emailed about this ${i.kind === 'Disputed' ? 'dispute' : 'payment'} (support request ${request.id})`, { request: request.id })
    toast(`${owner} emailed; ${request.id} opened in the support inbox`, { label: 'Open', onClick: () => navigate(supportHref(request.id)) })
  }
  const [asking, setAsking] = useState(null)
  // Puts the dispute in the org's own dashboard (Settings, Payments, Disputes) with the transcript and link history attached.
  const askEvidence = (i) => {
    const owner = findOrg(i.org)?.owner ?? 'the owner'
    const where = i.gw === 'Stripe' ? 'their EzyDesk dashboard, where they submit it to Stripe directly' : `their EzyDesk dashboard, with the steps to submit it in their ${i.gw} merchant panel`
    addIssueEvent(i.id, `${owner} asked to submit evidence in ${where}`, { evidence: { state: 'waiting', askedAt: nowLabel() } })
    logAudit({ action: 'Dispute evidence requested', org: i.org, target: i.id, detail: `${owner} emailed; the dispute, chat transcript and link history for ${i.link} wait in their dashboard. Due ${i.due}.` })
    toast(`${owner} asked for evidence. Due ${i.due}.`)
    setAsking(null)
  }
  const escalate = () => {
    addIssueEvent(esc.id, `Escalated to ${esc.gw} partner support: ${escText.trim()}`, { escalated: nowLabel() })
    logAudit({ action: 'Escalated to gateway', org: esc.org, target: esc.id, reason: escText.trim(), detail: `Sent to ${esc.gw} partner support from partners@ezydesk.app` })
    toast(`${esc.id} escalated to ${esc.gw} partner support`)
    setEsc(null)
  }
  const convLabel = (i) => (requestOf(i) ? 'Open conversation' : 'Message org')
  const convIcon = (i) => (requestOf(i) ? MessageSquare : Mail)
  const [emptyTitle, emptyText] = q ? ['Nothing matches your search', 'Try a reference, an organization or a gateway.']
    : { Disputed: ['No open disputes', 'Chargebacks and disputes on payment links show here.'], Failed: ['No failed payments to look at', 'Payments that failed or did not sync show here.'], Resolved: ['Nothing resolved yet', 'Items you resolve or re-sync move here.'] }[tab]

  return (
    <>
      <Panel pad={false} className="adm-payments-section">
        <div className="adm-payments-toolbar">
          <Tabs value={tab} onChange={(t) => setUi({ tab: t })} className="grow" items={[{ id: 'Disputed', label: 'Disputed' }, { id: 'Failed', label: 'Failed' }, { id: 'Resolved', label: 'Resolved' }]} />
          <Input icon={Search} value={q} onChange={(e) => setUi({ q: e.target.value })} placeholder="Search reference, org, gateway" aria-label="Search reference, organization or gateway" />
        </div>
        {rows.length === 0 ? <Empty icon={CircleCheck} title={emptyTitle}>{emptyText}</Empty> : (
          <Table onRowClick={(r) => setOpenId(r.id)} columns={[
            { key: 'id', label: 'Reference', render: (r) => <span className="mono">{r.id}</span> },
            { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
            { key: 'gw', label: 'Gateway' },
            { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="ez-mono">{r.amount}</span> },
            { key: 'reason', label: 'Reason', render: (r) => <span className="small">{r.reason}</span> },
            { key: 'opened', label: 'Opened', render: (r) => <span className="small muted">{r.opened}</span> },
            ...(tab === 'Failed' ? [] : [{ key: 'due', label: 'Evidence', render: (r) => (r.due ? (r.resolved ? <span className="small muted">Due {r.due}</span> : <Chip tone={evidenceStatus(r).tone}>{evidenceStatus(r).label}</Chip>) : <span className="muted">–</span>) }]),
            { key: 'act', label: '', align: 'right', render: (r) => !r.resolved && (
              <div className="row adm-payments-rowact" onClick={(e) => e.stopPropagation()}>
                {r.kind === 'Failed' ? <Button size="sm" icon={RefreshCw} onClick={() => resync(r)}>Re-sync</Button>
                  : !r.evidence ? <Button size="sm" icon={FileText} onClick={() => setAsking(r)}>Ask for evidence</Button> : null}
                <Button size="sm" variant="ghost" onClick={() => setResolving(r)}>Resolve</Button>
              </div>
            ) },
          ]} rows={rows} />
        )}
      </Panel>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open?.id}
        footer={open && !open.resolved && <>
          {!open.escalated && <Button icon={Flag} style={{ marginRight: 'auto' }} onClick={() => { setEsc(open); setEscText('') }}>Escalate to {open.gw}</Button>}
          {open.kind === 'Failed' && <Button icon={RefreshCw} onClick={() => resync(open)}>Re-sync</Button>}
          <Button variant="primary" onClick={() => setResolving(open)}>Mark resolved</Button>
        </>}>
        {open && (
          <div className="stack adm-payments-drawer">
            <div className="row wrap">
              <Chip tone={open.resolved ? 'ok' : open.kind === 'Disputed' ? 'warn' : 'bad'}>{open.resolved ? 'Resolved' : open.kind}</Chip>
              {open.escalated && !open.resolved && <Chip tone="info">Escalated to {open.gw}</Chip>}
              <b className="adm-payments-amount">{open.amount}</b><span className="muted">via {open.gw}</span>
            </div>
            <dl className="adm-payments-kv">
              <dt>Organization</dt><dd><OrgLink id={open.org} /></dd>
              <dt>Payment link</dt><dd className="mono">{open.link}</dd>
              <dt>Their customer</dt><dd className="mono">{open.customer}</dd>
              <dt>Reason</dt><dd>{open.reason}</dd>
              {open.due && <><dt>Evidence</dt><dd>{open.resolved ? `Due ${open.due}` : <Chip tone={evidenceStatus(open).tone}>{evidenceStatus(open).label}</Chip>}{open.evidence?.askedAt && <span className="muted small"> · asked {open.evidence.askedAt}</span>}</dd></>}
            </dl>
            <div className="adm-payments-note">{open.kind === 'Disputed'
              ? <>The organization owns the merchant account and the customer, so it answers the dispute. Asking for evidence puts the dispute in its EzyDesk dashboard with the chat transcript and link history attached{open.gw === 'Stripe' ? '; it submits to Stripe from there' : `, with the steps to submit in its ${open.gw} merchant panel`}. To read the chat yourself, impersonate the organization with a reason.</>
              : <>The organization owns the merchant account and the customer. To read the chat itself, open the organization and impersonate it with a reason.</>}</div>
            {!open.resolved && (
              <div className="row wrap">
                {open.kind === 'Disputed' && !open.evidence && <Button size="sm" icon={FileText} onClick={() => setAsking(open)}>Ask for evidence</Button>}
                <Button size="sm" variant="ghost" icon={convIcon(open)} onClick={() => openConversation(open)}>{convLabel(open)}</Button>
              </div>
            )}
            <div><h3 className="ez-section-title adm-payments-h">Timeline</h3><div className="adm-payments-timeline">{open.timeline.map(([w, t], i) => <div key={i}><small>{w}</small>{t}</div>)}</div></div>
          </div>
        )}
      </Drawer>

      <ConfirmModal open={!!resolving} onClose={() => setResolving(null)} title={`Mark ${resolving?.id} resolved?`} confirmLabel="Mark resolved"
        reasonLabel="Resolution note (saved to the audit log)" reasonPlaceholder="For example: evidence submitted, chargeback reversed"
        body={resolving && <>Moves {resolving.id} ({orgName(resolving.org)}, {resolving.amount}) to Resolved.</>}
        onConfirm={(note) => {
          addIssueEvent(resolving.id, `Resolved by Nadia Karim: ${note}`, { resolved: true })
          logAudit({ action: 'Payment issue resolved', org: resolving.org, target: resolving.id, reason: note, before: { status: resolving.kind }, after: { status: 'Resolved' } })
          toast(`${resolving.id} resolved`)
          setResolving(null)
        }} />

      <ConfirmModal open={!!asking} onClose={() => setAsking(null)} reason={false} title={asking ? `Ask ${orgName(asking.org)} for evidence?` : ''} confirmLabel="Ask for evidence"
        body={asking && <>{findOrg(asking.org)?.owner ?? 'The owner'} is emailed, and {asking.id} ({asking.amount}, {asking.reason.toLowerCase()}) waits in their EzyDesk dashboard under Settings, Payments, Disputes with the chat transcript and payment link history attached. Evidence is due <b>{asking.due}</b>.</>}
        onConfirm={() => askEvidence(asking)} />

      <Modal open={!!esc} onClose={() => setEsc(null)} title={esc ? `Escalate ${esc.id} to ${esc.gw}` : ''} width={500}
        footer={<><Button onClick={() => setEsc(null)}>Cancel</Button><Button variant="primary" disabled={escText.trim().length < 4} onClick={escalate}>Send escalation</Button></>}>
        <Field label="Message to gateway support" hint="Sent from partners@ezydesk.app with the transaction reference. Saved to the audit log."><Textarea value={escText} onChange={(e) => setEscText(e.target.value)} placeholder="Describe what you need from the gateway" /></Field>
      </Modal>
    </>
  )
}

const VIEWS = { gateways: Gateways, links: Links, disputes: Disputes }
const HEAD = {
  gateways: ['Org payment gateways', 'Gateways organizations connect to take payments from their own customers through payment links. This is not EzyDesk billing.'],
  links: ['Payment links activity', 'Payment links organizations sent to their own customers, across all organizations'],
  disputes: ['Failed and disputed payments', 'Payments from customers to organizations that failed, did not sync or were disputed'],
}

export default function Page({ page }) {
  const View = VIEWS[page] ?? Gateways
  const [t, s] = HEAD[page] ?? HEAD.gateways
  return (
    <>
      <PageHeader title={t} subtitle={s} />
      <View />
    </>
  )
}
