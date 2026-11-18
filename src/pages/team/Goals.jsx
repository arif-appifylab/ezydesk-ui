import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast, cardHref, requestHref } from '../projects/toast'
import { Plus, ChevronDown, ChevronRight, SquareKanban, Ticket, FileText, Target } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, Segmented, Progress, Modal, Field, Input, Select, Empty } from '../../components/ui'

const SW = 1.8

const STATUS = { on: ['On track', 'ok'], risk: ['At risk', 'warn'], behind: ['Behind', 'bad'], done: ['Done', 'acc'] }

const GOALS = {
  'Q4 2026': [
    {
      id: 'g1', title: 'Fast answers on every shift', owner: 'Rafi Hasan', team: 'Customer Support', status: 'risk',
      krs: [
        { t: 'First reply under 3 min on all shifts', cur: 'Morning 1m 55s · Evening 2m 40s · Night 4m 10s', p: 66, status: 'risk' },
        { t: 'CSAT at or above 94%', cur: '94.2%', p: 100, status: 'on' },
        { t: 'Backlog at shift end under 5 threads', cur: 'Avg 4.7', p: 90, status: 'on' },
      ],
      links: [['ticket', '#1040', 'Refund not received after 10 days · SLA breached', 'Open'], ['card', 'WEB-259', 'Customers report slow inbox load on large accounts', 'Backlog']],
    },
    {
      id: 'g2', title: 'Ship Acme Pay payouts v2', owner: 'Lena Kraus', team: 'Engineering', status: 'on',
      krs: [
        { t: 'Payouts API v2 live for all clients', cur: '6 of 8 milestones', p: 75, status: 'on' },
        { t: 'Zero P1 bugs open at release', cur: '1 open', p: 50, status: 'risk' },
        { t: 'Payout questions in chat down 40%', cur: 'Down 18%', p: 45, status: 'on' },
      ],
      links: [['card', 'PAY-257', 'Payouts delayed for EUR accounts', 'Investigating'], ['card', 'WEB-232', 'Webhook retries returning 502', 'In progress'], ['ticket', '#1029', 'Payout schedule for Japan accounts · Yuki Tanaka', 'Pending customer']],
    },
    {
      id: 'g3', title: 'Turn more Acme CRM trials into clients', owner: 'Sara Ali', team: 'Sales', status: 'behind',
      krs: [
        { t: 'Trial to paid at 22%', cur: '16%', p: 72, status: 'behind' },
        { t: 'Book a demo with 60% of trials', cur: '41%', p: 68, status: 'risk' },
      ],
      links: [['ticket', '#1038', "Can't invite teammates to workspace · Priya Mehta (trial)", 'Open']],
    },
  ],
  'Q3 2026': [
    {
      id: 'g4', title: 'Launch the Night shift', owner: 'Rafi Hasan', team: 'Customer Support', status: 'done',
      krs: [{ t: 'Night shift covers Acme CRM 22:00–06:00', cur: 'Live since 1 Aug', p: 100, status: 'done' }, { t: 'Night CSAT at or above 90%', cur: '91%', p: 100, status: 'done' }],
      links: [['doc', 'Docs', 'Shift handover guide', 'Done']],
    },
  ],
}

export default function Goals() {
  const [q, setQ] = useState('Q4 2026')
  const [team, setTeam] = useState('All teams')
  const [open, setOpen] = useState({ g1: true })
  const [create, setCreate] = useState(false)
  const [goals, setGoals] = useState(GOALS)
  const [form, setForm] = useState({ title: '', owner: 'Rafi Hasan', team: 'Customer Support', kr: '', quarter: 'Q4 2026' })
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const list = (goals[q] ?? []).filter((g) => team === 'All teams' || g.team === team || g.team === 'Whole organization')
  const openLink = (kind, id) => (kind === 'card' ? navigate(cardHref(id)) : kind === 'doc' ? navigate('/docs/support') : navigate(requestHref(id)))

  return (
    <div>
      <PageHeader title="Goals" subtitle="Objectives and key results, linked to cards and requests"
        actions={<Button size="sm" variant="primary" icon={Plus} onClick={() => setCreate(true)}>New goal</Button>} />
      <div className="row wrap between team-toolbar">
        <Segmented size="sm" items={Object.keys(goals)} value={q} onChange={setQ} />
        <div className="team-w-190"><Select options={['All teams', 'Customer Support', 'Engineering', 'Sales']} value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Team" /></div>
      </div>

      <div className="stack">
        {list.map((g) => {
          const avg = Math.round(g.krs.reduce((s, k) => s + k.p, 0) / g.krs.length)
          const isOpen = open[g.id]
          return (
            <Panel key={g.id} pad={false}>
              <button className="team-goal-head" aria-expanded={!!isOpen} onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))}>
                {isOpen ? <ChevronDown size={16} strokeWidth={SW} aria-hidden="true" /> : <ChevronRight size={16} strokeWidth={SW} aria-hidden="true" />}
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="ez-row-title">{g.title}</div>
                  <div className="row xs muted"><Avatar name={g.owner} size={24} />{g.owner} · {g.team} · <span className="ez-mono">{g.krs.length}</span> key results</div>
                </div>
                <div className="team-hide-sm" style={{ width: 140 }}><Progress value={avg} tone={STATUS[g.status][1] === 'acc' ? undefined : STATUS[g.status][1]} /></div>
                <span className="small ez-mono team-pct">{avg}%</span>
                <Chip tone={STATUS[g.status][1]}>{STATUS[g.status][0]}</Chip>
              </button>
              {isOpen && (
                <div className="team-goal-body">
                  {g.krs.map((k) => (
                    <div key={k.t} className="team-kr">
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className="small">{k.t}</div>
                        <div className="xs muted">{k.cur}</div>
                      </div>
                      <div className="team-w-120 team-hide-sm"><Progress value={k.p} /></div>
                      <span className="xs ez-mono team-pct">{k.p}%</span>
                      {(k.status === 'risk' || k.status === 'behind') && <Chip tone={STATUS[k.status][1]}>{STATUS[k.status][0]}</Chip>}
                    </div>
                  ))}
                  <div className="ez-overline team-overline team-linked">Linked work</div>
                  {!g.links.length && <div className="small muted">Nothing linked yet.</div>}
                  {g.links.map(([kind, id, title, st]) => {
                    const Icon = kind === 'card' ? SquareKanban : kind === 'doc' ? FileText : Ticket
                    return (
                      <button key={id + title} className="row small team-linkrow" onClick={() => openLink(kind, id)} title={`Open ${id}`}>
                        <Icon size={16} strokeWidth={SW} aria-hidden="true" />
                        <span className="ez-mono xs muted">{id}</span><span className="grow truncate">{title}</span><span className="xs muted">{st}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </Panel>
          )
        })}
        {list.length === 0 && <Panel pad={false}><Empty icon={Target} title="No goals">No goals for this team in {q}.</Empty></Panel>}
      </div>

      <Modal open={create} onClose={() => setCreate(false)} title="New goal"
        footer={<><Button onClick={() => setCreate(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={() => {
          const g = { id: `g${Date.now()}`, title: form.title.trim(), owner: form.owner, team: form.team, status: 'on', krs: form.kr.trim() ? [{ t: form.kr.trim(), cur: 'Not started', p: 0, status: 'on' }] : [{ t: 'Add a key result', cur: 'Not started', p: 0, status: 'on' }], links: [] }
          setGoals((all) => ({ ...all, [form.quarter]: [...(all[form.quarter] ?? []), g] }))
          setQ(form.quarter); setOpen((o) => ({ ...o, [g.id]: true })); setCreate(false)
          show(`Goal created in ${form.quarter}`)
          setForm({ title: '', owner: 'Rafi Hasan', team: 'Customer Support', kr: '', quarter: 'Q4 2026' })
        }}>Create goal</Button></>}>
        <div className="stack">
          <Field label="Objective"><Input placeholder="What do you want to achieve?" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} /></Field>
          <div className="grid g2">
            <Field label="Owner"><Select value={form.owner} onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))} options={['Rafi Hasan', 'Lena Kraus', 'Sara Ali', 'Arif Sarkar']} /></Field>
            <Field label="Team"><Select value={form.team} onChange={(e) => setForm((f) => ({ ...f, team: e.target.value }))} options={['Customer Support', 'Engineering', 'Sales', 'Whole organization']} /></Field>
          </div>
          <Field label="Key result" hint="Add more after creating. Link cards and requests from the goal."><Input value={form.kr} onChange={(e) => setForm((f) => ({ ...f, kr: e.target.value }))} placeholder="e.g. First reply under 3 min on all shifts" /></Field>
          <Field label="Quarter"><Select value={form.quarter} onChange={(e) => setForm((f) => ({ ...f, quarter: e.target.value }))} options={['Q4 2026', 'Q1 2027']} /></Field>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
