// Small pieces shared by the CRM pages: product label, stat strip, status chip, score bar, value/label select,
// the one "Add deal" dialog, CSV export, the "record not found" state, the selectable table with its bulk bar,
// the enroll-in-sequence dialog and the AI credits line.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { Button, Chip, Progress, Modal, Field, Input, Select, Empty, Alert, rowKeys } from '../../components/ui'
import { PRODUCTS, TEAM } from '../../data/mock'
import { useContacts, addDeal } from '../../data/crm'
import { useAi, aiSourceLine, AI_SETTINGS_HREF, ADD_CREDITS_HREF, OUT_OF_CREDITS } from '../../data/aiCredits'
import { toast } from '../settings/toast'
import { STATUS, PIPELINES } from './data'
import { use, sequencesStore, enrollStore, enroll, activeEnrollment } from './store'

export const OWNERS = TEAM.filter((t) => ['Sales', 'Support', 'Management'].includes(t.team)).map((t) => t.name)
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((s || '').trim())

/** Product name with its product dot (DESIGN: the dot is always paired with the name). */
export const ProductLabel = ({ p }) => (
  <span className={`ez-product ez-product--${p.id.replace('acme-', '')}`}><span className="ez-product__dot" />{p.name}</span>
)

/** Compact stat strip for cards and sheets. items: [{ label, value, text?, extra? }] (text: value is words, not a number) */
export const MiniStats = ({ items }) => (
  <div className="ez-stats crm-stats">
    {items.map((s) => (
      <div key={s.label} className="ez-stat-cell">
        <div className="ez-stat-cell__label"><span className="truncate">{s.label}</span></div>
        <div className="ez-stat-cell__value"><span className={s.text ? 'crm-stat-text' : 'ez-stat'}>{s.value}</span></div>
        {s.extra}
      </div>
    ))}
  </div>
)

export function StatusChip({ st }) {
  const s = st && STATUS[st.s]
  if (!s) return <span className="muted">—</span>
  return (
    <Chip tone={s.tone}>
      {s.label}{st.plan && ` · ${st.plan}`}{st.note && <span className="crm-chip-note">{st.note}</span>}
    </Chip>
  )
}

export const ScoreBar = ({ score }) => score == null ? <span className="muted">—</span> : (
  <div className="row crm-gap-sm">
    <span className="crm-score">{score}</span>
    <div className="crm-score-bar"><Progress value={score} tone={score >= 70 ? 'ok' : score >= 50 ? 'warn' : undefined} /></div>
  </div>
)

/** Kit select with separate values and labels. options: [[value, label]] or [{ group, options: [[value, label]] }] */
export const Pick = ({ options, className, ...rest }) => {
  const opt = ([v, l, disabled]) => <option key={v} value={v} disabled={disabled}>{l ?? v}</option>
  return (
    <select className={`vela-input ez-kit-control ez-kit-select select ${className || ''}`} {...rest}>
      {options.map((o) => (Array.isArray(o) ? opt(o) : <optgroup key={o.group} label={o.group}>{o.options.map(opt)}</optgroup>))}
    </select>
  )
}

/* ---------------- dates ---------------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** '2026-12-31' → '31 Dec' */
export const shortDate = (iso) => { const [, m, d] = (iso || '').split('-').map(Number); return m ? `${d} ${MONTHS[m - 1]}` : '' }
/** '31 Dec' → '2026-12-31' (months before October are next year: the demo is in November 2026). */
export const isoDate = (text) => {
  const m = /^(\d{1,2}) (\w{3})/.exec(text || '')
  const mi = m ? MONTHS.indexOf(m[2]) : -1
  return mi < 0 ? '' : `${mi < 9 ? 2027 : 2026}-${String(mi + 1).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`
}

/* ---------------- the one "Add deal" dialog ---------------- */
const openStages = (pipeline) => PIPELINES[pipeline].stages.filter((s) => !['won', 'lost'].includes(s.id))

/** contact: fixed contact (from a contact record); otherwise the dialog asks for one. onSaved(deal). */
export function DealModal({ open, onClose, contact, pipeline: startPipeline = 'new-business', onSaved }) {
  const contacts = useContacts()
  const blank = () => ({ contactId: contact?.id ?? contacts[0]?.id, pipeline: startPipeline, stage: openStages(startPipeline)[0].id, product: PRODUCTS[0].name, value: '', close: '2026-12-31', next: '', name: null })
  const [f, setF] = useState(blank)
  const [tried, setTried] = useState(false)
  // Start clean every time it opens: the pipeline and its first stage always belong together.
  useEffect(() => { if (open) { setF(blank()); setTried(false) } }, [open, startPipeline, contact?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const c = contact ?? contacts.find((x) => x.id === f.contactId)
  const company = c && c.company !== '—' ? c.company : c?.name ?? ''
  const name = f.name ?? `${company} · ${f.product}`
  const stages = openStages(f.pipeline)
  const stage = stages.some((s) => s.id === f.stage) ? f.stage : stages[0].id
  const value = Number(f.value)
  const valid = c && name.trim() && value > 0 && f.close
  const save = () => {
    setTried(true)
    if (!valid) return
    const d = addDeal({ pipeline: f.pipeline, stage, name: name.trim(), company, contact: c.name, product: f.product, value, owner: c.owner, close: shortDate(f.close), next: f.next.trim() })
    onSaved?.(d)
  }
  return (
    <Modal open={open} onClose={onClose} title="Add deal" width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Add deal</Button></>}>
      <div className="stack">
        {!contact && (
          <Field label="Contact" hint="Company and owner come from the contact">
            <Pick options={contacts.map((x) => [x.id, x.company !== '—' ? `${x.name} · ${x.company}` : x.name])} value={f.contactId} onChange={set('contactId')} />
          </Field>
        )}
        <Field label="Deal name" error={tried && !name.trim() ? 'Give the deal a name' : undefined}><Input value={name} onChange={set('name')} /></Field>
        <div className="grid g2">
          <Field label="Pipeline">
            <Pick options={Object.entries(PIPELINES).map(([id, p]) => [id, p.label])} value={f.pipeline}
              onChange={(e) => setF((x) => ({ ...x, pipeline: e.target.value, stage: openStages(e.target.value)[0].id }))} />
          </Field>
          <Field label="Stage"><Pick options={stages.map((s) => [s.id, `${s.label} · ${s.prob}%`])} value={stage} onChange={set('stage')} /></Field>
          <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={f.product} onChange={set('product')} /></Field>
          <Field label="Value (USD)" error={tried && !(value > 0) ? 'Enter a value above 0' : undefined}><Input type="number" min="1" value={f.value} onChange={set('value')} placeholder="5000" /></Field>
          <Field label="Expected close"><Input type="date" min="2026-11-17" value={f.close} onChange={set('close')} /></Field>
          <Field label="Next step"><Input value={f.next} onChange={set('next')} placeholder="Discovery call" /></Field>
        </div>
        {c && <div className="xs muted">Owner: {c.owner}. The deal is linked to {c.name} and shows on the Deals board.</div>}
      </div>
    </Modal>
  )
}

/** Download rows as a CSV file. columns: [[header, (row) => value]] */
export function exportCsv(filename, columns, rows) {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const text = [columns.map(([h]) => cell(h)).join(','), ...rows.map((r) => columns.map(([, get]) => cell(get(r))).join(','))].join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** A link pointed at a record that is not there (deleted, or a wrong id). */
export const NotFound = ({ what, all, onBack }) => (
  <Empty icon={SearchX} title={`${what} not found`} action={<Button onClick={onBack}>Show all {all}</Button>}>
    It may have been deleted, or the link is out of date.
  </Empty>
)

/* ---------------- table with row checkboxes + bulk bar (DESIGN: footer holds the bulk actions) ---------------- */
/** rows need an id. selected: array of ids. */
export function SelectTable({ columns, rows, selected, onSelect, onRowClick, nameOf = (r) => r.name }) {
  const ids = rows.map((r) => r.id)
  const all = ids.length > 0 && ids.every((id) => selected.includes(id))
  const toggleAll = () => onSelect(all ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])])
  const toggle = (id) => onSelect(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  return (
    <div className="ez-table-scroll table-wrap">
      <table className="ez-table ez-kit-table table">
        <thead>
          <tr>
            <th className="crm-check-cell"><input type="checkbox" className="ez-checkbox" checked={all} onChange={toggleAll} aria-label="Select all rows" /></th>
            {columns.map((c) => <th key={c.key} className={c.align === 'right' ? 'ez-num' : undefined}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="clickable" aria-selected={selected.includes(r.id)} onClick={() => onRowClick(r)} {...rowKeys(() => onRowClick(r))}>
              <td className="crm-check-cell" onClick={(e) => e.stopPropagation()}>
                <input type="checkbox" className="ez-checkbox" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${nameOf(r)}`} />
              </td>
              {columns.map((c) => <td key={c.key} className={c.align === 'right' ? 'ez-num' : undefined}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
/** Shown under a table while rows are selected. */
export const BulkBar = ({ count, onClear, children }) => (count > 0 ? (
  <div className="ez-table-footer crm-bulk" role="toolbar" aria-label="Bulk actions">
    <b className="small strong crm-nowrap"><span className="ez-mono">{count}</span> selected</b>
    {children}
    <span className="grow" />
    <Button size="sm" variant="ghost" onClick={onClear}>Clear selection</Button>
  </div>
) : null)

/* ---------------- enroll in a sequence (contact record and bulk) ---------------- */
export function EnrollModal({ open, ids, onClose, onDone }) {
  const seqs = use(sequencesStore).filter((s) => s.status === 'on')
  const all = use(enrollStore)
  const contacts = useContacts()
  const [seq, setSeq] = useState('')
  useEffect(() => { if (open) setSeq(seqs[0]?.id ?? '') }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null
  const busy = ids.filter((id) => activeEnrollment(id, all))
  const free = ids.length - busy.length
  const s = seqs.find((x) => x.id === seq)
  const one = ids.length === 1 && contacts.find((c) => c.id === ids[0])
  const go = () => {
    const done = enroll(seq, ids)
    toast(`${done.length === 1 && one ? one.name : `${done.length} contacts`} enrolled in "${s.name}"`)
    onDone?.(s, done)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={one ? `Enroll ${one.name} in a sequence` : `Enroll ${ids.length} contacts in a sequence`} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!s || !free} onClick={go}>Enroll</Button></>}>
      {seqs.length === 0 ? <div className="small muted">No sequence is active. Activate one on the Sequences page first.</div> : (
        <div className="stack">
          <Field label="Sequence" hint={s ? `First step: ${s.steps[0]?.label ?? 'none'} · sent from ${s.from === "Contact owner's mailbox" ? "each contact owner's mailbox" : s.from}` : undefined}>
            <Pick options={seqs.map((x) => [x.id, x.name])} value={seq} onChange={(e) => setSeq(e.target.value)} />
          </Field>
          {busy.length > 0 && <Alert tone="warning">{busy.length === ids.length ? (one ? `${one.name} is` : 'These contacts are') : `${busy.length} of them are`} already in an active sequence. A contact can be in one sequence at a time{free ? ', so they are skipped' : ''}.</Alert>}
          <div className="xs muted">The first email goes out in the sequence's sending window. A reply or a booked meeting takes the contact out.</div>
        </div>
      )}
    </Modal>
  )
}

/* ---------------- AI credits: the line under every AI feature ---------------- */
export function AiSource({ out }) {
  const navigate = useNavigate()
  const [ai] = useAi()
  if (out) return <Alert tone="warning">{OUT_OF_CREDITS}. <button type="button" className="crm-link" onClick={() => navigate(ADD_CREDITS_HREF)}>Add credits</button></Alert>
  return <div className="xs muted">{aiSourceLine(ai)} · <button type="button" className="crm-link" onClick={() => navigate(AI_SETTINGS_HREF)}>AI settings</button></div>
}
