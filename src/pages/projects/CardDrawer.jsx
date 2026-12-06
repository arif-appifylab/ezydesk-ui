// Card detail: a centred dialog, content on the left and actions on the right.
// (The file keeps its old name because other modules import TypeLabel, BUILD, fmtDate and cardPath from it.)
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Video, Hash, TicketPlus, GitPullRequest, GitBranch, Ticket, MessageSquare, FileText, Link2, Plus, Sparkles, Copy, Clock, Eye, EyeOff,
  ArrowUpRight, ArrowRight, Users, Tag as TagIcon, ListChecks, CalendarClock, Paperclip, Image as ImageIcon, SlidersHorizontal, Archive,
  Trash, LayoutTemplate, Share2, MessagesSquare, X, Bell, Check, RotateCcw, Lock, Bot,
} from 'lucide-react'
import {
  Modal, Button, Chip, Avatar, AvatarStack, Switch, Textarea, Select, Tabs, Menu, MenuItem, MenuLabel, Field, Input, Progress, Alert, cx,
} from '../../components/ui'
import { TYPES } from './data'
import { THREADS } from '../inbox/data'
import { chatRoomsStore, postToRoom } from '../../data/chatBridge'
import { useStore } from '../settings/toast'
import { addRequest } from '../tickets/store'
import { incidentHref } from '../../data/incidents'
import { useToast, cardSpace, requestHref } from './toast'
import {
  useBoards, patchCard, moveCard, copyCard, deleteCard, archiveCard, patchBoard, openSlackThread, replySlack, alertNote, cardLink,
  uid, ME, TODAY, SLACK_CHANNELS,
} from './store'
import { Pop, LabelChips, LabelPicker, MemberPicker, DatesForm, CoverPicker } from './pickers'
import { useDelegatableAgents, delegateLine } from '../ai/store'

const SW = 1.8
export const BUILD = { passed: ['ok', 'Build passed'], failed: ['bad', 'Build failed'], running: ['warn', 'Build running'] }

/** A label as a coloured dot and its name. `type` is the label's name; colour comes from the starter labels. */
export const TypeLabel = ({ type }) => (type ? <span className={`projects-type projects-type--${TYPES[type] ?? 'neutral'}`}><i aria-hidden="true" />{type}</span> : null)

export const fmtDate = (iso) => {
  if (!iso) return null
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

// Customer's inbox thread: the one linked to this card's request, else their latest thread (src/pages/inbox/data.js).
const inboxFor = (name, ticket) => {
  const mine = THREADS.filter((t) => t.name === name)
  const t = mine.find((x) => x.contact?.linked?.requests?.some((r) => r.id === ticket)) ?? mine[0]
  return t ? `/inbox/${t.product}?thread=${t.id}` : `/crm/contacts?q=${encodeURIComponent(name)}`
}
// Request status as shown in Requests (src/pages/tickets/data.js).
const REQ_STATUS = { '#1047': 'Pending customer', '#1042': 'Open', '#1041': 'In progress', '#1040': 'Open', '#1039': 'In progress', '#1036': 'In progress', '#1035': 'Open', '#1033': 'Closed', '#1031': 'Open' }
const LINKABLE = [['#1028', 'API rate limit errors on /payments'], ['#1038', "Can't invite teammates to workspace"], ['#1030', 'Bulk import stuck at 80%']]
const BREAKDOWN = ['Reproduce and write a failing test', 'Implement the fix', 'Update docs or macro if behaviour changes']
const FIELD_TYPES = ['Text', 'Number', 'Date', 'Dropdown', 'Checkbox']
const fmtSize = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

const SideBtn = ({ icon: Icon, children, ...rest }) => (
  <button type="button" className="vela-btn vela-btn--secondary vela-btn--sm projects-side-btn" {...rest}>
    {Icon && <Icon strokeWidth={SW} aria-hidden="true" />}<span className="grow truncate">{children}</span>
  </button>
)
const H = ({ icon: Icon, children, right }) => (
  <div className="projects-sec-h"><Icon size={16} strokeWidth={SW} aria-hidden="true" /><h3 className="ez-section-title grow">{children}</h3>{right}</div>
)

function Checklist({ card, cl }) {
  const [name, setName] = useState(null)
  const [item, setItem] = useState('')
  const done = cl.items.filter((i) => i.done).length
  const pct = cl.items.length ? Math.round((done / cl.items.length) * 100) : 0
  const edit = (fn) => patchCard(card.id, (c) => ({ checklists: c.checklists.map((x) => (x.id === cl.id ? fn(x) : x)) }))
  const rename = () => { if (name?.trim()) edit((x) => ({ ...x, name: name.trim() })); setName(null) }
  return (
    <section className="projects-sec">
      <H icon={ListChecks} right={<Button size="sm" variant="ghost" onClick={() => patchCard(card.id, (c) => ({ checklists: c.checklists.filter((x) => x.id !== cl.id) }), `Checklist ${cl.name} deleted`)}>Delete</Button>}>
        {name === null
          ? <button type="button" className="projects-inline" onClick={() => setName(cl.name)} title="Rename checklist">{cl.name}</button>
          : <input autoFocus className="vela-input vela-input--sm" aria-label="Checklist name" value={name} onChange={(e) => setName(e.target.value)} onBlur={rename}
              onKeyDown={(e) => { if (e.key === 'Enter') rename(); if (e.key === 'Escape') { e.stopPropagation(); setName(null) } }} />}
      </H>
      <div className="row small projects-cl-progress"><span className="ez-mono muted">{pct}%</span><div className="grow"><Progress value={pct} tone={pct === 100 ? 'ok' : undefined} /></div></div>
      <div className="projects-cl-items">
        {cl.items.map((i) => (
          <div key={i.id} className="row small projects-cl-item">
            <input type="checkbox" className="ez-checkbox" checked={i.done} aria-label={i.t}
              onChange={() => edit((x) => ({ ...x, items: x.items.map((y) => (y.id === i.id ? { ...y, done: !y.done } : y)) }))} />
            <span className={cx('grow', i.done && 'projects-struck')}>{i.t}</span>
            {i.who && <Avatar name={i.who} size={24} />}
            <Button size="sm" variant="ghost" iconOnly icon={X} className="projects-on-hover" aria-label={`Delete item ${i.t}`} onClick={() => edit((x) => ({ ...x, items: x.items.filter((y) => y.id !== i.id) }))} />
          </div>
        ))}
      </div>
      <input className="vela-input vela-input--sm" aria-label={`Add an item to ${cl.name}`} placeholder="Add an item, Enter to save" value={item}
        onChange={(e) => setItem(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && item.trim()) { edit((x) => ({ ...x, items: [...x.items, { id: uid('i'), t: item.trim(), done: false }] })); setItem('') } }} />
    </section>
  )
}

function FieldsManager({ board }) {
  const [f, setF] = useState({ name: '', type: 'Text', options: '' })
  const add = () => {
    patchBoard(board.id, (b) => ({ fields: [...b.fields, { id: uid('f'), name: f.name.trim(), type: f.type.toLowerCase(), options: f.options.split(',').map((o) => o.trim()).filter(Boolean) }] }))
    setF({ name: '', type: 'Text', options: '' })
  }
  return (
    <div className="projects-pop-body">
      {board.fields.map((x) => (
        <div key={x.id} className="row small">
          <span className="grow truncate">{x.name}</span><span className="xs muted">{x.type}</span>
          <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Delete field ${x.name}`} disabled={x.id === 'priority'}
            onClick={() => patchBoard(board.id, (b) => ({ fields: b.fields.filter((y) => y.id !== x.id) }))} />
        </div>
      ))}
      <Field label="New field"><Input className="vela-input--sm" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Field name" /></Field>
      <Field label="Type"><Select className="vela-input--sm" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} options={FIELD_TYPES} /></Field>
      {f.type === 'Dropdown' && <Field label="Options" hint="Separate with commas."><Input className="vela-input--sm" value={f.options} onChange={(e) => setF({ ...f, options: e.target.value })} placeholder="Low, Medium, High" /></Field>}
      <Button size="sm" disabled={!f.name.trim() || (f.type === 'Dropdown' && !f.options.trim())} onClick={add}>Add field</Button>
    </div>
  )
}

export default function CardDrawer({ cardId, onClose, onOpenCard }) {
  const navigate = useNavigate()
  const { boards, cards } = useBoards()
  const [rooms] = useStore(chatRoomsStore)
  const [toast, show] = useToast()
  const [tab, setTab] = useState('comments')
  const [draft, setDraft] = useState('')
  const [visible, setVisible] = useState(false)
  const [title, setTitle] = useState(null)
  const [desc, setDesc] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [slackDraft, setSlackDraft] = useState('')
  const [form, setForm] = useState({})
  const fileRef = useRef(null)
  const slackRef = useRef(null)
  const agents = useDelegatableAgents()
  const card = cards.find((c) => c.id === cardId)
  if (!card) return null
  const board = boards.find((b) => b.id === card.space)
  const lists = board.lists.filter((l) => !l.archived)
  const list = board.lists.find((l) => l.id === card.list)
  const up = (patch, note) => patchCard(card.id, patch, note)
  const ticketGone = card.ticket && ['Closed', 'Resolved'].includes(REQ_STATUS[card.ticket])
  // A real request in Conversations › Requests, linked back to this card.
  const createRequest = () => {
    const product = card.space === 'billing-board' ? 'Acme Pay' : 'Acme CRM'
    const r = addRequest({ subject: card.title, product, source: 'Card', category: 'Bug', contact: { name: card.contact ?? 'Internal', email: '', company: '—' }, card: { id: card.id, column: card.status, board: board?.name ?? '' }, isNew: true })
    up({ ticket: `#${r.id}`, newTicket: true }, `Request #${r.id} created and linked`)
    show(`Request #${r.id} created and linked to this card`, { label: 'Open request', onClick: () => navigate(requestHref(r.id)) })
  }
  const watching = card.watchers.includes(ME)
  const late = card.due && card.due < TODAY && !card.done
  const link = `https://desk.acme.com${cardLink(card.id)}`
  const toggle = (key, v) => (c) => ({ [key]: c[key].includes(v) ? c[key].filter((x) => x !== v) : [...c[key], v] })

  const saveTitle = () => { if (title?.trim() && title.trim() !== card.title) up({ title: title.trim() }, `${ME} renamed this card`); setTitle(null) }
  const post = () => {
    if (!draft.trim()) return
    up((c) => ({ comments: [...c.comments, { who: ME, when: 'Just now', text: draft.trim(), visible }] }))
    setDraft('')
    const note = alertNote(board.id, 'comment')
    if (visible && card.contact) show(`Posted as a reply in ${card.contact}'s thread and portal`)
    else if (note) show(`Comment added${note}`)
  }
  const addFiles = (files) => {
    const added = [...files].map((f) => ({ id: uid('a'), name: f.name, size: fmtSize(f.size), url: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined, when: 'Just now' }))
    if (!added.length) return
    up((c) => ({ attachments: [...c.attachments, ...added] }), `${ME} attached ${added.length === 1 ? added[0].name : `${added.length} files`}`)
  }
  const move = (listId, close) => {
    const to = moveCard(card.id, listId)
    close?.()
    if (to) show(card.ticket ? `${card.id} moved to ${to}. Request ${card.ticket} updated and ${card.contact} notified.` : `${card.id} moved to ${to}${alertNote(board.id, 'moved')}`)
  }
  const fieldValue = (f) => (f.id === 'priority' ? card.priority : card.fields[f.id])
  const setField = (f, v) => (f.id === 'priority' ? up({ priority: v }, `Priority set to ${v}`) : up((c) => ({ fields: { ...c.fields, [f.id]: v } })))
  const aiDone = card.checklists.some((c) => c.ai)

  return (
    <>
      <Modal open onClose={confirm ? () => setConfirm(false) : onClose} width={1000}
        title={<span className="projects-drawer-title"><span className="ez-mono">{card.id}</span><span>{board.name} · in list {list?.name ?? card.status}</span></span>}>
        {card.cover && (
          <div className={cx('projects-dialog-cover', card.cover.kind === 'color' && `projects-c-${card.cover.color}`)}>
            {card.cover.kind === 'image' && (card.cover.url ? <img src={card.cover.url} alt="" /> : <ImageIcon size={22} strokeWidth={SW} aria-hidden="true" />)}
          </div>
        )}
        {card.archived && <Alert tone="warning" className="projects-banner"><div className="row between"><span>This card is archived.</span><Button size="sm" icon={RotateCcw} onClick={() => archiveCard(card.id, false)}>Send to board</Button></div></Alert>}
        {card.template && <Alert tone="info" className="projects-banner"><div className="row between"><span>This is a template card.</span><Button size="sm" icon={Copy} onClick={() => { const id = copyCard(card.id); show(`${id} created from this template`, { label: 'Open', onClick: () => onOpenCard?.(id) }) }}>Create card from template</Button></div></Alert>}

        <div className="projects-dialog">
          <div className="projects-dialog-main">
            <div className="row projects-title-row">
              <button type="button" className={cx('projects-done', card.done && 'on')} role="checkbox" aria-checked={card.done} aria-label="Mark as done" title={card.done ? 'Done' : 'Mark as done'}
                onClick={() => { up({ done: !card.done }, `${ME} marked this ${card.done ? 'not done' : 'done'}`); if (!card.done) { const n = alertNote(board.id, 'done'); if (n) show(`${card.id} marked done${n}`) } }}>
                {card.done && <Check size={14} strokeWidth={3} aria-hidden="true" />}
              </button>
              {title === null
                ? <h2 className="projects-card-h grow"><button type="button" className="projects-inline" onClick={() => setTitle(card.title)} title="Edit title">{card.title}</button></h2>
                : <Textarea autoFocus rows={2} className="projects-title-input" aria-label="Card title" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveTitle() } if (e.key === 'Escape') { e.stopPropagation(); setTitle(null) } }} />}
            </div>

            <div className="projects-facts">
              {card.members.length > 0 && <div><span className="projects-fact-l">Members</span><AvatarStack names={card.members} size={24} /></div>}
              {card.delegate && <div><span className="projects-fact-l">AI agent</span><span className="row small"><Bot size={14} strokeWidth={SW} aria-hidden="true" />{delegateLine(card.delegate, card.members[0] ?? ME)}</span></div>}
              {card.labels.length > 0 && <div><span className="projects-fact-l">Labels</span><LabelChips board={board} ids={card.labels} /></div>}
              {(card.start || card.due) && (
                <div><span className="projects-fact-l">Dates</span>
                  <span className="row small"><span className="ez-mono">{card.start ? `${fmtDate(card.start)} → ` : ''}{fmtDate(card.due) ?? 'No due date'}</span>
                    {card.done ? <Chip tone="ok">Done</Chip> : late ? <Chip tone="bad">Overdue</Chip> : null}
                    {card.due && card.reminder !== 'None' && <span className="row xs muted projects-remind"><Bell size={14} strokeWidth={SW} aria-hidden="true" />{card.reminder}</span>}
                  </span>
                </div>
              )}
              {watching && <div><span className="projects-fact-l">Notifications</span><span className="row small muted"><Eye size={14} strokeWidth={SW} aria-hidden="true" />Watching</span></div>}
            </div>
            {card.fromSlack && (
              <div className="row small muted projects-origin"><Hash size={14} strokeWidth={SW} aria-hidden="true" />Created from a Slack message in {card.fromSlack.channel}{card.fromSlack.by ? ` by ${card.fromSlack.by}` : ''}</div>
            )}

            <section className="projects-sec">
              <H icon={FileText} right={desc === null && card.description ? <Button size="sm" variant="ghost" onClick={() => setDesc(card.description)}>Edit</Button> : null}>Description</H>
              {desc === null ? (
                card.description
                  ? <p className="small projects-desc">{card.description}</p>
                  : <button type="button" className="projects-desc-empty small" onClick={() => setDesc('')}>Add a more detailed description</button>
              ) : (
                <div className="stack sm">
                  <Textarea autoFocus rows={4} aria-label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
                  <div className="row"><Button size="sm" onClick={() => { up({ description: desc.trim() }, `${ME} edited the description`); setDesc(null) }}>Save description</Button><Button size="sm" variant="ghost" onClick={() => setDesc(null)}>Cancel</Button></div>
                </div>
              )}
            </section>

            {(card.branch || card.pr || card.version || card.aiReview) && (
              <section className="projects-sec">
                <H icon={GitBranch}>Development</H>
                <div className="projects-props">
                  {card.branch && <>
                    <span>Branch</span>
                    <div className="row"><span className="ez-mono truncate">{card.branch}</span>
                      <Button size="sm" variant="ghost" iconOnly icon={Copy} aria-label="Copy branch name" onClick={() => { navigator.clipboard?.writeText(card.branch).catch(() => {}); show('Branch name copied') }} /></div>
                  </>}
                  {card.pr && <>
                    <span>Pull request</span>
                    <div className="row"><GitPullRequest size={14} strokeWidth={SW} className="muted" aria-hidden="true" /><span className="ez-mono">{card.pr}</span><span className="muted">GitHub</span><Chip tone={BUILD[card.build]?.[0]}>{BUILD[card.build]?.[1] ?? 'No build'}</Chip></div>
                  </>}
                  {card.version && <><span>Version</span><div className="ez-mono ok">{card.version}</div></>}
                </div>
                {card.aiReview && (
                  <div className="projects-ai small"><Sparkles size={16} strokeWidth={SW} aria-hidden="true" /><div><b>AI PR review</b><div className="muted">{card.aiReview}</div></div></div>
                )}
              </section>
            )}

            {board.fields.length > 0 && (
              <section className="projects-sec">
                <H icon={SlidersHorizontal}>Custom fields</H>
                <div className="projects-fields">
                  {board.fields.map((f) => (
                    <label key={f.id} className="projects-field">
                      <span className="projects-fact-l">{f.name}</span>
                      {f.type === 'dropdown' ? <Select className="vela-input--sm" value={fieldValue(f) ?? '—'} options={f.id === 'priority' ? f.options : ['—', ...f.options]} onChange={(e) => setField(f, e.target.value === '—' ? '' : e.target.value)} />
                        : f.type === 'checkbox' ? <input type="checkbox" className="ez-checkbox" checked={!!fieldValue(f)} onChange={(e) => setField(f, e.target.checked)} />
                          : <input className="vela-input vela-input--sm" type={f.type === 'text' ? 'text' : f.type} value={fieldValue(f) ?? ''} placeholder="Empty" onChange={(e) => setField(f, e.target.value)} />}
                    </label>
                  ))}
                </div>
              </section>
            )}

            {card.attachments.length > 0 && (
              <section className="projects-sec">
                <H icon={Paperclip} right={<Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>Add</Button>}>Attachments</H>
                <div className="stack sm">
                  {card.attachments.map((a) => (
                    <div key={a.id} className="row small projects-att">
                      <span className="projects-att-thumb">{a.url ? <img src={a.url} alt="" /> : <FileText size={16} strokeWidth={SW} aria-hidden="true" />}</span>
                      <div className="grow"><div className="strong truncate">{a.name}</div><div className="xs muted">{a.size}{a.when ? ` · ${a.when}` : ' · 12 Nov'}</div></div>
                      {a.url && <Button size="sm" variant="ghost" onClick={() => up({ cover: card.cover?.url === a.url ? null : { kind: 'image', url: a.url } })}>{card.cover?.url === a.url ? 'Remove cover' : 'Make cover'}</Button>}
                      <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Remove ${a.name}`} onClick={() => up((c) => ({ attachments: c.attachments.filter((x) => x.id !== a.id), cover: c.cover?.url && c.cover.url === a.url ? null : c.cover }), `${ME} removed ${a.name}`)} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {card.checklists.map((cl) => <Checklist key={cl.id} card={card} cl={cl} />)}

            <section className="projects-sec">
              <H icon={Link2}>Links</H>
              <div className="projects-links">
                {card.ticket && (
                  <button className="projects-link" onClick={() => navigate(requestHref(card.ticket, ticketGone))}>
                    <Ticket size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">Request <span className="ez-mono">{card.ticket}</span> · {card.contact ?? 'created from card'}</span>
                    <Chip tone={ticketGone ? 'ok' : 'info'}>{card.newTicket ? 'Open' : REQ_STATUS[card.ticket] ?? 'Open'}</Chip><ArrowUpRight size={14} strokeWidth={SW} aria-hidden="true" />
                  </button>
                )}
                {card.contact && (
                  <button className="projects-link" onClick={() => navigate(inboxFor(card.contact, card.ticket))}>
                    <MessageSquare size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">Chat thread with {card.contact}</span>
                    <span className="xs muted projects-hide-sm">Card moves post a note</span><ArrowUpRight size={14} strokeWidth={SW} aria-hidden="true" />
                  </button>
                )}
                {card.related.map((r) => <div key={r.id} className="row"><Link2 size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">{r.rel} <span className="ez-mono">{r.id}</span> {r.title}</span></div>)}
                {card.docs.map((x) => (
                  <button key={x} className="projects-link" onClick={() => navigate(`/docs/engineering?doc=${x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`)}><FileText size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">Doc · {x}</span><ArrowUpRight size={14} strokeWidth={SW} aria-hidden="true" /></button>
                ))}
                {card.links.map(([id, t]) => (
                  <button key={id} className="projects-link" onClick={() => navigate(requestHref(id))}><Ticket size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">Request <span className="ez-mono">{id}</span> · {t}</span><span className="xs muted">Linked now</span></button>
                ))}
                {card.rooms.map((r) => (
                  <button key={r.key} className="projects-link" onClick={() => navigate(r.href)}><MessagesSquare size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">Thread in the {r.name} room</span><span className="xs muted">Team chat</span><ArrowUpRight size={14} strokeWidth={SW} aria-hidden="true" /></button>
                ))}
                <Menu width={280} trigger={<Button size="sm" variant="ghost" icon={Plus}>Link a request</Button>}>
                  <MenuLabel>Open requests</MenuLabel>
                  {LINKABLE.filter(([id]) => id !== card.ticket && !card.links.some((l) => l[0] === id)).map(([id, t]) => (
                    <MenuItem key={id} icon={Ticket} onClick={() => up((c) => ({ links: [...c.links, [id, t]] }), `Linked request ${id}`)}>{id} · {t}</MenuItem>
                  ))}
                </Menu>
              </div>
            </section>

            {card.slack && (
              <section className="projects-sec" ref={slackRef}>
                <H icon={Hash} right={<Button size="sm" variant="ghost" onClick={() => show(`Opening the thread in Slack ${card.slack.channel}`)}>Open in Slack</Button>}>Slack thread</H>
                <div className="projects-slack">
                  <div className="xs muted">In {card.slack.channel} · replies show here and in Slack</div>
                  {card.slack.replies.map((r) => (
                    <div key={r.id} className="row projects-triage-head">
                      <Avatar name={r.who} size={24} />
                      <div className="grow small"><b className="strong">{r.who}</b> <span className="muted xs">{r.when}</span><div>{r.text}</div></div>
                    </div>
                  ))}
                  {card.slack.replies.length < 2 && <div className="xs muted">Waiting for a reply in Slack…</div>}
                  <div className="row">
                    <input className="vela-input vela-input--sm" aria-label="Reply in the Slack thread" placeholder={`Reply in ${card.slack.channel}`} value={slackDraft} onChange={(e) => setSlackDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && slackDraft.trim()) { replySlack(card.id, slackDraft.trim()); setSlackDraft('') } }} />
                    <Button size="sm" disabled={!slackDraft.trim()} onClick={() => { replySlack(card.id, slackDraft.trim()); setSlackDraft('') }}>Reply</Button>
                  </div>
                </div>
              </section>
            )}

            <section className="projects-sec projects-discuss">
              <Tabs value={tab} onChange={setTab} items={[{ id: 'comments', label: 'Comments' }, { id: 'activity', label: 'Activity' }]} />
              {tab === 'comments' ? (
                <div className="stack">
                  <div className="projects-composer">
                    <Textarea rows={2} aria-label="Comment" placeholder="Write a comment, @mention someone" value={draft} onChange={(e) => setDraft(e.target.value)} />
                    <div className="row between projects-composer-foot">
                      <label className="row small muted"><Switch on={visible} onChange={setVisible} label="Visible to customer" />Visible to customer</label>
                      <Button size="sm" variant="primary" onClick={post} disabled={!draft.trim()}>Comment</Button>
                    </div>
                    {visible && (card.contact
                      ? <div className="xs muted projects-composer-hint">Posts as a reply in {card.contact}'s thread and portal.</div>
                      : <div className="xs muted projects-composer-hint">No customer is linked to this card yet.</div>)}
                  </div>
                  {[...card.comments].reverse().map((m, i) => (
                    <div key={i} className="row projects-triage-head">
                      <Avatar name={m.who} size={32} />
                      <div className="grow">
                        <div className="row wrap small"><b className="strong">{m.who}</b><span className="muted xs">{m.when}</span>
                          {m.customer && <Chip tone="info">Customer · via chat</Chip>}
                          {m.visible && <Chip tone="acc"><Eye strokeWidth={SW} aria-hidden="true" />Visible to customer</Chip>}
                        </div>
                        <div className="small projects-comment-text">{m.text}</div>
                      </div>
                    </div>
                  ))}
                  {!card.comments.length && <div className="small muted">No comments yet.</div>}
                </div>
              ) : (
                <div className="stack sm">
                  {card.activity.map((a, i) => <div key={i} className="row small muted projects-activity"><Clock size={14} strokeWidth={SW} aria-hidden="true" />{a}</div>)}
                </div>
              )}
            </section>
          </div>

          <aside className="projects-dialog-side" aria-label="Card actions">
            <div className="projects-side-h">Add to card</div>
            <Pop align="right" width={260} title="Members" trigger={<SideBtn icon={Users}>Members</SideBtn>}>
              <MemberPicker options={board.members} value={card.members} onToggle={(n) => up(toggle('members', n), `${card.members.includes(n) ? 'Removed' : 'Added'} ${n}`)}
                agents={agents.map((a) => a.name)} delegate={card.delegate ?? null}
                onDelegate={(name) => up({ delegate: name, members: name && !card.members.length ? [ME] : card.members }, name ? `${ME} delegated this card to ${name}` : `${ME} took the card back from ${card.delegate}`)} />
            </Pop>
            <Pop align="right" width={280} title="Labels" trigger={<SideBtn icon={TagIcon}>Labels</SideBtn>}>
              <LabelPicker board={board} value={card.labels} onToggle={(id) => up(toggle('labels', id))} />
            </Pop>
            <Pop align="right" width={260} title="Add checklist" trigger={<SideBtn icon={ListChecks}>Checklist</SideBtn>}>
              {(close) => (
                <div className="projects-pop-body">
                  <Field label="Title"><Input autoFocus className="vela-input--sm" value={form.cl ?? 'Checklist'} onChange={(e) => setForm({ ...form, cl: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter' && (form.cl ?? 'Checklist').trim()) { up((c) => ({ checklists: [...c.checklists, { id: uid('cl'), name: (form.cl ?? 'Checklist').trim(), items: [] }] })); setForm({ ...form, cl: undefined }); close() } }} /></Field>
                  <Button size="sm" disabled={!(form.cl ?? 'Checklist').trim()} onClick={() => { up((c) => ({ checklists: [...c.checklists, { id: uid('cl'), name: (form.cl ?? 'Checklist').trim(), items: [] }] })); setForm({ ...form, cl: undefined }); close() }}>Add checklist</Button>
                </div>
              )}
            </Pop>
            <SideBtn icon={Sparkles} disabled={aiDone} title="AI writes a checklist of sub-tasks from the title and description"
              onClick={() => { up((c) => ({ checklists: [...c.checklists, { id: uid('cl'), name: 'AI break down', ai: true, items: BREAKDOWN.map((t) => ({ id: uid('i'), t, done: false, who: card.assignee })) }] })); show('AI added a checklist with 3 sub-tasks') }}>AI break down</SideBtn>
            <Pop align="right" width={260} title="Dates" trigger={<SideBtn icon={CalendarClock}>Dates</SideBtn>}>
              {(close) => <DatesForm card={card} close={close} onSave={(p) => up(p, p.due ? `Due date set to ${fmtDate(p.due)}` : 'Dates removed')} />}
            </Pop>
            <SideBtn icon={Paperclip} onClick={() => fileRef.current?.click()}>Attachment</SideBtn>
            <input ref={fileRef} type="file" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            <Pop align="right" width={260} title="Cover" trigger={<SideBtn icon={ImageIcon}>Cover</SideBtn>}>
              <CoverPicker card={card} onChange={(cover) => up({ cover })} />
            </Pop>
            <Pop align="right" width={280} title="Custom fields" trigger={<SideBtn icon={SlidersHorizontal}>Custom fields</SideBtn>}>
              <FieldsManager board={board} />
            </Pop>

            <div className="projects-side-h">Discuss</div>
            {card.slack
              ? <SideBtn icon={Hash} onClick={() => slackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>View Slack thread</SideBtn>
              : (
                <Pop align="right" width={260} title="Open Slack discussion" trigger={<SideBtn icon={Hash}>Open Slack discussion</SideBtn>}>
                  {(close) => (
                    <div className="projects-pop-body">
                      <Field label="Channel" hint="A thread starts with a link to this card. Replies show inside the card."><Select className="vela-input--sm" value={form.channel ?? board.alerts.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} options={SLACK_CHANNELS} /></Field>
                      <Button size="sm" onClick={() => { const ch = form.channel ?? board.alerts.channel; openSlackThread(card.id, ch); close(); show(`Slack thread opened in ${ch}`) }}>Open thread</Button>
                    </div>
                  )}
                </Pop>
              )}
            <Pop align="right" width={260} title="Open thread in a room" trigger={<SideBtn icon={MessagesSquare}>Open thread in a room</SideBtn>}>
              {(close) => (
                <div className="projects-pick-list">
                  {rooms.map((r) => (
                    <button key={r.id} type="button" className="projects-pick" onClick={() => {
                      const href = postToRoom(r.id, { text: `Thread for ${card.id}: ${card.title}`, card: { id: card.id, title: card.title } })
                      up((c) => ({ rooms: [...c.rooms, { key: uid('r'), id: r.id, name: r.name, href }] }), `${ME} opened a thread in the ${r.name} room`)
                      close()
                      show(`Card posted in the ${r.name} room`, { label: 'Open room', onClick: () => navigate(href) })
                    }}>
                      {r.type === 'private' ? <Lock size={16} strokeWidth={SW} aria-hidden="true" /> : <Hash size={16} strokeWidth={SW} aria-hidden="true" />}
                      <span className="grow truncate small">{r.name}</span><span className="xs muted">{r.type === 'private' ? 'Private' : 'Public'}</span>
                    </button>
                  ))}
                  {!rooms.length && <div className="small muted">No rooms to post in.</div>}
                </div>
              )}
            </Pop>
            <SideBtn icon={Video} onClick={() => navigate(`/meeting/room?card=${card.id}&title=${encodeURIComponent(card.title)}${card.contact ? `&with=${encodeURIComponent(card.contact)}` : ''}`)}>Start meeting</SideBtn>
            {!card.ticket && (
              <SideBtn icon={TicketPlus} onClick={createRequest}>Create request</SideBtn>
            )}

            <div className="projects-side-h">Actions</div>
            <SideBtn icon={watching ? EyeOff : Eye} aria-pressed={watching} onClick={() => up(toggle('watchers', ME))}>{watching ? 'Stop watching' : 'Watch'}</SideBtn>
            <Pop align="right" width={260} title="Move card" trigger={<SideBtn icon={ArrowRight}>Move</SideBtn>}>
              {(close) => (
                <div className="projects-pick-list">
                  {lists.map((l) => (
                    <button key={l.id} type="button" className="projects-pick" disabled={l.id === card.list} onClick={() => move(l.id, close)}>
                      <span className="grow truncate small">{l.name}</span>{l.id === card.list && <span className="xs muted">Current</span>}
                    </button>
                  ))}
                </div>
              )}
            </Pop>
            <Pop align="right" width={280} title="Copy card" trigger={<SideBtn icon={Copy}>Copy</SideBtn>}>
              {(close) => (
                <div className="projects-pop-body">
                  <Field label="Title"><Input className="vela-input--sm" value={form.copyTitle ?? card.title} onChange={(e) => setForm({ ...form, copyTitle: e.target.value })} /></Field>
                  <Field label="List"><select className="vela-input vela-input--sm ez-kit-select" value={form.copyList ?? card.list} onChange={(e) => setForm({ ...form, copyList: e.target.value })}>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>
                  <label className="row small"><input type="checkbox" className="ez-checkbox" checked={form.keep ?? true} onChange={(e) => setForm({ ...form, keep: e.target.checked })} />Keep checklists</label>
                  <Button size="sm" disabled={!(form.copyTitle ?? card.title).trim()} onClick={() => {
                    const id = copyCard(card.id, { title: (form.copyTitle ?? card.title).trim(), listId: lists.some((l) => l.id === (form.copyList ?? card.list)) ? (form.copyList ?? card.list) : lists[0]?.id, keep: form.keep ?? true })
                    setForm({}); close(); show(`${id} created as a copy`, { label: 'Open', onClick: () => onOpenCard?.(id) })
                  }}>Create copy</Button>
                </div>
              )}
            </Pop>
            <SideBtn icon={LayoutTemplate} aria-pressed={card.template} onClick={() => { up({ template: !card.template }, card.template ? 'Template removed' : `${ME} made this a template`); show(card.template ? 'No longer a template' : `${card.id} is now a template card`) }}>{card.template ? 'Remove template' : 'Make template'}</SideBtn>
            <SideBtn icon={Share2} onClick={() => { navigator.clipboard?.writeText(link).catch(() => {}); show('Link to this card copied') }}>Share link</SideBtn>
            <SideBtn icon={card.archived ? RotateCcw : Archive} onClick={() => { const was = card.archived; archiveCard(card.id, !was); if (!was) show(`${card.id} archived${alertNote(board.id, 'archived')}`, { label: 'Undo', onClick: () => archiveCard(card.id, false) }) }}>{card.archived ? 'Send to board' : 'Archive'}</SideBtn>
            <button type="button" className="vela-btn vela-btn--ghost vela-btn--sm projects-side-btn projects-side-btn--danger" onClick={() => setConfirm(true)}>
              <Trash strokeWidth={SW} aria-hidden="true" /><span className="grow">Delete</span>
            </button>
          </aside>
        </div>
      </Modal>
      <Modal open={confirm} onClose={() => setConfirm(false)} title={`Delete ${card.id}?`} width={420}
        footer={<><Button onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" onClick={() => { deleteCard(card.id); onClose() }}>Delete card</Button></>}>
        <p className="small">The card, its comments, checklists and attachments are removed for everyone. This cannot be undone. Archive it instead if you may need it later.</p>
      </Modal>
      {toast}
    </>
  )
}

/** Link target for a card id (used by other views and sections). */
export const cardPath = (id) => `/projects/${cardSpace(id)}`
