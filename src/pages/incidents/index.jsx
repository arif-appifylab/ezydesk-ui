import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, ExternalLink, CalendarClock, Phone, Users, Search, Download, MoreHorizontal, Pencil, Trash2, FileText, SquareKanban, CircleCheck, Circle, ArrowUp, ArrowDown, Upload, PhoneCall, Play, Check } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Table, Avatar, Select, Tabs, Drawer, Modal, Confirm, Field, Input, Textarea, Switch, Checkbox, KpiRow, Alert, Empty, Menu, MenuItem, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { DEMO, span } from '../../data/clock'
import { findSection } from '../../nav'
import {
  incidentsStore, useIncidentState, isOpen, openIncidents, incidentDuration, patchIncident, addTimeline, reopenIncident, setComponentStatus,
  componentsOf, componentName, addComponent, patchComponent, removeComponent,
  maintenanceWhen, addMaintenance, patchMaintenance, removeMaintenance,
  ONCALL_DAYS, ONCALL_ROTA, ONCALL_PEOPLE, ESCALATION, onCallOn, onCallNow, setOnCall,
  addActionItem, linkActionCard, moveComponent, addSubscribers, removeSubscriber, patchSubscribers, maintenanceStage, maintenanceNotify,
} from '../../data/incidents'
import Active, { docHref } from './Active'
import { COMP_STATUS, COMP_TONE, SEV_TONE, Uptime, StatusPreview, CompPicker } from './status'
import { useStore, toast, toastUndo } from '../settings/toast'
import { chatAppsStore, patchChatApp } from '../integrations/store'
import { DISCORD_CHANNELS } from '../integrations/data'
import { requestHref } from '../crm/links'
import { cardHref } from '../projects/toast'
import { useBoards, DONE, addCard, getBoard } from '../projects/store'
import { useRequests, patchRequest } from '../tickets/store'
import './incidents.css'

export default function Page({ page }) {
  if (page === 'history') return <History />
  if (page === 'on-call') return <OnCall />
  if (page === 'components') return <Components />
  if (page === 'maintenance') return <Maintenance />
  return <Active />
}

/** Restore the whole incident store (used by Undo). */
const undoTo = (before) => () => incidentsStore.set(before)

/* ---------------- History ---------------- */
const REVIEW_TONE = { Done: 'ok', Due: 'warn', Ongoing: 'bad', 'Not needed': undefined }
const reviewOf = (i) => (isOpen(i) ? 'Ongoing' : i.review ?? 'Not needed')

function History() {
  const state = useIncidentState()
  const requests = useRequests()
  const { cards } = useBoards()
  const [params, setParams] = useSearchParams()
  const [sev, setSev] = useState('all')
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const req = (findSection('tickets')?.label || 'Requests').toLowerCase()
  const all = state.incidents
  const open = all.find((i) => i.id === params.get('incident')) ?? null
  const setOpen = (i) => setParams(i ? { incident: i.id } : {})
  const rows = all.filter((r) => (sev === 'all' || r.sev === sev) && `${r.id} ${r.title} ${r.comps} ${r.lead}`.toLowerCase().includes(q.trim().toLowerCase()))

  const closed = all.filter((i) => !isOpen(i))
  const mins = closed.reduce((n, i) => n + (i.mins ?? 0), 0) + openIncidents(state).reduce((n, i) => n + (i.startedMin != null ? DEMO.minutes - i.startedMin : 0), 0)
  const due = closed.filter((i) => i.review === 'Due')
  const mttr = closed.length ? span(Math.round(closed.reduce((n, i) => n + (i.mins ?? 0), 0) / closed.length)) : '—'

  const exportCsv = () => {
    const head = ['ID', 'Incident', 'Severity', 'Started', 'Duration', 'Components', 'Customers affected', 'Lead', 'Review']
    const lines = rows.map((r) => [r.id, r.title, r.sev, r.started, isOpen(r) ? 'Ongoing' : r.dur, r.comps, r.affected, r.lead, reviewOf(r)])
    const csv = [head, ...lines].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'incident-history.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    toast(`Exported ${rows.length} incidents as CSV`)
  }
  const setReview = (i, review) => {
    const before = incidentsStore.get()
    patchIncident(i.id, { review })
    toastUndo(`${i.id}: review marked ${review.toLowerCase()}`, undoTo(before))
  }
  // Reopen (Zendesk problem tickets): the requests that were resolved with the incident can be reopened with it.
  const [reopening, setReopening] = useState(null)
  const [withRequests, setWithRequests] = useState(true)
  const closedWith = (i) => (i?.closedRequests ?? []).map((id) => requests.find((r) => r.id === id)).filter((r) => r && ['Resolved', 'Closed'].includes(r.status))
  const reopen = (i) => {
    const before = incidentsStore.get()
    const back = withRequests ? closedWith(i) : []
    const was = back.map((r) => ({ id: r.id, status: r.status, updated: r.updated, incidentNote: r.incidentNote }))
    reopenIncident(i.id)
    back.forEach((r) => patchRequest(r.id, { status: 'Open', updated: 'Just now', incidentNote: `Reopened with incident ${i.id} at ${DEMO.time}` }))
    toastUndo(`${i.id} reopened${back.length ? `. ${back.map((r) => `#${r.id}`).join(', ')} reopened too` : `. Linked ${req} stay resolved`}`,
      () => { undoTo(before)(); was.forEach(({ id, ...old }) => patchRequest(id, old)) })
    navigate(`/incidents/active?incident=${i.id}`)
  }
  // Follow-ups become board cards; their status comes back from the card (incident.io follow-up sync).
  const [newAction, setNewAction] = useState('')
  const toCard = (i, a, idx) => {
    const boardId = i.product === 'Acme Pay' ? 'billing-board' : 'web-app'
    const cardId = addCard(boardId, null, a.text, { labels: [], priority: 'Medium', members: [i.lead], tags: [i.id], description: `Follow-up from the ${i.id} review: ${i.title}.` })
    linkActionCard(i.id, idx, cardId)
    toast(`Card ${cardId} created on ${getBoard(boardId)?.name}`, { label: 'Open card', onClick: () => navigate(cardHref(cardId)) })
  }

  const linked = open ? open.requests.map((id) => requests.find((r) => r.id === id)).filter(Boolean) : []
  const review = open ? reviewOf(open) : null
  return (
    <div>
      <PageHeader title="Incident history" subtitle="Every incident, its impact and its post-incident review" />
      <KpiRow items={[
        { label: 'Incidents (90 days)', value: String(all.length), delta: '−3 vs previous 90', trend: 'up' },
        { label: 'Mean time to resolve', value: mttr, delta: `${closed.length} resolved` },
        { label: 'Customer-facing minutes', value: String(mins), delta: `${(100 - (mins / (90 * 24 * 60)) * 100).toFixed(2)}% uptime` },
        { label: 'Reviews due', value: String(due.length), delta: due.map((i) => i.id).join(', ') || 'none', trend: due.length ? 'down' : undefined },
      ]} />
      <Tabs value={sev} onChange={setSev} items={[{ id: 'all', label: 'All' }, { id: 'SEV-1', label: 'SEV-1' }, { id: 'SEV-2', label: 'SEV-2' }, { id: 'SEV-3', label: 'SEV-3' }]} />
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="inc-search"><Input icon={Search} placeholder="Search incidents" aria-label="Search incidents" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="grow" />
          <Button size="sm" variant="ghost" icon={Download} disabled={rows.length === 0} onClick={exportCsv}>Export CSV</Button>
        </div>
        {rows.length === 0 ? <Empty icon={Search} title="No incidents match" action={<Button onClick={() => { setQ(''); setSev('all') }}>Clear filters</Button>}>Try another search or severity.</Empty> : (
          <Table rows={rows} onRowClick={setOpen} columns={[
            { key: 'id', label: 'ID', render: (r) => <span className="ez-table__id">{r.id}</span> },
            { key: 'title', label: 'Incident', render: (r) => <div><div className="ez-row-title">{r.title}</div><div className="ez-meta">{r.comps}</div></div> },
            { key: 'sev', label: 'Severity', render: (r) => <Chip tone={SEV_TONE[r.sev]}>{r.sev}</Chip> },
            { key: 'started', label: 'Started', render: (r) => <span className="ez-mono inc-cell-time">{r.started}</span> },
            { key: 'dur', label: 'Duration', align: 'right', render: (r) => <span className="ez-mono inc-cell-time">{isOpen(r) ? 'Ongoing' : r.dur}</span> },
            { key: 'affected', label: 'Customers affected', align: 'right', render: (r) => <span className="ez-mono">{r.affected}</span> },
            { key: 'review', label: 'Review', render: (r) => <Chip tone={REVIEW_TONE[reviewOf(r)]}>{reviewOf(r)}</Chip> },
          ]} />
        )}
      </div>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open ? `${open.id} · ${open.title}` : ''}
        footer={open && (review === 'Ongoing' ? <Button variant="primary" onClick={() => navigate(`/incidents/active?incident=${open.id}`)}>Open incident</Button>
          : <>
            {open.resolvedToday && <Button variant="ghost" onClick={() => { setWithRequests(true); setReopening(open) }}>Reopen incident</Button>}
            <div className="grow" />
            {review === 'Due' && <Button onClick={() => setReview(open, 'Done')}>Mark review done</Button>}
            {review === 'Due' ? <Button variant="primary" onClick={() => navigate('/docs/templates?template=Incident%20review')}>Start review from template</Button> : <Button onClick={() => setOpen(null)}>Close</Button>}
          </>)}>
        {open && (
          <div className="stack">
            <div className="row wrap"><Chip tone={SEV_TONE[open.sev]}>{open.sev}</Chip><span className="small muted"><span className="ez-mono">{incidentDuration(open)}</span> · <span className="ez-mono">{open.affected}</span> customers affected</span><span className="row small"><Avatar name={open.lead} size={24} />{open.lead}</span></div>
            <div className="small muted"><span className="ez-mono">{open.started}</span>{open.resolvedAt ? <> → <span className="ez-mono">{open.resolvedToday ? `Today ${open.resolvedAt}` : open.resolvedAt}</span></> : ' · still open'} · {open.comps}</div>
            {linked.length > 0 && (
              <div><div className="ez-overline inc-h">Linked {req}</div>
                <div className="stack sm">
                  {linked.map((r) => (
                    <Link key={r.id} to={requestHref(r.id)} className="inc-link"><span className="ez-mono">#{r.id}</span><span className="grow truncate">{r.subject}</span><Chip tone={['Resolved', 'Closed'].includes(r.status) ? 'ok' : 'acc'}>{r.status}</Chip></Link>
                  ))}
                </div></div>
            )}
            {open.summary && <div><div className="ez-overline inc-h">Summary</div><p className="small">{open.summary}</p></div>}
            {(open.steps || open.timeline?.length > 0) && (
              <div><div className="ez-overline inc-h">Timeline</div>
                <div className="small stack sm muted">
                  {open.steps ? open.steps.map((s) => <span key={s}>{s}</span>)
                    : open.timeline.filter((e) => e.kind !== 'internal' || e.who === 'EzyDesk').map((e, i) => <span key={i}><span className="ez-mono">{e.at}</span> {e.stage ? `${e.stage}: ` : ''}{e.text}</span>)}
                </div></div>
            )}
            {!isOpen(open) && (open.actions?.length > 0 || review !== 'Not needed') && (
              <div><div className="ez-overline inc-h">Action items</div>
                <div className="stack sm">
                  {(open.actions ?? []).map((a, idx) => {
                    const card = a.card && cards.find((c) => c.id === a.card)
                    const done = card ? DONE.includes(card.status) : a.done
                    const body = <>{done ? <CircleCheck strokeWidth={1.8} size={14} className="ok" aria-hidden="true" /> : <Circle strokeWidth={1.8} size={14} aria-hidden="true" />}<span className="grow">{a.text}</span>{card ? <span className="ez-meta"><span className="ez-mono">{card.id}</span> · {card.status}</span> : <span className="ez-meta">{done ? 'Done' : 'Open'}</span>}</>
                    if (card) return <Link key={a.text} to={cardHref(card.id)} className="inc-link">{body}</Link>
                    return (
                      <div key={a.text} className="row">
                        <div className="inc-link inc-link--static grow">{body}</div>
                        {!a.done && <Button size="sm" variant="ghost" icon={SquareKanban} onClick={() => toCard(open, a, idx)}>Create card</Button>}
                      </div>
                    )
                  })}
                  <div className="row">
                    <Input placeholder="Add an action item" aria-label="New action item" value={newAction} onChange={(e) => setNewAction(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && newAction.trim()) { addActionItem(open.id, newAction.trim()); setNewAction('') } }} />
                    <Button size="sm" icon={Plus} disabled={!newAction.trim()} onClick={() => { addActionItem(open.id, newAction.trim()); setNewAction('') }}>Add item</Button>
                  </div>
                  <p className="xs muted">Cards keep their status in sync here. Card status Done ticks the item.</p>
                </div></div>
            )}
            {open.card && <Link to={cardHref(open.card)} className="inc-link"><SquareKanban strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">System-issue card <span className="ez-mono">{open.card}</span></span></Link>}
            {open.reviewDoc && <Link to={docHref(open.reviewDoc)} className="inc-link"><FileText strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">{open.reviewDoc}</span><span className="ez-meta">Team Docs</span></Link>}
            {review !== 'Done' && <p className="small muted">{review === 'Ongoing' ? 'Incident still active. The review opens after it is resolved.' : review === 'Due' ? 'No review written yet. Start one from the incident review template in Team Docs.' : 'Minor incident. No review required by policy.'}</p>}
          </div>
        )}
      </Drawer>
      <Confirm open={!!reopening} onClose={() => setReopening(null)} title={`Reopen ${reopening?.id}?`} confirmLabel="Reopen incident" onConfirm={() => reopen(reopening)}>
        {reopening && <>The incident goes back to Active incidents at stage Monitoring and its component shows Degraded performance again.
          {closedWith(reopening).length > 0 && (
            <span className="row small inc-reopen"><Checkbox checked={withRequests} onChange={setWithRequests} label="Reopen the linked requests too" />
              Also reopen {closedWith(reopening).map((r) => `#${r.id}`).join(', ')}, resolved with the incident</span>
          )}</>}
      </Confirm>
    </div>
  )
}

/* ---------------- On-call ---------------- */
function OnCall() {
  const state = useIncidentState()
  const { overrides, sev1Both } = state.oncall
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ day: DEMO.dayIndex + 1, who: '', why: '' })
  const now = onCallNow(state)
  const status = (name) => TEAM.find((m) => m.name === name)?.status ?? 'offline'
  // Engineers in the rotation plus the escalation manager can cover a day.
  const people = [...ONCALL_PEOPLE, ESCALATION]
  const scheduled = onCallOn(f.day, state)
  const options = people.filter((p) => p !== scheduled)
  const who = options.includes(f.who) ? f.who : options[0]
  const ongoing = openIncidents(state)[0]

  const page = (name, voice) => {
    const how = voice ? 'a voice call' : 'push and SMS'
    if (ongoing) addTimeline(ongoing.id, { kind: 'internal', who: 'Rafi Hasan', text: `${name} paged by ${how}.` })
    toast(`${name} paged by ${how}${ongoing ? `. Logged on ${ongoing.id}` : ''}`)
  }
  const [editPolicy, setEditPolicy] = useState(null) // draft of the escalation policy
  const policy = state.oncall.policy
  const targetName = (t) => (t === 'primary' ? `${now.primary} (primary)` : t === 'secondary' ? `${now.secondary ?? 'the secondary'} (secondary)` : t)
  const add = () => {
    setOnCall((o) => ({ overrides: [...o.overrides.filter((x) => x.day !== f.day), { id: `o${Date.now()}`, day: f.day, who, why: f.why.trim() }] }))
    setOpen(false); setF({ ...f, why: '' })
    toast(`${who} is on call on ${ONCALL_DAYS[f.day]} Nov`)
  }
  const remove = (o) => {
    const before = incidentsStore.get()
    setOnCall((oc) => ({ overrides: oc.overrides.filter((x) => x.id !== o.id) }))
    toastUndo(`Override removed. ${ONCALL_ROTA[o.day]} is on call on ${ONCALL_DAYS[o.day]} Nov`, undoTo(before))
  }
  const cards = [
    { role: 'Primary', name: now.primary, note: 'Paged first' },
    { role: 'Secondary', name: now.secondary, note: policy.steps.find((x) => x.target === 'secondary') ? `After ${policy.steps.find((x) => x.target === 'secondary').after} min` : 'Not in the policy' },
    { role: 'Escalation', name: now.escalation, note: policy.steps.find((x) => x.target === now.escalation) ? `Manager · after ${policy.steps.find((x) => x.target === now.escalation).after} min` : 'Manager' },
  ]
  return (
    <div>
      <PageHeader title="On-call" subtitle="One engineer is on call each day. Alerts and declared incidents page that person first."
        actions={<><Link to="/team/schedule" className="vela-btn vela-btn--secondary">Open team schedule</Link><Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>Add override</Button></>} />
      <div className="grid g3 inc-gap">
        {cards.map((p) => (
          <Panel key={p.role}>
            {p.name ? (
              <div className="row">
                <Avatar name={p.name} size={36} presence={status(p.name)} />
                <div className="grow" style={{ minWidth: 0 }}><div className="ez-meta">{p.role} · today</div><div className="ez-row-title">{p.name}</div><div className="ez-meta">{p.note}</div></div>
                <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={Phone} aria-label={`Page ${p.name}`} />}>
                  <MenuItem icon={Phone} onClick={() => page(p.name)}>Page by push and SMS</MenuItem>
                  <MenuItem icon={PhoneCall} onClick={() => page(p.name, true)}>Call by phone</MenuItem>
                </Menu>
              </div>
            ) : <Alert tone="warning">No {p.role.toLowerCase()} today. Add an override to cover it.</Alert>}
          </Panel>
        ))}
      </div>
      <div className="grid g21">
        <Panel pad={false} title="This week · Engineering rotation" actions={<Link to="/settings/shifts" className="inc-a small">Edit the On-call shift</Link>}>
          <div className="ez-table-scroll">
            <table className="ez-table inc-rota">
              <thead><tr><th>On call</th>{ONCALL_DAYS.map((d, i) => <th key={d} className={cx(i === DEMO.dayIndex && 'inc-today')}>{d}</th>)}</tr></thead>
              <tbody>
                <tr>
                  <td><b className="small">Primary</b><div className="ez-meta">24 hours</div></td>
                  {ONCALL_DAYS.map((d, i) => {
                    const ov = overrides.find((o) => o.day === i)
                    const name = onCallOn(i, state)
                    return <td key={d} className={cx(i === DEMO.dayIndex && 'inc-today')}><span className={cx('inc-slot', ov && 'ov')} title={ov ? `${name} covers ${ONCALL_ROTA[i]}` : name}><Avatar name={name} size={24} />{name.split(' ')[0]}</span></td>
                  })}
                </tr>
                <tr>
                  <td><b className="small">Secondary</b><div className="ez-meta">After 5 min</div></td>
                  {ONCALL_DAYS.map((d, i) => {
                    const name = ONCALL_PEOPLE.find((p) => p !== onCallOn(i, state))
                    return <td key={d} className={cx(i === DEMO.dayIndex && 'inc-today')}>{name ? <span className="inc-slot" title={name}><Avatar name={name} size={24} />{name.split(' ')[0]}</span> : <span className="ez-meta">None</span>}</td>
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="stack">
          <Panel title="Escalation policy" actions={<Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditPolicy(JSON.parse(JSON.stringify(policy)))}>Edit policy</Button>}>
            <ol className="inc-steps">
              {policy.steps.map((x) => <li key={x.id}><b className="ez-mono">{x.after} min</b> · {targetName(x.target)} by {x.how.join(', ').toLowerCase()}</li>)}
            </ol>
            <p className="xs muted inc-policy-note">{policy.repeat ? `Repeats ${policy.repeat === 1 ? 'once' : `${policy.repeat} times`} if nobody acknowledges.` : 'Does not repeat.'} Stops as soon as someone acknowledges.</p>
            <div className="divider" />
            <div className="row between small"><span>SEV-1 pages primary and secondary together</span><Switch on={sev1Both} onChange={(v) => { setOnCall({ sev1Both: v }); toast(v ? 'SEV-1 pages primary and secondary together' : 'SEV-1 pages the primary first') }} label="SEV-1 pages primary and secondary together" /></div>
          </Panel>
          <IncidentChannels />
          <Panel pad={false} title="Overrides">
            {overrides.length === 0 ? <Empty icon={Users} title="No overrides" action={<Button size="sm" onClick={() => setOpen(true)}>Add override</Button>}>Everyone covers their own days this week.</Empty> : overrides.map((o) => (
              <div key={o.id} className="inc-row">
                <Avatar name={o.who} size={24} />
                <div className="grow"><div className="small"><b>{o.who}</b> covers {ONCALL_ROTA[o.day]}</div><div className="ez-meta"><span className="ez-mono">{ONCALL_DAYS[o.day]} Nov</span>{o.why ? ` · ${o.why}` : ''}</div></div>
                <Button size="sm" variant="ghost" onClick={() => remove(o)}>Remove</Button>
              </div>
            ))}
          </Panel>
        </div>
      </div>
      {editPolicy && <PolicyEditor draft={editPolicy} setDraft={setEditPolicy} now={now} onClose={() => setEditPolicy(null)}
        onSave={() => { const before = incidentsStore.get(); setOnCall({ policy: editPolicy }); setEditPolicy(null); toastUndo('Escalation policy saved', undoTo(before)) }} />}
      <Modal open={open} onClose={() => setOpen(false)} title="Add override" width={480}
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={!who} onClick={add}>Add override</Button></>}>
        <div className="stack">
          <div className="grid g2">
            <Field label="Day"><select className="vela-input ez-kit-control ez-kit-select select" value={f.day} onChange={(e) => setF({ ...f, day: Number(e.target.value) })}>{ONCALL_DAYS.map((d, i) => i >= DEMO.dayIndex && <option key={d} value={i}>{d} Nov</option>)}</select></Field>
            <Field label="Who covers"><Select options={options} value={who} onChange={(e) => setF({ ...f, who: e.target.value })} /></Field>
          </div>
          <div className="small muted">Instead of {scheduled}, who is on call that day{overrides.some((o) => o.day === f.day) ? ' (replaces the current override)' : ''}.</div>
          <Field label="Reason"><Input placeholder="Optional" value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  )
}

/* ---------------- Escalation policy editor (PagerDuty): ordered rules, repeat if nobody acknowledges ---------------- */
const HOW = ['Push', 'SMS', 'Voice call', 'Email']
function PolicyEditor({ draft, setDraft, now, onClose, onSave }) {
  const targets = [{ id: 'primary', label: `On-call primary (today ${now.primary})` }, { id: 'secondary', label: `On-call secondary (today ${now.secondary ?? 'none'})` },
    ...TEAM.filter((m) => !ONCALL_PEOPLE.includes(m.name)).map((m) => ({ id: m.name, label: m.name })).filter((t) => [ESCALATION, 'Rafi Hasan', 'Mina Roy', 'Tanvir Ahmed'].includes(t.id))]
  const setStep = (id, p) => setDraft({ ...draft, steps: draft.steps.map((x) => (x.id === id ? { ...x, ...p } : x)) })
  const sorted = [...draft.steps].sort((a, b) => a.after - b.after)
  const badOrder = draft.steps.some((x, i) => i > 0 && x.after <= draft.steps[i - 1].after)
  const error = draft.steps.length === 0 ? 'Add at least one rule.' : draft.steps[0].after !== 0 ? 'The first rule pages at 0 min.' : badOrder ? 'Each rule needs more minutes than the one above it.' : draft.steps.some((x) => !x.how.length) ? 'Pick at least one way to reach each person.' : null
  return (
    <Modal open onClose={onClose} title="Edit escalation policy" width={600}
      footer={<>{error && <span className="xs bad grow">{error}</span>}<Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!!error} onClick={onSave}>Save policy</Button></>}>
      <div className="stack">
        <p className="small muted">Rules run top to bottom until someone acknowledges. Minutes count from when the alert or incident starts.</p>
        <div>
          {draft.steps.map((x, i) => (
            <div key={x.id} className="inc-esc">
              <Input type="number" min={0} aria-label="Minutes" value={x.after} onChange={(e) => setStep(x.id, { after: Math.max(0, parseInt(e.target.value, 10) || 0) })} />
              <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Who" value={x.target} onChange={(e) => setStep(x.id, { target: e.target.value })}>
                {targets.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
              <div className="row">
                <Button size="sm" variant="ghost" iconOnly icon={ArrowUp} aria-label="Move rule up" disabled={i === 0} onClick={() => { const n = [...draft.steps];[n[i - 1], n[i]] = [n[i], n[i - 1]]; setDraft({ ...draft, steps: n }) }} />
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove rule" onClick={() => setDraft({ ...draft, steps: draft.steps.filter((y) => y.id !== x.id) })} />
              </div>
              <div className="row wrap inc-esc-how">
                {HOW.map((h) => (
                  <button key={h} type="button" className="ez-chip-tab inc-chip" aria-pressed={x.how.includes(h)} onClick={() => setStep(x.id, { how: x.how.includes(h) ? x.how.filter((y) => y !== h) : HOW.filter((y) => y === h || x.how.includes(y)) })}>{h}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div><Button size="sm" icon={Plus} onClick={() => setDraft({ ...draft, steps: [...draft.steps, { id: `e${Date.now()}`, after: (sorted.at(-1)?.after ?? 0) + 10, target: ESCALATION, how: ['Push', 'Voice call'] }] })}>Add rule</Button></div>
        <Field label="If nobody acknowledges">
          <select className="vela-input ez-kit-control ez-kit-select select" value={draft.repeat} onChange={(e) => setDraft({ ...draft, repeat: Number(e.target.value) })}>
            <option value={0}>Stop after the last rule</option><option value={1}>Repeat the policy once</option><option value={2}>Repeat the policy 2 times</option><option value={3}>Repeat the policy 3 times</option>
          </select>
        </Field>
      </div>
    </Modal>
  )
}

/* ---------------- Where incidents are announced (Slack and Discord) ---------------- */
function IncidentChannels() {
  const [{ slack, discord }] = useStore(chatAppsStore)
  const row = (label, desc, on, onChange) => (
    <div className="inc-chan">
      <div className="grow inc-chan-text"><div className="small">{label}</div>{desc && <div className="xs muted">{desc}</div>}</div>
      <Switch on={on} onChange={onChange} label={label} />
    </div>
  )
  return (
    <Panel title="Incident channels">
      <div className="stack sm">
        <div className="ez-meta">Slack</div>
        {row('Open a channel for each incident', 'Named after the incident, for example #inc-263.', slack.incidentChannel, (v) => patchChatApp('slack', { incidentChannel: v }))}
        {slack.incidentChannel && row('Invite the responders automatically', 'On-call, incident lead and comms owner.', slack.inviteResponders, (v) => patchChatApp('slack', { inviteResponders: v }))}
      </div>
      <div className="divider" />
      <div className="stack sm">
        <div className="ez-meta">Discord</div>
        {row('Post alerts to one channel', null, discord.incidentAlerts, (v) => patchChatApp('discord', { incidentAlerts: v }))}
        {discord.incidentAlerts && (
          <>
            <Select value={discord.incidentChannel} onChange={(e) => patchChatApp('discord', { incidentChannel: e.target.value })} options={DISCORD_CHANNELS} aria-label="Discord channel for incident alerts" />
            {row('Start a thread for each incident', 'Updates stay in a thread under the alert.', discord.incidentThread, (v) => patchChatApp('discord', { incidentThread: v }))}
          </>
        )}
      </div>
    </Panel>
  )
}

/* ---------------- Status page components ---------------- */
function Components() {
  const state = useIncidentState()
  const comps = componentsOf(state)
  const navigate = useNavigate()
  const [preview, setPreview] = useState(false)
  const [edit, setEdit] = useState(null) // null | { id?, name, group }
  const [del, setDel] = useState(null)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'subscribers' ? 'subscribers' : 'components'
  const [adding, setAdding] = useState(false)
  const groups = [...new Set(comps.map((c) => c.group))]
  const down = comps.filter((c) => c.status !== 'Operational')
  const incidentFor = (c) => openIncidents(state).find((i) => i.component === c.id)

  const setStatus = (c, status) => {
    const before = incidentsStore.get()
    setComponentStatus(c.id, status)
    toastUndo(`${c.name}: ${status}. Shown on status.acme.com now`, undoTo(before))
  }
  const save = () => {
    const name = edit.name.trim()
    if (edit.id) { patchComponent(edit.id, { name, group: edit.group }); toast(`${name} saved`) }
    else { addComponent({ name, group: edit.group }); toast(`${name} added to the status page`) }
    setEdit(null)
  }
  return (
    <div>
      <PageHeader title="Status page" subtitle={<>status.acme.com · <span className="ez-mono">{state.subscribers.total.toLocaleString('en-US')}</span> subscribers</>}
        actions={<><Button icon={ExternalLink} onClick={() => setPreview(true)}>View status page</Button>
          {tab === 'components' ? <Button variant="primary" icon={Plus} onClick={() => setEdit({ name: '', group: groups[0] ?? 'Shared' })}>Add component</Button>
            : <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add subscriber</Button>}</>} />
      <Tabs value={tab} onChange={(t) => setParams(t === 'subscribers' ? { tab: t } : {})} items={[{ id: 'components', label: 'Components' }, { id: 'subscribers', label: 'Subscribers' }]} />
      {tab === 'subscribers' ? <Subscribers adding={adding} setAdding={setAdding} /> : <>
      <Alert tone={down.length ? 'warning' : 'success'} className="inc-alert">
        <b>{down.length ? 'Some systems are affected' : 'All systems operational'}</b>{' '}
        <span className="muted">· {down.length === 0 ? 'Shown at the top of the status page' : down.map((c, i) => {
          const inc = incidentFor(c)
          return <span key={c.id}>{i > 0 && ', '}{c.name}{inc && <> (<button type="button" className="inc-a ez-mono" onClick={() => navigate(`/incidents/active?incident=${inc.id}`)}>{inc.id}</button>)</>}</span>
        })}</span>
      </Alert>
      {comps.length === 0 && <Panel><Empty title="No components" action={<Button onClick={() => setEdit({ name: '', group: 'Shared' })}>Add component</Button>}>Add the parts of your product customers should see on the status page.</Empty></Panel>}
      <div className="stack">
        {groups.map((g) => (
          <Panel key={g} pad={false} title={g}>
            {comps.filter((c) => c.group === g).map((c) => (
              <div key={c.id} className="inc-comp">
                <div className="inc-comp-name">
                  <b>{c.name}</b>
                  <div className="ez-meta">{c.fresh ? 'Tracked from today' : <><span className="ez-mono">{c.uptime}%</span> uptime · 90 days</>}</div>
                </div>
                <Uptime bad={c.bad} status={c.status} fresh={c.fresh} />
                <select className={cx('select inc-status', COMP_TONE[c.status])} value={c.status} aria-label={`Status of ${c.name}`} onChange={(e) => setStatus(c, e.target.value)}>
                  {COMP_STATUS.map((s) => <option key={s}>{s}</option>)}
                </select>
                <Menu align="right" width={180} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More for ${c.name}`} />}>
                  <MenuItem icon={Pencil} onClick={() => setEdit({ id: c.id, name: c.name, group: c.group })}>Edit component</MenuItem>
                  <MenuItem icon={ArrowUp} disabled={comps.filter((x) => x.group === g)[0]?.id === c.id} onClick={() => moveComponent(c.id, -1)}>Move up</MenuItem>
                  <MenuItem icon={ArrowDown} disabled={comps.filter((x) => x.group === g).at(-1)?.id === c.id} onClick={() => moveComponent(c.id, 1)}>Move down</MenuItem>
                  <MenuItem icon={Trash2} danger onClick={() => setDel(c)}>Delete component</MenuItem>
                </Menu>
              </div>
            ))}
          </Panel>
        ))}
      </div>
      <div className="row xs muted inc-legend">
        <span className="row"><span className="inc-key" />No downtime</span>
        <span className="row"><span className="inc-key warn" />Degraded</span>
        <span className="row"><span className="inc-key bad" />Outage</span>
      </div>
      </>}
      <StatusPreview open={preview} onClose={() => setPreview(false)} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit component' : 'Add component'} width={440}
        footer={<><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" disabled={!edit?.name.trim()} onClick={save}>{edit?.id ? 'Save component' : 'Add component'}</Button></>}>
        {edit && (
          <div className="stack">
            <Field label="Name"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Payouts" autoFocus /></Field>
            <Field label="Group"><Select options={[...new Set([...groups, 'Acme CRM', 'Acme Pay', 'Shared'])]} value={edit.group} onChange={(e) => setEdit({ ...edit, group: e.target.value })} /></Field>
            {!edit.id && <div className="xs muted">Uptime is tracked from today. <Link to="/integrations/connected?app=uptimerobot" className="inc-a">Link a monitor in Integrations</Link> to update the status automatically.</div>}
          </div>
        )}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title={`Delete ${del?.name}?`} confirmLabel="Delete component" danger
        onConfirm={() => { removeComponent(del.id); toast(`${del.name} removed from the status page`) }}>
        {del && incidentFor(del) ? `It is the affected component of ${incidentFor(del).id}. ` : ''}The component and its uptime history leave the status page.
      </Confirm>
    </div>
  )
}

/* ---------------- Subscribers (Statuspage, incident.io): per-component subscriptions, CSV import ---------------- */
const VIA = ['Email', 'SMS', 'Webhook']
/** Read "email,components" lines. Components are names separated by ";" (empty = all). A header row is skipped. */
function parseCsv(text, comps) {
  return text.split(/\r?\n/).map((l) => l.split(',').map((x) => x.trim().replace(/^"|"$/g, ''))).filter(([e]) => e && /@|^\+|^https?:/.test(e))
    .map(([email, list = '']) => {
      const ids = list.split(';').map((n) => comps.find((c) => c.name.toLowerCase() === n.trim().toLowerCase())?.id).filter(Boolean)
      return { email, via: email.startsWith('+') ? 'SMS' : email.startsWith('http') ? 'Webhook' : 'Email', comps: ids.length ? ids : 'all' }
    })
}
function Subscribers({ adding, setAdding }) {
  const state = useIncidentState()
  const comps = componentsOf(state)
  const { list, total, componentPick } = state.subscribers
  const [q, setQ] = useState('')
  const [comp, setComp] = useState('all')
  const [f, setF] = useState({ email: '', via: 'Email', comps: 'all' })
  const rows = list.filter((x) => x.email.toLowerCase().includes(q.trim().toLowerCase()) && (comp === 'all' || x.comps === 'all' || x.comps.includes(comp)))
  const compsText = (x) => (x.comps === 'all' ? 'All components' : x.comps.map((id) => componentName(id, state)).join(', '))
  const valid = f.via === 'Email' ? /.+@.+\..+/.test(f.email) : f.via === 'SMS' ? /^\+?[\d\s]{7,}$/.test(f.email) : /^https?:\/\//.test(f.email)
  const save = () => { addSubscribers([{ ...f, email: f.email.trim() }]); toast(`${f.email.trim()} subscribed`); setAdding(false); setF({ email: '', via: 'Email', comps: 'all' }) }
  const remove = (x) => { const before = incidentsStore.get(); removeSubscriber(x.id); toastUndo(`${x.email} unsubscribed`, undoTo(before)) }
  const importCsv = (file) => {
    if (!file) return
    const r = new FileReader()
    r.onload = () => {
      const found = parseCsv(String(r.result), comps)
      const before = incidentsStore.get()
      addSubscribers(found)
      const added = incidentsStore.get().subscribers.total - before.subscribers.total
      if (added) toastUndo(`${added} subscribers imported${found.length > added ? `, ${found.length - added} already subscribed` : ''}`, undoTo(before))
      else toast(found.length ? 'Everyone in the file is already subscribed' : 'No email addresses found. Use one line per subscriber: email, components')
    }
    r.readAsText(file)
  }
  const exportCsv = () => {
    const csv = [['Subscriber', 'Via', 'Components', 'Since'], ...rows.map((x) => [x.email, x.via, compsText(x), x.since])].map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'status-subscribers.csv'; a.click(); URL.revokeObjectURL(a.href)
    toast(`Exported ${rows.length} subscribers as CSV`)
  }
  return (
    <div className="stack">
      <div className="row between wrap">
        <span className="small muted">Customers subscribe on the public status page. They get every update for the components they pick.</span>
        <span className="row small">Let subscribers pick components<Switch on={componentPick} onChange={(v) => { patchSubscribers({ componentPick: v }); toast(v ? 'Subscribers can pick components' : 'Subscribers get updates for every component') }} label="Let subscribers pick components" /></span>
      </div>
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="inc-search"><Input icon={Search} placeholder="Search subscribers" aria-label="Search subscribers" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="inc-sel"><select className="vela-input ez-kit-control ez-kit-select select" aria-label="Component" value={comp} onChange={(e) => setComp(e.target.value)}>
            <option value="all">All components</option>{comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
          <div className="grow" />
          <label className="vela-btn vela-btn--ghost vela-btn--sm inc-upload"><Upload strokeWidth={1.8} size={16} aria-hidden="true" />Import CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { importCsv(e.target.files[0]); e.target.value = '' }} /></label>
          <Button size="sm" variant="ghost" icon={Download} disabled={!rows.length} onClick={exportCsv}>Export CSV</Button>
        </div>
        {rows.length === 0 ? <Empty icon={Search} title="No subscribers match" action={<Button onClick={() => { setQ(''); setComp('all') }}>Clear filters</Button>}>Try another search or component.</Empty> : (
          <Table rows={rows} columns={[
            { key: 'email', label: 'Subscriber', render: (x) => <span className="small">{x.email}</span> },
            { key: 'via', label: 'Via', render: (x) => <span className="small muted">{x.via}</span> },
            { key: 'comps', label: 'Components', render: (x) => <span className="small truncate">{compsText(x)}</span> },
            { key: 'since', label: 'Since', align: 'right', render: (x) => <span className="ez-mono inc-cell-time">{x.since}</span> },
            { key: 'more', label: '', width: 44, render: (x) => <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Unsubscribe ${x.email}`} onClick={() => remove(x)} /> },
          ]} />
        )}
        <div className="ez-table-footer"><span className="xs muted">Showing the <span className="ez-mono">{rows.length}</span> most recent of <span className="ez-mono">{total.toLocaleString('en-US')}</span> subscribers. Export or search to find others.</span></div>
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add subscriber" width={480}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={save}>Add subscriber</Button></>}>
        <div className="stack">
          <div className="grid g2">
            <Field label="Via"><Select options={VIA} value={f.via} onChange={(e) => setF({ ...f, via: e.target.value })} /></Field>
            <Field label={f.via === 'Email' ? 'Email' : f.via === 'SMS' ? 'Phone number' : 'Webhook URL'}><Input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoFocus /></Field>
          </div>
          <CompPicker comps={comps} value={f.comps} onChange={(v) => setF({ ...f, comps: v })} />
          <p className="xs muted">They get a confirmation message before the first update.</p>
        </div>
      </Modal>
    </div>
  )
}
/* ---------------- Maintenance ---------------- */
const NEW_MAINT = { title: '', date: '2026-11-28', from: '02:00', to: '03:00', comps: [], message: 'We will upgrade our infrastructure during this window. Short interruptions are possible.',
  notify: true, notifyAt: { scheduled: true, before: true, start: false, end: true }, banner: true, auto: true }
// When subscribers are told (Statuspage: on scheduling, a reminder before, when it starts, when it ends).
const NOTIFY = [{ id: 'scheduled', label: 'Now' }, { id: 'before', label: '1 hour before' }, { id: 'start', label: 'When it starts' }, { id: 'end', label: 'When it is completed' }]
const notifyText = (m) => {
  const n = maintenanceNotify(m)
  const when = NOTIFY.filter((x) => x.id !== 'scheduled' && n[x.id]).map((x) => x.label.toLowerCase())
  return [when.length && `Email ${when.join(', ')}`, m.banner && 'widget banner', m.auto && 'moves on time'].filter(Boolean).join(' · ') || 'Status page only'
}
const STAGE_TONE = { Scheduled: 'info', 'In progress': 'warn', Completed: 'ok' }

function Maintenance() {
  const state = useIncidentState()
  const items = state.maintenance
  const comps = componentsOf(state)
  const [f, setF] = useState(null) // the form: a new window or the one being edited
  const [cancel, setCancel] = useState(null)
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const error = !f ? null : !f.title.trim() ? 'Add a title.' : f.comps.length === 0 ? 'Pick at least one component.' : !f.date || f.date < DEMO.dateKey ? 'Pick a date from today on.' : f.to <= f.from ? 'The end time must be after the start time.' : null
  const save = () => {
    const { id, ...m } = { ...f, title: f.title.trim(), notify: Object.values(f.notifyAt).some(Boolean) }
    if (id) { patchMaintenance(id, m); toast(`${m.title} updated${m.notifyAt.scheduled ? '. Subscribers will be emailed the new time' : ''}`) }
    else { addMaintenance(m); toast(`Maintenance scheduled for ${maintenanceWhen(m)}${m.notifyAt.scheduled ? '. Subscribers were emailed' : ''}`) }
    setF(null)
  }
  /** Start or complete a window by hand (windows that move on time do it themselves). */
  const move = (m, status) => {
    const before = incidentsStore.get()
    patchMaintenance(m.id, { status })
    const told = maintenanceNotify(m)[status === 'In progress' ? 'start' : 'end']
    toastUndo(`${m.title}: ${status.toLowerCase()}${told ? '. Subscribers were emailed' : ''}`, undoTo(before))
  }
  const section = (done) => items.filter((m) => (maintenanceStage(m) === 'Completed') === done).sort((a, b) => (done ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)))
  return (
    <div>
      <PageHeader title="Maintenance" subtitle="Planned work shown on status.acme.com and announced to subscribers. Times are GMT+6."
        actions={<Button variant="primary" icon={CalendarClock} onClick={() => setF({ ...NEW_MAINT })}>Schedule maintenance</Button>} />
      <div className="stack inc-stack">
        {['Scheduled', 'Completed'].map((st) => (
          <Panel key={st} pad={false} title={st === 'Scheduled' ? 'Upcoming' : 'Completed'}>
            {section(st === 'Completed').map((m) => { const stage = maintenanceStage(m); return (
              <div key={m.id} className="inc-row inc-maint">
                <div className="inc-date"><CalendarClock strokeWidth={1.8} size={16} aria-hidden="true" /></div>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="ez-row-title">{m.title}</div>
                  <div className="ez-meta"><span className="ez-mono">{maintenanceWhen(m)}</span> · by {m.by}</div>
                  <div className="ez-meta">{m.comps.map((c) => componentName(c, state)).join(', ')}</div>
                </div>
                <div className="inc-maint-side">
                  <Chip tone={STAGE_TONE[stage]}>{stage}</Chip>
                  <div className="ez-meta">{stage !== 'Completed' ? notifyText(m) : m.notify ? 'Subscribers were emailed' : 'Status page only'}</div>
                </div>
                {stage !== 'Completed' && (
                  <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More for ${m.title}`} />}>
                    {stage === 'Scheduled' ? <MenuItem icon={Play} onClick={() => move(m, 'In progress')}>Start now</MenuItem>
                      : <MenuItem icon={Check} onClick={() => move(m, 'Completed')}>Complete now</MenuItem>}
                    <MenuItem icon={Pencil} onClick={() => setF({ ...NEW_MAINT, ...m, notifyAt: maintenanceNotify(m) })}>Edit maintenance</MenuItem>
                    {stage === 'Scheduled' && <MenuItem icon={Trash2} danger onClick={() => setCancel(m)}>Cancel maintenance</MenuItem>}
                  </Menu>
                )}
              </div>
            ) })}
            {section(st === 'Completed').length === 0 && <Empty icon={CalendarClock} title={st === 'Scheduled' ? 'Nothing scheduled' : 'Nothing completed yet'}>{st === 'Scheduled' ? 'Planned work shows here once it is scheduled.' : 'Finished maintenance windows are kept here.'}</Empty>}
          </Panel>
        ))}
      </div>
      <Modal open={!!f} onClose={() => setF(null)} title={f?.id ? 'Edit maintenance' : 'Schedule maintenance'} width={540}
        footer={<>{error && <span className="xs bad grow">{error}</span>}<Button onClick={() => setF(null)}>Cancel</Button><Button variant="primary" disabled={!!error} onClick={save}>{f?.id ? 'Save maintenance' : 'Schedule maintenance'}</Button></>}>
        {f && (
          <div className="stack">
            <Field label="Title"><Input value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Reports database upgrade" autoFocus /></Field>
            <div className="grid g3">
              <Field label="Date"><Input type="date" min={DEMO.dateKey} value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Start (GMT+6)"><Input type="time" value={f.from} onChange={(e) => set({ from: e.target.value })} /></Field>
              <Field label="End (GMT+6)"><Input type="time" value={f.to} onChange={(e) => set({ to: e.target.value })} /></Field>
            </div>
            <Field label="Components">
              <div className="row wrap inc-chips">
                {comps.map((c) => (
                  <button key={c.id} type="button" className="ez-chip-tab inc-chip" aria-pressed={f.comps.includes(c.id)}
                    onClick={() => set({ comps: f.comps.includes(c.id) ? f.comps.filter((x) => x !== c.id) : [...f.comps, c.id] })}>{c.name}</button>
                ))}
              </div>
            </Field>
            <Field label="Message to customers"><Textarea rows={3} value={f.message} onChange={(e) => set({ message: e.target.value })} /></Field>
            <Field label="Email subscribers">
              <div className="row wrap inc-notify">
                {NOTIFY.filter((x) => !(f.id && x.id === 'scheduled')).map((x) => (
                  <span key={x.id} className="row small"><Checkbox checked={!!f.notifyAt[x.id]} onChange={(v) => set({ notifyAt: { ...f.notifyAt, [x.id]: v } })} label={`Email subscribers ${x.label.toLowerCase()}`} />{x.label}</span>
                ))}
              </div>
            </Field>
            <div className="row between small"><span>Show a banner in the chat widget until the window ends</span><Switch on={f.banner} onChange={(v) => set({ banner: v })} label="Show a banner in the chat widget" /></div>
            <div className="row between small"><span>Move to In progress and Completed on time, and show the components as Under maintenance</span><Switch on={f.auto} onChange={(v) => set({ auto: v })} label="Move to In progress and Completed on time" /></div>
          </div>
        )}
      </Modal>
      <Confirm open={!!cancel} onClose={() => setCancel(null)} title="Cancel this maintenance?" confirmLabel="Cancel maintenance" cancelLabel="Keep it" danger
        onConfirm={() => { removeMaintenance(cancel.id); toast(`“${cancel.title}” cancelled${cancel.notify ? '. Subscribers were told' : ''}`) }}>
        {cancel && <>“{cancel.title}” ({maintenanceWhen(cancel)}) leaves the status page{cancel.notify ? ' and subscribers get a cancellation email' : ''}.</>}
      </Confirm>
    </div>
  )
}
