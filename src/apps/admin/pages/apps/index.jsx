import './apps.css'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleCheck, CircleX, Search, Plus, Pencil, Eye, EyeOff, TriangleAlert, Trash2, Send, Plug } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, KpiRow, Table, Tabs, Input, Select, Field, Textarea, Drawer, Progress, Empty, ListItem, cx, tintFor,
} from '../../../../components/ui'
import { ConfirmModal, OrgLink, StatusChip, SelectV, useOrgs, fmt } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import {
  CATEGORIES, SCOPES, TOTAL_ORGS, useApps, useOrgInstalls, useReviews, appsOfOrg, isLive, pendingReviewFor,
  saveApp, createDraft, removeDraft, restoreDraft, setAppStatus, submitForReview, requestScopeChange, decideReview, uninstallForOrg,
} from './store'

/* ---------- helpers ---------- */
const sTone = { Published: 'ok', 'In review': 'info', Rejected: 'bad' }
const AppIcon = ({ a }) => <span className={cx('adm-apps-icon', `ez-tint-${tintFor(a.name)}`)} aria-hidden="true">{a.name.slice(0, 2)}</span>
const NEW_APP = { name: '', cat: CATEGORIES[0], dev: 'EzyDesk', desc: '', scopes: [] }
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x))

function ScopePick({ value, onChange }) {
  const flip = (s) => onChange(value.includes(s) ? value.filter((y) => y !== s) : [...value, s])
  return <div className="adm-apps-pick">{SCOPES.map((s) => <label key={s}><input type="checkbox" checked={value.includes(s)} onChange={() => flip(s)} />{s}</label>)}</div>
}

/* ---------- edit drawer ---------- */
// Listing fields save at once. Scopes are free to edit only on a draft; on an app that passed review a scope
// change is sent to the review queue and applies when it is approved.
function AppEditor({ app, reviews, onClose }) {
  const navigate = useNavigate()
  const isNew = !app.id
  const draft = isNew || app.status === 'Draft' || app.status === 'Rejected'
  const waiting = !isNew && pendingReviewFor(app.id, reviews)
  const [d, setD] = useState(app)
  const [asking, setAsking] = useState(false)
  const [scopes, setScopes] = useState(app.scopes)
  const [note, setNote] = useState('')
  const valid = d.name.trim() && d.dev.trim() && (!draft || d.scopes.length > 0)
  const save = () => {
    if (isNew) { const a = createDraft(d); toast(`${a.name} created as a draft under Not live yet. Submit it for review to publish.`) } else { saveApp(d); toast(`${d.name.trim()} saved`) }
    onClose()
  }
  const sendScopes = () => {
    const r = requestScopeChange(app.id, scopes, note.trim())
    if (r) toast(`Scope change for ${app.name} sent to the review queue`, { label: 'Open review', onClick: () => navigate(`/apps/review?review=${r.id}`) })
    onClose()
  }
  return (
    <Drawer open onClose={onClose} title={isNew ? 'New app' : `Edit ${app.name}`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={save}>{isNew ? 'Create draft' : 'Save changes'}</Button></>}>
      <div className="stack">
        <Field label="Name"><Input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="For example: RedX Courier" /></Field>
        <div className="grid g2">
          <Field label="Category"><Select value={d.cat} onChange={(e) => setD({ ...d, cat: e.target.value })} options={CATEGORIES} /></Field>
          <Field label="Built by" hint='Add "(partner)" for an outside developer.'><Input value={d.dev} onChange={(e) => setD({ ...d, dev: e.target.value })} /></Field>
        </div>
        <Field label="Short description" hint="The line shown with the app in Integrations."><Textarea value={d.desc} onChange={(e) => setD({ ...d, desc: e.target.value })} className="adm-apps-desc" /></Field>
        {draft ? (
          <Field label="Requested scopes" hint={`${d.scopes.length} selected. They are checked in the review queue before the app can be published.`}>
            <ScopePick value={d.scopes} onChange={(s) => setD({ ...d, scopes: s })} />
          </Field>
        ) : (
          <Field label="Approved scopes" hint={waiting ? undefined : 'Scopes were approved in review and cannot be edited here.'}>
            <div className="adm-apps-scopes">{app.scopes.map((s) => <Chip key={s}>{s}</Chip>)}</div>
          </Field>
        )}
        {!draft && waiting && <p className="ez-meta adm-apps-wrap">{waiting.kind} {waiting.version} is waiting in the <Link to={`/apps/review?review=${waiting.id}`}>review queue</Link>.</p>}
        {!draft && !waiting && !asking && <div><Button size="sm" onClick={() => setAsking(true)}>Request scope change</Button></div>}
        {!draft && !waiting && asking && (
          <div className="adm-apps-request stack">
            <b className="ez-row-title">Request scope change</b>
            <p className="ez-meta adm-apps-wrap">The change goes to the review queue. Nothing changes for the {fmt(app.installs)} organizations that installed {app.name} until it is approved; they are then asked to approve any added scope.</p>
            <ScopePick value={scopes} onChange={setScopes} />
            <Field label="Why the scopes need to change"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: needed for the new order action in version 2.4" /></Field>
            <div className="row">
              <Button size="sm" onClick={() => { setAsking(false); setScopes(app.scopes); setNote('') }}>Cancel request</Button>
              <Button size="sm" icon={Send} disabled={scopes.length === 0 || sameSet(scopes, app.scopes) || note.trim().length < 4} onClick={sendScopes}>Send to review</Button>
            </div>
          </div>
        )}
      </div>
    </Drawer>
  )
}

/* ---------- catalog ---------- */
function Catalog({ apps, reviews }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All categories')
  const [st, setSt] = useState('Published')
  const [edit, setEdit] = useState(null)
  const [ask, setAsk] = useState(null) // { app, to: 'Published' | 'Unpublished' }
  const live = apps.filter(isLive)
  const inTab = (a) => (st === 'pending' ? !isLive(a) : a.status === st)
  const rows = apps.filter((a) => inTab(a) && (cat === 'All categories' || a.cat === cat) && `${a.name} ${a.dev}`.toLowerCase().includes(q.trim().toLowerCase()))
  const filtered = q.trim() || cat !== 'All categories'
  const submit = (a) => {
    const r = submitForReview(a.id)
    if (r) toast(`${a.name} sent to the review queue`, { label: 'Open review', onClick: () => navigate(`/apps/review?review=${r.id}`) })
  }
  const remove = (a) => { removeDraft(a.id); toastUndo(`Draft ${a.name} deleted`, () => restoreDraft(a)) }
  return (
    <>
      <KpiRow items={[
        { label: 'Published apps', value: live.filter((a) => a.status === 'Published').length },
        { label: 'Installs across 128 orgs', value: fmt(live.reduce((s, a) => s + a.installs, 0)) },
        { label: 'Partner apps', value: live.filter((a) => a.partner).length },
        { label: 'Waiting for review', value: reviews.filter((r) => !r.decision).length },
      ]} />
      <Panel pad={false} className="adm-apps-section">
        <div className="adm-apps-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps or developers" aria-label="Search apps or developers" />
          <Select value={cat} onChange={(e) => setCat(e.target.value)} options={['All categories', ...CATEGORIES]} aria-label="Category" />
          <Tabs value={st} onChange={setSt} items={[{ id: 'Published', label: 'Published' }, { id: 'Unpublished', label: 'Unpublished' }, { id: 'pending', label: 'Not live yet' }]} />
        </div>
        {rows.length === 0 ? (
          <Empty icon={Plug} title={filtered ? 'No apps match' : st === 'Unpublished' ? 'No unpublished apps' : st === 'pending' ? 'No drafts or apps in review' : 'No published apps'}
            action={filtered ? <Button size="sm" onClick={() => { setQ(''); setCat('All categories') }}>Clear filters</Button> : undefined}>
            {filtered ? 'Try another name or category.' : st === 'Unpublished' ? 'Apps you unpublish stay here and can be published again.' : st === 'pending' ? 'New apps start as a draft and go live after review.' : 'Publish an app to list it in Integrations.'}
          </Empty>
        ) : (
          <Table onRowClick={(a) => setEdit(a)} columns={[
            { key: 'name', label: 'App', render: (a) => <span className="adm-apps-name" title={a.desc}><AppIcon a={a} /><span className="ez-row-title">{a.name}</span></span> },
            { key: 'cat', label: 'Category' },
            { key: 'dev', label: 'Built by' },
            { key: 'scopes', label: 'Scopes', align: 'right', render: (a) => <span className="num" title={a.scopes.join(', ')}>{a.scopes.length}</span> },
            { key: 'installs', label: 'Installs', align: 'right', render: (a) => <span className="num">{fmt(a.installs)}</span> },
            { key: 'version', label: 'Version', render: (a) => <span className="mono">v{a.version}</span> },
            { key: 'status', label: 'Status', render: (a) => <Chip tone={sTone[a.status]}>{a.status}</Chip> },
            { key: 'act', label: '', align: 'right', render: (a) => (
              <div className="row adm-apps-acts" onClick={(e) => e.stopPropagation()}>
                {a.status === 'Published' && <Button size="sm" icon={EyeOff} onClick={() => setAsk({ app: a, to: 'Unpublished' })}>Unpublish</Button>}
                {a.status === 'Unpublished' && <Button size="sm" icon={Eye} onClick={() => setAsk({ app: a, to: 'Published' })}>Publish</Button>}
                {(a.status === 'Draft' || a.status === 'Rejected') && <Button size="sm" icon={Send} disabled={a.scopes.length === 0} onClick={() => submit(a)}>Submit for review</Button>}
                {a.status === 'In review' && <Button size="sm" onClick={() => navigate(`/apps/review?review=${pendingReviewFor(a.id, reviews)?.id ?? ''}`)}>Open review</Button>}
                <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Edit ${a.name}`} title="Edit" onClick={() => setEdit(a)} />
                {(a.status === 'Draft' || a.status === 'Rejected') && <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Delete draft ${a.name}`} title="Delete draft" onClick={() => remove(a)} />}
              </div>
            ) },
          ]} rows={rows} />
        )}
      </Panel>
      <p className="ez-meta adm-apps-wrap">The catalog lists the third-party apps in the dashboard's Integrations page. Channels are managed in <Link to="/channels/meta">Channel providers</Link> and payment gateways in <Link to="/payments/gateways">Payment gateways</Link>.</p>
      {edit && <AppEditor key={edit.id} app={apps.find((a) => a.id === edit.id) ?? edit} reviews={reviews} onClose={() => setEdit(null)} />}
      <ConfirmModal open={!!ask} onClose={() => setAsk(null)} danger={ask?.to === 'Unpublished'}
        title={ask ? `${ask.to === 'Published' ? 'Publish' : 'Unpublish'} ${ask.app.name}?` : ''}
        confirmLabel={ask?.to === 'Published' ? 'Publish app' : 'Unpublish app'}
        reasonPlaceholder={ask?.to === 'Published' ? 'For example: partner fixed the API version' : 'For example: partner API version retired'}
        body={ask && (ask.to === 'Published'
          ? <>{ask.app.name} v{ask.app.version} passed review earlier and is listed again for every organization, under {ask.app.cat}.</>
          : <>{ask.app.name} is no longer offered for new installs. The {fmt(ask.app.installs)} organizations that installed it keep using it.</>)}
        onConfirm={(reason) => { setAppStatus(ask.app.id, ask.to, reason); toast(`${ask.app.name} ${ask.to === 'Published' ? 'published' : 'unpublished'}`); setAsk(null) }} />
    </>
  )
}

/* ---------- installs ---------- */
function Installs({ apps, installs }) {
  const [orgs] = useOrgs()
  const [params, setParams] = useSearchParams()
  const wanted = params.get('org')
  const [org, setOrg] = useState(orgs.some((o) => o.id === wanted) ? wanted : 'acme')
  useEffect(() => { if (wanted && orgs.some((o) => o.id === wanted)) setOrg(wanted) }, [wanted]) // eslint-disable-line react-hooks/exhaustive-deps
  const [ask, setAsk] = useState(null)
  const o = orgs.find((x) => x.id === org) ?? orgs[0]
  const byApp = apps.filter((a) => isLive(a) && a.installs > 0).sort((a, b) => b.installs - a.installs)
  const orgApps = appsOfOrg(o.id, installs, apps)
  const pick = (id) => { setOrg(id); if (wanted) setParams({}, { replace: true }) }
  return (
    <div className="grid g21">
      <Panel title="Installs by app" pad={false}>
        {byApp.length === 0 ? <Empty icon={Plug} title="No installs yet">Installs show here once an organization connects an app.</Empty> : (
          <Table columns={[
            { key: 'name', label: 'App', render: (a) => <span className="adm-apps-name"><AppIcon a={a} /><span className="ez-row-title">{a.name}</span></span> },
            { key: 'bar', label: `Share of ${TOTAL_ORGS} orgs`, width: '30%', render: (a) => <Progress value={(a.installs / TOTAL_ORGS) * 100} /> },
            { key: 'installs', label: 'Installs', align: 'right', render: (a) => <span className="num">{fmt(a.installs)}</span> },
            { key: 'new', label: 'New 30d', align: 'right', render: (a) => <span className="num">+{Math.max(1, Math.round(a.installs * 0.08))}</span> },
            { key: 'un', label: 'Removed 30d', align: 'right', render: (a) => <span className="num muted">{Math.round(a.installs * 0.02)}</span> },
          ]} rows={byApp} />
        )}
      </Panel>
      <Panel title="By organization" pad={false}>
        <div className="adm-apps-toolbar">
          <SelectV value={o.id} onChange={pick} options={orgs.map((x) => ({ value: x.id, label: x.name }))} aria-label="Organization" />
          <span className="ez-meta">{orgApps.length} installed</span>
        </div>
        <div className="adm-apps-orgline"><OrgLink id={o.id} sub={o.domain} /><StatusChip status={o.status} /></div>
        {orgApps.length === 0 && <Empty icon={Plug} title="No apps installed">{o.name} has not connected an app from this catalog.</Empty>}
        {orgApps.map((a) => (
          <ListItem key={a.id} lead={<AppIcon a={a} />} title={a.name} sub={`${a.cat} · v${a.version}`}
            right={<Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Uninstall ${a.name} for ${o.name}`} title="Uninstall for this organization" onClick={() => setAsk({ app: a, org: o })} />} />
        ))}
      </Panel>
      <ConfirmModal open={!!ask} onClose={() => setAsk(null)} danger title={ask ? `Uninstall ${ask.app.name} for ${ask.org.name}?` : ''} confirmLabel="Uninstall app"
        reasonPlaceholder="For example: support request S-2291, owner cannot remove a broken connection"
        body={ask && <>Removes {ask.app.name} from <b>{ask.org.name}</b> and revokes its token. Data already synced into EzyDesk stays. {ask.org.owner} (owner) gets an email with your reason.</>}
        onConfirm={(reason) => { uninstallForOrg(ask.org.id, ask.app.id, reason); toast(`${ask.app.name} uninstalled for ${ask.org.name}`); setAsk(null) }} />
    </div>
  )
}

/* ---------- review queue ---------- */
const dTone = { Approved: 'ok', Rejected: 'bad', 'Changes requested': 'warn' }
const ASK = {
  Approved: { label: 'Approve and publish', placeholder: 'For example: checklist complete, security review passed' },
  'Changes requested': { label: 'Request changes', reasonLabel: 'What needs to change (sent to the developer)', placeholder: 'For example: add the third listing screenshot' },
  Rejected: { label: 'Reject submission', reasonLabel: 'Reason (sent to the developer, saved to the audit log)', placeholder: 'For example: scopes are wider than the app needs' },
}
function Review({ apps, reviews }) {
  const [params] = useSearchParams()
  const pending = reviews.filter((r) => !r.decision)
  const [sel, setSel] = useState(params.get('review') || pending[0]?.id)
  useEffect(() => { if (params.get('review')) setSel(params.get('review')) }, [params])
  const [ask, setAsk] = useState(null) // decision
  const r = reviews.find((x) => x.id === sel) ?? pending[0] ?? reviews[0]
  const app = r && apps.find((a) => a.id === r.app)
  const failing = r?.checks.filter(([, ok]) => !ok).length ?? 0
  const approveLabel = r?.kind === 'New app' ? 'Approve and publish' : r?.kind === 'Scope change' ? 'Approve scope change' : 'Approve update'
  const decide = (reason) => {
    decideReview(r.id, ask, reason)
    toast(ask === 'Approved' ? `${app.name} ${r.version} approved${r.kind === 'New app' ? ' and published' : ''}` : ask === 'Rejected' ? 'Submission rejected' : 'Changes requested')
    const next = reviews.find((x) => !x.decision && x.id !== r.id)
    if (next) setSel(next.id)
    setAsk(null)
  }
  if (reviews.length === 0) return <Panel><Empty icon={CircleCheck} title="No submissions">New apps, updates and scope changes waiting for approval show here.</Empty></Panel>
  return (
    <div className="adm-apps-queue">
      <Panel title="Submissions" pad={false}>
        {reviews.map((x) => {
          const a = apps.find((y) => y.id === x.app)
          if (!a) return null
          return <ListItem key={x.id} active={x.id === r?.id} onClick={() => setSel(x.id)} lead={<AppIcon a={a} />} title={`${a.name} ${x.version}`} sub={`${x.kind} · ${x.submitted}`}
            right={x.decision ? <Chip tone={dTone[x.decision]}>{x.decision}</Chip> : <Chip tone="info">Pending</Chip>} />
        })}
      </Panel>
      {r && app ? (
        <Panel title={`${app.name} ${r.version}`} actions={<Chip tone={r.kind === 'New app' ? 'info' : 'acc'}>{r.kind}</Chip>}>
          <div className="stack adm-apps-detail">
            <dl className="adm-apps-kv">
              <dt>Built by</dt><dd>{app.dev}</dd>
              <dt>Submitted</dt><dd>{r.submitted} by <span className="mono">{r.by}</span></dd>
              <dt>Category</dt><dd>{app.cat}</dd>
              <dt>What it does</dt><dd>{app.desc} {r.notes}</dd>
              {r.kind !== 'New app' && <><dt>Installed by</dt><dd>{fmt(app.installs)} of {TOTAL_ORGS} organizations</dd></>}
            </dl>
            <div>
              <h3 className="ez-row-title adm-apps-h">{r.kind === 'New app' ? 'Requested scopes' : 'Scope changes'}</h3>
              <div className="adm-apps-diff">
                {r.kind !== 'New app' && app.scopes.filter((s) => !r.scopesAdded.includes(s) && !r.scopesRemoved.includes(s)).map((s) => <span key={s} className="muted">  {s}</span>)}
                {r.scopesAdded.map((s) => <span key={s} className="add">+ {s}</span>)}
                {r.scopesRemoved.map((s) => <span key={s} className="del">- {s}</span>)}
              </div>
            </div>
            <div>
              <h3 className="ez-row-title adm-apps-h">Checklist</h3>
              {r.checks.map(([l, ok]) => <div key={l} className={cx('adm-apps-check', ok ? 'ok' : 'bad')}>{ok ? <CircleCheck aria-label="Met" /> : <CircleX aria-label="Not met" />}{l}</div>)}
            </div>
            {failing > 0 && !r.decision && <div className="adm-apps-banner"><TriangleAlert />{failing} checklist {failing === 1 ? 'item is' : 'items are'} not met. Request changes, or approve and explain why in the reason.</div>}
            {r.decision ? (
              <div className="adm-apps-banner done"><span><b>{r.decision}</b> by {r.decidedBy}, {r.decidedAt}{r.note && ` · ${r.note}`}</span></div>
            ) : (
              <div className="row wrap">
                <Button variant="primary" icon={CircleCheck} onClick={() => setAsk('Approved')}>{approveLabel}</Button>
                <Button onClick={() => setAsk('Changes requested')}>Request changes</Button>
                <Button variant="ghost" onClick={() => setAsk('Rejected')}>Reject submission</Button>
              </div>
            )}
          </div>
        </Panel>
      ) : <Panel><Empty icon={CircleCheck} title="Queue is empty" /></Panel>}
      <ConfirmModal open={!!ask} onClose={() => setAsk(null)} danger={ask === 'Rejected'}
        title={ask && r && app ? `${ask === 'Approved' ? 'Approve' : ask === 'Rejected' ? 'Reject' : 'Request changes to'} ${app.name} ${r.version}?` : ''}
        confirmLabel={ask === 'Approved' ? approveLabel : ASK[ask]?.label} reasonLabel={ASK[ask]?.reasonLabel} reasonPlaceholder={ASK[ask]?.placeholder}
        body={ask && r && app && (ask === 'Approved'
          ? r.kind === 'New app'
            ? <>{app.name} is listed in Integrations for every organization, under {app.cat}.</>
            : <>The {fmt(app.installs)} organizations that installed {app.name} get the change. {r.scopesAdded.length > 0 && 'Their admins are asked to approve the added scope before it is used.'}</>
          : ask === 'Rejected'
            ? <>The submission is closed. <span className="mono">{r.by}</span> gets your reason by email.</>
            : <><span className="mono">{r.by}</span> is emailed your note and can submit again.</>)}
        onConfirm={decide} />
    </div>
  )
}

const HEAD = {
  catalog: ['Catalog', 'Third-party apps organizations can install from Integrations'],
  installs: ['Installs', 'Where each app is installed'],
  review: ['Review queue', 'New apps, updates and scope changes waiting for approval'],
}
export default function Page({ page }) {
  const apps = useApps()
  const installs = useOrgInstalls()
  const reviews = useReviews()
  const [creating, setCreating] = useState(false)
  const [t, s] = HEAD[page] ?? HEAD.catalog
  return (
    <>
      <PageHeader title={t} subtitle={s} actions={(page === 'catalog' || !HEAD[page]) && <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Add app</Button>} />
      {page === 'installs' ? <Installs apps={apps} installs={installs} /> : page === 'review' ? <Review apps={apps} reviews={reviews} /> : <Catalog apps={apps} reviews={reviews} />}
      {creating && <AppEditor app={NEW_APP} reviews={reviews} onClose={() => setCreating(false)} />}
    </>
  )
}
