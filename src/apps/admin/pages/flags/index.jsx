import './flags.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, Power, X, FlaskConical, MessageSquare, Check, Hourglass, CalendarClock } from 'lucide-react'
import { PageHeader, Button, Chip, Input, Table, KpiRow, Panel, Field, Drawer, Empty, Menu, MenuItem, Segmented, Textarea, Avatar, Tabs, cx } from '../../../../components/ui'
import { OrgName, ConfirmModal, useOrgs, initials, SelectV } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import {
  MODULES, useFlags, saveFlag, useModules, setModule, findOrg, logAudit, useAuditLog, FLAG_HISTORY, useFlagSchedule, cancelFlagSchedule,
  restoreFlagSchedule, applyFlagRollout, useApprovals, requestApproval,
} from '../../store'
import { createStore, useStore } from '../../../../pages/settings/toast'

const orgById = (id) => findOrg(id)

/* ---------- data ---------- */
const BETAS0 = [
  { id: 'b1', name: 'AI agent v2', flag: 'ai-agent-v2', desc: 'Early access to multi-step AI agent actions with approvals.', cap: 12, orgs: ['acme', 'daraz-mart', 'hoshi', 'rossi', 'shikho'], waitlist: ['kite', 'carter'], feedback: 18, status: 'Open', since: '1 Oct' },
  { id: 'b2', name: 'Co-browsing', flag: 'co-browse', desc: 'Live co-browsing from chat. Needs the widget 4.2 snippet.', cap: 5, orgs: ['acme', 'rossi'], waitlist: ['hoshi'], feedback: 7, status: 'Open', since: '20 Oct' },
  { id: 'b3', name: 'Shift swaps in mobile app', flag: null, desc: 'Request and approve shift swaps from EzyDesk for iOS and Android.', cap: 8, orgs: ['daraz-mart', 'shikho', 'hoshi', 'acme', 'rossi', 'northwind', 'kite', 'carter'], waitlist: [], feedback: 31, status: 'Full', since: '5 Sep' },
  { id: 'b4', name: 'Voice channel (Twilio)', flag: null, desc: 'Inbound calls in the inbox with recordings and transcripts.', cap: 6, orgs: [], waitlist: ['acme', 'hoshi', 'daraz-mart'], feedback: 0, status: 'Starts 1 Dec', since: '—' },
]

const stateOf = (f) => f.killed ? { label: 'Killed', tone: 'bad' } : f.rollout === 100 ? { label: 'On for everyone', tone: 'ok' } : f.rollout === 0 && f.include.length === 0 ? { label: 'Off', tone: undefined } : f.rollout === 0 ? { label: 'Targeted only', tone: 'info' } : { label: `Rolling out ${f.rollout}%`, tone: 'acc' }

const betasStore = createStore(null)

const WHEN = ['now', 'Wed 18 Nov 09:00', 'Thu 19 Nov 09:00', 'Mon 23 Nov 09:00', 'Tue 1 Dec 09:00']
/** Change history: this session's audit rows for the flag, then earlier changes. */
function useFlagHistory(key) {
  const live = useAuditLog().filter((a) => a.action === 'Flag changed' && a.target === key)
    .map((a) => ({ when: `Today ${a.t}`, by: a.actor, reason: a.reason, before: a.before, after: a.after, detail: a.detail }))
  return [...live, ...FLAG_HISTORY.filter((h) => h.key === key)]
}

function FlagDrawer({ f, onClose, onSave }) {
  const [orgs] = useOrgs()
  const [d, setD] = useState(f)
  const [tab, setTab] = useState('targeting')
  const [when, setWhen] = useState('now')
  const [kill, setKill] = useState(false)
  const [restore, setRestore] = useState(false)
  const [ask, setAsk] = useState(false)
  const history = useFlagHistory(f.key)
  const schedule = useFlagSchedule().filter((x) => x.key === f.key)
  const approvals = useApprovals()
  const pending = approvals.find((a) => a.ref === `flag:${f.key}` && a.status === 'pending')
  const dirty = JSON.stringify(d) !== JSON.stringify(f)
  const rolloutChanged = d.rollout !== f.rollout
  const add = (list, id) => setD((x) => ({ ...x, [list]: [...x[list], id], [list === 'include' ? 'exclude' : 'include']: x[list === 'include' ? 'exclude' : 'include'].filter((y) => y !== id) }))
  const remove = (list, id) => setD((x) => ({ ...x, [list]: x[list].filter((y) => y !== id) }))
  const targetList = (list, title, hint) => (
    <Field label={title} hint={hint}>
      <div className="adm-flags-tags">
        {d[list].map((id) => <span key={id} className="adm-flags-tag"><span className="adm-org-logo sm">{initials(orgById(id).name)}</span>{orgById(id).name}<button aria-label={`Remove ${orgById(id).name}`} onClick={() => remove(list, id)}><X /></button></span>)}
        <Menu width={220} trigger={<Button size="sm" variant="ghost" icon={Plus}>Add organization</Button>}>
          {orgs.filter((o) => !d[list].includes(o.id)).map((o) => <MenuItem key={o.id} onClick={() => add(list, o.id)}>{o.name}</MenuItem>)}
        </Menu>
      </div>
    </Field>
  )
  const saveTargeting = (reason) => onSave({ ...d, rollout: f.rollout }, `${d.name} targeting saved`, reason)
  return (
    <Drawer open onClose={onClose} title={d.name}
      footer={tab === 'targeting' ? <>
        {d.killed ? <Button icon={Power} onClick={() => setRestore(true)} className="adm-flags-left">Restore flag</Button>
          : <Button variant="danger" icon={Power} onClick={() => setKill(true)} className="adm-flags-left">Turn off everywhere</Button>}
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" disabled={!dirty || (rolloutChanged && !!pending)} onClick={() => (rolloutChanged ? setAsk(true) : saveTargeting())}>{rolloutChanged ? 'Request approval' : 'Save changes'}</Button>
      </> : <Button onClick={onClose}>Close</Button>}>
      <div className="stack" style={{ gap: 16 }}>
        <div><code className="mono small">{d.key}</code><div className="small muted" style={{ marginTop: 4 }}>{d.desc}</div></div>
        <Tabs value={tab} onChange={setTab} items={[{ id: 'targeting', label: 'Targeting' }, { id: 'history', label: 'History' }]} />
        {tab === 'targeting' && (<>
          {d.killed && <div className="adm-flags-killed small"><Power size={14} />Kill switch is on. The feature is off for every organization, including targeted ones.</div>}
          {pending && <div className="vela-alert vela-alert--info small"><Hourglass size={16} aria-hidden="true" /><span>{pending.by} asked to change the rollout: {pending.changes[0]}. <Link to="/staff/approvals">Waiting for approval</Link></span></div>}
          <Field label={`Percentage rollout · ${d.rollout}% of organizations`} hint="Organizations are bucketed by ID, so the same ones stay in as the percentage grows. Percentage changes in production need a second person to approve.">
            <div className="row">
              <input type="range" min="0" max="100" step="5" value={d.rollout} onChange={(e) => setD({ ...d, rollout: Number(e.target.value) })} className="adm-flags-range" aria-label="Rollout percentage" disabled={d.killed} />
              <Segmented value={String(d.rollout)} onChange={(v) => setD({ ...d, rollout: Number(v) })} items={['0', '10', '50', '100'].map((v) => ({ id: v, label: `${v}%` }))} />
            </div>
          </Field>
          {rolloutChanged && <Field label="Apply"><SelectV value={when} onChange={setWhen} options={WHEN.map((w) => ({ value: w, label: w === 'now' ? 'As soon as it is approved' : `Scheduled: ${w}` }))} /></Field>}
          {targetList('include', 'Always on for', 'On for these organizations regardless of the percentage. Saved at once and logged.')}
          {targetList('exclude', 'Always off for', 'Off for these organizations regardless of the percentage.')}
          {schedule.length > 0 && (
            <Field label="Scheduled changes">
              <ul className="adm-flags-sched">
                {schedule.map((x) => (
                  <li key={x.id}><CalendarClock size={14} aria-hidden="true" /><span className="grow">{x.rollout}% on {x.when} · by {x.by}{x.approvedBy ? `, approved by ${x.approvedBy}` : ''}</span>
                    <Button size="sm" variant="ghost" onClick={() => { const row = cancelFlagSchedule(x.id); toastUndo('Scheduled change cancelled', () => restoreFlagSchedule(row)) }}>Cancel</Button></li>
                ))}
              </ul>
            </Field>
          )}
          <div className="small muted">Owner {d.owner} · last changed {d.updated} · {d.env}</div>
        </>)}
        {tab === 'history' && (history.length === 0 ? <Empty title="No changes yet">Changes to this flag show here.</Empty> : (
          <ul className="adm-flags-history">
            {history.map((h, i) => {
              const keys = [...new Set([...Object.keys(h.before ?? {}), ...Object.keys(h.after ?? {})])]
              return (
                <li key={i}>
                  <div className="row small"><Avatar name={h.by} size={20} /><b className="strong">{h.by}</b><span className="muted">· {h.when}</span></div>
                  {keys.length > 0 && <table className="adm-flags-diff"><tbody>{keys.map((k) => <tr key={k}><td className="mono">{k}</td><td className="adm-flags-before">{h.before?.[k] ?? '–'}</td><td aria-hidden="true">→</td><td className="adm-flags-after">{h.after?.[k] ?? '–'}</td></tr>)}</tbody></table>}
                  {(h.reason || h.detail || h.approvedBy) && <div className="xs muted">{[h.reason, h.detail, h.approvedBy && `Approved by ${h.approvedBy}`].filter(Boolean).join(' · ')}</div>}
                </li>
              )
            })}
          </ul>
        ))}
      </div>
      <ConfirmModal open={kill} onClose={() => setKill(false)} danger title={`Kill ${d.name}`} confirmLabel="Turn off everywhere"
        body={<>Turns <b>{d.key}</b> off for every organization within about 30 seconds. No approval is needed for the kill switch. Rollout and targeting are kept so you can restore it.</>}
        reasonPlaceholder="For example: incident INC-212, error rate up after rollout"
        onConfirm={(reason) => { const next = { ...f, killed: true }; setKill(false); onSave(next, `${d.name} turned off for all organizations`, reason) }} />
      <ConfirmModal open={restore} onClose={() => setRestore(false)} title={`Restore ${d.name}`} confirmLabel="Restore flag"
        body={<>Turns <b>{d.key}</b> back on with its rollout of {f.rollout}% and its targeting.</>}
        onConfirm={(reason) => { setRestore(false); onSave({ ...f, killed: false }, `${d.name} restored to ${f.rollout}%`, reason) }} />
      <ConfirmModal open={ask} onClose={() => setAsk(false)} title={`Request approval for ${d.name}`} confirmLabel="Request approval"
        body={<>Rollout {f.rollout}% → <b>{d.rollout}%</b>{when === 'now' ? ', applied when approved' : `, scheduled for ${when}`}.{d.rollout === 100 && ' Every organization gets the feature, except the ones on its always-off list.'} {JSON.stringify(d.include) !== JSON.stringify(f.include) || JSON.stringify(d.exclude) !== JSON.stringify(f.exclude) ? 'Targeting changes are saved now.' : ''}</>}
        onConfirm={(reason) => {
          const targetingChanged = JSON.stringify(d.include) !== JSON.stringify(f.include) || JSON.stringify(d.exclude) !== JSON.stringify(f.exclude)
          if (targetingChanged) saveFlag({ ...d, rollout: f.rollout }, reason)
          const rollout = d.rollout; const at = when
          requestApproval({ kind: 'flag', title: `${f.key} rollout ${f.rollout}% → ${rollout}%`, ref: `flag:${f.key}`, reason,
            changes: [`Rollout ${f.rollout}% → ${rollout}%, ${at === 'now' ? 'applied now' : `scheduled for ${at}`}`],
            apply: (approver, req) => applyFlagRollout(f.key, rollout, at, reason, approver, req.by) })
          setAsk(false); onClose(); toast(`${d.name}: rollout change sent for approval`)
        }} />
    </Drawer>
  )
}

function Flags() {
  const flags = useFlags()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const save = (f, msg, reason) => { saveFlag(f, reason); toast(msg) }
  const schedule = useFlagSchedule()
  const rows = flags.filter((f) => !q || `${f.key} ${f.name}`.toLowerCase().includes(q.toLowerCase()))
  const cur = open && flags.find((f) => f.key === open)
  return (
    <>
      <PageHeader title="Flags & rollouts" subtitle="Release features gradually, target organizations and turn things off fast. Percentage changes need a second person; the kill switch never does. Engineers add new flags in code." />
      <KpiRow items={[{ label: 'Flags', value: flags.length }, { label: 'Rolling out', value: flags.filter((f) => !f.killed && f.rollout > 0 && f.rollout < 100).length }, { label: 'On for everyone', value: flags.filter((f) => !f.killed && f.rollout === 100).length }, { label: 'Killed', value: flags.filter((f) => f.killed).length }]} />
      <div className="adm-flags-toolbar"><Input icon={Search} placeholder="Search flags" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search flags" /></div>
      <Panel pad={false}>
        {rows.length === 0 ? <Empty icon={Search} title="No flags match" /> : (
          <Table rows={rows.map((f) => ({ ...f, id: f.key }))} onRowClick={(f) => setOpen(f.key)} columns={[
            { key: 'name', label: 'Flag', render: (f) => <span><b>{f.name}</b><div className="xs muted mono">{f.key}</div></span> },
            { key: 'state', label: 'State', render: (f) => <Chip tone={stateOf(f).tone}>{stateOf(f).label}</Chip> },
            { key: 'rollout', label: 'Rollout', width: 150, render: (f) => <div className="row"><div className="progress adm-flags-grow"><span style={{ width: `${f.killed ? 0 : f.rollout}%` }} /></div><span className="small ez-mono adm-flags-pct">{f.killed ? '0' : f.rollout}%</span></div> },
            { key: 'target', label: 'Targeting', render: (f) => <span className="small muted">{f.include.length ? `+${f.include.length} on` : ''}{f.include.length && f.exclude.length ? ' · ' : ''}{f.exclude.length ? `${f.exclude.length} off` : ''}{!f.include.length && !f.exclude.length && 'None'}</span> },
            { key: 'owner', label: 'Owner', render: (f) => <span className="row"><Avatar name={f.owner} size={20} /><span className="small">{f.owner}</span></span> },
            { key: 'updated', label: 'Changed', render: (f) => <span className="small muted">{f.updated}{schedule.some((x) => x.key === f.key) && <> · <CalendarClock size={12} aria-label="Change scheduled" /></>}</span> },
          ]} />
        )}
      </Panel>
      {cur && <FlagDrawer key={cur.key + cur.killed + cur.updated} f={cur} onClose={() => setOpen(null)} onSave={save} />}
    </>
  )
}

function Betas() {
  const [orgs] = useOrgs()
  const [stored, setStored] = useStore(betasStore)
  const betas = stored ?? BETAS0
  const setBetas = (fn) => setStored((cur) => fn(cur ?? BETAS0))
  const [fb, setFb] = useState(null)
  const [draft, setDraft] = useState('')
  const enroll = (b, id) => { setBetas((list) => list.map((x) => (x.id === b.id ? { ...x, orgs: [...x.orgs, id], waitlist: x.waitlist.filter((w) => w !== id) } : x))); logAudit({ action: 'Beta enrollment', org: id, target: b.name, after: { enrolled: 'yes' } }); toast(`${orgById(id).name} enrolled in ${b.name}. The owner gets an email.`) }
  const unenroll = (b, id) => {
    const wasWait = b.waitlist.includes(id)
    setBetas((list) => list.map((x) => (x.id === b.id ? { ...x, orgs: x.orgs.filter((o) => o !== id) } : x)))
    logAudit({ action: 'Beta enrollment', org: id, target: b.name, after: { enrolled: 'no' } })
    toastUndo(`${orgById(id).name} removed from ${b.name}`, () => setBetas((list) => list.map((x) => (x.id === b.id ? { ...x, orgs: [...x.orgs, id], waitlist: wasWait ? x.waitlist : x.waitlist } : x))))
  }
  return (
    <>
      <PageHeader title="Beta programs" subtitle="Organizations testing features before general release" />
      <div className="adm-flags-betas">
        {betas.map((b) => {
          const full = b.orgs.length >= b.cap
          return (
            <Panel key={b.id} pad={false}>
              <div className="adm-flags-beta">
                <div className="row between" style={{ alignItems: 'flex-start' }}>
                  <div className="row" style={{ alignItems: 'flex-start' }}><span className="adm-flags-beta-ic"><FlaskConical /></span><div><b>{b.name}</b><div className="small muted">{b.desc}</div></div></div>
                  <Chip tone={full ? 'warn' : b.status === 'Open' ? 'ok' : 'info'}>{full ? 'Full' : b.status}</Chip>
                </div>
                <div className="row between small"><span className="muted">{b.orgs.length} of {b.cap} spots · since {b.since}</span>{b.flag && <Link to="/flags/flags" className="mono xs muted">{b.flag}</Link>}</div>
                <div className="progress"><span style={{ width: `${(b.orgs.length / b.cap) * 100}%` }} /></div>
                <div className="adm-flags-enrolled">
                  {b.orgs.length === 0 && <span className="small muted">No organizations enrolled yet.</span>}
                  {b.orgs.map((id) => <span key={id} className="adm-flags-tag"><span className="adm-org-logo sm">{initials(orgById(id).name)}</span>{orgById(id).name}<button aria-label={`Remove ${orgById(id).name}`} onClick={() => unenroll(b, id)}><X /></button></span>)}
                </div>
                {b.waitlist.length > 0 && (
                  <div className="small"><span className="muted">Waitlist: </span>{b.waitlist.map((id, i) => <span key={id}>{i > 0 && ', '}<button className="adm-flags-wl" disabled={full} onClick={() => enroll(b, id)}>{orgById(id).name}</button></span>)}</div>
                )}
                <div className="row">
                  <Menu width={220} trigger={<Button size="sm" icon={Plus} disabled={full}>Enroll organization</Button>}>
                    {orgs.filter((o) => !b.orgs.includes(o.id) && o.status !== 'suspended' && o.status !== 'deletion').map((o) => <MenuItem key={o.id} onClick={() => enroll(b, o.id)}>{o.name}</MenuItem>)}
                  </Menu>
                  <Button size="sm" variant="ghost" icon={MessageSquare} onClick={() => setFb(b)}>Read feedback ({b.feedback})</Button>
                </div>
              </div>
            </Panel>
          )
        })}
      </div>
      {fb && (
        <Drawer open onClose={() => setFb(null)} title={`${fb.name} · feedback`}>
          <div className="stack">
            {fb.feedback === 0 ? <Empty title="No feedback yet" /> : [
              ['acme', 'Lena Kraus', 'Approvals are great. Would like to approve refunds from the mobile app too.'],
              ['daraz-mart', 'Rakib Hasan', 'Order edits saved our agents a lot of time during 11.11. Bangla replies sometimes switch to English.'],
              ['hoshi', 'Kenji Mori', 'Please show which MCP tool the agent used in the conversation timeline.'],
            ].filter(([o]) => fb.orgs.includes(o)).map(([o, who, text]) => (
              <div key={o} className="panel adm-flags-fb"><div className="row xs muted adm-flags-fb-head"><Avatar name={who} size={18} /><b className="strong">{who}</b>· {orgById(o).name}</div><div className="small">{text}</div></div>
            ))}
            <Field label="Email an update to the owners of enrolled organizations"><Textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Thanks for the feedback. In the next update…" /></Field>
            <div><Button size="sm" variant="primary" disabled={!draft.trim() || fb.orgs.length === 0} onClick={() => { toast(`Update emailed to ${fb.orgs.length} owners`); setDraft(''); setFb(null) }}>Send update</Button></div>
          </div>
        </Drawer>
      )}
    </>
  )
}

function Modules() {
  const [orgs] = useOrgs()
  const m = useModules()
  const [q, setQ] = useState('')
  const toggle = (o, mod) => { const v = !m[o.id][mod]; setModule(o.id, mod, v); toastUndo(`${mod} turned ${v ? 'on' : 'off'} for ${o.name}`, () => setModule(o.id, mod, !v)) }
  const list = orgs.filter((o) => !q || o.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHeader title="Modules per organization" subtitle="Turn product areas on or off for an organization. Off hides the area and its settings for every member." />
      <div className="adm-flags-toolbar"><Input icon={Search} placeholder="Filter organizations" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter organizations" /></div>
      <Panel pad={false}>
        <div className="adm-flags-matrix-wrap">
          <table className="adm-flags-matrix">
            <thead><tr><th className="adm-flags-sticky">Organization</th>{MODULES.map((x) => <th key={x}><span>{x}</span></th>)}</tr></thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id}>
                  <th className="adm-flags-sticky" scope="row"><OrgName org={o} sub={`${MODULES.filter((x) => m[o.id][x]).length} of ${MODULES.length} on`} size="sm" /></th>
                  {MODULES.map((x) => (
                    <td key={x}>
                      <button className={cx('adm-flags-cell', m[o.id][x] && 'on')} role="switch" aria-checked={m[o.id][x]} aria-label={`${x} for ${o.name}`} onClick={() => toggle(o, x)} disabled={o.status === 'deletion'}>
                        {m[o.id][x] && <Check />}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {list.length === 0 && <Empty title="No organizations match">Try another name.</Empty>}
      <p className="small muted adm-flags-foot">Changes take effect on the next page load for the organization's members. The same switches are on each organization's page, and every change goes to the audit log.</p>
    </>
  )
}

export default function Page({ page }) {
  if (page === 'betas') return <Betas />
  if (page === 'modules') return <Modules />
  return <Flags />
}
