// Team chat dialogs: create room, new DM, room settings, forward, turn into task, link, who reacted, scheduled messages.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Check, Globe, Lock, Clock, Pencil, SendHorizontal, Trash2, UserPlus } from 'lucide-react'
import { Button, Modal, Field, Input, Textarea, Select, Tabs, Avatar, Alert, Empty, Chip, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { addTask, TODAY_KEY } from '../../data/tasks'
import { useStore } from '../settings/toast'
import { ME, ROOM_ICONS, LINK_OPTS } from './data'
import {
  chat, convLabel, isMember, isAdmin, createRoom, updateRoom, archiveRoom, addMembers, removeMember, openDm, forwardMessage,
  setTaskLabel, addLink, updateScheduled, cancelScheduled, sendScheduledNow,
} from './store'
import { ROOM_ICON, REACT, REACT_LABEL, RoomTile, ConvAvatar, Rich, SW, plain, summary, person } from './parts'
import { TimeModal, stampLabel, dueFromStamp } from './Composer'

const OTHERS = TEAM.filter((t) => t.name !== ME)

export function ConfirmModal({ open, onClose, title, children, action, danger, onConfirm }) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={440}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose() }}>{action}</Button></>}>
      <p className="tc-dialogtext">{children}</p>
    </Modal>
  )
}

/** Search the team and tick people. */
function PeoplePicker({ people, picked, onToggle, single, empty = 'No one matches that name.' }) {
  const [q, setQ] = useState('')
  const list = people.filter((p) => `${p.name} ${p.role} ${p.team}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <div className="stack sm">
      <Input icon={Search} placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" />
      <div className="tc-people" role={single ? 'radiogroup' : 'group'}>
        {list.length ? list.map((p) => {
          const on = picked.includes(p.name)
          return (
            <button type="button" key={p.name} className={cx('tc-person', on && 'on')} role={single ? 'radio' : 'checkbox'} aria-checked={on} onClick={() => onToggle(p.name)}>
              <Avatar name={p.name} size={32} presence={p.status} />
              <span className="grow"><span className="tc-person__name">{p.name}</span><span className="tc-meta">{p.role} · {p.team}</span></span>
              {on && <Check size={16} strokeWidth={2.2} aria-hidden="true" />}
            </button>
          )
        }) : <div className="tc-meta tc-people__empty">{empty}</div>}
      </div>
    </div>
  )
}

function TypeChoice({ value, onChange }) {
  const opts = [
    { id: 'public', icon: Globe, title: 'Public', text: 'Anyone on the team can read and join.' },
    { id: 'private', icon: Lock, title: 'Private', text: 'Everyone sees the room, only members see the messages. Others ask to join.' },
  ]
  return (
    <div className="tc-types" role="radiogroup" aria-label="Room type">
      {opts.map((o) => (
        <button type="button" key={o.id} role="radio" aria-checked={value === o.id} className={cx('tc-type', value === o.id && 'on')} onClick={() => onChange(o.id)}>
          <o.icon size={16} strokeWidth={SW} aria-hidden="true" />
          <span><b>{o.title}</b><span className="tc-meta">{o.text}</span></span>
        </button>
      ))}
    </div>
  )
}
function IconChoice({ value, onChange }) {
  return (
    <div className="tc-icons" role="radiogroup" aria-label="Room icon">
      {ROOM_ICONS.map((k) => {
        const Icon = ROOM_ICON[k]
        return <button type="button" key={k} role="radio" aria-checked={value === k} aria-label={`${k} icon`} className={cx('tc-iconopt', value === k && 'on')} onClick={() => onChange(k)}><Icon size={16} strokeWidth={SW} aria-hidden="true" /></button>
      })}
    </div>
  )
}

export function CreateRoomModal({ open, onClose, onCreated }) {
  const [step, setStep] = useState(1)
  const [f, setF] = useState({ type: 'public', icon: 'hash', name: '', topic: '' })
  const [people, setPeople] = useState([])
  useEffect(() => { if (open) { setStep(1); setF({ type: 'public', icon: 'hash', name: '', topic: '' }); setPeople([]) } }, [open])
  const toggle = (nm) => setPeople((a) => (a.includes(nm) ? a.filter((x) => x !== nm) : [...a, nm]))
  const create = () => { const id = createRoom({ ...f, people }); onClose(); onCreated(id) }
  return (
    <Modal open={open} onClose={onClose} title={step === 1 ? 'Create a room' : 'Add people'} width={520}
      footer={step === 1
        ? <><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!f.name.trim()} onClick={() => setStep(2)}>Next</Button></>
        : <><Button onClick={() => setStep(1)}>Back</Button><Button variant="primary" onClick={create}>{people.length ? 'Create room' : 'Create without adding'}</Button></>}>
      {step === 1 ? (
        <div className="stack">
          <Field label="Type"><TypeChoice value={f.type} onChange={(type) => setF((x) => ({ ...x, type }))} /></Field>
          <Field label="Icon"><IconChoice value={f.icon} onChange={(icon) => setF((x) => ({ ...x, icon }))} /></Field>
          <Field label="Name"><Input autoFocus value={f.name} maxLength={40} placeholder="For example billing-questions" onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))} /></Field>
          <Field label="Topic" hint="One line on what this room is for."><Input value={f.topic} maxLength={120} onChange={(e) => setF((x) => ({ ...x, topic: e.target.value }))} /></Field>
        </div>
      ) : (
        <div className="stack">
          <div className="row"><RoomTile room={f} size={36} /><div className="grow"><b>{f.name.trim()}</b><div className="tc-meta truncate">{f.topic || (f.type === 'private' ? 'Private room' : 'Public room')}</div></div></div>
          <PeoplePicker people={OTHERS} picked={people} onToggle={toggle} />
          <div className="tc-meta">{f.type === 'private' ? 'People you do not add can ask to join.' : 'Anyone on the team can join later.'}</div>
        </div>
      )}
    </Modal>
  )
}

export function NewDmModal({ open, onClose, onCreated }) {
  const [pick, setPick] = useState(null)
  useEffect(() => { if (open) setPick(null) }, [open])
  return (
    <Modal open={open} onClose={onClose} title="New direct message" width={460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!pick} onClick={() => { onClose(); onCreated(pick) }}>Message</Button></>}>
      <PeoplePicker single people={OTHERS} picked={pick ? [pick] : []} onToggle={(nm) => setPick(nm)} />
    </Modal>
  )
}

export function RoomSettingsModal({ conv, tab: firstTab = 'general', onClose, onArchived, show }) {
  const [tab, setTab] = useState(firstTab)
  const [f, setF] = useState({ icon: conv.icon, name: conv.name, topic: conv.topic, type: conv.type })
  const [add, setAdd] = useState([])
  const [confirm, setConfirm] = useState('')
  const dirty = f.icon !== conv.icon || f.name.trim() !== conv.name || f.topic.trim() !== conv.topic || f.type !== conv.type
  const outside = OTHERS.filter((p) => !conv.members.includes(p.name))
  const save = () => { updateRoom(conv.id, { icon: f.icon, name: f.name.trim(), topic: f.topic.trim(), type: f.type }); show('Room updated') }
  return (
    <Modal open onClose={onClose} title={`Room settings · ${conv.name}`} width={560}
      footer={tab === 'general' ? <><Button onClick={onClose}>Close</Button><Button variant="primary" disabled={!dirty || !f.name.trim()} onClick={save}>Save changes</Button></>
        : tab === 'members' ? <><Button onClick={onClose}>Close</Button><Button variant="primary" icon={UserPlus} disabled={!add.length} onClick={() => { addMembers(conv.id, add); show(`${add.length === 1 ? add[0] : `${add.length} people`} added to #${conv.name}`); setAdd([]) }}>Add to room</Button></>
          : <Button onClick={onClose}>Close</Button>}>
      <div className="stack">
        <Tabs value={tab} onChange={setTab} items={[{ id: 'general', label: 'General' }, { id: 'members', label: 'Members' }, { id: 'danger', label: 'Danger' }]} />
        {tab === 'general' && (
          <>
            <Field label="Icon"><IconChoice value={f.icon} onChange={(icon) => setF((x) => ({ ...x, icon }))} /></Field>
            <Field label="Name"><Input value={f.name} maxLength={40} onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))} /></Field>
            <Field label="Description"><Textarea rows={2} value={f.topic} maxLength={160} onChange={(e) => setF((x) => ({ ...x, topic: e.target.value }))} /></Field>
            <Field label="Type"><TypeChoice value={f.type} onChange={(type) => setF((x) => ({ ...x, type }))} /></Field>
          </>
        )}
        {tab === 'members' && (
          <>
            <div className="tc-meta">{conv.members.length} members. Add teammates who are not in the room yet.</div>
            <PeoplePicker people={outside} picked={add} onToggle={(nm) => setAdd((a) => (a.includes(nm) ? a.filter((x) => x !== nm) : [...a, nm]))} empty={outside.length ? undefined : 'Everyone on the team is already in this room.'} />
            <Field label="In the room">
              <div className="tc-people">
                {conv.members.map((nm) => (
                  <div key={nm} className="tc-person tc-person--static">
                    <Avatar name={nm} size={32} presence={person(nm)?.status} />
                    <span className="grow"><span className="tc-person__name">{nm}{nm === ME ? ' (you)' : ''}</span><span className="tc-meta">{conv.owner === nm ? 'Owner' : isAdmin(conv, nm) ? 'Admin' : 'Member'}</span></span>
                    {nm !== ME && nm !== conv.owner && <Button size="sm" variant="ghost" onClick={() => { removeMember(conv.id, nm); show(`${nm} removed from #${conv.name}`) }}>Remove</Button>}
                  </div>
                ))}
              </div>
            </Field>
          </>
        )}
        {tab === 'danger' && (
          <>
            <Alert tone="warning">Archiving closes the room for everyone. Messages are kept but nobody can post.</Alert>
            <Field label={`Type ${conv.name} to confirm`}><Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={conv.name} /></Field>
            <div><Button variant="danger" disabled={confirm.trim() !== conv.name} onClick={() => { archiveRoom(conv.id); onArchived(conv) }}>Archive room</Button></div>
          </>
        )}
      </div>
    </Modal>
  )
}

/** Forward a message to another room or DM, with an optional note. */
export function ForwardModal({ m, from, onClose, show, goConv }) {
  const [s] = useStore(chat)
  const [q, setQ] = useState('')
  const [pick, setPick] = useState(null)
  const [note, setNote] = useState('')
  const rooms = Object.values(s.convs).filter((c) => c.kind === 'room' && !c.archived && isMember(c))
  const dms = OTHERS.map((p) => s.convs[`dm:${p.name}`] ?? { id: `dm:${p.name}`, kind: 'dm', name: p.name, members: [ME, p.name] }).filter((c) => !c.blocked)
  const all = [...rooms, ...dms].filter((c) => c.id !== from.id && convLabel(c).toLowerCase().includes(q.trim().toLowerCase()))
  const send = () => {
    const id = pick.startsWith('dm:') ? openDm(pick.slice(3)) : pick
    forwardMessage(id, m, from, note.trim())
    const label = convLabel(chat.get().convs[id])
    onClose()
    show(`Forwarded to ${label}`, { label: 'Open', onClick: () => goConv(id) })
  }
  return (
    <Modal open onClose={onClose} title="Forward message" width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={SendHorizontal} disabled={!pick} onClick={send}>Forward</Button></>}>
      <div className="stack">
        <div className="tc-quote"><b>{m.who ?? m.bot}</b> <span>{summary(m)}</span></div>
        <Input icon={Search} placeholder="Search rooms and people" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search rooms and people" />
        <div className="tc-people" role="radiogroup" aria-label="Forward to">
          {all.length ? all.map((c) => (
            <button type="button" key={c.id} role="radio" aria-checked={pick === c.id} className={cx('tc-person', pick === c.id && 'on')} onClick={() => setPick(c.id)}>
              <ConvAvatar conv={c} size={32} />
              <span className="grow"><span className="tc-person__name">{convLabel(c)}</span><span className="tc-meta">{c.kind === 'dm' ? person(c.name)?.role : `${c.members.length} members`}</span></span>
              {pick === c.id && <Check size={16} strokeWidth={2.2} aria-hidden="true" />}
            </button>
          )) : <div className="tc-meta tc-people__empty">No room or person matches.</div>}
        </div>
        <Field label="Note (optional)"><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a line for context" /></Field>
      </div>
    </Modal>
  )
}

const BOARD_SLUG = { 'Web App': 'web-app', 'Mobile App': 'mobile-app', 'Billing board': 'billing-board' }
const BOARD_NEXT = { 'Web App': 'WEB-262', 'Mobile App': 'MOB-122', 'Billing board': 'PAY-265' }
export function TaskModal({ m, conv, onClose, show }) {
  const navigate = useNavigate()
  const [f, setF] = useState({ title: plain(m.text || summary(m)).slice(0, 80), to: 'My Work', who: ME, due: '2026-11-18' })
  const create = () => {
    const dueLabel = f.due === TODAY_KEY ? 'Today' : new Date(`${f.due}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    const short = new Date(`${f.due}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    const board = f.to !== 'My Work'
    if (!board) {
      addTask({
        title: f.title.trim(), assignee: f.who, due: dueLabel, bucket: f.due === TODAY_KEY ? 'today' : f.due < TODAY_KEY ? 'overdue' : 'upcoming',
        source: `Team chat · ${convLabel(conv)}`, note: `From a message by ${m.who ?? m.bot}: ${summary(m)}`,
        href: `/messages/chat?${conv.kind === 'dm' ? `dm=${encodeURIComponent(conv.name)}` : `r=${conv.id}`}&at=${m.id}`,
      })
      setTaskLabel(conv.id, m.id, `Task for ${f.who === ME ? 'you' : f.who} · due ${short}`)
      show(`Task added to ${f.who === ME ? 'your' : `${f.who}'s`} My Work`, { label: 'Open My Work', onClick: () => navigate('/home/my-work') })
    } else {
      const triage = f.to === 'Triage'
      setTaskLabel(conv.id, m.id, `${triage ? 'Card in Triage' : `Card ${BOARD_NEXT[f.to]}`} · ${f.who} · due ${short}`)
      show(triage ? 'Card sent to Triage. It links back to this message.' : `${BOARD_NEXT[f.to]} created on ${f.to}. It links back to this message.`,
        { label: 'Open board', onClick: () => navigate(triage ? '/projects/triage' : `/projects/${BOARD_SLUG[f.to]}`) })
    }
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Turn message into a task"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!f.title.trim()} onClick={create}>Create task</Button></>}>
      <div className="stack">
        <div className="tc-quote"><b>{m.who ?? m.bot}</b> {m.text ? <Rich text={m.text} /> : <span>{summary(m)}</span>}</div>
        <Field label="Title"><Input value={f.title} onChange={(e) => setF((x) => ({ ...x, title: e.target.value }))} /></Field>
        <div className="grid g2">
          <Field label="Add to"><Select value={f.to} onChange={(e) => setF((x) => ({ ...x, to: e.target.value }))} options={['My Work', 'Web App', 'Mobile App', 'Billing board', 'Triage']} /></Field>
          <Field label="Assignee"><Select value={f.who} onChange={(e) => setF((x) => ({ ...x, who: e.target.value }))} options={TEAM.map((t) => t.name)} /></Field>
        </div>
        <Field label="Due"><Input type="date" value={f.due} onChange={(e) => setF((x) => ({ ...x, due: e.target.value || TODAY_KEY }))} /></Field>
        <div className="tc-meta">The task links back to this message.</div>
      </div>
    </Modal>
  )
}

export function LinkModal({ m, kind, conv, onClose, show }) {
  const [pick, setPick] = useState(LINK_OPTS[kind][0])
  const word = kind === 'ticket' ? 'request' : kind
  const link = () => {
    const label = pick.split(' · ')[0]
    addLink(conv.id, m.id, label)
    show(`Message linked to ${label}. It shows in the ${kind === 'contact' ? "contact's timeline" : kind === 'card' ? "card's activity" : "request's notes"}.`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={`Link message to a ${word}`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={link}>Link to {word}</Button></>}>
      <div className="stack">
        <div className="tc-quote"><b>{m.who ?? m.bot}</b> {m.text ? <Rich text={m.text} /> : <span>{summary(m)}</span>}</div>
        <Field label={word[0].toUpperCase() + word.slice(1)}><Select value={pick} onChange={(e) => setPick(e.target.value)} options={LINK_OPTS[kind]} /></Field>
      </div>
    </Modal>
  )
}

export function ReactorsModal({ m, onClose }) {
  const entries = Object.entries(m.reactions ?? {})
  return (
    <Modal open onClose={onClose} title="Reactions" width={400} footer={<Button onClick={onClose}>Close</Button>}>
      <div className="stack">
        {entries.length ? entries.map(([k, who]) => {
          const Icon = REACT[k] ?? Check
          return (
            <div key={k}>
              <div className="tc-reactors__head"><Icon size={14} strokeWidth={SW} aria-hidden="true" />{REACT_LABEL[k] ?? k}</div>
              {who.map((nm) => <div key={nm} className="tc-poprow"><Avatar name={nm} size={24} /><span className="grow truncate">{nm}{nm === ME ? ' (you)' : ''}</span><span className="tc-meta">{person(nm)?.role}</span></div>)}
            </div>
          )
        }) : <div className="tc-meta">No reactions on this message any more.</div>}
      </div>
    </Modal>
  )
}

/** Scheduled messages for one conversation: edit, send now or cancel. */
export function ScheduledModal({ conv, onClose, show }) {
  const [s] = useStore(chat)
  const [edit, setEdit] = useState(null) // { id, text }
  const [time, setTime] = useState(null) // item id
  const items = s.scheduled.filter((x) => x.convId === conv.id)
  return (
    <>
    <Modal open={!time} onClose={onClose} title={`Scheduled messages · ${convLabel(conv)}`} width={520} footer={<Button onClick={onClose}>Close</Button>}>
      {items.length ? (
        <div className="stack">
          {items.map((x) => (
            <div key={x.id} className="tc-sched">
              <div className="row"><Clock size={14} strokeWidth={SW} aria-hidden="true" className="tc-icon" /><Chip tone="info">{x.label}</Chip></div>
              {edit?.id === x.id ? (
                <>
                  <Textarea rows={3} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} aria-label="Message" />
                  <div className="row">
                    <Button size="sm" variant="primary" disabled={!edit.text.trim()} onClick={() => { updateScheduled(x.id, { text: edit.text.trim() }); setEdit(null); show('Scheduled message updated') }}>Save changes</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEdit(null)}>Cancel</Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="tc-text">{plain(x.text)}</div>
                  <div className="row wrap">
                    <Button size="sm" icon={Pencil} onClick={() => setEdit({ id: x.id, text: plain(x.text) })}>Edit</Button>
                    <Button size="sm" icon={Clock} onClick={() => setTime(x.id)}>Change time</Button>
                    <Button size="sm" icon={SendHorizontal} onClick={() => { sendScheduledNow(x.id); show('Message sent') }}>Send now</Button>
                    <Button size="sm" variant="ghost" icon={Trash2} onClick={() => { cancelScheduled(x.id); show('Scheduled message cancelled') }}>Cancel send</Button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      ) : <Empty icon={Clock} title="Nothing scheduled">Write a message and use the clock next to Send.</Empty>}
    </Modal>
      <TimeModal open={!!time} onClose={() => setTime(null)} title="Change send time" action="Save time"
        onPick={(stamp) => { updateScheduled(time, { label: stampLabel(stamp), dueAt: dueFromStamp(stamp) }); show(`Will send ${stampLabel(stamp)}`) }} />
    </>
  )
}
