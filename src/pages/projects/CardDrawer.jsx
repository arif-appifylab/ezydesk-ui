import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Video, Hash, TicketPlus, GitPullRequest, GitBranch, Ticket, MessageSquare, FileText,
  Link2, Plus, Sparkles, Copy, Clock, Eye, ArrowUpRight,
} from 'lucide-react'
import { Drawer, Button, Chip, Tag, Avatar, AvatarStack, Checkbox, Switch, Textarea, Select, Tabs, Menu, MenuItem, MenuLabel } from '../../components/ui'
import { SPACES, TYPES, PRIORITIES, CARD_DETAIL } from './data'
import { THREADS } from '../inbox/data'
import { useToast, cardSpace, requestHref } from './toast'

const SW = 1.8
export const BUILD = { passed: ['ok', 'Build passed'], failed: ['bad', 'Build failed'], running: ['warn', 'Build running'] }

/** Card type as a coloured dot and its name. Used instead of a badge on every card and row. */
export const TypeLabel = ({ type }) => <span className={`projects-type projects-type--${TYPES[type] ?? 'neutral'}`}><i aria-hidden="true" />{type}</span>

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

function defaults(card) {
  return {
    description: card.ticket
      ? `Reported by ${card.contact} in request ${card.ticket}. Steps and screenshots are in the linked thread.`
      : card.contact ? `Raised from ${card.contact}'s chat. The conversation is linked below.` : 'No description yet.',
    watchers: card.assignee ? [card.assignee] : [],
    estimate: card.points ? `${card.points * 2}h` : '—',
    tracked: card.status === 'To do' || card.status === 'Backlog' || card.status === 'New' ? '0m' : `${card.points || 1}h 20m`,
    sprint: SPACES[card.space].sprint?.name ?? 'No sprint',
    subtasks: [],
    related: [],
    docs: [],
    aiReview: card.pr ? 'Change looks safe. Tests updated for the touched module.' : null,
    comments: card.contact
      ? [{ who: card.contact, when: 'Yesterday', text: 'Any update on this?', customer: true }]
      : [],
    activity: [`Created${card.source ? ` from ${card.source.toLowerCase()}` : ''} · ${card.ticket ? '12 Nov' : '10 Nov'}`],
  }
}

export default function CardDrawer({ card, onClose, onChange }) {
  const navigate = useNavigate()
  const [toast, show] = useToast()
  const [tab, setTab] = useState('comments')
  const [draft, setDraft] = useState('')
  const [visible, setVisible] = useState(false)
  const [extraComments, setExtraComments] = useState([])
  const [newSub, setNewSub] = useState('')
  const [extraSubs, setExtraSubs] = useState([])
  const [toggled, setToggled] = useState({})
  const [links, setLinks] = useState([])
  const [log, setLog] = useState([])
  if (!card) return null
  const sp = SPACES[card.space]
  const d = { ...defaults(card), ...CARD_DETAIL[card.id] }
  const subs = [...d.subtasks, ...extraSubs].map((s, i) => ({ ...s, done: toggled[i] ?? s.done }))
  const doneSubs = subs.filter((s) => s.done).length
  const comments = [...d.comments, ...extraComments]
  const ticketGone = card.ticket && ['Closed', 'Resolved'].includes(REQ_STATUS[card.ticket])
  const change = (patch, note) => { onChange({ ...card, ...patch }); if (note) setLog((a) => [`${note} · just now`, ...a]) }

  const post = () => {
    if (!draft.trim()) return
    setExtraComments((a) => [...a, { who: 'Rafi Hasan', when: 'Just now', text: draft.trim(), visible }])
    setDraft('')
    if (visible && card.contact) show(`Posted as a reply in ${card.contact}'s thread and portal`)
  }

  return (
    <Drawer open onClose={onClose}
      title={<span className="projects-drawer-title"><span className="ez-mono">{card.id}</span><span>{sp.name}</span></span>}
      footer={
        <div className="row wrap projects-foot">
          <Button size="sm" variant="ghost" icon={Video} onClick={() => navigate('/meeting/room')}>Start meeting</Button>
          <Button size="sm" variant="ghost" icon={Hash} onClick={() => show(`Discussion opened in Slack #eng with a link to ${card.id}`)}>Open Slack discussion</Button>
          {!card.ticket && (
            <Button size="sm" variant="ghost" icon={TicketPlus} onClick={() => { change({ ticket: '#1043', newTicket: true }, 'Request #1043 created and linked'); show('Request #1043 created and linked to this card', { label: 'Open Requests', onClick: () => navigate('/tickets/all-open') }) }}>Create ticket</Button>
          )}
          <span className="grow" />
          <Button size="sm" variant="primary" onClick={onClose}>Done</Button>
        </div>
      }>
      <h2 className="projects-card-h">{card.title}</h2>
      <div className="row wrap projects-card-tagrow">
        <TypeLabel type={card.type} />
        {card.tags.map((t) => <Tag key={t}>{t}</Tag>)}
        {card.version && <span className="ez-mono xs ok">{card.version}</span>}
      </div>

      <div className="projects-props">
        <span>Status</span>
        <Select value={card.status} options={sp.statuses} onChange={(e) => change({ status: e.target.value }, `Rafi Hasan moved to ${e.target.value}`)} />
        <span>Priority</span>
        <Select value={card.priority} options={PRIORITIES} onChange={(e) => change({ priority: e.target.value }, `Priority set to ${e.target.value}`)} />
        <span>Assignee</span>
        <div className="row">
          {card.assignee ? <Avatar name={card.assignee} size={24} /> : <span className="projects-noav" />}
          <Select value={card.assignee ?? 'Unassigned'} options={['Unassigned', ...sp.members]}
            onChange={(e) => change({ assignee: e.target.value === 'Unassigned' ? null : e.target.value }, `Assigned to ${e.target.value}`)} />
        </div>
        <span>Watchers</span>
        <div className="row">{d.watchers.length ? <AvatarStack names={d.watchers} size={24} /> : <span className="muted">None</span>}</div>
        <span>Dates</span>
        <div className="ez-mono">{card.start ? `${fmtDate(card.start)} → ` : ''}{fmtDate(card.due) ?? <span className="muted">No due date</span>}</div>
        <span>Sprint</span>
        <div>{d.sprint}</div>
        <span>Estimate</span>
        <div><span className="ez-mono">{card.points ?? 0} pts · {d.estimate}</span> <span className="muted">· tracked <span className="ez-mono">{d.tracked}</span></span></div>
        {card.branch && <>
          <span>Branch</span>
          <div className="row"><GitBranch size={14} strokeWidth={SW} className="muted" aria-hidden="true" /><span className="ez-mono truncate">{card.branch}</span>
            <Button size="sm" variant="ghost" iconOnly icon={Copy} aria-label="Copy branch name" onClick={() => { navigator.clipboard?.writeText(card.branch).catch(() => {}); show('Branch name copied') }} /></div>
        </>}
      </div>

      <h4 className="projects-h">Description</h4>
      <p className="small projects-desc">{d.description}</p>

      <h4 className="projects-h">Sub-tasks <span>{doneSubs}/{subs.length}</span></h4>
      <div className="stack sm">
        {subs.map((s, i) => (
          <div key={`${i}-${s.t}`} className="row small">
            <Checkbox checked={s.done} label={s.t} onChange={(v) => setToggled((t) => ({ ...t, [i]: v }))} />
            <span className={`grow ${s.done ? 'muted' : ''}`}>{s.t}</span>
            {s.who && <Avatar name={s.who} size={24} />}
          </div>
        ))}
        <div className="row">
          <input className="vela-input vela-input--sm" aria-label="Add sub-task" placeholder="Add sub-task, Enter to save" value={newSub}
            onChange={(e) => setNewSub(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && newSub.trim()) { setExtraSubs((a) => [...a, { t: newSub.trim(), done: false }]); setNewSub('') } }} />
          <Button size="sm" icon={Sparkles} disabled={extraSubs.some((s) => s.ai)}
            onClick={() => { setExtraSubs((a) => [...a, ...BREAKDOWN.map((t) => ({ t, done: false, ai: true, who: card.assignee }))]); show('AI added 3 sub-tasks') }}>Break down</Button>
        </div>
      </div>

      <h4 className="projects-h">Links</h4>
      <div className="projects-links">
        {card.ticket && (
          <button className="projects-link" onClick={() => navigate(card.newTicket ? '/tickets/all-open' : requestHref(card.ticket, ticketGone))}>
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
        {card.pr && <div className="row"><GitPullRequest size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">PR <span className="ez-mono">{card.pr}</span> · GitHub</span><Chip tone={BUILD[card.build][0]}>{BUILD[card.build][1]}</Chip></div>}
        {d.related.map((r) => <div key={r.id} className="row"><Link2 size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">{r.rel} <span className="ez-mono">{r.id}</span> {r.title}</span></div>)}
        {d.docs.map((x) => (
          <button key={x} className="projects-link" onClick={() => navigate('/docs/engineering')}><FileText size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">Doc · {x}</span><ArrowUpRight size={14} strokeWidth={SW} aria-hidden="true" /></button>
        ))}
        {links.map(([id, t]) => (
          <button key={id} className="projects-link" onClick={() => navigate(requestHref(id))}><Ticket size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow">Request <span className="ez-mono">{id}</span> · {t}</span><span className="xs muted">Linked now</span></button>
        ))}
        <Menu width={280} trigger={<Button size="sm" variant="ghost" icon={Plus}>Link ticket, contact, deal or card</Button>}>
          <MenuLabel>Open requests</MenuLabel>
          {LINKABLE.filter(([id]) => id !== card.ticket && !links.some((l) => l[0] === id)).map(([id, t]) => (
            <MenuItem key={id} icon={Ticket} onClick={() => { setLinks((a) => [...a, [id, t]]); setLog((a) => [`Linked request ${id} · just now`, ...a]) }}>{id} · {t}</MenuItem>
          ))}
        </Menu>
      </div>
      {d.aiReview && (
        <div className="projects-ai small"><Sparkles size={16} strokeWidth={SW} aria-hidden="true" /><div><b>AI PR review</b><div className="muted">{d.aiReview}</div></div></div>
      )}

      <div className="projects-discuss">
        <Tabs value={tab} onChange={setTab} items={[{ id: 'comments', label: 'Comments' }, { id: 'activity', label: 'Activity' }]} />
        {tab === 'comments' ? (
          <div className="stack">
            {comments.map((m, i) => (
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
            <div className="projects-composer">
              <Textarea rows={2} aria-label="Comment" placeholder="Comment, @mention someone" value={draft} onChange={(e) => setDraft(e.target.value)} />
              <div className="row between projects-composer-foot">
                <label className="row small muted"><Switch on={visible} onChange={setVisible} label="Visible to customer" />Visible to customer</label>
                <Button size="sm" variant="primary" onClick={post} disabled={!draft.trim()}>Comment</Button>
              </div>
              {visible && (card.contact
                ? <div className="xs muted projects-composer-hint">Posts as a reply in {card.contact}'s thread and portal.</div>
                : <div className="xs muted projects-composer-hint">No customer is linked to this card yet.</div>)}
            </div>
          </div>
        ) : (
          <div className="stack sm">
            {[...log, ...d.activity].map((a, i) => <div key={i} className="row small muted projects-activity"><Clock size={14} strokeWidth={SW} aria-hidden="true" />{a}</div>)}
          </div>
        )}
      </div>
      {toast}
    </Drawer>
  )
}

/** Link target for a card id (used by other views and sections). */
export const cardPath = (id) => `/projects/${cardSpace(id)}`
