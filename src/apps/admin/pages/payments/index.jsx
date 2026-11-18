import './payments.css'
import { useEffect, useState } from 'react'
import { CircleCheck, RefreshCw, Search, Mail, Flag, ExternalLink, Pause, Play, Ban, TriangleAlert } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Tabs, Segmented, Input, Select, Field, Textarea, Modal, Drawer, Progress, Empty,
} from '../../../../components/ui'
import { orgById } from '../../data'

/* ---------- helpers ---------- */
const fmt = (n) => Math.round(n).toLocaleString('en-US')
const initials = (n) => n.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
const orgName = (id) => orgById(id)?.name ?? id
function Org({ id, sub }) {
  const name = orgName(id)
  return <span className="adm-payments-org"><span className="adm-payments-logo">{initials(name)}</span><span><span className="truncate">{name}</span>{sub && <span className="muted xs">{sub}</span>}</span></span>
}
function useToast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 2800); return () => clearTimeout(t) }, [msg])
  return [msg ? <div className="adm-payments-toast" role="status"><CircleCheck />{msg}</div> : null, setMsg]
}
function Confirm({ c, onClose }) {
  const [reason, setReason] = useState('')
  if (!c) return null
  return (
    <Modal open onClose={onClose} title={c.title} width={470}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={c.danger ? 'danger' : 'primary'} disabled={c.reason && !reason.trim()} onClick={() => { c.onYes(reason.trim()); onClose() }}>{c.label}</Button></>}>
      <div className="stack">
        <div style={{ fontSize: 13.5 }}>{c.body}</div>
        {c.reason && <Field label={c.reasonLabel ?? 'Reason'}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} style={{ minHeight: 70 }} placeholder={c.placeholder ?? 'Shown in the audit log'} /></Field>}
      </div>
    </Modal>
  )
}
const Toggle = ({ on, onChange, label }) => <button role="switch" aria-checked={on} aria-label={label} className={`switch${on ? ' on' : ''}`} onClick={(e) => { e.stopPropagation(); onChange(!on) }} />

/* ---------- data ---------- */
const GATEWAYS = [
  { id: 'shurjopay', name: 'ShurjoPay', color: '#0b7a3e', region: 'Bangladesh', currencies: 'BDT', methods: 'Cards, bKash, Nagad, Rocket, net banking', enabled: true, status: 'Operational', tone: 'ok', success: 96.8, fee: 'ShurjoPay charges the org directly, about 1.5% to 2.5% per payment depending on method.',
    orgs: [{ org: 'daraz-mart', mode: 'Live', since: '2 Sep 2025', last: '4 min ago', vol: '৳ 6.82M', paused: false }, { org: 'shikho', mode: 'Live', since: '11 Oct 2025', last: '18 min ago', vol: '৳ 2.14M', paused: false }, { org: 'acme', mode: 'Live', since: '14 Apr 2026', last: '26 min ago', vol: '৳ 672.5K', paused: false }, { org: 'kite', mode: 'Sandbox', since: '12 Nov 2026', last: 'Yesterday', vol: 'Test only', paused: false }] },
  { id: 'sslcommerz', name: 'SSLCommerz', color: '#1d4ed8', region: 'Bangladesh', currencies: 'BDT, USD', methods: 'Cards, mobile banking, net banking, EMI', enabled: true, status: 'Degraded', tone: 'warn', success: 93.1, fee: 'SSLCommerz charges the org directly, about 2.0% to 2.5% per payment; EMI costs extra.', note: 'IPN callbacks delayed up to 6 minutes since 08:30',
    orgs: [{ org: 'daraz-mart', mode: 'Live', since: '14 Aug 2025', last: '1 min ago', vol: '৳ 4.30M', paused: false }, { org: 'acme', mode: 'Live', since: '22 Jun 2026', last: '1 h ago', vol: '৳ 299.3K + $ 1.7K', paused: false }, { org: 'shikho', mode: 'Sandbox', since: '3 Nov 2026', last: '2 days ago', vol: 'Test only', paused: false }] },
  { id: 'bkash', name: 'bKash', color: '#d12053', region: 'Bangladesh', currencies: 'BDT', methods: 'bKash wallet (tokenized checkout)', enabled: true, status: 'Operational', tone: 'ok', success: 97.9, fee: 'bKash merchant fees apply to the org, about 1.5% per payment.',
    orgs: [{ org: 'daraz-mart', mode: 'Live', since: '20 Jan 2026', last: 'Just now', vol: '৳ 3.96M', paused: false }, { org: 'shikho', mode: 'Live', since: '6 Feb 2026', last: '7 min ago', vol: '৳ 1.27M', paused: false }] },
  { id: 'nagad', name: 'Nagad', color: '#ea580c', region: 'Bangladesh', currencies: 'BDT', methods: 'Nagad wallet', enabled: true, beta: true, status: 'Operational', tone: 'ok', success: 95.2, fee: 'Nagad merchant fees apply to the org, about 1.4% per payment.',
    orgs: [{ org: 'daraz-mart', mode: 'Sandbox', since: '9 Nov 2026', last: '3 h ago', vol: 'Test only', paused: false }] },
  { id: 'stripe', name: 'Stripe', color: '#635bff', region: 'Global', currencies: '135+ currencies', methods: 'Cards, Apple Pay, Google Pay, Link', enabled: true, status: 'Operational', tone: 'ok', success: 98.4, fee: 'Connected via Stripe Connect Standard; Stripe bills the org. EzyDesk adds no application fee.',
    orgs: [{ org: 'acme', mode: 'Live', since: '20 Feb 2026', last: '9 min ago', vol: '$ 128.4K', paused: false }, { org: 'rossi', mode: 'Live', since: '8 Mar 2026', last: '1 h ago', vol: '€ 21.9K', paused: false }, { org: 'hoshi', mode: 'Live', since: '2 Feb 2026', last: '12 min ago', vol: '¥ 6.1M', paused: false }, { org: 'northwind', mode: 'Live', since: '9 May 2026', last: '4 days ago', vol: '£ 2.3K', paused: false }, { org: 'carter', mode: 'Sandbox', since: '13 Nov 2026', last: 'Today', vol: 'Test only', paused: false }] },
  { id: 'paypal', name: 'PayPal', color: '#003087', region: 'Global', currencies: '25 currencies', methods: 'PayPal balance, cards, Pay Later', enabled: false, status: 'Not enabled', tone: undefined, success: null, fee: 'PayPal partner onboarding is pending. Orgs cannot connect PayPal until it is enabled here.', orgs: [] },
]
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
  { id: 'PL-88430', org: 'acme', amount: '$ 49.00', gw: 'Stripe', status: 'Opened', when: '6 min ago', by: 'Maya Chen' },
  { id: 'PL-88428', org: 'shikho', amount: '৳ 1,500', gw: 'bKash', status: 'Paid', when: '9 min ago', by: 'Rafi Islam' },
  { id: 'PL-88425', org: 'hoshi', amount: '¥ 12,400', gw: 'Stripe', status: 'Sent', when: '14 min ago', by: 'Yuki Tanaka' },
  { id: 'PL-88419', org: 'daraz-mart', amount: '৳ 640', gw: 'SSLCommerz', status: 'Failed', when: '21 min ago', by: 'AI agent' },
  { id: 'PL-88402', org: 'rossi', amount: '€ 120.00', gw: 'Stripe', status: 'Expired', when: '1 h ago', by: 'Giulia Bianchi' },
]
const ISSUES = [
  { id: 'DSP-2041', kind: 'Disputed', org: 'daraz-mart', gw: 'SSLCommerz', amount: '৳ 12,450', customer: 'r•••••@gmail.com', reason: 'Chargeback: product not received', opened: '15 Nov', due: 'Evidence due 22 Nov', link: 'PL-87120',
    timeline: [['15 Nov 11:20', 'Chargeback raised by issuing bank (City Bank)'], ['9 Nov 16:02', 'Paid by card ending 4417'], ['9 Nov 15:58', 'Payment link sent by AI agent in WhatsApp conversation']] },
  { id: 'DSP-2038', kind: 'Disputed', org: 'acme', gw: 'Stripe', amount: '$ 249.00', customer: 'j•••@protonmail.com', reason: 'Dispute: fraudulent', opened: '14 Nov', due: 'Evidence due 28 Nov', link: 'PL-86904',
    timeline: [['14 Nov 08:41', 'Stripe dispute opened (reason: fraudulent)'], ['2 Nov 13:10', 'Paid by card ending 0071'], ['2 Nov 13:02', 'Payment link sent by Maya Chen in chat']] },
  { id: 'PL-88412', kind: 'Failed', org: 'shikho', gw: 'ShurjoPay', amount: '৳ 1,500', customer: '+880 17•• •••219', reason: 'Paid at gateway, IPN not received. Link still shows Opened.', opened: 'Today 09:12', link: 'PL-88412',
    timeline: [['Today 09:14', 'ShurjoPay reports transaction SP-55102 successful'], ['Today 09:12', 'Customer opened link']] },
  { id: 'PL-88390', kind: 'Failed', org: 'daraz-mart', gw: 'bKash', amount: '৳ 3,200', customer: '+880 18•• •••441', reason: 'Insufficient wallet balance (2 attempts)', opened: 'Today 08:40', link: 'PL-88390',
    timeline: [['Today 08:44', 'Second attempt declined'], ['Today 08:40', 'First attempt declined: insufficient balance']] },
  { id: 'PL-88301', kind: 'Failed', org: 'hoshi', gw: 'Stripe', amount: '¥ 8,800', customer: 'k•••@yahoo.co.jp', reason: 'Card declined: do_not_honor', opened: 'Yesterday', link: 'PL-88301',
    timeline: [['Yesterday 21:03', 'Card declined by issuer']] },
  { id: 'PL-88277', kind: 'Failed', org: 'rossi', gw: 'Stripe', amount: '€ 120.00', customer: 'm•••@libero.it', reason: 'Webhook signature invalid: org rotated Stripe secret', opened: 'Yesterday', link: 'PL-88277',
    timeline: [['Yesterday 17:30', '14 webhook deliveries rejected (signature mismatch)']] },
]
const stTone = { Paid: 'ok', Opened: 'info', Sent: undefined, Failed: 'bad', Expired: 'warn' }

/* ---------- gateways ---------- */
function GwName({ g, sub }) {
  return <span className="adm-payments-gw"><span className="adm-payments-gwlogo" style={{ background: g.color }}>{g.name.slice(0, 2)}</span><span className="stack sm" style={{ gap: 0 }}><b style={{ fontWeight: 600 }}>{g.name}{g.beta && <Chip tone="acc" style={{ marginLeft: 6 }}>Beta</Chip>}</b>{sub && <span className="muted xs">{sub}</span>}</span></span>
}

function Gateways({ toast, confirm }) {
  const [gws, setGws] = useState(GATEWAYS)
  const [openId, setOpenId] = useState(null)
  const open = gws.find((g) => g.id === openId)
  const patch = (id, fn) => setGws((all) => all.map((g) => (g.id === id ? fn(g) : g)))
  const patchOrg = (id, org, fn) => patch(id, (g) => ({ ...g, orgs: g.orgs.map((o) => (o.org === org ? fn(o) : o)) }))
  const setEnabled = (g, on) => {
    if (on) { patch(g.id, (x) => ({ ...x, enabled: true, status: 'Operational', tone: 'ok' })); toast(`${g.name} enabled for all orgs`); return }
    confirm({
      title: `Disable ${g.name} platform-wide`, label: 'Disable gateway', danger: true, reason: true,
      body: <>{g.orgs.length} organizations have {g.name} connected. Open payment links keep working until they expire; agents and AI agents cannot send new {g.name} links. Orgs are notified.</>,
      onYes: () => { patch(g.id, (x) => ({ ...x, enabled: false, status: 'Disabled', tone: 'bad' })); toast(`${g.name} disabled platform-wide`) },
    })
  }
  const live = gws.reduce((a, g) => a + g.orgs.filter((o) => o.mode === 'Live').length, 0)
  return (
    <>
      <KpiRow items={[
        { label: 'Gateways enabled', value: `${gws.filter((g) => g.enabled).length} of ${gws.length}` },
        { label: 'Live connections', value: live },
        { label: 'Sandbox connections', value: gws.reduce((a, g) => a + g.orgs.filter((o) => o.mode === 'Sandbox').length, 0) },
        { label: 'Payment success (7d)', value: '96.9%' },
      ]} />
      <div className="adm-payments-banner" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
        <CircleCheck /><span className="grow">Gateways are used for payment links orgs send to their own customers in chat. EzyDesk never holds the money and does not bill orgs through these.</span>
      </div>
      <Panel pad={false} className="adm-payments-section">
        <Table onRowClick={(r) => setOpenId(r.id)} columns={[
          { key: 'name', label: 'Gateway', render: (g) => <GwName g={g} sub={g.region} /> },
          { key: 'methods', label: 'Methods', render: (g) => <span className="muted small">{g.methods}</span> },
          { key: 'status', label: 'Status', render: (g) => <span className="row small"><Dot tone={g.tone} />{g.status}</span> },
          { key: 'orgs', label: 'Orgs connected', render: (g) => (g.orgs.length ? <span className="small">{g.orgs.filter((o) => o.mode === 'Live').length} live · {g.orgs.filter((o) => o.mode === 'Sandbox').length} sandbox</span> : <span className="muted small">None</span>) },
          { key: 'success', label: 'Success 7d', align: 'right', render: (g) => (g.success ? `${g.success}%` : '–') },
          { key: 'enabled', label: 'Platform-wide', align: 'right', render: (g) => <span className="adm-payments-onoff" style={{ justifyContent: 'flex-end' }}><span className="muted small">{g.enabled ? 'Enabled' : 'Off'}</span><Toggle on={g.enabled} label={`${g.name} enabled`} onChange={(on) => setEnabled(g, on)} /></span> },
        ]} rows={gws} />
      </Panel>
      <Drawer open={!!open} onClose={() => setOpenId(null)} title="Gateway"
        footer={open && <><Button icon={RefreshCw} style={{ marginRight: 'auto' }} onClick={() => toast(`${open.name} health check passed in 412 ms`)}>Run health check</Button><Button onClick={() => setOpenId(null)}>Close</Button></>}>
        {open && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row"><GwName g={open} sub={`${open.region} · ${open.currencies}`} /><span className="grow" /><Chip tone={open.enabled ? 'ok' : undefined}>{open.enabled ? 'Enabled' : 'Off'}</Chip></div>
            {open.note && <div className="adm-payments-banner" style={{ marginBottom: 0 }}><TriangleAlert />{open.note}</div>}
            <dl className="adm-payments-kv">
              <dt>Status</dt><dd className="row"><Dot tone={open.tone} />{open.status}</dd>
              <dt>Methods</dt><dd>{open.methods}</dd>
              <dt>Callback URL</dt><dd className="mono">pay.ezydesk.app/cb/{open.id}</dd>
              <dt>IPN / webhook</dt><dd className="mono">hooks.ezydesk.app/pay/{open.id}</dd>
              <dt>Credentials</dt><dd>Stored per org, encrypted. Sandbox and live keys are separate.</dd>
            </dl>
            <div className="adm-payments-note"><b style={{ color: 'var(--fg)' }}>Fees · </b>{open.fee}</div>
            <div>
              <h3 style={{ fontSize: 13.5, marginBottom: 8 }}>Connected organizations</h3>
              {open.orgs.length === 0 ? <Empty title="No orgs connected" /> : (
                <Panel pad={false}>
                  <Table columns={[
                    { key: 'org', label: 'Organization', render: (o) => <Org id={o.org} sub={`Since ${o.since}`} /> },
                    { key: 'mode', label: 'Mode', render: (o) => <Chip tone={o.mode === 'Live' ? 'ok' : 'info'}>{o.mode}</Chip> },
                    { key: 'vol', label: '30d', render: (o) => <span className="small">{o.paused ? <Chip tone="warn">Paused</Chip> : o.vol}</span> },
                    { key: 'act', label: '', align: 'right', render: (o) => (o.paused
                      ? <Button size="sm" icon={Play} onClick={() => { patchOrg(open.id, o.org, (x) => ({ ...x, paused: false })); toast(`${open.name} resumed for ${orgName(o.org)}`) }}>Resume</Button>
                      : <Button size="sm" variant="ghost" icon={Pause} onClick={() => confirm({ title: `Pause ${open.name} for ${orgName(o.org)}`, label: 'Pause', danger: true, reason: true, body: 'New payment links from this org cannot use this gateway until resumed. Already-paid links are not affected.', onYes: () => { patchOrg(open.id, o.org, (x) => ({ ...x, paused: true })); toast(`${open.name} paused for ${orgName(o.org)}`) } })}>Pause</Button>) },
                  ]} rows={open.orgs.map((o) => ({ ...o, id: o.org }))} />
                </Panel>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </>
  )
}

/* ---------- payment links activity ---------- */
function Links({ toast }) {
  const [period, setPeriod] = useState('30d')
  const [status, setStatus] = useState('All statuses')
  const k = { '7d': 0.24, '30d': 1, '90d': 2.9 }[period]
  const tot = BYORG.reduce((a, r) => ({ sent: a.sent + r.sent, opened: a.opened + r.opened, paid: a.paid + r.paid, expired: a.expired + r.expired, failed: a.failed + r.failed }), { sent: 0, opened: 0, paid: 0, expired: 0, failed: 0 })
  const recent = RECENT.filter((r) => status === 'All statuses' || r.status === status)
  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}><Segmented value={period} onChange={setPeriod} items={[{ id: '7d', label: '7 days' }, { id: '30d', label: '30 days' }, { id: '90d', label: '90 days' }]} /><span className="grow" /><Button size="sm" onClick={() => toast('CSV export emailed to nadia@ezydesk.app')}>Export CSV</Button></div>
      <KpiRow items={[
        { label: 'Links sent', value: fmt(tot.sent * k) },
        { label: 'Paid', value: fmt(tot.paid * k), delta: `${Math.round((tot.paid / tot.sent) * 100)}% conversion`, trend: 'up' },
        { label: 'Expired', value: fmt(tot.expired * k) },
        { label: 'Failed', value: fmt(tot.failed * k) },
        { label: 'Sent by AI agents', value: '38%' },
      ]} />
      <div className="grid g21 adm-payments-section">
        <Panel title="By organization" pad={false}>
          <Table columns={[
            { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} sub={r.top} /> },
            { key: 'sent', label: 'Sent', align: 'right', render: (r) => fmt(r.sent * k) },
            { key: 'paid', label: 'Paid', align: 'right', render: (r) => fmt(r.paid * k) },
            { key: 'expired', label: 'Expired', align: 'right', render: (r) => fmt(r.expired * k) },
            { key: 'failed', label: 'Failed', align: 'right', render: (r) => fmt(r.failed * k) },
            { key: 'conv', label: 'Conversion', width: 120, render: (r) => { const c = Math.round((r.paid / r.sent) * 100); return <div><Progress value={c} tone={c < 50 ? 'warn' : undefined} /><span className="xs muted">{c}%</span></div> } },
            { key: 'vol', label: 'Volume', align: 'right', render: (r) => <b style={{ fontWeight: 500 }}>{r.vol}</b> },
          ]} rows={BYORG.map((r) => ({ ...r, id: r.org }))} />
        </Panel>
        <Panel title="Funnel">
          <div className="adm-payments-funnel">
            {[['Sent', tot.sent], ['Opened', tot.opened], ['Paid', tot.paid], ['Expired', tot.expired], ['Failed', tot.failed]].map(([l, v]) => (
              <div key={l}><span className="muted">{l}</span><Progress value={(v / tot.sent) * 100} tone={l === 'Failed' ? 'bad' : l === 'Expired' ? 'warn' : l === 'Paid' ? 'ok' : undefined} /><b>{fmt(v * k)}</b></div>
            ))}
          </div>
          <div className="muted xs" style={{ marginTop: 12 }}>Default link expiry is 24 hours. Volume is shown in each org&apos;s currency and never converted.</div>
        </Panel>
      </div>
      <Panel title="Recent links" pad={false} actions={<Select value={status} onChange={(e) => setStatus(e.target.value)} options={['All statuses', 'Sent', 'Opened', 'Paid', 'Failed', 'Expired']} />} className="adm-payments-section">
        <Table columns={[
          { key: 'id', label: 'Link', render: (r) => <span className="mono">{r.id}</span> },
          { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} /> },
          { key: 'amount', label: 'Amount', align: 'right' },
          { key: 'gw', label: 'Gateway' },
          { key: 'by', label: 'Sent by', render: (r) => (r.by === 'AI agent' ? <Chip tone="acc">AI agent</Chip> : r.by) },
          { key: 'status', label: 'Status', render: (r) => <Chip tone={stTone[r.status]}>{r.status}</Chip> },
          { key: 'when', label: '', render: (r) => <span className="muted small">{r.when}</span> },
        ]} rows={recent} />
        {recent.length === 0 && <Empty title="No links with this status" />}
      </Panel>
    </>
  )
}

/* ---------- failed & disputed ---------- */
function Disputes({ toast, confirm }) {
  const [items, setItems] = useState(ISSUES)
  const [tab, setTab] = useState('Disputed')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)
  const [esc, setEsc] = useState(null)
  const [escText, setEscText] = useState('')
  const open = items.find((i) => i.id === openId)
  const rows = items.filter((i) => (tab === 'Resolved' ? i.resolved : !i.resolved && i.kind === tab) && `${i.id} ${orgName(i.org)} ${i.gw}`.toLowerCase().includes(q.toLowerCase()))
  const patch = (id, fn) => setItems((all) => all.map((i) => (i.id === id ? fn(i) : i)))
  const resolve = (i) => confirm({
    title: `Mark ${i.id} resolved`, label: 'Mark resolved', reason: true, reasonLabel: 'Resolution note', placeholder: 'For example: evidence submitted, chargeback reversed',
    body: <>Moves {i.id} ({orgName(i.org)}, {i.amount}) to resolved.</>,
    onYes: (note) => { patch(i.id, (x) => ({ ...x, resolved: true, timeline: [['Just now', `Resolved by Nadia Karim: ${note}`], ...x.timeline] })); toast(`${i.id} resolved`) },
  })
  const resync = (i) => {
    const ok = i.reason.startsWith('Paid at gateway')
    patch(i.id, (x) => ({ ...x, ...(ok ? { resolved: true, reason: 'Status synced: paid' } : {}), timeline: [['Just now', ok ? `Re-synced with ${i.gw}: transaction successful, link marked Paid` : `Re-synced with ${i.gw}: status unchanged`], ...x.timeline] }))
    toast(ok ? `${i.id} synced from ${i.gw}: marked Paid` : `${i.gw} confirms status unchanged`)
  }
  return (
    <>
      <Panel pad={false} className="adm-payments-section">
        <div className="adm-payments-toolbar">
          <Tabs value={tab} onChange={setTab} className="grow" items={[{ id: 'Disputed', label: 'Disputed' }, { id: 'Failed', label: 'Failed' }, { id: 'Resolved', label: 'Resolved' }]} />
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ID, org, gateway" />
        </div>
        <Table onRowClick={(r) => setOpenId(r.id)} columns={[
          { key: 'id', label: 'Reference', render: (r) => <span className="mono">{r.id}</span> },
          { key: 'org', label: 'Organization', render: (r) => <Org id={r.org} /> },
          { key: 'gw', label: 'Gateway' },
          { key: 'amount', label: 'Amount', align: 'right', render: (r) => <b style={{ fontWeight: 500 }}>{r.amount}</b> },
          { key: 'reason', label: 'Reason', render: (r) => <span className="small">{r.reason}</span> },
          { key: 'due', label: 'Opened', render: (r) => <span className="small"><span className="muted">{r.opened}</span>{r.due && !r.resolved && <><br /><span style={{ color: 'var(--warn)' }}>{r.due}</span></>}</span> },
          { key: 'act', label: '', align: 'right', render: (r) => !r.resolved && (
            <div className="row" style={{ justifyContent: 'flex-end' }} onClick={(e) => e.stopPropagation()}>
              {r.kind === 'Failed' ? <Button size="sm" icon={RefreshCw} onClick={() => resync(r)}>Re-sync</Button> : <Button size="sm" icon={Mail} onClick={() => toast(`${orgName(r.org)} owner asked to submit evidence`)}>Notify org</Button>}
              <Button size="sm" variant="ghost" onClick={() => resolve(r)}>Resolve</Button>
            </div>
          ) },
        ]} rows={rows} />
        {rows.length === 0 && <Empty icon={CircleCheck} title={tab === 'Resolved' ? 'Nothing resolved yet' : 'All clear'}>{tab === 'Resolved' ? 'Resolved items show here.' : 'No open items in this list.'}</Empty>}
      </Panel>
      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open?.id}
        footer={open && !open.resolved && <>
          <Button icon={Flag} style={{ marginRight: 'auto' }} onClick={() => { setEsc(open); setEscText('') }}>Escalate to {open.gw}</Button>
          {open.kind === 'Failed' && <Button icon={RefreshCw} onClick={() => resync(open)}>Re-sync</Button>}
          <Button variant="primary" onClick={() => resolve(open)}>Mark resolved</Button>
        </>}>
        {open && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row"><Chip tone={open.resolved ? 'ok' : open.kind === 'Disputed' ? 'warn' : 'bad'}>{open.resolved ? 'Resolved' : open.kind}</Chip><b style={{ fontSize: 18 }}>{open.amount}</b><span className="muted">via {open.gw}</span></div>
            <dl className="adm-payments-kv">
              <dt>Organization</dt><dd><Org id={open.org} /></dd>
              <dt>Payment link</dt><dd className="row"><span className="mono">{open.link}</span><Button size="sm" variant="ghost" iconOnly icon={ExternalLink} aria-label="Open conversation" title="Open conversation (impersonation, logged)" onClick={() => toast('Opening conversation requires impersonation; request sent to org owner')} /></dd>
              <dt>Customer</dt><dd className="mono">{open.customer}</dd>
              <dt>Reason</dt><dd>{open.reason}</dd>
              {open.due && <><dt>Deadline</dt><dd style={{ color: 'var(--warn)' }}>{open.due}</dd></>}
            </dl>
            <div className="adm-payments-note">The org owns the merchant account, so evidence is submitted by them in the {open.gw} dashboard. EzyDesk can provide the chat transcript and link history on request.</div>
            <div><h3 style={{ fontSize: 13.5, marginBottom: 8 }}>Timeline</h3><div className="adm-payments-timeline">{open.timeline.map(([w, t], i) => <div key={i}><small>{w}</small>{t}</div>)}</div></div>
            {!open.resolved && <div className="row wrap"><Button size="sm" icon={Mail} onClick={() => toast(`Transcript and link history sent to ${orgName(open.org)} owner`)}>Send evidence pack to org</Button><Button size="sm" variant="ghost" icon={Ban} onClick={() => confirm({ title: 'Block this customer from payment links', label: 'Block', danger: true, body: <>{open.customer} cannot open payment links from {orgName(open.org)}. The org can lift this.</>, onYes: () => toast('Customer blocked for this org') })}>Block customer</Button></div>}
          </div>
        )}
      </Drawer>
      <div className="adm-payments-layer"><Modal open={!!esc} onClose={() => setEsc(null)} title={esc ? `Escalate ${esc.id} to ${esc.gw}` : ''} width={500}
        footer={<><Button onClick={() => setEsc(null)}>Cancel</Button><Button variant="primary" disabled={!escText.trim()} onClick={() => { patch(esc.id, (x) => ({ ...x, timeline: [['Just now', `Escalated to ${x.gw} partner support: ${escText.trim()}`], ...x.timeline] })); setEsc(null); toast(`Escalated to ${esc.gw} partner support`) }}>Send escalation</Button></>}>
        <Field label="Message to gateway support" hint="Sent from partners@ezydesk.app with the transaction reference attached."><Textarea value={escText} onChange={(e) => setEscText(e.target.value)} placeholder="Describe what you need from the gateway" /></Field>
      </Modal></div>
    </>
  )
}

const VIEWS = { gateways: Gateways, links: Links, disputes: Disputes }
const HEAD = {
  gateways: ['Payment gateways', 'Gateways orgs can connect for payment links in chat'],
  links: ['Payment links activity', 'Links sent by agents and AI agents across all orgs'],
  disputes: ['Failed & disputed', 'Payments that need a look from the platform team'],
}

export default function Page({ page }) {
  const [toastNode, toast] = useToast()
  const [c, confirm] = useState(null)
  const View = VIEWS[page] ?? Gateways
  const [t, s] = HEAD[page] ?? HEAD.gateways
  return (
    <>
      <PageHeader title={t} subtitle={s} />
      <View toast={toast} confirm={confirm} />
      <div className="adm-payments-layer"><Confirm key={c?.title} c={c} onClose={() => confirm(null)} /></div>
      {toastNode}
    </>
  )
}
