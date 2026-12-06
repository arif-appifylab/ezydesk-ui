// Dialogs for the one incident system (status-store.js), shared by Announcements > EzyDesk status page, System health > Incidents
// and Channel providers.
//   <DeclareIncidentDialog open onClose source="health" components={[names]} onDeclared={(incident) => ...} />
//       start from a template or blank, then a confirm step before it is public; components preselects affected components
//   <NotifyRow notify setNotify count />      "Email subscribers" checkbox used by every incident dialog
//   <PostmortemDrawer incident onClose />     write, save as draft or publish the postmortem of a resolved incident
//   <PostmortemView pm />                     the published text (status page preview, System health)
//   <IncidentUpdateDialog incident={inc | null} onClose />
//   <ResolveIncidentDialog incident={inc | null} onClose />
//   <StatusPreviewDrawer open onClose />     the public status page as customers see it, built from the store
//   <Pick options value onChange labels? />  multi-select chips
import './comms.css'
import { useEffect, useState } from 'react'
import { Button, Chip, Dot, Field, Input, Textarea, Modal, Drawer, Segmented, Alert, Empty, Checkbox } from '../../../../components/ui'
import { ConfirmModal, SelectV } from '../../admin-kit'
import { toast } from '../../Shell'
import {
  useStatus, declareIncident, postIncidentUpdate, resolveIncident, isOpen, overallStatus,
  levelLabel, levelTone, statusTone, SEVERITIES, INCIDENT_TEMPLATES, subscribersFor, savePostmortem, publishPostmortem,
} from './status-store'
import { fmt } from '../../admin-kit'

export const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1)
const ALERT_TONE = { ok: 'success', warn: 'warning', bad: 'danger' }
const SEVERITY_SETS = { minor: 'degraded performance', major: 'partial outage', critical: 'major outage' }
const OPEN_STATUSES = ['investigating', 'identified', 'monitoring'].map((s) => ({ id: s, label: cap(s) }))

/** Multi-select chips. options: string[]; labels: { option: label }. */
export function Pick({ options, value, onChange, labels = {} }) {
  const flip = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])
  return (
    <div className="adm-comms-pick">
      {options.map((o) => <button key={o} type="button" aria-pressed={value.includes(o)} className={value.includes(o) ? 'on' : ''} onClick={() => flip(o)}>{labels[o] ?? o}</button>)}
    </div>
  )
}

/** "Email subscribers" checkbox with the number of people it reaches. */
export function NotifyRow({ notify, setNotify, count }) {
  return (
    <div className="row small adm-comms-notify">
      <Checkbox checked={notify} onChange={setNotify} label="Email subscribers" />
      <span>Email subscribers{count > 0 ? <> · up to <span className="ez-mono">{fmt(count)}</span> people</> : ' · no one follows these components'}</span>
    </div>
  )
}

const BLANK = { title: '', components: [], severity: 'minor', status: 'investigating', message: '' }

/** Declare an incident: pick a template or start blank, fill the form, then confirm before it goes public. */
export function DeclareIncidentDialog({ open, onClose, source = 'status', components: preset, onDeclared }) {
  const { components } = useStatus()
  const [f, setF] = useState(BLANK)
  const [tpl, setTpl] = useState('')
  const [notify, setNotify] = useState(true)
  const [review, setReview] = useState(false)
  useEffect(() => { if (open) { setF({ ...BLANK, components: preset ?? [] }); setTpl(''); setNotify(true); setReview(false) } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null
  const valid = f.title.trim() && f.message.trim() && f.components.length > 0
  const reach = subscribersFor(f.components, components)
  const useTemplate = (id) => {
    setTpl(id)
    const t = INCIDENT_TEMPLATES.find((x) => x.id === id)
    setF(t ? { ...BLANK, title: t.title, severity: t.severity, components: t.components, message: t.message } : { ...BLANK, components: preset ?? [] })
  }
  if (review) {
    return (
      <ConfirmModal open onClose={() => setReview(false)} title="Publish this incident?" confirmLabel="Publish incident" danger reason={false}
        body={<>
          <b>{f.title.trim()}</b> goes on status.ezydesk.app as soon as you confirm{notify && reach ? <>, and up to {fmt(reach)} subscribers are emailed</> : ''}.
          {' '}{f.components.join(', ')} {f.components.length === 1 ? 'is' : 'are'} set to {SEVERITY_SETS[f.severity]}. The incident also shows in System health and Channel providers, and goes to the audit log.
        </>}
        onConfirm={() => {
          const inc = declareIncident({ title: f.title, severity: f.severity, components: f.components, message: f.message, status: f.status, source, notify })
          toast(`${inc.id} published on the status page`)
          onClose(); onDeclared?.(inc)
        }}>
        <div className="adm-comms-upd"><small>{cap(f.status)} · first update</small>{f.message.trim()}</div>
      </ConfirmModal>
    )
  }
  return (
    <Modal open onClose={onClose} title="Declare incident" width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={() => setReview(true)}>Review and publish</Button></>}>
      <div className="stack">
        <Field label="Start from" hint="Templates fill in the title, components, severity and first update. Edit anything before you publish.">
          <SelectV value={tpl} onChange={useTemplate} options={[{ value: '', label: 'Blank incident' }, ...INCIDENT_TEMPLATES.map((t) => ({ value: t.id, label: t.name }))]} />
        </Field>
        <Field label="Title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Short, written for customers" autoFocus /></Field>
        <Field label="Affected components"><Pick options={components.map((c) => c.name)} value={f.components} onChange={(v) => setF({ ...f, components: v })} /></Field>
        <div className="grid g2">
          <Field label="Severity" hint={`Sets the components to ${SEVERITY_SETS[f.severity]}.`}><SelectV value={f.severity} onChange={(v) => setF({ ...f, severity: v })} options={SEVERITIES} /></Field>
          <Field label="Status"><Segmented value={f.status} onChange={(v) => setF({ ...f, status: v })} items={OPEN_STATUSES} /></Field>
        </div>
        <Field label="First update" hint="Public. Write for customers, not engineers."><Textarea value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="We are looking into…" /></Field>
        <NotifyRow notify={notify} setNotify={setNotify} count={reach} />
      </div>
    </Modal>
  )
}

/** Post a public update on an open incident. */
export function IncidentUpdateDialog({ incident, onClose }) {
  const [status, setStatus] = useState('identified')
  const [message, setMessage] = useState('')
  const [notify, setNotify] = useState(true)
  useEffect(() => { if (incident) { setStatus(incident.status === 'investigating' ? 'identified' : 'monitoring'); setMessage(''); setNotify(true) } }, [incident?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!incident) return null
  return (
    <ConfirmModal open onClose={onClose} title={`Post update on ${incident.id}?`} confirmLabel="Post update" reason={false} disabled={!message.trim()}
      body={<>The update shows on status.ezydesk.app at once. It cannot be edited afterwards.</>}
      onConfirm={() => { postIncidentUpdate(incident.id, { status, message, notify }); toast(`Update posted on ${incident.id}`); onClose() }}>
      <Field label="Status"><Segmented value={status} onChange={setStatus} items={OPEN_STATUSES} /></Field>
      <Field label="Update" hint="Public. Say what changed since the last update."><Textarea value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
      <NotifyRow notify={notify} setNotify={setNotify} count={subscribersFor(incident.components)} />
    </ConfirmModal>
  )
}

/** Resolve an incident; the text is the final public update. */
export function ResolveIncidentDialog({ incident, onClose }) {
  const [notify, setNotify] = useState(true)
  useEffect(() => { setNotify(true) }, [incident?.id])
  if (!incident) return null
  const big = incident.severity === 'major' || incident.severity === 'critical'
  return (
    <ConfirmModal open onClose={onClose} title={`Resolve ${incident.id}?`} confirmLabel="Resolve incident"
      reasonLabel="Final update (public, also saved to the audit log)" reasonPlaceholder="For example: Meta deliveries are back to normal. No messages were lost."
      body={<><b>{incident.title}</b> is marked resolved on the status page and in System health. {incident.components.join(', ') || 'Its components'} {incident.components.length === 1 ? 'goes' : 'go'} back to operational unless another open incident affects {incident.components.length === 1 ? 'it' : 'them'}.{big && ' This was a major incident, so write a postmortem once it is resolved.'}</>}
      onConfirm={(message) => {
        resolveIncident(incident.id, message, { notify })
        toast(`${incident.id} resolved${big ? '. Postmortem due.' : ''}`)
        onClose()
      }}>
      <NotifyRow notify={notify} setNotify={setNotify} count={subscribersFor(incident.components)} />
    </ConfirmModal>
  )
}

const PM_SECTIONS = [
  ['impact', 'What happened', 'Who was affected, for how long, and what they saw.'],
  ['cause', 'Why it happened', 'The root cause, in plain words.'],
  ['fix', 'How we fixed it', 'What we did to end the incident.'],
  ['followUps', 'What we are changing', 'Follow-ups that stop it happening again.'],
]
/** The published postmortem text. */
export function PostmortemView({ pm }) {
  if (!pm) return null
  return (
    <div className="stack adm-comms-pm">
      {PM_SECTIONS.filter(([k]) => pm[k]).map(([k, label]) => <div key={k}><b>{label}</b><p>{pm[k]}</p></div>)}
    </div>
  )
}

/** Write a postmortem for a resolved incident: save a draft any time, publish it to the status page when ready. */
export function PostmortemDrawer({ incident, onClose }) {
  const [d, setD] = useState({})
  const [notify, setNotify] = useState(false)
  const [publishing, setPublishing] = useState(false)
  useEffect(() => { if (incident) { setD({ ...(incident.postmortem ?? {}) }); setNotify(false); setPublishing(false) } }, [incident?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!incident) return null
  const published = incident.postmortem?.status === 'published'
  const ready = PM_SECTIONS.every(([k]) => String(d[k] ?? '').trim())
  return (
    <>
      <Drawer open onClose={onClose} title={`Postmortem · ${incident.id}`}
        footer={<>
          <Button className="adm-comms-left" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { savePostmortem(incident.id, d); toast(published ? 'Postmortem saved' : 'Postmortem draft saved'); onClose() }}>{published ? 'Save changes' : 'Save draft'}</Button>
          {!published && <Button variant="primary" disabled={!ready} onClick={() => setPublishing(true)}>Publish postmortem</Button>}
        </>}>
        <div className="stack">
          <div className="ez-meta">{incident.title} · {incident.startedAt}{incident.duration ? ` · ${incident.duration}` : ''}</div>
          {PM_SECTIONS.map(([k, label, hint]) => (
            <Field key={k} label={label} hint={hint}><Textarea value={d[k] ?? ''} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></Field>
          ))}
          {published && <p className="ez-meta">Published {incident.postmortem.at} by {incident.postmortem.by}. Changes show on the status page when you save.</p>}
        </div>
      </Drawer>
      <ConfirmModal open={publishing} onClose={() => setPublishing(false)} reason={false} title="Publish this postmortem?" confirmLabel="Publish postmortem"
        body={<>The postmortem shows on status.ezydesk.app under <b>{incident.title}</b>. It is public.</>}
        onConfirm={() => { publishPostmortem(incident.id, d, notify); toast(`Postmortem for ${incident.id} published`); setPublishing(false); onClose() }}>
        <NotifyRow notify={notify} setNotify={setNotify} count={subscribersFor(incident.components)} />
      </ConfirmModal>
    </>
  )
}

/** The public status page as customers see it, built from the store. */
export function StatusPreviewDrawer({ open, onClose }) {
  const { components, incidents, maintenance } = useStatus()
  const overall = overallStatus(components)
  const active = incidents.filter(isOpen)
  const past = incidents.filter((i) => !isOpen(i)).slice(0, 5)
  return (
    <Drawer open={open} onClose={onClose} title="Public status page preview">
      <div className="stack adm-comms-public">
        <div className="ez-meta">status.ezydesk.app · EzyDesk status</div>
        <Alert tone={ALERT_TONE[overall.tone]}><b>{overall.label}</b></Alert>
        {active.map((i) => (
          <div key={i.id} className="adm-comms-card">
            <div className="row wrap"><b className="grow">{i.title}</b><Chip tone={statusTone(i.status)}>{cap(i.status)}</Chip></div>
            <div className="ez-meta">{i.components.join(', ')} · started {i.startedAt}</div>
            {i.updates.map((u, k) => <div key={k} className="adm-comms-upd"><small>{cap(u.status)} · {u.at}</small>{u.message}</div>)}
          </div>
        ))}
        <div className="adm-comms-card flush">
          {components.map((c) => (
            <div key={c.id} className="adm-comms-public-row"><span className="grow">{c.name}</span><Dot tone={levelTone(c.level)} /><span className="ez-meta">{levelLabel(c.level)}</span></div>
          ))}
        </div>
        <div>
          <b className="ez-section-title">Scheduled maintenance</b>
          {maintenance.length === 0 ? <p className="ez-meta">Nothing scheduled.</p> : maintenance.map((m) => (
            <div key={m.id} className="adm-comms-upd"><small>{m.window}</small>{m.title} · {m.components.join(', ')}</div>
          ))}
        </div>
        <div>
          <b className="ez-section-title">Past incidents</b>
          {past.length === 0 ? <Empty title="No past incidents" /> : past.map((i) => (
            <div key={i.id} className="adm-comms-upd"><small>{i.startedAt}{i.duration ? ` · ${i.duration}` : ''}</small><b>{i.title}</b><br />{i.updates[0]?.message}
              {i.postmortem?.status === 'published' && <details className="adm-comms-pm-toggle"><summary>Postmortem</summary><PostmortemView pm={i.postmortem} /></details>}
            </div>
          ))}
        </div>
      </div>
    </Drawer>
  )
}
