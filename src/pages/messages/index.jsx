import './messages.css'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast, cardHref, requestHref } from '../projects/toast'
import {
  Hash, Search, Pin, Users, X, ThumbsUp, Check, Eye, Heart, MessageSquareReply, ListPlus, Link2,
  MoreHorizontal, Paperclip, AtSign, Bold, Italic, Code, SendHorizontal, FileText, SquareKanban,
  Ticket, Contact, Bot, GitPullRequest, Info, RefreshCw, SmilePlus,
} from 'lucide-react'
import { Button, Chip, Tag, Avatar, AvatarStack, Modal, Field, Input, Select, Menu, MenuItem, MenuLabel, Empty } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { CHANNELS } from './data'

const REACT = { up: ThumbsUp, check: Check, eye: Eye, heart: Heart }
const REACT_LABEL = { up: 'Thumbs up', check: 'Done', eye: 'Looking', heart: 'Love' }
const person = (n) => TEAM.find((t) => t.name === n)
const ME = 'Rafi Hasan'
const DM = { 'Lena Kraus': 'dm-lena', 'Tanvir Ahmed': 'dm-tanvir' }
const STRIP = /\{(@|card:|ticket:|contact:)([^}|]+)(\|[^}]*)?\}/g
const plain = (t) => t.replace(STRIP, (_, p, a) => (p === '@' ? `@${a}` : a))

/** Where a card / request / contact reference goes. */
function useRefNav() {
  const navigate = useNavigate()
  return (kind, id) => {
    if (kind === 'card') navigate(cardHref(id))
    else if (kind === 'ticket') navigate(requestHref(id))
    else if (kind === 'contact') navigate('/crm/contacts')
    else if (kind === '@' && DM[id]) navigate(`/messages/${DM[id]}`)
  }
}

function Rich({ text, q }) {
  const go = useRefNav()
  const parts = []
  const re = /\{(@|card:|ticket:|contact:)([^}]+)\}/g
  let last = 0
  let m
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    const [id, title] = m[2].split('|')
    if (m[1] === '@') parts.push(<span key={m.index} className={`messages-mention ${id === ME ? 'me' : ''}`}>@{id}</span>)
    else if (m[1] === 'card:') parts.push(<button key={m.index} className="messages-ref" title={`${title} · open card`} onClick={() => go('card', id)}><SquareKanban size={12} strokeWidth={1.8} />{id}</button>)
    else if (m[1] === 'ticket:') parts.push(<button key={m.index} className="messages-ref" title={`${title} · open in Requests`} onClick={() => go('ticket', id)}><Ticket size={12} strokeWidth={1.8} />{id}</button>)
    else parts.push(<button key={m.index} className="messages-ref" title="Open contact in CRM" onClick={() => go('contact', id)}><Contact size={12} strokeWidth={1.8} />{id}</button>)
    last = re.lastIndex
  }
  if (last < text.length) parts.push(text.slice(last))
  if (q) {
    return parts.map((p, i) => (typeof p === 'string'
      ? p.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig')).map((s, j) => (s.toLowerCase() === q.toLowerCase() ? <mark key={`${i}-${j}`} className="messages-hit">{s}</mark> : s))
      : p))
  }
  // **bold**, _italic_, `code` from the composer toolbar
  return parts.map((p, i) => (typeof p !== 'string' ? p : p.split(/(\*\*[^*]+\*\*|`[^`]+`|\b_[^_]+_\b)/g).map((s, j) => {
    const k = `${i}-${j}`
    if (/^\*\*[^*]+\*\*$/.test(s)) return <b key={k}>{s.slice(2, -2)}</b>
    if (/^`[^`]+`$/.test(s)) return <code key={k} className="messages-code">{s.slice(1, -1)}</code>
    if (/^_[^_]+_$/.test(s)) return <i key={k}>{s.slice(1, -1)}</i>
    return s
  })))
}

function Previews({ text }) {
  const go = useRefNav()
  const cards = [...text.matchAll(/\{(card:|ticket:)([^}]+)\}/g)]
  if (!cards.length) return null
  return cards.map((m) => {
    const [id, title] = m[2].split('|')
    const isCard = m[1] === 'card:'
    return (
      <button key={id} className="messages-preview" onClick={() => go(isCard ? 'card' : 'ticket', id)}>
        {isCard ? <SquareKanban size={16} strokeWidth={1.8} /> : <Ticket size={16} strokeWidth={1.8} />}
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="small strong truncate">{title}</div>
          <div className="xs muted">{isCard ? `Card ${id} · open on board` : `Request ${id} · open in Requests`}</div>
        </div>
      </button>
    )
  })
}

function Message({ m, q, onThread, onTask, onReact, onPin, onLink, compact }) {
  if (m.day) return <div className="messages-day"><span>{m.day}</span></div>
  if (m.bot) {
    const Icon = m.bot === 'GitHub' ? GitPullRequest : Bot
    return (
      <div className="messages-msg">
        <span className="messages-bot"><Icon size={16} strokeWidth={1.8} /></span>
        <div className="grow">
          <div className="row small"><b>{m.bot}</b><span className="messages-time">{m.time}</span></div>
          <div className="messages-text">{m.text}</div>
          {m.summary && <ul className="messages-summary">{m.summary.map((s) => <li key={s}>{s}</li>)}</ul>}
        </div>
      </div>
    )
  }
  return (
    <div className={`messages-msg ${m.pinned ? 'pinned' : ''}`}>
      <Avatar name={m.who} size={32} />
      <div className="grow" style={{ minWidth: 0 }}>
        {m.pinned && <div className="xs row messages-pinned-label"><Pin size={12} strokeWidth={1.8} />Pinned</div>}
        <div className="row small">
          <b>{m.who}</b><span className="messages-time">{m.time}</span>
          {m.via && <span className="xs muted">via {m.via}</span>}
        </div>
        <div className="messages-text"><Rich text={m.text} q={q} /></div>
        {!compact && <Previews text={m.text} />}
        {m.file && (
          <div className="messages-file"><FileText size={16} strokeWidth={1.8} /><div><div className="small strong">{m.file.name}</div><div className="xs muted mono">{m.file.size}</div></div></div>
        )}
        {(m.reactions || m.task || m.links?.length) && (
          <div className="row wrap" style={{ gap: 'var(--space-1)', marginTop: 'var(--space-1-5)' }}>
            {Object.entries(m.reactions ?? {}).map(([k, who]) => {
              const Icon = REACT[k]
              return (
                <button key={k} className={`messages-react ${who.includes(ME) ? 'mine' : ''}`} title={who.join(', ')} onClick={() => onReact?.(m.id, k)}>
                  <Icon size={12} strokeWidth={1.8} />{who.length}
                </button>
              )
            })}
            {m.task && <Tag className="messages-tag"><ListPlus size={12} strokeWidth={1.8} />{m.task}</Tag>}
            {m.links?.map((l) => <Tag key={l} className="messages-tag"><Link2 size={12} strokeWidth={1.8} /><span className="mono">{l}</span></Tag>)}
          </div>
        )}
        {!compact && m.thread?.length > 0 && (
          <button className="messages-thread-link" onClick={() => onThread(m.id)}>
            <AvatarStack names={[...new Set(m.thread.map((r) => r.who))]} size={18} />
            <span><span className="mono">{m.thread.length}</span> {m.thread.length === 1 ? 'reply' : 'replies'}</span>
            <span className="xs muted">Last reply <span className="mono">{m.thread[m.thread.length - 1].time}</span></span>
          </button>
        )}
      </div>
      {!compact && (
        <div className="messages-actions">
          <Menu align="right" width={150} trigger={<Button size="sm" variant="ghost" iconOnly icon={SmilePlus} aria-label="Add reaction" />}>
            <div className="messages-react-pick">
              {Object.entries(REACT).map(([k, Icon]) => (
                <button key={k} className="menu-item" style={{ width: 'auto' }} onClick={() => onReact(m.id, k)} aria-label={REACT_LABEL[k]}><Icon size={16} strokeWidth={1.8} /></button>
              ))}
            </div>
          </Menu>
          <Button size="sm" variant="ghost" iconOnly icon={MessageSquareReply} aria-label="Reply in thread" onClick={() => onThread(m.id)} />
          <Button size="sm" variant="ghost" iconOnly icon={ListPlus} aria-label="Turn into task" onClick={() => onTask(m)} />
          <Menu align="right" width={220} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More actions" />}>
            <MenuItem icon={Pin} onClick={() => onPin(m.id)}>{m.pinned ? 'Unpin' : 'Pin to channel'}</MenuItem>
            <MenuLabel>Link to</MenuLabel>
            <MenuItem icon={SquareKanban} onClick={() => onLink(m, 'card')}>Card</MenuItem>
            <MenuItem icon={Ticket} onClick={() => onLink(m, 'ticket')}>Request</MenuItem>
            <MenuItem icon={Contact} onClick={() => onLink(m, 'contact')}>Contact</MenuItem>
            <MenuItem icon={Link2} onClick={() => onLink(m, 'copy')}>Copy link</MenuItem>
          </Menu>
        </div>
      )}
    </div>
  )
}

function Composer({ placeholder, onSend, small }) {
  const [v, setV] = useState('')
  const [file, setFile] = useState(null)
  const ta = useRef(null)
  const fileRef = useRef(null)
  const send = () => { if (v.trim() || file) { onSend(v.trim() || file.name, file); setV(''); setFile(null) } }
  const wrap = (mark) => {
    const el = ta.current
    if (!el) return
    const [a, b] = [el.selectionStart, el.selectionEnd]
    const sel = v.slice(a, b) || 'text'
    setV(v.slice(0, a) + mark + sel + mark + v.slice(b))
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + mark.length, a + mark.length + sel.length) })
  }
  return (
    <div className={`messages-composer ${small ? 'sm' : ''}`}>
      {file && <div className="messages-file"><FileText size={16} strokeWidth={1.8} /><div className="grow"><div className="small strong">{file.name}</div><div className="xs muted mono">{file.size}</div></div><Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove file" onClick={() => setFile(null)} /></div>}
      <textarea ref={ta} rows={small ? 2 : 2} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
      <div className="row">
        {!small && <>
          <Button size="sm" variant="ghost" iconOnly icon={Bold} aria-label="Bold" onClick={() => wrap('**')} />
          <Button size="sm" variant="ghost" iconOnly icon={Italic} aria-label="Italic" onClick={() => wrap('_')} />
          <Button size="sm" variant="ghost" iconOnly icon={Code} aria-label="Code" onClick={() => wrap('`')} />
        </>}
        <Button size="sm" variant="ghost" iconOnly icon={AtSign} aria-label="Mention" onClick={() => { setV((x) => `${x}@`); ta.current?.focus() }} />
        <Button size="sm" variant="ghost" iconOnly icon={Paperclip} aria-label="Attach file" onClick={() => fileRef.current?.click()} />
        <input ref={fileRef} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile({ name: f.name, size: f.size > 1e6 ? `${(f.size / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1e3))} KB` }); e.target.value = '' }} />
        <span className="grow" />
        {!small && <span className="xs muted messages-hide-sm"><kbd>Enter</kbd> to send · <kbd>Shift</kbd> + <kbd>Enter</kbd> for new line</span>}
        <Button size="sm" variant="primary" iconOnly icon={SendHorizontal} aria-label="Send" onClick={send} disabled={!v.trim() && !file} />
      </div>
    </div>
  )
}

function Channel({ id }) {
  const ch = CHANNELS[id]
  const [msgs, setMsgs] = useState(ch.messages)
  const [pane, setPane] = useState(null) // {type:'thread', id} | {type:'details'} | {type:'pins'}
  const [q, setQ] = useState('')
  const [task, setTask] = useState(null)
  const [taskForm, setTaskForm] = useState({ title: '', to: 'My Work', who: ME, due: '2026-11-18' })
  const [link, setLink] = useState(null) // { m, kind }
  const [toast, show] = useToast()
  const go = useRefNav()
  const endRef = useRef(null)
  const isDm = ch.kind === 'dm'
  const other = isDm ? person(ch.name) : null

  useEffect(() => { const el = endRef.current; if (el) el.scrollTop = el.scrollHeight }, [msgs.length])

  const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const send = (text, file) => { setQ(''); setMsgs((a) => [...a, { id: `x${Date.now()}`, who: ME, time: now(), text, ...(file ? { file } : {}) }]) }
  const reply = (mid, text, file) => setMsgs((a) => a.map((m) => (m.id === mid ? { ...m, thread: [...(m.thread ?? []), { who: ME, time: now(), text, ...(file ? { file } : {}) }] } : m)))
  const react = (mid, k) => setMsgs((a) => a.map((m) => {
    if (m.id !== mid) return m
    const r = { ...(m.reactions ?? {}) }
    const who = r[k] ?? []
    r[k] = who.includes(ME) ? who.filter((w) => w !== ME) : [...who, ME]
    if (!r[k].length) delete r[k]
    return { ...m, reactions: r }
  }))
  const pin = (mid) => setMsgs((a) => a.map((m) => (m.id === mid ? { ...m, pinned: !m.pinned } : m)))
  const openTask = (m) => { setTask(m); setTaskForm({ title: plain(m.text).slice(0, 80), to: 'My Work', who: ME, due: '2026-11-18' }) }
  const createTask = () => {
    const board = taskForm.to !== 'My Work'
    const id = board ? { 'Web App': 'WEB-262', 'Mobile App': 'MOB-122', 'Billing board': 'PAY-265', Triage: 'WEB-262' }[taskForm.to] : null
    const label = board ? `${taskForm.to === 'Triage' ? 'Card in Triage' : `Card ${id}`} · ${taskForm.who}` : `Task for ${taskForm.who === ME ? 'you' : taskForm.who}`
    setMsgs((a) => a.map((m) => (m.id === task.id ? { ...m, task: `${label} · due ${new Date(`${taskForm.due}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` } : m)))
    setTask(null)
    show(board ? `${taskForm.to === 'Triage' ? 'Card sent to Triage' : `${id} created on ${taskForm.to}`}. It links back to this message.` : `Task added to ${taskForm.who === ME ? 'your' : `${taskForm.who}'s`} My Work`,
      board ? { label: 'Open board', onClick: () => navigate(taskForm.to === 'Triage' ? '/projects/triage' : '/projects/' + { 'Web App': 'web-app', 'Mobile App': 'mobile-app', 'Billing board': 'billing-board' }[taskForm.to]) } : { label: 'Open My Work', onClick: () => navigate('/home/my-work') })
  }
  const navigate = useNavigate()
  const doLink = (m, kind) => {
    if (kind === 'copy') { navigator.clipboard?.writeText(`https://desk.acme.com/messages/${id}#${m.id}`).catch(() => {}); show('Link to message copied'); return }
    setLink({ m, kind, pick: LINK_OPTS[kind][0] })
  }

  const thread = pane?.type === 'thread' ? msgs.find((m) => m.id === pane.id) : null
  const shown = q ? msgs.filter((m) => m.text && m.text.toLowerCase().includes(q.toLowerCase())) : msgs
  const pins = msgs.filter((m) => m.pinned)

  return (
    <div className="messages-root">
      <div className="messages-main">
        <header className="messages-head">
          {isDm
            ? <Avatar name={ch.name} size={28} presence={other?.status} />
            : <span className="messages-hash"><Hash size={16} strokeWidth={1.8} /></span>}
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 8 }}>
              <b>{ch.name}</b>
              {ch.sync && <Chip tone="info"><RefreshCw size={12} strokeWidth={1.8} />Synced with {ch.sync.app} {ch.sync.channel}</Chip>}
            </div>
            <div className="xs muted truncate">{isDm ? `${other?.role} · ${other?.shift} shift · ${other?.status}` : ch.topic}</div>
          </div>
          <div className="messages-search messages-hide-sm"><Input icon={Search} placeholder={`Search ${isDm ? 'conversation' : `#${ch.name}`}`} value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {!isDm && <button className="messages-members" onClick={() => setPane({ type: 'details' })} aria-label="Members"><AvatarStack names={ch.members.slice(0, 3)} size={22} /><span className="small muted mono">{ch.members.length}</span></button>}
          <Button size="sm" variant="ghost" iconOnly icon={Pin} aria-label="Pinned messages" onClick={() => setPane(pane?.type === 'pins' ? null : { type: 'pins' })} />
          <Button size="sm" variant="ghost" iconOnly icon={Info} aria-label="Details" onClick={() => setPane(pane?.type === 'details' ? null : { type: 'details' })} />
        </header>

        <div className="messages-stream" ref={endRef}>
          {q && <div className="messages-searchnote small muted"><span className="mono">{shown.length}</span> results for "{q}" <button className="messages-link" onClick={() => setQ('')}>Clear</button></div>}
          {!q && (
            <div className="messages-intro">
              {isDm ? <Avatar name={ch.name} size={44} /> : <span className="messages-hash lg"><Hash size={22} strokeWidth={1.8} /></span>}
              <b className="ez-section-title">{isDm ? ch.name : `#${ch.name}`}</b>
              <span className="small muted">{isDm ? `Direct messages between you and ${ch.name}.` : `Team-only channel with ${ch.members.length} members.`}</span>
            </div>
          )}
          {shown.map((m) => (
            <div key={m.id}>
              {!q && ch.unreadFrom === m.id && <div className="messages-new"><span>New</span></div>}
              <Message m={m} q={q} onThread={(mid) => setPane({ type: 'thread', id: mid })} onTask={openTask} onReact={react} onPin={pin} onLink={doLink} />
            </div>
          ))}
        </div>

        <div className="messages-composer-wrap">
          <Composer placeholder={isDm ? `Message ${ch.name}` : `Message #${ch.name}`} onSend={send} />
        </div>
      </div>

      {pane && (
        <aside className="messages-pane">
          <div className="messages-pane-head">
            <b className="ez-section-title">{pane.type === 'thread' ? 'Thread' : pane.type === 'pins' ? 'Pinned' : isDm ? 'Details' : `#${ch.name}`}</b>
            {pane.type === 'thread' && <span className="xs muted">{isDm ? ch.name : `#${ch.name}`}</span>}
            <span className="grow" />
            <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Close" onClick={() => setPane(null)} />
          </div>
          <div className="messages-pane-body">
            {thread && (
              <>
                <Message m={thread} compact />
                <div className="messages-day"><span>Replies</span></div>
                {(thread.thread ?? []).map((r, i) => <Message key={i} m={{ ...r, id: `${thread.id}-${i}` }} compact />)}
              </>
            )}
            {pane.type === 'pins' && (pins.length
              ? pins.map((m) => <Message key={m.id} m={m} compact />)
              : <Empty icon={Pin} title="No pinned messages">Pin a message to keep it here.</Empty>)}
            {pane.type === 'details' && (
              <div className="stack messages-details">
                {!isDm && <div><div className="ez-overline messages-label">Topic</div><div className="small">{ch.topic}</div></div>}
                {ch.sync && (
                  <div className="messages-sync small">
                    <RefreshCw size={14} strokeWidth={1.8} />
                    <div className="grow"><b>{ch.sync.app} sync on</b><div className="xs muted">Two-way with {ch.sync.channel}. Threads stay in sync.</div></div>
                  </div>
                )}
                <div>
                  <div className="ez-overline messages-label">Members</div>
                  {ch.members.map((n) => {
                    const p = person(n)
                    return (
                      <div key={n} className={`row small messages-member ${DM[n] && id !== DM[n] ? 'messages-member-link' : ''}`}
                        onClick={DM[n] && id !== DM[n] ? () => navigate(`/messages/${DM[n]}`) : undefined} title={DM[n] ? `Message ${n}` : undefined}>
                        <Avatar name={n} size={24} presence={p?.status} />
                        <span className="grow">{n}{n === ME && <span className="muted"> (you)</span>}</span>
                        <span className="xs muted">{p?.shift}</span>
                      </div>
                    )
                  })}
                </div>
                <div>
                  <div className="ez-overline messages-label">Files</div>
                  {ch.files.length ? ch.files.map((f) => (
                    <div key={f.name} className="messages-file" style={{ marginTop: 0, marginBottom: 'var(--space-1-5)' }}><FileText size={16} strokeWidth={1.8} /><div><div className="small strong">{f.name}</div><div className="xs muted"><span className="mono">{f.size}</span> · {f.who}</div></div></div>
                  )) : <div className="small muted">No files shared yet.</div>}
                </div>
              </div>
            )}
          </div>
          {thread && <div className="messages-pane-foot"><Composer small placeholder="Reply in thread" onSend={(t, f) => reply(thread.id, t, f)} /></div>}
        </aside>
      )}

      <Modal open={!!task} onClose={() => setTask(null)} title="Turn message into a task"
        footer={<>
          <Button onClick={() => setTask(null)}>Cancel</Button>
          <Button variant="primary" disabled={!taskForm.title.trim()} onClick={createTask}>Create task</Button>
        </>}>
        {task && (
          <div className="stack">
            <div className="messages-quote small"><b>{task.who}</b> <Rich text={task.text} /></div>
            <Field label="Title"><Input value={taskForm.title} onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))} /></Field>
            <div className="grid g2">
              <Field label="Add to"><Select value={taskForm.to} onChange={(e) => setTaskForm((f) => ({ ...f, to: e.target.value }))} options={['My Work', 'Web App', 'Mobile App', 'Billing board', 'Triage']} /></Field>
              <Field label="Assignee"><Select value={taskForm.who} onChange={(e) => setTaskForm((f) => ({ ...f, who: e.target.value }))} options={TEAM.map((t) => t.name)} /></Field>
            </div>
            <Field label="Due"><Input type="date" value={taskForm.due} onChange={(e) => setTaskForm((f) => ({ ...f, due: e.target.value }))} /></Field>
            <div className="xs muted">The task links back to this message.</div>
          </div>
        )}
      </Modal>

      <Modal open={!!link} onClose={() => setLink(null)} title={link ? `Link message to a ${link.kind === 'ticket' ? 'request' : link.kind}` : ''}
        footer={<><Button onClick={() => setLink(null)}>Cancel</Button><Button variant="primary" onClick={() => {
          const label = link.pick.split(' · ')[0]
          setMsgs((a) => a.map((m) => (m.id === link.m.id ? { ...m, links: [...new Set([...(m.links ?? []), label])] } : m)))
          show(`Message linked to ${label}. It shows in the ${link.kind === 'contact' ? "contact's timeline" : link.kind === 'card' ? "card's activity" : "request's notes"}.`)
          setLink(null)
        }}>Link</Button></>}>
        {link && (
          <div className="stack">
            <div className="messages-quote small"><b>{link.m.who}</b> <Rich text={link.m.text} /></div>
            <Field label={link.kind === 'ticket' ? 'Request' : link.kind === 'card' ? 'Card' : 'Contact'}>
              <Select value={link.pick} onChange={(e) => setLink((l) => ({ ...l, pick: e.target.value }))} options={LINK_OPTS[link.kind]} />
            </Field>
          </div>
        )}
      </Modal>
      {toast}
    </div>
  )
}

const LINK_OPTS = {
  card: ['WEB-247 · Login fails with null pointer on Safari 17', 'PAY-257 · Payouts delayed for EUR accounts', 'PAY-262 · Proration applied twice on plan change', 'WEB-232 · Webhook retries returning 502', 'WEB-259 · Customers report slow inbox load on large accounts'],
  ticket: ['#1042 · November invoice $40 too high after plan change', '#1041 · Login fails on Safari 17', '#1040 · Refund not received after 10 days', '#1036 · Webhook retries returning 502', '#1028 · API rate limit errors on /payments'],
  contact: ['John Carter · Carter & Co', 'Marco Rossi · Rossi Labs', 'Yuki Tanaka · Hoshi', 'Priya Mehta · Kite HQ', 'Sam Patel · Northwind', 'Ana Lopez · Lopez Partners'],
}

export default function Page({ page }) {
  const id = CHANNELS[page] ? page : 'support'
  return <Channel key={id} id={id} />
}
