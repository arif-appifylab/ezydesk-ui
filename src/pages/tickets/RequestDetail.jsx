import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { X, Zap, Merge, Split, Paperclip, Sparkles, SquareKanban, MessageSquare, Send, ExternalLink, Clock, Video, Lock, History, CircleCheck, Hash, TriangleAlert, MoreHorizontal, Mail, GitBranch, Link2, Eye, PenLine, ShieldCheck, Users } from 'lucide-react'
import { Button, Chip, Avatar, Select, Menu, MenuItem, MenuLabel, MenuSep, Progress, Input, Tag, Modal, Field, Textarea, cx } from '../../components/ui'
import { useAi, aiSourceLine, spendCredits, aiFeatureOn, AI_SETTINGS_HREF, ADD_CREDITS_HREF, OUT_OF_CREDITS } from '../../data/aiCredits'
import { tagById, PRODUCTS } from '../../data/mock'
import { findSection } from '../../nav'
import { useIncidentState, incidentHref, isOpen as incidentOpen } from '../../data/incidents'
import { cardHref as boardCardHref } from '../projects/toast'
import { STATUSES, PRIORITIES, AGENTS, CATEGORIES, threadFor, macroEffect, policyOf, slaHref, isOpenRequest, COLLISION, aiReplyDraft } from './data'
import { useSla, policyByKey, scheduleName } from './sla'
import { useRequests, addRequest, patchRequest, findRequest, logRequest } from './store'
import { useMacros, countMacroUse } from './macros'
import { useDelegatableAgents, delegateLine } from '../ai/store'
import { createLinkedCard } from './actions'
import { THREADS } from '../inbox/data'
import { threadHref } from '../inbox/links'
import { createStore, useStore, toast, toastUndo } from '../settings/toast'
import { appsStore, chatAppsStore } from '../integrations/store'
import { channelName } from '../integrations/data'
import { ChatThread, ChatMsg, SlackChannelSelect, slackChannelMissing } from '../integrations/chatApps'

// Slack threads opened from a request (side conversations), by request id: { channel, messages: [{ who, at, text }] }.
// Kept at module level so a thread and its replies are still there when the request is opened again.
const slackThreads = createStore({})
const postToSlackThread = (id, msg) => slackThreads.set((s) => (s[id] ? { ...s, [id]: { ...s[id], messages: [...s[id].messages, { at: 'Now', ...msg }] } } : s))
const slackReplyLater = (id, ms, msg) => setTimeout(() => postToSlackThread(id, msg), ms)

// Email side conversations, by request id: [{ id, to, subject, messages: [{ who, at, text }] }]. Team only.
const emailThreads = createStore({})
const postToEmail = (rid, tid, msg) => emailThreads.set((s) => ({ ...s, [rid]: (s[rid] ?? []).map((t) => (t.id === tid ? { ...t, messages: [...t.messages, { at: 'Now', ...msg }] } : t)) }))
let emailSeq = 1

const inboxHref = (id) => { const t = THREADS.find((x) => x.id === id); return t ? threadHref(t) : `/inbox/mine?thread=${id}` }
const first = (n) => n.split(' ')[0]
const ME = 'Rafi Hasan'
/** Who a child request or tracker belongs to: the agent, not the customer (customers never see them). */
const INTERNAL = { name: ME, email: 'rafi@acme.com', company: 'Acme (internal)', country: 'Bangladesh', tag: 'internal' }
const requestLink = (id) => `/tickets/all-open?id=${id}`

// Consecutive internal notes render as one amber block (a note and its replies).
function groupThread(thread) {
  const out = []
  thread.forEach((m) => {
    const prev = out[out.length - 1]
    if (m.kind === 'note' && prev?.kind === 'notes') prev.items.push(m)
    else if (m.kind === 'note') out.push({ kind: 'notes', items: [m] })
    else out.push(m)
  })
  return out
}

// "Next reply" runs only while a customer comment is unanswered after the first reply (Zendesk).
const SLA_ROWS = (r, policy) => {
  const paused = r.sla.label === 'Paused'
  const metric = policy?.metric ?? 'Requester wait time'
  const metricPauses = metric !== 'Total time'
  const resLabel = 'Resolution'
  if (!isOpenRequest(r)) return [
    { k: 'First reply', v: 'Met', pct: 100, tone: 'ok' },
    { k: resLabel, v: r.sla.label === 'Met' ? 'Met' : r.sla.label, pct: 100, tone: r.sla.tone },
  ]
  const firstPending = r.sla.kind === 'First reply'
  const thread = threadFor(r).filter((m) => m.kind === 'customer' || m.kind === 'agent')
  const unanswered = thread[thread.length - 1]?.kind === 'customer'
  const nextRunning = r.sla.kind === 'Next reply'
  return [
    { k: 'First reply', v: firstPending ? r.sla.label : 'Met', pct: firstPending ? (r.sla.breached ? 100 : 60) : 100, tone: firstPending ? (r.sla.tone || 'info') : 'ok' },
    { k: 'Next reply', v: nextRunning ? r.sla.label : paused ? 'Paused' : firstPending ? 'After first reply' : unanswered ? 'Starts on reply' : 'No reply due', pct: nextRunning ? (r.sla.breached ? 100 : 60) : 0, tone: nextRunning ? (r.sla.tone || 'info') : undefined },
    { k: resLabel, v: r.sla.kind === 'Resolution' ? r.sla.label : paused && metricPauses ? 'Paused' : 'On track', pct: paused ? 45 : 35, tone: r.sla.kind === 'Resolution' ? r.sla.tone : undefined },
  ]
}

export default function RequestDetail({ request: r, onClose }) {
  const all = useRequests()
  const delegates = useDelegatableAgents()
  const macros = useMacros()
  const { incidents } = useIncidentState()
  const [mode, setMode] = useState('reply')
  const [draft, setDraft] = useState('')
  const [cc, setCc] = useState(false)
  const [ccTo, setCcTo] = useState('')
  const [bcc, setBcc] = useState('')
  const [files, setFiles] = useState([])
  const [after, setAfter] = useState('Send')
  const [newTag, setNewTag] = useState('')
  const [sideAll] = useStore(slackThreads)
  const [apps] = useStore(appsStore)
  const [{ slack }] = useStore(chatAppsStore)
  const [slackOpen, setSlackOpen] = useState(false)
  const [slackTo, setSlackTo] = useState('#billing')
  const [slackText, setSlackText] = useState('')
  const [slackReply, setSlackReply] = useState('')
  const slackOpenRef = useRef(false)
  slackOpenRef.current = slackOpen
  const endRef = useRef(null)
  const navigate = useNavigate()
  const [ai] = useAi()
  const [sla] = useSla()
  const [aiNote, setAiNote] = useState(false) // the draft in the composer came from AI
  const [emailsAll] = useStore(emailThreads)
  const [dialog, setDialog] = useState(null) // 'merge' | 'tracker' | 'email' | 'child' | 'broadcast'
  const [form, setForm] = useState({})
  const [emailReply, setEmailReply] = useState({})

  useEffect(() => {
    if (!r) return
    setDraft(''); setMode(r.contact.tag === 'internal' ? 'note' : 'reply'); setCc(false); setCcTo(''); setBcc(''); setFiles([]); setAfter('Send'); setSlackOpen(false); setSlackReply(''); setNewTag(''); setAiNote(false); setDialog(null)
    // The Slack dialog handles its own Escape; do not close the request under it.
    const h = (e) => e.key === 'Escape' && !slackOpenRef.current && !document.querySelector('.vela-overlay') && onClose()
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [r?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const logLen = r?.log?.length ?? 0
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [r?.id, logLen])

  if (!r) return null
  const tag = tagById(r.contact.tag)
  const chatLabel = findSection('inbox')?.label
  // The conversation is the request's own (seed + what happened in this session), so it is still there when the request is reopened.
  const thread = threadFor(r)

  const event = (text, pub) => logRequest(r.id, { kind: 'event', text, pub })
  /** Change fields, write one line in the conversation, and offer Undo. */
  const change = (patch, text, pub) => {
    const prev = Object.fromEntries(Object.keys(patch).map((k) => [k, r[k]]))
    const keep = (r.log ?? []).length
    logRequest(r.id, { kind: 'event', text, pub }, patch)
    toastUndo(text, () => patchRequest(r.id, { ...prev, log: (findRequest(r.id)?.log ?? []).slice(0, keep) }))
  }
  const setStatus = (status) => status !== r.status && change({ status }, `Status changed to ${status} by ${ME}`, true)
  const send = () => {
    if (!draft.trim()) return
    const msg = { kind: mode === 'note' ? 'note' : 'agent', who: ME, text: draft.trim(), files: files.length ? files : undefined }
    if (mode === 'reply' && cc && (ccTo.trim() || bcc.trim())) msg.cc = [ccTo.trim() && `CC ${ccTo.trim()}`, bcc.trim() && `BCC ${bcc.trim()}`].filter(Boolean).join(' · ')
    const status = mode === 'reply' && after !== 'Send' ? (after === 'Send and resolve' ? 'Resolved' : 'Pending customer') : null
    logRequest(r.id, [msg, status && { kind: 'event', text: `Status changed to ${status} · customer notified`, pub: true }], status ? { status } : {})
    setDraft(''); setFiles([]); setAiNote(false)
  }
  const others = all.filter((x) => x.id !== r.id && x.contact.name === r.contact.name && isOpenRequest(x))
  const mergeInto = (o) => {
    const keep = (r.log ?? []).length
    logRequest(o.id, { kind: 'event', text: `Merged into #${r.id} by ${ME}` }, { status: 'Closed' })
    event(`Request #${o.id} "${o.subject}" merged into this request by ${ME}`)
    toastUndo(`#${o.id} merged into #${r.id}`, () => { patchRequest(o.id, { status: o.status, log: o.log }); patchRequest(r.id, { log: (findRequest(r.id)?.log ?? []).slice(0, keep) }) })
  }
  const splitLast = () => {
    const last = [...thread].reverse().find((m) => m.kind === 'customer')
    const n = addRequest({ subject: `Follow-up: ${(last?.text ?? r.subject).split(/[.?!]/)[0].slice(0, 60)}`, body: last?.text, contact: r.contact, product: r.product, category: r.category, source: `Split from #${r.id}`, isNew: true })
    event(`Last customer message split into request #${n.id}`)
    toast(`Request #${n.id} created from #${r.id}`)
  }
  const createCard = () => {
    const card = createLinkedCard(r)
    event(`Linked card ${card.id} created on ${card.board} · ${card.column}`)
    toast(`Card ${card.id} created on ${card.board}`)
  }
  const runMacro = (m) => {
    const fx = macroEffect(m, r)
    const before = { ...Object.fromEntries(Object.keys(fx.patch).map((k) => [k, r[k]])), log: r.log }
    countMacroUse(m.id)
    const card = fx.card && !r.card ? createLinkedCard(r) : null
    logRequest(r.id, [
      card && { kind: 'event', text: `Linked card ${card.id} created on ${card.board} · ${card.column}` },
      fx.note && { kind: 'note', who: ME, text: fx.text },
      { kind: 'event', text: `Macro "${m.name}" applied by ${ME}${fx.summary ? ` · ${fx.summary}` : ''}`, pub: !!fx.patch.status },
    ], fx.patch)
    if (fx.reply) { setMode('reply'); setDraft(fx.text) }
    toastUndo(`Macro "${m.name}" applied${fx.reply ? '. Check the reply, then send it.' : ''}`, () => { patchRequest(r.id, before); if (fx.reply) setDraft('') })
  }
  const setTags = (tags, text) => change({ tags }, text)
  const addTag = () => { const t = newTag.trim().toLowerCase(); setNewTag(''); if (t && !r.tags.includes(t)) setTags([...r.tags, t], `Tag ${t} added`) }
  const incident = incidents.find((i) => i.requests?.includes(r.id)) ?? incidents.find((i) => r.tags.includes(i.id))
  const side = sideAll[r.id]
  const slackOn = !!apps.find((a) => a.id === 'slack')?.connected
  const slackMe = slack.linked ? 'Rafi Hasan' : 'EzyDesk'
  const startSlack = () => {
    setSlackTo(r.category === 'Bug' ? '#engineering' : '#billing')
    setSlackText(`Need a hand with request #${r.id}: ${r.subject}. Customer: ${r.contact.name}${r.contact.company ? ` (${r.contact.company})` : ''}.`)
    setSlackOpen(true)
  }
  const openSlackThread = () => {
    const id = r.id
    slackThreads.set((s) => ({ ...s, [id]: { channel: slackTo, messages: [{ who: slackMe, at: 'Now', text: slackText.trim() }] } }))
    setSlackOpen(false)
    event(`Slack thread opened in ${channelName(slackTo)} by Rafi Hasan · replies show in this request`)
    toast(`Thread opened in ${channelName(slackTo)}`)
    slackReplyLater(id, 2600, { who: 'Lena Kraus', text: `Seen. Checking #${id} now.` })
    slackReplyLater(id, 7200, { who: 'Lena Kraus', text: 'Confirmed on our side. The fix goes out today, so you can tell the customer.' })
  }
  const sendSlackReply = () => {
    if (!slackReply.trim()) return
    postToSlackThread(r.id, { who: slackMe, text: slackReply.trim() })
    setSlackReply('')
    slackReplyLater(r.id, 3200, { who: 'Kai Chen', text: 'Thanks, noted. I will add it to the card.' })
  }
  /* AI reply draft: runs on workspace AI credits (or the workspace's own API key). */
  const draftWithAi = () => {
    if (!spendCredits(1, 'Reply drafts and rewrites')) { toast(OUT_OF_CREDITS, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) }); return }
    const before = draft
    setMode('reply'); setDraft(aiReplyDraft(r)); setAiNote(true)
    if (before.trim()) toastUndo('Draft replaced with an AI draft', () => { setDraft(before); setAiNote(false) })
  }

  /* Side conversations: email and child requests (Zendesk), next to the Slack thread. */
  const emails = emailsAll[r.id] ?? []
  const startEmail = () => { setForm({ to: '', subject: `Request #${r.id}: ${r.subject}`, text: `Hi, can you help with this? ${r.contact.name}${r.contact.company && r.contact.company !== '—' ? ` (${r.contact.company})` : ''} reported: "${r.subject}".` }); setDialog('email') }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((form.to ?? '').trim())
  const sendEmail = () => {
    const id = emailSeq++
    const to = form.to.trim()
    emailThreads.set((s) => ({ ...s, [r.id]: [...(s[r.id] ?? []), { id, to, subject: form.subject.trim(), messages: [{ who: ME, at: 'Now', text: form.text.trim() }] }] }))
    event(`Email side conversation with ${to} started by ${ME}`)
    toast(`Email sent to ${to}`)
    setTimeout(() => postToEmail(r.id, id, { who: to, text: 'Thanks, got it. We are checking on our side and will reply on this thread today.' }), 4000)
    setDialog(null)
  }
  const replyEmail = (t) => {
    const text = (emailReply[t.id] ?? '').trim(); if (!text) return
    postToEmail(r.id, t.id, { who: ME, text }); setEmailReply((x) => ({ ...x, [t.id]: '' }))
  }
  const children = all.filter((x) => x.parent === r.id)
  const parent = r.parent ? all.find((x) => x.id === r.parent) : null
  const startChild = () => { setForm({ subject: `${r.subject} · follow-up`, assignee: AGENTS.find((a) => a !== r.assignee) ?? AGENTS[0], text: '' }); setDialog('child') }
  const createChild = () => {
    const c = addRequest({ subject: form.subject.trim(), contact: INTERNAL, product: r.product, category: r.category, priority: r.priority, assignee: form.assignee, parent: r.id,
      source: `Child of #${r.id}`, isNew: true, body: form.text.trim() || `Split out of #${r.id} for ${form.assignee}.`, about: r.contact.name })
    event(`Child request #${c.id} created for ${form.assignee}`)
    toast(`Child request #${c.id} created`, { label: 'Open', onClick: () => navigate(requestLink(c.id)) })
    setDialog(null)
  }

  /* Trackers: one request that many customer requests link to (Freshdesk linked tickets). */
  const trackers = all.filter((x) => x.tracker && isOpenRequest(x) && x.id !== r.id)
  const tracker = r.trackerId ? all.find((x) => x.id === r.trackerId) : null
  const linkedToMe = r.tracker ? all.filter((x) => x.trackerId === r.id) : []
  const startTracker = () => { setForm({ pick: trackers[0] ? String(trackers[0].id) : 'new', subject: r.subject }); setDialog('tracker') }
  const linkTracker = () => {
    let t = trackers.find((x) => String(x.id) === form.pick)
    if (!t) {
      t = addRequest({ subject: form.subject.trim(), contact: INTERNAL, product: r.product, category: r.category, priority: r.priority, assignee: ME, tracker: true,
        source: 'Tracker', isNew: true, body: `Tracks every customer request about "${form.subject.trim()}".`, sla: { label: '—', kind: 'Resolution' } })
    }
    change({ trackerId: t.id }, `Linked to tracker #${t.id} by ${ME}`)
    setDialog(null)
  }
  const unlinkTracker = () => change({ trackerId: undefined }, `Unlinked from tracker #${tracker.id}`)
  const broadcast = () => {
    const text = (form.text ?? '').trim(); if (!text) return
    linkedToMe.forEach((x) => logRequest(x.id, [{ kind: 'agent', who: ME, text }, { kind: 'event', text: `Update sent from tracker #${r.id}` }]))
    event(`Update sent to ${linkedToMe.length} linked ${linkedToMe.length === 1 ? 'request' : 'requests'}`)
    toast(`Update sent to ${linkedToMe.length} ${linkedToMe.length === 1 ? 'customer' : 'customers'}`)
    setDialog(null)
  }

  /* Approval step (forms with approval on, e.g. Access request). */
  const decide = (ok) => change({ approval: { ...r.approval, state: ok ? 'Approved' : 'Declined' }, ...(ok ? {} : { status: 'Closed' }) },
    ok ? `Approved by ${ME}. Work can start.` : `Declined by ${ME}`, true)

  const policy = policyByKey(policyOf(r), sla)
  const watchers = COLLISION[r.id] ?? []
  const replying = watchers.find((w) => w.doing === 'replying')
  const openCount = all.filter((x) => x.contact.name === r.contact.name && isOpenRequest(x)).length

  return (
    <>
      <div className="ez-sheet-scrim" onClick={onClose} />
      <aside className="ez-sheet tickets-sheet" role="dialog" aria-modal="true" aria-label={`Request #${r.id}`}>
        <header className="tickets-sheet-head">
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="ez-meta"><span className="ez-mono">#{r.id}</span> · {r.product} · via {r.source}</div>
            <h2 className="ez-section-title tickets-sheet-title truncate">{r.subject}</h2>
          </div>
          {watchers.length > 0 && (
            <span className="tickets-collision" title={watchers.map((w) => `${w.who} is ${w.doing}`).join(', ')}>
              {watchers.map((w) => <Avatar key={w.who} name={w.who} size={24} />)}
              <span className="ez-meta">{watchers[0].doing === 'replying' ? <PenLine size={14} strokeWidth={1.8} aria-hidden="true" /> : <Eye size={14} strokeWidth={1.8} aria-hidden="true" />}{first(watchers[0].who)} is {watchers[0].doing}</span>
            </span>
          )}
          <div className="tickets-sheet-actions">
            <Menu align="right" width={240} trigger={<Button size="sm" variant="ghost" icon={Zap}>Macro</Button>}>
              <MenuLabel>Apply a macro</MenuLabel>
              {macros.length === 0 && <div className="ez-meta" style={{ padding: '6px 10px' }}>No macros yet. Add one in Macros.</div>}
              {macros.map((m) => <MenuItem key={m.id} onClick={() => runMacro(m)}>{m.name}</MenuItem>)}
            </Menu>
            <Menu align="right" width={240} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More request actions" />}>
              <MenuItem icon={Merge} onClick={() => setDialog('merge')}>Merge another request…</MenuItem>
              <MenuItem icon={Split} onClick={splitLast} title="Move the last customer message into a new request">Split last message</MenuItem>
              {!r.tracker && !r.trackerId && <MenuItem icon={Link2} onClick={startTracker}>Link to tracker…</MenuItem>}
              <MenuSep />
              <MenuItem icon={Mail} onClick={startEmail}>Email side conversation…</MenuItem>
              <MenuItem icon={GitBranch} onClick={startChild}>Create child request…</MenuItem>
              {slackOn && !side && <MenuItem icon={Hash} onClick={startSlack}>Open Slack thread…</MenuItem>}
            </Menu>
            {isOpenRequest(r)
              ? <Button size="sm" variant="primary" icon={CircleCheck} onClick={() => setStatus('Resolved')}>Resolve</Button>
              : <Button size="sm" onClick={() => setStatus('Open')}>Reopen</Button>}
          </div>
          <Button size="sm" variant="ghost" iconOnly icon={X} onClick={onClose} aria-label="Close" />
        </header>

        <div className="tickets-sheet-body">
          <section className="tickets-convo">
            <div className="ez-thread tickets-msgs">
              {groupThread(thread).map((g, i) => g.kind === 'event' ? (
                <div key={i} className="ez-event tickets-event"><History strokeWidth={1.8} aria-hidden="true" /><span>{g.text}</span></div>
              ) : g.kind === 'notes' ? (
                <div key={i} className="ez-note">
                  <div className="ez-note__label"><Lock strokeWidth={1.8} aria-hidden="true" />Internal note{g.items.length > 1 ? 's' : ''}</div>
                  {g.items.map((n, j) => (
                    <div key={j} className={cx('tickets-note-item', j > 0 && 'tickets-note-reply')}>
                      <div>{n.text}</div>
                      <div className="ez-bubble__meta">{n.who} · <span className="ez-mono">{n.at}</span></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div key={i} className={cx('tickets-line', g.kind === 'customer' ? 'in' : 'out')}>
                  {g.kind === 'customer' && <Avatar name={g.who} size={24} />}
                  <div className={cx('ez-bubble', g.kind === 'customer' ? 'ez-bubble--customer' : 'ez-bubble--agent')}>
                    {g.visible && <div className="tickets-bubble-label">From card comment · visible to customer</div>}
                    <div className="tickets-msg-text">{g.text}</div>
                    {g.files && <div className="row wrap" style={{ marginTop: 6, gap: 6 }}>{g.files.map((f) => <span key={f} className="vela-tag"><Paperclip size={14} strokeWidth={1.8} aria-hidden="true" />{f}</span>)}</div>}
                    <div className="ez-bubble__meta">{g.who} · <span className="ez-mono">{g.at}</span>{g.cc && ` · ${g.cc}`}</div>
                  </div>
                </div>
              ))}
              <span ref={endRef} />
            </div>

            <div className="tickets-composer-wrap">
              {replying && mode === 'reply' && <div className="ez-meta tickets-collide-note"><PenLine size={14} strokeWidth={1.8} aria-hidden="true" />{replying.who} is replying to this request now. Check before you send.</div>}
              <div className={cx('ez-composer', mode === 'note' && 'ez-composer--note')}>
                <div className="ez-composer__head">
                  <div className="ez-chip-tabs" role="tablist" aria-label="Composer mode">
                    <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'reply'} onClick={() => setMode('reply')}>Reply</button>
                    <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'note'} onClick={() => setMode('note')}>Note</button>
                  </div>
                  <span className="grow" />
                  {mode === 'reply' && <span className="ez-meta truncate">To {r.contact.email}</span>}
                  {mode === 'reply' && <Button size="sm" variant="ghost" onClick={() => setCc((v) => !v)}>{cc ? 'Hide CC' : 'CC'}</Button>}
                </div>
                {cc && mode === 'reply' && <div className="grid g2 tickets-cc"><Input placeholder="CC" aria-label="CC" value={ccTo} onChange={(e) => setCcTo(e.target.value)} /><Input placeholder="BCC" aria-label="BCC" value={bcc} onChange={(e) => setBcc(e.target.value)} /></div>}
                <textarea className="ez-composer__input tickets-ta" value={draft} onChange={(e) => { setDraft(e.target.value); if (!e.target.value) setAiNote(false) }} aria-label={mode === 'note' ? 'Internal note' : 'Reply'}
                  placeholder={mode === 'note' ? 'Only your team sees this. @mention to notify.' : `Reply to ${first(r.contact.name)} by email`} />
                {aiNote && draft && <div className="ez-meta tickets-ai-line"><Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />Drafted by AI from this conversation. Check it before you send. <Link to={AI_SETTINGS_HREF}>{aiSourceLine(ai)}</Link></div>}
                {files.length > 0 && <div className="row wrap" style={{ gap: 6, padding: '0 16px 6px' }}>{files.map((f) => <Tag key={f} onRemove={() => setFiles(files.filter((x) => x !== f))}><Paperclip size={14} strokeWidth={1.8} aria-hidden="true" />{f}</Tag>)}</div>}
                <div className="ez-composer__tools">
                  <Button size="sm" variant="ghost" iconOnly icon={Paperclip} aria-label="Attach file" onClick={() => setFiles((f) => [...f, `screenshot-${f.length + 1}.png`])} />
                  {aiFeatureOn('drafts', ai) && <Button size="sm" variant="ghost" iconOnly icon={Sparkles} aria-label="Draft with AI" title="Draft with AI" onClick={draftWithAi} />}
                  <span className="grow" />
                  {mode === 'reply' && <Select className="tickets-after" options={['Send', 'Send and set Pending', 'Send and resolve']} value={after} onChange={(e) => setAfter(e.target.value)} aria-label="After sending" />}
                  <Button size="sm" variant="primary" icon={mode === 'note' ? Lock : Send} onClick={send} disabled={!draft.trim()}>{mode === 'note' ? 'Add note' : 'Send'}</Button>
                </div>
              </div>
            </div>
          </section>

          <aside className="tickets-props" aria-label="Request details">
            <dl className="ez-facts tickets-facts">
              <dt>Status</dt><dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Status" value={r.status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></dd>
              <dt>Priority</dt><dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Priority" value={r.priority} onChange={(e) => change({ priority: e.target.value }, `Priority changed to ${e.target.value} by ${ME}`)}>{PRIORITIES.map((s) => <option key={s}>{s}</option>)}</select></dd>
              <dt>Assignee</dt><dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Assignee" value={r.assignee || ''} onChange={(e) => change({ assignee: e.target.value || null }, e.target.value ? `Assigned to ${e.target.value} by ${ME}` : `Unassigned by ${ME}`)}><option value="">Unassigned</option>{[...new Set([...AGENTS, r.assignee].filter(Boolean))].map((s) => <option key={s}>{s}</option>)}</select></dd>
              {delegates.length > 0 && (<>
                <dt>AI agent</dt>
                <dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Delegate to an AI agent" value={r.delegate || ''}
                  onChange={(e) => change({ delegate: e.target.value || null, assignee: r.assignee || (e.target.value ? ME : null) }, e.target.value ? `${delegateLine(e.target.value, r.assignee || ME)} (by ${ME})` : `${ME} took the request back from ${r.delegate}`)}>
                  <option value="">Not delegated</option>{delegates.map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}</select>
                  {r.delegate && <div className="ez-meta">{delegateLine(r.delegate, r.assignee || ME)}</div>}</dd>
              </>)}
              <dt>Category</dt><dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Category" value={r.category} onChange={(e) => change({ category: e.target.value }, `Category changed to ${e.target.value}`)}>{[...new Set([...CATEGORIES, r.category])].map((s) => <option key={s}>{s}</option>)}</select></dd>
              <dt>Product</dt><dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Product" value={r.product} onChange={(e) => change({ product: e.target.value }, `Product changed to ${e.target.value}`)}>{PRODUCTS.map((p) => <option key={p.id}>{p.name}</option>)}</select></dd>
              <dt>Tags</dt><dd>
                <div className="row wrap" style={{ gap: 4, justifyContent: 'flex-end' }}>
                  {r.tags.map((t) => <Tag key={t} className="tickets-tag" onRemove={() => setTags(r.tags.filter((x) => x !== t), `Tag ${t} removed`)}>{t}</Tag>)}
                  <input className="vela-input ez-kit-control tickets-tag-input" aria-label="Add tag" placeholder="Add tag" value={newTag} onChange={(e) => setNewTag(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }} onBlur={addTag} />
                </div>
              </dd>
              {(r.facts ?? []).map(([k, v]) => <FactRow key={k} k={k} v={v} />)}
            </dl>

            {r.approval && (
              <>
                <h3 className="tickets-h">Approval</h3>
                <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
                  <ShieldCheck size={16} strokeWidth={1.8} className="tickets-muted-icon" aria-hidden="true" style={{ marginTop: 2 }} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="small">{r.approval.state === 'Waiting' ? `Waiting for ${r.approval.by}` : `${r.approval.state} by ${r.approval.by}`}</div>
                    <div className="ez-meta" style={{ whiteSpace: 'normal' }}>{r.approval.form} requests need approval before work starts.</div>
                  </div>
                  {r.approval.state !== 'Waiting' && <Chip tone={r.approval.state === 'Approved' ? 'ok' : 'bad'}>{r.approval.state}</Chip>}
                </div>
                {r.approval.state === 'Waiting' && r.approval.by === ME && (
                  <div className="row" style={{ marginTop: 8, gap: 6 }}><Button size="sm" onClick={() => decide(true)}>Approve</Button><Button size="sm" variant="ghost" onClick={() => decide(false)}>Decline</Button></div>
                )}
              </>
            )}

            <h3 className="tickets-h">SLA <Link to={slaHref(r)} className="tickets-plain">{policyOf(r)} policy</Link></h3>
            <div className="stack sm">
              {SLA_ROWS(r, policy).map((s) => (
                <div key={s.k}>
                  <div className="row between"><span className="muted">{s.k}</span><span className={cx('ez-mono', 'tickets-sla', s.tone)}>{s.v}</span></div>
                  <Progress value={s.pct} tone={s.tone} />
                </div>
              ))}
              {r.sla.label === 'Paused' && <div className="ez-meta row" style={{ gap: 4 }}><Clock size={14} strokeWidth={1.8} aria-hidden="true" />Paused while waiting on the customer</div>}
              {policy && isOpenRequest(r) && <div className="ez-meta" style={{ whiteSpace: 'normal' }}>Resolution counts {policy.metric.toLowerCase()} · {scheduleName(policy.schedule, sla)}{policy.update !== 'Off' ? ` · update the customer ${policy.update.toLowerCase()}` : ''}</div>}
              {r.sla.breached && isOpenRequest(r) && <div className="ez-meta bad" style={{ whiteSpace: 'normal' }}>{r.assignee === ME ? 'Target missed. Arif Sarkar (Manager) was notified.' : `Target missed. Escalated to ${ME} (Support lead).`}</div>}
            </div>

            <h3 className="tickets-h">Contact</h3>
            <div className="row" style={{ gap: 10 }}>
              <Avatar name={r.contact.name} size={36} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="row" style={{ gap: 6 }}><Link to={`/crm/contacts?q=${encodeURIComponent(r.contact.email)}`} className="ez-row-title tickets-plain" title="Open in CRM">{r.contact.name}</Link>{tag?.id === 'vip' && <Chip tone="acc">VIP</Chip>}</div>
                <div className="ez-meta">{r.contact.company} · {r.contact.country}</div>
              </div>
            </div>
            <div className="ez-meta" style={{ marginTop: 8 }}><span className="ez-mono">{openCount}</span> open · {r.contact.email}</div>
            {r.about && <div className="ez-meta" style={{ marginTop: 4 }}>For customer {r.about}</div>}
            {r.participants?.length > 0 && <div className="ez-meta row" style={{ marginTop: 4, gap: 4, whiteSpace: 'normal' }}><Users size={14} strokeWidth={1.8} aria-hidden="true" />CC {r.participants.join(', ')}</div>}

            <h3 className="tickets-h">Linked</h3>
            <div className="stack sm">
              {r.card ? (
                <Link to={boardCardHref(r.card.id)} className="tickets-link"><SquareKanban size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow truncate">Card <span className="ez-mono">{r.card.id}</span> · {r.card.board}</span><span className="ez-meta">{r.card.column}</span></Link>
              ) : (
                <Button size="sm" icon={SquareKanban} onClick={createCard}>Create linked card</Button>
              )}
              {r.thread && (
                <Link to={inboxHref(r.thread)} className="tickets-link"><MessageSquare size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow truncate">Chat thread in {chatLabel}</span><ExternalLink size={14} strokeWidth={1.8} className="tickets-muted-icon" aria-hidden="true" /></Link>
              )}
              {incident && <Link to={incidentHref(incident.id)} className="tickets-link"><TriangleAlert size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow truncate">Incident <span className="ez-mono">{incident.id}</span> · {incident.title}</span><Chip tone={incidentOpen(incident) ? 'bad' : 'ok'}>{incidentOpen(incident) ? 'Active' : 'Resolved'}</Chip></Link>}
              {parent && <Link to={requestLink(parent.id)} className="tickets-link"><GitBranch size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow truncate">Parent <span className="ez-mono">#{parent.id}</span> · {parent.subject}</span><span className="ez-meta">{parent.status}</span></Link>}
              {children.map((c) => <Link key={c.id} to={requestLink(c.id)} className="tickets-link"><GitBranch size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow truncate">Child <span className="ez-mono">#{c.id}</span> · {c.assignee ?? 'Unassigned'}</span><span className="ez-meta">{c.status}</span></Link>)}
              {tracker && (
                <div className="tickets-link"><Link2 size={16} strokeWidth={1.8} aria-hidden="true" /><Link to={requestLink(tracker.id)} className="grow truncate tickets-plain">Tracker <span className="ez-mono">#{tracker.id}</span> · {tracker.subject}</Link>
                  <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Unlink from tracker" onClick={unlinkTracker} /></div>
              )}
              <Link to={`/meeting/room?with=${encodeURIComponent(r.contact.name)}&title=${encodeURIComponent(r.subject)}&request=${r.id}`} className="vela-btn vela-btn--ghost vela-btn--sm tickets-meet"><Video strokeWidth={1.8} aria-hidden="true" />Start meeting</Link>
            </div>

            {side && (
              <>
                <h3 className="tickets-h">Slack thread</h3>
                <ChatThread channel={side.channel} right={<span className="ez-meta">{side.messages.length > 1 ? `${side.messages.length - 1} ${side.messages.length === 2 ? 'reply' : 'replies'}` : 'Waiting for a reply'}</span>}>
                  {side.messages.map((m, i) => <ChatMsg key={i} who={m.who} at={m.at} app={m.who === 'EzyDesk'} reply={i > 0}>{m.text}</ChatMsg>)}
                </ChatThread>
                <form className="row" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-2)' }} onSubmit={(e) => { e.preventDefault(); sendSlackReply() }}>
                  <div className="grow" style={{ minWidth: 0 }}><Input value={slackReply} onChange={(e) => setSlackReply(e.target.value)} placeholder={`Reply in ${channelName(side.channel)}`} aria-label="Reply in the Slack thread" /></div>
                  <Button size="sm" type="submit" disabled={!slackReply.trim()}>Reply</Button>
                </form>
                <div className="ez-meta" style={{ marginTop: 'var(--space-1-5)', whiteSpace: 'normal' }}>Only your team sees this thread. The customer does not.</div>
              </>
            )}

            {r.tracker && (
              <>
                <h3 className="tickets-h">Linked requests</h3>
                <div className="stack sm">
                  {linkedToMe.map((x) => <Link key={x.id} to={requestLink(x.id)} className="tickets-link"><span className="ez-mono">#{x.id}</span><span className="grow truncate">{x.contact.name}</span><span className="ez-meta">{x.status}</span></Link>)}
                  {linkedToMe.length === 0 && <div className="ez-meta" style={{ whiteSpace: 'normal' }}>No requests linked yet. Link one from its "More" menu.</div>}
                  {linkedToMe.length > 0 && <Button size="sm" icon={Send} onClick={() => { setForm({ text: '' }); setDialog('broadcast') }}>Update all customers</Button>}
                </div>
              </>
            )}

            {emails.length > 0 && (
              <>
                <h3 className="tickets-h">Email side conversations</h3>
                <div className="stack">
                  {emails.map((t) => (
                    <div key={t.id} className="tickets-side">
                      <div className="row" style={{ gap: 6 }}><Mail size={14} strokeWidth={1.8} className="tickets-muted-icon" aria-hidden="true" /><span className="small strong truncate grow">{t.to}</span></div>
                      <div className="ez-meta truncate">{t.subject}</div>
                      {t.messages.map((m, i) => <div key={i} className="tickets-side-msg"><div className="small">{m.text}</div><div className="ez-meta">{m.who} · <span className="ez-mono">{m.at}</span></div></div>)}
                      <form className="row" style={{ gap: 6 }} onSubmit={(e) => { e.preventDefault(); replyEmail(t) }}>
                        <div className="grow" style={{ minWidth: 0 }}><Input value={emailReply[t.id] ?? ''} onChange={(e) => setEmailReply((x) => ({ ...x, [t.id]: e.target.value }))} placeholder={`Reply to ${t.to}`} aria-label={`Reply to ${t.to}`} /></div>
                        <Button size="sm" type="submit" disabled={!(emailReply[t.id] ?? '').trim()}>Reply</Button>
                      </form>
                    </div>
                  ))}
                  <div className="ez-meta" style={{ whiteSpace: 'normal' }}>Only your team sees side conversations. The customer does not.</div>
                </div>
              </>
            )}

            {r.csat && (
              <>
                <h3 className="tickets-h">CSAT</h3>
                <div className="row" style={{ alignItems: 'flex-start' }}><Chip tone={r.csat === 'Good' ? 'ok' : 'bad'}>{r.csat}</Chip><span className="ez-meta" style={{ whiteSpace: 'normal' }}>{r.csatComment ? `"${r.csatComment}"` : r.csatBy ? `Rated by ${r.csatBy}` : r.csat === 'Good' ? '"Quick and clear, thanks."' : '"Took too long to fix."'}</span></div>
              </>
            )}
          </aside>
        </div>
      </aside>

      <Modal open={slackOpen} onClose={() => setSlackOpen(false)} title="Open Slack thread" width={480}
        footer={<><Button onClick={() => setSlackOpen(false)}>Cancel</Button><Button variant="primary" icon={Hash} disabled={!slackText.trim() || slackChannelMissing(slack, slackTo)} onClick={openSlackThread}>Open thread</Button></>}>
        <div className="stack">
          <p className="muted small">Ask teammates in Slack without leaving the request. Their replies show here, next to the conversation.</p>
          <Field label="Channel"><SlackChannelSelect value={slackTo} onChange={setSlackTo} label="Channel for the thread" /></Field>
          <Field label="Message" hint={`Posted as ${slackMe === 'EzyDesk' ? 'the EzyDesk app. Link your Slack account in Integrations to post as yourself' : slackMe}, with a link to request #${r.id}.`}>
            <Textarea value={slackText} onChange={(e) => setSlackText(e.target.value)} style={{ minHeight: 84 }} />
          </Field>
        </div>
      </Modal>

      <Modal open={dialog === 'merge'} onClose={() => setDialog(null)} title="Merge another request" width={480}>
        <div className="stack sm">
          <p className="muted small">Pick a request from {r.contact.name} to merge into #{r.id}. It is closed, and its history stays linked here.</p>
          {others.length === 0 && <div className="ez-meta">No other open requests from {r.contact.name}.</div>}
          {others.map((o) => <button key={o.id} type="button" className="tickets-link" onClick={() => { mergeInto(o); setDialog(null) }}><Merge size={16} strokeWidth={1.8} aria-hidden="true" /><span className="ez-mono">#{o.id}</span><span className="grow truncate">{o.subject}</span></button>)}
        </div>
      </Modal>

      <Modal open={dialog === 'tracker'} onClose={() => setDialog(null)} title="Link to tracker" width={480}
        footer={<><Button onClick={() => setDialog(null)}>Cancel</Button><Button variant="primary" icon={Link2} disabled={form.pick === 'new' && !form.subject?.trim()} onClick={linkTracker}>{form.pick === 'new' ? 'Create tracker and link' : 'Link to tracker'}</Button></>}>
        <div className="stack">
          <p className="muted small">A tracker groups customer requests about one problem. Send one update and every linked customer gets it.</p>
          <Field label="Tracker"><select className="vela-input ez-kit-control ez-kit-select" value={form.pick ?? 'new'} onChange={(e) => setForm({ ...form, pick: e.target.value })}>
            {trackers.map((t) => <option key={t.id} value={String(t.id)}>#{t.id} · {t.subject}</option>)}
            <option value="new">New tracker…</option>
          </select></Field>
          {form.pick === 'new' && <Field label="Problem"><Input value={form.subject ?? ''} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Webhook delivery delays" /></Field>}
        </div>
      </Modal>

      <Modal open={dialog === 'broadcast'} onClose={() => setDialog(null)} title="Update all customers" width={520}
        footer={<><Button onClick={() => setDialog(null)}>Cancel</Button><Button variant="primary" icon={Send} disabled={!form.text?.trim()} onClick={broadcast}>Send update</Button></>}>
        <div className="stack">
          <p className="muted small">Sent as a reply on each of the {linkedToMe.length} linked {linkedToMe.length === 1 ? 'request' : 'requests'}.</p>
          <Textarea value={form.text ?? ''} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="What changed, and what happens next?" style={{ minHeight: 96 }} aria-label="Update" />
        </div>
      </Modal>

      <Modal open={dialog === 'email'} onClose={() => setDialog(null)} title="Email side conversation" width={520}
        footer={<><Button onClick={() => setDialog(null)}>Cancel</Button><Button variant="primary" icon={Mail} disabled={!emailOk || !form.text?.trim()} onClick={sendEmail}>Send email</Button></>}>
        <div className="stack">
          <p className="muted small">Email a partner or another team without leaving the request. Replies show here; the customer does not see them.</p>
          <Field label="To" error={form.to && !emailOk ? 'Enter a valid email' : undefined}><Input type="email" value={form.to ?? ''} onChange={(e) => setForm({ ...form, to: e.target.value })} placeholder="name@company.com" autoFocus /></Field>
          <Field label="Subject"><Input value={form.subject ?? ''} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field>
          <Field label="Message"><Textarea value={form.text ?? ''} onChange={(e) => setForm({ ...form, text: e.target.value })} style={{ minHeight: 96 }} /></Field>
        </div>
      </Modal>

      <Modal open={dialog === 'child'} onClose={() => setDialog(null)} title="Create child request" width={520}
        footer={<><Button onClick={() => setDialog(null)}>Cancel</Button><Button variant="primary" icon={GitBranch} disabled={!form.subject?.trim()} onClick={createChild}>Create child request</Button></>}>
        <div className="stack">
          <p className="muted small">Hand part of the work to a teammate. The child request links back here; the customer does not see it.</p>
          <Field label="Subject"><Input value={form.subject ?? ''} onChange={(e) => setForm({ ...form, subject: e.target.value })} autoFocus /></Field>
          <Field label="Assign to"><Select options={AGENTS} value={form.assignee ?? AGENTS[0]} onChange={(e) => setForm({ ...form, assignee: e.target.value })} /></Field>
          <Field label="What is needed"><Textarea value={form.text ?? ''} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="Optional" style={{ minHeight: 72 }} /></Field>
        </div>
      </Modal>
    </>
  )
}

const FactRow = ({ k, v }) => <><dt>{k}</dt><dd>{v}</dd></>
