import './security.css'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Download, Trash2, AlertTriangle, Ban, X, ShieldCheck, Play, Lock } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, KpiRow, Table, Input, Textarea, Field, Modal, Drawer, Empty, Tabs, Progress,
} from '../../../../components/ui'
import { STAFF_ME } from '../../data'
import { OrgLink, ConfirmModal, useOrgs, SelectV } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import { createStore, useStore } from '../../../../pages/settings/toast'
import { findOrg, suspendOrg, logAudit, setNavCount, useDataRequests, addDataRequest, patchDataRequest, daysUntil, cancelOrgDeletion, useApprovals, requestApproval } from '../../store'
import { SaveBar, useForm, Toggle } from '../support/kit'

const orgById = findOrg
const OrgTag = ({ id, sub }) => <OrgLink id={id} sub={sub ?? false} />

/* ---------------- abuse ---------------- */
const REPORTS = [
  { id: 'AB-412', type: 'WhatsApp spam', org: 'kite', source: 'Meta quality alert', severity: 'high', status: 'open', at: 'Today 08:14',
    summary: 'WhatsApp number +91 80 4471 2290 dropped to quality rating "Low". 38 users blocked or reported the number in 24 hours after a broadcast to 6,200 contacts.',
    evidence: ['Broadcast "Diwali offer" sent to 6,200 contacts at 07:30', 'Meta block rate 4.1% (threshold 2%)', 'Contacts imported 9 Nov from CSV, no opt-in field'] },
  { id: 'AB-411', type: 'Phishing link in widget', org: 'carter', source: 'Automated URL scan', severity: 'high', status: 'open', at: 'Today 06:40',
    summary: 'Widget welcome message links to carter-co-billing.com, flagged by Safe Browsing as a credential phishing page.',
    evidence: ['Domain registered 3 days ago', 'Link added by member j.carter@carterco.us on 15 Nov', 'Widget shown on 2 sites, 410 views'] },
  { id: 'AB-409', type: 'Help center hosting abuse', org: 'northwind', source: 'User report', severity: 'medium', status: 'open', at: 'Yesterday',
    summary: 'Help center article hosts downloadable .apk files unrelated to the business. Reported by a visitor.',
    evidence: ['3 articles with .apk attachments, 1.2 GB total', 'Articles published by an API key, not a member', 'Traffic from 40+ countries in 2 days'] },
  { id: 'AB-404', type: 'Email spam complaints', org: 'daraz-mart', source: 'Email provider feedback loop', severity: 'low', status: 'warned', at: '12 Nov',
    summary: 'Campaign complaint rate 0.21% (threshold 0.1%) on "Mega sale" newsletter.',
    evidence: ['48 complaints from 22,800 delivered', 'Unsubscribe link present'] },
  { id: 'AB-398', type: 'WhatsApp spam', org: 'lopez', source: 'Meta quality alert', severity: 'high', status: 'suspended', at: '11 Nov',
    summary: 'Number flagged twice in a week. Org suspended pending review.', evidence: ['Quality rating "Low" on 31 Oct and 5 Nov'] },
  { id: 'AB-391', type: 'Phishing link in widget', org: 'rossi', source: 'Automated URL scan', severity: 'medium', status: 'dismissed', at: '2 Nov',
    summary: 'False positive: shortened link pointed to their own checkout.', evidence: ['Resolved to rossilabs.it/checkout'] },
]
const sevTone = { high: 'bad', medium: 'warn', low: undefined }
const abStatus = { open: ['Open', 'info'], warned: ['Warned', 'warn'], suspended: ['Org suspended', 'bad'], dismissed: ['Dismissed', undefined] }

const reportsStore = createStore(REPORTS)
const setReports = (fn) => { reportsStore.set(fn); setNavCount('security/abuse', reportsStore.get().filter((r) => r.status === 'open').length) }

function Abuse() {
  const [rows] = useStore(reportsStore)
  const [orgs] = useOrgs()
  const [params, setParams] = useSearchParams()
  const orgFilter = params.get('org')
  const [filter, setFilter] = useState('open')
  const [open, setOpen] = useState(null)
  const [act, setAct] = useState(null) // {kind, id}
  const [warnMsg, setWarnMsg] = useState('')
  const cur = rows.find((r) => r.id === open)
  const target = rows.find((r) => r.id === act?.id)
  const liveOrg = (id) => orgs.find((o) => o.id === id) ?? findOrg(id)
  const setStatus = (id, status, note) => setReports((rs) => rs.map((r) => (r.id === id ? { ...r, status, log: [...(r.log ?? []), { by: STAFF_ME.name, at: 'Today 10:40', text: note }] } : r)))
  const list = rows.filter((r) => (!orgFilter || r.org === orgFilter) && (filter === 'all' || (filter === 'open' ? r.status === 'open' : r.status !== 'open')))
  const startWarn = (r) => { setWarnMsg(`We received reports of ${r.type.toLowerCase()} from your workspace. Please review and fix this within 48 hours, or the affected channel will be paused.`); setAct({ kind: 'warn', id: r.id }) }

  return (
    <>
      <PageHeader title="Abuse & spam reports" subtitle="Reports from channel providers, automated scans and the public" />
      <KpiRow items={[
        { label: 'Open reports', value: rows.filter((r) => r.status === 'open').length },
        { label: 'High severity open', value: rows.filter((r) => r.status === 'open' && r.severity === 'high').length },
        { label: 'Orgs suspended for abuse', value: rows.filter((r) => r.status === 'suspended').length },
        { label: 'Median time to action', value: '3h 10m' },
      ]} />
      <Panel pad={false}>
        <div className="adm-support-toolbar"><Tabs value={filter} onChange={setFilter} items={[{ id: 'open', label: 'Open' }, { id: 'closed', label: 'Actioned' }, { id: 'all', label: 'All' }]} className="adm-security-tabs" />
          {orgFilter && <><span className="grow" /><span className="small">Reports about</span><OrgLink id={orgFilter} /><Button size="sm" variant="ghost" onClick={() => setParams({})}>Show all organizations</Button></>}</div>
        {list.length === 0 ? <Empty icon={ShieldCheck} title={filter === 'open' ? 'No open reports' : 'No reports'}>New reports from Meta, email providers and URL scans land here.</Empty> : (
          <Table onRowClick={(r) => setOpen(r.id)} rows={list} columns={[
            { key: 'id', label: 'Report', width: 90, render: (r) => <span className="muted">{r.id}</span> },
            { key: 'type', label: 'Type', render: (r) => <span className="strong">{r.type}</span> },
            { key: 'org', label: 'Organization', render: (r) => <OrgTag id={r.org} /> },
            { key: 'source', label: 'Source', render: (r) => <span className="muted">{r.source}</span> },
            { key: 'sev', label: 'Severity', render: (r) => <Chip tone={sevTone[r.severity]}>{r.severity[0].toUpperCase() + r.severity.slice(1)}</Chip> },
            { key: 'st', label: 'Status', render: (r) => <Chip tone={abStatus[r.status][1]}>{abStatus[r.status][0]}</Chip> },
            { key: 'at', label: 'Reported', render: (r) => <span className="muted">{r.at}</span> },
          ]} />
        )}
      </Panel>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur ? `${cur.id} · ${cur.type}` : ''}
        footer={cur && (cur.status === 'open' || cur.status === 'warned') && <>
          <Button variant="ghost" onClick={() => setAct({ kind: 'dismiss', id: cur.id })} className="adm-security-left">Dismiss report</Button>
          {cur.status === 'open' && <Button icon={AlertTriangle} onClick={() => startWarn(cur)}>Warn organization</Button>}
          <Button variant="danger" icon={Ban} disabled={liveOrg(cur.org).status === 'suspended'} onClick={() => setAct({ kind: 'suspend', id: cur.id })}>{liveOrg(cur.org).status === 'suspended' ? 'Already suspended' : 'Suspend organization'}</Button>
        </>}>
        {cur && (
          <div className="stack adm-security-drawer">
            <div className="row between"><OrgTag id={cur.org} sub={orgById(cur.org).domain} /><Chip tone={abStatus[cur.status][1]}>{abStatus[cur.status][0]}</Chip></div>
            <dl className="adm-support-kv">
              <dt>Source</dt><dd>{cur.source}</dd>
              <dt>Severity</dt><dd><Chip tone={sevTone[cur.severity]}>{cur.severity}</Chip></dd>
              <dt>Reported</dt><dd>{cur.at}</dd>
              <dt>Org owner</dt><dd>{orgById(cur.org).owner}</dd>
              <dt>Org status</dt><dd>{liveOrg(cur.org).status === 'suspended' ? 'Suspended' : liveOrg(cur.org).status === 'deletion' ? 'Pending deletion' : 'Active'}</dd>
            </dl>
            <div><b className="small">Summary</b><p className="adm-security-p">{cur.summary}</p></div>
            <div><b className="small">Evidence</b>
              <ul className="adm-security-ev">{cur.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
            {cur.log?.length > 0 && <div><b className="small">Actions</b>{cur.log.map((l, i) => <div key={i} className="small adm-security-p"><span className="strong">{l.by}</span> <span className="muted">· {l.at}</span><div>{l.text}</div></div>)}</div>}
          </div>
        )}
      </Drawer>

      <ConfirmModal open={act?.kind === 'warn'} onClose={() => setAct(null)} title={target ? `Warn ${orgById(target.org).name}` : ''} confirmLabel="Send warning" reason={false} disabled={!warnMsg.trim()}
        body="Emailed to the owner and the workspace admins."
        onConfirm={() => { setStatus(target.id, 'warned', 'Warning emailed to owner and admins'); logAudit({ action: 'Org warned', org: target.org, target: `Abuse report ${target.id}`, reason: warnMsg.trim(), before: { status: 'open' }, after: { status: 'warned' } }); toast(`Warning sent to ${orgById(target.org).owner} and workspace admins`); setAct(null) }}>
        <Field label="Message"><Textarea value={warnMsg} onChange={(e) => setWarnMsg(e.target.value)} className="adm-security-msg" /></Field>
      </ConfirmModal>
      <ConfirmModal open={act?.kind === 'suspend'} onClose={() => setAct(null)} danger confirmLabel="Suspend organization"
        title={target ? `Suspend ${orgById(target.org).name}` : ''}
        body="Members are signed out, channels stop sending and the widget is hidden. Data is kept. The owner is emailed the reason, and you can reactivate from Organizations."
        onConfirm={(why) => { suspendOrg(target.org, `${why} (${target.id})`); setStatus(target.id, 'suspended', `Org suspended: ${why}`); toast(`${orgById(target.org).name} suspended; members signed out`); setAct(null) }} />
      <ConfirmModal open={act?.kind === 'dismiss'} onClose={() => setAct(null)} confirmLabel="Dismiss report" reasonLabel="Why is this not abuse? (saved to the audit log)"
        title={target ? `Dismiss ${target.id}` : ''} body="The organization is not notified."
        onConfirm={(why) => {
          const prev = target.status; const id = target.id
          setStatus(id, 'dismissed', `Dismissed: ${why}`); logAudit({ action: 'Abuse report dismissed', org: target.org, target: id, reason: why, before: { status: prev }, after: { status: 'dismissed' } })
          toastUndo(`${id} dismissed`, () => setReports((rs) => rs.map((r) => (r.id === id ? { ...r, status: prev } : r)))); setAct(null)
        }} />
    </>
  )
}

/* ---------------- data requests ---------------- */
const drStatus = { received: ['Received', 'info'], processing: ['Processing', 'info'], ready: ['Ready to download', 'ok'], confirm: ['Awaiting confirmation', 'warn'], scheduled: ['Purge scheduled', 'warn'], done: ['Completed', undefined], cancelled: ['Cancelled', undefined] }

const closed = (r) => r.status === 'done' || r.status === 'cancelled'
function DataRequests() {
  const rows = useDataRequests().map((r) => ({ ...r, daysLeft: daysUntil(r.due) }))
  const approvals = useApprovals()
  const pendingFor = (id) => approvals.find((a) => a.ref === id && a.status === 'pending')
  const [orgs] = useOrgs()
  const [filter, setFilter] = useState('active')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ type: 'export', scope: 'contact', org: 'acme', subject: '' })
  const [confirm, setConfirm] = useState(null) // { kind: 'delete' | 'download' | 'purge', id }
  const patch = patchDataRequest
  const list = rows.filter((r) => filter === 'all' || (filter === 'active' ? !closed(r) : closed(r)))
  const target = rows.find((r) => r.id === confirm?.id)
  const action = (r) => {
    if (r.status === 'received') return <Button size="sm" variant="ghost" icon={Play} onClick={() => { patch(r.id, { status: 'processing', progress: 5 }); logAudit({ action: 'Data request started', org: r.org, target: r.id }); toast(`${r.id} started`) }}>Start</Button>
    if (r.status === 'processing') return <Button size="sm" variant="ghost" onClick={() => { patch(r.id, r.type === 'export' ? { status: 'ready', size: '24 MB' } : { status: 'confirm' }); toast(`${r.id} finished processing`) }}>Mark processed</Button>
    if (r.status === 'ready') return <Button size="sm" variant="ghost" icon={Download} onClick={() => setConfirm({ kind: 'download', id: r.id })}>Download</Button>
    if (r.status === 'confirm') {
      const p = pendingFor(r.id)
      return p ? <Link className="small" to="/staff/approvals">Waiting for approval</Link> : <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setConfirm({ kind: 'delete', id: r.id })}>Request deletion</Button>
    }
    if (r.status === 'scheduled') return <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: 'purge', id: r.id })}>Cancel purge</Button>
    return <span className="small muted">Closed</span>
  }

  return (
    <>
      <PageHeader title="Data requests" subtitle="Export and deletion requests for organizations and their contacts. Legal deadline is 30 days."
        actions={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New request</Button>} />
      <KpiRow items={[
        { label: 'Open requests', value: rows.filter((r) => !closed(r)).length },
        { label: 'Due in 10 days', value: rows.filter((r) => !closed(r) && r.daysLeft <= 10).length },
        { label: 'Overdue', value: 0 },
        { label: 'Avg completion', value: '4.2 days' },
      ]} />
      <Panel pad={false}>
        <div className="adm-support-toolbar"><Tabs value={filter} onChange={setFilter} items={[{ id: 'active', label: 'Active' }, { id: 'done', label: 'Completed' }, { id: 'all', label: 'All' }]} className="adm-security-tabs" /></div>
        {list.length === 0 ? <Empty icon={ShieldCheck} title="No requests here">Export and deletion requests from organizations show here.</Empty> : <Table rows={list} columns={[
          { key: 'id', label: 'Request', width: 80, render: (r) => <span className="muted">{r.id}</span> },
          { key: 'type', label: 'Type', render: (r) => <Chip tone={r.type === 'delete' ? 'bad' : 'info'}>{r.type === 'delete' ? 'Delete' : 'Export'}</Chip> },
          { key: 'subject', label: 'Subject', render: (r) => <div><div className="strong">{r.subject}</div><div className="xs muted">{r.scope === 'org' ? 'Organization' : 'Contact'} · {r.by}</div></div> },
          { key: 'org', label: 'Organization', render: (r) => <OrgTag id={r.org} /> },
          { key: 'due', label: 'Due', render: (r) => closed(r) ? <span className="muted">{r.status === 'done' ? 'Met' : '—'}</span> : <span className={r.daysLeft <= 10 ? 'adm-security-soon' : ''} title={`Due ${r.due}`}>{r.status === 'scheduled' ? `Purge ${r.due}` : `${r.daysLeft} days left`}</span> },
          { key: 'st', label: 'Status', render: (r) => <span className="row"><Chip tone={drStatus[r.status][1]}>{drStatus[r.status][0]}</Chip>{r.status === 'processing' && <span className="adm-security-prog"><Progress value={r.progress} /></span>}</span> },
          { key: 'a', label: '', align: 'right', render: action },
        ]} />}
      </Panel>

      <ConfirmModal open={confirm?.kind === 'delete' && !!target} onClose={() => setConfirm(null)} danger confirmLabel="Request approval" confirmText={target?.subject}
        title={target ? `Delete data for ${target.subject}` : ''}
        body={target && <>Removes the contact, their conversations, requests, call recordings and files from {orgById(target.org).name}. Backups roll off within 35 days. This cannot be undone, so another staff member must approve it first.</>}
        onConfirm={(reason) => {
          const t = target
          requestApproval({ kind: 'data-delete', title: `Delete contact ${t.subject}`, org: t.org, ref: t.id, reason, changes: [`Contact, conversations, requests and files removed from ${orgById(t.org).name}`],
            apply: (approver) => { patch(t.id, { status: 'done' }); logAudit({ action: 'Data deleted', org: t.org, target: `Contact ${t.subject}`, reason: `${reason} (${t.id})`, detail: `Approved by ${approver}` }) } })
          toast(`Deletion for ${t.id} sent for approval`); setConfirm(null)
        }} />
      <ConfirmModal open={confirm?.kind === 'download' && !!target} onClose={() => setConfirm(null)} confirmLabel="Download export"
        title={target ? `Download ${target.id}` : ''}
        body={target && <>This is {orgById(target.org).name}'s data ({target.size}). Download it only to pass it to the requester; your download is logged.</>}
        onConfirm={(reason) => { patch(target.id, { downloaded: true }); logAudit({ action: 'Data export downloaded', org: target.org, target: target.id, reason }); toast(`${target.id.toLowerCase()}-${target.org}.zip downloaded`); setConfirm(null) }} />
      <ConfirmModal open={confirm?.kind === 'purge' && !!target} onClose={() => setConfirm(null)} confirmLabel="Cancel purge"
        title={target ? `Cancel purge for ${orgById(target.org).name}` : ''}
        body={target && (target.scope === 'org' ? <>The scheduled deletion on <b>{target.due}</b> is cancelled and the organization becomes active again.</> : 'The deletion is cancelled.')}
        onConfirm={(reason) => { if (target.scope === 'org') cancelOrgDeletion(target.org, reason); else { patch(target.id, { status: 'cancelled' }); logAudit({ action: 'Deletion cancelled', org: target.org, target: target.id, reason }) } toast(`Purge for ${target.id} cancelled`); setConfirm(null) }} />

      <Modal open={creating} onClose={() => setCreating(false)} title="New data request" width={480}
        footer={<><Button onClick={() => setCreating(false)}>Cancel</Button><Button variant="primary" disabled={form.scope === 'contact' && !form.subject.includes('@')} onClick={() => {
          const r = addDataRequest({ type: form.type, scope: form.scope, org: form.org, subject: form.scope === 'org' ? 'Whole workspace' : form.subject, by: `${STAFF_ME.name} (EzyDesk staff)` })
          logAudit({ action: 'Data request logged', org: form.org, target: `${r.id} · ${r.type} · ${r.subject}` })
          setCreating(false); setForm({ type: 'export', scope: 'contact', org: 'acme', subject: '' }); toast(`${r.id} logged, due ${r.due}`)
        }}>Create request</Button></>}>
        <div className="stack">
          <div className="grid g2">
            <Field label="Type"><SelectV value={form.type} onChange={(v) => setForm({ ...form, type: v })} options={[{ value: 'export', label: 'Export data' }, { value: 'delete', label: 'Delete data' }]} /></Field>
            <Field label="Scope"><SelectV value={form.scope} onChange={(v) => setForm({ ...form, scope: v })} options={[{ value: 'contact', label: 'One contact' }, { value: 'org', label: 'Whole organization' }]} /></Field>
          </div>
          <Field label="Organization"><SelectV value={form.org} onChange={(v) => setForm({ ...form, org: v })} options={orgs.map((o) => ({ value: o.id, label: o.name }))} /></Field>
          {form.scope === 'contact' && <Field label="Contact email"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="name@example.com" /></Field>}
        </div>
      </Modal>
    </>
  )
}

/* ---------------- IP & access ---------------- */
const accessStore = createStore({
  allow: [
    { cidr: '203.0.113.0/24', label: 'Dhaka office', added: 'Arif Rahman · Mar 2026' },
    { cidr: '198.51.100.14/32', label: 'Office VPN exit', added: 'Nadia Karim · Jun 2026' },
    { cidr: '192.0.2.40/29', label: 'Berlin co-working (Tom)', added: 'Nadia Karim · Sep 2026' },
  ],
  countries: ['North Korea', 'Iran'],
  ips: [
    { ip: '45.133.1.0/24', reason: 'Widget spam bursts against 9 orgs', until: 'Permanent' },
    { ip: '185.220.101.7', reason: 'Credential stuffing on org login', until: '24 Nov' },
  ],
  rules: { staff2fa: true, hwKey: true, timeout: '12 hours', allowEnforced: true, newDevice: true },
})
const RULE_LABELS = { staff2fa: 'Require two-factor for all staff', hwKey: 'Hardware key for Owner and Platform lead', allowEnforced: 'Enforce IP allowlist', newDevice: 'Alert on new device sign-in', timeout: 'Session timeout' }
function Access() {
  const [st, setSt] = useStore(accessStore)
  const { allow, countries, ips } = st
  const put = (k) => (v) => setSt((x) => ({ ...x, [k]: typeof v === 'function' ? v(x[k]) : v }))
  const [setAllow, setCountries, setIps] = [put('allow'), put('countries'), put('ips')]
  const [add, setAdd] = useState(null) // 'allow' | 'ip' | 'country'
  const [f, setF] = useState({ a: '', b: '' })
  const [remove, setRemove] = useState(null)
  const [saveAsk, setSaveAsk] = useState(false)
  const sec = useForm(st.rules)
  const lastRange = allow.length === 1 && sec.v.allowEnforced
  const submit = (reason) => {
    if (add === 'allow') setAllow([...allow, { cidr: f.a, label: f.b || 'No label', added: `${STAFF_ME.name} · Nov 2026` }])
    if (add === 'ip') setIps([...ips, { ip: f.a, reason: f.b || reason, until: 'Permanent' }])
    if (add === 'country') setCountries([...countries, f.a])
    logAudit({ action: 'Access rule added', target: { allow: `Staff allowlist ${f.a}`, ip: `Widget IP block ${f.a}`, country: `Widget country block ${f.a}` }[add], reason })
    toast(add === 'country' ? `Widget blocked in ${f.a}` : `${f.a} added`); setAdd(null); setF({ a: '', b: '' })
  }
  const changed = Object.keys(sec.v).filter((k) => sec.v[k] !== st.rules[k])
  const weaker = changed.some((k) => ['staff2fa', 'hwKey', 'allowEnforced', 'newDevice'].includes(k) && !sec.v[k])

  return (
    <>
      <PageHeader title="IP & access rules" subtitle="Who can reach the admin, and which traffic the org widgets refuse" />
      <div className="grid g2 adm-security-top">
        <div className="stack">
          <Panel title="Staff IP allowlist" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => setAdd('allow')}>Add range</Button>}>
            <div className="adm-security-note"><Lock />Staff can sign in to this admin only from these ranges. Owners can bypass with a hardware key.</div>
            {allow.length === 0 && <Empty title="No ranges">{sec.v.allowEnforced ? 'Add a range, or no staff can sign in.' : 'The allowlist is not enforced.'}</Empty>}
            {allow.map((r) => (
              <div key={r.cidr} className="list-item"><div className="li-main"><div className="li-title mono">{r.cidr}</div><div className="li-sub">{r.label} · {r.added}</div></div>
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={lastRange ? 'The last range cannot be removed while the allowlist is enforced' : `Remove ${r.cidr}`} disabled={lastRange} onClick={() => setRemove({ kind: 'allow', key: r.cidr })} /></div>
            ))}
          </Panel>
          <Panel title="Staff sign-in" pad={false}>
            <div className="adm-support-setrow"><div><b>Require two-factor for all staff</b><small>Staff without 2FA cannot open the admin.</small></div><Toggle on={sec.v.staff2fa} onChange={(v) => sec.set('staff2fa', v)} label="Require 2FA" /></div>
            <div className="adm-support-setrow"><div><b>Hardware key for Owner and Platform lead</b><small>Passkey or security key, not an app code.</small></div><Toggle on={sec.v.hwKey} onChange={(v) => sec.set('hwKey', v)} label="Hardware key" /></div>
            <div className="adm-support-setrow"><div><b>Enforce IP allowlist</b><small>Off means the list is logged but not enforced.</small></div><Toggle on={sec.v.allowEnforced} onChange={(v) => sec.set('allowEnforced', v)} label="Enforce allowlist" /></div>
            <div className="adm-support-setrow"><div><b>Alert on new device sign-in</b><small>Emails the staff member and the Owner.</small></div><Toggle on={sec.v.newDevice} onChange={(v) => sec.set('newDevice', v)} label="New device alert" /></div>
            <div className="adm-support-setrow"><div><b>Session timeout</b><small>Idle staff sessions end after this.</small></div><SelectV value={sec.v.timeout} onChange={(v) => sec.set('timeout', v)} options={['1 hour', '4 hours', '12 hours', '24 hours']} /></div>
          </Panel>
        </div>
        <div className="stack">
          <Panel title="Widget: blocked countries" actions={<Button size="sm" icon={Plus} onClick={() => setAdd('country')}>Add country</Button>}>
            <p className="small muted adm-security-p-b">Applies to every organization's chat widget and help center forms.</p>
            {countries.length === 0 && <p className="small muted">No countries blocked.</p>}
            <div className="row wrap">{countries.map((c) => <Chip key={c}>{c}<button className="adm-security-x" aria-label={`Unblock ${c}`} onClick={() => setRemove({ kind: 'country', key: c })}><X /></button></Chip>)}</div>
          </Panel>
          <Panel title="Widget: blocked IPs" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => setAdd('ip')}>Block IP</Button>}>
            {ips.length === 0 && <Empty title="No blocked IPs">Widgets accept traffic from every IP.</Empty>}
            {ips.map((r) => (
              <div key={r.ip} className="list-item"><div className="li-main"><div className="li-title mono">{r.ip}</div><div className="li-sub">{r.reason}</div></div><span className="xs muted">{r.until}</span>
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Unblock ${r.ip}`} onClick={() => setRemove({ kind: 'ip', key: r.ip })} /></div>
            ))}
          </Panel>
        </div>
      </div>
      <SaveBar dirty={sec.dirty} onReset={sec.reset} onSave={() => setSaveAsk(true)} />
      <ConfirmModal open={saveAsk} onClose={() => setSaveAsk(false)} danger={weaker} title="Save staff sign-in rules" confirmLabel="Save sign-in rules"
        body={<>{changed.map((k) => <div key={k}>{RULE_LABELS[k]}: <b>{String(st.rules[k]).replace('true', 'on').replace('false', 'off')}</b> to <b>{String(sec.v[k]).replace('true', 'on').replace('false', 'off')}</b></div>)}{weaker && <div>This makes staff sign-in less strict for everyone.</div>}</>}
        onConfirm={(reason) => {
          logAudit({ action: 'Staff sign-in rules changed', target: 'Staff sign-in', reason, before: Object.fromEntries(changed.map((k) => [k, String(st.rules[k])])), after: Object.fromEntries(changed.map((k) => [k, String(sec.v[k])])) })
          setSt((x) => ({ ...x, rules: { ...sec.v } })); sec.save(); setSaveAsk(false); toast('Sign-in rules saved')
        }} />

      <ConfirmModal open={!!add} onClose={() => setAdd(null)} confirmLabel={add === 'country' ? 'Block country' : add === 'ip' ? 'Block IP' : 'Add range'} disabled={!f.a.trim()}
        title={{ allow: 'Add staff IP range', ip: 'Block IP for widgets', country: 'Block country for widgets' }[add]}
        onConfirm={submit}>
        <div className="stack">
          {add === 'country'
            ? <Field label="Country"><SelectV value={f.a} onChange={(v) => setF({ ...f, a: v })} options={['', 'Russia', 'Belarus', 'Syria', 'Cuba', 'Myanmar'].filter((c) => !countries.includes(c))} /></Field>
            : <>
              <Field label={add === 'allow' ? 'IP or CIDR range' : 'IP or range'}><Input className="mono" value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })} placeholder="203.0.113.0/24" /></Field>
              {add === 'allow' && <Field label="Label"><Input value={f.b} onChange={(e) => setF({ ...f, b: e.target.value })} placeholder="Where is this?" /></Field>}
            </>}
        </div>
      </ConfirmModal>
      <ConfirmModal open={!!remove} onClose={() => setRemove(null)} confirmLabel={remove?.kind === 'allow' ? 'Remove range' : 'Unblock'} danger={remove?.kind === 'allow'}
        title={remove?.kind === 'allow' ? `Remove ${remove?.key} from the allowlist` : `Unblock ${remove?.key}`}
        body={remove?.kind === 'allow' ? 'Staff signed in from this range are signed out at their next request.' : 'Widgets will accept traffic from it again.'}
        onConfirm={(reason) => {
          if (remove.kind === 'allow') setAllow(allow.filter((r) => r.cidr !== remove.key))
          if (remove.kind === 'ip') setIps(ips.filter((r) => r.ip !== remove.key))
          if (remove.kind === 'country') setCountries(countries.filter((c) => c !== remove.key))
          logAudit({ action: 'Access rule removed', target: remove.key, reason }); toast(`${remove.key} removed`); setRemove(null)
        }} />
    </>
  )
}

/* ---------------- retention ---------------- */
const retentionStore = createStore(null)
const RET = { chats: '3 years', recordings: '1 year', meetings: '1 year', attachments: '3 years', logs: '90 days', ai: '180 days', purge: '30 days', allowOrg: true }
function Retention() {
  const [savedRet, setSavedRet] = useStore(retentionStore)
  const r = useForm(savedRet ?? RET)
  const [ask, setAsk] = useState(false)
  const pending = useApprovals().find((a) => a.kind === 'retention' && a.status === 'pending')
  const row = (k, label, sub, opts) => (
    <div className="adm-support-setrow"><div><b>{label}</b><small>{sub}</small></div><SelectV value={r.v[k]} onChange={(v) => r.set(k, v)} options={opts} /></div>
  )
  const Y = ['90 days', '180 days', '1 year', '2 years', '3 years', '5 years', 'Forever']
  return (
    <>
      <PageHeader title="Data retention" subtitle="Platform defaults for every organization. Staff can set a shorter period for one organization on request." />
      <div className="grid g21 adm-security-top">
        <div className="stack">
          <Panel title="Customer data" pad={false}>
            {row('chats', 'Conversations & requests', 'Chats, emails, social messages, request history', Y)}
            {row('attachments', 'Files & attachments', 'Uploaded to conversations and requests', Y)}
            {row('recordings', 'Call recordings', 'Voice calls from inbox and WhatsApp', Y)}
            {row('meetings', 'Meeting recordings & transcripts', 'Calendar meetings recorded by EzyDesk', Y)}
            {row('ai', 'AI agent run logs', 'Tool calls and prompts from AI agents and MCP', ['30 days', '90 days', '180 days', '1 year'])}
          </Panel>
          <Panel title="Platform" pad={false}>
            {row('logs', 'System and API logs', 'Request logs, webhook delivery logs', ['30 days', '90 days', '180 days', '1 year'])}
            {row('purge', 'Purge deleted organizations after', 'Grace period before a deleted org is wiped from storage', ['7 days', '14 days', '30 days', '60 days'])}
            <div className="adm-support-setrow"><div><b>Platform audit log</b><small>Fixed for compliance.</small></div><span className="row small muted"><Lock size={14} aria-hidden="true" />7 years</span></div>
            <div className="adm-support-setrow"><div><b>Allow shorter periods per organization</b><small>Staff can shorten retention for one organization when its owner asks.</small></div><Toggle on={r.v.allowOrg} onChange={(v) => r.set('allowOrg', v)} label="Allow shorter periods per organization" /></div>
          </Panel>
        </div>
        <Panel title="Next purge run">
          <div className="stack sm small">
            <div className="row between"><span className="muted">Scheduled</span><span>Tonight, 08:00 (02:00 UTC)</span></div>
            <div className="row between"><span className="muted">Orgs in purge window</span><span>Fjord Apparel (24 Nov)</span></div>
            <div className="row between"><span className="muted">Records due to expire</span><span className="ez-mono">41,260</span></div>
            <div className="row between"><span className="muted">Last run</span><span>Today 08:00 (02:00 UTC), 41 min</span></div>
            <div className="divider" />
            <p className="muted">Changes apply to data created from now on. Shortening a period also expires older data at the next run.</p>
          </div>
        </Panel>
      </div>
      {pending && <div className="vela-alert vela-alert--info small adm-security-top"><span>A retention change by {pending.by} is waiting for approval. <Link to="/staff/approvals">Open approvals</Link></span></div>}
      <SaveBar dirty={r.dirty && !pending} onReset={r.reset} onSave={() => setAsk(true)} />
      <ConfirmModal open={ask} onClose={() => setAsk(false)} danger confirmLabel="Request approval"
        title="Change retention defaults" body="Affects every organization that uses the platform defaults. Shorter periods delete data at the next purge run, so another staff member must approve the change."
        onConfirm={(reason) => {
          const before = savedRet ?? RET; const next = { ...r.v }
          const keys = Object.keys(next).filter((k) => next[k] !== before[k])
          requestApproval({ kind: 'retention', title: 'Change retention defaults', reason, changes: keys.map((k) => `${k}: ${before[k]} → ${next[k]}`),
            apply: (approver) => {
              logAudit({ action: 'Retention changed', target: 'Retention defaults', reason, detail: `Approved by ${approver}`, before: Object.fromEntries(keys.map((k) => [k, String(before[k])])), after: Object.fromEntries(keys.map((k) => [k, String(next[k])])) })
              retentionStore.set(next)
            } })
          r.reset(); setAsk(false); toast('Retention change sent for approval')
        }} />
    </>
  )
}

export default function SecurityPage({ page }) {
  if (page === 'data') return <DataRequests />
  if (page === 'access') return <Access />
  if (page === 'retention') return <Retention />
  return <Abuse />
}
