import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ExternalLink, Siren, SquareKanban, Hash, FileText, Video, Bell, Activity, MessageSquare, CircleCheck, Megaphone, Settings, FileStack, Sparkles, BellRing } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Avatar, Segmented, Tabs, Textarea, Modal, Confirm, Field, Input, Checkbox, Empty, Menu, MenuItem, MenuLabel, MenuSep, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { useAi, aiSourceLine, spendCredits, AI_SETTINGS_HREF } from '../../data/aiCredits'
import IncidentSettings from './settings'
import { findSection } from '../../nav'
import { DEMO } from '../../data/clock'
import {
  STAGES, SEVERITIES, SEV_LABEL, incidentsStore, useIncidentState, openIncidents, incidentDuration, nextIncidentId, addIncident, addTimeline,
  postUpdate, resolveIncident, componentsOf, componentName, onCallNow, patchIncident, acknowledgeIncident, roleHolder, setRole, setIncidentField, fillTemplate,
  subscribersFor,
} from '../../data/incidents'
import { threadFor, threadHref, requestHref } from '../crm/links'
import { cardHref } from '../projects/toast'
import { addCard, useBoards, getBoard } from '../projects/store'
import { useRequests, patchRequest } from '../tickets/store'
import { StatusPreview, SEV_TONE, publicUpdates } from './status'
import { useStore, toast, toastUndo } from '../settings/toast'
import { chatAppsStore } from '../integrations/store'

const DONE_STATUS = ['Resolved', 'Closed']
const slug = (id) => id.toLowerCase()
/** Docs deep link: /docs/<space>?doc=<slug of the page title>. */
export const docHref = (title, space = 'engineering') => `/docs/${space}?doc=${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

export default function Active() {
  const req = (findSection('tickets')?.label || 'Requests').toLowerCase()
  const chat = findSection('inbox')?.label || 'Conversations'
  const state = useIncidentState()
  const open = openIncidents(state)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const wanted = params.get('incident')
  const inc = open.find((i) => i.id === wanted) ?? open[0]
  const [declare, setDeclare] = useState(null) // null | { alertId? }
  const [preview, setPreview] = useState(false)
  const [settings, setSettings] = useState(false)

  // A link to an incident that is already resolved belongs to History.
  useEffect(() => {
    if (wanted && !open.some((i) => i.id === wanted) && state.incidents.some((i) => i.id === wanted)) navigate(`/incidents/history?incident=${wanted}`, { replace: true })
  }, [wanted]) // eslint-disable-line react-hooks/exhaustive-deps

  const affected = componentsOf(state).filter((c) => c.status !== 'Operational')
  const subtitle = affected.length ? `status.acme.com · ${affected.map((c) => `${c.name}: ${c.status.toLowerCase()}`).join(', ')}` : 'status.acme.com · All systems operational'

  return (
    <div>
      <PageHeader title="Active incidents" subtitle={subtitle}
        actions={<>
          <Button icon={ExternalLink} onClick={() => setPreview(true)}>View status page</Button>
          <Button variant="primary" icon={Siren} onClick={() => setDeclare({})}>Declare incident</Button>
          <Button variant="ghost" iconOnly icon={Settings} aria-label="Incident settings" onClick={() => setSettings(true)} />
        </>} />

      {open.length > 1 && (
        <div className="inc-picks" role="tablist" aria-label="Open incidents">
          {open.map((i) => (
            <button key={i.id} type="button" role="tab" aria-selected={i.id === inc.id} className="inc-pick" onClick={() => setParams({ incident: i.id })}>
              <span className="row"><span className="ez-mono inc-id">{i.id}</span><Chip tone={SEV_TONE[i.sev]}>{i.sev}</Chip></span>
              <span className="ez-row-title truncate">{i.title}</span>
              <span className="ez-meta">{i.stage} · <span className="ez-mono">{incidentDuration(i)}</span></span>
            </button>
          ))}
        </div>
      )}

      <div className="grid g21">
        {inc ? <Incident key={inc.id} inc={inc} req={req} chat={chat} /> : (
          <Panel>
            <Empty icon={CircleCheck} title="No active incidents" action={<Button onClick={() => navigate('/incidents/history')}>View history</Button>}>
              All systems are operational. Declare an incident when something breaks, or from an alert on the right.
            </Empty>
          </Panel>
        )}
        <div className="stack">
          {inc && <Details key={inc.id} inc={inc} />}
          <Panel pad={false} title="Alerts · last 24h">
            {state.alerts.map((a) => (
              <div key={a.id} className="inc-row">
                <Activity strokeWidth={1.8} size={14} className={a.resolved ? 'faint' : a.linked ? 'warn' : 'bad'} aria-hidden="true" />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="small truncate">{a.text}</div>
                  <div className="ez-meta">{a.src} · <span className="ez-mono">{a.at}</span></div>
                </div>
                {a.linked ? <button type="button" className="inc-a ez-mono small" onClick={() => navigate(open.some((i) => i.id === a.linked) ? `/incidents/active?incident=${a.linked}` : `/incidents/history?incident=${a.linked}`)}>{a.linked}</button>
                  : a.resolved ? <span className="ez-meta">Auto-resolved</span>
                    : <Button size="sm" onClick={() => setDeclare({ alertId: a.id })}>Declare</Button>}
              </div>
            ))}
          </Panel>
        </div>
      </div>

      {declare && <DeclareDialog alert={state.alerts.find((a) => a.id === declare.alertId)} onClose={() => setDeclare(null)} onDone={(id) => setParams({ incident: id })} />}
      <StatusPreview open={preview} onClose={() => setPreview(false)} />
      {settings && <IncidentSettings open onClose={() => setSettings(false)} />}
    </div>
  )
}

/* ---------------- one incident: stages, timeline, composer, linked requests ---------------- */
function Incident({ inc, req, chat }) {
  const navigate = useNavigate()
  const requests = useRequests()
  const [{ slack }] = useStore(chatAppsStore)
  const [tab, setTab] = useState('timeline')
  const [mode, setMode] = useState('public')
  const [text, setText] = useState('')
  const [stage, setStage] = useState(inc.stage) // stage the next update will set; nothing changes until it is posted
  const [banner, setBanner] = useState(true)
  const [email, setEmail] = useState(true)
  const [resolving, setResolving] = useState(false)
  const state = useIncidentState()
  const [ai] = useAi()
  const applyTemplate = (t) => { setText(fillTemplate(t.text, inc, state)); if (t.stage !== 'Resolved') setStage(t.stage); setMode('public') }
  /** Built-in AI writes a customer-facing update from the timeline (incident.io). One credit. */
  const draftWithAi = () => {
    if (!spendCredits(1)) { toast('Out of AI credits', { label: 'Add credits', onClick: () => navigate(AI_SETTINGS_HREF) }); return }
    const comp = inc.component ? componentName(inc.component) : inc.comps
    const next = STAGES[Math.min(2, STAGES.indexOf(inc.stage) + 1)]
    setMode('public'); setStage(next)
    setText(next === 'Monitoring'
      ? `A fix for ${comp} is live. Delayed items are being sent again and should arrive within the hour. We are watching closely.`
      : `We found what is causing problems with ${comp} in ${inc.product} and are working on a fix. We will post another update within 30 minutes.`)
    toast('Draft written from the timeline. Check it before you post')
  }
  const linked = inc.requests.map((id) => requests.find((r) => r.id === id)).filter(Boolean)
  const toClose = linked.filter((r) => !DONE_STATUS.includes(r.status))
  const channel = `#${slug(inc.id)}`
  const compName = inc.component ? componentName(inc.component) : null

  const post = () => {
    const msg = text.trim()
    if (!msg) return
    if (mode === 'public') {
      postUpdate(inc.id, { stage, text: msg, banner })
      const subs = inc.component ? subscribersFor(inc.component, state).length : 0
      toast(`Status page updated (${stage})${banner ? `, ${chat.toLowerCase()} widget banner updated` : ''}${email && inc.affected ? `, ${inc.affected} affected customers emailed` : ''}${subs ? `, subscribers to ${componentName(inc.component)} told` : ''}`)
    } else {
      addTimeline(inc.id, { kind: 'internal', who: 'Rafi Hasan', text: msg })
      toast(slack.incidentChannel ? `Note added and posted to ${channel}` : 'Note added')
    }
    setText('')
  }

  const resolve = () => {
    const before = incidentsStore.get()
    const was = toClose.map((r) => ({ id: r.id, status: r.status, updated: r.updated, incidentNote: r.incidentNote }))
    const n = was.length
    const allClear = state.templates.find((t) => t.stage === 'Resolved')
    resolveIncident(inc.id, DEMO.time, allClear ? fillTemplate(allClear.text, inc, state) : `${inc.title}: this is fixed and everything is back to normal.`)
    patchIncident(inc.id, { closedRequests: was.map((r) => r.id) }) // so a reopen can reopen them too
    was.forEach((r) => patchRequest(r.id, { status: 'Resolved', updated: 'Just now', incidentNote: `Resolved with incident ${inc.id} at ${DEMO.time}` }))
    addTimeline(inc.id, { kind: 'internal', who: 'EzyDesk', text: `${n ? `${n} linked ${n === 1 ? req.replace(/s$/, '') : req} resolved (${was.map((r) => `#${r.id}`).join(', ')}). ` : ''}${compName ? `${compName} set back to Operational. ` : ''}${inc.sev === 'SEV-3' ? '' : 'Post-incident review due Thu 19 Nov.'}`.trim() })
    toastUndo(`${inc.id} resolved${n ? `. ${n} linked ${n === 1 ? req.replace(/s$/, '') : req} resolved` : ''}`,
      () => { incidentsStore.set(before); was.forEach(({ id, ...old }) => patchRequest(id, old)) })
    navigate(`/incidents/history?incident=${inc.id}`)
  }

  return (
    <Panel pad={false}
      title={<span className="row"><span className="ez-mono inc-id">{inc.id}</span>{inc.title}</span>}
      actions={<>
        <Button size="sm" icon={Video} onClick={() => navigate(`/meeting/room?incident=${inc.id}&title=${encodeURIComponent(`${inc.id} · ${inc.title}`)}`)}>Start meeting</Button>
        <Button size="sm" icon={CircleCheck} onClick={() => setResolving(true)}>Resolve</Button>
      </>}>
      <ol className="inc-stages" aria-label={`Stage: ${inc.stage}`}>
        {STAGES.map((s, i) => (
          <li key={s} className={cx('inc-stage', STAGES.indexOf(inc.stage) >= i && 'done', inc.stage === s && 'cur')} aria-current={inc.stage === s ? 'step' : undefined}>
            <span className="inc-stage-dot" />{s}
          </li>
        ))}
      </ol>
      <div className="inc-tabs">
        <Tabs value={tab} onChange={setTab} items={[{ id: 'timeline', label: 'Timeline' }, { id: 'linked', label: `Linked ${req}` }]} />
      </div>
      {tab === 'timeline' ? (
        <>
          <div className="inc-timeline">
            {(inc.timeline ?? []).map((e, i) => (
              <div key={i} className={cx('inc-ev', e.kind)}>
                <div className="inc-ev-at ez-mono">{e.at}</div>
                <div className="inc-ev-line" />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row small">
                    <b>{e.who}</b>
                    {e.kind === 'public' && <Chip tone="info">Status update · {e.stage}</Chip>}
                    {e.kind === 'alert' && <Chip tone="bad">Alert</Chip>}
                    {e.kind === 'internal' && <span className="ez-meta">Internal</span>}
                  </div>
                  <p className="small inc-ev-text">{e.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="inc-composer">
            <div className="row between wrap inc-composer-head">
              <Segmented items={[{ id: 'public', label: 'Status update' }, { id: 'internal', label: 'Internal note' }]} value={mode} onChange={setMode} />
              {mode === 'public' && (
                <div className="row">
                <Menu align="right" width={260} trigger={<Button size="sm" variant="ghost" icon={FileStack}>Use template</Button>}>
                  {STAGES.map((st) => {
                    const list = state.templates.filter((t) => t.stage === st && st !== 'Resolved')
                    return list.length ? [<MenuLabel key={st}>{st}</MenuLabel>, ...list.map((t) => <MenuItem key={t.id} onClick={() => applyTemplate(t)}>{t.name}</MenuItem>)] : null
                  })}
                  <MenuSep />
                  <MenuItem icon={Sparkles} onClick={draftWithAi} right={<span className="ez-meta">1 credit</span>}>Draft from the timeline</MenuItem>
                  <div className="xs muted inc-menu-note">{aiSourceLine(ai)}</div>
                </Menu>
                <label className="row small"><span className="muted">Stage</span>
                  <select className="select inc-mini" value={stage === 'Resolved' ? 'Monitoring' : stage} onChange={(e) => setStage(e.target.value)}>{STAGES.slice(0, 3).map((s) => <option key={s}>{s}</option>)}</select>
                </label>
                </div>
              )}
            </div>
            <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} aria-label={mode === 'public' ? 'Status update' : 'Internal note'}
              placeholder={mode === 'public' ? 'What customers see on the status page and in notifications' : `Only the incident team sees this.${slack.incidentChannel ? ` Also posted to ${channel}.` : ''}`} />
            <div className="row between wrap inc-composer-foot">
              {mode === 'public' ? (
                <div className="row wrap small inc-notify">
                  <span className="row"><Checkbox checked={banner} onChange={setBanner} label={`${chat} widget banner`} />{chat} widget banner</span>
                  {inc.affected > 0 && <span className="row"><Checkbox checked={email} onChange={setEmail} label="Email affected customers" />Email <span className="ez-mono">{inc.affected}</span> affected customers</span>}
                </div>
              ) : <span />}
              <Button size="sm" disabled={!text.trim()} onClick={post}>{mode === 'public' ? 'Post update' : 'Add note'}</Button>
            </div>
          </div>
        </>
      ) : (
        <div>
          {linked.length === 0 && <Empty icon={MessageSquare} title={`No linked ${req}`}>Tag a request with <span className="ez-mono">{inc.id}</span> to link it. Linked {req} are resolved with the incident.</Empty>}
          {linked.map((r) => {
            const t = threadFor({ email: r.contact?.email, name: r.contact?.name })
            const done = DONE_STATUS.includes(r.status)
            return (
              <div key={r.id} className="inc-row">
                <button type="button" className="inc-a ez-mono" onClick={() => navigate(requestHref(r.id))}>#{r.id}</button>
                <span className="grow truncate small">{r.subject}</span>
                {t ? <button type="button" className="inc-a small" onClick={() => navigate(threadHref(t))}>{r.contact.name} · chat</button> : <span className="small muted">{r.contact?.name}</span>}
                <Chip tone={done ? 'ok' : 'acc'}>{r.status}</Chip>
              </div>
            )
          })}
          {inc.affected > 0 && linked.length > 0 && <div className="inc-row xs muted"><span><span className="ez-mono">{inc.affected}</span> customers are affected; <span className="ez-mono">{linked.length}</span> of them wrote in. Linked {req} are resolved when the incident is resolved.</span></div>}
        </div>
      )}
      <Confirm open={resolving} onClose={() => setResolving(false)} onConfirm={resolve} title={`Resolve ${inc.id}?`} confirmLabel="Resolve incident">
        Posts a Resolved update to the status page{toClose.length ? `, resolves ${toClose.length} linked ${toClose.length === 1 ? req.replace(/s$/, '') : req} (${toClose.map((r) => `#${r.id}`).join(', ')})` : ''}{compName ? ` and sets ${compName} back to Operational` : ''}. The incident moves to History.
      </Confirm>
    </Panel>
  )
}

/* ---------------- details panel ---------------- */
function Details({ inc }) {
  const navigate = useNavigate()
  const state = useIncidentState()
  const { cards } = useBoards()
  const names = TEAM.map((m) => m.name)
  const next = state.oncall.policy.steps.find((s) => s.after > 0)
  const nextWho = next ? (next.target === 'primary' ? onCallNow(state).primary : next.target === 'secondary' ? onCallNow(state).secondary : next.target) : null
  const ack = () => { acknowledgeIncident(inc.id); toast(`${inc.id} acknowledged. Escalation stopped`) }
  const [{ slack, discord }] = useStore(chatAppsStore)
  const card = cards.find((c) => c.id === inc.card)
  const responders = [...new Set([inc.lead, inc.comms, ...Object.values(inc.people ?? {})].filter(Boolean))]
  const compName = inc.component ? componentName(inc.component) : inc.comps
  return (
    <Panel title="Details">
      <div className="stack sm">
        <div className="inc-prop"><span>Severity</span><Chip tone={SEV_TONE[inc.sev]}>{SEV_LABEL[inc.sev] ?? inc.sev}</Chip></div>
        <div className="inc-prop"><span>Page</span>{inc.ack
          ? <span className="small">Acknowledged by {inc.ack.by.split(' ')[0]} · <span className="ez-mono">{inc.ack.at}</span></span>
          : <span className="row small"><Chip tone="warn">Not acknowledged</Chip><Button size="sm" icon={BellRing} onClick={ack}>Acknowledge</Button></span>}</div>
        {!inc.ack && nextWho && <div className="xs muted">Escalates to {nextWho} after <span className="ez-mono">{next.after}</span> min without an acknowledgement.</div>}
        {state.roles.map((r) => {
          const who = roleHolder(inc, r.id)
          return (
            <div key={r.id} className="inc-prop"><span title={r.desc}>{r.name}</span>
              <select className="select inc-mini" aria-label={r.name} value={who ?? ''} onChange={(e) => { setRole(inc.id, r.id, e.target.value); toast(e.target.value ? `${e.target.value} is ${r.name.toLowerCase()} on ${inc.id}` : `${r.name} cleared`) }}>
                {!r.required && <option value="">Not set</option>}
                {names.map((n) => <option key={n} value={n}>{n}{r.id === 'lead' && onCallNow(state).primary === n ? ' · on-call' : ''}</option>)}
              </select>
            </div>
          )
        })}
        {state.fields.map((f) => (
          <div key={f.id} className="inc-prop"><span>{f.name}</span>
            <select className="select inc-mini" aria-label={f.name} value={inc.fields?.[f.id] ?? ''} onChange={(e) => setIncidentField(inc.id, f.id, e.target.value)}>
              <option value="">Not set</option>
              {f.options.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
        ))}
        <div className="inc-prop"><span>Started</span><span className="small ez-mono">{inc.started} · {incidentDuration(inc)}</span></div>
        <div className="inc-prop"><span>Affected</span><span className="row" style={{ gap: 4 }}>{compName && <Chip tone="warn">{compName}</Chip>}<Chip>{inc.product}</Chip></span></div>
      </div>
      <div className="divider" />
      <div className="stack sm">
        {inc.card && <button type="button" className="inc-link" onClick={() => navigate(cardHref(inc.card))}><SquareKanban strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">Card <span className="ez-mono">{inc.card}</span>{card ? ` · ${getBoard(card.space)?.name ?? ''}` : ''}</span>{card && <Chip tone="info">{card.status}</Chip>}</button>}
        {slack.incidentChannel && <button type="button" className="inc-link" onClick={() => toast(`Opens #${slug(inc.id)} in Slack`)}><Hash strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">{slug(inc.id)} on Slack{slack.inviteResponders ? ' · responders invited' : ''}</span>{slack.inviteResponders && <span className="ez-meta"><span className="ez-mono">{responders.length}</span> people</span>}</button>}
        {discord.incidentAlerts && <button type="button" className="inc-link" onClick={() => toast(`Opens the ${inc.id} ${discord.incidentThread ? 'thread' : 'alert'} in ${discord.incidentChannel} on Discord`)}><MessageSquare strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">{discord.incidentThread ? 'Thread' : 'Alert'} in {discord.incidentChannel} on Discord</span>{discord.incidentThread && <span className="ez-meta"><span className="ez-mono">{publicUpdates(inc).length}</span> updates</span>}</button>}
        {inc.runbook && <button type="button" className="inc-link" onClick={() => navigate(docHref(inc.runbook))}><FileText strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">Runbook · {inc.runbook}</span><span className="ez-meta">Team Docs</span></button>}
      </div>
    </Panel>
  )
}

/* ---------------- declare ---------------- */
function DeclareDialog({ alert, onClose, onDone }) {
  const state = useIncidentState()
  const comps = componentsOf(state)
  const [{ slack, discord }] = useStore(chatAppsStore)
  const [title, setTitle] = useState(alert ? alert.text.replace(/^[\w-]+: /, '') : '')
  const [sev, setSev] = useState('SEV-3')
  const [comp, setComp] = useState(alert?.component ?? comps[0]?.id)
  const c = comps.find((x) => x.id === comp)
  // System-issue cards for Acme Pay go to the Billing board, everything else to Web App.
  const boardId = c?.group === 'Acme Pay' ? 'billing-board' : 'web-app'
  const board = getBoard(boardId)
  const lead = onCallNow(state).primary
  const id = nextIncidentId()
  const first = state.oncall.policy.steps[0]

  const submit = () => {
    const name = title.trim()
    const cardId = addCard(boardId, null, name, {
      labels: [`${boardId}:System issue`], priority: sev === 'SEV-1' ? 'Urgent' : sev === 'SEV-2' ? 'High' : 'Medium', members: [lead], tags: [id],
      description: `System issue for incident ${id}. Declared by Rafi Hasan on ${DEMO.short} at ${DEMO.time}.`,
    })
    addIncident({
      id, title: name, sev, product: c?.group ?? 'Shared', stage: 'Investigating', started: `Today ${DEMO.time}`, startedMin: DEMO.minutes, resolvedAt: null,
      lead, comms: 'Rafi Hasan', component: c?.id, comps: c?.name, card: cardId, requests: [], affected: 0, message: '', ack: null, people: {}, fields: alert ? { detected: alert.src === 'Spike detection' ? 'Spike detection' : 'Monitor' } : {},
      timeline: [
        ...(alert ? [{ kind: 'alert', who: alert.src, at: alert.at, text: alert.text }] : []),
        { kind: 'internal', who: 'Rafi Hasan', at: DEMO.time, text: `Incident declared (${SEV_LABEL[sev]}). System-issue card ${cardId} created on the ${board.name} board.` },
        { kind: 'internal', who: 'EzyDesk', at: DEMO.time, text: `${lead} paged as on-call by ${(first?.how ?? ['Push']).join(', ').toLowerCase()}.${slack.incidentChannel ? ` Slack channel #${slug(id)} created${slack.inviteResponders ? `. Responders invited: ${lead}, Rafi Hasan` : ''}.` : ''}` },
        ...(discord.incidentAlerts ? [{ kind: 'internal', who: 'EzyDesk', at: DEMO.time, text: `Alert posted to ${discord.incidentChannel} on Discord.${discord.incidentThread ? ' Updates go in a thread under it.' : ''}` }] : []),
      ],
    })
    if (alert) incidentsStore.set((s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === alert.id ? { ...a, linked: id } : a)) }))
    onClose(); onDone(id)
    toast(`${id} declared. Card ${cardId} created on ${board.name}`)
  }

  return (
    <Modal open onClose={onClose} title="Declare incident" width={540}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Bell} disabled={!title.trim()} onClick={submit}>Declare incident</Button></>}>
      <div className="stack">
        <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is broken, in a few words" autoFocus /></Field>
        <div className="grid g2">
          <Field label="Severity"><select className="vela-input ez-kit-control ez-kit-select select" value={sev} onChange={(e) => setSev(e.target.value)}>{SEVERITIES.map((s) => <option key={s} value={s}>{SEV_LABEL[s]}</option>)}</select></Field>
          <Field label="Affected component"><select className="vela-input ez-kit-control ez-kit-select select" value={comp} onChange={(e) => setComp(e.target.value)}>{comps.map((x) => <option key={x.id} value={x.id}>{x.group} · {x.name}</option>)}</select></Field>
        </div>
        <div className="small muted stack sm">
          <span className="row"><Siren strokeWidth={1.8} size={14} aria-hidden="true" />Opens as <span className="ez-mono">{id}</span>, stage Investigating, lead {lead} (on-call today)</span>
          <span className="row"><SquareKanban strokeWidth={1.8} size={14} aria-hidden="true" />Creates a system-issue card on the {board.name} board</span>
          {slack.incidentChannel && <span className="row"><Hash strokeWidth={1.8} size={14} aria-hidden="true" />Opens a Slack channel{slack.inviteResponders ? ' and invites the responders (on-call, lead, comms)' : ''}</span>}
          {discord.incidentAlerts && <span className="row"><Megaphone strokeWidth={1.8} size={14} aria-hidden="true" />Posts an alert to {discord.incidentChannel} on Discord{discord.incidentThread ? ', with a thread for updates' : ''}</span>}
          <span className="row"><MessageSquare strokeWidth={1.8} size={14} aria-hidden="true" />The status page stays unchanged until you post an update</span>
        </div>
      </div>
    </Modal>
  )
}
