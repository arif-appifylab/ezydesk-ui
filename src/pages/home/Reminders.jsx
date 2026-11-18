import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Bell, Repeat, Ellipsis, Check, X, Search, MessageSquare, Ticket, SquareKanban, Handshake, Contact, CalendarDays, FileText } from 'lucide-react'
import { PageHeader, Button, Panel, Tabs, Avatar, Menu, MenuItem, MenuSep, Modal, Field, Input, Select, Empty, cx } from '../../components/ui'
import { TEAM, ME } from '../../data/mock'
import { REMINDERS } from './data'
import { hrefOf } from './links'

const SW = 1.8
const WHEN = ['Later today 15:00', 'Tomorrow 09:00', 'Start of my next shift', 'Next Monday 09:00']
const REPEAT = ['Never', 'Daily', 'Weekly', 'Every shift start', 'Monthly']

// Linkable records. The label prefix decides where the link opens.
const RECORDS = [
  'Thread · Priya Mehta', 'Thread · John Carter', 'Thread · Marco Rossi',
  'Request #1042', 'Request #1037', 'Request #1038',
  'Card WEB-239', 'Card WEB-244', 'Card WEB-232',
  'Deal · Northwind', 'Deal · Kite HQ',
  'Contact · Priya Mehta', 'Contact · Yuki Tanaka',
  'Meeting · Product demo', 'Doc · Refund policy',
]
const ROUTES = [
  ['Thread', '/inbox/mine', MessageSquare], ['Request', '/tickets/all-open', Ticket], ['Card', '/projects/web-app', SquareKanban],
  ['Deal', '/crm/deals', Handshake], ['Contact', '/crm/contacts', Contact], ['Meeting', '/calendar/week', CalendarDays], ['Doc', '/docs/support', FileText],
]
const routeOf = (label) => ROUTES.find(([p]) => label.startsWith(p)) || ROUTES[0]

function RecordPicker({ value, onChange }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  if (value) {
    const [, , Icon] = routeOf(value)
    return (
      <div className="row home-link-picked">
        <Icon size={16} strokeWidth={SW} aria-hidden="true" /><span className="grow truncate">{value}</span>
        <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove link" onClick={() => onChange(null)} />
      </div>
    )
  }
  const hits = RECORDS.filter((r) => r.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 7)
  return (
    <div className="home-picker">
      <Input icon={Search} placeholder="Search threads, requests, cards, deals…" value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)} />
      {open && hits.length > 0 && (
        <div className="ez-menu home-picker-pop">
          {hits.map((r) => { const [, , Icon] = routeOf(r); return <MenuItem key={r} icon={Icon} onMouseDown={() => { onChange(r); setQ('') }}>{r}</MenuItem> })}
        </div>
      )}
    </div>
  )
}

export default function Reminders() {
  const [items, setItems] = useState(REMINDERS)
  const [tab, setTab] = useState('mine')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ text: '', forWho: ME.name, when: WHEN[0], link: null, repeat: 'Never' })

  const mine = items.filter((r) => !r.done && r.forWho === ME.name)
  const others = items.filter((r) => !r.done && r.forWho !== ME.name)
  const done = items.filter((r) => r.done)
  const list = tab === 'mine' ? mine : tab === 'others' ? others : done

  const patch = (id, p) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const create = () => {
    if (!form.text.trim()) return
    setItems((xs) => [{
      id: `r${Date.now()}`, text: form.text.trim(), forWho: form.forWho, done: false,
      when: form.when.replace('Later today', 'Today'), link: form.link,
      repeat: form.repeat === 'Never' ? null : form.repeat,
    }, ...xs])
    setTab(form.forWho === ME.name ? 'mine' : 'others')
    setForm({ text: '', forWho: ME.name, when: WHEN[0], link: null, repeat: 'Never' })
    setOpen(false)
  }

  return (
    <>
      <PageHeader title="Reminders" subtitle="Nudges for yourself or a teammate. They arrive in notifications at the set time."
        actions={<Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>New reminder</Button>} />

      <Tabs value={tab} onChange={setTab} items={[
        { id: 'mine', label: 'For me' },
        { id: 'others', label: 'For others' },
        { id: 'done', label: 'Done' },
      ]} />

      <Panel pad={false}>
        {list.length === 0 && <Empty icon={Bell} title="No reminders">Create one with New reminder.</Empty>}
        {list.map((r) => (
          <div key={r.id} className={cx('ez-row', 'home-item', 'home-rem', r.done && 'done')}>
            <button role="checkbox" aria-checked={r.done} aria-label={`Mark "${r.text}" done`} className={cx('check', 'home-round', r.done && 'on')} onClick={() => patch(r.id, { done: !r.done })}>
              {r.done && <Check strokeWidth={SW} aria-hidden="true" />}
            </button>
            <div className="ez-row__body">
              <div className="ez-row-title">{r.text}</div>
              <div className="ez-meta home-row-meta">
                {r.link && (() => { const [, to, Icon] = routeOf(r.link); return <Link to={hrefOf(r.link) ?? to} className="home-rlink" title={`Open ${r.link}`}><Icon size={14} strokeWidth={SW} aria-hidden="true" />{r.link}</Link> })()}
                {r.repeat && <span><Repeat size={14} strokeWidth={SW} aria-hidden="true" />{r.repeat}</span>}
                {!r.link && !r.repeat && <span>No linked item</span>}
              </div>
            </div>
            {tab !== 'mine' && <span className="row xs muted home-hide-sm"><Avatar name={r.forWho} size={24} />{r.forWho.split(' ')[0]}</span>}
            <span className={cx('ez-row__time', r.when.startsWith('Today') && !r.done && 'home-due--warn')}>{r.when}</span>
            {!r.done
              ? (
                <Menu align="right" width={180} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label="Reminder actions" />}>
                  <MenuItem onClick={() => patch(r.id, { when: 'In 1 hour' })}>Snooze 1 hour</MenuItem>
                  <MenuItem onClick={() => patch(r.id, { when: 'Tomorrow 09:00' })}>Move to tomorrow</MenuItem>
                  <MenuSep />
                  <MenuItem danger onClick={() => setItems((xs) => xs.filter((x) => x.id !== r.id))}>Delete</MenuItem>
                </Menu>
              )
              : <span className="home-open-none" aria-hidden />}
          </div>
        ))}
      </Panel>

      <Modal open={open} onClose={() => setOpen(false)} title="New reminder" width={480}
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={create} disabled={!form.text.trim()}>Create reminder</Button></>}>
        <div className="stack">
          <Field label="Remind about">
            <Input autoFocus placeholder="e.g. Check if the refund landed" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
          </Field>
          <div className="grid g2">
            <Field label="For">
              <select className="vela-input ez-kit-control ez-kit-select" value={form.forWho} onChange={(e) => setForm({ ...form, forWho: e.target.value })}>
                {TEAM.map((m) => <option key={m.name} value={m.name}>{m.name === ME.name ? 'Me' : m.name}</option>)}
              </select>
            </Field>
            <Field label="When">
              <Select options={WHEN} value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} />
            </Field>
          </div>
          <div className="grid g2">
            <Field label="Link to">
              <RecordPicker value={form.link} onChange={(link) => setForm({ ...form, link })} />
            </Field>
            <Field label="Repeat">
              <Select options={REPEAT} value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })} />
            </Field>
          </div>
          {form.forWho !== ME.name && (
            <p className="xs muted">{form.forWho.split(' ')[0]} works the {TEAM.find((m) => m.name === form.forWho)?.shift} shift. The reminder waits until they are on shift.</p>
          )}
        </div>
      </Modal>
    </>
  )
}
