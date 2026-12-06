// Boards home: starred, recently viewed and all boards, board templates, and the create-board dialog.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Star, LayoutTemplate, Search } from 'lucide-react'
import { PageHeader, Button, Modal, Field, Input, Empty, Panel, cx } from '../../components/ui'
import { Swatches } from './pickers'
import { useBoards, addBoard, patchBoard, boardHref, TEMPLATES } from './store'

const SW = 1.8

function Tile({ board, count }) {
  return (
    <div className={cx('projects-tile', board.bg && board.bg !== 'none' && `projects-tile--bg projects-c-${board.bg}`)}>
      <Link to={boardHref(board.id)} className="projects-tile-link">
        <span className="projects-tile-name">{board.name}</span>
        <span className="xs projects-tile-meta">{board.product} · <span className="ez-mono">{count}</span> {count === 1 ? 'card' : 'cards'}</span>
      </Link>
      <button type="button" className={cx('vela-iconbtn vela-iconbtn--sm projects-star projects-tile-star', board.starred && 'on')} aria-pressed={board.starred}
        aria-label={board.starred ? `Remove star from ${board.name}` : `Star ${board.name}`} title={board.starred ? 'Starred' : 'Star this board'}
        onClick={() => patchBoard(board.id, { starred: !board.starred })}><Star strokeWidth={SW} aria-hidden="true" /></button>
    </div>
  )
}

export default function BoardsHome() {
  const { boards, cards, recent } = useBoards()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', bg: 'indigo', template: '' })
  const count = (id) => cards.filter((c) => c.space === id && !c.archived).length
  const match = (b) => !q || b.name.toLowerCase().includes(q.toLowerCase())
  const starred = boards.filter((b) => b.starred && match(b))
  const recents = recent.map((id) => boards.find((b) => b.id === id)).filter((b) => b && match(b))
  const all = boards.filter(match)
  const start = (template = '') => {
    const t = TEMPLATES.find((x) => x.id === template)
    setForm({ name: '', bg: t?.bg ?? 'indigo', template })
    setOpen(true)
  }
  const create = () => {
    const id = addBoard({ name: form.name.trim(), bg: form.bg ?? 'none', template: form.template || null })
    setOpen(false)
    navigate(boardHref(id))
  }
  const tpl = TEMPLATES.find((x) => x.id === form.template)
  const Section = ({ title, items }) => (items.length ? (
    <section className="projects-home-sec">
      <h2 className="ez-section-title">{title}</h2>
      <div className="projects-tiles">{items.map((b) => <Tile key={b.id} board={b} count={count(b.id)} />)}</div>
    </section>
  ) : null)

  return (
    <div className="projects-home">
      <PageHeader title="Boards" subtitle="Every board you can open. Star the ones you use most."
        actions={<Button size="sm" variant="primary" icon={Plus} onClick={() => start()}>Create board</Button>} />
      <div className="row wrap projects-filters">
        <div className="projects-search"><Input icon={Search} placeholder="Search boards" aria-label="Search boards" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>

      {Section({ title: 'Starred', items: starred })}
      {Section({ title: 'Recently viewed', items: recents })}
      {Section({ title: 'All boards', items: all })}
      {!all.length && <Panel><Empty icon={Search} title="No boards match" action={<Button size="sm" onClick={() => setQ('')}>Clear search</Button>}>Try another name.</Empty></Panel>}

      <section className="projects-home-sec">
        <h2 className="ez-section-title">Templates</h2>
        <div className="projects-tiles projects-tiles--tpl">
          {TEMPLATES.map((t) => (
            <div key={t.id} className="vela-card projects-tpl">
              <div className="row"><span className={`projects-tpl-icon projects-c-${t.bg}`}><LayoutTemplate size={16} strokeWidth={SW} aria-hidden="true" /></span><b className="ez-row-title grow truncate">{t.name}</b></div>
              <div className="ez-meta">{t.about}</div>
              <div className="xs muted truncate">{t.lists.join(' · ')}</div>
              <div><Button size="sm" onClick={() => start(t.id)}>Use template</Button></div>
            </div>
          ))}
        </div>
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title="Create board"
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={!form.name.trim()} onClick={create}>Create board</Button></>}>
        <div className="stack">
          <div className={cx('projects-preview', form.bg && `projects-tile--bg projects-c-${form.bg}`)} aria-hidden="true">
            {(tpl?.lists ?? ['To do', 'Doing', 'Done']).slice(0, 4).map((l) => <span key={l} className="projects-preview-col"><i />{l}</span>)}
          </div>
          <Field label="Name"><Input autoFocus value={form.name} placeholder="e.g. Website relaunch" onChange={(e) => setForm({ ...form, name: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter' && form.name.trim()) create() }} /></Field>
          <Field label="Background"><Swatches none value={form.bg} onChange={(bg) => setForm({ ...form, bg })} /></Field>
          <Field label="Template" hint={tpl ? `${tpl.about} Lists: ${tpl.lists.join(', ')}.` : 'Optional. A blank board starts with To do, Doing and Done.'}>
            <select className="vela-input ez-kit-select" value={form.template} onChange={(e) => { const t = TEMPLATES.find((x) => x.id === e.target.value); setForm({ ...form, template: e.target.value, bg: t?.bg ?? form.bg }) }}>
              <option value="">No template</option>
              {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </Field>
        </div>
      </Modal>
    </div>
  )
}
