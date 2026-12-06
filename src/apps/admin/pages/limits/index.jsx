import './limits.css'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Trash2, AlertTriangle, Users, Package, RadioTower, MessagesSquare, Sparkles, HardDrive, Zap, Hourglass } from 'lucide-react'
import { PageHeader, Button, Chip, Input, Select, Table, KpiRow, Panel, Field, Segmented, Empty, Avatar } from '../../../../components/ui'
import { OrgName, OrgLink, ConfirmModal, Meter, fmt, useOrgs, SelectV } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import {
  LIMIT_LABELS, LIMIT_UNITS, PLANS, money, useLimits, limitsOf, baseLimitsOf, usageOf, addOverride, removeOverride, restoreOverride, savePlanLimits, planLimitChanges,
  findOrg, useSubs, useApprovals, requestApproval, creditsOf, useCreditGrants,
} from '../../store'

const RES = [
  { k: 'seats', icon: Users, hint: 'People who can sign in. Owners count as a seat.', trial: 5, at: 'Invites are blocked' },
  { k: 'products', icon: Package, hint: 'Separate brands or apps with their own widget and help center.', trial: 1, at: 'Cannot add products' },
  { k: 'channels', icon: RadioTower, hint: 'Connected inboxes: chat widget, email, social and messaging numbers.', trial: 3, at: 'Cannot connect channels' },
  { k: 'chats', icon: MessagesSquare, hint: 'New conversations started per calendar month.', trial: 1000, at: 'New chats queue with a banner; replies keep working' },
  { k: 'ai', icon: Sparkles, hint: 'AI credits included each month. One credit is one AI action: a draft, a summary, an agent step. Not used when the org has its own API key.', trial: 300, at: 'Built-in AI pauses until credits are added; AI agents hand over to people' },
  { k: 'storage', icon: HardDrive, hint: 'Files, attachments, recordings and exports.', trial: 5, at: 'Uploads are blocked' },
  { k: 'api', icon: Zap, hint: 'Public API and webhook replay requests per minute, per organization.', trial: 120, at: 'Requests get HTTP 429' },
]
const unit = (k) => LIMIT_UNITS[k] ?? ''

function Defaults() {
  const limits = useLimits()
  const subs = useSubs()
  const approvals = useApprovals()
  const [plans, setPlans] = useState(() => JSON.parse(JSON.stringify(limits.plans)))
  const [trial, setTrial] = useState({ ...limits.trial })
  const [confirm, setConfirm] = useState(false)
  const changes = planLimitChanges(limits.plans, limits.trial, plans, trial)
  const dirty = changes.length > 0
  const pending = approvals.find((a) => a.kind === 'plan-limits' && a.status === 'pending')
  const reset = () => { setPlans(JSON.parse(JSON.stringify(limits.plans))); setTrial({ ...limits.trial }) }
  const onPlan = (pid) => Object.values(subs).filter((s) => s.plan === pid && s.status !== 'trialing' && s.status !== 'canceled').length
  const cell = (val, onChange, label) => <div className="adm-limits-num"><Input type="number" min="0" value={val} onChange={(e) => onChange(e.target.value)} aria-label={label} /></div>
  return (
    <>
      <PageHeader title="Plan limits" subtitle="What each plan includes. Organizations get their plan's limits plus any override; trials use the trial column. AI credits per month is the monthly allowance included in the plan."
        actions={<>{dirty && <Button variant="ghost" onClick={reset}>Discard changes</Button>}<Button variant="primary" disabled={!dirty || !!pending} onClick={() => setConfirm(true)}>Request approval</Button></>} />
      {pending && <div className="vela-alert vela-alert--info adm-limits-alert"><Hourglass aria-hidden="true" /><span>A change by {pending.by} is waiting for a second approver. <Link to="/staff/approvals">Open approvals</Link></span></div>}
      <Panel pad={false}>
        <div className="ez-table-scroll">
          <table className="ez-table adm-limits-table">
            <thead><tr><th>Resource</th>{PLANS.map((p) => <th key={p.id} className="ez-num">{p.name}</th>)}<th className="ez-num">Trial</th><th>At the limit</th></tr></thead>
            <tbody>
              <tr className="adm-limits-price">
                <td><b>Price</b><div className="xs muted">Monthly, or yearly for 10 months' price. Set in Stripe.</div></td>
                {PLANS.map((p) => <td key={p.id} className="ez-num"><span className="ez-mono">{money(p.monthly)}</span><div className="xs muted">{onPlan(p.id)} demo orgs</div></td>)}
                <td className="ez-num"><span className="ez-mono">Free</span><div className="xs muted">14 days</div></td>
                <td />
              </tr>
              {RES.map((r) => {
                const I = r.icon
                return (
                  <tr key={r.k}>
                    <td><div className="row" style={{ alignItems: 'flex-start' }}><span className="adm-limits-ic"><I /></span><span><b>{LIMIT_LABELS[r.k]}{unit(r.k) && ' (GB)'}</b><div className="xs muted">{r.hint}</div></span></div></td>
                    {PLANS.map((p) => <td key={p.id}>{cell(plans[p.id][r.k], (v) => setPlans((x) => ({ ...x, [p.id]: { ...x[p.id], [r.k]: v } })), `${LIMIT_LABELS[r.k]} on ${p.name}`)}</td>)}
                    <td>{cell(trial[r.k], (v) => setTrial((x) => ({ ...x, [r.k]: v })), `${LIMIT_LABELS[r.k]} in trial`)}</td>
                    <td className="small muted">{r.at}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <p className="small muted adm-limits-foot">Owners get an email at 80% and 100% of each limit. Plan limit changes need a second staff member to approve. Organizations with an override keep their override value for that resource.</p>
      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} title="Request approval for plan limits" confirmLabel="Request approval"
        body={<>These changes apply to every organization on the plan once another staff member approves them:<ul className="adm-limits-changes">{changes.map((c) => <li key={c}>{c}</li>)}</ul></>}
        onConfirm={(reason) => {
          const nextPlans = plans; const nextTrial = trial
          requestApproval({ kind: 'plan-limits', title: 'Change plan limits', reason, changes,
            apply: (approver) => savePlanLimits(nextPlans, nextTrial, reason, approver) })
          setConfirm(false); toast('Plan limits sent for approval')
        }} />
    </>
  )
}

function Overrides() {
  const [orgs] = useOrgs()
  const limits = useLimits()
  const [params, setParams] = useSearchParams()
  const preOrg = params.get('org')
  const list = preOrg ? limits.overrides.filter((r) => r.org === preOrg) : limits.overrides
  const [adding, setAdding] = useState(() => params.get('add') === '1')
  const blank = { org: preOrg ?? 'acme', res: params.get('res') && params.get('res') !== 'ai' ? params.get('res') : 'seats', value: '', expires: '31 Dec 2026' }
  const [form, setForm] = useState(blank)
  const [removing, setRemoving] = useState(null)
  const curOf = (f) => limitsOf(findOrg(f.org), limits)[f.res]
  return (
    <>
      <PageHeader title="Org overrides" subtitle="Limits raised or lowered for one organization, with an expiry. Changes from an organization's page show here too. For more AI, grant AI credits from the organization's page."
        actions={<Button variant="primary" icon={Plus} onClick={() => { setForm(blank); setAdding(true) }}>Add override</Button>} />
      {preOrg && <div className="row adm-limits-filter"><span className="small">Showing overrides for</span><OrgLink id={preOrg} /><Button size="sm" variant="ghost" onClick={() => setParams({})}>Show all organizations</Button></div>}
      <Panel pad={false}>
        {list.length === 0 ? <Empty title="No overrides">{preOrg ? 'This organization uses the default limits.' : 'Every organization uses the default limits.'}</Empty> : (
          <Table rows={list} columns={[
            { key: 'org', label: 'Organization', render: (r) => <OrgLink id={r.org} /> },
            { key: 'res', label: 'Resource', render: (r) => LIMIT_LABELS[r.res] },
            { key: 'def', label: 'Plan limit', align: 'right', render: (r) => <span className="muted ez-mono">{fmt(baseLimitsOf(findOrg(r.org), limits)[r.res])}{unit(r.res)}</span> },
            { key: 'value', label: 'Override', align: 'right', render: (r) => <b className="ez-mono">{fmt(r.value)}{unit(r.res)}</b> },
            { key: 'expires', label: 'Expires', render: (r) => r.soon ? <Chip tone="warn">{r.expires}</Chip> : r.expires === 'Never' ? <span className="muted">Never</span> : r.expires },
            { key: 'by', label: 'Set by', render: (r) => <span className="row"><Avatar name={r.by} size={20} /><span className="small">{r.by}</span></span> },
            { key: 'reason', label: 'Reason', render: (r) => <span className="small muted">{r.reason}</span> },
            { key: 'x', label: '', align: 'right', render: (r) => <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove override" onClick={() => setRemoving(r)} /> },
          ]} />
        )}
      </Panel>
      <ConfirmModal open={adding} onClose={() => { setAdding(false); if (params.get('add')) setParams(preOrg ? { org: preOrg } : {}) }} title="Add limit override" confirmLabel="Add override" disabled={!form.value}
        body={limits.overrides.some((r) => r.org === form.org && r.res === form.res) ? 'This replaces the existing override for this resource.' : undefined}
        onConfirm={(reason) => {
          addOverride({ ...form, reason }); setAdding(false)
          toast(`${LIMIT_LABELS[form.res]} for ${findOrg(form.org).name} set to ${fmt(form.value)}${unit(form.res)} until ${form.expires}`)
          if (params.get('add')) setParams(preOrg ? { org: preOrg } : {})
        }}>
        <div className="grid g2">
          <Field label="Organization">
            <SelectV value={form.org} onChange={(v) => setForm({ ...form, org: v })} options={orgs.map((o) => ({ value: o.id, label: o.name }))} />
          </Field>
          <Field label="Resource">
            <SelectV value={form.res} onChange={(v) => setForm({ ...form, res: v })} options={RES.filter((r) => r.k !== 'ai').map((r) => ({ value: r.k, label: LIMIT_LABELS[r.k] }))} />
          </Field>
          <Field label={`New limit${unit(form.res) ? ' (GB)' : ''}`} hint={`Now ${fmt(curOf(form))}${unit(form.res)}`}><Input type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></Field>
          <Field label="Expires"><Select value={form.expires} onChange={(e) => setForm({ ...form, expires: e.target.value })} options={['30 Nov 2026', '31 Dec 2026', '31 Jan 2027', '31 Mar 2027', 'Never']} /></Field>
        </div>
      </ConfirmModal>
      <ConfirmModal open={!!removing} onClose={() => setRemoving(null)} title="Remove override" confirmLabel="Remove override"
        body={removing && <>{findOrg(removing.org).name} goes back to its plan's {LIMIT_LABELS[removing.res].toLowerCase()} limit of <b>{fmt(baseLimitsOf(findOrg(removing.org), limits)[removing.res])}{unit(removing.res)}</b>.</>}
        onConfirm={(reason) => { const row = removeOverride(removing.id, reason); toastUndo(`Override removed for ${findOrg(removing.org).name}`, () => restoreOverride(row)); setRemoving(null) }} />
    </>
  )
}

function Usage() {
  const navigate = useNavigate()
  const [orgs] = useOrgs()
  const limits = useLimits()
  const grants = useCreditGrants()
  const [show, setShow] = useState('all')
  const rows = orgs.filter((o) => o.status !== 'deletion').map((o) => {
    const cr = creditsOf(o, limits, grants)
    const lim = { ...limitsOf(o, limits), ai: cr.included + cr.added }; const use = { ...usageOf(o), ai: cr.used }
    const pcts = Object.fromEntries(Object.keys(lim).filter((k) => !(k === 'ai' && cr.ownKey)).map((k) => [k, use[k] / lim[k]]))
    return { ...o, lim, use, cr, worst: Math.max(...Object.values(pcts)), warn: Object.keys(pcts).filter((k) => pcts[k] >= 0.8) }
  }).sort((a, b) => b.worst - a.worst)
  const near = rows.filter((r) => r.worst >= 0.8)
  const over = rows.filter((r) => r.worst >= 1)
  const list = show === 'near' ? near : rows
  return (
    <>
      <PageHeader title="Usage vs limits" subtitle="This cycle, 1–30 November. Sorted by the resource closest to its limit." />
      <KpiRow items={[{ label: 'At or over a limit', value: over.length }, { label: 'Above 80% of a limit', value: near.length }, { label: 'With overrides', value: new Set(limits.overrides.map((o) => o.org)).size }, { label: 'Days left in cycle', value: 13 }]} />
      <div className="row between wrap adm-limits-bar">
        <Segmented value={show} onChange={setShow} items={[{ id: 'all', label: 'All organizations' }, { id: 'near', label: 'Near or over' }]} />
        <span className="small muted">Owners are emailed at 80% and 100%</span>
      </div>
      <Panel pad={false}>
        {list.length === 0 ? <Empty title="No organizations near a limit" /> : (
          <Table rows={list} columns={[
            { key: 'name', label: 'Organization', render: (o) => <OrgLink id={o.id} sub={o.warn.length ? <span className="adm-limits-warn"><AlertTriangle size={12} />{o.warn.map((k) => LIMIT_LABELS[k]).join(', ')}</span> : (o.status === 'trial' ? 'Trial limits' : 'Within limits')} size={undefined} /> },
            { key: 'seats', label: 'Seats', width: 150, render: (o) => <Meter compact used={o.use.seats} limit={o.lim.seats} /> },
            { key: 'chats', label: 'Chats', width: 170, render: (o) => <Meter compact used={o.use.chats} limit={o.lim.chats} /> },
            { key: 'ai', label: 'AI credits', width: 170, render: (o) => (o.cr.ownKey ? <span className="small muted">Own {o.cr.provider} key</span> : <Meter compact used={o.use.ai} limit={o.lim.ai} />) },
            { key: 'storage', label: 'Storage', width: 180, render: (o) => <Meter compact used={o.use.storage} limit={o.lim.storage} unit=" GB" /> },
            { key: 'x', label: '', align: 'right', render: (o) => o.warn.length > 0 && (o.warn[0] === 'ai'
              ? <Button size="sm" variant="ghost" onClick={() => navigate(`/orgs/all?org=${o.id}&tab=billing`)}>Grant credits</Button>
              : <Button size="sm" variant="ghost" onClick={() => navigate(`/limits/overrides?org=${o.id}&res=${o.warn[0]}&add=1`)}>Add override</Button>) },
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
