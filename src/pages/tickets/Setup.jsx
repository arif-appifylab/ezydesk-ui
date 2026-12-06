import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Trash2, Copy, Link2, GitBranch, Search, ArrowUp, ArrowDown, Pencil, MoreHorizontal, FileText, Zap, CalendarClock, X } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Table, Field, Input, Select, Switch, Textarea, Drawer, Segmented, ListItem, Avatar, Menu, MenuItem, Confirm, Empty, cx, rowKeys } from '../../components/ui'
import ViewMenu from '../inbox/ViewMenu'
import { PRODUCTS } from '../../data/mock'
import { createStore, useStore, toast, toastUndo } from '../settings/toast'
import { PRIORITIES, STATUSES, AGENTS, CATEGORIES, policyOf, isOpenRequest } from './data'
import { useRequests } from './store'
import { useMacros, addMacro, patchMacro, removeMacro, restoreMacro, getMacros } from './macros'
import { useForms, setForms, FIELD_TYPES, FORM_GROUPS, APPROVERS, optsOf } from './forms'
import { slaStore, newPolicyFields, CALENDAR, RESOLUTION_METRICS, UPDATE_EVERY, DAYS, scheduleName } from './sla'
import { useAi, aiSourceLine, AI_SETTINGS_HREF } from '../../data/aiCredits'

let nextId = 1
const SAVED_HINT = 'Changes save automatically.'
const move = (list, i, d) => { const next = [...list]; const j = i + d; if (j < 0 || j >= next.length) return list; [next[i], next[j]] = [next[j], next[i]]; return next }

/* ---------------- Forms builder ---------------- */
// The forms live in a shared store (./forms.js) so the client portal offers them in "New request".
// Only the selected form is local to this page (kept at module level so it survives page changes).
const formSel = createStore('bug')

export function Forms({ section }) {
  const forms = useForms()
  const [sel, setSelId] = useStore(formSel)
  const [ai] = useAi()
  const setState = (fn) => { const next = fn({ forms, sel }); setForms(next.forms); setSelId(next.sel) }
  const [editing, setEditing] = useState(null) // index of the field being edited
  const [del, setDel] = useState(false)
  const f = forms.find((x) => x.id === sel) ?? forms[0]
  const setSel = (id) => { setSelId(id); setEditing(null) }
  const patchForm = (patch) => setForms((fs) => fs.map((x) => (x.id === f.id ? { ...x, ...patch } : x)))
  const setFields = (fields) => patchForm({ fields })
  const patchField = (i, patch) => setFields(f.fields.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const newForm = () => {
    const id = `new${nextId++}`
    setState((s) => ({ sel: id, forms: [...s.forms, { id, name: 'Untitled form', group: FORM_GROUPS[2], desc: '', creates: 'Request', product: 'Acme CRM', category: 'General', subs: 0, on: ['Client portal'], draft: true, priority: 'Normal', assign: 'Agent on shift (round robin)', email: true, ai: false, approval: { on: false, by: APPROVERS[0] },
      fields: [{ label: 'Email', type: 'Email', req: true }, { label: 'How can we help?', type: 'Long text', req: true }] }] }))
    setEditing(null)
  }
  const copyLink = () => {
    const url = `https://help.acme.com/forms/${f.id}`
    try { navigator.clipboard?.writeText(url) } catch { /* ignore */ }
    toast(`Link copied · ${url}`)
  }
  const publish = () => { patchForm({ draft: !f.draft }); toast(f.draft ? `"${f.name}" is live` : `"${f.name}" is a draft again. New submissions are closed.`) }
  const removeField = (i) => {
    const before = f.fields
    setFields(f.fields.filter((_, j) => j !== i)); setEditing(null)
    toastUndo(`Field "${before[i].label}" removed`, () => setForms((fs) => fs.map((x) => (x.id === f.id ? { ...x, fields: before } : x))))
  }
  const addField = () => { setFields([...f.fields, { label: `Question ${f.fields.length + 1}`, type: 'Short text', req: false }]); setEditing(f.fields.length) }
  const deleteForm = () => {
    setState((s) => { const rest = s.forms.filter((x) => x.id !== f.id); return { forms: rest, sel: rest[0]?.id } })
    toast(`Form "${f.name}" deleted`)
  }

  return (
    <div className="tickets-page">
      <PageHeader title={<ViewMenu section="tickets" page="forms" />} subtitle={`Each submission creates a ${section.label.toLowerCase().replace(/s$/, '')} or a card with the answers as fields. ${SAVED_HINT}`}
        actions={<Button variant="primary" icon={Plus} onClick={newForm}>New form</Button>} />
      {!f ? (
        <Panel><Empty icon={FileText} title="No forms yet" action={<Button size="sm" icon={Plus} onClick={newForm}>New form</Button>}>Create a form to collect requests from the portal, the chat widget or a public link.</Empty></Panel>
      ) : (
        <div className="tickets-forms">
          <Panel pad={false} title="Forms">
            {forms.map((x) => (
              <ListItem key={x.id} active={x.id === f.id} onClick={() => setSel(x.id)}
                title={x.name} sub={`${x.creates} · ${x.subs} submissions`}
                right={x.draft ? <Chip>Draft</Chip> : <Chip tone="ok">Live</Chip>} />
            ))}
          </Panel>

          <Panel title="Fields" actions={<>
            <Button size="sm" variant="ghost" icon={Link2} onClick={copyLink} disabled={f.draft} title={f.draft ? 'Publish the form to get a link' : undefined}>Copy link</Button>
            <Button size="sm" onClick={publish}>{f.draft ? 'Publish form' : 'Unpublish form'}</Button>
            <Menu align="right" trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More form actions" />}>
              <MenuItem icon={Trash2} danger onClick={() => setDel(true)}>Delete form</MenuItem>
            </Menu>
          </>}>
            <div className="stack sm">
              <Field label="Form name"><Input value={f.name} onChange={(e) => patchForm({ name: e.target.value })} /></Field>
              <div className="grid g2">
                <Field label="Group in the portal" hint="Clients pick a request type from these groups."><Select options={FORM_GROUPS} value={f.group ?? FORM_GROUPS[2]} onChange={(e) => patchForm({ group: e.target.value })} /></Field>
                <Field label="Description for clients"><Input value={f.desc ?? ''} onChange={(e) => patchForm({ desc: e.target.value })} placeholder="One line under the form name" /></Field>
              </div>
              {f.fields.map((fl, i) => {
                const sources = f.fields.filter((x, j) => j < i && x.type === 'Dropdown' && optsOf(x).length)
                const src = fl.cond && f.fields.find((x) => x.label === fl.cond.field)
                return (
                  <div key={i} className="tickets-field-wrap">
                    <div className="tickets-field">
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className="row"><span className="ez-row-title truncate">{fl.label || 'Untitled field'}</span>{fl.req && <span className="ez-meta">Required</span>}</div>
                        <div className="ez-meta">{fl.type}{fl.type === 'Dropdown' && fl.opts ? ` · ${fl.opts}` : ''}</div>
                        {fl.cond && src && <div className="ez-meta info row" style={{ gap: 4, marginTop: 2 }}><GitBranch size={14} strokeWidth={1.8} aria-hidden="true" />Shown when {fl.cond.field} is {fl.cond.is}</div>}
                      </div>
                      <Button size="sm" variant="ghost" iconOnly icon={ArrowUp} aria-label={`Move ${fl.label} up`} disabled={i === 0} onClick={() => { setFields(move(f.fields, i, -1)); setEditing(null) }} />
                      <Button size="sm" variant="ghost" iconOnly icon={ArrowDown} aria-label={`Move ${fl.label} down`} disabled={i === f.fields.length - 1} onClick={() => { setFields(move(f.fields, i, 1)); setEditing(null) }} />
                      <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Edit ${fl.label}`} aria-expanded={editing === i} onClick={() => setEditing(editing === i ? null : i)} />
                      <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove ${fl.label}`} onClick={() => removeField(i)} />
                    </div>
                    {editing === i && (
                      <div className="tickets-field-edit stack sm">
                        <div className="grid g2">
                          <Field label="Label"><Input value={fl.label} onChange={(e) => patchField(i, { label: e.target.value })} autoFocus /></Field>
                          <Field label="Type"><Select options={FIELD_TYPES} value={fl.type} onChange={(e) => patchField(i, { type: e.target.value })} /></Field>
                        </div>
                        {fl.type === 'Dropdown' && <Field label="Options" hint="Separate with commas"><Input value={fl.opts ?? ''} onChange={(e) => patchField(i, { opts: e.target.value })} placeholder="Option 1, Option 2" /></Field>}
                        <div className="row between small"><span>Required</span><Switch on={!!fl.req} onChange={(v) => patchField(i, { req: v })} label="Required" /></div>
                        {sources.length > 0 && (
                          <div className="grid g2">
                            <Field label="Show only when"><Select options={['Always shown', ...sources.map((x) => x.label)]} value={fl.cond?.field ?? 'Always shown'}
                              onChange={(e) => { const s = sources.find((x) => x.label === e.target.value); patchField(i, { cond: s ? { field: s.label, is: optsOf(s)[0] } : undefined }) }} /></Field>
                            {fl.cond && src && <Field label="Is"><Select options={optsOf(src)} value={fl.cond.is} onChange={(e) => patchField(i, { cond: { ...fl.cond, is: e.target.value } })} /></Field>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
              {f.fields.length === 0 && <div className="ez-meta">This form has no fields yet.</div>}
              <div><Button size="sm" icon={Plus} onClick={addField}>Add field</Button></div>
            </div>
          </Panel>

          <Panel title="When submitted">
            <div className="stack">
              <Field label="Creates"><Select options={['Request', 'Request + card', 'Card on Triage']} value={f.creates} onChange={(e) => patchForm({ creates: e.target.value })} /></Field>
              <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={f.product} onChange={(e) => patchForm({ product: e.target.value })} /></Field>
              <Field label="Category"><Select options={[...new Set([...CATEGORIES, f.category ?? 'General'])]} value={f.category ?? 'General'} onChange={(e) => patchForm({ category: e.target.value })} /></Field>
              <Field label="Default priority"><Select options={PRIORITIES} value={f.priority} onChange={(e) => patchForm({ priority: e.target.value })} /></Field>
              <Field label="Assign to"><Select options={['Agent on shift (round robin)', 'Finance team', 'Rafi Hasan']} value={f.assign} onChange={(e) => patchForm({ assign: e.target.value })} /></Field>
              <div className="divider" style={{ margin: '2px 0' }} />
              <div className="row between small"><span>Email the submitter</span><Switch on={f.email} onChange={(v) => patchForm({ email: v })} label="Email the submitter" /></div>
              <div className="row between small"><span>Needs approval</span><Switch on={!!f.approval?.on} onChange={(v) => patchForm({ approval: { by: APPROVERS[0], ...f.approval, on: v } })} label="Needs approval" /></div>
              {f.approval?.on && <Field label="Approver" hint="Work starts once the approver says yes. The client sees “Waiting for approval”."><Select options={APPROVERS} value={f.approval.by} onChange={(e) => patchForm({ approval: { ...f.approval, by: e.target.value } })} /></Field>}
              <div className="row between small"><span>Ask AI to set category</span><Switch on={f.ai} onChange={(v) => patchForm({ ai: v })} label="Ask AI to set category" /></div>
              {f.ai && <div className="ez-meta tickets-ai-hint">One AI credit per submission. <Link to={AI_SETTINGS_HREF}>{aiSourceLine(ai)}</Link></div>}
              <div className="divider" style={{ margin: '2px 0' }} />
              <div className="ez-overline">Available on</div>
              {['Client portal', 'Chat widget', 'Public link'].map((p) => (
                <div key={p} className="row between small"><span className="muted">{p}</span>
                  <Switch on={f.on.includes(p)} label={p} onChange={(v) => patchForm({ on: v ? [...f.on, p] : f.on.filter((x) => x !== p) })} /></div>
              ))}
            </div>
          </Panel>
        </div>
      )}
      <Confirm open={del} onClose={() => setDel(false)} onConfirm={deleteForm} title="Delete form?" confirmLabel="Delete form" danger>
        "{f?.name}" and its link stop working. Requests it already created are kept.
      </Confirm>
    </div>
  )
}

/* ---------------- SLA policies ---------------- */
// Policies and schedules live in ./sla.js (the request view reads them too).

export function Sla() {
  const [{ policies, sel, schedules }, setState] = useStore(slaStore)
  const requests = useRequests()
  const [params] = useSearchParams()
  const [del, setDel] = useState(false)
  const [sched, setSched] = useState(null) // schedule id open in the drawer
  // Deep link: /tickets/sla?policy=<policy name> selects that policy.
  const wanted = params.get('policy')
  useEffect(() => {
    if (!wanted) return
    const hit = slaStore.get().policies.find((x) => [x.name, x.key].some((n) => n?.toLowerCase() === wanted.toLowerCase()))
    if (hit) setState((s) => ({ ...s, sel: hit.id })); else toast(`SLA policy "${wanted}" was not found`)
  }, [wanted]) // eslint-disable-line react-hooks/exhaustive-deps
  const p = policies.find((x) => x.id === sel) ?? policies[0]
  const setSel = (id) => setState((s) => ({ ...s, sel: id }))
  const patch = (fields) => setState((s) => ({ ...s, policies: s.policies.map((x) => (x.id === p.id ? { ...x, ...fields } : x)) }))
  const setTarget = (pr, i, v) => patch({ targets: { ...p.targets, [pr]: p.targets[pr].map((t, j) => (j === i ? v : t)) } })
  const open = requests.filter(isOpenRequest)
  const countFor = (x) => (x.key ? open.filter((r) => policyOf(r) === x.key).length : 0)
  const newPolicy = () => {
    const id = `np${nextId++}`
    setState((s) => ({ ...s, sel: id, policies: [...s.policies, { id, ...newPolicyFields() }] }))
  }
  const reorder = (i, d) => setState((s) => ({ ...s, policies: move(s.policies, i, d) }))
  const remove = () => {
    setState((s) => { const rest = s.policies.filter((x) => x.id !== p.id); return { ...s, policies: rest, sel: rest[0]?.id } })
    toast(`Policy "${p.name}" deleted`)
  }

  return (
    <div className="tickets-page">
      <PageHeader title={<ViewMenu section="tickets" page="sla" />} subtitle={`Checked top to bottom. The first policy that matches a request applies. ${SAVED_HINT}`}
        actions={<Button variant="primary" icon={Plus} onClick={newPolicy}>New policy</Button>} />
      <div className="ez-table-wrap">
        <div className="ez-table-scroll">
          <table className="ez-table">
            <thead><tr><th style={{ width: 34 }}>#</th><th>Policy</th><th>Hours</th><th className="ez-num">Open requests</th><th className="ez-num">Met (30 days)</th><th style={{ width: 80 }}><span className="tickets-sr">Order</span></th></tr></thead>
            <tbody>
              {policies.map((r, i) => (
                <tr key={r.id} className="clickable" aria-selected={r.id === p?.id} onClick={() => setSel(r.id)} {...rowKeys(() => setSel(r.id))}>
                  <td><span className="ez-mono muted">{i + 1}</span></td>
                  <td><div><span className="ez-row-title">{r.name}</span><div className="ez-meta">{r.when}</div></div></td>
                  <td><span className="small muted">{scheduleName(r.schedule, { schedules })}</span></td>
                  <td className="ez-num">{countFor(r)}</td>
                  <td className="ez-num"><span className={cx(r.met === '—' ? 'muted' : parseInt(r.met) >= 90 ? 'ok' : 'warn')}>{r.met}</span></td>
                  <td><div className="row" style={{ gap: 0, justifyContent: 'flex-end' }}>
                    <Button size="sm" variant="ghost" iconOnly icon={ArrowUp} aria-label={`Move ${r.name} up`} disabled={i === 0} onClick={(e) => { e.stopPropagation(); reorder(i, -1) }} />
                    <Button size="sm" variant="ghost" iconOnly icon={ArrowDown} aria-label={`Move ${r.name} down`} disabled={i === policies.length - 1} onClick={(e) => { e.stopPropagation(); reorder(i, 1) }} />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ez-table-footer"><span className="ez-meta"><span className="ez-mono">{open.length}</span> open requests in total</span></div>
      </div>

      {p && (
        <div className="grid g21" style={{ marginTop: 24 }}>
          <div className="stack">
            <Panel title="Policy" actions={<Button size="sm" variant="ghost" icon={Trash2} disabled={policies.length < 2} onClick={() => setDel(true)}>Delete policy</Button>}>
              <div className="stack">
                <Field label="Name"><Input value={p.name} onChange={(e) => patch({ name: e.target.value })} /></Field>
                <Field label="Applies when"><Input value={p.when} onChange={(e) => patch({ when: e.target.value })} /></Field>
              </div>
            </Panel>
            <Panel title="Targets" pad={false}>
              <Table rows={PRIORITIES.map((pr) => ({ id: pr, pr }))} columns={[
                { key: 'pr', label: 'Priority' },
                ...['First reply', 'Next reply', 'Resolution'].map((label, i) => ({ key: label, label, render: (r) => <Input value={p.targets[r.pr][i]} onChange={(e) => setTarget(r.pr, i, e.target.value)} className="tickets-target ez-mono" aria-label={`${r.pr} ${label.toLowerCase()}`} /> })),
              ]} />
            </Panel>
          </div>
          <div className="stack">
            <Panel title="Timers">
              <div className="stack">
                <Field label="Hours" hint={<button type="button" className="tickets-linkbtn" onClick={() => setSched(schedules[0]?.id ?? null)}>Manage schedules and holidays</button>}>
                  <select className="vela-input ez-kit-control ez-kit-select" value={p.schedule} onChange={(e) => patch({ schedule: e.target.value })}>
                    <option value={CALENDAR}>{CALENDAR}</option>
                    {schedules.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                </Field>
                <Field label="Measure resolution as" hint="Requester wait time pauses while pending the customer. Agent work time counts only Open and In progress."><Select options={RESOLUTION_METRICS} value={p.metric} onChange={(e) => patch({ metric: e.target.value })} /></Field>
                <Field label="Periodic update" hint="While a request is open, the customer hears from an agent at least this often."><Select options={UPDATE_EVERY} value={p.update} onChange={(e) => patch({ update: e.target.value })} /></Field>
                <div className="ez-meta" style={{ whiteSpace: 'normal' }}>Next reply starts only when the customer writes again after an agent’s reply.</div>
                <div className="row between small"><span>Pause while pending customer</span><Switch on={p.pausePending} onChange={(v) => patch({ pausePending: v })} label="Pause while pending customer" /></div>
                <div className="row between small"><span>Pause when no shift is covering</span><Switch on={p.pauseShift} onChange={(v) => patch({ pauseShift: v })} label="Pause when no shift is covering" /></div>
                <Field label="Warn before breach"><Select options={['At 75% of target', 'At 80% of target', 'At 90% of target']} value={p.warn} onChange={(e) => patch({ warn: e.target.value })} /></Field>
              </div>
            </Panel>
            <Panel title="Escalation">
              <ol className="tickets-steps">
                <li><b>Before breach</b><span className="muted"> · notify the assignee</span></li>
                <li><b>On breach</b><span className="muted"> · notify the Support lead on shift, show in SLA breached</span></li>
                <li><b>30m after breach</b><span className="muted"> · notify the manager</span></li>
              </ol>
              <div className="ez-meta" style={{ marginTop: 8, whiteSpace: 'normal' }}>The same steps apply to every policy.</div>
            </Panel>
          </div>
        </div>
      )}
      <Schedules open={!!sched} sel={sched} onSel={setSched} onClose={() => setSched(null)} />
      <Confirm open={del} onClose={() => setDel(false)} onConfirm={remove} title="Delete policy?" confirmLabel="Delete policy" danger>
        Requests that matched "{p?.name}" fall through to the next policy that matches.
      </Confirm>
    </div>
  )
}

/* Business-hours schedules with holidays (Zendesk Schedules), chosen per policy. Saves as you type. */
function Schedules({ open, sel, onSel, onClose }) {
  const [{ schedules, policies }, setState] = useStore(slaStore)
  const [hol, setHol] = useState({ date: '', name: '' })
  const s = schedules.find((x) => x.id === sel) ?? schedules[0]
  const patchS = (patch) => setState((st) => ({ ...st, schedules: st.schedules.map((x) => (x.id === s.id ? { ...x, ...patch } : x)) }))
  const addSchedule = () => {
    const id = `sch${nextId++}`
    setState((st) => ({ ...st, schedules: [...st.schedules, { id, name: 'New schedule', zone: 'Asia/Dhaka (GMT+6)', hours: Object.fromEntries(DAYS.map((d) => [d, d === 'Sat' || d === 'Sun' ? 'Closed' : '09:00–17:00'])), holidays: [] }] }))
    onSel(id)
  }
  const usedBy = s ? policies.filter((p) => p.schedule === s.id).map((p) => p.name) : []
  const removeHoliday = (i) => { const before = s.holidays; patchS({ holidays: s.holidays.filter((_, j) => j !== i) }); toastUndo(`Holiday "${before[i][1]}" removed`, () => patchS({ holidays: before })) }
  return (
    <Drawer open={open} onClose={onClose} title="Schedules"
      footer={<><span className="grow" /><Button onClick={onClose}>Done</Button></>}>
      {s && (
        <div className="stack">
          <div className="row" style={{ gap: 8 }}>
            <div className="grow"><Select options={schedules.map((x) => x.name)} value={s.name} onChange={(e) => onSel(schedules.find((x) => x.name === e.target.value)?.id)} aria-label="Schedule" /></div>
            <Button size="sm" icon={Plus} onClick={addSchedule}>New schedule</Button>
          </div>
          <Field label="Name"><Input value={s.name} onChange={(e) => patchS({ name: e.target.value })} /></Field>
          <Field label="Time zone"><Select options={['Asia/Dhaka (GMT+6)', 'Europe/Berlin (GMT+1)', 'America/New_York (GMT-5)']} value={s.zone} onChange={(e) => patchS({ zone: e.target.value })} /></Field>
          <div>
            <div className="ez-overline" style={{ marginBottom: 8 }}>Hours</div>
            <div className="stack sm">
              {DAYS.map((d) => (
                <div key={d} className="tickets-hours"><span className="small">{d}</span>
                  <Input className="ez-mono" value={s.hours[d]} onChange={(e) => patchS({ hours: { ...s.hours, [d]: e.target.value } })} aria-label={`${d} hours`} placeholder="09:00–17:00 or Closed" /></div>
              ))}
            </div>
          </div>
          <div>
            <div className="ez-overline" style={{ marginBottom: 4 }}>Holidays</div>
            <div className="ez-meta" style={{ whiteSpace: 'normal', marginBottom: 6 }}>SLA timers stop on these days.</div>
            {s.holidays.map(([date, name], i) => (
              <div key={`${date}-${name}`} className="tickets-holiday"><CalendarClock size={14} strokeWidth={1.8} className="tickets-muted-icon" aria-hidden="true" />
                <span className="ez-mono small">{date}</span><span className="small grow">{name}</span>
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Remove ${name}`} onClick={() => removeHoliday(i)} /></div>
            ))}
            {s.holidays.length === 0 && <div className="ez-meta">No holidays yet.</div>}
            <form className="row" style={{ gap: 6, marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (!hol.date.trim() || !hol.name.trim()) return; patchS({ holidays: [...s.holidays, [hol.date.trim(), hol.name.trim()]] }); setHol({ date: '', name: '' }) }}>
              <div style={{ width: 120 }}><Input value={hol.date} onChange={(e) => setHol({ ...hol, date: e.target.value })} placeholder="Thu 24 Dec" aria-label="Holiday date" /></div>
              <div className="grow"><Input value={hol.name} onChange={(e) => setHol({ ...hol, name: e.target.value })} placeholder="Name" aria-label="Holiday name" /></div>
              <Button size="sm" type="submit" disabled={!hol.date.trim() || !hol.name.trim()}>Add holiday</Button>
            </form>
          </div>
          <div className="ez-meta" style={{ whiteSpace: 'normal' }}>{usedBy.length ? `Used by ${usedBy.join(', ')}.` : 'Not used by any policy yet.'} {SAVED_HINT}</div>
        </div>
      )}
    </Drawer>
  )
}

/* ---------------- Macros ---------------- */
const BLANK = { name: '', actions: ['Status → Pending customer'], body: '', owner: 'Shared', category: 'General' }

export function Macros() {
  const macros = useMacros()
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('all')
  const [edit, setEdit] = useState(null) // macro id, or 'new'
  const [draft, setDraft] = useState(BLANK)
  const current = edit && edit !== 'new' ? macros.find((m) => m.id === edit) : null
  const openEdit = (m) => { setDraft({ name: m.name, actions: m.actions, body: m.body, owner: m.owner, category: m.category }); setEdit(m.id) }
  const save = () => {
    const fields = { ...draft, name: draft.name.trim() }
    if (edit === 'new') addMacro(fields); else patchMacro(edit, fields)
    toast(`Macro "${fields.name}" ${edit === 'new' ? 'created' : 'saved'}`); setEdit(null)
  }
  const duplicate = () => { addMacro({ ...draft, name: `${draft.name.trim() || current.name} (copy)` }); toast('Macro duplicated'); setEdit(null) }
  const remove = () => {
    const index = getMacros().findIndex((m) => m.id === current.id)
    removeMacro(current.id); setEdit(null)
    toastUndo(`Macro "${current.name}" deleted`, () => restoreMacro(current, index))
  }
  const rows = macros.filter((m) => (scope === 'all' || (scope === 'mine' ? m.owner !== 'Shared' : m.owner === 'Shared')) && m.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="tickets-page">
      <PageHeader title={<ViewMenu section="tickets" page="macros" />} subtitle="One click to reply and update a request. Use from the request view or in bulk from the list."
        actions={<Button variant="primary" icon={Plus} onClick={() => { setDraft(BLANK); setEdit('new') }}>New macro</Button>} />
      <Panel pad={false} className="tickets-list">
        <div className="ez-table-toolbar tickets-toolbar">
          <div className="tickets-search"><Input icon={Search} placeholder="Search macros" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search macros" /></div>
          <Segmented size="sm" items={[{ id: 'all', label: 'All' }, { id: 'shared', label: 'Shared' }, { id: 'mine', label: 'Personal' }]} value={scope} onChange={setScope} />
        </div>
        {rows.length === 0 ? (
          <Empty icon={Zap} title={macros.length ? 'No macros match' : 'No macros yet'} action={macros.length ? <Button size="sm" onClick={() => { setQ(''); setScope('all') }}>Clear search</Button> : <Button size="sm" icon={Plus} onClick={() => { setDraft(BLANK); setEdit('new') }}>New macro</Button>}>
            {macros.length ? 'Try another name or filter.' : 'A macro sends a saved reply and updates the request in one click.'}
          </Empty>
        ) : (
          <Table rows={rows} onRowClick={openEdit} columns={[
            { key: 'name', label: 'Macro', render: (m) => <div><span className="ez-row-title">{m.name}</span><div className="ez-meta tickets-macro-sub">{m.actions.join(' · ')}</div></div> },
            { key: 'category', label: 'Category', render: (m) => <span className="muted">{m.category}</span> },
            { key: 'owner', label: 'Available to', render: (m) => m.owner === 'Shared' ? <span className="small muted">Everyone</span> : m.owner === 'Support team' ? <span className="small muted">Support team</span> : <div className="row"><Avatar name={m.owner} size={24} /><span>Only me</span></div> },
            { key: 'used', label: 'Used (30 days)', align: 'right', render: (m) => <span className="ez-mono">{m.used}</span> },
            { key: 'updated', label: 'Updated', render: (m) => <span className="small muted">{m.updated}</span> },
          ]} />
        )}
      </Panel>

      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit === 'new' ? 'New macro' : current?.name}
        footer={<>
          {current && <Button variant="ghost" icon={Trash2} onClick={remove}>Delete</Button>}
          {current && <Button variant="ghost" icon={Copy} onClick={duplicate}>Duplicate</Button>}
          <span className="grow" /><Button onClick={() => setEdit(null)}>Cancel</Button>
          <Button variant="primary" disabled={!draft.name.trim()} onClick={save}>{edit === 'new' ? 'Create macro' : 'Save macro'}</Button>
        </>}>
        {edit && <MacroForm m={draft} onChange={setDraft} />}
      </Drawer>
    </div>
  )
}

// Each action is stored as one plain line (see macroEffect in ./data.js).
const ACTION_KINDS = [
  { id: 'status', label: 'Set status', values: STATUSES, make: (v) => `Status → ${v}`, test: /^Status → (.+)$/ },
  { id: 'priority', label: 'Set priority', values: PRIORITIES, make: (v) => `Priority → ${v}`, test: /^Priority → (.+)$/ },
  { id: 'assign', label: 'Assign to', values: AGENTS, make: (v) => `Assign to: ${v}`, test: /^Assign to: (.+)$/ },
  { id: 'tag', label: 'Add tag', text: 'follow-up', make: (v) => `Add tag: ${v}`, test: /^Add tag: (.*)$/ },
  { id: 'untag', label: 'Remove tag', text: 'follow-up', make: (v) => `Remove tag: ${v}`, test: /^Remove tag: (.*)$/ },
  { id: 'reply', label: 'Send the reply text', make: () => 'Reply: reply text below', test: /^Reply/ },
  { id: 'note', label: 'Add the text as an internal note', make: () => 'Internal note: text below', test: /^Internal note/ },
  { id: 'card', label: 'Create linked card', make: () => 'Create linked card', test: /^Create linked card/ },
]
const kindOf = (a) => ACTION_KINDS.find((k) => k.test.test(a)) ?? ACTION_KINDS[0]

function MacroForm({ m, onChange }) {
  const actions = m.actions
  const set = (patch) => onChange({ ...m, ...patch })
  const setAction = (i, line) => set({ actions: actions.map((a, j) => (j === i ? line : a)) })
  const unused = ACTION_KINDS.find((k) => !actions.some((a) => k.test.test(a))) ?? ACTION_KINDS[3]
  const usesText = actions.some((a) => /^(Reply|Internal note)/.test(a))
  return (
    <div className="stack">
      <Field label="Name"><Input value={m.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Refund issued" autoFocus /></Field>
      <div className="grid g2">
        <Field label="Category"><Select options={['General', 'Billing', 'Bug', 'Account']} value={m.category} onChange={(e) => set({ category: e.target.value })} /></Field>
        <Field label="Available to"><Select options={['Everyone', 'Support team', 'Only me']} value={m.owner === 'Shared' ? 'Everyone' : m.owner === 'Support team' ? 'Support team' : 'Only me'}
          onChange={(e) => set({ owner: e.target.value === 'Everyone' ? 'Shared' : e.target.value === 'Only me' ? 'Rafi Hasan' : 'Support team' })} /></Field>
      </div>
      <Field label="Actions">
        <div className="stack sm">
          {actions.map((a, i) => {
            const k = kindOf(a)
            const value = a.match(k.test)?.[1] ?? ''
            return (
              <div key={i} className="tickets-action">
                <select className="vela-input ez-kit-control ez-kit-select" aria-label="Action" value={k.id}
                  onChange={(e) => { const n = ACTION_KINDS.find((x) => x.id === e.target.value); setAction(i, n.make(n.values?.[0] ?? n.text ?? '')) }}>
                  {ACTION_KINDS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
                {k.values && <select className="vela-input ez-kit-control ez-kit-select" aria-label={`${k.label} value`} value={value} onChange={(e) => setAction(i, k.make(e.target.value))}>{[...new Set([...k.values, value].filter(Boolean))].map((v) => <option key={v}>{v}</option>)}</select>}
                {k.text && <Input aria-label="Tag" value={value} onChange={(e) => setAction(i, k.make(e.target.value))} placeholder="tag" />}
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove action" onClick={() => set({ actions: actions.filter((_, j) => j !== i) })} />
              </div>
            )
          })}
          <div><Button size="sm" icon={Plus} onClick={() => set({ actions: [...actions, unused.make(unused.values?.[0] ?? unused.text ?? '')] })}>Add action</Button></div>
        </div>
      </Field>
      <Field label={usesText ? 'Text' : 'Text (not used by the actions above)'} hint="Placeholders: {{contact.first_name}}, {{request.id}}, {{agent.name}}, {{amount}}"><Textarea value={m.body} onChange={(e) => set({ body: e.target.value })} rows={5} /></Field>
    </div>
  )
}
