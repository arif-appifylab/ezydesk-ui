// Status page components + a preview of the public page (status.acme.com) used by Active and Components.
// Everything is read from the shared incident store, so the preview always matches the other pages.
import { useState } from 'react'
import { Modal, Chip, Button, Alert, Field, Input, cx } from '../../components/ui'
import { COMP_STATUS, COMPONENTS, useIncidentState, componentsOf, openIncidents, upcomingMaintenance, maintenanceWhen, componentName, maintenanceStage, addSubscribers } from '../../data/incidents'
import { toast } from '../settings/toast'

/** 'all' or a list of component ids, as chips. */
export function CompPicker({ comps, value, onChange }) {
  const all = value === 'all'
  return (
    <Field label="Components">
      <div className="row wrap inc-chips">
        <button type="button" className="ez-chip-tab inc-chip" aria-pressed={all} onClick={() => onChange('all')}>All components</button>
        {comps.map((c) => {
          const on = !all && value.includes(c.id)
          return <button key={c.id} type="button" className="ez-chip-tab inc-chip" aria-pressed={on}
            onClick={() => { const cur = all ? [] : value; const next = on ? cur.filter((x) => x !== c.id) : [...cur, c.id]; onChange(next.length ? next : 'all') }}>{c.name}</button>
        })}
      </div>
    </Field>
  )
}

export { COMP_STATUS }
export const COMP_TONE = { Operational: 'ok', 'Degraded performance': 'warn', 'Partial outage': 'warn', 'Major outage': 'bad', 'Under maintenance': 'info' }
/** The seeded component list (the live list, with renames and additions, comes from `componentsOf()`). */
export const COMPS = COMPONENTS.map((c) => ({ ...c, status: c.id === 'hooks' ? 'Degraded performance' : 'Operational' }))
export const SEV_TONE = { 'SEV-1': 'bad', 'SEV-2': 'warn', 'SEV-3': undefined }

/** 90 daily bars, today on the right. A component added today has no history yet. */
export function Uptime({ bad = [], status = 'Operational', fresh }) {
  const today = status === 'Operational' ? null : COMP_TONE[status] === 'bad' ? 'bad' : COMP_TONE[status] === 'info' ? 'info' : 'warn'
  return (
    <div className="inc-bars" role="img" aria-label={fresh ? 'Uptime is tracked from today' : '90-day uptime'}>
      {Array.from({ length: 90 }, (_, i) => (
        <span key={i} className={cx(fresh && i < 89 && 'none', i === 89 ? today : bad.includes(i) && 'bad')} />
      ))}
    </div>
  )
}

/** The public updates of an incident, oldest first. */
export const publicUpdates = (inc) => (inc.timeline ?? []).filter((e) => e.kind === 'public')

export function StatusPreview({ open, onClose }) {
  const state = useIncidentState()
  const comps = componentsOf(state)
  const ongoing = openIncidents(state).filter((i) => publicUpdates(i).length > 0)
  const past = state.incidents.filter((i) => i.stage === 'Resolved').slice(0, 3)
  const planned = upcomingMaintenance(state)
  const allOk = comps.every((c) => c.status === 'Operational') && ongoing.length === 0
  const groups = [...new Set(comps.map((c) => c.group))]
  const last = ongoing.flatMap(publicUpdates).map((u) => u.at).sort().pop()
  // The public "Subscribe to updates" form (Statuspage). In this preview it really adds the subscriber.
  const [sub, setSub] = useState(null) // null | { email, comps }
  const subscribe = () => { addSubscribers([{ email: sub.email.trim(), comps: sub.comps, via: 'Email' }]); toast(`${sub.email.trim()} subscribed to status updates`); setSub(null) }
  return (
    <Modal open={open} onClose={onClose} title="status.acme.com · public preview" width={640}
      footer={<><span className="xs muted grow">What customers and the <span className="ez-mono">{state.subscribers.total.toLocaleString('en-US')}</span> subscribers see right now. Times are GMT+6.</span><Button onClick={onClose}>Close preview</Button></>}>
      <div className="stack">
        {sub ? (
          <div className="inc-sub-form stack sm">
            <Field label="Email"><Input type="email" value={sub.email} onChange={(e) => setSub({ ...sub, email: e.target.value })} placeholder="you@company.com" autoFocus /></Field>
            {state.subscribers.componentPick && <CompPicker comps={comps} value={sub.comps} onChange={(v) => setSub({ ...sub, comps: v })} />}
            <div className="row"><div className="grow" /><Button size="sm" onClick={() => setSub(null)}>Cancel</Button><Button size="sm" variant="primary" disabled={!/.+@.+\..+/.test(sub.email)} onClick={subscribe}>Subscribe</Button></div>
          </div>
        ) : <div className="row"><div className="grow" /><Button size="sm" onClick={() => setSub({ email: '', comps: 'all' })}>Subscribe to updates</Button></div>}
        <Alert tone={allOk ? 'success' : 'warning'}>
          <b>{allOk ? 'All systems operational' : 'Some systems are affected'}</b>{last && <span className="muted"> · Updated today, <span className="ez-mono">{last}</span></span>}
        </Alert>
        {ongoing.map((inc) => (
          <div key={inc.id} className="inc-pub">
            <b>{inc.title} · {inc.product}</b>
            {[...publicUpdates(inc)].reverse().map((u, i) => (
              <div key={i} className="small inc-pub-upd"><b>{u.stage}</b> · <span className="muted ez-mono">Today {u.at}</span><div>{u.text}</div></div>
            ))}
          </div>
        ))}
        {groups.map((g) => (
          <div key={g}>
            <div className="ez-overline inc-h">{g}</div>
            {comps.filter((c) => c.group === g).map((c) => (
              <div key={c.id} className="row between small inc-pub-row">
                <span>{c.name}</span><Chip tone={COMP_TONE[c.status]}>{c.status}</Chip>
              </div>
            ))}
          </div>
        ))}
        {planned.length > 0 && (
          <div>
            <div className="ez-overline inc-h">Scheduled maintenance</div>
            {planned.map((m) => (
              <div key={m.id} className="small inc-pub-row">
                <div><b>{m.title}</b>{maintenanceStage(m) === 'In progress' && <> · <Chip tone="info">In progress</Chip></>} · <span className="muted ez-mono">{maintenanceWhen(m)}</span></div>
                <div className="muted">{m.comps.map((c) => componentName(c, state)).join(', ')}{m.message ? ` · ${m.message}` : ''}</div>
              </div>
            ))}
          </div>
        )}
        {past.length > 0 && (
          <div>
            <div className="ez-overline inc-h">Past incidents</div>
            {past.map((i) => (
              <div key={i.id} className="row between small inc-pub-row">
                <span className="truncate">{i.title}</span><span className="muted ez-mono inc-nowrap">{i.resolvedToday ? `Today · ${i.dur}` : `${i.started.replace(/ \d\d:\d\d$/, '')} · ${i.dur}`}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
