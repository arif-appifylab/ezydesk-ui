import './support.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search, Send, StickyNote, UserPlus, Eye, Link2, CheckCircle2, RotateCcw, ThumbsUp, Plus, GitMerge,
  ExternalLink, MessageSquareReply, Flag, Lightbulb,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Avatar, Panel, KpiRow, Segmented, Input, Textarea, Field, Modal, Drawer,
  Menu, MenuItem, MenuLabel, Empty,
} from '../../../../components/ui'
import { STAFF, STAFF_ME } from '../../data'
import { toast, toastUndo } from '../../Shell'
import { ConfirmModal, ImpersonateDialog, OrgLink, StatusChip, SelectV, Meter, Health, useOrgs } from '../../admin-kit'
import { useLimits, limitsOf, usageOf, creditsOf, useCreditGrants } from '../../store'
import {
  useSupport, useSupportUi, patchSupportRequest, addSupportMessage, addSupportRequest, supportHref,
  FEATURE_COLS as COLS, addFeature, patchFeature, mergeFeatures, patchNps,
} from './store'

/* ---------------- data ---------------- */
const ORG_ERRORS = {
  'daraz-mart': [{ t: '09:38', text: 'WhatsApp webhook queue for their number backed up (1,240)', tone: 'warn' }, { t: '08:31', text: 'Meta Cloud API 429 rate limit, 14 times', tone: 'bad' }],
  kite: [{ t: '08:52', text: 'Import job stopped at item limit (2,000)', tone: 'warn' }],
  hoshi: [{ t: '16 Nov', text: 'AI agent language detection fell back to default, 12 times', tone: 'warn' }],
  rossi: [{ t: '06:00', text: 'Widget script blocked by CSP on rossilabs.it/checkout', tone: 'bad' }],
  shikho: [{ t: '15 Nov', text: 'Campaign send job timed out, retried', tone: 'warn' }],
}
const AREAS = ['Channels', 'Inbox', 'Requests', 'AI & MCP', 'Integrations', 'Reports', 'Help center', 'Campaigns', 'Account']
const VIEWS = [['open', 'Open'], ['mine', 'Mine'], ['unassigned', 'Unassigned'], ['pending', 'Pending'], ['resolved', 'Resolved']]
const EMPTY_VIEW = {
  open: ['No open requests', 'New requests from organizations show here.'],
  mine: ['Nothing assigned to you', 'Requests you take or are given show here.'],
  unassigned: ['Every request has an owner', 'Requests nobody has taken yet show here.'],
  pending: ['Nothing is waiting on an organization', 'Requests you replied to wait here until the org answers.'],
  resolved: ['No resolved requests yet', 'Resolved requests stay here and can be reopened.'],
}
const cap = (s) => s[0].toUpperCase() + s.slice(1)

const prTone = { high: 'bad', normal: undefined, low: undefined }
const stTone = { open: 'info', pending: 'warn', resolved: 'ok' }

/* ---------------- inbox ---------------- */
function OrgContext({ thread, others, onLink, onImpersonate, onOpen }) {
  const [orgs] = useOrgs()
  const limits = useLimits()
  const grants = useCreditGrants()
  const o = thread.org ? orgs.find((x) => x.id === thread.org) : null
  if (!o) {
    return (
      <aside className="adm-support-side">
        <div className="adm-support-side-sec">
          <div className="muted small adm-support-side-label">Sender</div>
          <div className="row"><Avatar name={thread.from} size={28} /><div className="grow"><b>{thread.from}</b><div className="muted small truncate">{thread.email}</div></div></div>
        </div>
        <div className="adm-support-side-sec">
          <Empty icon={Link2} title="Not linked to an organization" action={<Button size="sm" icon={Link2} onClick={onLink}>Link to organization</Button>}>
            The sender's email did not match any workspace member.
          </Empty>
        </div>
      </aside>
    )
  }
  const errs = ORG_ERRORS[o.id] ?? []
  const lim = limitsOf(o, limits)
  const use = usageOf(o)
  const cr = creditsOf(o, limits, grants)
  return (
    <aside className="adm-support-side">
      <div className="adm-support-side-sec">
        <div className="row between adm-support-side-top">
          <OrgLink id={o.id} sub={o.domain} />
          <StatusChip status={o.status} />
        </div>
        {o.status === 'suspended' && <div className="small muted adm-support-side-note">Suspended{o.suspendedOn ? ` on ${o.suspendedOn}` : ''}{o.suspendReason ? `: ${o.suspendReason}` : ''}</div>}
        <div className="row wrap adm-support-side-actions">
          <Button size="sm" icon={Eye} onClick={onImpersonate}>Impersonate</Button>
          <Link to={`/orgs/all?org=${o.id}`} className="vela-btn vela-btn--ghost vela-btn--sm"><ExternalLink strokeWidth={1.8} aria-hidden="true" />Open org</Link>
          <Button size="sm" variant="ghost" iconOnly icon={Link2} onClick={onLink} aria-label="Link to a different organization" title="Link to a different organization" />
        </div>
      </div>
      <div className="adm-support-side-sec">
        <div className="muted small adm-support-side-label">Organization</div>
        <dl className="adm-support-kv">
          <dt>Type</dt><dd>{o.type}</dd>
          <dt>Country</dt><dd>{o.country}</dd>
          <dt>Owner</dt><dd>{o.owner}</dd>
          <dt>Created</dt><dd>{o.created}</dd>
          {o.trialEnds && o.status === 'trial' && <><dt>Trial ends</dt><dd>{o.trialEnds}</dd></>}
          {o.deletionOn && o.status === 'deletion' && <><dt>Deletion</dt><dd>{o.deletionOn}</dd></>}
          <dt>Health</dt><dd><Health value={o.health} /></dd>
        </dl>
      </div>
      <div className="adm-support-side-sec">
        <div className="row between adm-support-side-label"><span className="muted small">Usage against limits</span><Link className="small" to="/limits/overrides">Open limits</Link></div>
        <div className="stack sm">
          {[['Seats', 'seats'], ['Chats, last 30 days', 'chats']].map(([label, k]) => (
            <div key={k}><div className="small">{label}</div><Meter used={use[k]} limit={lim[k]} compact /></div>
          ))}
          <div><div className="small">AI credits this month</div>{cr.ownKey ? <div className="small muted">Own {cr.provider} API key, credits not used</div> : <Meter used={cr.used} limit={cr.included + cr.added} compact />}</div>
        </div>
      </div>
      <div className="adm-support-side-sec">
        <div className="muted small adm-support-side-label">Recent errors</div>
        {errs.length === 0 && <div className="small muted">No errors in the last 7 days.</div>}
        {errs.map((e, i) => (
          <div key={i} className="adm-support-err"><Dot tone={e.tone} /><span className="grow small">{e.text}</span><span className="xs faint">{e.t}</span></div>
        ))}
      </div>
      <div className="adm-support-side-sec">
        <div className="muted small adm-support-side-label">Other requests from this organization</div>
        {others.length === 0 && <div className="small muted">None</div>}
        {others.map((t) => (
          <button key={t.id} className="adm-support-other" onClick={() => onOpen(t.id)}>
            <span className="xs faint">{t.id}</span><span className="truncate grow">{t.subject}</span><Chip tone={stTone[t.status]}>{cap(t.status)}</Chip>
          </button>
        ))}
      </div>
    </aside>
  )
}

function Inbox() {
  const { requests: threads } = useSupport()
  const [orgs] = useOrgs()
  const [ui, setUi] = useSupportUi()
  const { view, q, mode } = ui
  const [params, setParams] = useSearchParams()
  const [linking, setLinking] = useState(false)
  const [linkTo, setLinkTo] = useState('acme')
  const [imp, setImp] = useState(null)
  const orgName = (t) => (t.org ? orgs.find((o) => o.id === t.org)?.name ?? t.org : t.email ?? t.from)

  // A link such as /support/inbox?thread=S-2291 opens exactly that request, in the view it belongs to.
  const want = params.get('thread')
  const own = useRef(null) // the id this page put in the URL itself (no view jump for those)
  useEffect(() => {
    const t = want && threads.find((x) => x.id === want)
    if (!t || own.current === want) return
    setUi({ sel: t.id, view: t.status, q: '' })
    if (t.unread) patchSupportRequest(t.id, { unread: false })
  }, [want]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = threads.filter((t) => {
    if (view === 'mine' && (t.assignee !== STAFF_ME.name || t.status === 'resolved')) return false
    if (view === 'unassigned' && (t.assignee || t.status === 'resolved')) return false
    if (['open', 'pending', 'resolved'].includes(view) && t.status !== view) return false
    return `${t.subject} ${t.from} ${orgName(t)} ${t.id}`.toLowerCase().includes(q.toLowerCase())
  })
  const cur = threads.find((t) => t.id === ui.sel) ?? list[0]
  const draft = (cur && ui.drafts[cur.id]) || ''
  const setDraft = (text) => setUi({ drafts: { ...ui.drafts, [cur.id]: text } })
  const select = (id) => {
    setUi({ sel: id })
    patchSupportRequest(id, { unread: false })
    own.current = id
    setParams({ thread: id }, { replace: true })
  }
  const send = () => {
    if (!draft.trim() || !cur) return
    const wasOpen = cur.status === 'open'
    addSupportMessage(cur.id, { text: draft.trim(), kind: mode === 'note' ? 'note' : 'staff' })
    setDraft('')
    toast(mode === 'note' ? 'Internal note added' : `Reply emailed to ${cur.from}${wasOpen ? '; request is now pending' : ''}`)
  }
  const resolve = () => {
    const prev = cur.status
    patchSupportRequest(cur.id, { status: 'resolved' })
    toastUndo(`${cur.id} resolved`, () => patchSupportRequest(cur.id, { status: prev }))
  }
  const [emptyTitle, emptyText] = q ? ['No requests match your search', 'Try another word, or clear the search.'] : EMPTY_VIEW[view]

  return (
    <>
      <PageHeader title="Support inbox" subtitle="Requests organizations email to the EzyDesk team. Replies go back to the requester by email." />
      <div className="adm-support-inbox">
        <div className="adm-support-list">
          <div className="adm-support-list-head">
            <Input icon={Search} placeholder="Search requests" aria-label="Search requests" value={q} onChange={(e) => setUi({ q: e.target.value })} />
            <div className="vela-tabs adm-support-views" role="tablist" aria-label="Views">
              {VIEWS.map(([id, l]) => (
                <button key={id} role="tab" aria-selected={view === id} className="vela-tab" onClick={() => setUi({ view: id })}>{l}</button>
              ))}
            </div>
          </div>
          <div className="adm-support-list-body">
            {list.length === 0 && <Empty title={emptyTitle}>{emptyText}</Empty>}
            {list.map((t) => (
              <button key={t.id} className={`adm-support-thread ${cur?.id === t.id ? 'on' : ''}`} aria-current={cur?.id === t.id ? 'true' : undefined} onClick={() => select(t.id)}>
                <div className="row between">
                  <span className="row truncate small adm-support-thread-org">{t.unread && <Dot tone="info" />}<b className="truncate">{orgName(t)}</b></span>
                  <span className="xs faint adm-support-thread-when">{t.updated.replace('Today ', '')}</span>
                </div>
                <div className={`truncate adm-support-thread-subject ${t.unread ? 'strong' : ''}`}>{t.subject}</div>
                <div className="row adm-support-thread-meta">
                  <span className="xs faint">{t.id}</span>
                  <Chip>{t.topic}</Chip>
                  {t.priority === 'high' && <Chip tone="bad">High</Chip>}
                  <span className="grow" />
                  {t.assignee ? <Avatar name={t.assignee} size={18} /> : <span className="xs faint">Unassigned</span>}
                </div>
              </button>
            ))}
          </div>
        </div>

        {cur ? (
          <div className="adm-support-conv">
            <div className="adm-support-conv-head">
              <div className="adm-support-conv-title">
                <div className="ez-section-title">{cur.subject}</div>
                <div className="adm-support-conv-meta">
                  <span>{cur.id}</span><span>·</span><span>{cur.from}, {cur.role}</span><span>·</span>
                  <span>{cur.assignee ? `Assigned to ${cur.assignee}` : 'Unassigned'}</span>
                  <Chip tone={stTone[cur.status]}>{cap(cur.status)}</Chip>
                  <Chip tone={prTone[cur.priority]}>{cap(cur.priority)} priority</Chip>
                  {cur.source && <Chip>{cur.source}</Chip>}
                </div>
              </div>
              <span className="grow" />
              <Menu align="right" width={220} trigger={<Button size="sm" icon={UserPlus}>{cur.assignee ? 'Reassign' : 'Assign'}</Button>}>
                <MenuLabel>Assign to staff</MenuLabel>
                {STAFF.map((s) => <MenuItem key={s.name} right={cur.assignee === s.name ? <Dot tone="ok" /> : null} onClick={() => { patchSupportRequest(cur.id, { assignee: s.name }); toast(`${cur.id} assigned to ${s.name}`) }}>{s.name}<div className="xs faint">{s.role}</div></MenuItem>)}
                {cur.assignee && <MenuItem onClick={() => { const prev = cur.assignee; patchSupportRequest(cur.id, { assignee: null }); toastUndo(`${cur.id} unassigned`, () => patchSupportRequest(cur.id, { assignee: prev })) }}>Unassign</MenuItem>}
              </Menu>
              <Menu align="right" width={170} trigger={<Button size="sm" icon={Flag}>Set priority</Button>}>
                {['high', 'normal', 'low'].map((p) => <MenuItem key={p} right={cur.priority === p ? <Dot tone="ok" /> : null} onClick={() => { patchSupportRequest(cur.id, { priority: p }); toast(`Priority set to ${p}`) }}>{cap(p)}</MenuItem>)}
              </Menu>
              {cur.status === 'resolved'
                ? <Button size="sm" icon={RotateCcw} onClick={() => { patchSupportRequest(cur.id, { status: 'open' }); toast(`${cur.id} reopened`) }}>Reopen</Button>
                : <Button size="sm" icon={CheckCircle2} onClick={resolve}>Resolve</Button>}
            </div>
            <div className="adm-support-msgs">
              {cur.msgs.length === 0 && <Empty title="No messages yet">Write the first reply below.</Empty>}
              {cur.msgs.map((m, i) => (
                <div key={i} className={`adm-support-msg ${m.kind}`}>
                  <Avatar name={m.by} size={26} />
                  <div className="grow adm-support-msg-body">
                    <div className="row small adm-support-msg-head">
                      <b>{m.by}</b>
                      {m.kind === 'staff' && <Chip tone="acc">EzyDesk</Chip>}
                      {m.kind === 'note' && <Chip tone="warn">Internal note</Chip>}
                      <span className="faint xs">{m.at}</span>
                    </div>
                    <div className="adm-support-bubble">{m.text}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className={`adm-support-compose ${mode}`}>
              <div className="row adm-support-compose-top">
                <Segmented value={mode} onChange={(m) => setUi({ mode: m })} items={[{ id: 'reply', label: 'Reply' }, { id: 'note', label: 'Internal note' }]} />
                <span className="xs muted grow">{mode === 'reply' ? `Emailed to ${cur.from}${cur.email ? ` (${cur.email})` : ''}. Their answer comes back to this request.` : 'Only EzyDesk staff can see notes'}</span>
              </div>
              <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={mode === 'reply' ? `Reply to ${cur.from}` : 'Internal note'} placeholder={mode === 'reply' ? `Reply to ${cur.from}` : 'Add a note for the team'} style={{ minHeight: 70 }}
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send() }} />
              <div className="row between adm-support-compose-foot">
                <span className="xs faint">Ctrl + Enter to send</span>
                <Button variant="primary" size="sm" icon={mode === 'note' ? StickyNote : Send} disabled={!draft.trim()} onClick={send}>{mode === 'note' ? 'Add note' : 'Send reply'}</Button>
              </div>
            </div>
          </div>
        ) : <div className="adm-support-conv"><Empty title="No request selected">Pick a request from the list to read it.</Empty></div>}

        {cur && (
          <OrgContext thread={cur} others={threads.filter((t) => cur.org && t.org === cur.org && t.id !== cur.id)} onOpen={select}
            onImpersonate={() => setImp(orgs.find((o) => o.id === cur.org))}
            onLink={() => { setLinkTo(cur.org ?? orgs[0]?.id); setLinking(true) }} />
        )}
      </div>

      <Modal open={linking} onClose={() => setLinking(false)} title="Link to organization" width={440}
        footer={<><Button onClick={() => setLinking(false)}>Cancel</Button><Button variant="primary" onClick={() => {
          const prev = cur.org
          patchSupportRequest(cur.id, { org: linkTo }); setLinking(false)
          toastUndo(`${cur.id} linked to ${orgs.find((o) => o.id === linkTo)?.name}`, () => patchSupportRequest(cur.id, { org: prev }))
        }}>Link request</Button></>}>
        <div className="stack">
          <p className="muted small">Link this request so the organization's details, usage and errors show next to it. The sender is not added to the workspace.</p>
          <Field label="Organization"><SelectV value={linkTo} onChange={setLinkTo} options={orgs.map((o) => ({ value: o.id, label: `${o.name} (${o.domain})` }))} /></Field>
        </div>
      </Modal>
      <ImpersonateDialog org={imp} onClose={() => setImp(null)} reasonHint={cur ? `For example: ${cur.subject.toLowerCase()}` : undefined} ticketHint={cur?.id} />
    </>
  )
}

/* ---------------- feature requests ---------------- */
function Feedback() {
  const { features: reqs } = useSupport()
  const [orgs] = useOrgs()
  const [ui, setUi] = useSupportUi()
  const area = ui.area
  const [open, setOpen] = useState(null)
  const [merge, setMerge] = useState(null)
  const [mergeInto, setMergeInto] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ title: '', area: 'Channels', org: 'acme' })
  const areas = ['All areas', ...new Set(reqs.map((r) => r.area))]
  const cur = reqs.find((r) => r.id === open)
  const name = (id) => orgs.find((o) => o.id === id)?.name ?? id
  const mergeSrc = reqs.find((r) => r.id === merge)
  const mergeDst = reqs.find((r) => r.id === mergeInto)
  const doMerge = () => {
    const merged = mergeFeatures(merge, mergeInto)
    setMerge(null)
    if (!merged) return
    setOpen(merged.id)
    toast(`${merge} merged into ${merged.id}; ${merged.votes.length} organizations now voting`)
  }
  const shown = reqs.filter((r) => area === 'All areas' || r.area === area)

  return (
    <>
      <PageHeader title="Feature requests" subtitle="Ideas organizations sent to support, one vote per organization"
        actions={<><SelectV value={areas.includes(area) ? area : 'All areas'} onChange={(v) => setUi({ area: v })} options={areas} aria-label="Filter by area" style={{ width: 'auto' }} /><Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Add request</Button></>} />
      {shown.length === 0 ? (
        <Panel><Empty icon={Lightbulb} title="No feature requests" action={<Button size="sm" icon={Plus} onClick={() => setCreating(true)}>Add request</Button>}>Add the first one when an organization asks for something.</Empty></Panel>
      ) : (
        <div className="adm-support-board">
          {COLS.map((c) => {
            const items = shown.filter((r) => r.status === c.id).sort((a, b) => b.votes.length - a.votes.length)
            return (
              <div key={c.id} className="adm-support-col">
                <div className="adm-support-col-head"><b>{c.label}</b><span className="faint small">{items.length}</span></div>
                {items.map((r) => (
                  <button key={r.id} className="adm-support-card" onClick={() => setOpen(r.id)} aria-label={`${r.id} ${r.title}, ${r.votes.length} votes`}>
                    <div className="row adm-support-card-top">
                      <span className="adm-support-votes"><ThumbsUp />{r.votes.length}</span>
                      <div className="grow"><div className="strong">{r.title}</div><div className="row xs muted adm-support-card-meta"><span>{r.id}</span>·<span>{r.area}</span></div></div>
                    </div>
                    <div className="row xs muted adm-support-card-orgs">
                      {r.votes.slice(0, 3).map((v) => <Chip key={v}>{name(v)}</Chip>)}{r.votes.length > 3 && <span>+{r.votes.length - 3}</span>}
                    </div>
                  </button>
                ))}
                {items.length === 0 && <div className="small faint adm-support-col-empty">Nothing {c.label.toLowerCase()}</div>}
              </div>
            )
          })}
        </div>
      )}

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur?.id}
        footer={cur && <><Button icon={GitMerge} disabled={reqs.length < 2} onClick={() => { setMerge(cur.id); setMergeInto(reqs.find((r) => r.id !== cur.id)?.id) }} style={{ marginRight: 'auto' }}>Merge into another</Button><Button variant="primary" onClick={() => setOpen(null)}>Close</Button></>}>
        {cur && (
          <div className="stack adm-support-drawer">
            <div><div className="ez-section-title">{cur.title}</div><div className="muted small">{cur.area}</div></div>
            <Field label="Status">
              <Segmented value={cur.status} onChange={(s) => { patchFeature(cur.id, { status: s }); toast(`Status changed to ${COLS.find((c) => c.id === s).label.toLowerCase()}`) }} items={COLS} />
            </Field>
            {cur.status === 'shipped' && <div className="small muted">Mention it in the next changelog entry so the voting organizations hear about it.</div>}
            <Field label="Internal notes"><Textarea value={cur.notes} onChange={(e) => patchFeature(cur.id, { notes: e.target.value })} placeholder="Context for the product team" style={{ minHeight: 70 }} /></Field>
            <div>
              <div className="row between adm-support-votes-head"><b className="small">Voting organizations</b>
                <Menu align="right" width={220} trigger={<Button size="sm" icon={Plus}>Add vote</Button>}>
                  <MenuLabel>Add on behalf of</MenuLabel>
                  {orgs.filter((o) => !cur.votes.includes(o.id)).map((o) => <MenuItem key={o.id} onClick={() => { patchFeature(cur.id, { votes: [...cur.votes, o.id] }); toast(`Vote added for ${o.name}`) }}>{o.name}</MenuItem>)}
                  {orgs.every((o) => cur.votes.includes(o.id)) && <div className="small muted adm-support-col-empty">Every listed organization has voted.</div>}
                </Menu>
              </div>
              {cur.votes.length === 0 ? <Empty icon={ThumbsUp} title="No votes yet">Add a vote when an organization asks for this.</Empty> : (
                <div className="panel adm-support-votelist">
                  {cur.votes.map((v) => {
                    const o = orgs.find((x) => x.id === v)
                    return (
                      <div key={v} className="list-item"><OrgLink id={v} sub={o ? `${o.type} · ${o.seats} seats` : false} /><span className="grow" />
                        <Button size="sm" variant="ghost" onClick={() => { const prev = cur.votes; patchFeature(cur.id, { votes: prev.filter((x) => x !== v) }); toastUndo(`Vote removed for ${name(v)}`, () => patchFeature(cur.id, { votes: prev })) }}>Remove vote</Button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmModal open={!!merge} onClose={() => setMerge(null)} title={`Merge ${merge} into another request?`} confirmLabel="Merge requests" danger reason={false} disabled={!mergeDst} onConfirm={doMerge}
        body={<>The votes of {merge}{mergeSrc ? ` "${mergeSrc.title}"` : ''} move to the request you pick and {merge} is removed. An organization that voted on both counts once. This cannot be undone.</>}>
        <Field label="Merge into"><SelectV value={mergeInto} onChange={setMergeInto} options={reqs.filter((r) => r.id !== merge).map((r) => ({ value: r.id, label: `${r.id} · ${r.title}` }))} /></Field>
      </ConfirmModal>

      <Modal open={creating} onClose={() => setCreating(false)} title="Add feature request" width={460}
        footer={<><Button onClick={() => setCreating(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={() => {
          const row = addFeature({ title: form.title.trim(), area: form.area, org: form.org })
          setCreating(false); setForm({ title: '', area: 'Channels', org: 'acme' }); setUi({ area: 'All areas' })
          toast(`${row.id} added under review`, { label: 'Open', onClick: () => setOpen(row.id) })
        }}>Add request</Button></>}>
        <div className="stack">
          <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What do they want to do?" /></Field>
          <div className="grid g2">
            <Field label="Area"><SelectV value={form.area} onChange={(v) => setForm({ ...form, area: v })} options={AREAS} /></Field>
            <Field label="Requested by"><SelectV value={form.org} onChange={(v) => setForm({ ...form, org: v })} options={orgs.map((o) => ({ value: o.id, label: o.name }))} /></Field>
          </div>
        </div>
      </Modal>
    </>
  )
}

/* ---------------- NPS ---------------- */
// One theme per answer that left a comment (8 of the 9 seeded answers).
const THEMES = [['Too complex for a small team', 2, 'bad'], ['WhatsApp reliability', 1, 'bad'], ['Reports per agent', 1, 'warn'], ['AI agent quality', 1, 'ok'], ['Everything in one place', 1, 'ok'], ['Support speed', 1, 'ok'], ['Onboarding emails', 1, 'ok']]
const kind = (s) => (s >= 9 ? 'promoter' : s >= 7 ? 'passive' : 'detractor')
const SEG_EMPTY = {
  all: ['No answers yet', 'Survey answers show here as they come in.'],
  todo: ['All caught up', 'Every detractor has a follow-up.'],
  promoter: ['No promoters in this period', 'Scores of 9 and 10 show here.'],
  detractor: ['No detractors in this period', 'Scores of 0 to 6 show here.'],
}

function Nps() {
  const { nps: rows } = useSupport()
  const [ui, setUi] = useSupportUi()
  const seg = ui.seg
  const navigate = useNavigate()
  const [follow, setFollow] = useState(null)
  const [msg, setMsg] = useState('')
  const stats = useMemo(() => {
    const p = rows.filter((r) => kind(r.score) === 'promoter').length
    const d = rows.filter((r) => kind(r.score) === 'detractor').length
    return { p, d, pa: rows.length - p - d, nps: rows.length ? Math.round(((p - d) / rows.length) * 100) : 0 }
  }, [rows])
  const dist = Array.from({ length: 11 }, (_, i) => rows.filter((r) => r.score === i).length)
  const max = Math.max(...dist, 1)
  const list = rows.filter((r) => seg === 'all' || kind(r.score) === seg || (seg === 'todo' && !r.followed && r.score <= 6))
  const sendFollowUp = () => {
    const request = addSupportRequest({ org: follow.org, from: follow.by, topic: 'Feedback', source: 'NPS follow-up', subject: `Follow-up on your feedback (score ${follow.score})`, body: msg.trim() })
    patchNps(follow.id, { followed: true, request: request.id })
    setFollow(null)
    toast(`Follow-up emailed to ${follow.by}; ${request.id} opened in the support inbox`, { label: 'Open', onClick: () => navigate(supportHref(request.id)) })
  }

  return (
    <>
      <PageHeader title="NPS & feedback" subtitle="Answers to the survey emailed to org owners and admins 30 days after signup and every quarter" />
      <KpiRow items={[
        { label: 'NPS, last 30 days', value: stats.nps, delta: '+4 vs October', trend: 'up' },
        { label: 'Responses', value: rows.length },
        { label: 'Promoters (9 to 10)', value: stats.p },
        { label: 'Passives (7 to 8)', value: stats.pa },
        { label: 'Detractors (0 to 6)', value: stats.d },
      ]} />
      <div className="grid g21">
        <Panel title="Responses" pad={false} actions={<Segmented value={seg} onChange={(s) => setUi({ seg: s })} items={[{ id: 'all', label: 'All' }, { id: 'todo', label: 'Needs follow-up' }, { id: 'promoter', label: 'Promoters' }, { id: 'detractor', label: 'Detractors' }]} />}>
          {list.length === 0 && <Empty title={SEG_EMPTY[seg][0]}>{SEG_EMPTY[seg][1]}</Empty>}
          {list.map((r) => (
            <div key={r.id} className="adm-support-nps">
              <span className={`adm-support-score ${kind(r.score)}`} aria-label={`Score ${r.score}`}>{r.score}</span>
              <div className="grow adm-support-msg-body">
                <div className="row small adm-support-msg-head"><OrgLink id={r.org} /><span className="muted">{r.by}</span><span className="faint xs">· {r.at}</span></div>
                <div className={r.text ? 'adm-support-nps-text' : 'faint small adm-support-nps-text'}>{r.text || 'No comment left'}</div>
              </div>
              {r.followed
                ? (r.request ? <Link className="vela-btn vela-btn--ghost vela-btn--sm" to={supportHref(r.request)}>Open {r.request}</Link> : <Chip tone="ok">Followed up</Chip>)
                : <Button size="sm" icon={MessageSquareReply} onClick={() => { setFollow(r); setMsg(`Hi ${r.by.split(' ')[0]}, thanks for the score and the note. `) }}>Follow up</Button>}
            </div>
          ))}
        </Panel>
        <div className="stack">
          <Panel title="Score distribution">
            <div className="adm-support-dist">
              {dist.map((n, i) => (
                <div key={i} title={`${n} responses scored ${i}`}><span className={i >= 9 ? 'promoter' : i >= 7 ? 'passive' : 'detractor'} style={{ height: `${(n / max) * 100}%` }} /><small>{i}</small></div>
              ))}
            </div>
          </Panel>
          <Panel title="Common themes">
            {THEMES.map(([t, n, tone]) => (
              <div key={t} className="row between small adm-support-theme"><span className="row"><Dot tone={tone} />{t}</span><span className="muted ez-mono">{n}</span></div>
            ))}
          </Panel>
        </div>
      </div>
      <Modal open={!!follow} onClose={() => setFollow(null)} title={follow ? `Follow up with ${follow.by}` : ''} width={480}
        footer={<><Button onClick={() => setFollow(null)}>Cancel</Button><Button variant="primary" icon={Send} disabled={!msg.trim()} onClick={sendFollowUp}>Send follow-up</Button></>}>
        {follow && (
          <div className="stack">
            <div className="adm-support-quote"><b>{follow.score}</b> {follow.text || 'No comment left'}</div>
            <Field label="Message" hint={`Emailed to ${follow.by}. It also opens a request in the support inbox, so their reply lands there.`}><Textarea value={msg} onChange={(e) => setMsg(e.target.value)} style={{ minHeight: 100 }} /></Field>
          </div>
        )}
      </Modal>
    </>
  )
}

export default function SupportPage({ page }) {
  if (page === 'feedback') return <Feedback />
  if (page === 'nps') return <Nps />
  return <Inbox />
}
