import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, GripVertical, Trash2, Code, Copy, Flame } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Table, Tabs, Switch, Field, Input, Select, Drawer, Progress, ListItem,
} from '../../components/ui'
import { FORMS, FORM_SUBMISSIONS, SCORE_RULES, CONTACTS } from './data'
import { ScoreBar } from './Contacts'
import { contactHref } from './links'
import { useFlash } from './flash'

const copyText = (t) => { try { navigator.clipboard?.writeText(t) } catch { /* clipboard blocked */ } }

/* ---------------- Lead capture forms ---------------- */
const DEFAULT_FIELDS = [
  { id: 'f1', label: 'Full name', type: 'Text', req: true, map: 'Name' },
  { id: 'f2', label: 'Work email', type: 'Email', req: true, map: 'Email' },
  { id: 'f3', label: 'Company', type: 'Text', req: true, map: 'Company' },
  { id: 'f4', label: 'Team size', type: 'Dropdown', req: false, map: 'Seats (custom)' },
  { id: 'f5', label: 'What do you want to see?', type: 'Long text', req: false, map: 'Note' },
]

export function Forms() {
  const [forms, setForms] = useState(FORMS)
  const [open, setOpen] = useState(null)
  const [tab, setTab] = useState('fields')
  const [fields, setFields] = useState(DEFAULT_FIELDS)
  const navigate = useNavigate()
  const [flash, flashNode] = useFlash()
  const f = forms.find((x) => x.id === open)
  const slug = f ? `${f.id}-${f.name.toLowerCase().replace(/\W+/g, '-')}` : ''
  const openSub = (sub) => (CONTACTS.some((c) => c.email === sub.email) ? navigate(contactHref(CONTACTS.find((c) => c.email === sub.email).id)) : navigate(`/crm/contacts?q=${encodeURIComponent(sub.email)}`))
  const columns = [
    { key: 'name', label: 'Form', render: (r) => <div><div className="strong">{r.name}</div><div className="xs muted">{r.where}</div></div> },
    { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'Live' ? 'ok' : undefined}>{r.status}</Chip> },
    { key: 'creates', label: 'On submit', render: (r) => <span className="small">{r.creates}</span> },
    { key: 'product', label: 'Product', render: (r) => <span className="small">{r.product}</span> },
    { key: 'subs', label: 'Submissions (30d)', align: 'right', render: (r) => <span className="ez-mono small">{r.subs}</span> },
    { key: 'conv', label: 'Conversion', align: 'right', render: (r) => <span className="ez-mono small">{r.conv}%</span> },
  ]
  return (
    <>
      <PageHeader title="Forms" subtitle="Lead capture forms for your site. Each submission creates or updates a contact."
        actions={<Button variant="primary" icon={Plus} onClick={() => { const id = 'f' + Date.now(); setForms([...forms, { id, name: 'Untitled form', where: 'Not embedded yet', subs: 0, conv: 0, creates: 'Contact (Lead)', status: 'Draft', product: 'Acme CRM' }]); setFields(DEFAULT_FIELDS.slice(0, 2)); setOpen(id); setTab('fields') }}>New form</Button>} />
      <div className="grid g21">
        <Panel pad={false}><Table columns={columns} rows={forms} onRowClick={(r) => { setOpen(r.id); setTab('fields') }} /></Panel>
        <Panel title="Recent submissions" pad={false}>
          {FORM_SUBMISSIONS.map((s) => (
            <ListItem key={s.id} onClick={() => openSub(s)} lead={<Avatar name={s.name} size={32} />} title={s.name} sub={`${s.form} · ${s.result}`} right={<span className="ez-row__time">{s.when}</span>} />
          ))}
        </Panel>
      </div>

      <Drawer open={!!f} onClose={() => setOpen(null)} title={f?.name}
        footer={f && <><Button onClick={() => { setForms((all) => all.map((x) => (x.id === f.id ? { ...x, status: x.status === 'Live' ? 'Paused' : 'Live' } : x))); flash(f.status === 'Live' ? 'Form paused. The embed shows a closed message.' : 'Form published') }}>{f.status === 'Live' ? 'Pause form' : 'Publish form'}</Button><Button variant="primary" onClick={() => { setOpen(null); flash(`"${f.name}" saved`) }}>Save</Button></>}>
        {f && (
          <>
            <Tabs className="crm-modal-tabs" value={tab} onChange={setTab} items={[{ id: 'fields', label: 'Fields' }, { id: 'submit', label: 'On submit' }, { id: 'embed', label: 'Embed' }]} />
            {tab === 'fields' && (
              <div className="stack sm">
                {fields.map((x) => (
                  <div key={x.id} className="crm-field-row">
                    <GripVertical size={16} strokeWidth={1.8} aria-hidden="true" className="muted" />
                    <div className="grow"><div className="small strong">{x.label}{x.req && <span className="bad" aria-label="required"> *</span>}</div><div className="xs muted">{x.type} · maps to {x.map}</div></div>
                    <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove field" onClick={() => setFields(fields.filter((y) => y.id !== x.id))} />
                  </div>
                ))}
                <div><Button size="sm" icon={Plus} onClick={() => setFields([...fields, { id: 'f' + Date.now(), label: 'Phone', type: 'Phone', req: false, map: 'Phone' }])}>Add field</Button></div>
                <div className="row between" style={{ marginTop: 'var(--space-2)' }}><span className="small">Show consent checkbox (by visitor country)</span><Switch on label="Consent" /></div>
              </div>
            )}
            {tab === 'submit' && (
              <div className="stack">
                <Field label="Contact" hint="Matched by email. Existing contacts are updated, not duplicated."><Select options={['Create or update contact']} /></Field>
                <div className="grid g2">
                  <Field label="Product"><Select options={['Acme CRM', 'Acme Pay']} /></Field>
                  <Field label="Set status"><Select options={['Lead', 'Trial', 'Partner', 'Keep current']} /></Field>
                </div>
                <Field label="Assign owner"><Select options={['Round-robin: Sales', 'Sara Ali', 'Tanvir Ahmed', 'Company owner if known']} /></Field>
                <Field label="Add to sequence"><Select options={['None', 'Trial onboarding', 'Demo follow-up', 'Partner intro']} /></Field>
                <Field label="Also create"><Select options={['Nothing', 'Deal in New business', 'Request', 'Card on a project board']} /></Field>
                <Field label="Lead score"><Select options={['+12 (Submitted a lead form rule)']} /></Field>
                <Field label="After submit"><Select options={['Show booking page: Product demo', 'Show thank-you message', 'Redirect to URL']} /></Field>
              </div>
            )}
            {tab === 'embed' && (
              <div className="stack">
                <div className="small muted">Paste before &lt;/body&gt; on {f.where}.</div>
                <pre className="crm-code">{`<script src="https://acme.ezydesk.com/forms.js"\n  data-form="${slug}" async></script>`}</pre>
                <div className="row"><Button size="sm" icon={Copy} onClick={() => { copyText(`<script src="https://acme.ezydesk.com/forms.js" data-form="${slug}" async></script>`); flash('Embed code copied') }}>Copy code</Button><Button size="sm" icon={Code} onClick={() => { copyText(`https://acme.ezydesk.com/f/${slug}`); flash(`Hosted page link copied: acme.ezydesk.com/f/${slug}`) }}>Hosted page link</Button></div>
              </div>
            )}
          </>
        )}
      </Drawer>
      {flashNode}
    </>
  )
}

/* ---------------- Lead scoring ---------------- */
export function LeadScoring() {
  const [rules, setRules] = useState(SCORE_RULES)
  const [hot, setHot] = useState(60)
  const navigate = useNavigate()
  const [flash, flashNode] = useFlash()
  const addRule = () => setRules((all) => [...all, { id: 'r' + Date.now(), group: 'Engagement', label: 'Opened the Acme Pay pricing page twice in 7 days', pts: 5, on: true, custom: true }])
  const set = (id, k, v) => setRules((all) => all.map((r) => (r.id === id ? { ...r, [k]: v } : r)))
  const scored = CONTACTS.filter((c) => c.score != null).sort((a, b) => b.score - a.score)
  const dist = [['0–19', 214], ['20–39', 388], ['40–59', 162], ['60–79', 47], ['80–100', 12]]
  const max = Math.max(...dist.map((d) => d[1]))

  return (
    <>
      <PageHeader title="Lead scoring" subtitle="Points from fit and activity across chat, email, forms and meetings. Applies to leads and trials."
        actions={<Button variant="primary" onClick={() => flash(`Rules saved. Rescoring ${(823).toLocaleString()} leads and trials, done in about a minute.`)}>Save and rescore</Button>} />
      <div className="grid g21">
        <div className="stack">
          {['Fit', 'Engagement', 'Decay'].map((g) => (
            <Panel key={g} title={g} pad={false}>
              {rules.filter((r) => r.group === g).map((r) => (
                <div key={r.id} className={`crm-rule ${r.on ? '' : 'off'}`}>
                  <Switch on={r.on} onChange={(v) => set(r.id, 'on', v)} label={r.label} />
                  {r.custom ? <input className="vela-input ez-kit-control grow" value={r.label} onChange={(e) => set(r.id, 'label', e.target.value)} aria-label="Rule" /> : <span className="grow small">{r.label}</span>}
                  <input className="vela-input ez-kit-control crm-pts" type="number" value={r.pts} onChange={(e) => set(r.id, 'pts', Number(e.target.value))} aria-label="Points" />
                  <span className="xs muted crm-pts-unit">pts</span>
                </div>
              ))}
            </Panel>
          ))}
          <div><Button icon={Plus} onClick={addRule}>Add rule</Button></div>
        </div>

        <div className="stack">
          <Panel title="When a lead gets hot">
            <div className="stack">
              <Field label="Hot threshold"><div className="row"><input type="range" min={30} max={90} step={5} value={hot} onChange={(e) => setHot(Number(e.target.value))} className="grow crm-range" aria-label="Hot threshold" /><b className="crm-hot-value">{hot}</b></div></Field>
              {[['Notify the owner', true], ['Create a follow-up task for the owner', true], ['Move chat to priority in the inbox', false], ['Add to segment "Hot leads"', true]].map(([l, on]) => (
                <div key={l} className="row between"><span className="small">{l}</span><Switch on={on} label={l} /></div>
              ))}
            </div>
          </Panel>
          <Panel title="Score distribution">
            <div className="stack sm">
              {dist.map(([l, n]) => (
                <div key={l} className="row">
                  <span className="xs muted ez-mono crm-dist-label">{l}</span>
                  <div className="grow"><Progress value={(n / max) * 100} tone={Number(l.split('–')[0]) >= hot ? 'ok' : undefined} /></div>
                  <span className="xs ez-mono crm-dist-n">{n}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Top scored" pad={false}>
            {scored.map((c) => (
              <ListItem key={c.id} onClick={() => navigate(contactHref(c.id))} lead={<Avatar name={c.name} size={24} />} title={<span className="row" style={{ gap: 6 }}>{c.name}{c.score >= hot && <Flame size={14} strokeWidth={1.8} className="warn" aria-label="Hot lead" />}</span>} sub={c.company} right={<ScoreBar score={c.score} />} />
            ))}
          </Panel>
        </div>
      </div>
      {flashNode}
    </>
  )
}
