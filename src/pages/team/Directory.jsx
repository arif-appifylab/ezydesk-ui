import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../projects/toast'
import { Search, UserPlus, MessageSquare, CalendarDays, Mail, Settings } from 'lucide-react'
import { PageHeader, Panel, Button, Tag, Avatar, AvatarStack, Tabs, Table, Input, Select, Drawer, Modal, Field, Empty } from '../../components/ui'
import { PEOPLE, SCHEDULE, SHIFT_TYPES, WEEK } from './data'
import { methodLabel } from '../../data/mock'
import { teamsStore } from '../settings/catalog'
import { useStore } from '../settings/toast'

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

export default function Directory() {
  const [tab, setTab] = useState('people')
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('All departments')
  const [shift, setShift] = useState('All shifts')
  const [open, setOpen] = useState(null)
  const [invite, setInvite] = useState(false)
  const [email, setEmail] = useState('')
  const [dm, setDm] = useState('')
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const DMS = { 'Lena Kraus': 'dm-lena', 'Tanvir Ahmed': 'dm-tanvir' }
  const [routing] = useStore(teamsStore)

  const rows = PEOPLE.filter((p) =>
    (!q || `${p.name} ${p.role} ${p.skills.join(' ')}`.toLowerCase().includes(q.toLowerCase())) &&
    (dept === 'All departments' || p.dept === dept) &&
    (shift === 'All shifts' || p.shift === shift)).map((p) => ({ ...p, id: p.name }))
  const p = open && PEOPLE.find((x) => x.name === open)

  return (
    <div>
      <PageHeader title="Directory" subtitle={`${PEOPLE.length} people in Acme Inc. · ${DEPTS.length} departments`}
        actions={<Button size="sm" variant="primary" icon={UserPlus} onClick={() => setInvite(true)}>Invite member</Button>} />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'people', label: 'People' }, { id: 'depts', label: 'Departments and teams' }]} />

      {tab === 'people' ? (
        <div className="ez-table-wrap">
          <div className="ez-table-toolbar">
            <div className="grow team-filter-search"><Input icon={Search} placeholder="Search name, role or skill" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" /></div>
            <div className="team-w-180"><Select options={['All departments', ...DEPTS.map((d) => d.name)]} value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department" /></div>
            <div className="team-w-140"><Select options={['All shifts', 'Morning', 'Evening', 'Night']} value={shift} onChange={(e) => setShift(e.target.value)} aria-label="Usual shift" /></div>
          </div>
          <Table rows={rows} onRowClick={(r) => { setOpen(r.name); setDm('') }} columns={[
            { key: 'name', label: 'Name', render: (r) => (
              <span className="row"><Avatar name={r.name} size={24} presence={r.status} /><span className="truncate">{r.name}</span></span>) },
            { key: 'role', label: 'Role' },
            { key: 'dept', label: 'Department', render: (r) => <span className="muted">{r.dept}</span> },
            { key: 'shift', label: 'Usual shift', render: (r) => <span className="muted">{r.shift}</span> },
            { key: 'tz', label: 'Timezone', render: (r) => <span className="small muted">{r.tz.split(' ')[0]}</span> },
            { key: 'manager', label: 'Manager', render: (r) => <span className="small">{r.manager}</span> },
          ]} />
          {rows.length === 0 && <Empty icon={Search} title="No matches">No people match these filters.</Empty>}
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

      <Drawer open={!!p} onClose={() => setOpen(null)} title="Profile"
        footer={p && <><Button icon={CalendarDays} onClick={() => navigate('/team/schedule')}>View schedule</Button>
          {DMS[p.name]
            ? <Button variant="primary" icon={MessageSquare} onClick={() => navigate(`/messages/${DMS[p.name]}`)}>Message</Button>
            : p.name !== 'Rafi Hasan' && <Button variant="primary" icon={MessageSquare} onClick={() => setDm(`Hi ${p.name.split(' ')[0]}, `)}>Message</Button>}</>}>
        {p && (
          <div className="stack">
            <div className="row team-profile">
              <Avatar name={p.name} size={44} presence={p.status} />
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
            </div>
            <div>
              <div className="small strong team-sub-title">Last 30 days</div>
              <div className="team-stats">
                {STAT_LABELS.map((l, i) => (
                  <div key={l} className="team-stat"><small>{l}</small><b>{STATS[p.name][i]}</b></div>
                ))}
              </div>
              <div className="xs muted team-tl-foot">On time and hours come from the staff tracker.</div>
            </div>
            {dm && (
              <div className="stack sm">
                <div className="small strong">Direct message</div>
                <Input autoFocus value={dm} onChange={(e) => setDm(e.target.value)} aria-label={`Message ${p.name}`} onKeyDown={(e) => { if (e.key === 'Enter' && dm.trim()) { show(`Sent to ${p.name} in Team chat`); setDm('') } }} />
                <div className="xs muted">Enter to send. Opens as a direct message in Team chat.</div>
              </div>
            )}
            <div>
              <div className="small strong team-sub-title">This week</div>
              <div className="team-mini-week">
                {WEEK.map((d) => {
                  const s = SCHEDULE[p.name][d.id]
                  return (
                    <div key={d.id}>
                      <span className="xs muted">{d.short}</span>
                      {s.length ? s.map((x) => <span key={x} className={`team-sw ${SHIFT_TYPES[x].tone}`} title={SHIFT_TYPES[x].name} />) : <span className="xs muted">Off</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={invite} onClose={() => setInvite(false)} title="Invite member"
        footer={<><Button onClick={() => setInvite(false)}>Cancel</Button><Button variant="primary" disabled={!/^\S+@\S+\.\S+$/.test(email)} onClick={() => { setInvite(false); show(`Invite sent to ${email}. Their onboarding checklist starts when they accept.`); setEmail('') }}>Send invite</Button></>}>
        <div className="stack">
          <Field label="Work email"><Input placeholder="name@acme.com" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <div className="grid g2">
            <Field label="Role"><Select options={['Agent', 'Developer', 'Manager', 'Admin', 'Viewer', 'Guest']} /></Field>
            <Field label="Department"><Select options={DEPTS.map((d) => d.name)} /></Field>
          </div>
          <Field label="Onboarding checklist" hint="Starts when they accept the invite."><Select options={['Support agent', 'Developer', 'Sales', 'None']} /></Field>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
