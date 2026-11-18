import './flags.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, Power, X, FlaskConical, MessageSquare, Check } from 'lucide-react'
import { PageHeader, Button, Chip, Input, Table, KpiRow, Panel, Field, Drawer, Empty, Menu, MenuItem, Segmented, Textarea, Avatar, cx } from '../../../../components/ui'
import { STAFF_ME, orgById } from '../../data'
import { OrgName, ConfirmModal, useOrgs, initials } from '../../admin-kit'
import { toast } from '../../Shell'
import { MODULES, modulesOf } from '../orgs/org-data'

/* ---------- data ---------- */
const FLAGS0 = [
  { key: 'ai-agent-v2', name: 'AI agent v2', desc: 'Multi-step actions: refunds, order edits and bookings through MCP tools, with approval steps.', owner: 'Nadia Karim', rollout: 35, include: ['acme', 'daraz-mart', 'hoshi'], exclude: ['northwind'], killed: false, updated: '15 Nov', env: 'Production' },
  { key: 'wa-flows', name: 'WhatsApp Flows in chat', desc: 'Send WhatsApp Flows (forms, bookings) from the composer and read answers in the sidebar.', owner: 'Tom Becker', rollout: 10, include: ['daraz-mart', 'shikho'], exclude: [], killed: false, updated: '12 Nov', env: 'Production' },
  { key: 'new-composer', name: 'New reply composer', desc: 'Unified composer with snippets, AI rewrite and channel-aware formatting.', owner: 'Lina Haque', rollout: 100, include: [], exclude: [], killed: false, updated: '2 Nov', env: 'Production' },
  { key: 'co-browse', name: 'Co-browsing', desc: 'Agents view and point on the visitor page from a live chat, with visitor consent.', owner: 'Tom Becker', rollout: 0, include: ['acme', 'rossi'], exclude: [], killed: false, updated: '9 Nov', env: 'Production' },
  { key: 'voice-notes', name: 'Voice notes in inbox', desc: 'Record and send voice notes on WhatsApp, Messenger and Telegram, with transcripts.', owner: 'Lina Haque', rollout: 60, include: [], exclude: ['lopez'], killed: false, updated: '6 Nov', env: 'Production' },
  { key: 'meta-batch-webhooks', name: 'Batched Meta webhooks', desc: 'Process Messenger and Instagram webhooks in batches of 50. Rolled back during the 17 Nov delay.', owner: 'Farhan Hossain', rollout: 50, include: [], exclude: [], killed: true, updated: 'Today 10:58', env: 'Production' },
  { key: 'kb-ai-search', name: 'AI answers in help center search', desc: 'Show a cited AI answer above help center search results.', owner: 'Nadia Karim', rollout: 25, include: ['shikho'], exclude: [], killed: false, updated: '28 Oct', env: 'Production' },
]
const BETAS0 = [
  { id: 'b1', name: 'AI agent v2', flag: 'ai-agent-v2', desc: 'Early access to multi-step AI agent actions with approvals.', cap: 12, orgs: ['acme', 'daraz-mart', 'hoshi', 'rossi', 'shikho'], waitlist: ['kite', 'carter'], feedback: 18, status: 'Open', since: '1 Oct' },
  { id: 'b2', name: 'Co-browsing', flag: 'co-browse', desc: 'Live co-browsing from chat. Needs the widget 4.2 snippet.', cap: 5, orgs: ['acme', 'rossi'], waitlist: ['hoshi'], feedback: 7, status: 'Open', since: '20 Oct' },
  { id: 'b3', name: 'Shift swaps in mobile app', flag: null, desc: 'Request and approve shift swaps from EzyDesk for iOS and Android.', cap: 8, orgs: ['daraz-mart', 'shikho', 'hoshi', 'acme', 'rossi', 'northwind', 'kite', 'carter'], waitlist: [], feedback: 31, status: 'Full', since: '5 Sep' },
  { id: 'b4', name: 'Voice channel (Twilio)', flag: null, desc: 'Inbound calls in the inbox with recordings and transcripts.', cap: 6, orgs: [], waitlist: ['acme', 'hoshi', 'daraz-mart'], feedback: 0, status: 'Starts 1 Dec', since: '—' },
]

const stateOf = (f) => f.killed ? { label: 'Killed', tone: 'bad' } : f.rollout === 100 ? { label: 'On for everyone', tone: 'ok' } : f.rollout === 0 && f.include.length === 0 ? { label: 'Off', tone: undefined } : f.rollout === 0 ? { label: 'Targeted only', tone: 'info' } : { label: `Rolling out ${f.rollout}%`, tone: 'acc' }

let flagState = FLAGS0
function FlagDrawer({ f, onClose, onSave }) {
  const [orgs] = useOrgs()
  const [d, setD] = useState(f)
  const [kill, setKill] = useState(false)
  const dirty = JSON.stringify(d) !== JSON.stringify(f)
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
  return (
    <Drawer open onClose={onClose} title={d.name}
      footer={<>
        {d.killed ? <Button icon={Power} onClick={() => { const next = { ...d, killed: false }; setD(next); onSave(next, `${d.name} restored to ${d.rollout}%`) }} style={{ marginRight: 'auto' }}>Restore</Button>
          : <Button variant="danger" icon={Power} onClick={() => setKill(true)} style={{ marginRight: 'auto' }}>Kill switch</Button>}
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" disabled={!dirty} onClick={() => onSave(d, `${d.name} saved · ${stateOf(d).label.toLowerCase()}`)}>Save changes</Button>
      </>}>
      <div className="stack" style={{ gap: 16 }}>
        <div><code className="mono small">{d.key}</code><div className="small muted" style={{ marginTop: 4 }}>{d.desc}</div></div>
        {d.killed && <div className="adm-flags-killed small"><Power size={14} />Kill switch is on. The feature is off for every organization, including targeted ones.</div>}
        <Field label={`Percentage rollout · ${d.rollout}% of organizations`} hint="Organizations are bucketed by ID, so the same ones stay in as the percentage grows.">
          <div className="row">
            <input type="range" min="0" max="100" step="5" value={d.rollout} onChange={(e) => setD({ ...d, rollout: Number(e.target.value) })} className="adm-flags-range" aria-label="Rollout percentage" disabled={d.killed} />
            <Segmented value={String(d.rollout)} onChange={(v) => setD({ ...d, rollout: Number(v) })} items={['0', '10', '50', '100'].map((v) => ({ id: v, label: `${v}%` }))} />
          </div>
        </Field>
        {targetList('include', 'Always on for', 'On for these organizations regardless of the percentage.')}
        {targetList('exclude', 'Always off for', 'Off for these organizations regardless of the percentage.')}
        <div className="small muted">Owner {d.owner} · last changed {d.updated} · {d.env}</div>
      </div>
      <ConfirmModal open={kill} onClose={() => setKill(false)} danger title={`Kill ${d.name}`} confirmLabel="Turn off everywhere"
        body={<>Turns <b>{d.key}</b> off for every organization within about 30 seconds. Rollout and targeting are kept so you can restore it.</>}
        reasonPlaceholder="For example: incident INC-212, error rate up after rollout"
        onConfirm={() => { const next = { ...d, killed: true, updated: 'Just now' }; setD(next); setKill(false); onSave(next, `${d.name} killed for all organizations`, 'bad') }} />
    </Drawer>
  )
}

function Flags() {
  const [flags, setFlags] = useState(flagState)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const save = (f, msg, tone) => { const next = flags.map((x) => (x.key === f.key ? { ...f, updated: f.updated === 'Just now' ? f.updated : 'Just now' } : x)); flagState = next; setFlags(next); toast(msg, tone === 'bad' ? 'ok' : 'ok') }
  const rows = flags.filter((f) => !q || `${f.key} ${f.name}`.toLowerCase().includes(q.toLowerCase()))
  const cur = open && flags.find((f) => f.key === open)
  return (
    <>
      <PageHeader title="Flags & rollouts" subtitle="Release features gradually, target organizations and turn things off fast"
        actions={<Button variant="primary" icon={Plus} onClick={() => toast('New flags are created from code with the flags CLI, then appear here', 'info')}>New flag</Button>} />
      <KpiRow items={[{ label: 'Flags', value: flags.length }, { label: 'Rolling out', value: flags.filter((f) => !f.killed && f.rollout > 0 && f.rollout < 100).length }, { label: 'On for everyone', value: flags.filter((f) => !f.killed && f.rollout === 100).length }, { label: 'Killed', value: flags.filter((f) => f.killed).length }]} />
      <div className="adm-flags-toolbar"><Input icon={Search} placeholder="Search flags" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search flags" /></div>
      <Panel pad={false}>
        {rows.length === 0 ? <Empty icon={Search} title="No flags match" /> : (
          <Table rows={rows.map((f) => ({ ...f, id: f.key }))} onRowClick={(f) => setOpen(f.key)} columns={[
            { key: 'name', label: 'Flag', render: (f) => <span><b>{f.name}</b><div className="xs muted mono">{f.key}</div></span> },
            { key: 'state', label: 'State', render: (f) => <Chip tone={stateOf(f).tone}>{stateOf(f).label}</Chip> },
            { key: 'rollout', label: 'Rollout', width: 150, render: (f) => <div className="row"><div className="progress" style={{ flex: 1 }}><span style={{ width: `${f.killed ? 0 : f.rollout}%` }} /></div><span className="small" style={{ width: 34, textAlign: 'right' }}>{f.killed ? '0' : f.rollout}%</span></div> },
            { key: 'target', label: 'Targeting', render: (f) => <span className="small muted">{f.include.length ? `+${f.include.length} on` : ''}{f.include.length && f.exclude.length ? ' · ' : ''}{f.exclude.length ? `${f.exclude.length} off` : ''}{!f.include.length && !f.exclude.length && 'None'}</span> },
            { key: 'owner', label: 'Owner', render: (f) => <span className="row"><Avatar name={f.owner} size={20} /><span className="small">{f.owner}</span></span> },
            { key: 'updated', label: 'Changed', render: (f) => <span className="small muted">{f.updated}</span> },
          ]} />
        )}
      </Panel>
      {cur && <FlagDrawer key={cur.key + cur.killed} f={cur} onClose={() => setOpen(null)} onSave={save} />}
    </>
  )
}

function Betas() {
  const [orgs] = useOrgs()
  const [betas, setBetas] = useState(BETAS0)
  const [fb, setFb] = useState(null)
  const enroll = (b, id) => { setBetas((list) => list.map((x) => (x.id === b.id ? { ...x, orgs: [...x.orgs, id], waitlist: x.waitlist.filter((w) => w !== id) } : x))); toast(`${orgById(id).name} enrolled in ${b.name}. The owner gets an email.`) }
  const unenroll = (b, id) => { setBetas((list) => list.map((x) => (x.id === b.id ? { ...x, orgs: x.orgs.filter((o) => o !== id) } : x))); toast(`${orgById(id).name} removed from ${b.name}`) }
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
                  <Button size="sm" variant="ghost" icon={MessageSquare} onClick={() => setFb(b)}>Feedback · {b.feedback}</Button>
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
              <div key={o} className="panel" style={{ padding: 12 }}><div className="row xs muted" style={{ marginBottom: 4 }}><Avatar name={who} size={18} /><b className="strong">{who}</b>· {orgById(o).name}</div><div className="small">{text}</div></div>
            ))}
            <Field label="Reply to all participants"><Textarea placeholder="Thanks for the feedback. In the next update…" /></Field>
            <div><Button size="sm" variant="primary" onClick={() => { toast('Update sent to beta participants'); setFb(null) }}>Send update</Button></div>
          </div>
        </Drawer>
      )}
    </>
  )
}

function Modules() {
  const [orgs] = useOrgs()
  const [m, setM] = useState(() => Object.fromEntries(orgs.map((o) => [o.id, modulesOf(o)])))
  const [q, setQ] = useState('')
  const toggle = (o, mod) => { const v = !m[o.id][mod]; setM((s) => ({ ...s, [o.id]: { ...s[o.id], [mod]: v } })); toast(`${mod} turned ${v ? 'on' : 'off'} for ${o.name}`) }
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
      <p className="small muted" style={{ marginTop: 10 }}>Changes take effect on the next page load for the organization's members and are recorded in the audit log under {STAFF_ME.name}.</p>
    </>
  )
}

export default function Page({ page }) {
  if (page === 'betas') return <Betas />
  if (page === 'modules') return <Modules />
  return <Flags />
}
