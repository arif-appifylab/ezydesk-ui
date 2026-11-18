import { useState } from 'react'
import { useToast } from '../projects/toast'
import { Plus } from 'lucide-react'
import { PageHeader, Panel, Button, Avatar, Tabs, ListItem, Progress, Checkbox, Modal, Field, Select, Input, Table } from '../../components/ui'

const INITIAL = [
  {
    id: 'nadia', name: 'Nadia Islam', role: 'Support agent · Night shift', start: 'Started Mon 16 Nov', buddy: 'Mina Roy', template: 'Support agent',
    phases: [
      { name: 'Before day 1', items: [['Create EzyDesk account and role', 'Arif Sarkar', true], ['Add to Night shift and #night-shift', 'Rafi Hasan', true], ['Laptop and staff tracker installed', 'IT', true]] },
      { name: 'Week 1', items: [['Read the Support handbook (Team Docs)', 'Nadia Islam', true], ['Shadow Mina on 3 night shifts', 'Mina Roy', false], ['Learn macros: Payout ETA, Refund policy', 'Nadia Islam', false], ['First 10 chats with review', 'Mina Roy', false]] },
      { name: 'First month', items: [['Acme CRM product training', 'Lena Kraus', false], ['Handle Acme CRM chats solo on Night', 'Nadia Islam', false], ['30-day check-in', 'Rafi Hasan', false]] },
    ],
  },
  {
    id: 'leo', name: 'Leo Martin', role: 'Developer · Web App', start: 'Starts Tue 1 Dec', buddy: 'Kai Chen', template: 'Developer',
    phases: [
      { name: 'Before day 1', items: [['Create EzyDesk account and role', 'Arif Sarkar', true], ['GitHub access to web-app repo', 'Kai Chen', false], ['Laptop and staff tracker installed', 'IT', false]] },
      { name: 'Week 1', items: [['Local setup and first PR', 'Leo Martin', false], ['Join on-call rotation as shadow', 'Kai Chen', false]] },
    ],
  },
]

const TEMPLATES = [
  { id: 't1', name: 'Support agent', steps: 10, used: 4, owner: 'Rafi Hasan' },
  { id: 't2', name: 'Developer', steps: 8, used: 3, owner: 'Arif Sarkar' },
  { id: 't3', name: 'Sales', steps: 7, used: 1, owner: 'Sara Ali' },
]

export default function Onboarding() {
  const [PEOPLE, setPeople] = useState(INITIAL)
  const [form, setForm] = useState({ name: '', template: 'Support agent', start: '2026-12-01', buddy: 'Mina Roy' })
  const [toast, show] = useToast()
  const [tab, setTab] = useState('active')
  const [sel, setSel] = useState('nadia')
  const [done, setDone] = useState(() => Object.fromEntries(INITIAL.flatMap((p) => p.phases.flatMap((ph) => ph.items.map((it) => [`${p.id}:${it[0]}`, it[2]])))))
  const [open, setOpen] = useState(false)
  const pct = (p) => {
    const all = p.phases.flatMap((ph) => ph.items)
    return [all.filter((it) => done[`${p.id}:${it[0]}`]).length, all.length]
  }
  const p = PEOPLE.find((x) => x.id === sel)
  const [d, t] = pct(p)

  return (
    <div>
      <PageHeader title="Onboarding" subtitle="Checklists for new team members"
        actions={<Button size="sm" variant="primary" icon={Plus} onClick={() => setOpen(true)}>Start onboarding</Button>} />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'active', label: 'In progress' }, { id: 'templates', label: 'Templates' }]} />

      {tab === 'active' ? (
        <div className="team-split">
          <Panel pad={false}>
            {PEOPLE.map((x) => {
              const [a, b] = pct(x)
              return (
                <ListItem key={x.id} active={x.id === sel} onClick={() => setSel(x.id)} lead={<Avatar name={x.name} size={32} />}
                  title={x.name} sub={`${x.role} · ${x.start}`} right={<span className="ez-row__time">{a}/{b}</span>} />
              )
            })}
          </Panel>
          <Panel title={<span className="row">{p.name}<span className="ez-meta">{p.template} checklist</span></span>}
            actions={<span className="ez-meta">Buddy: {p.buddy}</span>}>
            <div className="row team-progress-row">
              <div className="grow"><Progress value={(d / t) * 100} /></div><span className="small"><span className="ez-mono">{d}/{t}</span> done</span>
            </div>
            <div className="stack">
              {p.phases.map((ph) => (
                <div key={ph.name}>
                  <div className="ez-overline team-overline">{ph.name}</div>
                  {ph.items.map(([label, who]) => {
                    const k = `${p.id}:${label}`
                    return (
                      <div key={k} className="team-check">
                        <Checkbox key={k} checked={done[k]} label={label} onChange={(v) => setDone((s) => ({ ...s, [k]: v }))} />
                        <span className={`grow small ${done[k] ? 'team-strike' : ''}`}>{label}</span>
                        <span className="row xs muted"><Avatar name={who} size={24} />{who}</span>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : (
        <Panel pad={false}>
          <Table rows={TEMPLATES} columns={[
            { key: 'name', label: 'Template', render: (r) => <span className="ez-row-title">{r.name}</span> },
            { key: 'steps', label: 'Steps', align: 'right', render: (r) => <span className="ez-mono xs muted">{r.steps}</span> },
            { key: 'used', label: 'Used', align: 'right', render: (r) => <span className="xs muted"><span className="ez-mono">{r.used}</span> times</span> },
            { key: 'owner', label: 'Owner' },
            { key: 'x', label: '', align: 'right', render: (r) => <Button size="sm" variant="ghost" onClick={() => show(`Editing "${r.name}" changes new onboardings only. Active checklists keep their steps.`)}>Edit</Button> },
          ]} />
        </Panel>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Start onboarding"
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={!form.name.trim()} onClick={() => {
          const id = `n${Date.now()}`
          const d = new Date(`${form.start}T00:00:00`)
          const name = form.name.includes('@') ? form.name.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : form.name.trim()
          setPeople((a) => [...a, { id, name, role: `${form.template === 'Support agent' ? 'Support agent' : form.template === 'Developer' ? 'Developer' : 'Sales'}`, start: `Starts ${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`, buddy: form.buddy, template: form.template,
            phases: [{ name: 'Before day 1', items: [['Create EzyDesk account and role', 'Arif Sarkar', false], ['Laptop and staff tracker installed', 'IT', false]] }, { name: 'Week 1', items: [[`Meet your buddy, ${form.buddy}`, form.buddy, false], ['Read the Support handbook (Team Docs)', name, false]] }] }])
          setSel(id); setOpen(false); setTab('active')
          show(`Onboarding started for ${name}. Tasks show up in each assignee's My work.`)
        }}>Start onboarding</Button></>}>
        <div className="stack">
          <Field label="New member"><Input placeholder="Name or email" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></Field>
          <div className="grid g2">
            <Field label="Checklist"><Select value={form.template} onChange={(e) => setForm((f) => ({ ...f, template: e.target.value }))} options={TEMPLATES.map((x) => x.name)} /></Field>
            <Field label="Start date"><Input type="date" value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))} /></Field>
          </div>
          <Field label="Buddy"><Select value={form.buddy} onChange={(e) => setForm((f) => ({ ...f, buddy: e.target.value }))} options={['Mina Roy', 'Tanvir Ahmed', 'Kai Chen', 'Sara Ali']} /></Field>
          <div className="xs muted">Tasks show up in each assignee's My work.</div>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
