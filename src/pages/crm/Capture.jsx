import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Trash2, Code, Copy, Flame, ArrowUp, ArrowDown, MoreHorizontal, Pencil, FileText } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Table, Tabs, Switch, Field, Input, Select, Drawer, Modal, Confirm, Progress, ListItem, Empty, Menu, MenuItem, MenuSep,
} from '../../components/ui'
import { useContacts } from '../../data/crm'
import { toast, toastUndo } from '../settings/toast'
import { FORM_SUBMISSIONS, SCORE_DIST, DEFAULT_FIELDS, FIELD_TYPES, FIELD_MAPS } from './data'
import { use, formsStore, sequencesStore, scoringStore, templatesStore, patchIn, hotCount, scoreParts } from './store'
import { contactHref } from './links'
import { ScoreBar, NotFound, OWNERS } from './parts'

const copyText = (t) => { try { navigator.clipboard?.writeText(t) } catch { /* clipboard blocked */ } }
const CREATES = { 'Deal in New business': 'deal', Request: 'request', 'Card on a project board': 'card' }
/** The "On submit" column, written from the form's settings. */
const createsLabel = (f) => [`Contact (${f.on.status})`, CREATES[f.on.also], f.on.sequence !== 'None' && 'sequence'].filter(Boolean).join(' + ')

/* ---------------- Lead capture forms ---------------- */
export function Forms() {
  const forms = use(formsStore)
  const seqs = use(sequencesStore)
  const contacts = useContacts()
  const [params, setParams] = useSearchParams()
  const open = params.get('id')
  const setOpen = (id) => setParams(id ? { id } : {}, { replace: true })
  const [tab, setTab] = useState('fields')
  const [editField, setEditField] = useState(null)
  const [del, setDel] = useState(null)
  const navigate = useNavigate()
  const templates = use(templatesStore)
  const f = forms.find((x) => x.id === open)
  const patch = (p) => patchIn(formsStore, f.id, p)
  const setOn = (k) => (e) => patch((x) => ({ on: { ...x.on, [k]: e.target.value } }))
  const slug = f ? `${f.id}-${f.name.toLowerCase().replace(/\W+/g, '-')}` : ''
  const openSub = (sub) => navigate(contactHref(sub.email))
  const create = () => {
    const id = 'f' + Date.now()
    formsStore.set((all) => [...all, { id, name: 'Untitled form', where: 'Not embedded yet', subs: 0, conv: 0, status: 'Draft', consent: true, spam: true, doubleOptIn: false, fields: DEFAULT_FIELDS.slice(0, 2),
      on: { product: 'Acme CRM', status: 'Lead', owner: 'Round-robin: Sales', sequence: 'None', also: 'Nothing', after: 'Show thank-you message' } }])
    setOpen(id); setTab('fields')
  }
  const setFields = (fn) => patch((x) => ({ fields: fn(x.fields) }))
  const removeField = (x) => { const before = f.fields; setFields((all) => all.filter((y) => y.id !== x.id)); toastUndo(`Field "${x.label}" removed`, () => patchIn(formsStore, f.id, { fields: before })) }
  const moveField = (i, by) => setFields((all) => { const next = [...all]; const [x] = next.splice(i, 1); next.splice(i + by, 0, x); return next })
  const hasEmail = f?.fields.some((x) => x.map === 'Email')
  const publish = () => {
    if (f.status !== 'Live' && !hasEmail) { setTab('fields'); return toast('Add an email field first. Submissions are matched to contacts by email.') }
    patch({ status: f.status === 'Live' ? 'Paused' : 'Live' })
    toast(f.status === 'Live' ? 'Form paused. The embed shows a closed message.' : `"${f.name}" is live`)
  }
  const columns = [
    { key: 'name', label: 'Form', render: (r) => <span className="strong">{r.name}</span> },
    { key: 'where', label: 'Embedded on', render: (r) => <span className="small muted">{r.where}</span> },
    { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'Live' ? 'ok' : undefined}>{r.status}</Chip> },
    { key: 'creates', label: 'On submit', render: (r) => <span className="small">{createsLabel(r)}</span> },
    { key: 'subs', label: 'Submissions (30d)', align: 'right', render: (r) => <span className="ez-mono small">{r.subs}</span> },
    { key: 'conv', label: 'Conversion', align: 'right', render: (r) => <span className="ez-mono small">{r.conv}%</span> },
  ]
  // Only submissions whose contact exists are listed (a deleted contact drops out).
  const subs = FORM_SUBMISSIONS.filter((s) => contacts.some((c) => c.email === s.email))
  return (
    <>
      <PageHeader title="Forms" subtitle="Lead capture forms for your site. Each submission creates or updates a contact."
        actions={<Button variant="primary" icon={Plus} onClick={create}>Create form</Button>} />
      {open && !f ? <NotFound what="Form" all="forms" onBack={() => setOpen(null)} /> : (
        <div className="grid g21 crm-stack-md">
          <Panel pad={false}>{forms.length ? <Table columns={columns} rows={forms} onRowClick={(r) => { setOpen(r.id); setTab('fields') }} />
            : <Empty icon={FileText} title="No forms yet" action={<Button icon={Plus} onClick={create}>Create form</Button>}>A form on your site turns visitors into contacts.</Empty>}</Panel>
          <Panel title="Recent submissions" pad={false}>
            {subs.length === 0 && <div className="small muted crm-list-none">No submissions yet.</div>}
            {subs.map((s) => (
              <ListItem key={s.id} onClick={() => openSub(s)} lead={<Avatar name={s.name} size={32} />} title={s.name} sub={`${s.form} · ${s.result}`} right={<span className="ez-row__time">{s.when}</span>} />
            ))}
          </Panel>
        </div>
      )}

      <Drawer open={!!f} onClose={() => setOpen(null)} title={f?.name}
        footer={f && <><Button variant="ghost" icon={Trash2} className="crm-foot-left" onClick={() => setDel(f)}>Delete form</Button><Button variant="primary" onClick={publish}>{f.status === 'Live' ? 'Pause form' : 'Publish form'}</Button></>}>
        {f && (
          <>
            <Tabs variant="chip" className="crm-modal-tabs" value={tab} onChange={setTab} items={[{ id: 'fields', label: 'Fields' }, { id: 'submit', label: 'On submit' }, { id: 'embed', label: 'Embed' }]} />
            {tab === 'fields' && (
              <div className="stack sm">
                <Field label="Form name"><Input value={f.name} onChange={(e) => patch({ name: e.target.value })} /></Field>
                {f.fields.length === 0 && <div className="small muted">No fields yet. Add at least an email field.</div>}
                {f.fields.map((x, i) => (
                  <div key={x.id} className="crm-field-row">
                    <div className="grow"><div className="small strong">{x.label}{x.req && <span className="bad" aria-label="required"> *</span>}</div><div className="xs muted">{x.type} · maps to {x.map}</div></div>
                    <Menu align="right" width={170} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${x.label}`} />}>
                      <MenuItem icon={Pencil} onClick={() => setEditField(x)}>Edit field</MenuItem>
                      <MenuItem icon={ArrowUp} disabled={i === 0} onClick={() => moveField(i, -1)}>Move up</MenuItem>
                      <MenuItem icon={ArrowDown} disabled={i === f.fields.length - 1} onClick={() => moveField(i, 1)}>Move down</MenuItem>
                      <MenuSep />
                      <MenuItem icon={Trash2} danger onClick={() => removeField(x)}>Remove field</MenuItem>
                    </Menu>
                  </div>
                ))}
                <div><Button size="sm" icon={Plus} onClick={() => setEditField({ id: null, label: '', type: 'Text', req: false, map: 'Note' })}>Add field</Button></div>
                <div className="row between crm-pad-t"><span className="small">Show a marketing consent checkbox</span><Switch on={f.consent} onChange={(v) => patch({ consent: v })} label="Consent" /></div>
                <div className="row between crm-top">
                  <div><div className="small">Block spam submissions</div><div className="xs muted">Invisible reCAPTCHA. Only suspicious visitors see a challenge.</div></div>
                  <Switch on={!!f.spam} onChange={(v) => patch({ spam: v })} label="Block spam submissions" />
                </div>
                <div className="xs muted">Changes save as you make them. Live forms update on the site within a minute.</div>
              </div>
            )}
            {tab === 'submit' && (
              <div className="stack">
                <div className="small muted">Matched by email: an existing contact is updated, otherwise a contact is created.</div>
                <div className="grid g2">
                  <Field label="Product"><Select options={['Acme CRM', 'Acme Pay', 'Acme Store', 'Both']} value={f.on.product} onChange={setOn('product')} /></Field>
                  <Field label="Set status"><Select options={['Lead', 'Trial', 'Partner', 'Keep current']} value={f.on.status} onChange={setOn('status')} /></Field>
                </div>
                <Field label="Assign owner"><Select options={['Round-robin: Sales', ...OWNERS, 'Company owner if known']} value={f.on.owner} onChange={setOn('owner')} /></Field>
                <Field label="Add to sequence" hint={f.on.sequence !== 'None' ? <button type="button" className="crm-link" onClick={() => { const s = seqs.find((x) => x.name === f.on.sequence); if (s) navigate(`/crm/sequences?id=${s.id}`) }}>Open sequence</button> : undefined}>
                  <Select options={['None', ...seqs.map((s) => s.name)]} value={f.on.sequence} onChange={setOn('sequence')} />
                </Field>
                <Field label="Also create"><Select options={['Nothing', ...Object.keys(CREATES)]} value={f.on.also} onChange={setOn('also')} /></Field>
                <Field label="After submit"><Select options={['Show thank-you message', 'Show booking page: Product demo', 'Show booking page: Support call', 'Redirect to URL']} value={f.on.after} onChange={setOn('after')} /></Field>
                <div className="divider" />
                <div className="row between crm-top">
                  <div><div className="small">Ask new subscribers to confirm by email</div><div className="xs muted">Double opt-in. Email consent is only set once they click the link in the email.</div></div>
                  <Switch on={!!f.doubleOptIn} onChange={(v) => patch({ doubleOptIn: v })} label="Double opt-in" />
                </div>
                {f.doubleOptIn && (
                  <Field label="Confirmation email" hint="Sent right after the form is submitted. Unconfirmed sign-ups get no marketing email.">
                    <Select options={['Confirm your subscription (default)', ...templates.map((t) => t.name)]} value={f.optInEmail ?? 'Confirm your subscription (default)'} onChange={(e) => patch({ optInEmail: e.target.value })} />
                  </Field>
                )}
                <div className="xs muted">Each submission also adds the points of the “Submitted a lead form” rule in Lead scoring.</div>
              </div>
            )}
            {tab === 'embed' && (
              <div className="stack">
                <Field label="Embedded on"><Input value={f.where} onChange={(e) => patch({ where: e.target.value })} /></Field>
                <div className="small muted">Paste before &lt;/body&gt; on that page.</div>
                <pre className="crm-code">{`<script src="https://acme.ezydesk.com/forms.js"\n  data-form="${slug}" async></script>`}</pre>
                <div className="row"><Button size="sm" icon={Copy} onClick={() => { copyText(`<script src="https://acme.ezydesk.com/forms.js" data-form="${slug}" async></script>`); toast('Embed code copied') }}>Copy embed code</Button><Button size="sm" icon={Code} onClick={() => { copyText(`https://acme.ezydesk.com/f/${slug}`); toast(`Hosted page link copied: acme.ezydesk.com/f/${slug}`) }}>Copy hosted link</Button></div>
              </div>
            )}
          </>
        )}
      </Drawer>

      {editField && <FieldModal field={editField} onClose={() => setEditField(null)}
        onSave={(x) => { setFields((all) => (x.id && all.some((y) => y.id === x.id) ? all.map((y) => (y.id === x.id ? x : y)) : [...all, { ...x, id: 'fl' + Date.now() }])); setEditField(null) }} />}
      <Confirm open={!!del} title="Delete form?" confirmLabel="Delete form" danger onClose={() => setDel(null)}
        onConfirm={() => { formsStore.set((all) => all.filter((x) => x.id !== del.id)); setOpen(null); toast(`Form "${del.name}" deleted`) }}>
        “{del?.name}” stops working wherever it is embedded. Contacts it created stay.
      </Confirm>
    </>
  )
}

function FieldModal({ field, onClose, onSave }) {
  const [f, setF] = useState(field)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }))
  return (
    <Modal open onClose={onClose} title={field.id ? 'Edit field' : 'Add field'} width={460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!f.label.trim()} onClick={() => onSave({ ...f, label: f.label.trim() })}>{field.id ? 'Save field' : 'Add field'}</Button></>}>
      <div className="stack">
        <Field label="Label"><Input value={f.label} onChange={set('label')} placeholder="e.g. Phone number" /></Field>
        <div className="grid g2">
          <Field label="Type"><Select options={FIELD_TYPES} value={f.type} onChange={set('type')} /></Field>
          <Field label="Saves to contact field"><Select options={FIELD_MAPS} value={f.map} onChange={set('map')} /></Field>
        </div>
        <div className="row between"><span className="small">Required</span><Switch on={f.req} onChange={set('req')} label="Required" /></div>
      </div>
    </Modal>
  )
}

/* ---------------- Lead scoring ---------------- */
// HubSpot: separate fit and engagement scores, combined into the lead score; decay only lowers engagement.
const GROUP_NOTE = { Fit: 'Who they are · fit score', Engagement: 'What they do · engagement score', Decay: 'Lowers the engagement score only' }
export function LeadScoring() {
  const { rules, hot, actions } = use(scoringStore)
  const contacts = useContacts()
  const navigate = useNavigate()
  const setS = (p) => scoringStore.set((s) => ({ ...s, ...p }))
  const addRule = () => setS({ rules: [...rules, { id: 'r' + Date.now(), group: 'Engagement', label: '', pts: 5, on: true, custom: true }] })
  const set = (id, k, v) => setS({ rules: rules.map((r) => (r.id === id ? { ...r, [k]: v } : r)) })
  const removeRule = (r) => {
    const before = rules
    setS({ rules: rules.filter((x) => x.id !== r.id) })
    toastUndo(`Rule "${r.label || 'Custom rule'}" removed`, () => setS({ rules: before }))
  }
  const scored = contacts.filter((c) => c.score != null).sort((a, b) => b.score - a.score)
  const max = Math.max(...SCORE_DIST.map((d) => d[1]))
  const total = SCORE_DIST.reduce((a, d) => a + d[1], 0)

  return (
    <>
      <PageHeader title="Lead scoring" subtitle={`Points from fit and activity across chat, email, forms and meetings. Applies to the ${total.toLocaleString('en-US')} leads and trials.`} />
      <div className="grid g21 crm-stack-md">
        <div className="stack">
          {['Fit', 'Engagement', 'Decay'].map((g) => (
            <Panel key={g} title={g} pad={false} actions={<span className="xs muted">{GROUP_NOTE[g]}</span>}>
              {rules.filter((r) => r.group === g).map((r) => (
                <div key={r.id} className={`crm-rule ${r.on ? '' : 'off'}`}>
                  <Switch on={r.on} onChange={(v) => set(r.id, 'on', v)} label={r.label || 'Custom rule'} />
                  {r.custom ? <Input className="grow" value={r.label} onChange={(e) => set(r.id, 'label', e.target.value)} placeholder="Describe the rule" aria-label="Rule" /> : <span className="grow small">{r.label}</span>}
                  <span className="crm-rule-pts">
                    <input className="vela-input ez-kit-control crm-pts" type="number" value={r.pts} onChange={(e) => set(r.id, 'pts', Number(e.target.value))} aria-label="Points" />
                    <span className="xs muted crm-pts-unit">pts</span>
                    {r.custom && <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove rule" onClick={() => removeRule(r)} />}
                  </span>
                </div>
              ))}
            </Panel>
          ))}
          <div><Button icon={Plus} onClick={addRule}>Add rule</Button></div>
          <div className="xs muted">Rules save as you change them. Scores are worked out again overnight. Lead score = fit + engagement, between 0 and 100.</div>
        </div>

        <div className="stack">
          <Panel title="When a lead gets hot">
            <div className="stack">
              <Field label="Hot threshold" hint={`${hotCount(hot)} leads and trials are at ${hot} or above. The “Hot leads” segment uses this threshold.`}>
                <div className="row"><input type="range" min={30} max={90} step={5} value={hot} onChange={(e) => setS({ hot: Number(e.target.value) })} className="grow crm-range" aria-label="Hot threshold" /><b className="crm-hot-value">{hot}</b></div>
              </Field>
              {actions.map((a) => (
                <div key={a.id} className="row between"><span className="small">{a.label}</span><Switch on={a.on} label={a.label} onChange={(v) => setS({ actions: actions.map((x) => (x.id === a.id ? { ...x, on: v } : x)) })} /></div>
              ))}
            </div>
          </Panel>
          <Panel title="Score distribution">
            <div className="stack sm">
              {SCORE_DIST.map(([l, cnt]) => (
                <div key={l} className="row">
                  <span className="xs muted ez-mono crm-dist-label">{l}</span>
                  <div className="grow"><Progress value={(cnt / max) * 100} tone={Number(l.split('–')[0]) >= hot ? 'ok' : undefined} /></div>
                  <span className="xs ez-mono crm-dist-n">{cnt}</span>
                </div>
              ))}
              <div className="xs muted">{total.toLocaleString('en-US')} leads and trials in all.</div>
            </div>
          </Panel>
          <Panel title="Top scored" pad={false}>
            {scored.map((c) => (
              <ListItem key={c.id} onClick={() => navigate(contactHref(c.id))} lead={<Avatar name={c.name} size={24} />} title={<span className="row crm-gap-sm">{c.name}{c.score >= hot && <Flame size={14} strokeWidth={1.8} className="warn" aria-label="Hot lead" />}</span>} sub={(() => { const p = scoreParts(c); return `Fit ${p.fit} · Engagement ${p.eng}` })()} right={<ScoreBar score={c.score} />} />
            ))}
          </Panel>
        </div>
      </div>
    </>
  )
}

