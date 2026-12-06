// Announcements section: platform announcements, changelog, emails to orgs, EzyDesk status page.
// State lives in module-level stores (store.js, status-store.js), so it survives leaving the section.
import './comms.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleCheck, Plus, Send, Copy, Square, Pencil, TriangleAlert, Wrench, Eye, Trash2, Mail, CalendarClock, Megaphone, ScrollText, X } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Tabs, Segmented, Input, Select, Field, Textarea, Modal, Drawer, Empty, ListItem, Alert,
} from '../../../../components/ui'
import { useStore } from '../../../../pages/settings/toast'
import { DEMO } from '../../../../data/clock'
import { ConfirmModal, OrgLink, SelectV, useOrgs } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import { logAudit, nowLabel } from '../../store'
import { STAFF } from '../../data'
import { ALL, STATUS_TOTALS, STATUS_LABEL, PLATFORM_ORGS, UNSUBSCRIBED, GOALS, EMAIL_KINDS, nextId, annStore, changelogStore, changelogEditsStore, emailsStore } from './store'
import {
  useStatus, setComponentLevel, scheduleMaintenance, cancelMaintenance, isOpen, overallStatus,
  LEVELS, levelLabel, levelTone, statusTone, severityTone, sourceLabel, incidentHref, needsPostmortem,
} from './status-store'
import { Pick, DeclareIncidentDialog, IncidentUpdateDialog, ResolveIncidentDialog, StatusPreviewDrawer, PostmortemDrawer, cap } from './status-kit'

/* ---------- audience ---------- */
const STATUSES = Object.keys(STATUS_TOTALS)
const uniq = (list) => [...new Set(list)]
const matchOrgs = (a, orgs) => orgs.filter((o) => o.status !== 'deletion' && (!a.types.length || a.types.includes(o.type)) && (!a.countries.length || a.countries.includes(o.country)) && (!a.statuses.length || a.statuses.includes(o.status)))
/** Organizations an audience reaches, out of 128. Status alone is exact; type and country are estimated from the listed organizations. */
function reachOf(a, orgs) {
  if (!a.types.length && !a.countries.length) return a.statuses.length ? a.statuses.reduce((n, s) => n + (STATUS_TOTALS[s] ?? 0), 0) : PLATFORM_ORGS
  const listed = orgs.filter((o) => o.status !== 'deletion').length || 1
  return Math.round((matchOrgs(a, orgs).length / listed) * PLATFORM_ORGS)
}
const audienceText = (a) => [
  a.types.length ? a.types.join(', ') : 'All org types',
  a.countries.length ? a.countries.join(', ') : 'all countries',
  a.statuses.length ? a.statuses.map((s) => STATUS_LABEL[s].toLowerCase()).join(', ') : 'any status',
  a.roles.toLowerCase(),
].join(' · ')
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)
const ME_EMAIL = STAFF[0].email

function AudienceFields({ a, setA, roles }) {
  const [orgs] = useOrgs()
  const m = matchOrgs(a, orgs)
  return (
    <>
      <Field label="Org type"><Pick options={uniq(orgs.map((o) => o.type))} value={a.types} onChange={(v) => setA({ ...a, types: v })} /></Field>
      <Field label="Country"><Pick options={uniq(orgs.map((o) => o.country))} value={a.countries} onChange={(v) => setA({ ...a, countries: v })} /></Field>
      <Field label="Org status"><Pick options={STATUSES} labels={STATUS_LABEL} value={a.statuses} onChange={(v) => setA({ ...a, statuses: v })} /></Field>
      <Field label="Who gets it"><Select value={a.roles} onChange={(e) => setA({ ...a, roles: e.target.value })} options={roles} /></Field>
      <div className="adm-comms-est">
        <b>About {reachOf(a, orgs)} of {PLATFORM_ORGS} organizations</b> match. Nothing selected in a group means everyone.
        {m.length > 0 && <div className="ez-meta">For example: {m.slice(0, 4).map((o) => o.name).join(', ')}{m.length > 4 && ' and more'}</div>}
      </div>
    </>
  )
}

/* ---------- platform announcements ---------- */
const annTone = { Live: 'ok', Scheduled: 'info' }
const ANN_ROLES = ['Owners only', 'Owners and admins', 'Everyone in the org']
const fmtWhen = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** How the banner looks at the top of an organization's dashboard. */
function BannerPreview({ d }) {
  return (
    <div className="adm-comms-banner" aria-label="Banner preview">
      <span className="grow"><b>{d.title.trim()}</b> {d.body.trim()}</span>
      {d.cta?.label?.trim() && <span className="vela-btn vela-btn--secondary vela-btn--sm">{d.cta.label.trim()}</span>}
      {(d.dismiss ?? 'dismissible') === 'dismissible' && <X size={14} strokeWidth={1.8} aria-label="Close" />}
    </div>
  )
}
const hasGoal = (i) => i.goal && i.goal !== 'No goal'

function AnnComposer({ init, onClose, onSave, onPublish }) {
  const [d, setD] = useState(init)
  const [when, setWhen] = useState(init.status === 'Scheduled' ? 'later' : 'now')
  const [date, setDate] = useState(init.at ?? '2026-11-20T09:00')
  const future = new Date(date) > DEMO.date
  const ctaOk = !d.cta?.label?.trim() || d.cta?.url?.trim()
  const ok = d.title.trim() && d.body.trim() && ctaOk && (when === 'now' || future)
  return (
    <Modal open onClose={onClose} title={init.id ? 'Edit announcement' : 'New announcement'} width={640}
      footer={<>
        <Button className="adm-comms-left" disabled={!d.title.trim()} onClick={() => onSave({ ...d, status: 'Draft', when: 'Not scheduled', at: undefined })}>Save draft</Button>
        <Button onClick={onClose}>Cancel</Button>
        {when === 'now'
          ? <Button variant="primary" icon={Send} disabled={!ok} onClick={() => onPublish(d)}>Publish now</Button>
          : <Button variant="primary" icon={CalendarClock} disabled={!ok} onClick={() => onSave({ ...d, status: 'Scheduled', when: fmtWhen(date), at: date })}>Schedule</Button>}
      </>}>
      <div className="stack">
        <Field label="Title"><Input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Short and specific" /></Field>
        <Field label="Message"><Textarea value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} /></Field>
        <Field label="Format"><Segmented value={d.type} onChange={(v) => setD({ ...d, type: v })} items={['Banner', 'Modal', 'Inbox message']} /></Field>
        <div className="grid g2">
          <Field label="Button text" hint="Optional. Leave empty for no button."><Input value={d.cta?.label ?? ''} onChange={(e) => setD({ ...d, cta: { url: d.cta?.url ?? '', label: e.target.value } })} placeholder="Set up payment links" /></Field>
          <Field label="Button link"><Input value={d.cta?.url ?? ''} disabled={!d.cta?.label?.trim()} onChange={(e) => setD({ ...d, cta: { ...d.cta, url: e.target.value } })} placeholder="/integrations/connected or https://…" /></Field>
        </div>
        <div className="grid g2">
          {d.type !== 'Inbox message' && <Field label="Dismiss"><Segmented value={d.dismiss ?? 'dismissible'} onChange={(v) => setD({ ...d, dismiss: v })} items={[{ id: 'dismissible', label: 'People can close it' }, { id: 'sticky', label: 'Stays until it ends' }]} /></Field>}
          <Field label="Goal" hint="What counts as success. Shown as the goal rate in its stats."><SelectV value={d.goal ?? 'No goal'} onChange={(v) => setD({ ...d, goal: v })} options={GOALS} /></Field>
        </div>
        {d.type === 'Banner' && d.title.trim() && <BannerPreview d={d} />}
        <AudienceFields a={d.aud} setA={(aud) => setD({ ...d, aud })} roles={ANN_ROLES} />
        <Field label="When" error={when === 'later' && !future ? `Pick a time after ${nowLabel().toLowerCase()}.` : undefined}>
          <div className="row wrap"><Segmented value={when} onChange={setWhen} items={[{ id: 'now', label: 'Now' }, { id: 'later', label: 'Schedule' }]} />{when === 'later' && <Input type="datetime-local" aria-label="Publish at" className="adm-comms-date" value={date} onChange={(e) => setDate(e.target.value)} />}</div>
        </Field>
      </div>
    </Modal>
  )
}

function Announcements() {
  const [orgs] = useOrgs()
  const [items, setItems] = useStore(annStore)
  const [tab, setTab] = useState('all')
  const [openId, setOpenId] = useState(null)
  const [composing, setComposing] = useState(null)
  const [publishing, setPublishing] = useState(null) // draft waiting for the confirm step
  const [ending, setEnding] = useState(null)
  const rows = items.filter((i) => tab === 'all' || i.status === tab)
  const stats = items.find((i) => i.id === openId)
  const measured = items.filter((i) => i.reach > 0 && (i.status === 'Live' || i.status === 'Ended'))
  const sum = (k) => measured.reduce((n, i) => n + i[k], 0)
  const patch = (id, p) => setItems((all) => all.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const clean = (d) => ({ ...d, cta: d.cta?.label?.trim() ? { label: d.cta.label.trim(), url: d.cta.url.trim() } : null })
  const upsert = (d) => setItems((all) => (d.id ? all.map((x) => (x.id === d.id ? clean(d) : x)) : [{ ...clean(d), id: nextId('a'), seen: 0, clicked: 0, goalHit: 0 }, ...all]))
  const save = (d) => {
    upsert({ ...d, reach: d.status === 'Draft' ? 0 : reachOf(d.aud, orgs) })
    setComposing(null); toast(d.status === 'Scheduled' ? `Scheduled for ${d.when}` : 'Draft saved')
  }
  const remove = (r) => { setItems((all) => all.filter((x) => x.id !== r.id)); toastUndo('Announcement deleted', () => setItems((all) => (all.some((x) => x.id === r.id) ? all : [r, ...all]))) }
  const unschedule = (r) => { patch(r.id, { status: 'Draft', when: 'Not scheduled' }); toastUndo('Moved to drafts. It will not go out.', () => patch(r.id, { status: 'Scheduled', when: r.when })) }
  const publishReach = publishing ? reachOf(publishing.aud, orgs) : 0
  return (
    <>
      <PageHeader title="Platform announcements" subtitle="Notices from EzyDesk to organizations on the platform (not the team announcements an org posts for its own people): who gets them, when, and how many saw them"
        actions={<Button variant="primary" icon={Plus} onClick={() => setComposing({ title: '', body: '', type: 'Banner', aud: { ...ALL }, status: 'Draft', dismiss: 'dismissible', cta: null, goal: 'No goal' })}>New announcement</Button>} />
      <KpiRow items={[
        { label: 'Live now', value: items.filter((i) => i.status === 'Live').length },
        { label: 'Scheduled', value: items.filter((i) => i.status === 'Scheduled').length },
        { label: 'Average seen rate', value: measured.length ? `${pct(sum('seen'), sum('reach'))}%` : '—' },
        { label: 'Average goal rate', value: measured.some(hasGoal) ? `${pct(measured.filter(hasGoal).reduce((n, i) => n + i.goalHit, 0), measured.filter(hasGoal).reduce((n, i) => n + i.reach, 0))}%` : '—' },
      ]} />
      <Panel pad={false}>
        <div className="adm-comms-toolbar"><Tabs value={tab} onChange={setTab} items={['all', 'Live', 'Scheduled', 'Draft', 'Ended'].map((s) => ({ id: s, label: s === 'all' ? 'All' : s }))} /></div>
        {rows.length === 0 ? (
          <Empty icon={Megaphone} title={items.length ? `No ${tab.toLowerCase()} announcements` : 'No announcements yet'}>{items.length ? 'Pick another tab to see the rest.' : 'Write the first notice to organizations.'}</Empty>
        ) : (
          <Table onRowClick={(r) => setOpenId(r.id)} rows={rows} columns={[
            { key: 'title', label: 'Announcement', render: (r) => <span className="ez-row-title truncate adm-comms-cell">{r.title}</span> },
            { key: 'aud', label: 'Audience', render: (r) => <span className="ez-meta truncate adm-comms-cell">{audienceText(r.aud)}</span> },
            { key: 'type', label: 'Format', render: (r) => <Chip>{r.type}</Chip> },
            { key: 'when', label: 'Schedule', render: (r) => <span className="ez-meta">{r.when}</span> },
            { key: 'seen', label: 'Seen', align: 'right', render: (r) => (r.reach && (r.status === 'Live' || r.status === 'Ended') ? <span className="ez-mono" title={`${r.seen} of ${r.reach} organizations, ${r.clicked} clicked`}>{r.seen} of {r.reach}</span> : <span className="ez-meta">—</span>) },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={annTone[r.status]}>{r.status}</Chip> },
            { key: 'act', label: '', align: 'right', render: (r) => (
              <div className="row adm-comms-actions" onClick={(e) => e.stopPropagation()}>
                {(r.status === 'Draft' || r.status === 'Scheduled') && <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label="Edit announcement" onClick={() => setComposing(r)} />}
                <Button size="sm" variant="ghost" iconOnly icon={Copy} aria-label="Duplicate as draft" onClick={() => { upsert({ ...r, id: undefined, at: undefined, title: `${r.title} (copy)`, status: 'Draft', when: 'Not scheduled', reach: 0 }); toast('Duplicated as draft') }} />
                {(r.status === 'Draft' || r.status === 'Ended') && <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Delete announcement" onClick={() => remove(r)} />}
                {r.status === 'Live' && <Button size="sm" icon={Square} onClick={() => setEnding(r)}>End</Button>}
                {r.status === 'Scheduled' && <Button size="sm" onClick={() => unschedule(r)}>Unschedule</Button>}
              </div>
            ) },
          ]} />
        )}
      </Panel>

      {composing && !publishing && <AnnComposer key={composing.id ?? 'new'} init={composing} onClose={() => setComposing(null)} onSave={save}
        onPublish={(d) => { setComposing(d); setPublishing(d) }} />}
      <ConfirmModal open={!!publishing} onClose={() => setPublishing(null)} title={`Publish to about ${publishReach} organizations?`} confirmLabel="Publish now"
        body={publishing && <><b>{publishing.title}</b> goes out as {publishing.type === 'Inbox message' ? 'an inbox message' : `a ${publishing.type.toLowerCase()}`} to {publishing.aud.roles.toLowerCase()} in about {publishReach} of {PLATFORM_ORGS} organizations as soon as you confirm. You can end it later, but people who saw it have seen it.</>}
        onConfirm={(reason) => {
          const d = { ...publishing, status: 'Live', when: `Since ${nowLabel().toLowerCase()}`, at: undefined, reach: publishReach }
          upsert(d)
          logAudit({ action: 'Announcement published', target: d.title, reason, after: { format: d.type, audience: audienceText(d.aud), organizations: String(publishReach), button: d.cta?.label?.trim() || 'none', goal: d.goal ?? 'No goal' } })
          setPublishing(null); setComposing(null); toast(`Announcement published to about ${publishReach} organizations`)
        }} />
      <ConfirmModal open={!!ending} onClose={() => setEnding(null)} danger title="End this announcement?" confirmLabel="End announcement"
        body={ending && <><b>{ending.title}</b> stops going out to all {ending.reach} organizations right away. To send it again, duplicate it and publish the copy.</>}
        onConfirm={(reason) => {
          patch(ending.id, { status: 'Ended', when: `Ended ${nowLabel().toLowerCase()}` })
          logAudit({ action: 'Announcement ended', target: ending.title, reason, before: { status: 'Live' }, after: { status: 'Ended' } })
          setEnding(null); toast('Announcement ended')
        }} />

      <Drawer open={!!stats} onClose={() => setOpenId(null)} title="Announcement">
        {stats && (
          <div className="stack adm-comms-gap">
            <div>
              <div className="row"><Chip tone={annTone[stats.status]}>{stats.status}</Chip><Chip>{stats.type}</Chip></div>
              <h3 className="ez-section-title adm-comms-h">{stats.title}</h3>
              <p className="muted">{stats.body}</p>
            </div>
            <dl className="adm-comms-kv">
              <dt>Audience</dt><dd>{audienceText(stats.aud)}</dd><dt>Schedule</dt><dd>{stats.when}</dd>
              <dt>Button</dt><dd>{stats.cta ? <>{stats.cta.label} <span className="ez-meta">· {stats.cta.url}</span></> : 'None'}</dd>
              {stats.type !== 'Inbox message' && <><dt>Dismiss</dt><dd>{stats.dismiss === 'sticky' ? 'Stays until it ends' : 'People can close it'}</dd></>}
              <dt>Goal</dt><dd>{stats.goal ?? 'No goal'}</dd>
            </dl>
            {stats.reach > 0 && (stats.status === 'Live' || stats.status === 'Ended') ? (
              <>
                <KpiRow items={[
                  { label: 'Organizations reached', value: stats.reach }, { label: 'Seen', value: `${pct(stats.seen, stats.reach)}%` },
                  ...(stats.cta ? [{ label: 'Clicked', value: `${pct(stats.clicked, stats.reach)}%` }] : []),
                  ...(hasGoal(stats) ? [{ label: 'Goal reached', value: `${pct(stats.goalHit, stats.reach)}%` }] : []),
                ]} />
                <Panel title="Organizations, first 6 shown" pad={false}>
                  {matchOrgs(stats.aud, orgs).slice(0, 6).map((o, i) => (
                    <div key={o.id} className="list-item"><span className="grow"><OrgLink id={o.id} /></span>{stats.seen > 0 && i < 4 ? <Chip tone="ok">Seen{stats.clicked > 0 && i < 2 ? ', clicked' : ''}</Chip> : <Chip>Not yet</Chip>}</div>
                  ))}
                </Panel>
              </>
            ) : <Empty title="No stats yet">Stats appear once it goes live.</Empty>}
          </div>
        )}
      </Drawer>
    </>
  )
}

/* ---------- changelog ---------- */
const TAGS = ['New', 'Improved', 'Fixed']
const tagTone = { New: 'acc', Improved: 'info', Fixed: 'ok' }
const TODAY = `${DEMO.date.getDate()} ${DEMO.date.toLocaleString('en-GB', { month: 'short' })} ${DEMO.date.getFullYear()}`

function Changelog() {
  const [items, setItems] = useStore(changelogStore)
  const [edits, setEdits] = useStore(changelogEditsStore) // unsaved edits by entry id: kept when you switch entry or leave the page
  const [sel, setSel] = useState(() => (items.find((i) => i.status === 'Draft') ?? items[0])?.id)
  const [mode, setMode] = useState('edit')
  const [publishing, setPublishing] = useState(false)
  const cur = items.find((i) => i.id === sel) ?? items[0]
  const d = cur && (edits[cur.id] ?? cur)
  const setD = (next) => setEdits((e) => ({ ...e, [cur.id]: next }))
  const clearEdit = (id) => setEdits((e) => { const { [id]: _drop, ...rest } = e; return rest })
  const dirty = !!cur && !!edits[cur.id] && (d.title !== cur.title || d.body !== cur.body || d.tags.join() !== cur.tags.join())
  const commit = (p = {}) => { setItems((all) => all.map((x) => (x.id === cur.id ? { ...d, ...p } : x))); clearEdit(cur.id) }
  const add = () => { const row = { id: nextId('c'), title: 'Untitled update', date: 'Unpublished', tags: ['New'], status: 'Draft', body: '' }; setItems((all) => [row, ...all]); setSel(row.id); setMode('edit') }
  const remove = () => {
    const row = cur; const at = items.indexOf(row)
    setItems((all) => all.filter((x) => x.id !== row.id)); clearEdit(row.id); setSel(items.find((x) => x.id !== row.id)?.id)
    toastUndo('Draft deleted', () => { setItems((all) => (all.some((x) => x.id === row.id) ? all : [...all.slice(0, at), row, ...all.slice(at)])); setSel(row.id) })
  }
  const newEntry = <Button size="sm" icon={Plus} onClick={add}>New entry</Button>
  return (
    <>
      <PageHeader title="Changelog" subtitle="EzyDesk product updates for organizations, published on ezydesk.app/changelog" />
      <div className="adm-comms-cl">
        <Panel title="Entries" pad={false} actions={newEntry}>
          {items.length === 0 && <Empty icon={ScrollText} title="No entries yet">Write the first product update.</Empty>}
          {items.map((i) => <ListItem key={i.id} active={i.id === cur?.id} onClick={() => { setSel(i.id); setMode('edit') }} title={i.title} sub={edits[i.id] ? `${i.date} · unsaved changes` : i.date} right={i.status === 'Draft' ? <Chip>Draft</Chip> : <Chip tone={tagTone[i.tags[0]]}>{i.tags[0]}</Chip>} />)}
        </Panel>
        {d ? (
          <Panel title={d.status === 'Draft' ? 'Draft' : `Published ${d.date}`} actions={<Segmented value={mode} onChange={setMode} items={[{ id: 'edit', label: 'Edit' }, { id: 'preview', label: 'Preview' }]} />}>
            {mode === 'edit' ? (
              <div className="stack">
                <Field label="Title"><Input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></Field>
                <Field label="Labels"><Pick options={TAGS} value={d.tags} onChange={(v) => setD({ ...d, tags: v.length ? v : d.tags })} /></Field>
                <Field label="Body" hint="Plain paragraphs, separated by an empty line."><Textarea className="adm-comms-body" value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} /></Field>
              </div>
            ) : (
              <div className="adm-comms-preview">
                <div className="row">{d.tags.map((t) => <Chip key={t} tone={tagTone[t]}>{t}</Chip>)}<span className="ez-meta">{d.status === 'Draft' ? 'Not published' : d.date}</span></div>
                <h2>{d.title}</h2>
                {d.body.split(/\n\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
                {!d.body.trim() && <p className="muted">No body yet.</p>}
              </div>
            )}
            <div className="row wrap adm-comms-foot">
              {d.status === 'Draft' && <Button variant="ghost" icon={Trash2} onClick={remove}>Delete draft</Button>}
              <span className="grow" />
              {dirty && <Button variant="ghost" onClick={() => clearEdit(cur.id)}>Discard changes</Button>}
              {d.status === 'Draft'
                ? <><Button disabled={!dirty} onClick={() => { commit(); toast('Draft saved') }}>Save draft</Button>
                  <Button variant="primary" icon={Send} disabled={!d.title.trim() || !d.body.trim()} onClick={() => setPublishing(true)}>Publish entry</Button></>
                : <Button variant="primary" disabled={!dirty || !d.title.trim() || !d.body.trim()} onClick={() => { logAudit({ action: 'Changelog entry updated', target: d.title, before: cur.title !== d.title ? { title: cur.title } : null, after: cur.title !== d.title ? { title: d.title } : null }); commit(); toast('Entry updated on the public changelog') }}>Update entry</Button>}
            </div>
          </Panel>
        ) : <Panel><Empty icon={ScrollText} title="No entry selected" action={newEntry}>Add an entry to start writing.</Empty></Panel>}
      </div>
      <ConfirmModal open={publishing && !!d} onClose={() => setPublishing(false)} reason={false} title="Publish this changelog entry?" confirmLabel="Publish entry"
        body={d && <><b>{d.title}</b> goes live on ezydesk.app/changelog, dated {TODAY}. You can still edit it afterwards.</>}
        onConfirm={() => { commit({ status: 'Published', date: TODAY }); logAudit({ action: 'Changelog entry published', target: d.title, after: { labels: d.tags.join(', ') } }); setPublishing(false); toast('Entry published') }} />
    </>
  )
}

/* ---------- emails to orgs ---------- */
const EMAIL_ROLES = ['Owners only', 'Owners and admins']
const BLANK_EMAIL = { kind: 'update', subject: '', body: '', aud: { ...ALL } }

function Emails() {
  const [orgs] = useOrgs()
  const [items, setItems] = useStore(emailsStore)
  const [d, setD] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [tested, setTested] = useState(null)
  const reach = d ? reachOf(d.aud, orgs) : 0
  const skipped = d && d.kind !== 'service' ? Math.round((UNSUBSCRIBED * reach) / PLATFORM_ORGS) : 0
  const recip = d ? Math.max(0, reach * (d.aud.roles === 'Owners only' ? 1 : 2) - skipped) : 0
  const close = () => { setD(null); setConfirming(false); setTested(null) }
  const sent = items.filter((i) => i.status === 'Sent')
  const sum = (k) => sent.reduce((n, i) => n + i[k], 0)
  const unschedule = (r) => { const at = items.indexOf(r); setItems((all) => all.filter((x) => x.id !== r.id)); toastUndo('Scheduled email cancelled', () => setItems((all) => (all.some((x) => x.id === r.id) ? all : [...all.slice(0, at), r, ...all.slice(at)]))) }
  const newEmail = <Button variant="primary" icon={Mail} onClick={() => setD(BLANK_EMAIL)}>Write email</Button>
  return (
    <>
      <PageHeader title="Emails to orgs" subtitle="Emails from EzyDesk (updates@ezydesk.app) to the owners and admins of organizations" actions={newEmail} />
      <KpiRow items={[
        { label: 'Sent in November', value: sent.filter((i) => i.month === 'Nov').length },
        { label: 'Average open rate', value: sum('delivered') ? `${pct(sum('opened'), sum('delivered'))}%` : '—' },
        { label: 'Unsubscribed from updates', value: `${UNSUBSCRIBED} owners` },
        { label: 'Scheduled', value: items.filter((i) => i.status === 'Scheduled').length },
      ]} />
      <Alert tone="info" className="adm-comms-section">Product updates carry an unsubscribe link and skip the {UNSUBSCRIBED} owners who unsubscribed. Service notices (account, security, billing, maintenance) reach everyone, because owners need them to keep their workspace running.</Alert>
      <Panel pad={false}>
        {items.length === 0 ? <Empty icon={Mail} title="No emails yet">Emails you send or schedule show here with their open rate.</Empty> : (
          <Table rows={items} columns={[
            { key: 'subject', label: 'Subject', render: (r) => <span className="ez-row-title truncate adm-comms-cell wide">{r.subject}</span> },
            { key: 'kind', label: 'Type', render: (r) => <span className="ez-meta">{EMAIL_KINDS[r.kind ?? 'update'].label}</span> },
            { key: 'aud', label: 'Audience', render: (r) => <span className="ez-meta truncate adm-comms-cell">{r.note || audienceText(r.aud)}</span> },
            { key: 'sent', label: 'Sent', render: (r) => <span className="ez-meta">{r.sent}</span> },
            { key: 'recipients', label: 'Recipients', align: 'right', render: (r) => <span className="ez-mono">{r.recipients}</span> },
            { key: 'opened', label: 'Opened', align: 'right', render: (r) => (r.delivered ? <span className="ez-mono" title={`${r.opened} of ${r.delivered} delivered`}>{pct(r.opened, r.delivered)}%</span> : <span className="ez-meta">—</span>) },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'Sent' ? 'ok' : 'info'}>{r.status}</Chip> },
            { key: 'act', label: '', align: 'right', render: (r) => r.status === 'Scheduled' && <Button size="sm" onClick={() => unschedule(r)}>Cancel send</Button> },
          ]} />
        )}
      </Panel>
      {d && !confirming && (
        <Modal open onClose={close} title="Write email to org owners and admins" width={640}
          footer={<>
            <Button className="adm-comms-left" icon={Mail} disabled={!d.subject.trim() || !d.body.trim()} onClick={() => setTested(nowLabel())}>Send test to me</Button>
            <Button onClick={close}>Cancel</Button>
            <Button variant="primary" icon={Send} disabled={!d.subject.trim() || !d.body.trim() || recip === 0} onClick={() => setConfirming(true)}>Review and send</Button>
          </>}>
          <div className="stack">
            <Field label="Type" hint={d.kind === 'service'
              ? `Sent from ${EMAIL_KINDS.service.from} to everyone in the audience, including owners who unsubscribed. Use it only for account, security, billing or maintenance notices.`
              : `Sent from ${EMAIL_KINDS.update.from} with an unsubscribe link. Skips the owners who unsubscribed.`}>
              <Segmented value={d.kind} onChange={(v) => setD({ ...d, kind: v })} items={[{ id: 'update', label: 'Product update' }, { id: 'service', label: 'Service notice' }]} />
            </Field>
            <Field label="Subject"><Input value={d.subject} onChange={(e) => setD({ ...d, subject: e.target.value })} /></Field>
            <Field label="Message" hint={d.kind === 'service' ? 'A greeting with the recipient\'s first name is added automatically.' : 'A greeting with the recipient\'s first name and the unsubscribe footer are added automatically.'}><Textarea className="adm-comms-msg" value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} /></Field>
            <AudienceFields a={d.aud} setA={(aud) => setD({ ...d, aud })} roles={EMAIL_ROLES} />
            {tested && <Alert tone="success">Test sent to {ME_EMAIL}, {tested.toLowerCase()}. Subject: “{d.subject.trim()}”.</Alert>}
          </div>
        </Modal>
      )}
      <ConfirmModal open={!!d && confirming} onClose={() => setConfirming(false)} title={`Send this email to about ${recip} people?`} confirmLabel={`Send to ${recip} people`}
        body={d && <><b>{d.subject}</b> goes from {EMAIL_KINDS[d.kind].from} to {d.aud.roles.toLowerCase()} of about {reach} organizations, about {recip} people{d.kind === 'service' ? ', including owners who unsubscribed from updates' : ' after skipping those who unsubscribed'}. A sent email cannot be recalled.</>}
        onConfirm={(reason) => {
          setItems((all) => [{ id: nextId('e'), kind: d.kind, subject: d.subject.trim(), aud: d.aud, note: '', sent: nowLabel(), month: 'Nov', recipients: recip, delivered: recip, opened: 0, status: 'Sent' }, ...all])
          logAudit({ action: 'Email sent to orgs', target: d.subject.trim(), reason, after: { type: EMAIL_KINDS[d.kind].label, audience: audienceText(d.aud), recipients: String(recip) } })
          close(); toast(`Email sent to ${recip} people`)
        }} />
    </>
  )
}

/* ---------- EzyDesk status page ---------- */
const ALERT_TONE = { ok: 'success', warn: 'warning', bad: 'danger' }
const LEVEL_OPTIONS = LEVELS.map((l) => ({ value: l.id, label: l.label }))
const BLANK_MAINT = { title: '', components: [], window: '' }

function StatusPage() {
  const { components, incidents, maintenance } = useStatus()
  const [preview, setPreview] = useState(false)
  const [declaring, setDeclaring] = useState(false)
  const [updating, setUpdating] = useState(null)
  const [resolving, setResolving] = useState(null)
  const [levelChange, setLevelChange] = useState(null) // { comp, level }
  const [maint, setMaint] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [pmFor, setPmFor] = useState(null)
  const overall = overallStatus(components)
  const open = incidents.filter(isOpen)
  const past = incidents.filter((i) => !isOpen(i))
  const blockers = levelChange ? open.filter((i) => i.components.includes(levelChange.comp.name)) : []
  return (
    <>
      <PageHeader title="EzyDesk status page" subtitle="status.ezydesk.app: components, incidents and maintenance. System health and Channel providers post to the same page."
        actions={<><Button icon={Eye} onClick={() => setPreview(true)}>Preview public page</Button><Button variant="primary" icon={TriangleAlert} onClick={() => setDeclaring(true)}>Declare incident</Button></>} />
      <Alert tone={ALERT_TONE[overall.tone]} className="adm-comms-section"><b>{overall.label}</b></Alert>
      <Panel title="Components" pad={false} className="adm-comms-section" actions={<span className="ez-meta">90-day uptime · subscribers</span>}>
        {components.map((c) => (
          <div key={c.id} className="adm-comms-comp">
            <Dot tone={levelTone(c.level)} />
            <div className="adm-comms-comp-name"><span className="ez-row-title">{c.name}</span>{c.note && c.level !== 'operational' && <span className="ez-meta">{c.note}</span>}</div>
            <div className="adm-comms-uptime" aria-hidden="true">{Array.from({ length: 90 }, (_, i) => <i key={i} className={c.bars.bad?.includes(i) ? 'bad' : c.bars.warn?.includes(i) ? 'warn' : ''} />)}</div>
            <span className="ez-mono adm-comms-up">{c.up}</span>
            <span className="ez-mono adm-comms-subs" title={`${c.subs} people get emails about ${c.name}`}>{(c.subs ?? 0).toLocaleString('en-US')}</span>
            <SelectV aria-label={`Level of ${c.name}`} value={c.level} onChange={(lv) => lv !== c.level && setLevelChange({ comp: c, level: lv })} options={LEVEL_OPTIONS} />
          </div>
        ))}
      </Panel>
      <div className="grid g2">
        <Panel title="Incidents">
          {incidents.length === 0 && <Empty icon={CircleCheck} title="No incidents">Incidents declared here, in System health or in Channel providers show on this page.</Empty>}
          {incidents.length > 0 && open.length === 0 && <p className="ez-meta">No open incidents.</p>}
          <div className="stack">
            {open.map((i) => (
              <div key={i.id} className="adm-comms-card">
                <div className="row wrap"><b className="grow"><span className="ez-mono">{i.id}</span> {i.title}</b><Chip tone={severityTone(i.severity)}>{cap(i.severity)}</Chip><Chip tone={statusTone(i.status)}>{cap(i.status)}</Chip></div>
                <div className="ez-meta">{i.components.join(', ') || 'No component'} · started {i.startedAt} · declared in {sourceLabel(i.source)} by {i.by}</div>
                {i.updates.slice(0, 2).map((u, k) => <div key={k} className="adm-comms-upd"><small>{cap(u.status)} · {u.at} · {u.by}</small>{u.message}</div>)}
                <div className="row wrap adm-comms-foot">
                  <Button size="sm" icon={Send} onClick={() => setUpdating(i)}>Post update</Button>
                  <Button size="sm" icon={CircleCheck} onClick={() => setResolving(i)}>Resolve</Button>
                  <Link className="vela-btn vela-btn--ghost vela-btn--sm" to={incidentHref(i.id)}>Open timeline</Link>
                </div>
              </div>
            ))}
            {past.length > 0 && (
              <div>
                <b className="ez-section-title">Resolved</b>
                {past.map((i) => (
                  <div key={i.id} className="adm-comms-past">
                    <Link to={incidentHref(i.id)} className="row grow adm-comms-past-link"><span className="ez-mono">{i.id}</span><span className="grow truncate">{i.title}</span><span className="ez-meta">{i.startedAt}{i.duration ? ` · ${i.duration}` : ''}</span></Link>
                    {needsPostmortem(i)
                      ? <Button size="sm" variant="ghost" onClick={() => setPmFor(i)}>{i.postmortem ? 'Finish postmortem' : 'Write postmortem'}</Button>
                      : i.postmortem?.status === 'published' && <Chip tone="ok">Postmortem</Chip>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>
        <Panel title="Scheduled maintenance" actions={<Button size="sm" icon={Wrench} onClick={() => setMaint(BLANK_MAINT)}>Schedule maintenance</Button>}>
          {maintenance.length === 0 && <Empty icon={Wrench} title="Nothing scheduled">Planned work shows on the status page before it starts.</Empty>}
          <div className="stack">
            {maintenance.map((m) => (
              <div key={m.id} className="adm-comms-card">
                <div className="row wrap"><b className="grow">{m.title}</b><Chip tone="info">{m.status}</Chip></div>
                <div className="ez-meta">{m.window} · {m.components.join(', ')}</div>
                <div className="row adm-comms-foot"><Button size="sm" variant="ghost" onClick={() => setCancelling(m)}>Cancel maintenance</Button></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <StatusPreviewDrawer open={preview} onClose={() => setPreview(false)} />
      <DeclareIncidentDialog open={declaring} onClose={() => setDeclaring(false)} source="status" />
      <IncidentUpdateDialog incident={updating} onClose={() => setUpdating(null)} />
      <ResolveIncidentDialog incident={resolving} onClose={() => setResolving(null)} />
      <PostmortemDrawer incident={pmFor && incidents.find((x) => x.id === pmFor.id)} onClose={() => setPmFor(null)} />
      <ConfirmModal open={!!levelChange} onClose={() => setLevelChange(null)} danger={levelChange?.level !== 'operational'}
        title={levelChange ? `Set ${levelChange.comp.name} to ${levelLabel(levelChange.level).toLowerCase()}?` : ''} confirmLabel="Change level"
        body={levelChange && <>The public status page changes from <b>{levelLabel(levelChange.comp.level).toLowerCase()}</b> to <b>{levelLabel(levelChange.level).toLowerCase()}</b> as soon as you confirm. System health shows the same level.{blockers.length > 0 && levelChange.level === 'operational' && <> {blockers.map((i) => i.id).join(', ')} is still open for this component: resolve it instead if the problem is over.</>}</>}
        onConfirm={(reason) => { setComponentLevel(levelChange.comp.id, levelChange.level, reason); toast(`${levelChange.comp.name}: ${levelLabel(levelChange.level).toLowerCase()}`); setLevelChange(null) }} />
      <ConfirmModal open={!!maint} onClose={() => setMaint(null)} reason={false} title="Schedule maintenance" confirmLabel="Schedule maintenance"
        disabled={!maint?.title.trim() || !maint?.window.trim() || !maint?.components.length}
        body="The window shows on the public status page and its subscribers are emailed."
        onConfirm={() => { scheduleMaintenance(maint); setMaint(null); toast('Maintenance scheduled on the status page') }}>
        {maint && <>
          <Field label="Title"><Input value={maint.title} onChange={(e) => setMaint({ ...maint, title: e.target.value })} /></Field>
          <Field label="Affected components"><Pick options={components.map((c) => c.name)} value={maint.components} onChange={(v) => setMaint({ ...maint, components: v })} /></Field>
          <Field label="Window" hint="Shown exactly as written. Include the time zone."><Input value={maint.window} onChange={(e) => setMaint({ ...maint, window: e.target.value })} placeholder="30 Nov 2026, 01:00 to 01:20 UTC" /></Field>
        </>}
      </ConfirmModal>
      <ConfirmModal open={!!cancelling} onClose={() => setCancelling(null)} danger reason={false} title="Cancel this maintenance?" confirmLabel="Cancel maintenance"
        body={cancelling && <><b>{cancelling.title}</b> ({cancelling.window}) is removed from the status page and its subscribers are told it is cancelled.</>}
        onConfirm={() => { cancelMaintenance(cancelling.id); setCancelling(null); toast('Maintenance cancelled') }} />
    </>
  )
}

export default function Page({ page }) {
  if (page === 'changelog') return <Changelog />
  if (page === 'emails') return <Emails />
  if (page === 'status') return <StatusPage />
  return <Announcements />
}
