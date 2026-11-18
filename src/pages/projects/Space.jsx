import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Plus, Zap, Share2, Search, ListFilter, ChevronRight, GitPullRequest, Ticket, Sparkles,
  SquareKanban, List, CalendarDays, GanttChart, ChartColumn, Check, Download, Hash, CircleCheck, Timer, ShieldAlert,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, AvatarStack, Tabs, Segmented, Table, Input, Progress,
  Menu, MenuItem, MenuLabel, Modal, Field, Select, KpiRow, Panel, Empty, cx,
} from '../../components/ui'
import { SPACES, TYPES, PRIORITY_TONE, CARDS } from './data'
import CardDrawer, { BUILD, fmtDate, TypeLabel } from './CardDrawer'
import { useToast } from './toast'

const SW = 1.8
const DONE = ['Done', 'Deployed', 'Released', 'Resolved']
// How the space is shown: a mode switch, so chip tabs (the shell's page tabs already sit above).
const VIEWS = [
  { id: 'board', label: 'Board', icon: SquareKanban },
  { id: 'list', label: 'List', icon: List },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'timeline', label: 'Timeline', icon: GanttChart },
  { id: 'analytics', label: 'Analytics', icon: ChartColumn },
]

export function CardTile({ card, onOpen, draggable, onDragStart }) {
  const late = card.due && card.due < '2026-11-17' && !DONE.includes(card.status)
  return (
    <div className="projects-card" onClick={() => onOpen(card)} draggable={draggable} onDragStart={onDragStart}
      role="button" tabIndex={0} onKeyDown={(e) => { if (e.target === e.currentTarget && e.key === 'Enter') onOpen(card) }}>
      <div className="projects-card-tags">
        <TypeLabel type={card.type} />
        {card.ticket && <span className="projects-linked"><Ticket strokeWidth={SW} aria-hidden="true" />{card.ticket}</span>}
      </div>
      <div className="projects-card-title">{card.title}</div>
      <div className="projects-card-meta">
        <span className="ez-mono">{card.id}</span>
        {card.pr && <span className={`row ez-mono ${BUILD[card.build][0]}`} style={{ gap: 3 }} title={BUILD[card.build][1]}><GitPullRequest strokeWidth={SW} aria-hidden="true" />{card.pr}</span>}
        {card.version && <span className="ez-mono ok">{card.version}</span>}
        <span className="grow" />
        {card.due && <span className={cx('ez-mono', late && 'bad')}>{fmtDate(card.due)}</span>}
        {card.points > 0 && <span className="projects-pts" title="Points">{card.points}</span>}
        {card.assignee ? <Avatar name={card.assignee} size={24} /> : <span className="projects-noav" title="Unassigned" />}
      </div>
    </div>
  )
}

function Board({ sp, cards, onOpen, onMove, onAdd }) {
  const [over, setOver] = useState(null)
  const [adding, setAdding] = useState(null)
  const [title, setTitle] = useState('')
  return (
    <div className="projects-board">
      {sp.statuses.map((st) => {
        const col = cards.filter((c) => c.status === st)
        return (
          <div key={st} className={`projects-col ${over === st ? 'over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOver(st) }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); onMove(e.dataTransfer.getData('text/plain'), st) }}>
            <div className="projects-col-head">
              <span className="grow truncate">{st}</span>
              <Button size="sm" variant="ghost" iconOnly icon={Plus} aria-label={`Add card to ${st}`} onClick={() => { setAdding(st); setTitle('') }} />
            </div>
            <div className="projects-col-body">
              {adding === st && (
                <div className="projects-card">
                  <input autoFocus className="vela-input projects-new-input" placeholder="Card title, Enter to save" aria-label="Card title" value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setAdding(null)
                      if (e.key === 'Enter' && title.trim()) { onAdd(title.trim(), st); setAdding(null) }
                    }}
                    onBlur={() => setAdding(null)} />
                </div>
              )}
              {col.map((c) => (
                <CardTile key={c.id} card={c} onOpen={onOpen} draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ListView({ sp, cards, onOpen }) {
  const [closed, setClosed] = useState({})
  return (
    <div className="vela-card projects-list">
      {sp.statuses.map((st) => {
        const rows = cards.filter((c) => c.status === st)
        if (!rows.length) return null
        return (
          <div key={st} className="projects-grp">
            <button className="ez-list-group" aria-expanded={!closed[st]} onClick={() => setClosed((o) => ({ ...o, [st]: !o[st] }))}>
              <ChevronRight strokeWidth={SW} aria-hidden="true" />{st}
            </button>
            {!closed[st] && rows.map((c) => (
              <div key={c.id} className="ez-row projects-row" onClick={() => onOpen(c)} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') onOpen(c) }}>
                <span className="ez-table__id">{c.id}</span>
                <span className="ez-row__body ez-row-title">{c.title}</span>
                <TypeLabel type={c.type} />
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

function CalendarView({ cards, onOpen }) {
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
            <div key={k} className={`projects-cal-d ${d.getMonth() !== 10 ? 'out' : ''} ${k === '2026-11-17' ? 'today' : ''}`}>
              <span>{d.getDate()}</span>
              {items.map((c) => (
                <button key={c.id} className="projects-cal-ev truncate" onClick={() => onOpen(c)} title={c.title}>
                  <span className={`dot ${TYPES[c.type] === 'acc' ? 'info' : TYPES[c.type] ?? ''}`} />{c.title}
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TimelineView({ cards, onOpen }) {
  const first = new Date(2026, 10, 9)
  const days = 35
  const pos = (iso) => Math.round((new Date(iso + 'T00:00:00') - first) / 864e5)
  const rows = cards.filter((c) => c.due)
  const today = pos('2026-11-17')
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
        const s = Math.max(0, pos(c.start ?? c.due))
        const e = Math.min(days - 1, pos(c.due))
        return (
          <div key={c.id} className="projects-tl-row" onClick={() => onOpen(c)}>
            <div className="projects-tl-name small truncate"><span className="ez-table__id">{c.id}</span>{c.title}</div>
            <div className="projects-tl-track">
              <span className="projects-tl-today" style={{ left: `${(today / days) * 100}%` }} />
              {c.type === 'Milestone'
                ? <span className="projects-tl-ms" style={{ left: `calc(${(e / days) * 100}% - 6px)` }} title={c.title} />
                : <span className={`projects-tl-bar ${TYPES[c.type] ?? ''}`} style={{ left: `${(s / days) * 100}%`, width: `${((e - s + 1) / days) * 100}%` }} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Analytics({ sp, cards }) {
  const [range, setRange] = useState('7d')
  const open = cards.filter((c) => !DONE.includes(c.status))
  const byType = Object.keys(TYPES).map((t) => ({
    id: t, type: t,
    created: cards.filter((c) => c.type === t).length + (range === '30d' ? 4 : 0),
    resolved: cards.filter((c) => c.type === t && !open.includes(c)).length,
    pending: open.filter((c) => c.type === t).length,
  })).filter((r) => r.created)
  const max = Math.max(...sp.statuses.map((s) => cards.filter((c) => c.status === s).length), 1)
  // Burndown: 14-day sprint, one point per day from sprint start to today, ending at points remaining now.
  const spr = sp.sprint
  const elapsed = spr ? Math.round((new Date('2026-11-17T00:00:00') - new Date(`${spr.start}T00:00:00`)) / 864e5) : 0
  const burn = spr ? Array.from({ length: elapsed + 1 }, (_, i) => {
    const lin = spr.total - (spr.done * i) / elapsed
    return i === 0 ? spr.total : i === elapsed ? spr.total - spr.done : Math.round(lin + (i % 2 ? 2 : -1))
  }) : []
  const endDate = spr ? (() => { const d = new Date(`${spr.start}T00:00:00`); d.setDate(d.getDate() + 13); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) })() : ''
  const breaches = sp.key === 'PAY' ? 1 : 0
  const [toast, show] = useToast()
  const num = (k) => (r) => <span className="ez-mono">{r[k]}</span>
  return (
    <div>
      <div className="row between wrap projects-filters">
        <Segmented value={range} onChange={setRange} items={[{ id: 'today', label: 'Today' }, { id: 'yday', label: 'Yesterday' }, { id: '7d', label: '7 days' }, { id: '30d', label: '30 days' }, { id: 'custom', label: 'Custom' }]} />
        <Button size="sm" variant="ghost" icon={Download} onClick={() => show(`${sp.name} analytics exported as CSV`)}>Export</Button>
      </div>
      <KpiRow items={[
        { label: 'Created', icon: Hash, value: range === '30d' ? cards.length + 4 : cards.length, delta: '+6 vs previous', trend: 'up' },
        { label: 'Resolved', icon: CircleCheck, value: cards.length - open.length, delta: '+3 vs previous', trend: 'up' },
        { label: 'Avg resolution', icon: Timer, value: '2.4 days', delta: '−0.6 days', trend: 'up' },
        breaches
          ? { label: 'SLA breaches', icon: ShieldAlert, value: breaches, delta: 'Request #1040 · linked customer', trend: 'down' }
          : { label: 'SLA breaches', icon: ShieldAlert, value: 0, delta: 'None on linked requests' },
      ]} />
      <div className="grid g2">
        <Panel title="By type" pad={false}>
          <Table columns={[
            { key: 'type', label: 'Type', render: (r) => <TypeLabel type={r.type} /> },
            { key: 'created', label: 'Created', align: 'right', render: num('created') },
            { key: 'resolved', label: 'Resolved', align: 'right', render: num('resolved') },
            { key: 'pending', label: 'Open', align: 'right', render: num('pending') },
          ]} rows={byType} />
        </Panel>
        <Panel title="Cards per column">
          <div className="stack sm">
            {sp.statuses.map((s) => {
              const n = cards.filter((c) => c.status === s).length
              return (
                <div key={s} className="row small">
                  <span className="truncate muted projects-bar-label">{s}</span>
                  <div className="grow"><Progress value={(n / max) * 100} /></div>
                  <span className="projects-bar-n">{n}</span>
                </div>
              )
            })}
          </div>
        </Panel>
      </div>
      {sp.sprint && (
        <Panel title={`${sp.sprint.name} burndown`} className="projects-burn-panel" actions={<span className="xs muted">Points remaining · ideal line dashed</span>}>
          <svg viewBox="0 0 400 120" className="projects-burn" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="10" x2="400" y2="115" className="projects-burn-ideal" strokeDasharray="4 4" />
            <line x1={(elapsed / 13) * 400} y1="0" x2={(elapsed / 13) * 400} y2="120" className="projects-burn-today" />
            <polyline fill="none" className="projects-burn-line" strokeWidth="2"
              points={burn.map((v, i) => `${(i / 13) * 400},${115 - (v / spr.total) * 105}`).join(' ')} />
          </svg>
          <div className="projects-burn-x">
            <span>{fmtDate(spr.start)}</span>
            <span style={{ left: `${(elapsed / 13) * 100}%` }}>Today · {spr.total - spr.done} pts left</span>
            <span>{endDate}</span>
          </div>
        </Panel>
      )}
      {toast}
    </div>
  )
}


/** Next free card number for a space key (WEB-262, PAY-265…). */
export const nextCardId = (key, cards) => `${key}-${Math.max(0, ...cards.filter((c) => c.id.startsWith(`${key}-`)).map((c) => Number(c.id.split('-')[1]))) + 1}`

export default function Space({ slug }) {
  const sp = SPACES[slug]
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [cards, setCards] = useState(() => CARDS.filter((c) => c.space === slug))
  const [view, setView] = useState('board')
  // Other sections deep-link with /projects/<space>?card=WEB-247 to open that card.
  const openId = params.get('card')
  const setOpenId = (id) => setParams(id ? { card: id } : {}, { replace: !id })
  const [q, setQ] = useState('')
  const [types, setTypes] = useState([])
  const [me, setMe] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [form, setForm] = useState({ title: '', type: 'Feature', status: sp.statuses[0] })
  const [toast, show] = useToast()


  const shown = useMemo(() => cards.filter((c) =>
    (!q || c.title.toLowerCase().includes(q.toLowerCase()) || c.id.toLowerCase().includes(q.toLowerCase())) &&
    (!types.length || types.includes(c.type)) &&
    (!me || c.assignee === 'Rafi Hasan')), [cards, q, types, me])

  const add = (title, status, type = 'Feature') => {
    const id = nextCardId(sp.key, [...CARDS, ...cards])
    setCards((cs) => [...cs, { id, space: slug, status, type, title, assignee: null, priority: 'Medium', points: 0, tags: [], subtasks: [], comments: [] }])
    show(`${id} added to ${status}`, { label: 'Open', onClick: () => setOpenId(id) })
  }
  const update = (card) => setCards((cs) => cs.map((c) => (c.id === card.id ? card : c)))
  const move = (id, status) => {
    const c = cards.find((x) => x.id === id)
    if (!c || c.status === status) return
    setCards((cs) => cs.map((x) => (x.id === id ? { ...x, status } : x)))
    show(c.ticket ? `${id} moved to ${status}. Request ${c.ticket} updated and ${c.contact} notified.` : `${id} moved to ${status}`)
  }
  const openCard = cards.find((c) => c.id === openId)
  const closeCard = () => setOpenId(null)
  const filtered = q || types.length || me

  return (
    <div className={`projects-space ${view === 'board' ? 'fill' : ''}`}>
      <PageHeader
        title={sp.sprint ? `${sp.name} · ${sp.sprint.name}` : sp.name}
        subtitle={sp.sprint ? `${sp.product} · ${sp.sprint.dates} · ${sp.sprint.daysLeft} days left` : `${sp.product} support board · Kanban, no sprints`}
        actions={<>
          <AvatarStack names={sp.members} />
          <Button size="sm" variant="ghost" icon={Zap} onClick={() => navigate('/automations/rules')}>Automations</Button>
          <Button size="sm" icon={Share2} onClick={() => { navigator.clipboard?.writeText(`https://desk.acme.com/projects/${slug}`).catch(() => {}); show(`Link to ${sp.name} copied`) }}>Share</Button>
          <Button size="sm" variant="primary" icon={Plus} onClick={() => { setForm({ title: '', type: 'Feature', status: sp.statuses[0] }); setNewOpen(true) }}>New card</Button>
        </>}
      />

      <Tabs variant="chip" className="projects-views" value={view} onChange={setView} items={VIEWS} />

      {view !== 'analytics' && (
        <div className="row wrap projects-filters">
          <div className="projects-search"><Input icon={Search} placeholder="Search cards" aria-label="Search cards" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Menu width={220} trigger={<Button size="sm" icon={ListFilter} className="projects-toggle" aria-pressed={types.length > 0}>{types.length ? `Type · ${types.length}` : 'Type'}</Button>}>
            <MenuLabel>Filter by type</MenuLabel>
            {Object.keys(TYPES).map((t) => (
              <MenuItem key={t} right={types.includes(t) ? <Check size={16} strokeWidth={SW} aria-hidden="true" /> : null}
                onClick={(e) => { e.stopPropagation(); setTypes((a) => (a.includes(t) ? a.filter((x) => x !== t) : [...a, t])) }}>{t}</MenuItem>
            ))}
          </Menu>
          <Button size="sm" className="projects-toggle" aria-pressed={me} onClick={() => setMe(!me)}>Me</Button>
          {filtered && <Button size="sm" variant="ghost" onClick={() => { setQ(''); setTypes([]); setMe(false) }}>Clear · <span className="ez-mono">{shown.length} of {cards.length}</span></Button>}
          <span className="grow" />
          {sp.sprint && (
            <div className="row small muted projects-sprint" title={`${sp.sprint.done} of ${sp.sprint.total} points done`}>
              <span className="truncate">{sp.sprint.name}</span>
              <div className="grow"><Progress value={(sp.sprint.done / sp.sprint.total) * 100} /></div>
              <span className="ez-mono xs">{sp.sprint.done}/{sp.sprint.total}</span>
            </div>
          )}
        </div>
      )}

      {view === 'board' && <Board sp={sp} cards={shown} onOpen={(c) => setOpenId(c.id)} onMove={move} onAdd={add} />}
      {view === 'list' && <ListView sp={sp} cards={shown} onOpen={(c) => setOpenId(c.id)} />}
      {view === 'calendar' && <CalendarView cards={shown} onOpen={(c) => setOpenId(c.id)} />}
      {view === 'timeline' && <TimelineView cards={shown} onOpen={(c) => setOpenId(c.id)} />}
      {view === 'analytics' && <Analytics sp={sp} cards={cards} />}
      {(view === 'list' || view === 'timeline') && !shown.length && <Panel><Empty icon={Search} title="No cards match" action={<Button size="sm" onClick={() => { setQ(''); setTypes([]); setMe(false) }}>Clear filters</Button>}>Clear the filters to see every card.</Empty></Panel>}

      {openCard && <CardDrawer key={openCard.id} card={openCard} onClose={closeCard} onChange={update} />}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title={`New card in ${sp.name}`}
        footer={<>
          <Button onClick={() => setNewOpen(false)}>Cancel</Button>
          <Button variant="primary" disabled={!form.title.trim()} onClick={() => { add(form.title.trim(), form.status, form.type); setNewOpen(false) }}>Create card</Button>
        </>}>
        <div className="stack">
          <Field label="Title"><Input autoFocus value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="What needs doing?" /></Field>
          <div className="grid g2">
            <Field label="Type"><Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} options={Object.keys(TYPES)} /></Field>
            <Field label="Status"><Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} options={sp.statuses} /></Field>
          </div>
          <div className="projects-ai small"><Sparkles size={16} strokeWidth={SW} aria-hidden="true" /><div className="muted">Paste a chat or plain text and AI fills type, priority and sub-tasks. Duplicates are checked before saving.</div></div>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
