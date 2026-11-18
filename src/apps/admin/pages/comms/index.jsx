import './comms.css'
import { useEffect, useState } from 'react'
import { CircleCheck, Plus, Send, Copy, Square, Pencil, TriangleAlert, Wrench, ExternalLink, Trash2, Mail, CalendarClock } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Panel, KpiRow, Table, Tabs, Segmented, Input, Select, Field, Textarea, Modal, Drawer, Progress, Empty, ListItem,
} from '../../../../components/ui'
import { ORGS } from '../../data'

/* ---------- helpers ---------- */
function useToast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 2800); return () => clearTimeout(t) }, [msg])
  return [msg ? <div className="adm-comms-toast" role="status"><CircleCheck />{msg}</div> : null, setMsg]
}
function Confirm({ c, onClose }) {
  const [reason, setReason] = useState('')
  if (!c) return null
  return (
    <Modal open onClose={onClose} title={c.title} width={470}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={c.danger ? 'danger' : 'primary'} disabled={c.reason && !reason.trim()} onClick={() => { c.onYes(reason.trim()); onClose() }}>{c.label}</Button></>}>
      <div className="stack">
        <div style={{ fontSize: 13.5 }}>{c.body}</div>
        {c.reason && <Field label={c.reasonLabel ?? 'Reason'}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} style={{ minHeight: 70 }} /></Field>}
      </div>
    </Modal>
  )
}
function Pick({ options, value, onChange, labels = {} }) {
  const flip = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])
  return <div className="adm-comms-pick">{options.map((o) => <label key={o} className={value.includes(o) ? 'on' : ''}><input type="checkbox" checked={value.includes(o)} onChange={() => flip(o)} />{labels[o] ?? o}</label>)}</div>
}
const TYPES = [...new Set(ORGS.map((o) => o.type))]
const COUNTRIES = [...new Set(ORGS.map((o) => o.country))]
const STATUSES = ['active', 'trial', 'at-risk', 'suspended']
const STATUS_LABEL = { active: 'Active', trial: 'In trial', 'at-risk': 'At risk', suspended: 'Suspended' }
const matchOrgs = (a) => ORGS.filter((o) => (!a.types.length || a.types.includes(o.type)) && (!a.countries.length || a.countries.includes(o.country)) && (!a.statuses.length || a.statuses.includes(o.status)))
const audienceText = (a) => {
  const parts = [a.types.length ? a.types.join(', ') : 'All org types', a.countries.length ? a.countries.join(', ') : 'all countries', a.statuses.length ? a.statuses.map((s) => STATUS_LABEL[s].toLowerCase()).join(', ') : 'any status']
  return `${parts.join(' · ')} · ${a.roles}`
}
const scale = (n) => Math.round((n / ORGS.length) * 128)

function AudienceFields({ a, setA }) {
  const m = matchOrgs(a)
  return (
    <>
      <Field label="Org type"><Pick options={TYPES} value={a.types} onChange={(v) => setA({ ...a, types: v })} /></Field>
      <Field label="Country"><Pick options={COUNTRIES} value={a.countries} onChange={(v) => setA({ ...a, countries: v })} /></Field>
      <Field label="Org status"><Pick options={STATUSES} labels={STATUS_LABEL} value={a.statuses} onChange={(v) => setA({ ...a, statuses: v })} /></Field>
      <Field label="Who sees it"><Select value={a.roles} onChange={(e) => setA({ ...a, roles: e.target.value })} options={['Owners only', 'Owners and admins', 'Everyone in the org']} /></Field>
      <div className="adm-comms-est">
        <b>About {scale(m.length)} of 128 orgs</b> match. Nothing selected in a group means everyone.
        {m.length > 0 && <div className="muted" style={{ marginTop: 4 }}>For example: {m.slice(0, 4).map((o) => o.name).join(', ')}{m.length > 4 && ' and more'}</div>}
      </div>
    </>
  )
}

/* ---------- announcements ---------- */
const ALL = { types: [], countries: [], statuses: [], roles: 'Owners and admins' }
const ANN = [
  { id: 'a1', title: 'Payment links in chat are here', body: 'Send a payment request from the composer. Works with ShurjoPay, SSLCommerz, bKash and Stripe.', type: 'Banner', aud: { types: ['Ecommerce', 'SaaS + Ecommerce'], countries: [], statuses: ['active', 'trial'], roles: 'Owners and admins' }, when: 'Since 10 Nov', status: 'Live', reach: 46, seen: 38, clicked: 14 },
  { id: 'a2', title: 'Scheduled maintenance on 23 Nov', body: 'Email sending may be delayed for up to 30 minutes between 02:00 and 02:30 UTC.', type: 'Banner', aud: { ...ALL, roles: 'Everyone in the org' }, when: '20 Nov 09:00', status: 'Scheduled', reach: 128, seen: 0, clicked: 0 },
  { id: 'a3', title: 'Your trial ends soon: book a setup call', body: 'Get a 30-minute call with our team to finish setting up channels and automations.', type: 'Modal', aud: { types: [], countries: [], statuses: ['trial'], roles: 'Owners only' }, when: 'Since 1 Nov', status: 'Live', reach: 14, seen: 12, clicked: 6 },
  { id: 'a4', title: 'Instagram story mentions now land in the inbox', body: 'Story replies and mentions arrive as conversations with the story attached.', type: 'Inbox message', aud: ALL, when: '28 Oct to 7 Nov', status: 'Ended', reach: 128, seen: 104, clicked: 41 },
  { id: 'a5', title: 'WhatsApp via Twilio (beta)', body: 'Connect WhatsApp through your Twilio account as a second route.', type: 'Banner', aud: { ...ALL, countries: [] }, when: 'Not scheduled', status: 'Draft', reach: 0, seen: 0, clicked: 0 },
]
const annTone = { Live: 'ok', Scheduled: 'info', Draft: undefined, Ended: undefined }

function AnnComposer({ init, onClose, onSave }) {
  const [d, setD] = useState(init)
  const [when, setWhen] = useState(init.status === 'Scheduled' ? 'later' : 'now')
  const [date, setDate] = useState('2026-11-20T09:00')
  const ok = d.title.trim() && d.body.trim()
  return (
    <Modal open onClose={onClose} title={init.id ? 'Edit announcement' : 'New announcement'} width={640}
      footer={<>
        <Button style={{ marginRight: 'auto' }} disabled={!d.title.trim()} onClick={() => onSave({ ...d, status: 'Draft', when: 'Not scheduled' })}>Save draft</Button>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon={when === 'now' ? Send : CalendarClock} disabled={!ok} onClick={() => onSave({ ...d, status: when === 'now' ? 'Live' : 'Scheduled', when: when === 'now' ? 'Since just now' : new Date(date).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), reach: scale(matchOrgs(d.aud).length) })}>{when === 'now' ? 'Publish now' : 'Schedule'}</Button>
      </>}>
      <div className="stack">
        <Field label="Title"><Input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Short and specific" /></Field>
        <Field label="Message"><Textarea value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} style={{ minHeight: 70 }} /></Field>
        <Field label="Format"><Segmented value={d.type} onChange={(v) => setD({ ...d, type: v })} items={['Banner', 'Modal', 'Inbox message']} /></Field>
        <AudienceFields a={d.aud} setA={(aud) => setD({ ...d, aud })} />
        <Field label="When">
          <div className="row wrap"><Segmented value={when} onChange={setWhen} items={[{ id: 'now', label: 'Now' }, { id: 'later', label: 'Schedule' }]} />{when === 'later' && <Input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 220 }} />}</div>
        </Field>
      </div>
    </Modal>
  )
}

function Announcements({ toast, confirm, composing, setComposing }) {
  const [items, setItems] = useState(ANN)
  const [tab, setTab] = useState('all')
  const [stats, setStats] = useState(null)
  const rows = items.filter((i) => tab === 'all' || i.status === tab)
  const patch = (id, p) => setItems((all) => all.map((x) => (x.id === id ? { ...x, ...p } : x)))
  return (
    <>
      <KpiRow items={[
        { label: 'Live now', value: items.filter((i) => i.status === 'Live').length },
        { label: 'Scheduled', value: items.filter((i) => i.status === 'Scheduled').length },
        { label: 'Average seen rate', value: '81%' },
        { label: 'Average click rate', value: '33%' },
      ]} />
      <Panel pad={false}>
        <div className="adm-comms-toolbar"><Tabs value={tab} onChange={setTab} items={['all', 'Live', 'Scheduled', 'Draft', 'Ended'].map((s) => ({ id: s, label: s === 'all' ? 'All' : s }))} /></div>
        <Table onRowClick={(r) => setStats(r)} columns={[
          { key: 'title', label: 'Announcement', render: (r) => <span><b style={{ fontWeight: 500 }}>{r.title}</b><div className="xs muted truncate" style={{ maxWidth: 380 }}>{audienceText(r.aud)}</div></span> },
          { key: 'type', label: 'Format', render: (r) => <Chip>{r.type}</Chip> },
          { key: 'when', label: 'Schedule', render: (r) => <span className="small">{r.when}</span> },
          { key: 'read', label: 'Seen', width: 130, render: (r) => (r.reach && r.status !== 'Scheduled' ? <div><Progress value={(r.seen / r.reach) * 100} /><span className="xs muted">{r.seen} of {r.reach} orgs · {r.clicked} clicked</span></div> : <span className="muted small">–</span>) },
          { key: 'status', label: 'Status', render: (r) => <Chip tone={annTone[r.status]}>{r.status}</Chip> },
          { key: 'act', label: '', align: 'right', render: (r) => (
            <div className="row" style={{ justifyContent: 'flex-end' }} onClick={(e) => e.stopPropagation()}>
              {(r.status === 'Draft' || r.status === 'Scheduled') && <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label="Edit" title="Edit" onClick={() => setComposing(r)} />}
              <Button size="sm" variant="ghost" iconOnly icon={Copy} aria-label="Duplicate" title="Duplicate" onClick={() => { setItems((all) => [{ ...r, id: `a${Date.now()}`, title: `${r.title} (copy)`, status: 'Draft', when: 'Not scheduled', reach: 0, seen: 0, clicked: 0 }, ...all]); toast('Duplicated as draft') }} />
              {r.status === 'Live' && <Button size="sm" icon={Square} onClick={() => confirm({ title: 'End announcement', label: 'End now', danger: true, body: <><b>{r.title}</b> stops showing to every org right away.</>, onYes: () => { patch(r.id, { status: 'Ended', when: 'Ended just now' }); toast('Announcement ended') } })}>End</Button>}
              {r.status === 'Scheduled' && <Button size="sm" onClick={() => confirm({ title: 'Cancel scheduled announcement', label: 'Move to drafts', body: 'It will not go out. You can schedule it again from drafts.', onYes: () => { patch(r.id, { status: 'Draft', when: 'Not scheduled' }); toast('Moved to drafts') } })}>Cancel</Button>}
            </div>
          ) },
        ]} rows={rows} />
        {rows.length === 0 && <Empty title="Nothing here" />}
      </Panel>
      {composing && <AnnComposer key={composing.id ?? 'new'} init={composing} onClose={() => setComposing(null)} onSave={(d) => {
        if (d.id) setItems((all) => all.map((x) => (x.id === d.id ? d : x)))
        else setItems((all) => [{ ...d, id: `a${Date.now()}`, seen: 0, clicked: 0, reach: d.reach ?? 0 }, ...all])
        setComposing(null); toast(d.status === 'Live' ? 'Announcement published' : d.status === 'Scheduled' ? `Scheduled for ${d.when}` : 'Draft saved')
      }} />}
      <Drawer open={!!stats} onClose={() => setStats(null)} title="Announcement">
        {stats && (
          <div className="stack" style={{ gap: 16 }}>
            <div><div className="row"><Chip tone={annTone[stats.status]}>{stats.status}</Chip><Chip>{stats.type}</Chip></div><h3 style={{ fontSize: 16, marginTop: 8 }}>{stats.title}</h3><p className="muted" style={{ marginTop: 4 }}>{stats.body}</p></div>
            <dl className="adm-comms-kv"><dt>Audience</dt><dd>{audienceText(stats.aud)}</dd><dt>Schedule</dt><dd>{stats.when}</dd></dl>
            {stats.reach > 0 && stats.status !== 'Scheduled' ? (
              <>
                <KpiRow items={[{ label: 'Orgs reached', value: stats.reach }, { label: 'Seen', value: `${Math.round((stats.seen / stats.reach) * 100)}%` }, { label: 'Clicked', value: `${Math.round((stats.clicked / stats.reach) * 100)}%` }]} />
                <Panel title="Seen by" pad={false}>
                  {matchOrgs(stats.aud).slice(0, 6).map((o, i) => <ListItem key={o.id} title={o.name} sub={o.type} right={i < 4 ? <Chip tone="ok">Seen{i < 2 ? ', clicked' : ''}</Chip> : <Chip>Not yet</Chip>} />)}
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
const CL = [
  { id: 'c1', title: 'Payment links in chat', date: '10 Nov 2026', tags: ['New'], status: 'Published', body: 'Agents and AI agents can send a payment request from the composer or with /payment.\n\nSupported gateways: ShurjoPay, SSLCommerz, bKash, Nagad (beta) and Stripe. The customer sees a card with a Pay button and the conversation shows when it is paid.' },
  { id: 'c2', title: 'Faster inbox search', date: '4 Nov 2026', tags: ['Improved'], status: 'Published', body: 'Search now returns results in under 300 ms for most workspaces and matches order numbers and phone numbers.' },
  { id: 'c3', title: 'Instagram story mentions', date: '28 Oct 2026', tags: ['New'], status: 'Published', body: 'Story replies and story mentions now arrive in the inbox with the story attached.' },
  { id: 'c4', title: 'Fixes for WhatsApp templates', date: '21 Oct 2026', tags: ['Fixed'], status: 'Published', body: 'Templates with a header image no longer fail to send from campaigns.' },
  { id: 'c5', title: 'WhatsApp via Twilio (beta)', date: 'Unpublished', tags: ['New'], status: 'Draft', body: 'Connect WhatsApp through your own Twilio account as a second route next to the WhatsApp Cloud API.' },
]
const TAGS = ['New', 'Improved', 'Fixed']
const tagTone = { New: 'acc', Improved: 'info', Fixed: 'ok' }

function Changelog({ toast, confirm }) {
  const [items, setItems] = useState(CL)
  const [sel, setSel] = useState('c5')
  const cur = items.find((i) => i.id === sel)
  const [d, setD] = useState(cur)
  const [mode, setMode] = useState('edit')
  useEffect(() => { setD(items.find((i) => i.id === sel)); setMode('edit') }, [sel]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = d && cur && (d.title !== cur.title || d.body !== cur.body || d.tags.join() !== cur.tags.join())
  const save = (p) => { setItems((all) => all.map((x) => (x.id === d.id ? { ...d, ...p } : x))); setD((x) => ({ ...x, ...p })) }
  const add = () => { const n = { id: `c${Date.now()}`, title: 'Untitled update', date: 'Unpublished', tags: ['New'], status: 'Draft', body: '' }; setItems((all) => [n, ...all]); setSel(n.id) }
  return (
    <div className="adm-comms-cl">
      <Panel title="Entries" pad={false} actions={<Button size="sm" icon={Plus} onClick={add}>New entry</Button>}>
        {items.map((i) => <ListItem key={i.id} active={i.id === sel} onClick={() => setSel(i.id)} title={i.title} sub={i.date} right={i.status === 'Draft' ? <Chip>Draft</Chip> : <Chip tone={tagTone[i.tags[0]]}>{i.tags[0]}</Chip>} />)}
      </Panel>
      {d ? (
        <Panel title={d.status === 'Draft' ? 'Draft' : `Published ${d.date}`} actions={<Segmented value={mode} onChange={setMode} items={[{ id: 'edit', label: 'Edit' }, { id: 'preview', label: 'Preview' }]} />}>
          {mode === 'edit' ? (
            <div className="stack">
              <Field label="Title"><Input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></Field>
              <Field label="Labels"><Pick options={TAGS} value={d.tags} onChange={(v) => setD({ ...d, tags: v.length ? v : d.tags })} /></Field>
              <Field label="Body" hint="Plain paragraphs. Shown on ezydesk.app/changelog and in the in-app What's new panel."><Textarea value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} style={{ minHeight: 180 }} /></Field>
            </div>
          ) : (
            <div className="adm-comms-preview">
              <div className="row">{d.tags.map((t) => <Chip key={t} tone={tagTone[t]}>{t}</Chip>)}<span className="muted small">{d.status === 'Draft' ? 'Not published' : d.date}</span></div>
              <h2>{d.title}</h2>
              {d.body.split(/\n\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
              {!d.body.trim() && <p className="muted">No body yet.</p>}
            </div>
          )}
          <div className="row wrap" style={{ marginTop: 14 }}>
            {d.status === 'Draft' && <Button variant="ghost" icon={Trash2} onClick={() => confirm({ title: 'Delete draft', label: 'Delete', danger: true, body: <>Delete <b>{d.title}</b>? Drafts are not recoverable.</>, onYes: () => { setItems((all) => all.filter((x) => x.id !== d.id)); setSel(items.find((x) => x.id !== d.id)?.id); toast('Draft deleted') } })}>Delete</Button>}
            <span className="grow" />
            <Button disabled={!dirty} onClick={() => { save({}); toast(d.status === 'Draft' ? 'Draft saved' : 'Changes published') }}>{d.status === 'Draft' ? 'Save draft' : 'Update entry'}</Button>
            {d.status === 'Draft' && <Button variant="primary" icon={Send} disabled={!d.title.trim() || !d.body.trim()} onClick={() => confirm({ title: 'Publish changelog entry', label: 'Publish', body: <><b>{d.title}</b> goes live on the public changelog and shows a dot on What&apos;s new for every org.</>, onYes: () => { save({ status: 'Published', date: '17 Nov 2026' }); toast('Entry published') } })}>Publish</Button>}
          </div>
        </Panel>
      ) : <Panel><Empty title="No entry selected" /></Panel>}
    </div>
  )
}

/* ---------- emails to orgs ---------- */
const EMAILS = [
  { id: 'e1', subject: 'Action needed: verify your sending domain', aud: { types: [], countries: [], statuses: ['active', 'trial'], roles: 'Owners and admins' }, note: 'Orgs with unverified domains', sent: '15 Nov 2026', recipients: 31, delivered: 31, opened: 22, status: 'Sent' },
  { id: 'e2', subject: 'Meta Graph API v19 sunset: nothing to do, but here is what changes', aud: { ...ALL, roles: 'Owners only' }, note: 'Orgs with Meta channels', sent: '8 Nov 2026', recipients: 74, delivered: 73, opened: 51, status: 'Sent' },
  { id: 'e3', subject: 'November product update', aud: { ...ALL }, note: '', sent: '1 Nov 2026', recipients: 212, delivered: 209, opened: 118, status: 'Sent' },
  { id: 'e4', subject: 'Maintenance on 23 Nov, 02:00 to 02:30 UTC', aud: { ...ALL }, note: '', sent: 'Scheduled 21 Nov 09:00', recipients: 212, delivered: 0, opened: 0, status: 'Scheduled' },
]
function Emails({ toast, confirm, composing, setComposing }) {
  const [items, setItems] = useState(EMAILS)
  const [d, setD] = useState(null)
  useEffect(() => { if (composing) setD({ subject: '', body: '', aud: { ...ALL } }) }, [composing])
  const recip = d ? scale(matchOrgs(d.aud).length) * (d.aud.roles === 'Owners only' ? 1 : d.aud.roles === 'Owners and admins' ? 2 : 6) : 0
  const close = () => { setComposing(null); setD(null) }
  return (
    <>
      <KpiRow items={[{ label: 'Sent this month', value: 3 }, { label: 'Average open rate', value: '62%' }, { label: 'Unsubscribed from updates', value: '4 owners' }, { label: 'Scheduled', value: items.filter((i) => i.status === 'Scheduled').length }]} />
      <Panel pad={false}>
        <Table columns={[
          { key: 'subject', label: 'Subject', render: (r) => <span><b style={{ fontWeight: 500 }}>{r.subject}</b><div className="xs muted">{r.note || audienceText(r.aud)}</div></span> },
          { key: 'sent', label: 'Sent', render: (r) => <span className="small">{r.sent}</span> },
          { key: 'recipients', label: 'Recipients', align: 'right' },
          { key: 'opened', label: 'Opened', width: 130, render: (r) => (r.delivered ? <div><Progress value={(r.opened / r.delivered) * 100} /><span className="xs muted">{Math.round((r.opened / r.delivered) * 100)}% of {r.delivered} delivered</span></div> : <span className="muted small">–</span>) },
          { key: 'status', label: 'Status', render: (r) => <Chip tone={r.status === 'Sent' ? 'ok' : 'info'}>{r.status}</Chip> },
          { key: 'act', label: '', align: 'right', render: (r) => r.status === 'Scheduled' && <Button size="sm" onClick={() => confirm({ title: 'Cancel scheduled email', label: 'Cancel email', danger: true, body: <><b>{r.subject}</b> will not be sent.</>, onYes: () => { setItems((all) => all.filter((x) => x.id !== r.id)); toast('Scheduled email cancelled') } })}>Cancel</Button> },
        ]} rows={items} />
      </Panel>
      {d && (
        <Modal open onClose={close} title="Email org owners and admins" width={640}
          footer={<>
            <Button style={{ marginRight: 'auto' }} icon={Mail} disabled={!d.subject.trim()} onClick={() => toast('Test email sent to nadia@ezydesk.app')}>Send test to me</Button>
            <Button onClick={close}>Cancel</Button>
            <Button variant="primary" icon={Send} disabled={!d.subject.trim() || !d.body.trim() || recip === 0} onClick={() => confirm({
              title: 'Send email', label: `Send to ${recip} people`,
              body: <>Sends <b>{d.subject}</b> from updates@ezydesk.app to about {recip} people ({d.aud.roles.toLowerCase()}). People who unsubscribed from product updates are skipped.</>,
              onYes: () => { setItems((all) => [{ id: `e${Date.now()}`, subject: d.subject, aud: d.aud, note: '', sent: 'Just now', recipients: recip, delivered: recip, opened: 0, status: 'Sent' }, ...all]); close(); toast(`Email sent to ${recip} people`) },
            })}>Send</Button>
          </>}>
          <div className="stack">
            <Field label="Subject"><Input value={d.subject} onChange={(e) => setD({ ...d, subject: e.target.value })} /></Field>
            <Field label="Message" hint="Greeting with the recipient's first name and the unsubscribe footer are added automatically."><Textarea value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} style={{ minHeight: 120 }} /></Field>
            <AudienceFields a={d.aud} setA={(aud) => setD({ ...d, aud })} />
          </div>
        </Modal>
      )}
    </>
  )
}

/* ---------- EzyDesk status page ---------- */
const LEVELS = ['Operational', 'Degraded performance', 'Partial outage', 'Major outage', 'Under maintenance']
const lvTone = { Operational: 'ok', 'Degraded performance': 'warn', 'Partial outage': 'warn', 'Major outage': 'bad', 'Under maintenance': 'info' }
const COMPONENTS = [
  { id: 'app', name: 'Web app & inbox', level: 'Operational', up: '99.99%', bars: { warn: [61] } },
  { id: 'widget', name: 'Chat widget', level: 'Operational', up: '99.98%', bars: { warn: [12] } },
  { id: 'email', name: 'Email sending & receiving', level: 'Operational', up: '99.95%', bars: { warn: [83], bad: [] } },
  { id: 'social', name: 'Messenger & Instagram', level: 'Degraded performance', up: '99.81%', bars: { warn: [89, 40] } },
  { id: 'wa', name: 'WhatsApp', level: 'Operational', up: '99.97%', bars: {} },
  { id: 'sms', name: 'SMS, Telegram & Viber', level: 'Operational', up: '99.93%', bars: { warn: [88] } },
  { id: 'mcp', name: 'MCP server & AI agents', level: 'Operational', up: '99.97%', bars: { bad: [33] } },
  { id: 'api', name: 'API & webhooks', level: 'Operational', up: '99.99%', bars: {} },
]
const SINC = [
  { id: 's1', title: 'Delayed Instagram messages', comps: ['social'], status: 'Identified', started: 'Today 09:52', updates: [{ when: 'Today 10:10', text: 'Instagram messages are arriving 30 to 90 seconds late because of a delay on Meta’s side. No messages are lost.' }] },
]
const MAINT = [{ id: 'm1', title: 'Email infrastructure upgrade', comps: ['email'], window: '23 Nov 2026, 02:00 to 02:30 UTC', status: 'Scheduled' }]

function StatusPage({ toast, confirm }) {
  const [comps, setComps] = useState(COMPONENTS)
  const [incs, setIncs] = useState(SINC)
  const [maint, setMaint] = useState(MAINT)
  const [modal, setModal] = useState(null) // {kind:'incident'|'update'|'maint', inc}
  const [f, setF] = useState({})
  const worst = comps.reduce((w, c) => (LEVELS.indexOf(c.level) > LEVELS.indexOf(w) && c.level !== 'Under maintenance' ? c.level : w), 'Operational')
  const banner = worst === 'Operational' ? ['ok', 'All systems operational'] : worst === 'Major outage' ? ['bad', 'Major outage'] : ['warn', 'Some systems degraded']
  const name = (id) => comps.find((c) => c.id === id)?.name
  const open = (kind, inc) => { setModal({ kind, inc }); setF({ title: '', text: '', comps: [], status: 'Investigating', level: 'Degraded performance', window: '' }) }
  const submit = () => {
    if (modal.kind === 'incident') {
      setIncs((all) => [{ id: `s${Date.now()}`, title: f.title, comps: f.comps, status: f.status, started: 'Just now', updates: [{ when: 'Just now', text: f.text }] }, ...all])
      setComps((all) => all.map((c) => (f.comps.includes(c.id) ? { ...c, level: f.level } : c)))
      toast('Incident published on status.ezydesk.app')
    } else if (modal.kind === 'update') {
      setIncs((all) => all.map((i) => (i.id === modal.inc.id ? { ...i, status: f.status, updates: [{ when: 'Just now', text: f.text }, ...i.updates] } : i)))
      toast('Update posted; subscribers notified')
    } else {
      setMaint((all) => [...all, { id: `m${Date.now()}`, title: f.title, comps: f.comps, window: f.window, status: 'Scheduled' }])
      toast('Maintenance scheduled; subscribers notified')
    }
    setModal(null)
  }
  const valid = modal?.kind === 'update' ? f.text?.trim() : modal?.kind === 'incident' ? f.title?.trim() && f.text?.trim() && f.comps?.length : f.title?.trim() && f.window?.trim() && f.comps?.length
  return (
    <>
      <div className="adm-comms-overall" style={{ background: `var(--${banner[0]}-soft)`, color: `var(--${banner[0]})` }}>
        {banner[0] === 'ok' ? <CircleCheck /> : <TriangleAlert />}<span className="grow">{banner[1]}</span>
        <Button size="sm" icon={ExternalLink} onClick={() => toast('Opened status.ezydesk.app in a new tab')}>View public page</Button>
      </div>
      <Panel title="Components" pad={false} className="adm-comms-section" actions={<span className="muted small">90-day uptime</span>}>
        {comps.map((c) => (
          <div key={c.id} className="adm-comms-comp">
            <Dot tone={lvTone[c.level]} /><b className="grow" style={{ fontWeight: 500, minWidth: 160 }}>{c.name}</b>
            <div className="adm-comms-uptime">{Array.from({ length: 90 }, (_, i) => <i key={i} className={c.bars.bad?.includes(i) ? 'bad' : c.bars.warn?.includes(i) ? 'warn' : ''} />)}</div>
            <span className="small muted" style={{ width: 54, textAlign: 'right' }}>{c.up}</span>
            <Select value={c.level} onChange={(e) => { const level = e.target.value; setComps((all) => all.map((x) => (x.id === c.id ? { ...x, level } : x))); toast(`${c.name}: ${level.toLowerCase()}`) }} options={LEVELS} />
          </div>
        ))}
      </Panel>
      <div className="grid g2">
        <Panel title="Incidents" actions={<Button size="sm" icon={TriangleAlert} onClick={() => open('incident')}>Report incident</Button>}>
          {incs.length === 0 && <Empty icon={CircleCheck} title="No incidents" />}
          <div className="stack">
            {incs.map((i) => (
              <div key={i.id} style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '12px 14px' }}>
                <div className="row wrap"><b className="grow">{i.title}</b><Chip tone={i.status === 'Resolved' ? 'ok' : i.status === 'Monitoring' ? 'info' : 'warn'}>{i.status}</Chip></div>
                <div className="muted small" style={{ marginTop: 3 }}>{i.comps.map(name).join(', ')} · started {i.started}</div>
                {i.updates.slice(0, 2).map((u, k) => <div key={k} className="adm-comms-upd"><small>{u.when}</small>{u.text}</div>)}
                {i.status !== 'Resolved' && (
                  <div className="row wrap" style={{ marginTop: 10 }}>
                    <Button size="sm" icon={Send} onClick={() => { open('update', i); setF((x) => ({ ...x, status: i.status })) }}>Post update</Button>
                    <Button size="sm" variant="primary" icon={CircleCheck} onClick={() => confirm({ title: 'Resolve incident', label: 'Resolve', body: <>Marks <b>{i.title}</b> resolved and sets {i.comps.map(name).join(', ')} back to operational. Subscribers are emailed.</>, onYes: () => {
                      setIncs((all) => all.map((x) => (x.id === i.id ? { ...x, status: 'Resolved', updates: [{ when: 'Just now', text: 'This incident has been resolved.' }, ...x.updates] } : x)))
                      setComps((all) => all.map((c) => (i.comps.includes(c.id) ? { ...c, level: 'Operational' } : c))); toast('Incident resolved')
                    } })}>Resolve</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Scheduled maintenance" actions={<Button size="sm" icon={Wrench} onClick={() => open('maint')}>Schedule</Button>}>
          {maint.length === 0 && <Empty title="Nothing scheduled" />}
          <div className="stack">
            {maint.map((m) => (
              <div key={m.id} style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '12px 14px' }}>
                <div className="row wrap"><b className="grow">{m.title}</b><Chip tone="info">{m.status}</Chip></div>
                <div className="muted small" style={{ marginTop: 3 }}>{m.window}</div>
                <div className="small" style={{ marginTop: 3 }}>{m.comps.map(name).join(', ')}</div>
                <div className="row" style={{ marginTop: 10 }}><Button size="sm" variant="ghost" onClick={() => confirm({ title: 'Cancel maintenance', label: 'Cancel maintenance', danger: true, body: <>Removes <b>{m.title}</b> from the status page and tells subscribers it is cancelled.</>, onYes: () => { setMaint((all) => all.filter((x) => x.id !== m.id)); toast('Maintenance cancelled') } })}>Cancel</Button></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      {modal && (
        <Modal open onClose={() => setModal(null)} width={560}
          title={modal.kind === 'incident' ? 'Report incident' : modal.kind === 'update' ? `Update: ${modal.inc.title}` : 'Schedule maintenance'}
          footer={<><Button onClick={() => setModal(null)}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={submit}>{modal.kind === 'maint' ? 'Schedule' : 'Publish'}</Button></>}>
          <div className="stack">
            {modal.kind !== 'update' && <Field label="Title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>}
            {modal.kind !== 'update' && <Field label="Affected components"><Pick options={comps.map((c) => c.id)} labels={Object.fromEntries(comps.map((c) => [c.id, c.name]))} value={f.comps} onChange={(v) => setF({ ...f, comps: v })} /></Field>}
            {modal.kind === 'incident' && <Field label="Set components to"><Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={LEVELS.slice(1, 4)} /></Field>}
            {modal.kind !== 'maint' && <Field label="Status"><Segmented value={f.status} onChange={(v) => setF({ ...f, status: v })} items={['Investigating', 'Identified', 'Monitoring']} /></Field>}
            {modal.kind === 'maint'
              ? <Field label="Window" hint="Shown exactly as written, include the time zone."><Input value={f.window} onChange={(e) => setF({ ...f, window: e.target.value })} placeholder="30 Nov 2026, 01:00 to 01:20 UTC" /></Field>
              : <Field label="Message" hint="Public. Write for customers, not engineers."><Textarea value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>}
          </div>
        </Modal>
      )}
    </>
  )
}

const HEAD = {
  announcements: ['In-app announcements', 'Banners, modals and inbox messages shown inside orgs’ dashboards'],
  changelog: ['Changelog', 'Public changelog and the in-app What’s new panel'],
  emails: ['Emails to orgs', 'Product and service emails to org owners and admins'],
  status: ['EzyDesk status page', 'status.ezydesk.app: components, incidents and maintenance'],
}
export default function Page({ page }) {
  const [toastNode, toast] = useToast()
  const [c, confirm] = useState(null)
  const [composing, setComposing] = useState(null)
  useEffect(() => setComposing(null), [page])
  const [t, s] = HEAD[page] ?? HEAD.announcements
  const action = page === 'announcements' ? <Button variant="primary" icon={Plus} onClick={() => setComposing({ title: '', body: '', type: 'Banner', aud: { ...ALL }, status: 'Draft' })}>New announcement</Button>
    : page === 'emails' ? <Button variant="primary" icon={Mail} onClick={() => setComposing({})}>New email</Button> : null
  const props = { toast, confirm, composing, setComposing }
  return (
    <>
      <PageHeader title={t} subtitle={s} actions={action} />
      {page === 'changelog' ? <Changelog {...props} /> : page === 'emails' ? <Emails {...props} /> : page === 'status' ? <StatusPage {...props} /> : <Announcements {...props} />}
      <div className="adm-comms-layer"><Confirm key={c?.title} c={c} onClose={() => confirm(null)} /></div>
      {toastNode}
    </>
  )
}
