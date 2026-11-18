import './audit.css'
import { useState } from 'react'
import { Search, Download, X } from 'lucide-react'
import { PageHeader, Button, Chip, Avatar, Panel, Table, Input, Drawer, Empty } from '../../../../components/ui'
import { STAFF, ORGS, orgById } from '../../data'
import { useToast, OrgTag, SelectV } from '../support/kit'

// day: 0 = today, 1 = yesterday ...
const LOG = [
  { id: 'a1042', day: 0, t: '09:36', actor: 'Tom Becker', action: 'Impersonated', org: 'daraz-mart', target: 'Rakib Hasan (owner)', reason: 'Checking WhatsApp delay reported in S-2291', ip: '192.0.2.42', detail: 'Read-only session, 14 minutes, 6 pages viewed', before: null, after: { mode: 'read-only', duration: '14 min' } },
  { id: 'a1041', day: 0, t: '09:20', actor: 'Nadia Karim', action: 'Limit changed', org: 'kite', target: 'Import items per job', reason: 'Trial import of 3 Jira projects (S-2290)', ip: '203.0.113.12', before: { 'import.items_per_job': '2,000' }, after: { 'import.items_per_job': '6,000', expires: '23 Nov 2026' } },
  { id: 'a1040', day: 0, t: '08:58', actor: 'Farhan Hossain', action: 'Org warned', org: 'kite', target: 'Abuse report AB-412', reason: 'WhatsApp broadcast to contacts without opt-in', ip: '203.0.113.20', before: { status: 'open' }, after: { status: 'warned' } },
  { id: 'a1039', day: 0, t: '08:41', actor: 'Nadia Karim', action: 'Incident declared', org: null, target: 'INC-58 WhatsApp inbound delayed', reason: '', ip: '203.0.113.12', before: null, after: { severity: 'minor', status: 'investigating', public: 'yes' } },
  { id: 'a1038', day: 1, t: '17:12', actor: 'Lina Haque', action: 'Flag changed', org: 'hoshi', target: 'ai.reply_language_detection_v2', reason: 'Beta for Japanese language detection', ip: '198.51.100.14', before: { enabled: 'false' }, after: { enabled: 'true', rollout: 'org only' } },
  { id: 'a1037', day: 1, t: '15:40', actor: 'Farhan Hossain', action: 'Data exported', org: 'fjord', target: 'DR-208 workspace export', reason: 'Owner request before deletion', ip: '203.0.113.20', before: null, after: { size: '1.8 GB', link_expires: '22 Nov 2026' } },
  { id: 'a1036', day: 1, t: '11:05', actor: 'Arif Rahman', action: 'Gateway changed', org: null, target: 'SSLCommerz', reason: 'Rotated store password after provider notice', ip: '203.0.113.5', before: { store_password: '••••41ac' }, after: { store_password: '••••9e07' } },
  { id: 'a1035', day: 3, t: '14:22', actor: 'Tom Becker', action: 'Data deleted', org: 'acme', target: 'Contact j.weber@web.de', reason: 'GDPR erasure request DR-199', ip: '192.0.2.42', before: { conversations: '7', requests: '2', files: '3' }, after: { conversations: '0', requests: '0', files: '0' } },
  { id: 'a1034', day: 6, t: '10:02', actor: 'Farhan Hossain', action: 'Suspended', org: 'lopez', target: 'Lopez Partners', reason: 'Second Meta quality alert in a week (AB-398)', ip: '203.0.113.20', before: { status: 'active' }, after: { status: 'suspended' } },
  { id: 'a1033', day: 8, t: '16:30', actor: 'Nadia Karim', action: 'Staff role changed', org: null, target: 'Lina Haque', reason: 'Moved to customer success team', ip: '203.0.113.12', before: { role: 'Support engineer' }, after: { role: 'Customer success' } },
  { id: 'a1032', day: 12, t: '09:48', actor: 'Lina Haque', action: 'Impersonated', org: 'rossi', target: 'Marco Rossi (owner)', reason: 'Walkthrough of automations on onboarding call', ip: '198.51.100.14', before: null, after: { mode: 'edit', duration: '32 min' } },
  { id: 'a1031', day: 20, t: '13:15', actor: 'Arif Rahman', action: 'Limit changed', org: null, target: 'Default AI actions per month', reason: 'New default after pricing review', ip: '203.0.113.5', before: { 'ai.actions_per_month': '4,000' }, after: { 'ai.actions_per_month': '6,000' } },
]
const ACTIONS = [...new Set(LOG.map((l) => l.action))].sort()
const tone = { Impersonated: 'warn', Suspended: 'bad', 'Data deleted': 'bad', 'Data exported': 'info', 'Gateway changed': 'warn', 'Org warned': 'warn' }
const dayLabel = (d) => (d === 0 ? 'Today' : d === 1 ? 'Yesterday' : `${17 - d} Nov`)
const RANGES = { today: 0, '7d': 6, '30d': 29 }

export default function AuditPage() {
  const [q, setQ] = useState('')
  const [actor, setActor] = useState('all')
  const [action, setAction] = useState('all')
  const [org, setOrg] = useState('all')
  const [range, setRange] = useState('30d')
  const [open, setOpen] = useState(null)
  const [toast, toastNode] = useToast()
  const rows = LOG.filter((l) => (actor === 'all' || l.actor === actor) && (action === 'all' || l.action === action) && (org === 'all' || l.org === org) && l.day <= RANGES[range]
    && `${l.target} ${l.reason} ${l.actor} ${l.action}`.toLowerCase().includes(q.toLowerCase()))
  const filtered = actor !== 'all' || action !== 'all' || org !== 'all' || range !== '30d' || q
  const cur = LOG.find((l) => l.id === open)
  const keys = cur ? [...new Set([...Object.keys(cur.before ?? {}), ...Object.keys(cur.after ?? {})])] : []

  return (
    <>
      <PageHeader title="Platform audit log" subtitle="Every action by EzyDesk staff. Kept for 7 years and cannot be edited."
        actions={<Button icon={Download} onClick={() => toast(`Exporting ${rows.length} entries as CSV`)}>Export CSV</Button>} />
      <Panel pad={false}>
        <div className="adm-support-toolbar">
          <Input icon={Search} placeholder="Search target or reason" value={q} onChange={(e) => setQ(e.target.value)} />
          <SelectV value={actor} onChange={setActor} options={[{ value: 'all', label: 'All staff' }, ...STAFF.map((s) => ({ value: s.name, label: s.name }))]} />
          <SelectV value={action} onChange={setAction} options={[{ value: 'all', label: 'All actions' }, ...ACTIONS.map((a) => ({ value: a, label: a }))]} />
          <SelectV value={org} onChange={setOrg} options={[{ value: 'all', label: 'All organizations' }, ...ORGS.map((o) => ({ value: o.id, label: o.name }))]} />
          <SelectV value={range} onChange={setRange} options={[{ value: 'today', label: 'Today' }, { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }]} />
          {filtered && <Button size="sm" variant="ghost" icon={X} onClick={() => { setQ(''); setActor('all'); setAction('all'); setOrg('all'); setRange('30d') }}>Clear</Button>}
          <span className="grow" /><span className="small muted">{rows.length} entries</span>
        </div>
        {rows.length === 0 ? <Empty title="No entries">Nothing matches these filters.</Empty> : (
          <Table onRowClick={(l) => setOpen(l.id)} rows={rows} columns={[
            { key: 't', label: 'Time', width: 120, render: (l) => <span className="muted">{dayLabel(l.day)} {l.t}</span> },
            { key: 'actor', label: 'Staff', render: (l) => <span className="row"><Avatar name={l.actor} size={22} />{l.actor}</span> },
            { key: 'action', label: 'Action', render: (l) => <Chip tone={tone[l.action]}>{l.action}</Chip> },
            { key: 'target', label: 'Target', render: (l) => <span className="truncate" style={{ display: 'block', maxWidth: 260 }}>{l.target}</span> },
            { key: 'org', label: 'Organization', render: (l) => l.org ? <OrgTag id={l.org} /> : <span className="faint">Platform</span> },
            { key: 'reason', label: 'Reason', render: (l) => <span className="muted truncate" style={{ display: 'block', maxWidth: 260 }}>{l.reason || '-'}</span> },
          ]} />
        )}
      </Panel>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title="Audit entry">
        {cur && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row"><Chip tone={tone[cur.action]}>{cur.action}</Chip><span className="strong">{cur.target}</span></div>
            <dl className="adm-support-kv">
              <dt>When</dt><dd>{dayLabel(cur.day)}, {cur.t} (Asia/Dhaka)</dd>
              <dt>Staff</dt><dd className="row"><Avatar name={cur.actor} size={20} />{cur.actor} · {STAFF.find((s) => s.name === cur.actor)?.role}</dd>
              <dt>Organization</dt><dd>{cur.org ? orgById(cur.org).name : 'Platform-wide'}</dd>
              <dt>Reason</dt><dd>{cur.reason || <span className="faint">None given</span>}</dd>
              <dt>IP address</dt><dd className="mono">{cur.ip}</dd>
              <dt>Entry ID</dt><dd className="mono">{cur.id}</dd>
              {cur.detail && <><dt>Details</dt><dd>{cur.detail}</dd></>}
            </dl>
            {keys.length > 0 && (
              <div>
                <b className="small">Changes</b>
                <table className="adm-audit-diff">
                  <thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead>
                  <tbody>{keys.map((k) => (
                    <tr key={k}><td className="mono">{k}</td><td className="adm-audit-before">{cur.before?.[k] ?? <span className="faint">-</span>}</td><td className="adm-audit-after">{cur.after?.[k] ?? <span className="faint">-</span>}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
            {cur.action === 'Impersonated' && <p className="small muted">Also shown in {orgById(cur.org).name}’s own audit log.</p>}
          </div>
        )}
      </Drawer>
      {toastNode}
    </>
  )
}
