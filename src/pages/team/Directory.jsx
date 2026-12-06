import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, UserPlus, MessageSquare, CalendarDays, Mail, Settings } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Tag, Avatar, AvatarStack, Tabs, Table, Input, Select, Drawer, Modal, Field, Empty } from '../../components/ui'
import { PEOPLE, WEEK, shiftTypes, weekStart, addDays, isoOf } from './data'
import { ME, methodLabel } from '../../data/mock'
import { DEMO } from '../../data/clock'
import { useShifts, usePresence } from '../../data/workspace'
import { teamsStore } from '../settings/catalog'
import { toast, useStore } from '../settings/toast'
import { useLeave, useSwaps, onLeave, upcomingLeave, leaveLabel, gridFor, startOnboarding, templatesStore, onboardHref } from './store'

// Auto stats for the last 30 days (cards, tickets, chat from EzyDesk; attendance and hours from the staff tracker).
const STATS = {
  'Rafi Hasan': [4, 61, 388, '96%', '98%', '162h'], 'Lena Kraus': [23, 9, 0, '—', '100%', '158h'],
  'Tanvir Ahmed': [2, 48, 341, '94%', '95%', '160h'], 'Mina Roy': [1, 37, 212, '92%', '100%', '161h'],
  'Arif Sarkar': [6, 4, 12, '—', '100%', '170h'], 'Kai Chen': [19, 6, 0, '—', '90%', '164h'],
  'Sara Ali': [3, 2, 74, '97%', '93%', '152h'], 'Omar Faruk': [0, 41, 296, '93%', '97%', '158h'],
  'Jay Das': [1, 35, 270, '92%', '91%', '155h'], 'Nadia Islam': [0, 0, 6, '—', '50%', '9h'],
  'Leila Noor': [0, 38, 22, '95%', '100%', '160h'], 'Joel Martin': [0, 54, 31, '94%', '98%', '158h'], 'Ines Duarte': [0, 29, 14, '96%', '96%', '156h'],
}
const STAT_LABELS = ['Cards resolved', 'Tickets solved', 'Chats handled', 'CSAT', 'On time', 'Tracker hours']

const DEPTS = [
  { name: 'Customer Support', lead: 'Rafi Hasan', teams: ['Morning shift', 'Evening shift', 'Night shift'] },
  { name: 'Engineering', lead: 'Arif Sarkar', teams: ['Web App', 'Mobile App', 'On-call'] },
  { name: 'Sales', lead: 'Sara Ali', teams: ['Acme CRM sales', 'Acme Pay sales'] },
  { name: 'Finance', lead: 'Leila Noor', teams: ['Finance', 'Billing', 'Payouts'] },
  { name: 'Management', lead: 'Arif Sarkar', teams: ['Leadership'] },
]
const EMPTY_INVITE = { email: '', access: 'Agent', dept: 'Customer Support', checklist: 'Support agent' }
const nameFromEmail = (email) => email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export default function Directory() {
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('people')
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('All departments')
  const [shift, setShift] = useState('All shifts')
  const [open, setOpen] = useState(null)
  const [invite, setInvite] = useState(false)
  const [form, setForm] = useState(EMPTY_INVITE)
  const navigate = useNavigate()
  const [routing] = useStore(teamsStore)
  const [templates] = useStore(templatesStore)
  const [myStatus] = usePresence()
  const leave = useLeave()
  const swaps = useSwaps()
  const types = shiftTypes(useShifts())
  const grid = gridFor(0, swaps)
  const statusOf = (p) => (onLeave(p.name, DEMO.dateKey, leave) ? 'offline' : p.name === ME.name ? myStatus : p.status)

  // ?member=<full name> (profile menu, Settings › Members, mentions): open that profile.
  useEffect(() => {
    const m = params.get('member')
    if (m && PEOPLE.some((p) => p.name === m)) { setTab('people'); setOpen(m) }
  }, [params])
  const close = () => { setOpen(null); if (params.get('member')) setParams({}, { replace: true }) }

  const rows = PEOPLE.filter((p) =>
    (!q || `${p.name} ${p.role} ${p.skills.join(' ')}`.toLowerCase().includes(q.toLowerCase())) &&
    (dept === 'All departments' || p.dept === dept) &&
    (shift === 'All shifts' || p.shift === shift)).map((p) => ({ ...p, id: p.name }))
  const p = open && PEOPLE.find((x) => x.name === open)
  const away = p && onLeave(p.name, DEMO.dateKey, leave)
  const nextLeave = p && upcomingLeave(p.name, leave)[0]
  const clear = () => { setQ(''); setDept('All departments'); setShift('All shifts') }

  const sendInvite = () => {
    setInvite(false)
    const name = nameFromEmail(form.email)
    if (form.checklist === 'None') toast(`Invite sent to ${form.email}`)
    else {
      const o = startOnboarding({ name, template: form.checklist, start: '2026-12-01', buddy: templates.find((t) => t.name === form.checklist)?.owner ?? ME.name, role: `${form.checklist} · ${form.dept} · ${form.access} access` })
      toast(`Invite sent to ${form.email}. Their ${form.checklist} checklist is in Onboarding.`, { label: 'Open onboarding', onClick: () => navigate(onboardHref(o.id)) })
    }
    setForm(EMPTY_INVITE)
  }

  return (
    <div>
      <PageHeader title="Directory" subtitle={`${PEOPLE.length} people in Acme Inc. · ${DEPTS.length} departments`}
        actions={<Button size="sm" variant="primary" icon={UserPlus} onClick={() => setInvite(true)}>Invite member</Button>} />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'people', label: 'People' }, { id: 'depts', label: 'Departments and teams' }]} />

      {tab === 'people' ? (
        <div className="ez-table-wrap">
          <div className="ez-table-toolbar">
            <div className="grow team-filter-search"><Input icon={Search} placeholder="Search name, job title or skill" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" /></div>
            <div className="team-w-180"><Select options={['All departments', ...DEPTS.map((d) => d.name)]} value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department" /></div>
            <div className="team-w-140"><Select options={['All shifts', 'Morning', 'Evening', 'Night']} value={shift} onChange={(e) => setShift(e.target.value)} aria-label="Usual shift" /></div>
          </div>
          {rows.length === 0
            ? <Empty icon={Search} title="No matches" action={<Button onClick={clear}>Clear filters</Button>}>No people match this search and these filters.</Empty>
            : (
              <Table rows={rows} onRowClick={(r) => setOpen(r.name)} columns={[
                { key: 'name', label: 'Name', render: (r) => (
                  <span className="row"><Avatar name={r.name} size={24} presence={statusOf(r)} /><span className="truncate">{r.name}</span>{onLeave(r.name, DEMO.dateKey, leave) && <Chip tone="info">On leave</Chip>}</span>) },
                { key: 'role', label: 'Job title' },
                { key: 'dept', label: 'Department', render: (r) => <span className="muted">{r.dept}</span> },
                { key: 'shift', label: 'Usual shift', render: (r) => <span className="muted">{r.shift}</span> },
                { key: 'tz', label: 'Timezone', render: (r) => <span className="small muted">{r.tz.split(' ')[0]}</span> },
                { key: 'manager', label: 'Manager', render: (r) => <span className="small">{r.manager}</span> },
              ]} />
            )}
        </div>
      ) : (
        <div className="stack">
        <div className="grid g2">
          {DEPTS.map((d) => {
            const members = PEOPLE.filter((x) => x.dept === d.name)
            return (
              <Panel key={d.name} title={d.name} actions={<span className="ez-meta"><span className="ez-mono">{members.length}</span> people</span>}>
                <dl className="ez-facts">
                  <dt>Lead</dt><dd>{d.lead}</dd>
                  <dt>Members</dt><dd className="team-dd-end"><AvatarStack names={members.map((m) => m.name)} size={24} /></dd>
                </dl>
                <div className="row wrap team-linked">{d.teams.map((t) => <Tag key={t}>{t}</Tag>)}</div>
              </Panel>
            )
          })}
        </div>
        <Panel title="Routing teams" pad={false} actions={<Button size="sm" variant="ghost" icon={Settings} onClick={() => navigate('/settings/members?tab=teams')}>Manage teams</Button>}>
          <Table rows={routing} columns={[
            { key: 'name', label: 'Team', render: (t) => <span className="truncate"><span className="ez-row-title">{t.name}</span> <span className="ez-meta">{t.desc}</span></span> },
            { key: 'members', label: 'Members', width: 180, render: (t) => <AvatarStack names={t.members} size={24} /> },
            { key: 'method', label: 'Gets new work by', width: 150, render: (t) => <span className="small muted">{methodLabel(t.method)}</span> },
          ]} />
        </Panel>
        </div>
      )}

      <Drawer open={!!p} onClose={close} title="Profile"
        footer={p && <><Button icon={CalendarDays} onClick={() => navigate(`/team/schedule?member=${encodeURIComponent(p.name)}`)}>View schedule</Button>
          {p.name !== ME.name && <Button variant="primary" icon={MessageSquare} onClick={() => navigate(`/messages/chat?dm=${encodeURIComponent(p.name)}`)}>Message</Button>}</>}>
        {p && (
          <div className="stack">
            <div className="row team-profile">
              <Avatar name={p.name} size={44} presence={statusOf(p)} />
              <div className="truncate">
                <h3 className="ez-section-title">{p.name}</h3>
                <div className="muted small">{p.role} · {p.dept}</div>
                <div className="row xs muted team-profile-mail"><Mail size={14} strokeWidth={1.8} aria-hidden="true" />{p.email}</div>
              </div>
            </div>
            <div className="team-kv">
              <span>Teams</span><span className="row wrap">{p.teams.map((t) => <Tag key={t}>{t}</Tag>)}</span>
              <span>Manager</span><span>{p.manager}</span>
              <span>Timezone</span><span>{p.tz}</span>
              <span>Joined</span><span>{p.since}</span>
              <span>Skills</span><span className="row wrap">{p.skills.map((s) => <Tag key={s}>{s}</Tag>)}</span>
              {nextLeave && <><span>Leave</span><span className="row wrap">{leaveLabel(nextLeave)}<Chip tone={nextLeave.status === 'approved' ? 'info' : 'warn'}>{away ? 'On leave now' : nextLeave.status === 'approved' ? 'Approved' : 'Requested'}</Chip></span></>}
            </div>
            <div>
              <div className="small strong team-sub-title">Last 30 days</div>
              <div className="team-stats">
                {STAT_LABELS.map((l, i) => (
                  <div key={l} className="team-stat"><small>{l}</small><b>{STATS[p.name]?.[i] ?? '—'}</b></div>
                ))}
              </div>
              <div className="xs muted team-tl-foot">On time and hours come from the staff tracker.</div>
            </div>
            <div>
              <div className="small strong team-sub-title">This week</div>
              <div className="team-mini-week">
                {WEEK.map((d) => {
                  const s = grid[p.name]?.[d.id] ?? []
                  const off = onLeave(p.name, isoOf(addDays(weekStart(0), d.id)), leave)
                  return (
                    <div key={d.id}>
                      <span className="xs muted">{d.short}</span>
                      {off ? <span className="xs muted">Leave</span>
                        : s.length ? s.map((x) => <span key={x} className={`team-sw ${types[x]?.tone}`} title={types[x]?.name} />) : <span className="xs muted">Off</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={invite} onClose={() => setInvite(false)} title="Invite member"
        footer={<><Button onClick={() => setInvite(false)}>Cancel</Button><Button variant="primary" disabled={!/^\S+@\S+\.\S+$/.test(form.email)} onClick={sendInvite}>Send invite</Button></>}>
        <div className="stack">
          <Field label="Work email"><Input placeholder="name@acme.com" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></Field>
          <div className="grid g2">
            <Field label="Access role" hint="What they can do in EzyDesk."><Select options={['Agent', 'Developer', 'Manager', 'Admin', 'Viewer', 'Guest']} value={form.access} onChange={(e) => setForm((f) => ({ ...f, access: e.target.value }))} /></Field>
            <Field label="Department"><Select options={DEPTS.map((d) => d.name)} value={form.dept} onChange={(e) => setForm((f) => ({ ...f, dept: e.target.value }))} /></Field>
          </div>
          <Field label="Onboarding checklist" hint={form.checklist === 'None' ? 'No checklist is created.' : 'Created in Team › Onboarding when you send the invite.'}>
            <Select options={[...templates.map((t) => t.name), 'None']} value={form.checklist} onChange={(e) => setForm((f) => ({ ...f, checklist: e.target.value }))} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
