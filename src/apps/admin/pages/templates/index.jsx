import './templates.css'
import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, Pencil, Copy, Eye, EyeOff, Flag, Pause, Play, Trash2, LayoutTemplate, MessageSquareText, CircleCheck, CircleAlert, CircleX } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, KpiRow, Table, Tabs, Input, Select, Field, Textarea, Drawer, Empty, ListItem, Alert,
} from '../../../../components/ui'
import { ConfirmModal, OrgLink } from '../../admin-kit'
import { toast, toastUndo } from '../../Shell'
import { logAudit, findOrg } from '../../store'
import {
  LIBS, useLibrary, saveTemplate, addTemplate, duplicateTemplate, removeTemplate, restoreTemplate, setTemplateStatus,
  useWaTemplates, flagWaTemplate, clearWaFlag, restoreWaFlag, pauseWaTemplate, resumeWaTemplate, repauseWaTemplate,
  checksFor, checksFailed, pipelineOf, twilioStatus,
} from './store'

/* ---------- libraries (data and state in ./store) ---------- */
function Editor({ lib, item, onClose, onSave }) {
  const [d, setD] = useState(item)
  return (
    <Drawer open onClose={onClose} title={item.id ? `Edit ${lib.noun}` : `New ${lib.noun}`}
      footer={<>
        <Button onClick={onClose} className="adm-templates-left">Cancel</Button>
        <Button disabled={!d.name.trim()} onClick={() => onSave({ ...d, status: item.status === 'Published' ? 'Published' : 'Draft' })}>{item.status === 'Published' ? 'Save changes' : 'Save draft'}</Button>
        {item.status !== 'Published' && <Button variant="primary" disabled={!d.name.trim() || !d.content.trim()} onClick={() => onSave({ ...d, status: 'Published' })}>Save and publish</Button>}
      </>}>
      <div className="stack">
        <Field label="Name"><Input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></Field>
        <Field label="Category"><Select value={d.cat} onChange={(e) => setD({ ...d, cat: e.target.value })} options={lib.cats} /></Field>
        <Field label="Description" hint="Shown in the template picker."><Input value={d.desc} onChange={(e) => setD({ ...d, desc: e.target.value })} /></Field>
        <Field label={lib.contentLabel} hint={item.status === 'Published' ? `Saving updates the template for new uses. ${item.used} orgs already copied it and are not changed.` : 'Variables in double braces are filled in by the org.'}>
          <Textarea className="adm-templates-code" value={d.content} onChange={(e) => setD({ ...d, content: e.target.value })} />
        </Field>
      </div>
    </Drawer>
  )
}

function Library({ libKey, lib, editing, setEditing }) {
  const items = useLibrary(libKey)
  const [q, setQ] = useState('')
  const [st, setSt] = useState('all')
  const [del, setDel] = useState(null)
  const rows = items.filter((i) => (st === 'all' || i.status === st) && `${i.name} ${i.cat}`.toLowerCase().includes(q.trim().toLowerCase()))
  const filtered = q.trim() || st !== 'all'
  const setStatus = (r, status) => {
    setTemplateStatus(libKey, r.id, status)
    toastUndo(status === 'Published' ? `${r.name} published` : `${r.name} unpublished`, () => setTemplateStatus(libKey, r.id, r.status, r.updated))
  }
  const duplicate = (r) => { const copy = duplicateTemplate(libKey, r); toastUndo('Duplicated as a draft', () => removeTemplate(libKey, copy.id)) }
  const remove = (r) => {
    const gone = removeTemplate(libKey, r.id)
    if (!gone) return
    if (r.status === 'Published') logAudit({ action: 'Template deleted', target: r.name, detail: lib.title, before: { status: r.status }, after: { status: 'Deleted' } })
    toastUndo(`${r.name} deleted`, () => restoreTemplate(libKey, gone.item, gone.index))
  }
  return (
    <>
      <KpiRow items={[
        { label: 'Published', value: items.filter((i) => i.status === 'Published').length },
        { label: 'Drafts', value: items.filter((i) => i.status === 'Draft').length },
        { label: 'Copies in use', value: items.reduce((s, i) => s + i.used, 0) },
        { label: 'Most used', value: [...items].sort((a, b) => b.used - a.used)[0]?.name.split(' ').slice(0, 3).join(' ') ?? '–' },
      ]} />
      <Panel pad={false} className="adm-templates-section">
        <div className="adm-templates-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates" aria-label="Search templates" />
          <Tabs value={st} onChange={setSt} items={[{ id: 'all', label: 'All' }, { id: 'Published', label: 'Published' }, { id: 'Draft', label: 'Drafts' }, { id: 'Unpublished', label: 'Unpublished' }]} />
        </div>
        {rows.length === 0 ? (
          <Empty icon={LayoutTemplate} title={filtered ? 'No templates match' : 'No templates yet'}
            action={filtered ? <Button size="sm" onClick={() => { setQ(''); setSt('all') }}>Clear filters</Button> : undefined}>
            {filtered ? 'Try another name or status.' : `Add the first ${lib.noun} with New template.`}
          </Empty>
        ) : (
          <Table onRowClick={(r) => setEditing(r)} columns={[
            { key: 'name', label: 'Template', render: (r) => <span className="ez-row-title" title={r.desc}>{r.name}</span> },
            { key: 'cat', label: 'Category', render: (r) => <Chip>{r.cat}</Chip> },
            { key: 'used', label: 'Orgs using', align: 'right', render: (r) => <span className="num">{r.used}</span> },
            { key: 'updated', label: 'Updated', render: (r) => <span className="ez-meta">{r.updated}</span> },
            { key: 'status', label: 'Status', render: (r) => <Chip tone={{ Published: 'ok', Draft: 'info' }[r.status]}>{r.status}</Chip> },
            { key: 'act', label: '', align: 'right', render: (r) => (
              <div className="row adm-templates-acts" onClick={(e) => e.stopPropagation()}>
                {r.status === 'Published'
                  ? <Button size="sm" icon={EyeOff} onClick={() => setStatus(r, 'Unpublished')}>Unpublish</Button>
                  : <Button size="sm" icon={Eye} disabled={!r.content.trim()} onClick={() => setStatus(r, 'Published')}>Publish</Button>}
                <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Edit ${r.name}`} title="Edit" onClick={() => setEditing(r)} />
                <Button size="sm" variant="ghost" iconOnly icon={Copy} aria-label={`Duplicate ${r.name}`} title="Duplicate" onClick={() => duplicate(r)} />
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Delete ${r.name}`} title="Delete" onClick={() => (r.status === 'Published' ? setDel(r) : remove(r))} />
              </div>
            ) },
          ]} rows={rows} />
        )}
      </Panel>
      {editing && <Editor key={editing.id ?? 'new'} lib={lib} item={editing} onClose={() => setEditing(null)} onSave={(d) => {
        if (d.id) saveTemplate(libKey, d); else addTemplate(libKey, d)
        setEditing(null); toast(d.status === 'Published' ? 'Template saved and published' : 'Draft saved')
      }} />}
      <ConfirmModal open={!!del} onClose={() => setDel(null)} danger reason={false} title={del ? `Delete ${del.name}?` : ''} confirmLabel="Delete template"
        body={del && <>The template leaves the picker for every organization. The {del.used} organizations that already added it keep their copy.</>}
        onConfirm={() => { remove(del); setDel(null) }} />
    </>
  )
}

/* ---------- WhatsApp templates ---------- */
// Meta reviews every template. Staff do not approve anything here: they see what organizations submitted and
// Meta's status, and can flag a template to its owner or pause it when it breaks policy.
const META_TONE = { Approved: 'ok', Pending: 'warn', Rejected: 'bad' }
const ASK = {
  flag: { title: (t) => `Flag ${t.name}?`, label: 'Flag template', placeholder: 'For example: promotional content in the Utility category; ask them to resubmit as Marketing',
    body: (t, org) => <>The owner of {org} gets an email with your note. The template stays as it is with Meta and can still be sent.</> },
  pause: { title: (t) => `Pause ${t.name}?`, label: 'Pause template', danger: true, placeholder: 'For example: sent to contacts who did not opt in; 14 spam reports',
    body: (t, org) => <>EzyDesk stops sending this template for {org} until someone resumes it here. Meta's status does not change. The owner gets an email with your reason.</> },
}

const CHECK_ICON = { pass: CircleCheck, warn: CircleAlert, fail: CircleX }
/** Provider steps, left to right. */
function Pipeline({ t }) {
  return (
    <ol className="adm-templates-pipe" aria-label="Review steps">
      {pipelineOf(t).map((s) => <li key={s.label} className={s.state}><b>{s.label}</b><small>{s.at}</small></li>)}
    </ol>
  )
}
/** Automatic checks run when the org submitted. */
function Checks({ t }) {
  return (
    <ul className="adm-templates-checks">
      {checksFor(t).map((c) => { const I = CHECK_ICON[c.result]; return <li key={c.id} className={c.result}><I aria-hidden="true" /><b>{c.label}</b><span className="muted">{c.detail}</span></li> })}
    </ul>
  )
}

function Body({ text }) {
  return text.split(/(\{\{\d+\}\})/).map((p, i) => (/^\{\{\d+\}\}$/.test(p) ? <span key={i} className="var">{p}</span> : <Fragment key={i}>{p}</Fragment>))
}

function WhatsApp() {
  const items = useWaTemplates()
  const [tab, setTab] = useState('all')
  const [sel, setSel] = useState(items[0]?.id)
  const [ask, setAsk] = useState(null) // 'flag' | 'pause'
  const needsLook = (i) => !i.paused && (i.flag || checksFailed(i))
  const list = items.filter((i) => (tab === 'look' ? needsLook(i) : tab === 'paused' ? !!i.paused : true))
  const t = list.find((i) => i.id === sel) ?? list[0]
  const org = t ? findOrg(t.org)?.name ?? t.org : ''
  const unflag = () => { const was = clearWaFlag(t.id); if (was) toastUndo(`Flag removed from ${t.name}`, () => restoreWaFlag(t.id, was)) }
  const resume = () => { const was = resumeWaTemplate(t.id); if (was) toastUndo(`${t.name} resumed for ${org}`, () => repauseWaTemplate(t.id, was)) }
  const confirm = (reason) => {
    if (ask === 'flag') { flagWaTemplate(t.id, reason); toast(`${t.name} flagged. ${org} owner emailed.`) } else { pauseWaTemplate(t.id, reason); toast(`${t.name} paused for ${org}`) }
    setAsk(null)
  }
  return (
    <>
      <Alert tone="info" className="adm-templates-note">Meta reviews every template. EzyDesk runs automatic checks when an organization submits and passes the template straight on to Twilio or Meta; it never holds one for staff approval. Delivery rates are in <Link to="/channels/meta">Channel providers, Meta</Link>.</Alert>
      <Panel pad={false} className="adm-templates-section">
        <div className="adm-templates-toolbar"><Tabs value={tab} onChange={setTab} items={[{ id: 'all', label: 'All submitted' }, { id: 'look', label: 'Needs a look' }, { id: 'paused', label: 'Paused' }]} /></div>
        {!t ? (
          <Empty icon={MessageSquareText} title={tab === 'look' ? 'Nothing needs a look' : tab === 'paused' ? 'No paused templates' : 'No templates submitted'}>
            {tab === 'look' ? 'Templates that fail the automatic check or that staff flagged show here.' : tab === 'paused' ? 'Templates staff paused for breaking policy show here.' : 'Templates organizations submit to Meta show here.'}
          </Empty>
        ) : (
          <div className="adm-templates-wa">
            <div className="adm-templates-list">
              {list.map((i) => (
                <ListItem key={i.id} active={i.id === t.id} onClick={() => setSel(i.id)} title={<span className="mono">{i.name}</span>} sub={`${findOrg(i.org)?.name ?? i.org} · ${i.lang} · ${i.submitted}`}
                  right={i.paused ? <Chip tone="bad">Paused</Chip> : <Chip tone={META_TONE[i.meta]}>{i.meta}</Chip>} />
              ))}
            </div>
            <div className="stack adm-templates-detail">
              <div className="row wrap"><b className="ez-row-title mono grow">{t.name}</b><Chip>{t.category}</Chip><Chip>{t.lang}</Chip></div>
              <dl className="adm-templates-kv">
                <dt>Organization</dt><dd><OrgLink id={t.org} /></dd>
                <dt>Provider</dt><dd>{t.via}{twilioStatus(t) && <span className="muted"> · Twilio status <span className="mono">{twilioStatus(t)}</span></span>}</dd>
                <dt>Sample values</dt><dd>{t.samples.length === 0 ? <span className="muted">None</span> : <span className="row wrap">{t.samples.map((s, i) => <Chip key={i}>{`{{${i + 1}}}`} = {s}</Chip>)}</span>}</dd>
              </dl>
              <Pipeline t={t} />
              {t.meta === 'Rejected' && <Alert tone="danger">Meta rejected it: {t.metaReason}{t.metaCode && <> (<span className="mono">{t.metaCode}</span>)</>}. The organization edits it and submits it again from Settings, Channels.</Alert>}
              <div><b className="ez-section-title">Automatic checks</b><Checks t={t} /></div>
              {t.flag && <div className="adm-templates-banner"><Flag /><span className="grow">Flagged by {t.flag.by}, {t.flag.at}: {t.flag.reason}</span></div>}
              {t.paused && <div className="adm-templates-banner bad"><Pause /><span className="grow">Paused by {t.paused.by}, {t.paused.at}: {t.paused.reason}</span></div>}
              <div className="adm-templates-phone">
                <div className="adm-templates-bubble">
                  {t.header && <div className="hd">{t.header}</div>}
                  <div><Body text={t.body} /></div>
                  {t.footer && <div className="ft">{t.footer}</div>}
                </div>
                {t.buttons.length > 0 && <div className="adm-templates-btns">{t.buttons.map((b) => <span key={b}>{b}</span>)}</div>}
              </div>
              <div className="row wrap">
                {t.flag ? <Button icon={Flag} onClick={unflag}>Remove flag</Button> : <Button icon={Flag} onClick={() => setAsk('flag')}>Flag template</Button>}
                {t.paused ? <Button icon={Play} onClick={resume}>Resume template</Button> : <Button variant="danger" icon={Pause} onClick={() => setAsk('pause')}>Pause template</Button>}
              </div>
            </div>
          </div>
        )}
      </Panel>
      <ConfirmModal open={!!ask && !!t} onClose={() => setAsk(null)} danger={ASK[ask]?.danger} title={ask && t ? ASK[ask].title(t) : ''} confirmLabel={ASK[ask]?.label}
        reasonLabel="Reason (emailed to the owner, saved to the audit log)" reasonPlaceholder={ASK[ask]?.placeholder} body={ask && t && ASK[ask].body(t, org)} onConfirm={confirm} />
    </>
  )
}

export default function Page({ page }) {
  const [editing, setEditing] = useState(null)
  useEffect(() => setEditing(null), [page])
  const lib = LIBS[page]
  return (
    <>
      {lib
        ? <PageHeader title={lib.title} subtitle={lib.sub} actions={<Button variant="primary" icon={Plus} onClick={() => setEditing({ name: '', cat: lib.cats[0], desc: '', content: '', status: 'Draft', used: 0 })}>New template</Button>} />
        : <PageHeader title="WhatsApp templates" subtitle="Templates organizations submitted to Meta, with Meta's review status" />}
      {lib ? <Library key={page} libKey={page} lib={lib} editing={editing} setEditing={setEditing} /> : <WhatsApp />}
    </>
  )
}
