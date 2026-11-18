import { useState } from 'react'
import { Plus, GripVertical, Trash2, Copy, Link2, GitBranch, Search } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Table, Field, Input, Select, Switch, Textarea, Drawer, Modal, Segmented, ListItem, Avatar, Toast, cx } from '../../components/ui'
import ViewMenu from '../inbox/ViewMenu'
import { MACROS, PRIORITIES } from './data'

function useToast() {
  const [msg, setMsg] = useState('')
  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2400) }
  return [msg ? <Toast>{msg}</Toast> : null, flash]
}
let nextId = 1

/* ---------------- Forms builder ---------------- */
const FORMS = [
  { id: 'bug', name: 'Bug report', creates: 'Request + card', product: 'Acme CRM', subs: 128, on: ['Client portal', 'Public link'],
    fields: [
      { label: 'Email', type: 'Email', req: true },
      { label: 'Category', type: 'Dropdown', req: true, opts: 'Login, Data, Reports, Other' },
      { label: 'What happened?', type: 'Long text', req: true },
      { label: 'Browser', type: 'Dropdown', req: false, opts: 'Chrome, Safari, Firefox, Edge', cond: 'Shown when Category is Login' },
      { label: 'Screenshot', type: 'File upload', req: false },
    ] },
  { id: 'billing', name: 'Billing question', creates: 'Request', product: 'Acme Pay', subs: 342, on: ['Client portal', 'Chat widget', 'Public link'],
    fields: [
      { label: 'Email', type: 'Email', req: true },
      { label: 'Invoice number', type: 'Short text', req: false },
      { label: 'Topic', type: 'Dropdown', req: true, opts: 'Refund, Invoice, Payout, Plan change' },
      { label: 'Amount', type: 'Number', req: false, cond: 'Shown when Topic is Refund' },
      { label: 'Details', type: 'Long text', req: true },
    ] },
  { id: 'feature', name: 'Feature request', creates: 'Card on Triage', product: 'Acme CRM', subs: 57, on: ['Client portal'],
    fields: [
      { label: 'Email', type: 'Email', req: true },
      { label: 'What would you like?', type: 'Long text', req: true },
      { label: 'How important is it?', type: 'Dropdown', req: false, opts: 'Nice to have, Important, Blocking' },
    ] },
  { id: 'access', name: 'Access request', creates: 'Request', product: 'Acme CRM', subs: 23, on: ['Client portal'], draft: true,
    fields: [
      { label: 'Email', type: 'Email', req: true },
      { label: 'Number of seats', type: 'Number', req: true },
      { label: 'Need SSO?', type: 'Yes / No', req: false },
    ] },
]

export function Forms({ section }) {
  const [sel, setSel] = useState('bug')
  const [forms, setForms] = useState(FORMS)
  const f = forms.find((x) => x.id === sel)
  const setFields = (fields) => setForms((fs) => fs.map((x) => (x.id === sel ? { ...x, fields } : x)))
  const [toast, flash] = useToast()
  const newForm = () => {
    const id = `new${nextId++}`
    setForms((fs) => [...fs, { id, name: 'Untitled form', creates: 'Request', product: 'Acme CRM', subs: 0, on: ['Client portal'], draft: true,
      fields: [{ label: 'Email', type: 'Email', req: true }, { label: 'How can we help?', type: 'Long text', req: true }] }])
    setSel(id)
  }
  const copyLink = () => {
    const url = `https://help.acme.com/forms/${f.id}`
    try { navigator.clipboard?.writeText(url) } catch { /* ignore */ }
    flash(`Link copied · ${url}`)
  }
  const publish = () => {
    setForms((fs) => fs.map((x) => (x.id === sel ? { ...x, draft: false } : x)))
    flash(f.draft ? `"${f.name}" is live` : `"${f.name}" saved`)
  }
  const addCondition = () => {
    const src = f.fields.find((x) => x.type === 'Dropdown' && x.opts)
    const target = f.fields.findIndex((x, i) => i > 0 && !x.cond && x !== src && x.type !== 'Email')
    if (!src || target < 0) return flash('Add a dropdown field first. Conditions show a field based on a dropdown answer.')
    setFields(f.fields.map((x, i) => (i === target ? { ...x, cond: `Shown when ${src.label} is ${src.opts.split(',')[0].trim()}` } : x)))
  }

  return (
    <div className="tickets-page">
      <div className="tickets-viewbar"><ViewMenu section="tickets" page="forms" /></div>
      <PageHeader title="Forms" subtitle={`Each submission creates a ${section.label.toLowerCase().replace(/s$/, '')} or a card with the answers as fields.`}
        actions={<Button variant="primary" icon={Plus} onClick={newForm}>New form</Button>} />
      <div className="tickets-forms">
        <Panel pad={false} title="Forms">
          {forms.map((x) => (
            <ListItem key={x.id} active={x.id === sel} onClick={() => setSel(x.id)}
              title={x.name} sub={`${x.creates} · ${x.subs} submissions`}
              right={x.draft ? <Chip>Draft</Chip> : <Chip tone="ok">Live</Chip>} />
          ))}
        </Panel>

        <Panel title={f.name} actions={<><Button size="sm" variant="ghost" icon={Link2} onClick={copyLink}>Copy link</Button><Button size="sm" onClick={publish}>{f.draft ? 'Publish form' : 'Save form'}</Button></>}>
          <div className="stack sm">
            {f.fields.map((fl, i) => (
              <div key={`${i}-${fl.label}`} className="tickets-field">
                <GripVertical size={16} strokeWidth={1.8} className="tickets-muted-icon" aria-hidden="true" />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row"><span className="ez-row-title">{fl.label}</span>{fl.req && <span className="ez-meta">Required</span>}</div>
                  <div className="ez-meta">{fl.type}{fl.opts ? ` · ${fl.opts}` : ''}</div>
                  {fl.cond && <div className="ez-meta info row" style={{ gap: 4, marginTop: 2 }}><GitBranch size={14} strokeWidth={1.8} aria-hidden="true" />{fl.cond}</div>}
                </div>
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove ${fl.label}`} onClick={() => setFields(f.fields.filter((_, j) => j !== i))} />
              </div>
            ))}
            <div className="row">
              <Button size="sm" icon={Plus} onClick={() => setFields([...f.fields, { label: `Question ${f.fields.length + 1}`, type: 'Short text', req: false }])}>Add field</Button>
              <Button size="sm" variant="ghost" icon={GitBranch} onClick={addCondition}>Add condition</Button>
            </div>
          </div>
        </Panel>

        <Panel title="When submitted">
          <div className="stack">
            <Field label="Creates"><Select options={['Request', 'Request + card', 'Card on Triage']} defaultValue={f.creates} key={`c-${f.id}`} /></Field>
            <Field label="Product"><Select options={['Acme CRM', 'Acme Pay']} defaultValue={f.product} key={`p-${f.id}`} /></Field>
            <Field label="Default priority"><Select options={PRIORITIES} defaultValue="Normal" /></Field>
            <Field label="Assign to"><Select options={['Agent on shift (round-robin)', 'Billing team', 'Rafi Hasan']} /></Field>
            <div className="divider" style={{ margin: '2px 0' }} />
            <div className="row between small"><span>Email the submitter</span><Switch on /></div>
            <div className="row between small"><span>Ask AI to set category</span><Switch on={f.id === 'bug'} key={`ai-${f.id}`} /></div>
            <div className="divider" style={{ margin: '2px 0' }} />
            <div className="ez-overline">Available on</div>
            {['Client portal', 'Chat widget', 'Public link'].map((p) => (
              <div key={p} className="row between small"><span className="muted">{p}</span><Switch on={f.on.includes(p)} key={`${f.id}-${p}`} /></div>
            ))}
          </div>
        </Panel>
      </div>
      {toast}
    </div>
  )
}

/* ---------------- SLA policies ---------------- */
const POLICIES = [
  { id: 'vip', name: 'VIP & urgent', when: 'Contact tag is VIP, or priority is Urgent', hours: 'Calendar hours', active: 31, met: '96%',
    targets: { Urgent: ['15m', '30m', '4h'], High: ['30m', '1h', '8h'], Normal: ['1h', '2h', '1d'], Low: ['2h', '4h', '2d'] } },
  { id: 'pay', name: 'Client – Acme Pay', when: 'Product is Acme Pay and contact tag is Client', hours: 'Business hours', active: 64, met: '91%',
    targets: { Urgent: ['30m', '1h', '8h'], High: ['1h', '2h', '1d'], Normal: ['4h', '8h', '3d'], Low: ['1d', '1d', '5d'] } },
  { id: 'crm', name: 'Client – Acme CRM', when: 'Product is Acme CRM and contact tag is Client or Partner', hours: 'Business hours', active: 88, met: '93%',
    targets: { Urgent: ['30m', '1h', '8h'], High: ['1h', '4h', '2d'], Normal: ['4h', '8h', '3d'], Low: ['1d', '1d', '5d'] } },
  { id: 'trial', name: 'Trial & visitors', when: 'Contact tag is Trial user or Visitor / Lead', hours: 'Business hours', active: 40, met: '88%',
    targets: { Urgent: ['1h', '2h', '1d'], High: ['4h', '8h', '2d'], Normal: ['8h', '1d', '5d'], Low: ['1d', '2d', '7d'] } },
]

export function Sla({ section }) {
  const [sel, setSel] = useState('pay')
  const [policies, setPolicies] = useState(POLICIES)
  const p = policies.find((x) => x.id === sel)
  const newPolicy = () => {
    const id = `np${nextId++}`
    setPolicies((ps) => [...ps, { id, name: 'New policy', when: 'Set conditions: product, tag, priority or channel', hours: 'Business hours', active: 0, met: '—',
      targets: Object.fromEntries(PRIORITIES.map((pr) => [pr, ['4h', '8h', '3d']])) }])
    setSel(id)
  }
  return (
    <div className="tickets-page">
      <div className="tickets-viewbar"><ViewMenu section="tickets" page="sla" /></div>
      <PageHeader title="SLA policies" subtitle="Checked top to bottom. The first policy that matches a request applies."
        actions={<Button variant="primary" icon={Plus} onClick={newPolicy}>New policy</Button>} />
      <Panel pad={false}>
        <Table rows={policies} onRowClick={(r) => setSel(r.id)} columns={[
          { key: 'n', label: '#', width: 34, render: (r) => <span className="ez-mono muted">{policies.indexOf(r) + 1}</span> },
          { key: 'name', label: 'Policy', render: (r) => <div><span className={cx('ez-row-title', r.id === sel && 'tickets-acc')}>{r.name}</span><div className="ez-meta">{r.when}</div></div> },
          { key: 'hours', label: 'Hours', render: (r) => <span className="small muted">{r.hours}</span> },
          { key: 'active', label: 'Open requests', align: 'right', render: (r) => <span className="ez-mono">{r.active}</span> },
          { key: 'met', label: 'Met (30 days)', align: 'right', render: (r) => <span className={cx('ez-mono', r.met === '—' ? 'muted' : parseInt(r.met) >= 90 ? 'ok' : 'warn')}>{r.met}</span> },
        ]} />
      </Panel>

      <div className="grid g21" style={{ marginTop: 24 }}>
        <Panel title={`Targets · ${p.name}`} pad={false}>
          <Table rows={PRIORITIES.map((pr) => ({ id: pr, pr }))} columns={[
            { key: 'pr', label: 'Priority' },
            { key: 'fr', label: 'First reply', render: (r) => <Input defaultValue={p.targets[r.pr][0]} key={`${p.id}-${r.pr}-0`} className="tickets-target ez-mono" aria-label={`${r.pr} first reply`} /> },
            { key: 'nr', label: 'Next reply', render: (r) => <Input defaultValue={p.targets[r.pr][1]} key={`${p.id}-${r.pr}-1`} className="tickets-target ez-mono" aria-label={`${r.pr} next reply`} /> },
            { key: 'rs', label: 'Resolution', render: (r) => <Input defaultValue={p.targets[r.pr][2]} key={`${p.id}-${r.pr}-2`} className="tickets-target ez-mono" aria-label={`${r.pr} resolution`} /> },
          ]} />
        </Panel>
        <div className="stack">
          <Panel title="Timers">
            <div className="stack">
              <Field label="Count"><HoursSeg initial={p.hours} key={p.id} /></Field>
              <div className="row between small"><span>Pause while pending customer</span><Switch on /></div>
              <div className="row between small"><span>Pause when no shift is covering</span><Switch on={p.id !== 'vip'} key={`s-${p.id}`} /></div>
              <Field label="Warn before breach"><Select options={['At 75% of target', 'At 80% of target', 'At 90% of target']} defaultValue="At 80% of target" /></Field>
            </div>
          </Panel>
          <Panel title="Escalation">
            <ol className="tickets-steps">
              <li><b>Pre-breach</b><span className="muted"> · notify assignee</span></li>
              <li><b>On breach</b><span className="muted"> · notify Support lead on shift, move to SLA breached</span></li>
              <li><b>30m after breach</b><span className="muted"> · reassign to next agent on shift</span></li>
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Macros ---------------- */
export function Macros({ section }) {
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('all')
  const [edit, setEdit] = useState(null)
  const [creating, setCreating] = useState(false)
  const [macros, setMacros] = useState(MACROS)
  const [toast, flash] = useToast()
  const blank = { name: '', actions: ['Status → Pending customer'], body: '', owner: 'Shared', category: 'General' }
  const [draft, setDraft] = useState(blank)
  const save = () => {
    setMacros((ms) => ms.map((m) => (m.id === edit.id ? { ...m, ...draft, updated: 'Just now' } : m)))
    flash(`Macro "${draft.name || edit.name}" saved`); setEdit(null)
  }
  const create = () => {
    setMacros((ms) => [{ ...draft, id: `macro-new-${nextId++}`, name: draft.name.trim(), used: 0, updated: 'Just now' }, ...ms])
    flash(`Macro "${draft.name.trim()}" created`); setCreating(false)
  }
  const duplicate = () => {
    setMacros((ms) => [{ ...edit, ...draft, id: `macro-new-${nextId++}`, name: `${draft.name || edit.name} (copy)`, used: 0, updated: 'Just now' }, ...ms])
    flash('Macro duplicated'); setEdit(null)
  }
  const rows = macros.filter((m) => (scope === 'all' || (scope === 'mine' ? m.owner !== 'Shared' : m.owner === 'Shared')) && m.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="tickets-page">
      <div className="tickets-viewbar"><ViewMenu section="tickets" page="macros" /></div>
      <PageHeader title="Macros" subtitle="One click to reply and update a request. Use from the request view or in bulk."
        actions={<Button variant="primary" icon={Plus} onClick={() => { setDraft(blank); setCreating(true) }}>New macro</Button>} />
      <Panel pad={false} className="tickets-list">
        <div className="ez-table-toolbar tickets-toolbar">
          <div className="tickets-search"><Input icon={Search} placeholder="Search macros" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search macros" /></div>
          <Segmented size="sm" items={[{ id: 'all', label: 'All' }, { id: 'shared', label: 'Shared' }, { id: 'mine', label: 'Personal' }]} value={scope} onChange={setScope} />
        </div>
        <Table rows={rows} onRowClick={(m) => { setDraft({ name: m.name, actions: m.actions, body: m.body, owner: m.owner, category: m.category }); setEdit(m) }} columns={[
          { key: 'name', label: 'Macro', render: (m) => <div><span className="ez-row-title">{m.name}</span><div className="ez-meta tickets-macro-sub">{m.actions.join(' · ')}</div></div> },
          { key: 'category', label: 'Category', render: (m) => <span className="muted">{m.category}</span> },
          { key: 'owner', label: 'Available to', render: (m) => m.owner === 'Shared' ? <span className="small muted">Everyone</span> : m.owner === 'Support team' ? <span className="small muted">Support team</span> : <div className="row"><Avatar name={m.owner} size={24} /><span>Only me</span></div> },
          { key: 'used', label: 'Used (30 days)', align: 'right', render: (m) => <span className="ez-mono">{m.used}</span> },
          { key: 'updated', label: 'Updated', render: (m) => <span className="small muted">{m.updated}</span> },
        ]} />
      </Panel>

      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit?.name}
        footer={<><Button variant="ghost" icon={Copy} onClick={duplicate}>Duplicate</Button><span className="grow" /><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" onClick={save}>Save macro</Button></>}>
        {edit && <MacroForm m={draft} onChange={setDraft} />}
      </Drawer>
      <Modal open={creating} onClose={() => setCreating(false)} title="New macro" width={560}
        footer={<><Button onClick={() => setCreating(false)}>Cancel</Button><Button variant="primary" disabled={!draft.name.trim()} onClick={create}>Create macro</Button></>}>
        {creating && <MacroForm m={draft} onChange={setDraft} />}
      </Modal>
      {toast}
    </div>
  )
}

function HoursSeg({ initial }) {
  const [v, setV] = useState(initial)
  return <Segmented items={['Business hours', 'Calendar hours']} value={v} onChange={setV} />
}

const NEXT_ACTIONS = ['Add tag: follow-up', 'Priority → High', 'Assign to: Billing team', 'Status → Resolved', 'Internal note: escalation template']

function MacroForm({ m, onChange }) {
  const actions = m.actions
  const set = (patch) => onChange({ ...m, ...patch })
  const setActions = (a) => set({ actions: a })
  return (
    <div className="stack">
      <Field label="Name"><Input value={m.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Refund issued" /></Field>
      <div className="grid g2">
        <Field label="Category"><Select options={['General', 'Billing', 'Bug', 'Account']} value={m.category} onChange={(e) => set({ category: e.target.value })} /></Field>
        <Field label="Available to"><Select options={['Everyone', 'Support team', 'Only me']} value={m.owner === 'Shared' ? 'Everyone' : m.owner === 'Support team' ? 'Support team' : 'Only me'}
          onChange={(e) => set({ owner: e.target.value === 'Everyone' ? 'Shared' : e.target.value === 'Only me' ? 'Rafi Hasan' : 'Support team' })} /></Field>
      </div>
      <Field label="Actions">
        <div className="stack sm">
          {actions.map((a, i) => (
            <div key={`${i}-${a}`} className="tickets-field"><span className="grow">{a}</span>
              <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove action" onClick={() => setActions(actions.filter((_, j) => j !== i))} /></div>
          ))}
          <div><Button size="sm" icon={Plus} onClick={() => setActions([...actions, NEXT_ACTIONS.find((a) => !actions.includes(a)) ?? 'Add tag: follow-up'])}>Add action</Button></div>
        </div>
      </Field>
      <Field label="Reply text" hint="Placeholders: {{contact.first_name}}, {{request.id}}, {{agent.name}}"><Textarea value={m.body} onChange={(e) => set({ body: e.target.value })} rows={5} /></Field>
    </div>
  )
}
