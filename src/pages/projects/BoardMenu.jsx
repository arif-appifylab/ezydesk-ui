// Board level: the board menu (about, activity, archived items, settings with background and Slack alerts),
// the invite dialog and the keyboard shortcuts dialog.
import { useState } from 'react'
import { Clock, Hash, RotateCcw, Trash, UserPlus, X } from 'lucide-react'
import { Drawer, Modal, Button, Avatar, Tabs, Segmented, Field, Input, Select, Switch, Textarea, Empty, Chip, Alert } from '../../components/ui'
import { Swatches } from './pickers'
import { patchBoard, logBoard, archiveCard, archiveList, deleteCard, TEAM, ME, SLACK_CHANNELS, ALERT_EVENTS } from './store'

const SW = 1.8
export const MENU_TABS = [{ id: 'about', label: 'About' }, { id: 'activity', label: 'Activity' }, { id: 'archived', label: 'Archived items' }, { id: 'settings', label: 'Settings' }]

export function BoardMenu({ board, cards, tab, setTab, onClose, onInvite, onOpenCard, show }) {
  const [about, setAbout] = useState(board.about)
  const [name, setName] = useState(board.name)
  const [kind, setKind] = useState('cards')
  const [del, setDel] = useState(null)
  const archivedCards = cards.filter((c) => c.archived)
  const archivedLists = board.lists.filter((l) => l.archived)
  const alerts = board.alerts
  const setAlerts = (patch) => patchBoard(board.id, (b) => ({ alerts: { ...b.alerts, ...patch } }))
  const saveName = () => { if (name.trim() && name.trim() !== board.name) { patchBoard(board.id, { name: name.trim() }); logBoard(board.id, `${ME} renamed the board to ${name.trim()}`) } else setName(board.name) }

  return (
    <Drawer open onClose={del ? () => setDel(null) : onClose} title="Board menu">
      <Tabs variant="chip" className="projects-menu-tabs" value={tab} onChange={setTab} items={MENU_TABS} />

      {tab === 'about' && (
        <div className="stack">
          <Field label="About this board">
            <Textarea rows={3} value={about} placeholder="What is this board for?" onChange={(e) => setAbout(e.target.value)} onBlur={() => about !== board.about && patchBoard(board.id, { about })} />
          </Field>
          <div>
            <div className="row between projects-menu-h"><h3 className="ez-section-title">Members</h3><Button size="sm" icon={UserPlus} onClick={onInvite}>Invite members</Button></div>
            <div className="stack sm">
              {board.members.map((m) => (
                <div key={m} className="row small">
                  <Avatar name={m} size={32} /><span className="grow strong truncate">{m}{m === ME ? ' (you)' : ''}</span>
                  <span className="xs muted">{m === board.owner ? 'Owner' : 'Member'}</span>
                  {m !== board.owner && <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Remove ${m} from the board`} onClick={() => { patchBoard(board.id, (b) => ({ members: b.members.filter((x) => x !== m) })); logBoard(board.id, `${ME} removed ${m} from the board`) }} />}
                </div>
              ))}
              {(board.invites ?? []).map((i) => (
                <div key={i.email} className="row small">
                  <Avatar name={i.email} size={32} /><span className="grow truncate">{i.email}</span><Chip>Invite sent</Chip>
                  <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Cancel the invite to ${i.email}`} onClick={() => patchBoard(board.id, (b) => ({ invites: b.invites.filter((x) => x.email !== i.email) }))} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'activity' && (
        <div className="stack sm">
          {board.activity.map((a, i) => <div key={i} className="row small projects-activity"><Clock size={14} strokeWidth={SW} aria-hidden="true" /><span className="grow">{a.text}</span><span className="xs muted">{a.when}</span></div>)}
        </div>
      )}

      {tab === 'archived' && (
        <div className="stack">
          <Segmented size="sm" value={kind} onChange={setKind} items={[{ id: 'cards', label: 'Cards' }, { id: 'lists', label: 'Lists' }]} />
          {kind === 'cards' && archivedCards.map((c) => (
            <div key={c.id} className="row small projects-archived">
              <button type="button" className="projects-link grow" onClick={() => onOpenCard(c.id)}><span className="ez-mono muted">{c.id}</span><span className="grow truncate">{c.title}</span></button>
              <Button size="sm" icon={RotateCcw} onClick={() => { archiveCard(c.id, false); show(`${c.id} sent back to ${c.status}`) }}>Send to board</Button>
              <Button size="sm" variant="ghost" iconOnly icon={Trash} aria-label={`Delete ${c.id}`} onClick={() => setDel(c)} />
            </div>
          ))}
          {kind === 'cards' && !archivedCards.length && <Empty title="No archived cards">Cards you archive wait here until you restore or delete them.</Empty>}
          {kind === 'lists' && archivedLists.map((l) => (
            <div key={l.id} className="row small projects-archived">
              <span className="grow strong truncate">{l.name}</span>
              <span className="xs muted ez-mono">{cards.filter((c) => c.list === l.id && !c.archived).length} cards</span>
              <Button size="sm" icon={RotateCcw} onClick={() => { archiveList(board.id, l.id, false); show(`${l.name} is back on the board`) }}>Restore list</Button>
            </div>
          ))}
          {kind === 'lists' && !archivedLists.length && <Empty title="No archived lists">Archive a list from its menu to hide it and its cards.</Empty>}
        </div>
      )}

      {tab === 'settings' && (
        <div className="stack">
          <Field label="Board name"><Input value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} /></Field>
          <Field label="Background"><Swatches none value={board.bg} onChange={(bg) => patchBoard(board.id, { bg: bg ?? 'none' })} /></Field>
          <div className="projects-menu-box">
            <div className="row between">
              <div><div className="ez-row-title row"><Hash size={16} strokeWidth={SW} aria-hidden="true" />Slack alerts</div><div className="ez-meta">Post what happens on this board to a Slack channel.</div></div>
              <Switch on={alerts.on} label="Slack alerts" onChange={(on) => { setAlerts({ on }); logBoard(board.id, `${ME} turned Slack alerts ${on ? 'on' : 'off'}`); show(on ? `Board alerts go to Slack ${alerts.channel}` : 'Slack alerts are off for this board') }} />
            </div>
            {alerts.on && (
              <div className="stack">
                <Field label="Channel"><Select value={alerts.channel} onChange={(e) => setAlerts({ channel: e.target.value })} options={SLACK_CHANNELS} /></Field>
                <Field label="Post when">
                  <div className="stack sm">
                    {ALERT_EVENTS.map(([k, label]) => (
                      <label key={k} className="row small"><input type="checkbox" className="ez-checkbox" checked={!!alerts.events[k]} onChange={(e) => setAlerts({ events: { ...alerts.events, [k]: e.target.checked } })} />{label}</label>
                    ))}
                  </div>
                </Field>
                <Button size="sm" onClick={() => show(`Test alert posted to Slack ${alerts.channel}`)}>Send a test alert</Button>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal open={!!del} onClose={() => setDel(null)} title={`Delete ${del?.id}?`} width={420}
        footer={<><Button onClick={() => setDel(null)}>Cancel</Button><Button variant="danger" onClick={() => { deleteCard(del.id); setDel(null) }}>Delete card</Button></>}>
        <p className="small">The card is removed for everyone and cannot be restored.</p>
      </Modal>
    </Drawer>
  )
}

export function InviteModal({ board, onClose, show }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Member')
  const others = TEAM.filter((m) => !board.members.includes(m))
  const valid = /^\S+@\S+\.\S+$/.test(email.trim())
  const add = (m) => { patchBoard(board.id, (b) => ({ members: [...b.members, m] })); logBoard(board.id, `${ME} added ${m} to the board`); show(`${m} added to ${board.name}`) }
  const send = () => {
    patchBoard(board.id, (b) => ({ invites: [...(b.invites ?? []).filter((i) => i.email !== email.trim()), { email: email.trim(), role }] }))
    logBoard(board.id, `${ME} invited ${email.trim()} as ${role.toLowerCase()}`)
    show(`Invite sent to ${email.trim()}`)
    setEmail('')
  }
  return (
    <Modal open onClose={onClose} title={`Invite to ${board.name}`} footer={<Button onClick={onClose}>Close</Button>}>
      <div className="stack">
        <Field label="Invite by email">
          <div className="row">
            <Input autoFocus type="email" value={email} placeholder="name@company.com" onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && valid) send() }} />
            <div className="projects-role"><Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} options={['Member', 'Observer']} /></div>
            <Button variant="primary" disabled={!valid} onClick={send}>Send invite</Button>
          </div>
        </Field>
        <Field label="Teammates">
          <div className="stack sm">
            {others.map((m) => (
              <div key={m} className="row small"><Avatar name={m} size={32} /><span className="grow strong truncate">{m}</span><Button size="sm" onClick={() => add(m)}>Add to board</Button></div>
            ))}
            {!others.length && <div className="small muted">Everyone on the team is already on this board.</div>}
          </div>
        </Field>
        <Alert tone="info">Observers can read and comment. Members can also add and move cards.</Alert>
      </div>
    </Modal>
  )
}

export const SHORTCUTS = [
  ['n', 'Add a card to the first list'],
  ['f', 'Open the filter'],
  ['/', 'Search cards'],
  ['q', 'Show only my cards'],
  ['m', 'Open the board menu'],
  ['a', 'Show archived items'],
  ['?', 'Show these shortcuts'],
  ['Esc', 'Close a dialog or cancel'],
  ['Ctrl K', 'Open search and commands'],
]
export function ShortcutsModal({ onClose }) {
  return (
    <Modal open onClose={onClose} title="Keyboard shortcuts" width={420} footer={<Button onClick={onClose}>Close</Button>}>
      <div className="stack sm">
        {SHORTCUTS.map(([k, label]) => <div key={k} className="row small between"><span>{label}</span><kbd>{k}</kbd></div>)}
      </div>
    </Modal>
  )
}
