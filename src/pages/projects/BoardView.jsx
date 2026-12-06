// The board itself: lists as columns, compact cards, drag and drop (plain HTML5 drag events), list menus and quick edit.
import { useRef, useState } from 'react'
import {
  Plus, X, Ellipsis, Pencil, Check, Clock, Text, MessageSquare, Paperclip, SquareCheckBig, Ticket, GitPullRequest, Hash, Eye,
  GripVertical, Image as ImageIcon, LayoutTemplate, ArrowLeft, Archive,
} from 'lucide-react'
import { Button, Avatar, Modal, Field, Input, MenuItem, MenuSep, cx } from '../../components/ui'
import { BUILD, fmtDate } from './CardDrawer'
import { Pop, LabelBars } from './pickers'
import {
  getBoard, patchCard, moveCard, addCard, archiveCard, addList, patchList, archiveList, moveList, sortList, moveAllCards, copyList,
  alertNote, TODAY, ME,
} from './store'

const SW = 1.8

/** Compact card for a list: cover, label colour bars, title with a done tick, then a row of badges. */
export function CardTile({ card, board: given, onOpen, onEdit, draggable, onDragStart, onDragEnd }) {
  const board = given ?? getBoard(card.space)
  const late = card.due && card.due < TODAY && !card.done
  const items = (card.checklists ?? []).flatMap((c) => c.items)
  const ticked = items.filter((i) => i.done).length
  const members = card.members ?? (card.assignee ? [card.assignee] : [])
  const cover = card.cover
  return (
    <div className={cx('projects-card', card.done && 'is-done')} data-card={card.id} onClick={() => onOpen(card)} draggable={draggable} onDragStart={onDragStart} onDragEnd={onDragEnd}
      role="button" tabIndex={0} aria-label={`${card.id} ${card.title}`} onKeyDown={(e) => { if (e.target === e.currentTarget && e.key === 'Enter') onOpen(card) }}>
      {cover && (
        <div className={cx('projects-cover', cover.kind === 'image' ? 'projects-cover--image' : `projects-c-${cover.color}`)}>
          {cover.kind === 'image' && (cover.url ? <img src={cover.url} alt="" /> : <ImageIcon size={18} strokeWidth={SW} aria-hidden="true" />)}
        </div>
      )}
      <div className="projects-card-in">
        <LabelBars board={board} ids={card.labels} />
        <div className="projects-card-title-row">
          <button type="button" className={cx('projects-done', card.done && 'on')} role="checkbox" aria-checked={!!card.done} aria-label={`Mark ${card.id} as done`} title={card.done ? 'Done' : 'Mark as done'}
            onClick={(e) => { e.stopPropagation(); patchCard(card.id, { done: !card.done }, `${ME} marked this ${card.done ? 'not done' : 'done'}`) }}>
            {card.done && <Check size={12} strokeWidth={3} aria-hidden="true" />}
          </button>
          <div className="projects-card-title">{card.title}</div>
        </div>
        <div className="projects-card-meta">
          <span className="ez-mono">{card.id}</span>
          {card.template && <span className="projects-badge" title="Template card"><LayoutTemplate strokeWidth={SW} aria-hidden="true" />Template</span>}
          {card.watchers?.includes(ME) && <span className="projects-badge" title="You are watching this card"><Eye strokeWidth={SW} aria-hidden="true" /></span>}
          {card.due && <span className={cx('projects-badge ez-mono', late && 'bad', card.done && 'ok')} title={late ? 'Overdue' : card.done ? 'Done' : 'Due date'}><Clock strokeWidth={SW} aria-hidden="true" />{fmtDate(card.due)}</span>}
          {card.description && <span className="projects-badge" title="This card has a description"><Text strokeWidth={SW} aria-hidden="true" /></span>}
          {card.comments?.length > 0 && <span className="projects-badge ez-mono" title="Comments"><MessageSquare strokeWidth={SW} aria-hidden="true" />{card.comments.length}</span>}
          {card.attachments?.length > 0 && <span className="projects-badge ez-mono" title="Attachments"><Paperclip strokeWidth={SW} aria-hidden="true" />{card.attachments.length}</span>}
          {items.length > 0 && <span className={cx('projects-badge ez-mono', ticked === items.length && 'ok')} title="Checklist items"><SquareCheckBig strokeWidth={SW} aria-hidden="true" />{ticked}/{items.length}</span>}
          {card.ticket && <span className="projects-badge ez-mono" title={`Linked to request ${card.ticket}`}><Ticket strokeWidth={SW} aria-hidden="true" />{card.ticket}</span>}
          {card.pr && <span className={cx('projects-badge ez-mono', BUILD[card.build]?.[0])} title={BUILD[card.build]?.[1]}><GitPullRequest strokeWidth={SW} aria-hidden="true" />{card.pr}</span>}
          {card.version && <span className="projects-badge ez-mono ok">{card.version}</span>}
          {card.fromSlack && <span className="projects-badge" title={`Created from a Slack message in ${card.fromSlack.channel}`}><Hash strokeWidth={SW} aria-hidden="true" />Slack</span>}
          {card.slack && !card.fromSlack && <span className="projects-badge ez-mono" title={`Slack thread in ${card.slack.channel}`}><Hash strokeWidth={SW} aria-hidden="true" />{card.slack.replies.length}</span>}
          {members.length > 0 && <span className="projects-card-members">{members.slice(0, 3).map((m) => <Avatar key={m} name={m} size={24} />)}</span>}
        </div>
      </div>
      {onEdit && (
        <button type="button" className="vela-iconbtn vela-iconbtn--sm projects-card-edit" aria-label={`Quick edit ${card.id}`} title="Quick edit" onClick={(e) => { e.stopPropagation(); onEdit(card) }}>
          <Pencil strokeWidth={SW} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

/** Quick edit from the pencil on a card: title, labels, members, dates, move and archive without opening the card. */
function QuickEdit({ card, board, onClose, onOpen, show }) {
  const [f, setF] = useState({ title: card.title, labels: card.labels, members: card.members, start: card.start ?? '', due: card.due ?? '', list: card.list })
  const flip = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }))
  const bad = f.start && f.due && f.start > f.due
  const save = () => {
    patchCard(card.id, { title: f.title.trim() || card.title, labels: f.labels, members: f.members, start: f.start || undefined, due: f.due || undefined })
    if (f.list !== card.list) { const to = moveCard(card.id, f.list); if (to) show(`${card.id} moved to ${to}${alertNote(board.id, 'moved')}`) }
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={<span className="projects-drawer-title"><span className="ez-mono">{card.id}</span><span>Quick edit</span></span>} width={480}
      footer={<>
        <Button variant="ghost" icon={Archive} onClick={() => { archiveCard(card.id); onClose(); show(`${card.id} archived${alertNote(board.id, 'archived')}`, { label: 'Undo', onClick: () => archiveCard(card.id, false) }) }}>Archive</Button>
        <span className="grow" />
        <Button onClick={() => { onClose(); onOpen(card) }}>Open card</Button>
        <Button variant="primary" disabled={bad} onClick={save}>Save card</Button>
      </>}>
      <div className="stack">
        <Field label="Title"><Input autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter' && !bad) save() }} /></Field>
        <Field label="Labels">
          <div className="row wrap">
            {board.labels.map((l) => (
              <button key={l.id} type="button" aria-pressed={f.labels.includes(l.id)} className={`projects-label projects-label--toggle projects-c-${l.color}`} onClick={() => flip('labels', l.id)}>
                {f.labels.includes(l.id) && <Check size={12} strokeWidth={3} aria-hidden="true" />}{l.name || l.color}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Members">
          <div className="row wrap">
            {board.members.map((m) => (
              <button key={m} type="button" aria-pressed={f.members.includes(m)} className="projects-member-toggle" title={m} aria-label={m} onClick={() => flip('members', m)}>
                <Avatar name={m} size={32} />
              </button>
            ))}
          </div>
        </Field>
        <div className="grid g2">
          <Field label="Start date"><Input type="date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
          <Field label="Due date" error={bad ? 'Before the start date.' : null}><Input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
        </div>
        <Field label="List">
          <select className="vela-input ez-kit-select" value={f.list} onChange={(e) => setF({ ...f, list: e.target.value })}>
            {board.lists.filter((l) => !l.archived || l.id === card.list).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </Field>
      </div>
    </Modal>
  )
}

function ListMenu({ board, list, lists, close, onAdd, onRename, show }) {
  const [mode, setMode] = useState('main')
  const [limit, setLimit] = useState(list.limit ?? '')
  const back = <div className="row"><Button size="sm" variant="ghost" iconOnly icon={ArrowLeft} aria-label="Back" onClick={() => setMode('main')} /><b className="small strong">{{ sort: 'Sort cards', move: 'Move all cards to', limit: 'Card limit' }[mode]}</b></div>
  if (mode === 'sort') {
    return (
      <div className="projects-pop-body">{back}
        <div>
          {[['due', 'Due date, soonest first'], ['title', 'Title, A to Z'], ['newest', 'Newest first']].map(([k, label]) => (
            <MenuItem key={k} onClick={() => { sortList(list.id, k); close() }}>{label}</MenuItem>
          ))}
        </div>
      </div>
    )
  }
  if (mode === 'move') {
    return (
      <div className="projects-pop-body">{back}
        <div>
          {lists.filter((l) => l.id !== list.id).map((l) => (
            <MenuItem key={l.id} onClick={() => { moveAllCards(board.id, list.id, l.id); close(); show(`All cards in ${list.name} moved to ${l.name}`) }}>{l.name}</MenuItem>
          ))}
          {lists.length < 2 && <div className="small muted">There is no other list.</div>}
        </div>
      </div>
    )
  }
  if (mode === 'limit') {
    const n = Number(limit)
    return (
      <div className="projects-pop-body">{back}
        <Field label="Most cards in this list" hint="The list shows a warning when it holds more.">
          <Input autoFocus type="number" min="1" className="vela-input--sm" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="No limit" />
        </Field>
        <div className="row between">
          <Button size="sm" variant="ghost" onClick={() => { patchList(board.id, list.id, { limit: null }); close() }}>Remove limit</Button>
          <Button size="sm" variant="primary" disabled={!(n >= 1)} onClick={() => { patchList(board.id, list.id, { limit: Math.floor(n) }); close() }}>Save limit</Button>
        </div>
      </div>
    )
  }
  return (
    <div>
      <MenuItem onClick={() => { close(); onAdd() }}>Add a card</MenuItem>
      <MenuItem onClick={() => { close(); onRename() }}>Rename list</MenuItem>
      <MenuItem onClick={() => setMode('limit')} right={list.limit ? <span className="xs muted ez-mono">{list.limit}</span> : null}>Set card limit</MenuItem>
      <MenuSep />
      <MenuItem onClick={() => setMode('sort')}>Sort cards</MenuItem>
      <MenuItem onClick={() => setMode('move')}>Move all cards</MenuItem>
      <MenuItem onClick={() => { copyList(board.id, list.id); close(); show(`${list.name} copied with its cards`) }}>Copy list</MenuItem>
      <MenuSep />
      <MenuItem onClick={() => { archiveList(board.id, list.id); close(); show(`${list.name} archived`, { label: 'Undo', onClick: () => archiveList(board.id, list.id, false) }) }}>Archive list</MenuItem>
    </div>
  )
}

/** cards: what the filters let through. all: every card on the board (limits count these). */
export default function BoardView({ board, cards, all, onOpen, show, adding, setAdding }) {
  const drag = useRef(null)
  const [hint, setHint] = useState(null)
  const [title, setTitle] = useState('')
  const [renaming, setRenaming] = useState(null)
  const [name, setName] = useState('')
  const [newList, setNewList] = useState(null)
  const [quick, setQuick] = useState(null)
  const lists = board.lists.filter((l) => !l.archived)
  const end = () => { drag.current = null; setHint(null) }

  const over = (e, l) => {
    const d = drag.current
    if (!d) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    let next
    if (d.kind === 'card') {
      const el = [...e.currentTarget.querySelectorAll('[data-card]')].find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 })
      next = { kind: 'card', list: l.id, before: el?.dataset.card ?? null }
    } else {
      const r = e.currentTarget.getBoundingClientRect()
      const i = lists.findIndex((x) => x.id === l.id)
      next = { kind: 'list', before: e.clientX < r.left + r.width / 2 ? l.id : lists[i + 1]?.id ?? null }
    }
    setHint((h) => (h && h.kind === next.kind && h.list === next.list && h.before === next.before ? h : next))
  }
  const drop = (e) => {
    e.preventDefault()
    const d = drag.current
    const h = hint
    end()
    if (!d || !h || d.kind !== h.kind) return
    if (d.kind === 'list') { moveList(board.id, d.id, h.before); return }
    const c = all.find((x) => x.id === d.id)
    const to = moveCard(d.id, h.list, h.before)
    if (to) show(c?.ticket ? `${d.id} moved to ${to}. Request ${c.ticket} updated and ${c.contact} notified.` : `${d.id} moved to ${to}${alertNote(board.id, 'moved')}`)
  }
  const add = (l) => {
    if (!title.trim()) return
    const id = addCard(board.id, l.id, title.trim())
    setTitle('')
    show(`${id} added to ${l.name}${alertNote(board.id, 'created')}`, { label: 'Open', onClick: () => onOpen({ id }) })
  }
  const rename = (l) => { if (name.trim() && name.trim() !== l.name) patchList(board.id, l.id, { name: name.trim() }); setRenaming(null) }
  const createList = () => { if (newList?.trim()) { addList(board.id, newList.trim()); setNewList('') } }
  const quickCard = quick && all.find((c) => c.id === quick)

  return (
    <div className={cx('projects-board', board.bg && board.bg !== 'none' && `projects-board--bg projects-c-${board.bg}`)}>
      {lists.map((l) => {
        const col = cards.filter((c) => c.list === l.id)
        const n = all.filter((c) => c.list === l.id).length
        const tooMany = l.limit != null && n > l.limit
        const here = hint?.kind === 'card' && hint.list === l.id
        return (
          <div key={l.id} className={cx('projects-col', here && 'over', tooMany && 'over-limit', hint?.kind === 'list' && hint.before === l.id && 'drop-before')}
            onDragOver={(e) => over(e, l)} onDrop={drop}>
            <div className="projects-col-head" draggable={renaming !== l.id}
              onDragStart={(e) => { drag.current = { kind: 'list', id: l.id }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', l.name) }} onDragEnd={end}>
              <span className="projects-grip" title="Drag to reorder" aria-hidden="true"><GripVertical size={14} strokeWidth={SW} /></span>
              {renaming === l.id
                ? <input autoFocus className="vela-input vela-input--sm" aria-label="List name" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => rename(l)}
                    onKeyDown={(e) => { if (e.key === 'Enter') rename(l); if (e.key === 'Escape') setRenaming(null) }} />
                : <button type="button" className="projects-inline grow truncate" title="Rename list" onClick={() => { setName(l.name); setRenaming(l.id) }}>{l.name}</button>}
              {l.limit != null && <span className={cx('projects-limit ez-mono', tooMany && 'over')} title={`Card limit ${l.limit}`}>{n}/{l.limit}</span>}
              <Pop align="right" width={240} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label={`Actions for list ${l.name}`} />}>
                {(close) => <ListMenu board={board} list={l} lists={lists} close={close} show={show} onAdd={() => { setTitle(''); setAdding(l.id) }} onRename={() => { setName(l.name); setRenaming(l.id) }} />}
              </Pop>
            </div>
            {tooMany && <div className="projects-limit-warn xs">Over the limit of {l.limit} cards</div>}
            <div className="projects-col-body">
              {col.map((c) => (
                <div key={c.id} className="projects-slot">
                  {here && hint.before === c.id && <div className="projects-drop" />}
                  <CardTile card={c} board={board} onOpen={onOpen} onEdit={(x) => setQuick(x.id)} draggable
                    onDragStart={(e) => { e.stopPropagation(); drag.current = { kind: 'card', id: c.id }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.id) }} onDragEnd={end} />
                </div>
              ))}
              {here && hint.before === null && <div className="projects-drop" />}
              {adding === l.id && (
                <div className="projects-compose">
                  <textarea autoFocus rows={2} className="vela-input" placeholder="Enter a title for this card" aria-label={`Title of the new card in ${l.name}`} value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Escape') setAdding(null); if (e.key === 'Enter') { e.preventDefault(); add(l) } }} />
                  <div className="row">
                    <Button size="sm" disabled={!title.trim()} onClick={() => add(l)}>Add card</Button>
                    <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Cancel" onClick={() => setAdding(null)} />
                  </div>
                </div>
              )}
            </div>
            {adding !== l.id && <button type="button" className="projects-add-card" onClick={() => { setTitle(''); setAdding(l.id) }}><Plus size={16} strokeWidth={SW} aria-hidden="true" />Add a card</button>}
          </div>
        )
      })}
      <div className={cx('projects-col projects-col--new', hint?.kind === 'list' && hint.before === null && 'drop-before')}>
        {newList === null
          ? <button type="button" className="projects-add-card" onClick={() => setNewList('')}><Plus size={16} strokeWidth={SW} aria-hidden="true" />{lists.length ? 'Add another list' : 'Add a list'}</button>
          : (
            <div className="projects-compose">
              <input autoFocus className="vela-input vela-input--sm" placeholder="List name" aria-label="Name of the new list" value={newList} onChange={(e) => setNewList(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') createList(); if (e.key === 'Escape') setNewList(null) }} />
              <div className="row">
                <Button size="sm" disabled={!newList.trim()} onClick={createList}>Add list</Button>
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Cancel" onClick={() => setNewList(null)} />
              </div>
            </div>
          )}
      </div>
      {quickCard && <QuickEdit key={quickCard.id} card={quickCard} board={board} onClose={() => setQuick(null)} onOpen={onOpen} show={show} />}
    </div>
  )
}
