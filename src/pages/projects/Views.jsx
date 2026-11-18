import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, Sparkles, MessageSquare, Hash, ClipboardList, Activity, Ticket, Copy, Plus, Shuffle,
  ChevronRight, Target, Flag, CircleCheck, TriangleAlert, Gauge,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Tabs, Segmented, Table, Input, Select, Panel, Progress, Empty, KpiRow, Modal, Field,
} from '../../components/ui'
import { SPACES, TYPES, CARDS, TRIAGE, ROADMAP, GOALS, WORKLOAD } from './data'
import CardDrawer, { fmtDate, TypeLabel } from './CardDrawer'
import { nextCardId } from './Space'
import { useToast, cardHref } from './toast'

const SPACE_SLUG = Object.fromEntries(Object.entries(SPACES).map(([k, v]) => [v.name, k]))

const DONE = ['Done', 'Deployed', 'Released', 'Resolved']
const SW = 1.8

/* ---------------- Everything ---------------- */
export function Everything() {
  const [cards, setCards] = useState(CARDS)
  const [view, setView] = useState('all')
  const [q, setQ] = useState('')
  const [space, setSpace] = useState('All spaces')
  const [group, setGroup] = useState('space')
  const [openId, setOpenId] = useState(null)
  const [newOpen, setNewOpen] = useState(false)
  const [form, setForm] = useState({ title: '', space: 'Web App', type: 'Feature' })
  const [toast, show] = useToast()
  const create = () => {
    const slug = SPACE_SLUG[form.space]
    const id = nextCardId(SPACES[slug].key, cards)
    setCards((cs) => [...cs, { id, space: slug, status: SPACES[slug].statuses[0], type: form.type, title: form.title.trim(), assignee: null, priority: 'Medium', points: 0, tags: [], subtasks: [], comments: [] }])
    setNewOpen(false)
    show(`${id} created in ${form.space} · ${SPACES[slug].statuses[0]}`, { label: 'Open', onClick: () => setOpenId(id) })
  }

  const rows = useMemo(() => cards.filter((c) =>
    (view === 'all' || (view === 'mine' && c.assignee === 'Rafi Hasan') || (view === 'open' && !DONE.includes(c.status)) || (view === 'customer' && c.ticket)) &&
    (space === 'All spaces' || SPACES[c.space].name === space) &&
    (!q || c.title.toLowerCase().includes(q.toLowerCase()) || c.id.toLowerCase().includes(q.toLowerCase()))), [cards, view, q, space])

  const groups = group === 'space'
    ? Object.keys(SPACES).map((k) => [SPACES[k].name, rows.filter((r) => r.space === k)])
    : group === 'type'
      ? Object.keys(TYPES).map((t) => [t, rows.filter((r) => r.type === t)])
      : [['Unassigned', rows.filter((r) => !r.assignee)], ...[...new Set(rows.map((r) => r.assignee).filter(Boolean))].map((a) => [a, rows.filter((r) => r.assignee === a)])]

  const columns = [
    { key: 'id', label: 'ID', width: 80, render: (r) => <span className="ez-table__id">{r.id}</span> },
    { key: 'title', label: 'Title', render: (r) => <div className="truncate projects-title-cell">{r.title}</div> },
    { key: 'type', label: 'Type', render: (r) => <TypeLabel type={r.type} /> },
    { key: 'status', label: 'Status', render: (r) => <span className="small">{r.status}</span> },
    { key: 'link', label: 'Linked', render: (r) => (r.ticket ? <span className="projects-linked"><Ticket strokeWidth={SW} aria-hidden="true" />{r.ticket}</span> : <span className="muted">—</span>) },
    { key: 'due', label: 'Due', align: 'right', render: (r) => <span className="ez-mono xs muted">{fmtDate(r.due) ?? '—'}</span> },
    { key: 'who', label: '', width: 40, render: (r) => (r.assignee ? <Avatar name={r.assignee} size={24} /> : null) },
  ]

  return (
    <div>
      <PageHeader title="Everything" subtitle="All cards across every space and board"
        actions={<><Button size="sm" onClick={() => show(`View saved: ${space}, ${{ all: 'all cards', open: 'open', customer: 'linked to requests', mine: 'me' }[view]}, grouped by ${group}`)}>Save view</Button><Button size="sm" variant="primary" icon={Plus} onClick={() => { setForm({ title: '', space: 'Web App', type: 'Feature' }); setNewOpen(true) }}>New card</Button></>} />
      <Tabs value={view} onChange={setView} items={[
        { id: 'all', label: 'All cards' },
        { id: 'open', label: 'Open' },
        { id: 'customer', label: 'Linked to requests' },
        { id: 'mine', label: 'Me' },
      ]} />
      <div className="row wrap projects-filters">
        <div className="projects-search"><Input icon={Search} placeholder="Search all cards" aria-label="Search all cards" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="projects-space-sel"><Select aria-label="Space" value={space} onChange={(e) => setSpace(e.target.value)} options={['All spaces', ...Object.values(SPACES).map((s) => s.name)]} /></div>
        <span className="grow" />
        <span className="small muted">Group by</span>
        <Segmented value={group} onChange={setGroup} items={[{ id: 'space', label: 'Space' }, { id: 'type', label: 'Type' }, { id: 'assignee', label: 'Assignee' }]} />
      </div>
      <div className="stack">
        {groups.filter(([, r]) => r.length).map(([name, r]) => (
          <Panel key={name} pad={false} title={name}>
            <Table columns={columns} rows={r} onRowClick={(row) => setOpenId(row.id)} />
          </Panel>
        ))}
        {!rows.length && <Panel><Empty icon={Search} title="No cards match">Try another filter.</Empty></Panel>}
      </div>
      {openId && <CardDrawer key={openId} card={cards.find((c) => c.id === openId)} onClose={() => setOpenId(null)}
        onChange={(card) => setCards((cs) => cs.map((c) => (c.id === card.id ? card : c)))} />}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New card"
        footer={<><Button onClick={() => setNewOpen(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={create}>Create card</Button></>}>
        <div className="stack">
          <Field label="Title"><Input autoFocus value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="What needs doing?" /></Field>
          <div className="grid g2">
            <Field label="Space"><Select value={form.space} onChange={(e) => setForm((f) => ({ ...f, space: e.target.value }))} options={Object.values(SPACES).map((s) => s.name)} /></Field>
            <Field label="Type"><Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} options={Object.keys(TYPES)} /></Field>
          </div>
        </div>
      </Modal>
      {toast}
    </div>
  )
}

/* ---------------- Triage ---------------- */
const SRC_ICON = { Chat: MessageSquare, Slack: Hash, Form: ClipboardList, 'Spike detection': Activity, Request: Ticket }

export function Triage() {
  const [items, setItems] = useState(TRIAGE.map((t) => ({ ...t, space: t.ai.space, type: t.ai.type, priority: t.ai.priority })))
  const [done, setDone] = useState([])
  const navigate = useNavigate()
  const act = (id, what) => {
    const it = items.find((i) => i.id === id)
    setItems((a) => a.filter((i) => i.id !== id))
    setDone((d) => [{ ...it, what }, ...d])
  }
  const autoAll = () => {
    setDone((d) => [...items.map((t) => (t.dup ? { ...t, what: 'Merged' } : { ...t, what: `Accepted to ${t.space}` })), ...d])
    setItems([])
  }
  const set = (id, k, v) => setItems((a) => a.map((i) => (i.id === id ? { ...i, [k]: v } : i)))
  return (
    <div>
      <PageHeader title="Triage" subtitle="New cards from chat, requests, Slack, forms and spike detection wait here before they reach a board"
        actions={<Button size="sm" icon={Sparkles} disabled={!items.length} onClick={autoAll}>Auto-triage all</Button>} />
      <div className="stack">
        {items.map((t) => {
          const Icon = SRC_ICON[t.source] ?? Ticket
          return (
            <div key={t.id} className="vela-card projects-triage">
              <div className="row projects-triage-head">
                <span className="projects-src"><Icon size={16} strokeWidth={SW} aria-hidden="true" /></span>
                <div className="grow">
                  <div className="ez-row-title">{t.title}</div>
                  <div className="xs muted">{t.source} · {t.from} · {t.when}</div>
                  {t.dup && <div className="projects-dup xs"><Copy size={14} strokeWidth={SW} aria-hidden="true" />Possible duplicate of <b className="ez-mono">{t.dup}</b></div>}
                </div>
              </div>
              <div className="projects-triage-ctl">
                <span className="xs muted row projects-ai-label"><Sparkles size={14} strokeWidth={SW} aria-hidden="true" />AI suggests</span>
                <Select aria-label="Space" value={t.space} onChange={(e) => set(t.id, 'space', e.target.value)} options={Object.values(SPACES).map((s) => s.name)} />
                <Select aria-label="Type" value={t.type} onChange={(e) => set(t.id, 'type', e.target.value)} options={Object.keys(TYPES)} />
                <Select aria-label="Priority" value={t.priority} onChange={(e) => set(t.id, 'priority', e.target.value)} options={['Urgent', 'High', 'Medium', 'Low']} />
                <span className="grow" />
                {t.dup && <Button size="sm" onClick={() => act(t.id, 'Merged')}>Merge</Button>}
                <Button size="sm" variant="ghost" onClick={() => act(t.id, 'Declined')}>Decline</Button>
                <Button size="sm" variant="primary" onClick={() => act(t.id, `Accepted to ${t.space}`)}>Accept</Button>
              </div>
            </div>
          )
        })}
        {!items.length && <Panel><Empty icon={CircleCheck} title="Triage is clear">New cards will show up here.</Empty></Panel>}
        {done.length > 0 && (
          <Panel title="Handled just now" pad={false} className="projects-handled">
            {done.map((d) => (
              <div key={d.id} className="list-item small"><span className="grow truncate">{d.title}</span><Chip tone={d.what.startsWith('Accepted') ? 'ok' : undefined}>{d.what}</Chip>
                {d.what === 'Merged' && d.dup && <Button size="sm" variant="ghost" onClick={() => navigate(cardHref(d.dup.split(' ')[0]))}>Open {d.dup.split(' ')[0]}</Button>}
                {d.what.startsWith('Accepted') && <Button size="sm" variant="ghost" onClick={() => navigate(`/projects/${SPACE_SLUG[d.space]}`)}>Open board</Button>}</div>
            ))}
          </Panel>
        )}
      </div>
    </div>
  )
}

/* ---------------- Roadmap ---------------- */
const MONTHS = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr']
const STATUS_TONE = { 'On track': 'ok', 'At risk': 'warn', Planned: undefined, 'Off track': 'bad' }

export function Roadmap() {
  const [space, setSpace] = useState('All')
  const [list, setList] = useState(ROADMAP)
  const [newOpen, setNewOpen] = useState(false)
  const [form, setForm] = useState({ title: '', space: 'Web App' })
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const rows = list.filter((r) => space === 'All' || r.space === space)
  return (
    <div>
      <PageHeader title="Roadmap" subtitle="Initiatives and releases across spaces · Nov 2026 – Apr 2027"
        actions={<><Button size="sm" onClick={() => { navigator.clipboard?.writeText('https://desk.acme.com/projects/roadmap').catch(() => {}); show('Roadmap link copied') }}>Share</Button><Button size="sm" variant="primary" icon={Plus} onClick={() => { setForm({ title: '', space: 'Web App' }); setNewOpen(true) }}>Add initiative</Button></>} />
      <div className="row wrap projects-filters">
        <Segmented value={space} onChange={setSpace} items={['All', ...Object.values(SPACES).map((s) => s.name)]} />
      </div>
      <div className="vela-card projects-rm">
        <div className="projects-rm-row head">
          <div className="projects-rm-name xs muted">Initiative</div>
          <div className="projects-rm-track">{MONTHS.map((m) => <span key={m} className="xs muted">{m}</span>)}</div>
        </div>
        {rows.map((r) => (
          <div key={r.id} className="projects-rm-row clickable" onClick={() => navigate(`/projects/${SPACE_SLUG[r.space]}`)} title={`Open ${r.space}`}>
            <div className="projects-rm-name">
              <div className="small strong truncate">{r.title}</div>
              <div className="row xs muted"><span className="truncate">{r.space}</span>{r.status !== 'Planned' && r.status !== 'On track' ? <Chip tone={STATUS_TONE[r.status]}>{r.status}</Chip> : <span>· {r.status}</span>}</div>
            </div>
            <div className="projects-rm-track">
              {MONTHS.map((m) => <span key={m} />)}
              {r.milestone
                ? <i className="projects-rm-ms" style={{ left: `calc(${(r.start / 12) * 100}% + 8px)` }} title={r.title} />
                : (
                  <div className="projects-rm-bar" style={{ left: `${(r.start / 12) * 100}%`, width: `${(r.len / 12) * 100}%` }}>
                    <span style={{ width: `${r.progress}%` }} />
                    <em className="xs">{r.progress}%</em>
                  </div>
                )}
            </div>
          </div>
        ))}
      </div>
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New initiative"
        footer={<><Button onClick={() => setNewOpen(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={() => { setList((a) => [...a, { id: `R${a.length + 1}`, title: form.title.trim(), space: form.space, start: 2, len: 4, progress: 0, status: 'Planned', owner: 'Rafi Hasan' }]); setNewOpen(false); show(`"${form.title.trim()}" added to the roadmap as Planned`) }}>Add initiative</Button></>}>
        <div className="stack">
          <Field label="Title"><Input autoFocus value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Self-serve exports" /></Field>
          <Field label="Space"><Select value={form.space} onChange={(e) => setForm((f) => ({ ...f, space: e.target.value }))} options={Object.values(SPACES).map((s) => s.name)} /></Field>
        </div>
      </Modal>
      {toast}
    </div>
  )
}

/* ---------------- Workload ---------------- */
export function Workload() {
  const [unit, setUnit] = useState('pts')
  const [rows, setRows] = useState(WORKLOAD)
  const days = ['Mon 16', 'Tue 17', 'Wed 18', 'Thu 19', 'Fri 20']
  const factor = unit === 'pts' ? 1 : 2
  const [toast, show] = useToast()
  const rebalanced = rows !== WORKLOAD
  const rebalance = () => { show('Moved 2 cards from Lena Kraus to Tanvir Ahmed. Assignees were notified.'); setRows((r) => r.map((p) => (
    p.name === 'Lena Kraus' ? { ...p, days: [6, 5, 4, 4, 3], cards: 5 }
      : p.name === 'Tanvir Ahmed' ? { ...p, days: [2, 4, 4, 1, 2], cards: 4 } : p))) }
  return (
    <div>
      <PageHeader title="Workload" subtitle="Capacity per person this week · Sprint 24 and Mobile sprint 11"
        actions={<><Segmented value={unit} onChange={setUnit} items={[{ id: 'pts', label: 'Points' }, { id: 'hrs', label: 'Hours' }]} /><Button size="sm" variant="primary" icon={Shuffle} disabled={rebalanced} onClick={rebalance}>{rebalanced ? 'Rebalanced' : 'Rebalance'}</Button></>} />
      <Panel pad={false}>
        <div className="ez-table-scroll">
          <table className="ez-table">
            <thead><tr><th>Member</th>{days.map((d) => <th key={d} style={{ textAlign: 'center' }}>{d}</th>)}<th className="projects-wl-week">Week</th></tr></thead>
            <tbody>
              {rows.map((p) => {
                const total = p.days.reduce((a, b) => a + b, 0)
                const pct = Math.round((total / p.capacity) * 100)
                const daily = p.capacity / 5
                return (
                  <tr key={p.name}>
                    <td><div className="row"><Avatar name={p.name} size={24} /><div><div className="small strong">{p.name}</div><div className="xs muted"><span className="ez-mono">{p.cards}</span> cards</div></div></div></td>
                    {p.days.map((v, i) => (
                      <td key={i} style={{ textAlign: 'center' }}>
                        <span className={`projects-wl ${v > daily ? 'over' : v === 0 ? 'zero' : ''}`}>{v * factor}</span>
                      </td>
                    ))}
                    <td>
                      <div className="row small"><div className="grow"><Progress value={Math.min(pct, 100)} tone={pct > 100 ? 'bad' : pct > 85 ? 'warn' : 'ok'} /></div><span className={`projects-pct ${pct > 100 ? 'bad' : ''}`}>{pct}%</span></div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <p className="xs muted projects-note">Red cells are over daily capacity. Hours come from estimates; actual time comes from the staff tracker.</p>
      {toast}
    </div>
  )
}

/* ---------------- Goals ---------------- */
export function Goals() {
  const [open, setOpen] = useState({ G1: true })
  const [goals, setGoals] = useState(GOALS)
  const [newOpen, setNewOpen] = useState(false)
  const [form, setForm] = useState({ title: '', owner: 'Rafi Hasan' })
  const navigate = useNavigate()
  return (
    <div>
      <PageHeader title="Goals" subtitle="Q4 2026 · goals linked to cards"
        actions={<Button size="sm" variant="primary" icon={Target} onClick={() => { setForm({ title: '', owner: 'Rafi Hasan' }); setNewOpen(true) }}>New goal</Button>} />
      <KpiRow items={[
        { label: 'Goals', icon: Flag, value: goals.length },
        { label: 'On track', icon: CircleCheck, value: goals.filter((g) => g.status === 'On track').length },
        { label: 'At risk', icon: TriangleAlert, value: goals.filter((g) => g.status === 'At risk').length },
        { label: 'Avg progress', icon: Gauge, value: `${Math.round(goals.reduce((a, g) => a + g.progress, 0) / goals.length)}%` },
      ]} />
      <div className="stack">
        {goals.map((g) => (
          <div key={g.id} className="vela-card">
            <button className="projects-goal" aria-expanded={!!open[g.id]} onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))}>
              <ChevronRight size={16} strokeWidth={SW} aria-hidden="true" />
              <div className="grow">
                <div className="ez-row-title">{g.title}</div>
                <div className="ez-meta">{g.owner} · due {g.due} · {g.krs.length} key results</div>
              </div>
              <Chip tone={STATUS_TONE[g.status]}>{g.status}</Chip>
              <div className="projects-hide-sm projects-goal-bar"><Progress value={g.progress} tone={g.status === 'At risk' ? 'warn' : undefined} /></div>
              <span className="projects-pct">{g.progress}%</span>
            </button>
            {open[g.id] && !g.krs.length && <div className="projects-kr small muted">No key results yet. Link cards to track progress.</div>}
            {open[g.id] && g.krs.map((k) => (
              <div key={k.t} className="projects-kr">
                <span className="grow small">{k.t}</span>
                {k.card && <button className="projects-chip-link" onClick={() => navigate(cardHref(k.card))} title="Open card">{k.card}</button>}
                <span className="projects-hide-sm projects-kr-val">{k.cur} / {k.target}</span>
                <div className="projects-kr-bar"><Progress value={k.progress} /></div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New goal"
        footer={<><Button onClick={() => setNewOpen(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={() => { const id = `G${goals.length + 1}`; setGoals((a) => [...a, { id, title: form.title.trim(), owner: form.owner, due: '31 Dec', status: 'On track', progress: 0, krs: [] }]); setOpen((o) => ({ ...o, [id]: true })); setNewOpen(false) }}>Create goal</Button></>}>
        <div className="stack">
          <Field label="Goal"><Input autoFocus value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="What should be true by the end of the quarter?" /></Field>
          <Field label="Owner"><Select value={form.owner} onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))} options={['Rafi Hasan', 'Arif Sarkar', 'Kai Chen', 'Lena Kraus']} /></Field>
        </div>
      </Modal>
    </div>
  )
}
