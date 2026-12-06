// Incident settings, in one drawer opened from Active incidents: roles and custom fields (incident.io), status update
// templates (Statuspage), and what happens when a monitor reports something down or chat spikes (Better Stack, Intercom Fin).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Trash2, Sparkles } from 'lucide-react'
import { Button, Drawer, Tabs, Field, Input, Textarea, Select, Switch, Alert, Chip } from '../../components/ui'
import { useIncidentState, setIncidentSettings, STAGES, SEVERITIES, SEV_LABEL, onCallNow } from '../../data/incidents'
import { useAi, aiSourceLine, AI_SETTINGS_HREF } from '../../data/aiCredits'
import { toast } from '../settings/toast'

const TABS = [{ id: 'roles', label: 'Roles' }, { id: 'fields', label: 'Fields' }, { id: 'templates', label: 'Update templates' }, { id: 'alerts', label: 'Alerts' }]
const PRODUCTS = ['Acme CRM', 'Acme Pay', 'Acme Store']
const uid = (p) => `${p}${Date.now()}`

export default function IncidentSettings({ open, onClose, tab: start = 'roles' }) {
  const [tab, setTab] = useState(start)
  return (
    <Drawer open={open} onClose={onClose} title="Incident settings" footer={<Button onClick={onClose}>Done</Button>}>
      <Tabs value={tab} onChange={setTab} items={TABS} />
      {tab === 'roles' && <Roles />}
      {tab === 'fields' && <Fields />}
      {tab === 'templates' && <Templates />}
      {tab === 'alerts' && <Alerting />}
    </Drawer>
  )
}

/* Roles: every incident can have one person per role. Lead is required. */
function Roles() {
  const { roles } = useIncidentState()
  const set = (fn) => setIncidentSettings('roles', fn)
  const [name, setName] = useState('')
  const add = () => { const n = name.trim(); if (!n) return; set((rs) => [...rs, { id: uid('role'), name: n, desc: '' }]); setName(''); toast(`Role “${n}” added`) }
  return (
    <div className="stack">
      <p className="small muted">Each incident shows these roles in its Details panel. Changes apply to every open incident.</p>
      {roles.map((r) => (
        <div key={r.id} className="inc-set-row">
          <div className="grow stack sm">
            <Input aria-label="Role name" value={r.name} onChange={(e) => set((rs) => rs.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))} />
            <Input aria-label="What this role does" placeholder="What this role does" value={r.desc ?? ''} onChange={(e) => set((rs) => rs.map((x) => (x.id === r.id ? { ...x, desc: e.target.value } : x)))} />
          </div>
          {r.required ? <Chip>Required</Chip>
            : <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove ${r.name}`} onClick={() => set((rs) => rs.filter((x) => x.id !== r.id))} />}
        </div>
      ))}
      <div className="row"><Input placeholder="New role, e.g. Technical lead" aria-label="New role" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} /><Button icon={Plus} disabled={!name.trim()} onClick={add}>Add role</Button></div>
    </div>
  )
}

/* Custom fields: a name and a list of options. */
function Fields() {
  const { fields } = useIncidentState()
  const set = (fn) => setIncidentSettings('fields', fn)
  const add = () => set((fs) => [...fs, { id: uid('f'), name: 'New field', options: ['Option 1', 'Option 2'] }])
  return (
    <div className="stack">
      <p className="small muted">Fields help you sort incidents in History and spot patterns in reviews.</p>
      {fields.map((f) => (
        <div key={f.id} className="inc-set-row">
          <div className="grow stack sm">
            <Input aria-label="Field name" value={f.name} onChange={(e) => set((fs) => fs.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x)))} />
            <Field hint="Options, separated by commas">
              <Input aria-label={`Options for ${f.name}`} value={f.options.join(', ')} onChange={(e) => set((fs) => fs.map((x) => (x.id === f.id ? { ...x, options: e.target.value.split(',').map((o) => o.trim()).filter(Boolean) } : x)))} />
            </Field>
          </div>
          <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove ${f.name}`} onClick={() => set((fs) => fs.filter((x) => x.id !== f.id))} />
        </div>
      ))}
      <div><Button icon={Plus} onClick={add}>Add field</Button></div>
    </div>
  )
}

/* Status update templates, picked in the composer. */
function Templates() {
  const { templates } = useIncidentState()
  const set = (fn) => setIncidentSettings('templates', fn)
  const add = () => set((ts) => [...ts, { id: uid('tp'), stage: 'Investigating', name: 'New template', text: '' }])
  return (
    <div className="stack">
      <p className="small muted">Pick one in the status update composer. <span className="ez-mono">{'{component}'}</span> and <span className="ez-mono">{'{product}'}</span> are filled in from the incident.</p>
      {templates.map((t) => (
        <div key={t.id} className="inc-set-row">
          <div className="grow stack sm">
            <div className="grid g2">
              <Input aria-label="Template name" value={t.name} onChange={(e) => set((ts) => ts.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x)))} />
              <Select aria-label="Stage" options={STAGES} value={t.stage} onChange={(e) => set((ts) => ts.map((x) => (x.id === t.id ? { ...x, stage: e.target.value } : x)))} />
            </div>
            <Textarea rows={2} aria-label={`Text of ${t.name}`} value={t.text} onChange={(e) => set((ts) => ts.map((x) => (x.id === t.id ? { ...x, text: e.target.value } : x)))} />
          </div>
          <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove ${t.name}`} onClick={() => set((ts) => ts.filter((x) => x.id !== t.id))} />
        </div>
      ))}
      <div><Button icon={Plus} onClick={add}>Add template</Button></div>
    </div>
  )
}

/* Monitor down → incident → page → status page, in one chain. Plus spike detection. */
function Alerting() {
  const state = useIncidentState()
  const a = state.alerting
  const [ai] = useAi()
  const [test, setTest] = useState(null)
  const set = (p) => setIncidentSettings('alerting', (x) => ({ ...x, ...p }))
  const spike = (p) => set({ spike: { ...a.spike, ...p } })
  const row = (label, on, onChange, desc) => (
    <div className="inc-chan"><div className="grow inc-chan-text"><div className="small">{label}</div>{desc && <div className="xs muted">{desc}</div>}</div><Switch on={on} onChange={onChange} label={label} /></div>
  )
  const lead = onCallNow(state).primary
  const runTest = () => setTest([
    'UptimeRobot test monitor reported down',
    a.autoDeclare ? `A ${SEV_LABEL[a.sev]} incident would open, lead ${lead}` : 'An alert would show on Active incidents (no incident opened)',
    a.autoDeclare && a.page && `${lead} would be paged by push and SMS${a.voice ? ', then a voice call after 2 minutes' : ''}`,
    a.autoDeclare && a.outage && 'The monitored component would show Major outage',
    a.autoDeclare && a.firstUpdate && 'The "Looking into it" template would post to the status page',
  ].filter(Boolean))
  return (
    <div className="stack">
      <div className="stack sm">
        <div className="ez-section-title">When a monitor reports something down</div>
        <p className="xs muted">Monitors from UptimeRobot, Datadog and Sentry. <Link to="/integrations/connected?app=uptimerobot" className="inc-a">Manage monitors</Link></p>
        {row('Declare an incident automatically', a.autoDeclare, (v) => set({ autoDeclare: v }))}
        {a.autoDeclare && (
          <>
            <Field label="Severity"><select className="vela-input ez-kit-control ez-kit-select select" value={a.sev} onChange={(e) => set({ sev: e.target.value })}>{SEVERITIES.map((s) => <option key={s} value={s}>{SEV_LABEL[s]}</option>)}</select></Field>
            {row('Page on-call', a.page, (v) => set({ page: v }), 'Follows the escalation policy on On-call.')}
            {a.page && row('Call by phone if the push is not acknowledged in 2 minutes', a.voice, (v) => set({ voice: v }))}
            {row('Set the component to Major outage', a.outage, (v) => set({ outage: v }))}
            {row('Post the first status update', a.firstUpdate, (v) => set({ firstUpdate: v }), 'Uses the Investigating template “Looking into it”.')}
          </>
        )}
        <div><Button size="sm" onClick={runTest}>Send test alert</Button></div>
        {test && <Alert tone="info"><b>Test only. Nothing was changed.</b><ol className="inc-steps inc-test">{test.map((t) => <li key={t}>{t}</li>)}</ol></Alert>}
      </div>
      <div className="divider" />
      <div className="stack sm">
        <div className="ez-section-title">Spike detection</div>
        {row('Alert when many conversations mention the same problem', a.spike.on, (v) => spike({ on: v }))}
        {a.spike.on && (
          <>
            <div className="inc-spike">
              <Input type="number" min={3} aria-label="Conversations" value={a.spike.count} onChange={(e) => spike({ count: Math.max(3, parseInt(e.target.value, 10) || 3) })} />
              <span className="small muted">conversations in</span>
              <Input type="number" min={5} aria-label="Minutes" value={a.spike.mins} onChange={(e) => spike({ mins: Math.max(5, parseInt(e.target.value, 10) || 5) })} />
              <span className="small muted">minutes</span>
            </div>
            <Field label="Products">
              <div className="row wrap inc-chips">
                {PRODUCTS.map((p) => (
                  <button key={p} type="button" className="ez-chip-tab inc-chip" aria-pressed={a.spike.products.includes(p)}
                    onClick={() => { const next = a.spike.products.includes(p) ? a.spike.products.filter((x) => x !== p) : [...a.spike.products, p]; if (next.length) spike({ products: next }) }}>{p}</button>
                ))}
              </div>
            </Field>
            <p className="xs muted inc-ailine"><Sparkles strokeWidth={1.8} size={14} aria-hidden="true" /><span>Built-in AI groups conversations by topic, 1 credit per alert. {aiSourceLine(ai)}. <Link to={AI_SETTINGS_HREF} className="inc-a">AI settings</Link></span></p>
          </>
        )}
      </div>
    </div>
  )
}
