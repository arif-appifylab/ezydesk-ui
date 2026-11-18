import './limits.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Trash2, AlertTriangle, Users, Package, RadioTower, MessagesSquare, Bot, HardDrive, Zap } from 'lucide-react'
import { PageHeader, Button, Chip, Input, Select, Table, KpiRow, Panel, Field, Segmented, Empty, Avatar } from '../../../../components/ui'
import { STAFF_ME, orgById } from '../../data'
import { OrgName, ConfirmModal, Meter, fmt, useOrgs } from '../../admin-kit'
import { toast } from '../../Shell'
import { DEFAULT_LIMITS, ORG_LIMITS, LIMIT_LABELS, LIMIT_UNITS, STORAGE_USED, CHANNELS_USED } from '../orgs/org-data'

const RES = [
  { k: 'seats', icon: Users, hint: 'People who can sign in. Owners count as a seat.', trial: 5, at: 'Invites are blocked' },
  { k: 'products', icon: Package, hint: 'Separate brands or apps with their own widget and help center.', trial: 1, at: 'Cannot add products' },
  { k: 'channels', icon: RadioTower, hint: 'Connected inboxes: chat widget, email, social and messaging numbers.', trial: 3, at: 'Cannot connect channels' },
  { k: 'chats', icon: MessagesSquare, hint: 'New conversations started per calendar month.', trial: 1000, at: 'New chats queue with a banner; replies keep working' },
  { k: 'ai', icon: Bot, hint: 'Actions taken by AI agents and MCP tools per month.', trial: 300, at: 'AI agents pause and hand over to people' },
  { k: 'storage', icon: HardDrive, hint: 'Files, attachments, recordings and exports.', trial: 5, at: 'Uploads are blocked' },
  { k: 'api', icon: Zap, hint: 'Public API and webhook replay requests per minute, per organization.', trial: 120, at: 'Requests get HTTP 429' },
]
const unit = (k) => LIMIT_UNITS[k] ?? ''

/* overrides: seeded from org-data and editable during the tab */
let overrides = [
  { id: 'o1', org: 'daraz-mart', res: 'ai', value: 5300, expires: '31 Dec 2026', by: 'Nadia Karim', reason: '11.11 and year-end sale campaigns' },
  { id: 'o2', org: 'daraz-mart', res: 'seats', value: 30, expires: '31 Jan 2027', by: 'Lina Haque', reason: 'Seasonal agents for the sale period' },
  { id: 'o3', org: 'daraz-mart', res: 'chats', value: 15000, expires: '31 Dec 2026', by: 'Nadia Karim', reason: '11.11 and year-end sale campaigns' },
  { id: 'o4', org: 'daraz-mart', res: 'storage', value: 120, expires: 'Never', by: 'Tom Becker', reason: 'Product image library migrated from previous helpdesk' },
  { id: 'o5', org: 'shikho', res: 'chats', value: 12000, expires: '28 Feb 2027', by: 'Lina Haque', reason: 'Admission season, 3x normal chat volume' },
  { id: 'o6', org: 'shikho', res: 'ai', value: 4000, expires: '28 Feb 2027', by: 'Lina Haque', reason: 'Admission season, 3x normal chat volume' },
  { id: 'o7', org: 'hoshi', res: 'api', value: 1200, expires: '30 Nov 2026', by: 'Tom Becker', reason: 'One-time order history sync from Shopify', soon: true },
]

const usageOf = (o) => ({ seats: o.seats, products: o.products, channels: CHANNELS_USED[o.id] ?? 1, chats: o.chats30, ai: o.aiActions30, storage: STORAGE_USED[o.id] ?? 1, api: Math.round(o.chats30 / 40) })
const limitsOf = (o) => ({ ...DEFAULT_LIMITS, ...(o.status === 'trial' ? Object.fromEntries(RES.map((r) => [r.k, r.trial])) : {}), ...ORG_LIMITS[o.id], ...o.limits })

function Defaults() {
  const [vals, setVals] = useState({ ...DEFAULT_LIMITS })
  const [trial, setTrial] = useState(Object.fromEntries(RES.map((r) => [r.k, r.trial])))
  const [saved, setSaved] = useState({ vals: { ...DEFAULT_LIMITS }, trial: { ...trial } })
  const [confirm, setConfirm] = useState(false)
  const dirty = JSON.stringify(saved) !== JSON.stringify({ vals, trial })
  return (
    <>
      <PageHeader title="Default limits" subtitle="What every organization gets unless it has an override. Trials use the trial column."
        actions={<>{dirty && <Button onClick={() => { setVals(saved.vals); setTrial(saved.trial) }}>Discard</Button>}<Button variant="primary" disabled={!dirty} onClick={() => setConfirm(true)}>Save defaults</Button></>} />
      <Panel pad={false}>
        <div className="ez-table-scroll">
          <table className="ez-table adm-limits-table">
            <thead><tr><th>Resource</th><th style={{ width: 150 }}>Default</th><th style={{ width: 150 }}>Trial</th><th>At the limit</th></tr></thead>
            <tbody>
              {RES.map((r) => {
                const I = r.icon
                return (
                  <tr key={r.k}>
                    <td><div className="row" style={{ alignItems: 'flex-start' }}><span className="adm-limits-ic"><I /></span><span><b>{LIMIT_LABELS[r.k]}</b><div className="xs muted">{r.hint}</div></span></div></td>
                    <td><div className="adm-limits-num"><Input type="number" min="0" value={vals[r.k]} onChange={(e) => setVals((v) => ({ ...v, [r.k]: e.target.value }))} aria-label={`${LIMIT_LABELS[r.k]} default`} />{unit(r.k) && <span className="small muted">GB</span>}</div></td>
                    <td><div className="adm-limits-num"><Input type="number" min="0" value={trial[r.k]} onChange={(e) => setTrial((v) => ({ ...v, [r.k]: e.target.value }))} aria-label={`${LIMIT_LABELS[r.k]} trial`} />{unit(r.k) && <span className="small muted">GB</span>}</div></td>
                    <td className="small muted">{r.at}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <p className="small muted" style={{ marginTop: 10 }}>Owners get an email at 80% and 100% of each limit. Orgs with an override keep their override value.</p>
      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} title="Save default limits" confirmLabel="Save for all organizations"
        body={<>New defaults apply right away to <b>121 organizations</b> without an override. Organizations already above a lowered limit keep working but cannot add more.</>}
        onConfirm={() => { setSaved({ vals: { ...vals }, trial: { ...trial } }); setConfirm(false); toast('Default limits saved') }} />
    </>
  )
}

function Overrides() {
  const [orgs] = useOrgs()
  const [list, setList] = useState(overrides)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ org: 'acme', res: 'ai', value: '', expires: '31 Dec 2026' })
  const [removing, setRemoving] = useState(null)
  const save = (next) => { overrides = next; setList(next) }
  return (
    <>
      <PageHeader title="Org overrides" subtitle="Limits raised or lowered for one organization, with an expiry"
        actions={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add override</Button>} />
      <Panel pad={false}>
        {list.length === 0 ? <Empty title="No overrides">Every organization uses the default limits.</Empty> : (
          <Table rows={list} columns={[
            { key: 'org', label: 'Organization', render: (r) => <Link to={`/orgs/all?org=${r.org}`}><OrgName org={orgById(r.org)} sub={false} size="sm" /></Link> },
            { key: 'res', label: 'Resource', render: (r) => LIMIT_LABELS[r.res] },
            { key: 'def', label: 'Default', align: 'right', render: (r) => <span className="muted">{fmt(DEFAULT_LIMITS[r.res])}{unit(r.res)}</span> },
            { key: 'value', label: 'Override', align: 'right', render: (r) => <b>{fmt(r.value)}{unit(r.res)}</b> },
            { key: 'expires', label: 'Expires', render: (r) => r.soon ? <Chip tone="warn">{r.expires}</Chip> : r.expires === 'Never' ? <span className="muted">Never</span> : r.expires },
            { key: 'by', label: 'Set by', render: (r) => <span className="row"><Avatar name={r.by} size={20} /><span className="small">{r.by}</span></span> },
            { key: 'reason', label: 'Reason', render: (r) => <span className="small muted">{r.reason}</span> },
            { key: 'x', label: '', align: 'right', render: (r) => <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove override" onClick={() => setRemoving(r)} /> },
          ]} />
        )}
      </Panel>
      <ConfirmModal open={adding} onClose={() => setAdding(false)} title="Add limit override" confirmLabel="Add override" disabled={!form.value}
        onConfirm={(reason) => {
          save([{ id: `o${Date.now()}`, ...form, value: Number(form.value), by: STAFF_ME.name, reason }, ...list]); setAdding(false)
          toast(`${LIMIT_LABELS[form.res]} for ${orgById(form.org).name} set to ${fmt(form.value)}${unit(form.res)} until ${form.expires}`)
          setForm({ org: 'acme', res: 'ai', value: '', expires: '31 Dec 2026' })
        }}>
        <div className="grid g2">
          <Field label="Organization">
            <select className="select" value={form.org} onChange={(e) => setForm({ ...form, org: e.target.value })}>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
          </Field>
          <Field label="Resource">
            <select className="select" value={form.res} onChange={(e) => setForm({ ...form, res: e.target.value })}>{RES.map((r) => <option key={r.k} value={r.k}>{LIMIT_LABELS[r.k]}</option>)}</select>
          </Field>
          <Field label={`New limit${unit(form.res) ? ' (GB)' : ''}`} hint={`Default ${fmt(DEFAULT_LIMITS[form.res])}${unit(form.res)}`}><Input type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></Field>
          <Field label="Expires"><Select value={form.expires} onChange={(e) => setForm({ ...form, expires: e.target.value })} options={['30 Nov 2026', '31 Dec 2026', '31 Jan 2027', '31 Mar 2027', 'Never']} /></Field>
        </div>
      </ConfirmModal>
      <ConfirmModal open={!!removing} onClose={() => setRemoving(null)} title="Remove override" confirmLabel="Remove" reason={false}
        body={removing && <>{orgById(removing.org).name} goes back to the default {LIMIT_LABELS[removing.res].toLowerCase()} limit of <b>{fmt(DEFAULT_LIMITS[removing.res])}{unit(removing.res)}</b>.</>}
        onConfirm={() => { save(list.filter((x) => x.id !== removing.id)); toast(`Override removed for ${orgById(removing.org).name}`); setRemoving(null) }} />
    </>
  )
}

function Usage() {
  const [orgs] = useOrgs()
  const [show, setShow] = useState('all')
  const rows = orgs.filter((o) => o.status !== 'deletion').map((o) => {
    const lim = limitsOf(o); const use = usageOf(o)
    const pcts = Object.fromEntries(Object.keys(lim).map((k) => [k, use[k] / lim[k]]))
    return { ...o, lim, use, worst: Math.max(...Object.values(pcts)), warn: Object.keys(pcts).filter((k) => pcts[k] >= 0.8) }
  }).sort((a, b) => b.worst - a.worst)
  const near = rows.filter((r) => r.worst >= 0.8)
  const over = rows.filter((r) => r.worst >= 1)
  const list = show === 'near' ? near : rows
  return (
    <>
      <PageHeader title="Usage vs limits" subtitle="This cycle, 1–30 November. Sorted by the resource closest to its limit." />
      <KpiRow items={[{ label: 'At or over a limit', value: over.length }, { label: 'Above 80% of a limit', value: near.length }, { label: 'With overrides', value: new Set(overrides.map((o) => o.org)).size }, { label: 'Days left in cycle', value: 13 }]} />
      <div className="row between wrap" style={{ margin: '14px 0 12px' }}>
        <Segmented value={show} onChange={setShow} items={[{ id: 'all', label: 'All organizations' }, { id: 'near', label: 'Near or over' }]} />
        <span className="small muted">Owners are emailed at 80% and 100%</span>
      </div>
      <Panel pad={false}>
        {list.length === 0 ? <Empty title="No organizations near a limit" /> : (
          <Table rows={list} columns={[
            { key: 'name', label: 'Organization', render: (o) => <Link to={`/orgs/all?org=${o.id}`}><OrgName org={o} sub={o.warn.length ? <span className="adm-limits-warn"><AlertTriangle size={12} />{o.warn.map((k) => LIMIT_LABELS[k]).join(', ')}</span> : (o.status === 'trial' ? 'Trial limits' : 'Within limits')} /></Link> },
            { key: 'seats', label: 'Seats', width: 150, render: (o) => <Meter compact used={o.use.seats} limit={o.lim.seats} /> },
            { key: 'chats', label: 'Chats', width: 170, render: (o) => <Meter compact used={o.use.chats} limit={o.lim.chats} /> },
            { key: 'ai', label: 'AI actions', width: 170, render: (o) => <Meter compact used={o.use.ai} limit={o.lim.ai} /> },
            { key: 'storage', label: 'Storage', width: 180, render: (o) => <Meter compact used={o.use.storage} limit={o.lim.storage} unit=" GB" /> },
            { key: 'x', label: '', align: 'right', render: (o) => o.warn.length > 0 && <Link className="btn sm" to="/limits/overrides">Override</Link> },
          ]} />
        )}
      </Panel>
    </>
  )
}

export default function Page({ page }) {
  if (page === 'overrides') return <Overrides />
  if (page === 'usage') return <Usage />
  return <Defaults />
}
