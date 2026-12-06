import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Pin, BellRing, Megaphone, Check, Pencil, Trash2, Undo2, Settings } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, Tabs, Drawer, Modal, Confirm, Field, Input, Textarea, Select, Switch, Progress, ListItem, Empty, Segmented } from '../../components/ui'
import { toast, toastUndo } from '../settings/toast'
import { ME } from '../../data/mock'
import { DEMO } from '../../data/clock'
import {
  useAnnouncements, announceStore, AUDIENCE_VALUES, pickAudience, acknowledge, markSeen, saveAnnouncement, setAnnouncementStatus,
  removeAnnouncement, restoreAnnouncements, expiresLabel, publishLabel,
  useAnnounceSettings, announceSettingsStore, canRequireAck, ACK_LEVELS,
} from './store'
import { Linked } from './links'

const EMPTY = { title: '', body: '', target: 'Shift', value: 'Evening', when: 'now', publishAt: '2026-11-19T09:00', expires: '2026-11-30', pin: false, urgent: false, ack: true }
const TAB_EMPTY = {
  published: ['Nothing published', 'Announcements your team can see show here.'],
  scheduled: ['Nothing scheduled', 'Pick "Schedule" when you write an announcement to publish it later.'],
  draft: ['No drafts', 'Save an announcement as a draft to finish it later.'],
}

export default function Announcements() {
  const items = useAnnouncements()
  const [params, setParams] = useSearchParams()
  const linked = items.find((x) => x.id === params.get('id'))
  // ?id=a1 (from My work): open that announcement on its tab and keep its row highlighted.
  const [tab, setTab] = useState(linked?.status ?? 'published')
  const [open, setOpen] = useState(linked?.id ?? null)
  const [highlight, setHighlight] = useState(linked?.id ?? null)
  useEffect(() => {
    const id = params.get('id')
    const x = announceStore.get().find((i) => i.id === id)
    if (!x) return
    setTab(x.status); setOpen(x.id); setHighlight(x.id)
    requestAnimationFrame(() => document.querySelector('.list-item[aria-current="true"]')?.scrollIntoView({ block: 'center' }))
  }, [params])
  useEffect(() => { if (open) markSeen(open) }, [open])
  const close = () => { setOpen(null); if (params.get('id')) setParams({}, { replace: true }) }
  const [compose, setCompose] = useState(null) // null | 'new' | announcement id being edited
  const [form, setForm] = useState(EMPTY)
  const [reminded, setReminded] = useState({})
  const [deleting, setDeleting] = useState(null)
  const navigate = useNavigate()
  const settings = useAnnounceSettings()
  const [setup, setSetup] = useState(false)
  const mayAck = canRequireAck(ME.name, settings.ackBy)
  // Reader's feed order: posts waiting for my acknowledgement first, then pinned, then the rest (Deputy News Feed).
  const needsMe = (x) => x.status === 'published' && x.ack && x.audienceList.includes(ME.name) && !x.acked.includes(ME.name)
  const list = items.filter((i) => i.status === tab).map((x, i) => [x, i])
    .sort(([a, i], [b, j]) => Number(needsMe(b)) - Number(needsMe(a)) || Number(b.pinned) - Number(a.pinned) || i - j).map(([x]) => x)
  const a = items.find((x) => x.id === open)

  const startNew = () => { setForm({ ...EMPTY, ack: mayAck }); setCompose('new') }
  const startEdit = (x) => {
    setForm({ title: x.title, body: x.body, target: x.target, value: x.value, when: x.status === 'scheduled' ? 'later' : 'now', publishAt: x.publishAt ?? EMPTY.publishAt, expires: x.expires ?? '', pin: x.pinned, urgent: x.urgent, ack: x.ack })
    setCompose(x.id)
  }
  const editing = compose && compose !== 'new' ? items.find((x) => x.id === compose) : null
  const reach = pickAudience(form.target, form.value).length
  const save = (asDraft) => {
    const before = announceStore.get()
    const status = asDraft ? 'draft' : form.when === 'now' ? 'published' : 'scheduled'
    const id = saveAnnouncement(mayAck ? form : { ...form, ack: false }, status, editing?.id)
    setTab(status); setCompose(null); setHighlight(id); setOpen(null)
    const undo = () => restoreAnnouncements(before)
    if (status === 'draft') toast('Draft saved')
    else if (status === 'scheduled') toastUndo(`Scheduled for ${publishLabel(form.publishAt)}`, undo)
    else if (editing?.status === 'published') toast('Announcement updated')
    else toastUndo(`Published to ${reach} ${reach === 1 ? 'person' : 'people'}${form.target === 'Shift' ? `. Shown when they start the ${form.value} shift.` : ''}`, undo)
  }
  const publishNow = (x) => {
    const before = announceStore.get()
    setAnnouncementStatus(x.id, 'published'); setOpen(null); setTab('published'); setHighlight(x.id)
    toastUndo(`Published to ${x.audienceList.length} people`, () => restoreAnnouncements(before))
  }
  const unpublish = (x) => {
    const before = announceStore.get()
    setAnnouncementStatus(x.id, 'draft'); setOpen(null)
    toastUndo('Unpublished and moved to Drafts', () => restoreAnnouncements(before))
  }
  const remove = () => { removeAnnouncement(deleting.id); setOpen(null); toast('Announcement deleted') }
  const ack = (x) => { acknowledge(x.id); toastUndo('Acknowledged', () => acknowledge(x.id, false)) }
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const invalidLater = form.when === 'later' && (!form.publishAt || form.publishAt.slice(0, 10) < DEMO.dateKey)
  const invalidExpiry = !!form.expires && form.expires < (form.when === 'later' && form.publishAt ? form.publishAt.slice(0, 10) : DEMO.dateKey)
  const subOf = (x) => `${x.audience} · ${x.status === 'scheduled' ? `Publishes ${x.when}` : x.when} · ${x.expires ? `expires ${expiresLabel(x.expires)}` : 'no expiry'}`

  return (
    <div>
      <PageHeader title="Announcements" subtitle="Targeted updates with acknowledgement tracking"
        actions={<>
          <Button size="sm" variant="ghost" iconOnly icon={Settings} aria-label="Announcement settings" title="Announcement settings" onClick={() => setSetup(true)} />
          <Button size="sm" variant="primary" icon={Plus} onClick={startNew}>New announcement</Button>
        </>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'published', label: 'Published' }, { id: 'scheduled', label: 'Scheduled' }, { id: 'draft', label: 'Drafts' },
      ]} />

      <Panel pad={false}>
        {list.length === 0 && <Empty icon={Megaphone} title={TAB_EMPTY[tab][0]} action={<Button icon={Plus} onClick={startNew}>New announcement</Button>}>{TAB_EMPTY[tab][1]}</Empty>}
        {list.map((x) => {
          const aud = x.audienceList
          const mineOpen = x.status === 'published' && x.ack && aud.includes(ME.name) && !x.acked.includes(ME.name)
          return (
            <ListItem key={x.id} onClick={() => { setOpen(x.id); setHighlight(x.id) }} active={highlight === x.id}
              lead={<Avatar name={x.by} size={32} />}
              title={<span className="row">{x.pinned && <Pin size={14} strokeWidth={1.8} aria-label="Pinned" className="muted" />}<span className="truncate">{x.title}</span>{x.urgent && <Chip tone="bad">Urgent</Chip>}{mineOpen && <Chip tone="warn">Needs your acknowledgement</Chip>}</span>}
              sub={subOf(x)}
              right={x.status === 'published' ? (
                <div className="stack sm team-ack">
                  <span className="xs muted ez-mono">{x.ack ? `${x.acked.length}/${aud.length} acknowledged` : `${x.seen.length}/${aud.length} seen`}</span>
                  <Progress value={((x.ack ? x.acked.length : x.seen.length) / Math.max(1, aud.length)) * 100} />
                </div>
              ) : null} />
          )
        })}
      </Panel>

      <Drawer open={!!a} onClose={close} title="Announcement"
        footer={a && (a.status !== 'published'
          ? <Button variant="primary" onClick={() => publishNow(a)}>Publish now</Button>
          : a.ack && a.audienceList.includes(ME.name)
            ? (a.acked.includes(ME.name)
              ? <span className="xs ok row"><Check size={14} strokeWidth={1.8} aria-hidden="true" />You acknowledged this</span>
              : <Button variant="primary" icon={Check} onClick={() => ack(a)}>Acknowledge</Button>)
            : null)}>
        {a && (() => {
          const aud = a.audienceList
          const missing = aud.filter((p) => !(a.ack ? a.acked : a.seen).includes(p))
          return (
            <div className="stack">
              <div>
                {(a.pinned || a.urgent) && (
                  <div className="row wrap team-sub-title">
                    {a.pinned && <Chip><Pin size={12} strokeWidth={1.8} aria-hidden="true" />Pinned</Chip>}{a.urgent && <Chip tone="bad">Urgent</Chip>}
                  </div>
                )}
                <h3 className="ez-section-title">{a.title}</h3>
                <div className="xs muted team-profile-mail">{a.by} · {subOf(a)}</div>
                <div className="row wrap team-ann-actions">
                  <Button size="sm" icon={Pencil} onClick={() => startEdit(a)}>Edit</Button>
                  {a.status === 'published' && <Button size="sm" variant="ghost" icon={Undo2} onClick={() => unpublish(a)}>Unpublish</Button>}
                  <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDeleting(a)}>Delete</Button>
                </div>
              </div>
              <p className="small"><Linked text={a.body} /></p>
              {/Refund runbook/.test(a.body) && <div><Button size="sm" variant="ghost" onClick={() => navigate('/docs/support?doc=refund-runbook')}>Open Refund runbook</Button></div>}
              {a.target === 'Shift' && <div className="xs muted">Shown to each member when they start that shift.</div>}
              {a.status === 'published' && (
                <>
                  <div className="team-stats">
                    <div className="team-stat"><small>Audience</small><b>{aud.length}</b></div>
                    <div className="team-stat"><small>Seen</small><b>{a.seen.length}</b></div>
                    <div className="team-stat"><small>Acknowledged</small><b>{a.ack ? a.acked.length : '—'}</b></div>
                  </div>
                  <div>
                    <div className="row between team-sub-title">
                      <span className="small strong">{a.ack ? 'Not acknowledged yet' : 'Not seen yet'}</span>
                      {missing.length > 0 && <Button size="sm" icon={BellRing} disabled={reminded[a.id]} onClick={() => { setReminded((r) => ({ ...r, [a.id]: true })); toast(`Reminder sent to ${missing.length} ${missing.length === 1 ? 'person' : 'people'}`) }}>{reminded[a.id] ? 'Reminder sent' : 'Remind all'}</Button>}
                    </div>
                    {missing.length === 0 ? <div className="small muted">Everyone is done.</div> : missing.map((p) => (
                      <div key={p} className="row small team-missing"><Avatar name={p} size={24} />{p === ME.name ? 'You' : p}<span className="grow" /><span className="xs muted">{a.seen.includes(p) ? 'Seen' : 'Not opened'}</span></div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )
        })()}
      </Drawer>

      <Modal open={setup} onClose={() => setSetup(false)} title="Announcement settings"
        footer={<Button variant="primary" onClick={() => setSetup(false)}>Done</Button>}>
        <Field label="Who can require acknowledgement" hint="Others can still post; their posts are read-only updates.">
          <Select options={ACK_LEVELS} value={settings.ackBy} onChange={(e) => { announceSettingsStore.set((x) => ({ ...x, ackBy: e.target.value })); toast(`${e.target.value} can now require acknowledgement`) }} />
        </Field>
      </Modal>

      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete announcement?" confirmLabel="Delete announcement" danger>
        “{deleting?.title}” is removed for everyone, with its acknowledgements. This cannot be undone.
      </Confirm>

      <Modal open={!!compose} onClose={() => setCompose(null)} title={editing ? 'Edit announcement' : 'New announcement'} width={580}
        footer={<>
          {(!editing || editing.status === 'draft') && <Button variant="ghost" disabled={!form.title.trim()} onClick={() => save(true)}>Save draft</Button>}
          <span className="grow" />
          <Button onClick={() => setCompose(null)}>Cancel</Button>
          <Button variant="primary" disabled={!form.title.trim() || invalidLater || invalidExpiry} onClick={() => save(false)}>
            {editing?.status === 'published' && form.when === 'now' ? 'Save changes' : form.when === 'now' ? 'Publish' : 'Schedule'}</Button>
        </>}>
        <div className="stack">
          <Field label="Title"><Input value={form.title} onChange={set('title')} placeholder="Short and specific" /></Field>
          <Field label="Message"><Textarea value={form.body} onChange={set('body')} /></Field>
          <div className="grid g2">
            <Field label="Audience"><Select options={Object.keys(AUDIENCE_VALUES)} value={form.target} onChange={(e) => setForm((f) => ({ ...f, target: e.target.value, value: AUDIENCE_VALUES[e.target.value][0] }))} /></Field>
            <Field label={form.target} hint={`${reach} ${reach === 1 ? 'person' : 'people'}`}><Select options={[...new Set([...AUDIENCE_VALUES[form.target], form.value])]} value={form.value} onChange={set('value')} /></Field>
          </div>
          {form.target === 'Shift' && <div className="xs muted">Members see it when they start the {form.value} shift.</div>}
          <div className="grid g2">
            <Field label="Publish"><Segmented items={[{ id: 'now', label: 'Now' }, { id: 'later', label: 'Schedule' }]} value={form.when} onChange={set('when')} /></Field>
            <Field label="Expires" hint="Leave empty to keep it until you unpublish." error={invalidExpiry ? 'Must be after it is published' : null}><Input type="date" min={DEMO.dateKey} value={form.expires} onChange={set('expires')} /></Field>
          </div>
          {form.when === 'later' && <Field label="Publish at" error={invalidLater ? 'Pick a time from today on' : null}><Input type="datetime-local" min={`${DEMO.dateKey}T${DEMO.time}`} value={form.publishAt} onChange={set('publishAt')} /></Field>}
          <div className="stack sm small">
            <div className="row">
              <span className="grow">Require acknowledgement{!mayAck && <span className="xs muted"> · only {settings.ackBy.toLowerCase()} can turn this on</span>}</span>
              {mayAck ? <Switch on={form.ack} onChange={set('ack')} label="Require acknowledgement" /> : <span className="xs muted">Off</span>}
            </div>
            {form.ack && <div className="xs muted">Posts that need acknowledgement go to the top of each reader's feed until they acknowledge.</div>}
            <div className="row"><span className="grow">Pin to top</span><Switch on={form.pin} onChange={set('pin')} label="Pin" /></div>
            <div className="row"><span className="grow">Mark as urgent</span><Switch on={form.urgent} onChange={set('urgent')} label="Urgent" /></div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
