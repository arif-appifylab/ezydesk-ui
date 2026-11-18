import './security.css'
import { useState } from 'react'
import { Plus, Download, Trash2, AlertTriangle, Ban, X, ShieldCheck, Play, Lock } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, KpiRow, Table, Input, Textarea, Field, Modal, Drawer, Empty, Tabs, Progress,
} from '../../../../components/ui'
import { ORGS, STAFF_ME, orgById } from '../../data'
import { useToast, OrgTag, Confirm, SaveBar, useForm, Toggle, SelectV } from '../support/kit'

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
  { id: 'AB-398', type: 'WhatsApp spam', org: 'lopez', source: 'Meta quality alert', severity: 'high', status: 'suspended', at: '6 Nov',
    summary: 'Number flagged twice in a week. Org suspended pending review.', evidence: ['Quality rating "Low" on 31 Oct and 5 Nov'] },
  { id: 'AB-391', type: 'Phishing link in widget', org: 'rossi', source: 'Automated URL scan', severity: 'medium', status: 'dismissed', at: '2 Nov',
    summary: 'False positive: shortened link pointed to their own checkout.', evidence: ['Resolved to rossilabs.it/checkout'] },
]
const sevTone = { high: 'bad', medium: 'warn', low: undefined }
const abStatus = { open: ['Open', 'info'], warned: ['Warned', 'warn'], suspended: ['Org suspended', 'bad'], dismissed: ['Dismissed', undefined] }

function Abuse() {
  const [rows, setRows] = useState(REPORTS)
  const [filter, setFilter] = useState('open')
  const [open, setOpen] = useState(null)
  const [act, setAct] = useState(null) // {kind, id}
  const [warnMsg, setWarnMsg] = useState('')
  const [toast, toastNode] = useToast()
  const cur = rows.find((r) => r.id === open)
  const target = rows.find((r) => r.id === act?.id)
  const setStatus = (id, status, note) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status, log: [...(r.log ?? []), { by: STAFF_ME.name, at: 'Just now', text: note }] } : r)))
  const list = rows.filter((r) => filter === 'all' || (filter === 'open' ? r.status === 'open' : r.status !== 'open'))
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
        <div className="adm-support-toolbar"><Tabs value={filter} onChange={setFilter} items={[{ id: 'open', label: 'Open' }, { id: 'closed', label: 'Actioned' }, { id: 'all', label: 'All' }]} className="adm-security-tabs" /></div>
        {list.length === 0 ? <Empty icon={ShieldCheck} title="No open reports">New reports from Meta, email providers and URL scans land here.</Empty> : (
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
          <Button onClick={() => setAct({ kind: 'dismiss', id: cur.id })} style={{ marginRight: 'auto' }}>Dismiss</Button>
          {cur.status === 'open' && <Button icon={AlertTriangle} onClick={() => startWarn(cur)}>Warn org</Button>}
          <Button variant="danger" icon={Ban} onClick={() => setAct({ kind: 'suspend', id: cur.id })}>Suspend org</Button>
        </>}>
        {cur && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row between"><OrgTag id={cur.org} sub={orgById(cur.org).domain} lg /><Chip tone={abStatus[cur.status][1]}>{abStatus[cur.status][0]}</Chip></div>
            <dl className="adm-support-kv">
              <dt>Source</dt><dd>{cur.source}</dd>
              <dt>Severity</dt><dd><Chip tone={sevTone[cur.severity]}>{cur.severity}</Chip></dd>
              <dt>Reported</dt><dd>{cur.at}</dd>
              <dt>Org owner</dt><dd>{orgById(cur.org).owner}</dd>
            </dl>
            <div><b className="small">Summary</b><p style={{ marginTop: 4 }}>{cur.summary}</p></div>
            <div><b className="small">Evidence</b>
              <ul className="adm-security-ev">{cur.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
            {cur.log?.length > 0 && <div><b className="small">Actions</b>{cur.log.map((l, i) => <div key={i} className="small" style={{ marginTop: 6 }}><span className="strong">{l.by}</span> <span className="muted">· {l.at}</span><div>{l.text}</div></div>)}</div>}
          </div>
        )}
      </Drawer>

      <Modal open={act?.kind === 'warn'} onClose={() => setAct(null)} title={target ? `Warn ${orgById(target.org).name}` : ''} width={480}
        footer={<><Button onClick={() => setAct(null)}>Cancel</Button><Button variant="primary" disabled={!warnMsg.trim()} onClick={() => { setStatus(target.id, 'warned', 'Warning emailed to owner and admins'); toast(`Warning sent to ${orgById(target.org).owner} and workspace admins`); setAct(null) }}>Send warning</Button></>}>
        <div className="stack">
          <p className="muted small">Emailed to the owner and admins, and shown as a banner in their workspace until acknowledged.</p>
          <Field label="Message"><Textarea value={warnMsg} onChange={(e) => setWarnMsg(e.target.value)} style={{ minHeight: 110 }} /></Field>
        </div>
      </Modal>
      <Confirm open={act?.kind === 'suspend'} onClose={() => setAct(null)} danger confirmLabel="Suspend organization" reason
        title={target ? `Suspend ${orgById(target.org).name}?` : ''}
        onConfirm={(why) => { setStatus(target.id, 'suspended', `Org suspended: ${why}`); toast(`${orgById(target.org).name} suspended; members signed out`); setAct(null) }}>
        <p className="small">Members are signed out, channels stop sending and the widget is hidden. Data is kept. You can reactivate from Organizations.</p>
      </Confirm>
      <Confirm open={act?.kind === 'dismiss'} onClose={() => setAct(null)} confirmLabel="Dismiss report" reason reasonLabel="Why is this not abuse?"
        title={target ? `Dismiss ${target.id}?` : ''}
        onConfirm={(why) => { setStatus(target.id, 'dismissed', `Dismissed: ${why}`); toast(`${target.id} dismissed`); setAct(null) }}>
        <p className="small muted">The org is not notified.</p>
      </Confirm>
      {toastNode}
    </>
  )
}

/* ---------------- data requests ---------------- */
const DATA_REQS = [
  { id: 'DR-208', type: 'export', scope: 'org', org: 'fjord', subject: 'Whole workspace', by: 'Ingrid Berg (owner)', received: '15 Nov', due: '14 Dec', daysLeft: 27, status: 'ready', size: '1.8 GB' },
  { id: 'DR-207', type: 'delete', scope: 'contact', org: 'acme', subject: 'lena.vogel@gmx.de', by: 'Acme Inc. on behalf of contact', received: '14 Nov', due: '14 Dec', daysLeft: 27, status: 'confirm' },
  { id: 'DR-206', type: 'export', scope: 'contact', org: 'hoshi', subject: 'k.sato@example.jp', by: 'Hoshi on behalf of contact', received: '13 Nov', due: '13 Dec', daysLeft: 26, status: 'processing', progress: 64 },
  { id: 'DR-205', type: 'delete', scope: 'org', org: 'fjord', subject: 'Whole workspace (after export)', by: 'Ingrid Berg (owner)', received: '10 Nov', due: '24 Nov', daysLeft: 7, status: 'scheduled' },
  { id: 'DR-201', type: 'delete', scope: 'contact', org: 'rossi', subject: 'm.bianchi@libero.it', by: 'Contact via privacy@ezydesk.app', received: '2 Nov', due: '2 Dec', daysLeft: 15, status: 'received' },
  { id: 'DR-196', type: 'export', scope: 'org', org: 'northwind', subject: 'Whole workspace', by: 'Sam Patel (owner)', received: '28 Oct', due: '27 Nov', daysLeft: 10, status: 'done' },
]
const drStatus = { received: ['Received', 'info'], processing: ['Processing', 'info'], ready: ['Ready to download', 'ok'], confirm: ['Awaiting confirmation', 'warn'], scheduled: ['Purge scheduled', 'warn'], done: ['Completed', undefined] }

function DataRequests() {
  const [rows, setRows] = useState(DATA_REQS)
  const [filter, setFilter] = useState('active')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ type: 'export', scope: 'contact', org: 'acme', subject: '' })
  const [confirm, setConfirm] = useState(null)
  const [toast, toastNode] = useToast()
  const patch = (id, p) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const list = rows.filter((r) => filter === 'all' || (filter === 'active' ? r.status !== 'done' : r.status === 'done'))
  const target = rows.find((r) => r.id === confirm)
  const action = (r) => {
    if (r.status === 'received') return <Button size="sm" icon={Play} onClick={() => { patch(r.id, { status: 'processing', progress: 5 }); toast(`${r.id} started`) }}>Start</Button>
    if (r.status === 'processing') return <Button size="sm" onClick={() => { patch(r.id, r.type === 'export' ? { status: 'ready', size: '24 MB' } : { status: 'confirm' }); toast(`${r.id} finished processing`) }}>Mark done</Button>
    if (r.status === 'ready') return <Button size="sm" icon={Download} onClick={() => { toast(`Downloading ${r.id.toLowerCase()}-${r.org}.zip (${r.size}); link expires in 7 days`); patch(r.id, { downloaded: true }) }}>Download</Button>
    if (r.status === 'confirm') return <Button size="sm" variant="danger" icon={Trash2} onClick={() => setConfirm(r.id)}>Confirm delete</Button>
    if (r.status === 'scheduled') return <Button size="sm" onClick={() => { patch(r.id, { status: 'received' }); toast(`Purge for ${r.id} cancelled`) }}>Cancel purge</Button>
    return <span className="small faint">Closed</span>
  }

  return (
    <>
      <PageHeader title="Data requests" subtitle="Export and deletion requests for organizations and their contacts. Legal deadline is 30 days."
        actions={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New request</Button>} />
      <KpiRow items={[
        { label: 'Open requests', value: rows.filter((r) => r.status !== 'done').length },
        { label: 'Due in 10 days', value: rows.filter((r) => r.status !== 'done' && r.daysLeft <= 10).length },
        { label: 'Overdue', value: 0 },
        { label: 'Avg completion', value: '4.2 days' },
      ]} />
      <Panel pad={false}>
        <div className="adm-support-toolbar"><Tabs value={filter} onChange={setFilter} items={[{ id: 'active', label: 'Active' }, { id: 'done', label: 'Completed' }, { id: 'all', label: 'All' }]} className="adm-security-tabs" /></div>
        <Table rows={list} columns={[
          { key: 'id', label: 'Request', width: 80, render: (r) => <span className="muted">{r.id}</span> },
          { key: 'type', label: 'Type', render: (r) => <Chip tone={r.type === 'delete' ? 'bad' : 'info'}>{r.type === 'delete' ? 'Delete' : 'Export'}</Chip> },
          { key: 'subject', label: 'Subject', render: (r) => <div><div className="strong">{r.subject}</div><div className="xs muted">{r.scope === 'org' ? 'Organization' : 'Contact'} · {r.by}</div></div> },
          { key: 'org', label: 'Organization', render: (r) => <OrgTag id={r.org} /> },
          { key: 'due', label: 'SLA', render: (r) => r.status === 'done' ? <span className="muted">Met</span> : <div><div className={r.daysLeft <= 10 ? 'strong' : ''} style={{ color: r.daysLeft <= 10 ? 'var(--warn)' : undefined }}>{r.daysLeft} days left</div><div className="xs muted">Due {r.due}</div></div> },
          { key: 'st', label: 'Status', render: (r) => <div><Chip tone={drStatus[r.status][1]}>{drStatus[r.status][0]}</Chip>{r.status === 'processing' && <div style={{ width: 110, marginTop: 6 }}><Progress value={r.progress} /></div>}</div> },
          { key: 'a', label: '', align: 'right', render: action },
        ]} />
      </Panel>

      <Confirm open={!!target} onClose={() => setConfirm(null)} danger confirmLabel="Delete permanently" confirmText={target?.subject}
        title={target ? `Delete data for ${target.subject}?` : ''}
        onConfirm={() => { patch(target.id, { status: 'done' }); toast(`Contact data deleted in ${orgById(target.org).name}; certificate sent to requester`); setConfirm(null) }}>
        {target && <p className="small">Removes the contact, their conversations, requests, call recordings and files from {orgById(target.org).name}. Backups roll off within 35 days. This cannot be undone.</p>}
      </Confirm>

      <Modal open={creating} onClose={() => setCreating(false)} title="New data request" width={480}
        footer={<><Button onClick={() => setCreating(false)}>Cancel</Button><Button variant="primary" disabled={form.scope === 'contact' && !form.subject.includes('@')} onClick={() => {
          const id = `DR-${209 + rows.length - DATA_REQS.length}`
          setRows([{ id, type: form.type, scope: form.scope, org: form.org, subject: form.scope === 'org' ? 'Whole workspace' : form.subject, by: `${STAFF_ME.name} (staff)`, received: '17 Nov', due: '17 Dec', daysLeft: 30, status: 'received' }, ...rows])
          setCreating(false); setForm({ type: 'export', scope: 'contact', org: 'acme', subject: '' }); toast(`${id} logged, due 17 Dec`)
        }}>Create request</Button></>}>
        <div className="stack">
          <div className="grid g2">
            <Field label="Type"><SelectV value={form.type} onChange={(v) => setForm({ ...form, type: v })} options={[{ value: 'export', label: 'Export data' }, { value: 'delete', label: 'Delete data' }]} /></Field>
            <Field label="Scope"><SelectV value={form.scope} onChange={(v) => setForm({ ...form, scope: v })} options={[{ value: 'contact', label: 'One contact' }, { value: 'org', label: 'Whole organization' }]} /></Field>
          </div>
          <Field label="Organization"><SelectV value={form.org} onChange={(v) => setForm({ ...form, org: v })} options={ORGS.map((o) => ({ value: o.id, label: o.name }))} /></Field>
          {form.scope === 'contact' && <Field label="Contact email"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="name@example.com" /></Field>}
        </div>
      </Modal>
      {toastNode}
    </>
  )
}

/* ---------------- IP & access ---------------- */
function Access() {
  const [allow, setAllow] = useState([
    { cidr: '203.0.113.0/24', label: 'Dhaka office', added: 'Arif Rahman · Mar 2026' },
    { cidr: '198.51.100.14/32', label: 'Office VPN exit', added: 'Nadia Karim · Jun 2026' },
    { cidr: '192.0.2.40/29', label: 'Berlin co-working (Tom)', added: 'Nadia Karim · Sep 2026' },
  ])
  const [countries, setCountries] = useState(['North Korea', 'Iran'])
  const [ips, setIps] = useState([
    { ip: '45.133.1.0/24', reason: 'Widget spam bursts against 9 orgs', until: 'Permanent' },
    { ip: '185.220.101.7', reason: 'Credential stuffing on org login', until: '24 Nov' },
  ])
  const [add, setAdd] = useState(null) // 'allow' | 'ip' | 'country'
  const [f, setF] = useState({ a: '', b: '' })
  const [remove, setRemove] = useState(null)
  const sec = useForm({ staff2fa: true, hwKey: true, timeout: '12 hours', allowEnforced: true, newDevice: true })
  const [toast, toastNode] = useToast()
  const submit = () => {
    if (add === 'allow') setAllow([...allow, { cidr: f.a, label: f.b || 'No label', added: `${STAFF_ME.name} · Nov 2026` }])
    if (add === 'ip') setIps([...ips, { ip: f.a, reason: f.b || 'No reason given', until: 'Permanent' }])
    if (add === 'country') setCountries([...countries, f.a])
    toast(add === 'country' ? `Widget blocked in ${f.a}` : `${f.a} added`); setAdd(null); setF({ a: '', b: '' })
  }

  return (
    <>
      <PageHeader title="IP & access rules" subtitle="Who can reach the admin, and which traffic the org widgets refuse" />
      <div className="grid g2" style={{ alignItems: 'start' }}>
        <div className="stack">
          <Panel title="Staff IP allowlist" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => setAdd('allow')}>Add range</Button>}>
            <div className="adm-security-note"><Lock />Staff can sign in to this admin only from these ranges. Owners can bypass with a hardware key.</div>
            {allow.map((r) => (
              <div key={r.cidr} className="list-item"><div className="li-main"><div className="li-title mono">{r.cidr}</div><div className="li-sub">{r.label} · {r.added}</div></div>
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Remove ${r.cidr}`} onClick={() => setRemove({ kind: 'allow', key: r.cidr })} /></div>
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
            <p className="small muted" style={{ marginBottom: 10 }}>Applies to every org's chat widget and help center forms. Orgs can add their own blocks on top.</p>
            <div className="row wrap">{countries.map((c) => <Chip key={c}>{c}<button className="adm-security-x" aria-label={`Unblock ${c}`} onClick={() => setRemove({ kind: 'country', key: c })}><X /></button></Chip>)}</div>
          </Panel>
          <Panel title="Widget: blocked IPs" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => setAdd('ip')}>Block IP</Button>}>
            {ips.map((r) => (
              <div key={r.ip} className="list-item"><div className="li-main"><div className="li-title mono">{r.ip}</div><div className="li-sub">{r.reason}</div></div><span className="xs muted">{r.until}</span>
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Unblock ${r.ip}`} onClick={() => setRemove({ kind: 'ip', key: r.ip })} /></div>
            ))}
          </Panel>
        </div>
      </div>
      <SaveBar dirty={sec.dirty} onReset={sec.reset} onSave={() => { sec.save(); toast('Sign-in rules saved and logged') }} />

      <Modal open={!!add} onClose={() => setAdd(null)} width={420}
        title={{ allow: 'Add staff IP range', ip: 'Block IP for widgets', country: 'Block country for widgets' }[add]}
        footer={<><Button onClick={() => setAdd(null)}>Cancel</Button><Button variant="primary" disabled={!f.a.trim()} onClick={submit}>Add</Button></>}>
        <div className="stack">
          {add === 'country'
            ? <Field label="Country"><SelectV value={f.a} onChange={(v) => setF({ ...f, a: v })} options={['', 'Russia', 'Belarus', 'Syria', 'Cuba', 'Myanmar'].filter((c) => !countries.includes(c))} /></Field>
            : <>
              <Field label={add === 'allow' ? 'IP or CIDR range' : 'IP or range'}><Input className="mono" value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })} placeholder="203.0.113.0/24" /></Field>
              <Field label={add === 'allow' ? 'Label' : 'Reason'}><Input value={f.b} onChange={(e) => setF({ ...f, b: e.target.value })} placeholder={add === 'allow' ? 'Where is this?' : 'What happened?'} /></Field>
            </>}
        </div>
      </Modal>
      <Confirm open={!!remove} onClose={() => setRemove(null)} confirmLabel="Remove" danger={remove?.kind === 'allow'}
        title={remove?.kind === 'allow' ? `Remove ${remove?.key} from allowlist?` : `Unblock ${remove?.key}?`}
        onConfirm={() => {
          if (remove.kind === 'allow') setAllow(allow.filter((r) => r.cidr !== remove.key))
          if (remove.kind === 'ip') setIps(ips.filter((r) => r.ip !== remove.key))
          if (remove.kind === 'country') setCountries(countries.filter((c) => c !== remove.key))
          toast(`${remove.key} removed`); setRemove(null)
        }}>
        <p className="small muted">{remove?.kind === 'allow' ? 'Staff signed in from this range are signed out at their next request.' : 'Widgets will accept traffic from it again.'}</p>
      </Confirm>
      {toastNode}
    </>
  )
}

/* ---------------- retention ---------------- */
const RET = { chats: '3 years', recordings: '1 year', meetings: '1 year', attachments: '3 years', logs: '90 days', ai: '180 days', purge: '30 days', allowOrg: true }
function Retention() {
  const r = useForm(RET)
  const [ask, setAsk] = useState(false)
  const [toast, toastNode] = useToast()
  const row = (k, label, sub, opts) => (
    <div className="adm-support-setrow"><div><b>{label}</b><small>{sub}</small></div><SelectV value={r.v[k]} onChange={(v) => r.set(k, v)} options={opts} /></div>
  )
  const Y = ['90 days', '180 days', '1 year', '2 years', '3 years', '5 years', 'Forever']
  return (
    <>
      <PageHeader title="Data retention" subtitle="Platform defaults. Orgs can shorten these in their own settings, never lengthen past the maximum." />
      <div className="grid g21" style={{ alignItems: 'start' }}>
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
            <div className="adm-support-setrow"><div><b>Platform audit log</b><small>Fixed for compliance.</small></div><span className="row small muted"><Lock style={{ width: 14 }} />7 years</span></div>
            <div className="adm-support-setrow"><div><b>Let orgs set shorter periods</b><small>Shown in their Settings, Security.</small></div><Toggle on={r.v.allowOrg} onChange={(v) => r.set('allowOrg', v)} label="Allow org overrides" /></div>
          </Panel>
        </div>
        <Panel title="Next purge run">
          <div className="stack sm small">
            <div className="row between"><span className="muted">Scheduled</span><span>Tonight, 02:00 UTC</span></div>
            <div className="row between"><span className="muted">Orgs in purge window</span><span>Fjord Apparel (24 Nov)</span></div>
            <div className="row between"><span className="muted">Records due to expire</span><span>182,400</span></div>
            <div className="row between"><span className="muted">Last run</span><span>Today 02:00, 41 min</span></div>
            <div className="divider" />
            <p className="muted">Changes apply to data created from now on. Shortening a period also expires older data at the next run.</p>
          </div>
        </Panel>
      </div>
      <SaveBar dirty={r.dirty} onReset={r.reset} onSave={() => setAsk(true)} />
      <Confirm open={ask} onClose={() => setAsk(false)} confirmLabel="Save retention defaults" reason
        title="Change retention defaults?" onConfirm={() => { r.save(); setAsk(false); toast('Retention defaults saved; applies from tonight’s run') }}>
        <p className="small">Affects all {128} organizations that use platform defaults. Shorter periods delete data at the next purge run.</p>
      </Confirm>
      {toastNode}
    </>
  )
}

export default function SecurityPage({ page }) {
  if (page === 'data') return <DataRequests />
  if (page === 'access') return <Access />
  if (page === 'retention') return <Retention />
  return <Abuse />
}
