// One board: header, filters, the board itself and its other views (list, calendar, timeline, analytics).
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Plus, Zap, Share2, Search, ListFilter, ChevronRight, Sparkles, Star, UserPlus, Ellipsis, Keyboard, Check, Hash,
  SquareKanban, List, CalendarDays, GanttChart, ChartColumn, Download, CircleCheck, Timer, ShieldAlert,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, AvatarStack, Tabs, Segmented, Table, Input, Progress, Modal, Field, KpiRow, Panel, Empty, cx,
} from '../../components/ui'
import { PRIORITY_TONE } from './data'
import CardDrawer, { fmtDate } from './CardDrawer'
import BoardView, { CardTile } from './BoardView'
import { BoardMenu, InviteModal, ShortcutsModal } from './BoardMenu'
import { Pop, LabelChips, MemberPicker } from './pickers'
import { useToast } from './toast'
import { useBoards, addCard, copyCard, patchBoard, touchRecent, alertNote, nextId, boardHref, TODAY, ME } from './store'
import { newLabel } from '../../data/workspace'

export { CardTile }
/** Next free card number for a board key (WEB-262, PAY-265…). */
export const nextCardId = (key, cards) => nextId(key, cards)

const SW = 1.8
// How the board is shown: a mode switch, so chip tabs (the shell's page tabs already sit above).
const VIEWS = [
  { id: 'board', label: 'Board', icon: SquareKanban },
  { id: 'list', label: 'List', icon: List },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'timeline', label: 'Timeline', icon: GanttChart },
  { id: 'analytics', label: 'Analytics', icon: ChartColumn },
]
const DUE = [['any', 'Any date'], ['none', 'No due date'], ['overdue', 'Overdue'], ['next', 'Due in the next day'], ['week', 'Due this week']]
const dueOk = (c, due) => (
  due === 'any' ? true
    : due === 'none' ? !c.due
      : due === 'overdue' ? !!c.due && c.due < TODAY && !c.done
        : due === 'next' ? c.due === TODAY || c.due === '2026-11-18'
          : !!c.due && c.due >= '2026-11-16' && c.due <= '2026-11-22'
)
const labelColor = (board, c) => board.labels.find((l) => l.id === c.labels[0])?.color ?? 'gray'

function ListView({ board, lists, cards, onOpen }) {
  const [closed, setClosed] = useState({})
  return (
    <div className="vela-card projects-list">
      {lists.map((l) => {
        const rows = cards.filter((c) => c.list === l.id)
        if (!rows.length) return null
        return (
          <div key={l.id} className="projects-grp">
            <button className="ez-list-group" aria-expanded={!closed[l.id]} onClick={() => setClosed((o) => ({ ...o, [l.id]: !o[l.id] }))}>
              <ChevronRight strokeWidth={SW} aria-hidden="true" />{l.name}
            </button>
            {!closed[l.id] && rows.map((c) => (
              <div key={c.id} className="ez-row projects-row" onClick={() => onOpen(c)} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') onOpen(c) }}>
                <span className="ez-table__id">{c.id}</span>
                <span className="ez-row__body ez-row-title">{c.title}</span>
                <LabelChips board={board} ids={c.labels} max={2} />
                <span className="projects-hide-sm">{c.priority !== 'Medium' && <Chip tone={PRIORITY_TONE[c.priority]}>{c.priority}</Chip>}</span>
                <span className="ez-row__time projects-hide-sm">{fmtDate(c.due) ?? ''}</span>
                {c.assignee ? <Avatar name={c.assignee} size={24} /> : <span className="projects-noav" />}
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function CalendarView({ board, cards, onOpen }) {
  // Nov 2026: grid starts Mon 26 Oct
  const start = new Date(2026, 9, 26)
  const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return (
    <div className="vela-card">
      <div className="projects-cal-head">
        <h3 className="ez-section-title">November 2026</h3><span className="xs muted">Cards on their due date</span>
      </div>
      <div className="projects-cal">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="projects-cal-h">{d}</div>)}
        {days.map((d) => {
          const k = iso(d)
          const items = cards.filter((c) => c.due === k)
          return (
            <div key={k} className={`projects-cal-d ${d.getMonth() !== 10 ? 'out' : ''} ${k === TODAY ? 'today' : ''}`}>
              <span>{d.getDate()}</span>
              {items.map((c) => (
                <button key={c.id} className="projects-cal-ev truncate" onClick={() => onOpen(c)} title={c.title}>
                  <span className={`dot projects-dot projects-c-${labelColor(board, c)}`} />{c.title}
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TimelineView({ board, cards, onOpen }) {
  const first = new Date(2026, 10, 9)
  const days = 35
  const pos = (iso) => Math.round((new Date(iso + 'T00:00:00') - first) / 864e5)
  const rows = cards.filter((c) => c.due)
  const today = pos(TODAY)
  return (
    <div className="vela-card projects-tl">
      <div className="projects-tl-head">
        <div className="projects-tl-name muted xs">Card</div>
        <div className="projects-tl-track">
          {[0, 7, 14, 21, 28].map((d) => {
            const dt = new Date(2026, 10, 9 + d)
            return <span key={d} className="xs muted" style={{ left: `${(d / days) * 100}%` }}>{dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
          })}
        </div>
      </div>
      {rows.map((c) => {
        const s = Math.min(days - 1, Math.max(0, pos(c.start ?? c.due)))
        const e = Math.max(s, Math.min(days - 1, pos(c.due)))
        return (
          <div key={c.id} className="projects-tl-row" onClick={() => onOpen(c)}>
            <div className="projects-tl-name small truncate"><span className="ez-table__id">{c.id}</span>{c.title}</div>
            <div className="projects-tl-track">
              <span className="projects-tl-today" style={{ left: `${(today / days) * 100}%` }} />
              {c.type === 'Milestone'
                ? <span className="projects-tl-ms" style={{ left: `calc(${(e / days) * 100}% - 6px)` }} title={c.title} />
                : <span className={`projects-tl-bar projects-tl-bar--label projects-c-${labelColor(board, c)}`} style={{ left: `${(s / days) * 100}%`, width: `${((e - s + 1) / days) * 100}%` }} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Analytics({ board, lists, cards }) {
  const [range, setRange] = useState('7d')
  const open = cards.filter((c) => !c.done)
  const byLabel = board.labels.map((l) => {
    const mine = cards.filter((c) => c.labels.includes(l.id))
    return { id: l.id, created: mine.length + (range === '30d' && mine.length ? 2 : 0), resolved: mine.filter((c) => c.done).length, pending: mine.filter((c) => !c.done).length }
  }).filter((r) => r.created)
  const max = Math.max(...lists.map((l) => cards.filter((c) => c.list === l.id).length), 1)
  const breaches = board.key === 'PAY' ? 1 : 0
  const [toast, show] = useToast()
  const num = (k) => (r) => <span className="ez-mono">{r[k]}</span>
  return (
    <div>
      <div className="row between wrap projects-filters">
        <Segmented value={range} onChange={setRange} items={[{ id: 'today', label: 'Today' }, { id: 'yday', label: 'Yesterday' }, { id: '7d', label: '7 days' }, { id: '30d', label: '30 days' }, { id: 'custom', label: 'Custom' }]} />
        <Button size="sm" variant="ghost" icon={Download} onClick={() => show(`${board.name} analytics exported as CSV`)}>Export</Button>
      </div>
      <KpiRow items={[
        { label: 'Created', icon: Hash, value: range === '30d' ? cards.length + 4 : cards.length, delta: '+6 vs previous', trend: 'up' },
        { label: 'Done', icon: CircleCheck, value: cards.length - open.length, delta: '+3 vs previous', trend: 'up' },
        { label: 'Avg time to done', icon: Timer, value: '2.4 days', delta: '−0.6 days', trend: 'up' },
        breaches
          ? { label: 'SLA breaches', icon: ShieldAlert, value: breaches, delta: 'Request #1040 · linked customer', trend: 'down' }
          : { label: 'SLA breaches', icon: ShieldAlert, value: 0, delta: 'None on linked requests' },
      ]} />
      <div className="grid g2">
        <Panel title="By label" pad={false}>
          <Table columns={[
            { key: 'label', label: 'Label', render: (r) => <LabelChips board={board} ids={[r.id]} /> },
            { key: 'created', label: 'Created', align: 'right', render: num('created') },
            { key: 'resolved', label: 'Done', align: 'right', render: num('resolved') },
            { key: 'pending', label: 'Open', align: 'right', render: num('pending') },
          ]} rows={byLabel} />
        </Panel>
        <Panel title="Cards per list">
          <div className="stack sm">
            {lists.map((l) => {
              const n = cards.filter((c) => c.list === l.id).length
              return (
                <div key={l.id} className="row small">
                  <span className="truncate muted projects-bar-label">{l.name}</span>
                  <div className="grow"><Progress value={(n / max) * 100} tone={l.limit != null && n > l.limit ? 'warn' : undefined} /></div>
                  <span className="projects-bar-n">{n}</span>
                </div>
              )
            })}
          </div>
        </Panel>
      </div>
      {toast}
    </div>
  )
}

export default function Space({ slug }) {
  const { boards, cards: allCards } = useBoards()
  const board = boards.find((b) => b.id === slug)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState('board')
  // Other sections deep-link with /projects/<board>?card=WEB-247 to open that card.
  const openId = params.get('card')
  const setOpenId = (id) => setParams((p) => { const n = new URLSearchParams(p); if (id) n.set('card', id); else n.delete('card'); return n }, { replace: !id })
  const [q, setQ] = useState('')
  const [fMembers, setFMembers] = useState([])
  const [fLabels, setFLabels] = useState([])
  const [due, setDue] = useState('any')
  const [filterOpen, setFilterOpen] = useState(false)
  const [adding, setAdding] = useState(null)
  const [newOpen, setNewOpen] = useState(false)
  const [form, setForm] = useState({ title: '', list: '', labels: [], from: '' })
  const [menu, setMenu] = useState(null)
  const [invite, setInvite] = useState(false)
  const [keys, setKeys] = useState(false)
  const [toast, show] = useToast()
  const searchRef = useRef(null)

  useEffect(() => { if (board) touchRecent(slug) }, [slug, !!board]) // eslint-disable-line react-hooks/exhaustive-deps

  const lists = useMemo(() => (board ? board.lists.filter((l) => !l.archived) : []), [board])
  // Cards on the board right now: not archived, and not in an archived list.
  const cards = useMemo(() => allCards.filter((c) => c.space === slug && !c.archived && lists.some((l) => l.id === c.list)), [allCards, slug, lists])
  const shown = useMemo(() => cards.filter((c) =>
    (!q || c.title.toLowerCase().includes(q.toLowerCase()) || c.id.toLowerCase().includes(q.toLowerCase())) &&
    (!fMembers.length || fMembers.some((m) => (m === 'Unassigned' ? !c.members.length : c.members.includes(m)))) &&
    (!fLabels.length || fLabels.some((l) => c.labels.includes(l))) &&
    dueOk(c, due)), [cards, q, fMembers, fLabels, due])
  const nFilters = fMembers.length + fLabels.length + (due !== 'any' ? 1 : 0)
  const filtered = q || nFilters > 0
  const clear = () => { setQ(''); setFMembers([]); setFLabels([]); setDue('any') }
  const flip = (set) => (v) => set((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]))
  const openNew = () => { setForm({ title: '', list: lists[0]?.id ?? '', labels: [], from: '' }); setNewOpen(true) }

  // Keyboard shortcuts. Off while typing or while a dialog or sheet is open.
  useEffect(() => {
    if (!board) return
    const h = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]') || document.querySelector('.vela-overlay, .ez-sheet')) return
      const run = {
        n: () => { if (view === 'board' && lists[0]) setAdding(lists[0].id); else openNew() },
        f: () => setFilterOpen(true),
        '/': () => searchRef.current?.querySelector('input')?.focus(),
        q: () => setFMembers((a) => (a.includes(ME) ? a.filter((x) => x !== ME) : [...a, ME])),
        m: () => setMenu('about'),
        a: () => setMenu('archived'),
        '?': () => setKeys(true),
      }[e.key]
      // Capture phase and stopPropagation: on a board, "?" opens the board's shortcuts and not the shell's list.
      if (run) { e.preventDefault(); e.stopPropagation(); run() }
    }
    document.addEventListener('keydown', h, true)
    return () => document.removeEventListener('keydown', h, true)
  })

  if (!board) {
    return <Panel><Empty icon={SquareKanban} title="Board not found" action={<Button size="sm" onClick={() => navigate('/projects/boards')}>See all boards</Button>}>It may have been opened in another session.</Empty></Panel>
  }

  const templates = allCards.filter((c) => c.space === slug && c.template && !c.archived)
  const create = () => {
    const list = lists.find((l) => l.id === form.list) ?? lists[0]
    const id = form.from
      ? copyCard(form.from, { title: form.title.trim(), listId: list.id })
      : addCard(slug, list.id, form.title.trim(), { labels: form.labels })
    setNewOpen(false)
    show(`${id} added to ${list.name}${alertNote(slug, 'created')}`, { label: 'Open', onClick: () => setOpenId(id) })
  }
  const openCard = allCards.find((c) => c.id === openId && c.space === slug)
  const onOpen = (c) => setOpenId(c.id)

  return (
    <div className={`projects-space ${view === 'board' ? 'fill' : ''}`}>
      <PageHeader
        title={<span className="projects-board-title">{board.name}
          <button type="button" className={cx('vela-iconbtn vela-iconbtn--sm projects-star', board.starred && 'on')} aria-pressed={board.starred} aria-label={board.starred ? 'Remove star' : 'Star this board'} title={board.starred ? 'Starred' : 'Star this board'}
            onClick={() => patchBoard(slug, { starred: !board.starred })}><Star strokeWidth={SW} aria-hidden="true" /></button></span>}
        subtitle={`${board.product} · ${board.members.length} ${board.members.length === 1 ? 'member' : 'members'}${board.alerts.on ? ` · alerts to Slack ${board.alerts.channel}` : ''}`}
        actions={<>
          <AvatarStack names={board.members.slice(0, 5)} />
          <Button size="sm" variant="ghost" icon={UserPlus} onClick={() => setInvite(true)}>Invite</Button>
          <Button size="sm" variant="ghost" icon={Zap} onClick={() => navigate('/automations/rules')}>Automations</Button>
          <Button size="sm" variant="ghost" icon={Share2} onClick={() => { navigator.clipboard?.writeText(`https://desk.acme.com${boardHref(slug)}`).catch(() => {}); show(`Link to ${board.name} copied`) }}>Share</Button>
          <Button size="sm" icon={Ellipsis} onClick={() => setMenu('about')}>Board menu</Button>
          <Button size="sm" variant="primary" icon={Plus} onClick={openNew}>{newLabel('boards')}</Button>
        </>}
      />

      <Tabs variant="chip" className="projects-views" value={view} onChange={setView} items={VIEWS} />

      {view !== 'analytics' && (
        <div className="row wrap projects-filters">
          <div className="projects-search" ref={searchRef}><Input icon={Search} placeholder="Search cards" aria-label="Search cards" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && e.target.blur()} /></div>
          <Pop width={300} title="Filter cards" open={filterOpen} onOpenChange={setFilterOpen}
            trigger={<Button size="sm" icon={ListFilter} className="projects-toggle" aria-pressed={nFilters > 0}>{nFilters ? `Filter · ${nFilters}` : 'Filter'}</Button>}>
            <div className="projects-pop-body">
              <Field label="Members"><MemberPicker options={[...board.members, 'Unassigned']} value={fMembers} onToggle={flip(setFMembers)} /></Field>
              <Field label="Labels">
                <div className="row wrap">
                  {board.labels.map((l) => (
                    <button key={l.id} type="button" aria-pressed={fLabels.includes(l.id)} className={`projects-label projects-label--toggle projects-c-${l.color}`} onClick={() => flip(setFLabels)(l.id)}>
                      {fLabels.includes(l.id) && <Check size={12} strokeWidth={3} aria-hidden="true" />}{l.name || l.color}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Due date">
                <div className="stack sm">
                  {DUE.map(([k, label]) => (
                    <label key={k} className="row small"><input type="radio" className="ez-checkbox" name="projects-due" checked={due === k} onChange={() => setDue(k)} />{label}</label>
                  ))}
                </div>
              </Field>
            </div>
          </Pop>
          <Button size="sm" className="projects-toggle" aria-pressed={fMembers.includes(ME)} onClick={() => flip(setFMembers)(ME)}>My cards</Button>
          {filtered && <Button size="sm" variant="ghost" onClick={clear}>Clear · <span className="ez-mono">{shown.length} of {cards.length}</span></Button>}
          <span className="grow" />
          <Button size="sm" variant="ghost" icon={Keyboard} onClick={() => setKeys(true)}>Shortcuts</Button>
        </div>
      )}

      {view === 'board' && <BoardView board={board} cards={shown} all={cards} onOpen={onOpen} show={show} adding={adding} setAdding={setAdding} />}
      {view === 'list' && <ListView board={board} lists={lists} cards={shown} onOpen={onOpen} />}
      {view === 'calendar' && <CalendarView board={board} cards={shown} onOpen={onOpen} />}
      {view === 'timeline' && <TimelineView board={board} cards={shown} onOpen={onOpen} />}
      {view === 'analytics' && <Analytics board={board} lists={lists} cards={cards} />}
      {(view === 'list' || view === 'timeline') && !shown.length && <Panel><Empty icon={Search} title={filtered ? 'No cards match' : 'No cards yet'} action={filtered ? <Button size="sm" onClick={clear}>Clear filters</Button> : <Button size="sm" onClick={openNew}>{newLabel('boards')}</Button>}>{filtered ? 'Clear the filters to see every card.' : 'Add the first card to this board.'}</Empty></Panel>}

      {openCard && <CardDrawer key={openCard.id} cardId={openCard.id} onClose={() => setOpenId(null)} onOpenCard={setOpenId} />}
      {menu && <BoardMenu board={board} cards={allCards.filter((c) => c.space === slug)} tab={menu} setTab={setMenu} onClose={() => setMenu(null)} onInvite={() => setInvite(true)} onOpenCard={setOpenId} show={show} />}
      {invite && <InviteModal board={board} onClose={() => setInvite(false)} show={show} />}
      {keys && <ShortcutsModal onClose={() => setKeys(false)} />}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title={`New card in ${board.name}`}
        footer={<>
          <Button onClick={() => setNewOpen(false)}>Cancel</Button>
          <Button variant="primary" disabled={!form.title.trim() || !lists.length} onClick={create}>{newLabel('boards', 'Create')}</Button>
        </>}>
        <div className="stack">
          <Field label="Title"><Input autoFocus value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="What needs doing?"
            onKeyDown={(e) => { if (e.key === 'Enter' && form.title.trim() && lists.length) create() }} /></Field>
          <div className="grid g2">
            <Field label="List">
              <select className="vela-input ez-kit-select" value={form.list} onChange={(e) => setForm((f) => ({ ...f, list: e.target.value }))}>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
            </Field>
            <Field label="Start from">
              <select className="vela-input ez-kit-select" value={form.from} onChange={(e) => setForm((f) => ({ ...f, from: e.target.value }))}>
                <option value="">Blank card</option>
                {templates.map((t) => <option key={t.id} value={t.id}>Template · {t.title}</option>)}
              </select>
            </Field>
          </div>
          {!form.from && (
            <Field label="Labels">
              <div className="row wrap">
                {board.labels.map((l) => (
                  <button key={l.id} type="button" aria-pressed={form.labels.includes(l.id)} className={`projects-label projects-label--toggle projects-c-${l.color}`}
                    onClick={() => setForm((f) => ({ ...f, labels: f.labels.includes(l.id) ? f.labels.filter((x) => x !== l.id) : [...f.labels, l.id] }))}>
                    {form.labels.includes(l.id) && <Check size={12} strokeWidth={3} aria-hidden="true" />}{l.name || l.color}
                  </button>
                ))}
              </div>
            </Field>
          )}
          <div className="projects-ai small"><Sparkles size={16} strokeWidth={SW} aria-hidden="true" /><div className="muted">Paste a chat or plain text and AI fills labels, priority and a checklist. Duplicates are checked before saving.</div></div>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
