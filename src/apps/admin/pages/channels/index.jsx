import './channels.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TriangleAlert, RefreshCw, Plus, Search, Ban, Play, Webhook, Undo2, Rocket, Mail, Trash2, Pin } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Tabs, Segmented, Input, Select, Field, Modal, Progress, Empty, cx,
} from '../../../../components/ui'
import { ConfirmModal, OrgLink, SelectV, useOrgs, fmt, Meter } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import { findOrg, logAudit, nowLabel } from '../../store'
import {
  useChannels, patchList, patchRow, PERMS, TPL_FAILS, PROVIDERS, ERRCODES, EMAIL_TOTALS, REGIONS, WIDGET_SITES,
  WA_TIERS, SES_STANDING, ORG_EMAIL_LIMITS,
} from './store'
import { Incidents, IncidentBanners, DeclareIncident } from './incidents'
import { useStatus } from '../comms/status-store'

/* ---------- helpers ---------- */
const orgName = (id) => findOrg(id)?.name ?? id
const isOff = (o) => o?.status === 'suspended' || o?.status === 'deletion'
const offLabel = (o) => (o?.status === 'deletion' ? 'Paused · pending deletion' : 'Paused · org suspended')
/** Live org lookup: a suspended org shows as paused on every provider page. */
function useOrgMap() {
  const [orgs] = useOrgs()
  return (id) => orgs.find((o) => o.id === id)
}
const pct = (n, d = 1) => `${n.toFixed(d)}%`
const Num = ({ children, tone }) => <span className={cx('num', tone && `adm-channels-t-${tone}`)}>{children}</span>
const Actions = ({ children }) => <div className="row adm-channels-actions">{children}</div>
const Bars = ({ rows, tone }) => {
  const max = Math.max(...rows.map((r) => r[2]))
  return rows.map(([code, label, n, unit = '']) => (
    <div key={code} className="adm-channels-reason"><span className="mono adm-channels-code">{code}</span><span className="grow">{label}</span><Progress value={(n / max) * 100} tone={tone} /><b className="num">{fmt(n)}{unit}</b></div>
  ))
}

/** One SES reputation metric against AWS's review and pause lines. */
function Standing({ label, value, review, pause }) {
  const at = (v) => `${Math.min(100, (v / pause) * 100)}%`
  return (
    <div className="adm-channels-standing">
      <div className="row between small"><b>{label}</b><span><span className="num">{value}%</span> <span className="muted">· review at {review}%</span></span></div>
      <div className="adm-channels-standing-bar" role="img" aria-label={`${label} ${value}%, review at ${review}%, pause at ${pause}%`}>
        <span className={value >= review ? 'bad' : 'ok'} style={{ width: at(value) }} /><i style={{ left: at(review) }} />
      </div>
    </div>
  )
}

/* ---------- Meta ---------- */
const qTone = { High: 'ok', Medium: 'warn', Low: 'bad' }
const wTone = { Connected: 'ok', Flagged: 'warn', Restricted: 'bad', 'Pending verification': 'info' }

function Meta({ ask }) {
  const { hooks: rawHooks, numbers, portfolios } = useChannels()
  const { components } = useStatus()
  // A webhook is degraded while its status page component is (today: INC-58 on Messenger and Instagram).
  const hooks = rawHooks.map((h) => {
    const level = components.find((c) => c.id === h.comp)?.level ?? 'operational'
    return level === 'operational' ? { ...h, tone: 'ok' } : { ...h, ...h.slow, tone: 'warn' }
  })
  const org = useOrgMap()
  const [q, setQ] = useState('')
  const [quality, setQuality] = useState('All quality ratings')
  const rows = numbers.filter((n) => (quality === 'All quality ratings' || n.quality === quality) && `${orgName(n.org)} ${n.number} ${n.name}`.toLowerCase().includes(q.trim().toLowerCase()))
  const live = numbers.filter((n) => n.status !== 'Disconnected')
  const events = hooks.reduce((a, h) => a + h.events, 0)
  const success = hooks.reduce((a, h) => a + h.okPct * h.events, 0) / events
  const sent = numbers.reduce((a, n) => a + n.tplSent, 0)
  const failed = numbers.reduce((a, n) => a + n.tplFailed, 0)
  const delivered = sent ? ((sent - failed) / sent) * 100 : 0

  const sendTest = (h) => {
    patchRow('hooks', h.id, { test: { at: nowLabel(), ms: h.testMs } })
    toast(`Test event sent to the ${h.name} webhook`)
  }
  const setStatus = (r, status, reason) => {
    patchRow('numbers', r.id, { status, prev: r.status })
    logAudit({ action: status === 'Disconnected' ? 'WhatsApp number disconnected' : 'WhatsApp number reconnected', target: `${r.number} (${r.name})`, org: r.org, reason, before: { status: r.status }, after: { status } })
    toast(`${r.number} ${status === 'Disconnected' ? 'disconnected' : 'reconnected'}`)
  }
  return (
    <>
      <KpiRow items={[
        { label: 'Permissions approved', value: `${PERMS.filter((p) => p.status === 'Approved').length} / ${PERMS.length}` },
        { label: 'Webhook success (24h)', value: pct(success, 2) },
        { label: 'WhatsApp numbers', value: live.length },
        { label: 'Template delivery (7 days)', value: pct(delivered) },
        { label: 'Low quality numbers', value: live.filter((n) => n.quality === 'Low').length },
      ]} />
      <div className="grid g21 adm-channels-section">
        <Panel title="App and permissions" pad={false}>
          <div className="panel-body adm-channels-kvwrap">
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
            { key: 'date', label: 'Date', render: (r) => <span className="muted small">{r.date}</span> },
          ]} rows={PERMS} />
        </Panel>
        <Panel title="Webhook health" pad={false}>
          {hooks.map((h) => (
            <div key={h.id} className="adm-channels-hook">
              <Dot tone={h.tone} /><b className="grow">{h.name}</b>
              {h.tone !== 'ok' && <Chip tone="warn">Degraded</Chip>}
              <div className="stat"><small>Success 24h</small><b className="num">{pct(h.okPct, 2)}</b></div>
              <div className="stat"><small>p95 latency</small><b className={cx('num', h.tone === 'warn' && 'adm-channels-t-warn')}>{h.p95}</b></div>
              <div className="stat"><small>Events 24h</small><b className="num">{fmt(h.events)}</b></div>
              <div className="row adm-channels-hook-foot">
                <span className="muted small grow">
                  Last event {h.last}
                  {h.resub && ` · resubscribed ${h.resub}`}
                  {h.test && <> · test event {h.test.at}: <span className={h.test.ms > 5000 ? 'adm-channels-t-warn' : 'adm-channels-t-ok'}>delivered in {h.test.ms >= 1000 ? `${(h.test.ms / 1000).toFixed(1)} s` : `${h.test.ms} ms`}{h.test.ms > 5000 && ' (slow)'}</span></>}
                </span>
                <Button size="sm" icon={Webhook} onClick={() => sendTest(h)}>Send test event</Button>
                <Button size="sm" icon={RefreshCw} onClick={() => ask({
                  title: `Resubscribe ${h.name} webhooks?`, label: 'Resubscribe webhooks',
                  body: 'Registers the webhook subscriptions again for every connected page or account, in all organizations. Events keep flowing; duplicates are removed by message ID.',
                  onYes: (reason) => {
                    patchRow('hooks', h.id, { resub: nowLabel() })
                    logAudit({ action: 'Webhooks resubscribed', target: `Meta · ${h.name}`, reason })
                    toast(`${h.name} subscriptions refreshed for all organizations`)
                  },
                })}>Resubscribe</Button>
              </div>
            </div>
          ))}
        </Panel>
      </div>
      <Panel title="WhatsApp Business numbers (Cloud API)" pad={false} className="adm-channels-section">
        <div className="adm-channels-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search org, number or name" aria-label="Search numbers" />
          <Select value={quality} onChange={(e) => setQuality(e.target.value)} options={['All quality ratings', 'High', 'Medium', 'Low', 'Not rated']} aria-label="Quality rating" />
          <span className="muted small grow adm-channels-right">{rows.length} of {numbers.length} numbers · numbers on Twilio are under Telegram, Viber and Twilio</span>
        </div>
        {rows.length === 0
          ? <Empty title="No numbers match">Clear the search or pick another quality rating.</Empty>
          : (
            <Table columns={[
              { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
              { key: 'name', label: 'Display name' },
              { key: 'number', label: 'Number', render: (r) => <span className="mono">{r.number}</span> },
              { key: 'quality', label: 'Quality', render: (r) => <Chip tone={qTone[r.quality]}>{r.quality}</Chip> },
              { key: 'tplSent', label: 'Templates sent (7d)', align: 'right', render: (r) => <Num>{fmt(r.tplSent)}</Num> },
              { key: 'tplOk', label: 'Delivered', align: 'right', render: (r) => (r.tplSent ? <Num tone={r.tplFailed / r.tplSent > 0.1 ? 'bad' : undefined}>{pct(((r.tplSent - r.tplFailed) / r.tplSent) * 100)}</Num> : <span className="muted">—</span>) },
              { key: 'status', label: 'Status', render: (r) => (isOff(org(r.org)) && r.status !== 'Disconnected' ? <Chip tone="bad">{offLabel(org(r.org))}</Chip> : <Chip tone={wTone[r.status]}>{r.status}</Chip>) },
              { key: 'act', label: '', align: 'right', render: (r) => (
                <Actions>
                  {r.status === 'Disconnected'
                    ? <Button size="sm" icon={Play} disabled={isOff(org(r.org))} onClick={() => ask({
                      title: `Reconnect ${r.number}?`, label: 'Reconnect number',
                      body: <>{orgName(r.org)} receives and sends on <b>{r.number}</b> again.</>,
                      onYes: (reason) => setStatus(r, r.prev ?? 'Connected', reason),
                    })}>Reconnect</Button>
                    : <Button size="sm" variant="ghost" icon={Ban} onClick={() => ask({
                      title: `Disconnect ${r.number}?`, label: 'Disconnect number', danger: true,
                      body: <>{orgName(r.org)} stops receiving and sending on <b>{r.number}</b> ({r.name}). The number stays registered with Meta, so it can be reconnected here.</>,
                      onYes: (reason) => setStatus(r, 'Disconnected', reason),
                    })}>Disconnect</Button>}
                </Actions>
              ) },
            ]} rows={rows} />
          )}
      </Panel>
      <Panel title="Messaging limits by business portfolio" pad={false} className="adm-channels-section">
        <Table columns={[
          { key: 'org', label: 'Organization', render: (p) => <OrgLink id={p.org} /> },
          { key: 'name', label: 'Business portfolio', render: (p) => <span className="small">{p.name}{!p.verified && <span className="muted"> · not verified</span>}</span> },
          { key: 'n', label: 'Numbers', align: 'right', render: (p) => <Num>{numbers.filter((n) => n.org === p.org).length}</Num> },
          { key: 'tier', label: 'Tier', render: (p) => (
            <span className="adm-channels-tiers" aria-label={`Tier ${p.tier} of 250, 2,000, 10,000, 100,000, unlimited`}>
              {WA_TIERS.map((t) => <span key={t} className={t === p.tier ? 'on' : WA_TIERS.indexOf(t) < WA_TIERS.indexOf(p.tier) ? 'past' : ''}>{t}</span>)}
            </span>
          ) },
          { key: 'used', label: 'Business-started, last 24h', width: 200, render: (p) => <Meter compact used={p.used24h} limit={p.tier === 'Unlimited' ? null : Number(p.tier.replace(/,/g, ''))} /> },
        ]} rows={portfolios.map((p) => ({ ...p, id: p.org }))} />
        <p className="adm-channels-note">Since October 2025 Meta sets the messaging limit per business portfolio, not per number, so every number in a portfolio shares it. Tiers are 250, 2,000, 10,000, 100,000 and unlimited business-started conversations in 24 hours. Meta moves a portfolio up when it uses half its limit with good quality.</p>
      </Panel>
      <div className="grid g2 adm-channels-section">
        <Panel title="Template delivery · last 7 days" actions={<Link className="ez-meta" to="/templates/whatsapp">Open template review</Link>}>
          <div className="row between small"><span><b className="num">{fmt(sent)}</b> template messages sent</span><span className="muted">Delivery only. Approvals are in Templates.</span></div>
          <div className="adm-channels-split" role="img" aria-label={`${pct(delivered)} delivered, ${pct(100 - delivered)} failed`}>
            <span className="ok" style={{ width: `${delivered}%` }} /><span className="bad" style={{ width: `${100 - delivered}%` }} />
          </div>
          <div className="row wrap small adm-channels-legend">
            <span className="row"><Dot tone="ok" />{fmt(sent - failed)} delivered</span><span className="row"><Dot tone="bad" />{fmt(failed)} failed</span>
          </div>
        </Panel>
        <Panel title="Why template messages failed · share of failures">
          <Bars rows={TPL_FAILS.map((r) => [...r, '%'])} tone="bad" />
        </Panel>
      </div>
    </>
  )
}

/* ---------- Telegram, Viber & Twilio ---------- */
function Uptime({ warn = [] }) {
  return <div className="adm-channels-uptime" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} className={warn.includes(i) ? 'warn' : ''} />)}</div>
}

function Messaging({ ask }) {
  const { conns } = useChannels()
  const org = useOrgMap()
  const [prov, setProv] = useState('all')
  const rows = conns.filter((c) => prov === 'all' || c.provider.startsWith(prov))
  const subOrgs = new Set(conns.filter((c) => c.route === 'EzyDesk subaccount').map((c) => c.org)).size
  const setOn = (r, on, reason) => {
    patchRow('conns', r.id, { on })
    logAudit({ action: on ? 'Channel connection enabled' : 'Channel connection disabled', target: `${r.provider} · ${r.identity}`, org: r.org, reason, before: { enabled: on ? 'no' : 'yes' }, after: { enabled: on ? 'yes' : 'no' } })
    toast(`${r.identity} ${on ? 'enabled' : 'disabled'}`)
  }
  const state = (r) => {
    if (isOff(org(r.org))) return <Chip tone="bad">{offLabel(org(r.org))}</Chip>
    if (!r.on) return <Chip>Disabled</Chip>
    return r.hook === 'ok' ? <Chip tone="ok">Healthy</Chip> : <Chip tone="bad">Webhook failing · 401</Chip>
  }
  return (
    <>
      <div className="adm-channels-cards">
        {PROVIDERS.map((p) => {
          const mine = conns.filter((c) => c.provider === p.id)
          const failing = mine.filter((c) => c.on && c.hook !== 'ok').length
          return (
            <div key={p.id} className="adm-channels-card">
              <div className="row"><h4 className="grow">{p.name}</h4>{p.beta && <Chip tone="acc">Beta</Chip>}</div>
              <div className="row small"><Dot tone="ok" />Operational{failing > 0 && <span className="adm-channels-t-bad"> · {failing} org webhook failing</span>}</div>
              <div className="meta"><div><small>{p.unit}</small><span className="num">{mine.length}</span></div><div><small>Messages 24h</small><span className="num">{fmt(mine.reduce((a, c) => a + c.msgs, 0))}</span></div></div>
              <Uptime warn={p.warn} />
              <div className="muted xs">{p.warn.length ? 'Last 30 days · delays on 16 Nov' : 'Last 30 days · no downtime'}</div>
            </div>
          )
        })}
      </div>
      <Panel title="Connections by org" pad={false} className="adm-channels-section">
        <div className="adm-channels-toolbar">
          <Tabs value={prov} onChange={setProv} className="grow" items={[{ id: 'all', label: 'All' }, { id: 'Telegram', label: 'Telegram' }, { id: 'Viber', label: 'Viber' }, { id: 'Twilio', label: 'Twilio' }]} />
        </div>
        {rows.length === 0
          ? <Empty title="No connections">No organization has connected this provider yet.</Empty>
          : (
            <Table columns={[
              { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
              { key: 'provider', label: 'Provider' },
              { key: 'identity', label: 'Bot or sender', render: (r) => <span className="mono">{r.identity}</span> },
              { key: 'route', label: 'Route', render: (r) => <span className="muted">{r.route}</span> },
              { key: 'state', label: 'Status', render: state },
              { key: 'msgs', label: 'Messages 24h', align: 'right', render: (r) => <Num>{fmt(r.msgs)}</Num> },
              { key: 'last', label: 'Last event', render: (r) => <span className="muted small">{r.last}</span> },
              { key: 'act', label: '', align: 'right', render: (r) => (
                <Actions>
                  <Button size="sm" icon={RefreshCw} disabled={!r.on || isOff(org(r.org))} onClick={() => ask({
                    title: `Reset webhook for ${r.identity}?`, label: 'Reset webhook',
                    body: <>Registers the {r.provider} webhook for {orgName(r.org)} again with a new secret. Messages sent during the few seconds it takes are retried by the provider.</>,
                    onYes: (reason) => {
                      patchRow('conns', r.id, { hook: 'ok', last: 'Just now' })
                      logAudit({ action: 'Channel webhook reset', target: `${r.provider} · ${r.identity}`, org: r.org, reason, before: { webhook: r.hook === 'ok' ? 'healthy' : 'failing' }, after: { webhook: 'healthy' } })
                      toast(`Webhook registered again for ${r.identity}`)
                    },
                  })}>Reset webhook</Button>
                  {r.on
                    ? <Button size="sm" variant="ghost" onClick={() => ask({
                      title: `Disable ${r.identity}?`, label: 'Disable connection', danger: true,
                      body: <>{orgName(r.org)} stops receiving and sending {r.provider} messages on <b>{r.identity}</b> until it is enabled again.</>,
                      onYes: (reason) => setOn(r, false, reason),
                    })}>Disable</Button>
                    : <Button size="sm" variant="ghost" disabled={isOff(org(r.org))} onClick={() => ask({
                      title: `Enable ${r.identity}?`, label: 'Enable connection',
                      body: <>{orgName(r.org)} receives and sends {r.provider} messages on <b>{r.identity}</b> again.</>,
                      onYes: (reason) => setOn(r, true, reason),
                    })}>Enable</Button>}
                </Actions>
              ) },
            ]} rows={rows} />
          )}
      </Panel>
      <div className="grid g2 adm-channels-section">
        <Panel title="Twilio account">
          <dl className="adm-channels-kv">
            <dt>Account SID</dt><dd className="mono">AC9f…7c21</dd>
            <dt>Subaccount route</dt><dd>{subOrgs} {subOrgs === 1 ? 'org uses' : 'orgs use'} the EzyDesk subaccount; the others bring their own Twilio credentials</dd>
            <dt>WhatsApp senders</dt><dd>{conns.filter((c) => c.provider === 'Twilio WhatsApp').length} registered · second route next to the Meta Cloud API</dd>
            <dt>Status callback</dt><dd className="mono">hooks.ezydesk.app/twilio/status</dd>
          </dl>
        </Panel>
        <Panel title="Top Twilio error codes · 24h">
          <Bars rows={ERRCODES} tone="warn" />
        </Panel>
      </div>
    </>
  )
}

/* ---------- Email delivery ---------- */
const dnsChip = (ok, l) => <Chip tone={ok ? 'ok' : 'bad'}>{l}</Chip>

function EmailDelivery({ ask }) {
  const { domains, rates, suppress } = useChannels()
  const org = useOrgMap()
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [addr, setAddr] = useState('')
  const sup = suppress.filter((s) => (type === 'all' || s.type === type) && s.email.includes(q.trim().toLowerCase()))
  const shown = rates.reduce((a, r) => a + r.sent, 0)
  const paused = (r) => r.paused || isOff(org(r.org))
  const setPaused = (r, on, reason) => {
    patchRow('rates', r.org, { paused: on, auto: null }, 'org')
    logAudit({ action: on ? 'Email sending paused' : 'Email sending resumed', target: orgName(r.org), org: r.org, reason, before: { sending: on ? 'normal' : 'paused' }, after: { sending: on ? 'paused' : 'normal' } })
    toast(`Email sending ${on ? 'paused' : 'resumed'} for ${orgName(r.org)}`)
  }
  const recheck = (r) => {
    const missing = [!r.spf && 'SPF', !r.dkim && 'DKIM', !r.dmarc && 'DMARC'].filter(Boolean)
    patchRow('domains', r.id, { checked: nowLabel() })
    toast(missing.length ? `${r.domain}: ${missing.join(', ')} still missing` : `${r.domain}: all records valid`)
  }
  const addAddress = () => {
    const email = addr.trim().toLowerCase()
    const row = { id: `s${Date.now()}`, email, type: 'Manual', org: null, when: nowLabel(), detail: 'Added by Nadia Karim' }
    patchList('suppress', (all) => [row, ...all])
    logAudit({ action: 'Suppression added', target: email, after: { scope: 'platform-wide' } })
    setAdding(false)
    toastUndo(`${email} suppressed platform-wide`, () => patchList('suppress', (all) => all.filter((x) => x.id !== row.id)))
  }
  return (
    <>
      <KpiRow items={[
        { label: 'Sent 24h', value: fmt(EMAIL_TOTALS.sent24h) },
        { label: 'Sent 7 days', value: fmt(EMAIL_TOTALS.sent7d) },
        { label: 'Delivered', value: '98.7%' },
        { label: 'Suppressed addresses', value: fmt(EMAIL_TOTALS.suppressed + suppress.length) },
      ]} />
      <div className="grid g2 adm-channels-section">
        <Panel title="EzyDesk sending account (Amazon SES)" actions={<Chip tone={SES_STANDING.status === 'Healthy' ? 'ok' : 'warn'}>{SES_STANDING.status}</Chip>}>
          <div className="stack">
            <Standing label="Bounce rate" value={SES_STANDING.bounce} review={SES_STANDING.bounceReview} pause={SES_STANDING.bouncePause} />
            <Standing label="Complaint rate" value={SES_STANDING.complaint} review={SES_STANDING.complaintReview} pause={SES_STANDING.complaintPause} />
            <p className="muted small">One account sends for every organization. AWS reviews it at {SES_STANDING.bounceReview}% bounces or {SES_STANDING.complaintReview}% complaints and may pause sending at {SES_STANDING.bouncePause}% or {SES_STANDING.complaintPause}%.</p>
          </div>
        </Panel>
        <Panel title="Sending infrastructure">
          <dl className="adm-channels-kv">
            <dt>Primary</dt><dd>Amazon SES · eu-west-1 and ap-south-1</dd>
            <dt>Quota</dt><dd>{SES_STANDING.quota} · {SES_STANDING.rate}</dd>
            <dt>Fallback</dt><dd>Postmark · used automatically if SES errors exceed 2% for 5 min</dd>
            <dt>Dedicated IPs</dt><dd>4 warm · 1 warming (day 9 of 30)</dd>
            <dt>Org thresholds</dt><dd>Warn at {ORG_EMAIL_LIMITS.bounceWarn}% bounce or {ORG_EMAIL_LIMITS.complaintWarn}% complaints; an org's sending pauses by itself at {ORG_EMAIL_LIMITS.bouncePause}% or {ORG_EMAIL_LIMITS.complaintPause}%, inside the AWS review lines</dd>
          </dl>
        </Panel>
      </div>
      <Panel title="Sending domains" pad={false} className="adm-channels-section">
        {domains.length === 0
          ? <Empty title="No sending domains">Organizations add their domain in their own email settings.</Empty>
          : (
            <Table columns={[
              { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
              { key: 'domain', label: 'Domain', render: (r) => <span className="mono">{r.domain}</span> },
              { key: 'dns', label: 'DNS', render: (r) => <span className="adm-channels-dns">{dnsChip(r.spf, 'SPF')}{dnsChip(r.dkim, 'DKIM')}{dnsChip(r.dmarc, 'DMARC')}</span> },
              { key: 'status', label: 'Status', render: (r) => <Chip tone={{ Verified: 'ok', Pending: 'info', Failed: 'bad' }[r.status]}>{r.status}</Chip> },
              { key: 'checked', label: 'Last checked', render: (r) => <span className="muted small">{r.checked}</span> },
              { key: 'act', label: '', align: 'right', render: (r) => <Actions><Button size="sm" icon={RefreshCw} onClick={() => recheck(r)}>Check DNS again</Button></Actions> },
            ]} rows={domains} />
          )}
      </Panel>
      <Panel title="Bounce and complaint rates by org · 7 days" pad={false} className="adm-channels-section"
        actions={<span className="muted small">{rates.length} of 128 organizations shown · {fmt(shown)} of {fmt(EMAIL_TOTALS.sent7d)} emails</span>}>
        <Table columns={[
          { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
          { key: 'sent', label: 'Sent', align: 'right', render: (r) => <Num>{fmt(r.sent)}</Num> },
          { key: 'bounce', label: 'Bounce', align: 'right', render: (r) => <Num tone={r.bounce >= ORG_EMAIL_LIMITS.bouncePause ? 'bad' : r.bounce >= ORG_EMAIL_LIMITS.bounceWarn ? 'warn' : undefined}>{r.bounce}%</Num> },
          { key: 'complaint', label: 'Complaints', align: 'right', render: (r) => <Num tone={r.complaint >= ORG_EMAIL_LIMITS.complaintPause ? 'bad' : r.complaint >= ORG_EMAIL_LIMITS.complaintWarn ? 'warn' : undefined}>{r.complaint}%</Num> },
          { key: 'state', label: 'Sending', render: (r) => (isOff(org(r.org)) ? <Chip tone="bad">{offLabel(org(r.org))}</Chip> : r.paused ? <Chip tone="bad" title={r.auto}>{r.auto ? 'Paused automatically' : 'Paused'}</Chip> : r.bounce >= ORG_EMAIL_LIMITS.bounceWarn || r.complaint >= ORG_EMAIL_LIMITS.complaintWarn ? <Chip tone="warn">Near threshold</Chip> : <Chip tone="ok">Normal</Chip>) },
          { key: 'act', label: '', align: 'right', render: (r) => (
            <Actions>
              {paused(r)
                ? <Button size="sm" icon={Play} disabled={isOff(org(r.org))} title={isOff(org(r.org)) ? 'Reactivate the organization first' : undefined} onClick={() => ask({
                  title: `Resume email sending for ${orgName(r.org)}?`, label: 'Resume sending',
                  body: <>Queued email from <b>{orgName(r.org)}</b> is sent now and new email goes out as usual.</>,
                  onYes: (reason) => setPaused(r, false, reason),
                })}>Resume sending</Button>
                : <Button size="sm" variant="ghost" icon={Ban} onClick={() => ask({
                  title: `Pause email sending for ${orgName(r.org)}?`, label: 'Pause sending', danger: true,
                  body: <>Outgoing email from <b>{orgName(r.org)}</b> is queued, not sent, until you resume it. Incoming email still arrives in their inbox.</>,
                  onYes: (reason) => setPaused(r, true, reason),
                })}>Pause sending</Button>}
            </Actions>
          ) },
        ]} rows={rates.map((r) => ({ ...r, id: r.org }))} />
      </Panel>
      <Panel title="Suppression list · latest additions" pad={false} className="adm-channels-section"
        actions={<><span className="muted small">{fmt(EMAIL_TOTALS.suppressed + suppress.length)} addresses in total</span><Button size="sm" icon={Plus} onClick={() => { setAdding(true); setAddr('') }}>Add address</Button></>}>
        <div className="adm-channels-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email address" aria-label="Search suppressed addresses" />
          <Segmented value={type} onChange={setType} items={[{ id: 'all', label: 'All' }, { id: 'Hard bounce', label: 'Bounces' }, { id: 'Complaint', label: 'Complaints' }, { id: 'Manual', label: 'Manual' }]} />
        </div>
        {sup.length === 0
          ? <Empty title={suppress.length ? 'No suppressed addresses match' : 'No recent additions'}>{suppress.length ? 'Clear the search or pick another reason.' : 'Bounced and reported addresses show here as they are added.'}</Empty>
          : (
            <Table columns={[
              { key: 'email', label: 'Address', render: (r) => <span className="mono">{r.email}</span> },
              { key: 'type', label: 'Reason', render: (r) => <Chip tone={r.type === 'Complaint' ? 'warn' : r.type === 'Manual' ? undefined : 'bad'}>{r.type}</Chip> },
              { key: 'org', label: 'Scope', render: (r) => (r.org ? <OrgLink id={r.org} /> : <span className="muted">Platform-wide</span>) },
              { key: 'detail', label: 'Detail', render: (r) => <span className="muted small">{r.detail}</span> },
              { key: 'when', label: 'Added', render: (r) => <span className="muted small">{r.when}</span> },
              { key: 'act', label: '', align: 'right', render: (r) => (
                <Actions>
                  <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove ${r.email} from the suppression list`} title="Remove from suppression list" onClick={() => ask({
                    title: `Remove ${r.email} from the suppression list?`, label: 'Remove address', danger: true,
                    reasonPlaceholder: 'For example: support request S-2291, owner confirmed the mailbox works again',
                    body: <>EzyDesk will send to <b>{r.email}</b> again. Only do this if the owner confirmed the address works: repeat bounces hurt sender reputation for every organization.</>,
                    onYes: (reason) => {
                      patchList('suppress', (all) => all.filter((x) => x.id !== r.id))
                      logAudit({ action: 'Suppression removed', target: r.email, org: r.org, reason, before: { suppressed: r.type }, after: { suppressed: 'no' } })
                      toast(`${r.email} removed from the suppression list`)
                    },
                  })} />
                </Actions>
              ) },
            ]} rows={sup} />
          )}
      </Panel>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add to suppression list" width={460}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!/^\S+@\S+\.\S+$/.test(addr.trim())} onClick={addAddress}>Add address</Button></>}>
        <Field label="Email address" hint="No organization on EzyDesk can send to this address until it is removed."><Input value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="name@example.com" autoFocus /></Field>
      </Modal>
    </>
  )
}

/* ---------- Chat widget & CDN ---------- */
function Widget({ ask }) {
  const { releases: rel, pins, loadErrors } = useChannels()
  const [orgs] = useOrgs()
  const [target, setTarget] = useState(String(rel[0].pct || 5))
  const [pinning, setPinning] = useState(false)
  const [pin, setPin] = useState({ org: '', v: rel[1].v })
  const cur = rel[0]
  const prev = rel[1]
  const canPin = orgs.filter((o) => !pins.some((p) => p.org === o.id))
  const setRollout = (p, reason, action) => {
    patchList('releases', (all) => all.map((r, i) => (i === 0 ? { ...r, pct: p, status: p === 100 ? 'Stable' : p === 0 ? 'Rolled back' : 'Rolling out' } : i === 1 ? { ...r, pct: 100 - p, status: p === 100 ? 'Previous' : 'Stable' } : r)))
    logAudit({ action, target: `Chat widget ${cur.v}`, reason, before: { traffic: `${cur.pct}%` }, after: { traffic: `${p}%` } })
  }
  return (
    <>
      <KpiRow items={[
        { label: 'Widget loads 24h', value: '3.12M' },
        { label: 'Load error rate', value: '0.09%' },
        { label: 'p95 load time', value: '142 ms' },
        { label: 'CDN cache hit', value: '99.1%' },
        { label: 'Sites with widget', value: WIDGET_SITES },
      ]} />
      <div className="grid g21 adm-channels-section">
        <Panel title="Versions" pad={false}>
          <Table columns={[
            { key: 'v', label: 'Version', render: (r) => <b className="mono">{r.v}</b> },
            { key: 'notes', label: 'Notes', render: (r) => <span className="muted small">{r.notes}</span> },
            { key: 'date', label: 'Released', render: (r) => <span className="small">{r.date}</span> },
            { key: 'pct', label: 'Traffic', width: 120, render: (r) => <div><Progress value={r.pct} /><span className="xs muted num">{r.pct}%</span></div> },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={{ Stable: 'ok', 'Rolling out': 'info', 'Rolled back': 'bad' }[r.status]}>{r.status}</Chip> },
          ]} rows={rel.map((r) => ({ ...r, id: r.v }))} />
        </Panel>
        <Panel title={`Rollout of ${cur.v}`}>
          <div className="stack">
            <div className="muted small">Now on {cur.pct}% of sites, chosen by a stable hash of the org ID. Pinned orgs are left out.</div>
            <Field label="Target traffic"><Segmented value={target} onChange={setTarget} items={['5', '25', '50', '100'].map((x) => ({ id: x, label: `${x}%` }))} /></Field>
            <div className="row wrap">
              <Button variant="primary" icon={Rocket} disabled={Number(target) === cur.pct} onClick={() => ask({
                title: `Set ${cur.v} to ${target}% of sites?`, label: 'Update rollout',
                reasonPlaceholder: 'For example: error rate stayed under 0.1% for 24 hours at 25%',
                body: <>About {Math.round(WIDGET_SITES * Number(target) / 100)} of {WIDGET_SITES} sites load {cur.v} within 5 minutes (CDN cache time). The rollout pauses by itself if the error rate goes above 0.5%.</>,
                onYes: (reason) => { setRollout(Number(target), reason, 'Widget rollout changed'); toast(`${cur.v} now on ${target}% of sites`) },
              })}>Update rollout</Button>
              <Button variant="ghost" icon={Undo2} disabled={cur.pct === 0} onClick={() => ask({
                title: `Roll back ${cur.v}?`, label: 'Roll back version', danger: true,
                reasonPlaceholder: 'For example: unread badge broken on Safari, support request S-2291',
                body: <>All sites go back to {prev.v} and the CDN cache for the loader script is purged.</>,
                onYes: (reason) => { setRollout(0, reason, 'Widget version rolled back'); setTarget('5'); toast(`${cur.v} rolled back, all sites on ${prev.v}`) },
              })}>Roll back</Button>
            </div>
            <div className="muted xs">Error rate on {cur.v}: 0.07% · on {prev.v}: 0.09%</div>
          </div>
        </Panel>
      </div>
      <div className="grid g2 adm-channels-section">
        <Panel title="CDN regions · 24h" pad={false}>
          <Table columns={[
            { key: 'region', label: 'Region' },
            { key: 'p95', label: 'p95 load', align: 'right', render: (r) => <Num>{r.p95}</Num> },
            { key: 'hit', label: 'Cache hit', align: 'right', render: (r) => <Num>{r.hit}</Num> },
            { key: 'err', label: 'Errors', align: 'right', render: (r) => <Num>{r.err}</Num> },
          ]} rows={REGIONS} />
        </Panel>
        <Panel title="Pinned versions" pad={false} actions={<Button size="sm" icon={Pin} disabled={canPin.length === 0} onClick={() => { setPin({ org: canPin[0]?.id ?? '', v: prev.v }); setPinning(true) }}>Pin an org</Button>}>
          {pins.length === 0
            ? <Empty icon={Pin} title="No orgs pinned">Every organization follows the rollout.</Empty>
            : (
              <Table columns={[
                { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
                { key: 'v', label: 'Pinned to', render: (r) => <span className="mono">{r.v}</span> },
                { key: 'why', label: 'Reason', render: (r) => <span className="muted small">{r.why}</span> },
                { key: 'act', label: '', align: 'right', render: (r) => (
                  <Actions>
                    <Button size="sm" onClick={() => ask({
                      title: `Unpin ${orgName(r.org)}?`, label: 'Unpin version',
                      body: <>{orgName(r.org)} follows the normal rollout again and loads {rel.find((x) => x.status === 'Stable')?.v ?? cur.v} or {cur.v} next.</>,
                      onYes: (reason) => {
                        patchList('pins', (all) => all.filter((x) => x.org !== r.org))
                        logAudit({ action: 'Widget version unpinned', target: orgName(r.org), org: r.org, reason, before: { version: r.v }, after: { version: 'follows rollout' } })
                        toast(`${orgName(r.org)} unpinned`)
                      },
                    })}>Unpin</Button>
                  </Actions>
                ) },
              ]} rows={pins.map((p) => ({ ...p, id: p.org }))} />
            )}
        </Panel>
      </div>
      <Panel title="Load errors by org · 24h" pad={false} className="adm-channels-section" actions={<span className="muted small">Top {loadErrors.length} organizations by errors</span>}>
        {loadErrors.length === 0
          ? <Empty title="No load errors">No site reported a widget load error in the last 24 hours.</Empty>
          : (
            <Table columns={[
              { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
              { key: 'errors', label: 'Errors', align: 'right', render: (r) => <Num>{fmt(r.errors)}</Num> },
              { key: 'rate', label: 'Rate', align: 'right', render: (r) => <Num tone={r.rate > 1 ? 'bad' : undefined}>{r.rate}%</Num> },
              { key: 'cause', label: 'Top cause' },
              { key: 'page', label: 'Top page', render: (r) => <span className="mono">{r.page}</span> },
              { key: 'act', label: '', align: 'right', render: (r) => (
                <Actions>
                  {r.guide
                    ? <span className="muted small">Guide emailed {r.guide}</span>
                    : <Button size="sm" icon={Mail} onClick={() => {
                      patchRow('loadErrors', r.org, { guide: nowLabel() }, 'org')
                      logAudit({ action: 'Widget fix guide emailed', target: orgName(r.org), org: r.org, detail: r.cause })
                      toast(`Fix guide for "${r.cause.toLowerCase()}" emailed to ${findOrg(r.org)?.owner ?? 'the owner'}`)
                    }}>Email fix guide</Button>}
                </Actions>
              ) },
            ]} rows={loadErrors.map((r) => ({ ...r, id: r.org }))} />
          )}
      </Panel>
      <ConfirmModal open={pinning} onClose={() => setPinning(false)} title="Pin an org to a widget version" confirmLabel="Pin version" disabled={!pin.org}
        reasonPlaceholder="For example: custom CSP without nonce support, support request S-2291"
        body="The organization keeps loading this version and is left out of rollouts until you unpin it."
        onConfirm={(reason) => {
          patchList('pins', (all) => [...all, { org: pin.org, v: pin.v, why: reason }])
          logAudit({ action: 'Widget version pinned', target: orgName(pin.org), org: pin.org, reason, before: { version: 'follows rollout' }, after: { version: pin.v } })
          toast(`${orgName(pin.org)} pinned to ${pin.v}`); setPinning(false)
        }}>
        <div className="grid g2">
          <Field label="Organization"><SelectV value={pin.org} onChange={(v) => setPin({ ...pin, org: v })} options={canPin.map((o) => ({ value: o.id, label: o.name }))} /></Field>
          <Field label="Version"><SelectV value={pin.v} onChange={(v) => setPin({ ...pin, v })} options={rel.map((r) => r.v)} /></Field>
        </div>
      </ConfirmModal>
    </>
  )
}

/* ---------- page ---------- */
const VIEWS = { meta: Meta, messaging: Messaging, email: EmailDelivery, widget: Widget }
const TITLE = { meta: 'Meta', messaging: 'Telegram, Viber and Twilio', email: 'Email delivery', widget: 'Chat widget and CDN' }
const SUBTITLE = {
  meta: 'Facebook, Instagram and WhatsApp Cloud API through the EzyDesk Meta app',
  messaging: 'Telegram and Viber bots, SMS and WhatsApp through Twilio',
  email: 'Outgoing email for every org: domains, reputation, suppression',
  widget: 'The chat widget loader, versions and CDN delivery',
}

export default function Page({ page }) {
  const key = VIEWS[page] ? page : 'meta'
  const View = VIEWS[key]
  const [c, setC] = useState(null) // the one confirm dialog of the page: { title, body, label, danger, reasonPlaceholder, onYes(reason) }
  const [declaring, setDeclaring] = useState(false)
  return (
    <>
      <PageHeader title={TITLE[key]} subtitle={SUBTITLE[key]}
        actions={<Button icon={TriangleAlert} onClick={() => setDeclaring(true)}>Declare incident</Button>} />
      <IncidentBanners provider={key} />
      <View key={key} ask={setC} />
      <Incidents provider={key} />
      <DeclareIncident open={declaring} provider={key} onClose={() => setDeclaring(false)} />
      <ConfirmModal open={!!c} onClose={() => setC(null)} title={c?.title} body={c?.body} confirmLabel={c?.label} danger={c?.danger}
        reasonPlaceholder={c?.reasonPlaceholder} onConfirm={(reason) => { c.onYes(reason); setC(null) }} />
    </>
  )
}
