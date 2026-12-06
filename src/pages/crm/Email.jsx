import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Plus, Mail, Clock, GitBranch, CheckSquare, Sparkles, Trash2, Copy, Users, Send, Search, Reply, Pause, Play,
  MessageCircle, Smartphone, MessagesSquare, Inbox, MoreHorizontal, Pencil, ArrowUp, ArrowDown, CalendarX,
  Download, FlaskConical, Eye, Heading1, Pilcrow, RectangleHorizontal, Image, SeparatorHorizontal, Monitor,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Table, Tabs, Segmented, Switch, Field, Input, Textarea, Select,
  Drawer, Modal, Confirm, Menu, MenuItem, MenuLabel, MenuSep, KpiRow, Progress, Empty, Alert,
} from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { useContacts, getContacts } from '../../data/crm'
import { spendCredits } from '../../data/aiCredits'
import { toast, toastUndo } from '../settings/toast'
import { channelsStore } from '../settings/stores'
import { CHANNELS, SEQ_TRIGGERS } from './data'
import {
  use, campaignsStore, sequencesStore, templatesStore, segmentsStore, enrollStore, messengerStore, patchIn, reach, segmentLabel, countOf, audienceLabel,
  inSegment, enrollRows, waTemplatesStore, waVars, consentOf,
} from './store'
import { contactHref, campaignHasReplies } from './links'
import { MiniStats, Pick, NotFound, AiSource, exportCsv } from './parts'
import { newLabel } from '../../data/workspace'

const pct = (v) => (v == null ? <span className="muted">—</span> : <span className="ez-mono small">{v.toFixed(1)}%</span>)
const n = (v) => Number(v || 0).toLocaleString('en-US')
const CSTATUS = { Sent: 'ok', Scheduled: 'info', Sending: 'acc', Paused: 'warn', Draft: undefined }
const CH_ICON = { email: Mail, whatsapp: MessageCircle, sms: Smartphone, messenger: MessagesSquare }
const ChannelLabel = ({ ch }) => { const I = CH_ICON[ch]; return <span className="crm-ch"><I strokeWidth={1.8} aria-hidden="true" />{CHANNELS[ch].label}</span> }
const READ_LABEL = { email: 'Opened', whatsapp: 'Read', messenger: 'Read' }
/** ?id= in the URL holds the open record, so it can be linked and survives a refresh. */
function useOpenId() {
  const [params, setParams] = useSearchParams()
  return [params.get('id'), (id) => setParams(id ? { id } : {}, { replace: true })]
}

/* ---------------- recipients behind the numbers (Brevo stats, Crisp export) ---------------- */
const FIRSTS = ['Alex', 'Maya', 'Liam', 'Noor', 'Ethan', 'Sofia', 'Ravi', 'Chloe', 'Daniel', 'Aisha', 'Lucas', 'Mia', 'Omar', 'Elena', 'Kenji', 'Zara', 'Felix', 'Ana', 'Jonas', 'Leah']
const LASTS = ['Brown', 'Khan', 'Garcia', 'Novak', 'Smith', 'Sato', 'Rossi', 'Haddad', 'Silva', 'Meyer', 'Park', 'Dubois', 'Ahmed', 'Costa', 'Jensen', 'Cohen']
const DOMAINS = ['gmail.com', 'outlook.com', 'northpeak.io', 'bluefern.co', 'yahoo.com', 'tidewell.com', 'icloud.com', 'lumacorp.net']
const PNAME_ID = { 'Acme CRM': 'acme-crm', 'Acme Pay': 'acme-pay', 'Acme Store': 'acme-store' }
/** Everyone a campaign went to. Contacts in Customers come first; the rest of the audience is filled in. Each metric is a subset. */
function recipientsOf(c) {
  const pid = PNAME_ID[c.product]
  const known = getContacts().filter((x) => (!pid || x.products[pid]) && (c.channel !== 'email' || consentOf(x, 'email').s === 'subscribed')).slice(0, Math.min(12, c.recipients))
  const N = c.recipients
  const cnt = (rate) => countOf(c, rate) ?? 0
  const del = c.delivered != null ? cnt(c.delivered) : N
  const [o, k, r, u] = [cnt(c.open), cnt(c.click), cnt(c.reply), cnt(c.unsub)]
  return Array.from({ length: N }, (_, i) => {
    const x = known[i]
    const f = FIRSTS[i % FIRSTS.length]; const l = LASTS[(i * 7) % LASTS.length]
    const p = (i * 7919) % N // spread each metric over the list
    return {
      id: i, contactId: x?.id, name: x ? x.name : `${f} ${l}`, email: x ? x.email : `${f}.${l}${i > 300 ? i : ''}@${DOMAINS[i % DOMAINS.length]}`.toLowerCase(),
      delivered: p < del, opened: p < o, clicked: p < k, replied: p < r, unsub: p >= N - u,
    }
  })
}
const METRIC_KEY = { Delivered: 'delivered', Opened: 'opened', Read: 'opened', Clicked: 'clicked', Replied: 'replied', Unsubscribed: 'unsub', 'Opted out': 'unsub' }
const exportResults = (c, list, what = 'results') => {
  const yes = (v) => (v ? 'Yes' : 'No')
  exportCsv(`${c.name.toLowerCase().replace(/\W+/g, '-')}-${what}.csv`, [['Name', (r) => r.name], ['Email', (r) => r.email], ...(c.delivered != null ? [['Delivered', (r) => yes(r.delivered)]] : []),
    ...(c.open != null ? [[READ_LABEL[c.channel] || 'Opened', (r) => yes(r.opened)]] : []), ['Clicked', (r) => yes(r.clicked)], ['Replied', (r) => yes(r.replied)], ['Unsubscribed', (r) => yes(r.unsub)]], list)
  toast(`Exported ${n(list.length)} recipients`)
}
function RecipientsModal({ c, metric, onClose }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const all = recipientsOf(c).filter((r) => r[METRIC_KEY[metric]] && (!q.trim() || `${r.name} ${r.email}`.toLowerCase().includes(q.trim().toLowerCase())))
  return (
    <Modal open onClose={onClose} title={`${metric} · ${c.name}`} width={560}
      footer={<><Button onClick={onClose}>Close</Button><Button variant="primary" icon={Download} disabled={!all.length} onClick={() => exportResults(c, all, metric.toLowerCase().replace(/ /g, '-'))}>Export CSV</Button></>}>
      <div className="stack sm">
        <Input icon={Search} placeholder="Search recipients" aria-label="Search recipients" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="xs muted"><span className="ez-mono">{n(all.length)}</span> {all.length === 1 ? 'recipient' : 'recipients'}{all.length > 8 ? ', first 8 shown. The export has all of them.' : ''}</div>
        {all.slice(0, 8).map((r) => (
          <div key={r.id} className="row between crm-line">
            <span className="row crm-min0"><Avatar name={r.name} size={24} /><span className="crm-min0"><span className="small strong crm-block truncate">{r.contactId ? <button type="button" className="crm-link" onClick={() => navigate(contactHref(r.contactId))}>{r.name}</button> : r.name}</span><span className="xs muted crm-block truncate">{r.email}</span></span></span>
          </div>
        ))}
      </div>
    </Modal>
  )
}
/** The WhatsApp numbers in Settings › Channels, matched to a campaign sender ("Acme Store · +1 415 555 0142"). */
const waNumberId = (from) => channelsStore.get().find((ch) => ch.type === 'whatsapp' && (from || '').endsWith(ch.name))?.id
const waTemplate = (name, from) => waTemplatesStore.get().find((t) => t.name === name && (!from || t.num === waNumberId(from)))

/* ---------------- Campaigns ---------------- */
export function Campaigns() {
  const navigate = useNavigate()
  const campaigns = use(campaignsStore)
  const [tab, setTab] = useState('all')
  const [channel, setChannel] = useState('All channels')
  const [open, setOpen] = useOpenId()
  const [builder, setBuilder] = useState(null) // null | {} (new) | campaign (edit)
  const [del, setDel] = useState(null)
  const [metric, setMetric] = useState(null)
  const chId = Object.keys(CHANNELS).find((id) => CHANNELS[id].label === channel)
  const inTab = (c) => tab === 'all' || c.status.toLowerCase() === tab || (tab === 'sending' && c.status === 'Paused')
  const rows = campaigns.filter((c) => inTab(c) && (!chId || c.channel === chId))
  const c = campaigns.find((x) => x.id === open)
  const duplicate = (x) => {
    const copy = { ...x, id: 'cp' + Date.now(), name: `${x.name} (copy)`, status: 'Draft', sent: '—', sentKey: undefined, open: null, click: null, reply: null, unsub: null, delivered: undefined, abOpen: undefined, links: undefined }
    campaignsStore.set((all) => [copy, ...all]); setOpen(copy.id); toast('Duplicated as a draft')
  }
  const saveCampaign = (x) => {
    campaignsStore.set((all) => (all.some((y) => y.id === x.id) ? all.map((y) => (y.id === x.id ? x : y)) : [x, ...all]))
    setBuilder(null); setOpen(null)
    toast(x.status === 'Draft' ? `"${x.name}" saved as a draft` : x.status === 'Sending' ? `"${x.name}" is sending to ${n(x.recipients)} contacts` : `"${x.name}" scheduled for ${x.sent}`)
  }
  const unschedule = (x) => {
    patchIn(campaignsStore, x.id, { status: 'Draft', sent: '—' })
    toastUndo(`"${x.name}" unscheduled. It is a draft again.`, () => patchIn(campaignsStore, x.id, { status: 'Scheduled', sent: x.sent }))
  }
  const pause = (x, on) => { patchIn(campaignsStore, x.id, { status: on ? 'Paused' : 'Sending' }); toast(on ? 'Sending paused. Messages already out stay out.' : 'Sending resumed') }
  const tpl = c?.template && waTemplate(c.template, c.from)
  const columns = [
    { key: 'name', label: 'Campaign', render: (r) => <span className="strong">{r.name}</span> },
    { key: 'audience', label: 'Audience', render: (r) => <span className="small muted">{audienceLabel(r)}</span> },
    { key: 'channel', label: 'Channel', render: (r) => <ChannelLabel ch={r.channel} /> },
    { key: 'status', label: 'Status', render: (r) => <Chip tone={CSTATUS[r.status]}>{r.status}</Chip> },
    { key: 'sent', label: 'Send date', render: (r) => <span className="xs muted ez-mono">{r.sent}</span> },
    { key: 'open', label: 'Open / read', align: 'right', render: (r) => pct(r.open) },
    { key: 'click', label: 'Click', align: 'right', render: (r) => pct(r.click) },
    { key: 'reply', label: 'Reply', align: 'right', render: (r) => pct(r.reply) },
    { key: 'unsub', label: 'Opt-out', align: 'right', render: (r) => pct(r.unsub) },
  ]
  // The KPI row is added up from the campaigns sent in the last 30 days (18 Oct – 17 Nov).
  const recent = campaigns.filter((x) => x.sentKey && x.sentKey >= '2026-10-18')
  const sum = (list, f) => list.reduce((a, x) => a + f(x), 0)
  const sentAll = sum(recent, (x) => x.recipients)
  const sentEmail = sum(recent.filter((x) => x.channel === 'email'), (x) => x.recipients)
  const read = recent.filter((x) => x.open != null)
  const readRate = read.length ? (sum(read, (x) => countOf(x, x.open)) / sum(read, (x) => x.recipients)) * 100 : null
  const replies = sum(recent, (x) => countOf(x, x.reply) ?? 0)
  const optOuts = sum(recent, (x) => countOf(x, x.unsub) ?? 0)

  const stats = c && [
    c.delivered != null && ['Delivered', c.delivered],
    READ_LABEL[c.channel] && c.open != null && [READ_LABEL[c.channel], c.open],
    ['Clicked', c.click], ['Replied', c.reply],
    c.delivered == null && [c.channel === 'email' ? 'Unsubscribed' : 'Opted out', c.unsub],
  ].filter((x) => x && x[1] != null)
  const clicks = c ? countOf(c, c.click) ?? 0 : 0

  return (
    <>
      <PageHeader title="Campaigns" subtitle="One-off messages to a segment by email, WhatsApp, SMS or Messenger. Replies go to Conversations."
        actions={<Button variant="primary" icon={Plus} onClick={() => setBuilder({})}>{newLabel('campaigns', 'Create')}</Button>} />
      <KpiRow items={[
        { label: 'Messages sent (30 days)', value: n(sentAll), delta: `${n(sentEmail)} email · ${n(sentAll - sentEmail)} other` },
        { label: 'Open / read rate', value: readRate == null ? '—' : `${readRate.toFixed(1)}%`, delta: `${read.length} campaigns` },
        { label: 'Replies', value: n(replies), delta: 'In Conversations' },
        { label: 'Opt-outs', value: n(optOuts), delta: sentAll ? `${((optOuts / sentAll) * 100).toFixed(1)}% of sent` : undefined },
      ]} />
      {open && !c ? <NotFound what="Campaign" all="campaigns" onBack={() => setOpen(null)} /> : (
        <>
          <Tabs value={tab} onChange={setTab} items={[{ id: 'all', label: 'All' }, { id: 'sent', label: 'Sent' }, { id: 'sending', label: 'Sending' }, { id: 'scheduled', label: 'Scheduled' }, { id: 'draft', label: 'Drafts' }]} />
          <div className="ez-table-wrap">
            <div className="ez-table-toolbar">
              <div className="crm-toolbar-sel"><Select options={['All channels', ...Object.values(CHANNELS).map((ch) => ch.label)]} value={channel} onChange={(e) => setChannel(e.target.value)} aria-label="Channel" /></div>
              <span className="crm-table-count">{rows.length} of {campaigns.length}</span>
            </div>
            {rows.length ? <Table columns={columns} rows={rows} onRowClick={(r) => setOpen(r.id)} />
              : <Empty icon={Send} title="No campaigns here" action={<Button icon={Plus} onClick={() => setBuilder({})}>{newLabel('campaigns', 'Create')}</Button>}>Nothing matches this tab and channel.</Empty>}
          </div>
        </>
      )}

      <Drawer open={!!c} onClose={() => setOpen(null)} title={c?.name}
        footer={c && (
          <>
            {c.status === 'Draft' && <Button variant="ghost" icon={Trash2} className="crm-foot-left" onClick={() => setDel(c)}>Delete draft</Button>}
            {c.status === 'Scheduled' && <Button icon={CalendarX} className="crm-foot-left" onClick={() => unschedule(c)}>Unschedule</Button>}
            {c.status === 'Sending' && <Button icon={Pause} className="crm-foot-left" onClick={() => pause(c, true)}>Pause sending</Button>}
            {c.status === 'Sent' && <Button variant="ghost" icon={Download} className="crm-foot-left" onClick={() => exportResults(c, recipientsOf(c))}>Export results</Button>}
            <Button icon={Copy} onClick={() => duplicate(c)}>Duplicate</Button>
            {c.status === 'Paused' && <Button variant="primary" icon={Play} onClick={() => pause(c, false)}>Resume sending</Button>}
            {(c.status === 'Draft' || c.status === 'Scheduled') && <Button variant="primary" icon={Pencil} onClick={() => { setOpen(null); setBuilder(c) }}>{c.status === 'Draft' ? 'Edit draft' : 'Edit campaign'}</Button>}
          </>
        )}>
        {c && (
          <div className="stack">
            <div className="row wrap"><Chip tone={CSTATUS[c.status]}>{c.status}</Chip><ChannelLabel ch={c.channel} /><span className="small muted">{audienceLabel(c)} · <span className="ez-mono">{c.sent}</span></span></div>
            <div className="small muted">{[c.product !== 'Both' ? c.product : 'All products', c.from && `from ${c.from}`].filter(Boolean).join(' · ')}</div>
            {tpl && <div className="small muted">Template: <span className="ez-mono">{tpl.name}</span> · {tpl.cat} · {tpl.lang}</div>}
            {stats.length ? (
              <>
                <MiniStats items={stats.map(([l, v]) => ({ label: l, value: `${v.toFixed(1)}%`, extra: <><Progress value={v} /><button type="button" className="crm-link xs crm-pad-t-sm" onClick={() => setMetric(l)} aria-label={`Show the ${l.toLowerCase()} recipients`}><span className="ez-mono">{n(countOf(c, v))}</span> of <span className="ez-mono">{n(c.recipients)}</span></button></> }))} />
                {c.delivered != null && (() => {
                  const failed = c.recipients - countOf(c, c.delivered)
                  const held = c.channel === 'whatsapp' ? Math.min(failed, c.held ?? 0) : 0
                  return (
                    <div className="small muted">
                      {c.unsub != null && <><button type="button" className="crm-link" onClick={() => setMetric('Opted out')}><span className="ez-mono">{n(countOf(c, c.unsub))}</span> opted out</button> ({c.unsub.toFixed(1)}%). </>}
                      <span className="ez-mono">{n(failed)}</span> not delivered{c.channel === 'whatsapp' && failed > 0 ? <>: <span className="ez-mono">{n(held)}</span> held back by Meta to protect the WhatsApp ecosystem (error 131049, too many marketing messages to that person lately), <span className="ez-mono">{n(failed - held)}</span> not on WhatsApp or invalid.</> : '.'}
                    </div>
                  )
                })()}
                {c.ab && c.abOpen && (
                  <div>
                    <div className="crm-sub ez-overline">A/B test · subject line</div>
                    <div className="stack sm">
                      <div className="crm-ab win"><Chip tone="ok">A · winner</Chip><span className="small grow">{c.subject}</span><b className="small ez-mono">{c.abOpen[0].toFixed(1)}%</b></div>
                      <div className="crm-ab"><span className="small strong">B</span><span className="small grow">{c.subjectB}</span><b className="small ez-mono">{c.abOpen[1].toFixed(1)}%</b></div>
                    </div>
                    <div className="xs muted crm-pad-t-sm">{c.abMetric === 'Manual' ? `Picked by hand from the ${c.abSize ?? 20}% test group.` : `${c.abMetric ?? 'Open rate'} in the ${c.abSize ?? 20}% test group. The winner went to the rest after ${c.abWait ?? '4 hours'}.`}</div>
                  </div>
                )}
                {c.links?.length > 0 && clicks > 0 && (
                  <div>
                    <div className="crm-sub ez-overline">Top links</div>
                    <div className="stack sm small">
                      {c.links.map(([label, share]) => <div key={label} className="row between"><span className="truncate">{label}</span><span className="muted"><span className="ez-mono">{n(Math.round(clicks * share))}</span> clicks</span></div>)}
                    </div>
                  </div>
                )}
              </>
            ) : <div className="small muted">{c.status === 'Sending' || c.status === 'Paused' ? 'Sending has started. Results show here as messages are delivered.' : 'Results show here once the campaign is sent.'}</div>}
            {!stats.length && (c.subject || c.body) && (
              <div className="crm-preview">
                {c.subject && <div className="strong crm-pad-b">{c.subject}</div>}
                {c.body && <div className="small crm-pre">{c.body}</div>}
              </div>
            )}
            <Alert tone="info" icon={Inbox}>Replies go to Conversations{c.channel === 'whatsapp' ? ' and open a 24-hour window for free-form answers' : ''}.
              {campaignHasReplies(c.id) && <div className="crm-pad-t-sm"><button type="button" className="crm-link" onClick={() => navigate(`/inbox/mine?campaign=${c.id}`)}>View replies in Conversations</button></div>}</Alert>
          </div>
        )}
      </Drawer>

      {metric && c && <RecipientsModal c={c} metric={metric} onClose={() => setMetric(null)} />}
      {builder && <CampaignBuilder key={builder.id || 'new'} draft={builder} onClose={() => setBuilder(null)} onSave={saveCampaign} />}
      <Confirm open={!!del} title="Delete draft?" confirmLabel="Delete draft" danger onClose={() => setDel(null)}
        onConfirm={() => { campaignsStore.set((all) => all.filter((x) => x.id !== del.id)); setOpen(null); toast(`Draft "${del.name}" deleted`) }}>
        “{del?.name}” and its content are removed. Nothing was sent.
      </Confirm>
    </>
  )
}

const POLICY = {
  whatsapp: 'WhatsApp campaigns can only use message templates approved by Meta, and only reach contacts who opted in.',
  sms: 'Sent through Twilio. Only contacts who agreed to SMS. Quiet hours 21:00–08:00 contact time are respected.',
  messenger: 'Messenger only allows promotional messages to people who opted in to marketing messages from your Page. Others are skipped.',
}
const NO_REACH = { whatsapp: 'no WhatsApp opt-in or number', sms: 'no SMS consent or mobile number', messenger: 'no Messenger opt-in' }
const STEPS = ['Channel', 'Audience', 'Content', 'Send']
const fmtWhen = (d, t) => {
  const dt = new Date(`${d}T${t || '10:00'}`)
  return isNaN(dt) ? d : `${dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')} · ${t}`
}
const productOf = (from) => PRODUCTS.find((p) => (from || '').startsWith(p.name))?.name
// SMS parts: 160 characters in one message, 153 per part when longer; 70 / 67 when a character is outside the GSM alphabet.
const GSM = /^[A-Za-z0-9 \r\n@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà^{}\\[~\]|€]*$/
const smsParts = (text) => { const [one, per] = GSM.test(text) ? [160, 153] : [70, 67]; return text.length <= one ? 1 : Math.ceil(text.length / per) }
const SMS_RATE = 0.0083 // Twilio, per message part to a US number
// Timewarp (send in each contact's timezone) needs the send time to be at least 24 hours away (Mailchimp).
const NOW_KEY = '2026-11-17T10:40'
const hoursAhead = (d, t) => (new Date(`${d}T${t || '10:00'}`) - new Date(NOW_KEY)) / 36e5

/* email blocks (Brevo-style block editor for campaign emails) */
const BLOCK = {
  heading: { label: 'Heading', icon: Heading1, blank: { text: '' } },
  text: { label: 'Text', icon: Pilcrow, blank: { text: '' } },
  button: { label: 'Button', icon: RectangleHorizontal, blank: { text: 'Read more', url: 'https://' } },
  image: { label: 'Image', icon: Image, blank: { url: '', alt: '' } },
  divider: { label: 'Divider', icon: SeparatorHorizontal, blank: {} },
}
const newBlock = (type, extra) => ({ id: `b${Date.now()}${Math.random().toString(36).slice(2, 5)}`, type, ...BLOCK[type].blank, ...extra })
const blocksText = (blocks) => blocks.map((b) => (b.type === 'button' ? `${b.text}: ${b.url}` : b.type === 'image' ? `[Image: ${b.alt || 'image'}]` : b.type === 'divider' ? '—' : b.text)).filter((x) => x && x.trim()).join('\n\n')
const SAMPLE = (s) => (s || '').replace(/{{first_name}}/g, 'Priya').replace(/{{company}}/g, 'Kite HQ').replace(/{{sender_name}}/g, 'Sara Ali').replace(/{{booking_link}}/g, 'acme.ezydesk.com/sara/setup')

function EmailPreview({ subject, from, blocks, onClose, onTest }) {
  const [size, setSize] = useState('desktop')
  return (
    <Modal open onClose={onClose} title="Preview email" width={720}
      footer={<><Button icon={FlaskConical} onClick={onTest}>Send test</Button><Button variant="primary" onClick={onClose}>Back to editing</Button></>}>
      <div className="stack">
        <Segmented size="sm" value={size} onChange={setSize} items={[{ id: 'desktop', label: 'Desktop' }, { id: 'mobile', label: 'Mobile' }]} />
        <div className={`crm-mail crm-mail--${size}`}>
          <div className="xs muted">From {from} · to priya@kitehq.com</div>
          <div className="strong crm-preview-subject">{SAMPLE(subject) || '(no subject)'}</div>
          {blocks.map((b) => (
            b.type === 'heading' ? <h3 key={b.id} className="ez-section-title">{SAMPLE(b.text)}</h3>
              : b.type === 'text' ? <p key={b.id} className="small crm-pre">{SAMPLE(b.text)}</p>
                : b.type === 'button' ? <div key={b.id}><span className="crm-mail-btn">{b.text}</span></div>
                  : b.type === 'image' ? <div key={b.id} className="crm-mail-img"><Image size={16} strokeWidth={1.8} aria-hidden="true" />{b.alt || 'Image'}</div>
                    : <hr key={b.id} className="divider" />
          ))}
          <div className="xs muted crm-pad-t">Acme Inc. · You get this email because you are an Acme customer. Unsubscribe</div>
        </div>
      </div>
    </Modal>
  )
}

function TestModal({ channel, onClose }) {
  const email = channel === 'email'
  const [to, setTo] = useState(email ? 'rafi@acme.com' : '+880 1711 555 010')
  return (
    <Modal open onClose={onClose} title="Send a test" width={420}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Send} disabled={!to.trim()} onClick={() => { toast(`Test sent to ${to.trim()}`); onClose() }}>Send test</Button></>}>
      <Field label={email ? 'Send to' : 'Send to number'} hint={email ? 'Separate several addresses with commas. Merge fields use your own details.' : 'Tests go to your own number and are not counted in the results.'}>
        <Input value={to} onChange={(e) => setTo(e.target.value)} />
      </Field>
    </Modal>
  )
}

/** Create a WhatsApp template from the campaign: it goes to Meta for review and joins the one list in Settings › Channels. */
function WaTemplateModal({ num, onClose, onSaved }) {
  const [f, setF] = useState({ name: '', cat: 'Marketing', lang: 'English (US)', body: '', button: '' })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: k === 'name' ? e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') : e.target.value }))
  const taken = waTemplatesStore.get().some((t) => t.num === num && t.name === f.name)
  const needsOptOut = f.cat === 'Marketing' && f.body.trim() && !/stop|opt out|unsubscribe/i.test(f.body)
  const save = () => {
    const t = { id: Date.now(), num, ...f, name: f.name, body: f.body.trim(), button: f.button.trim() || undefined, status: 'Pending', updated: 'Today' }
    waTemplatesStore.set((l) => [t, ...l])
    toast('Template sent to Meta for review. You can schedule the campaign once it is approved.')
    onSaved(t)
  }
  return (
    <Modal open onClose={onClose} title="New WhatsApp template" width={500}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!f.name || taken || !f.body.trim()} onClick={save}>Submit for review</Button></>}>
      <div className="stack">
        <Field label="Name" hint="Lowercase letters, numbers and underscores." error={taken ? 'This number already has a template with this name' : undefined}><Input className="ez-mono" value={f.name} onChange={set('name')} placeholder="winter_sale" /></Field>
        <div className="grid g2">
          <Field label="Category"><Select options={['Marketing', 'Utility']} value={f.cat} onChange={set('cat')} /></Field>
          <Field label="Language"><Select options={['English (US)', 'English (UK)', 'Spanish', 'German']} value={f.lang} onChange={set('lang')} /></Field>
        </div>
        <Field label="Body" hint="Use {{1}}, {{2}} for values filled in per contact."><Textarea rows={4} value={f.body} onChange={set('body')} placeholder="Hi {{1}}, our winter sale starts today. Reply STOP to opt out." /></Field>
        {needsOptOut && <Alert tone="warning">Meta often rejects marketing templates without opt-out text, such as “Reply STOP to opt out”.</Alert>}
        <Field label="Button" hint="Optional"><Input value={f.button} onChange={set('button')} placeholder="Shop now" /></Field>
      </div>
    </Modal>
  )
}

function CampaignBuilder({ draft, onClose, onSave }) {
  const navigate = useNavigate()
  const contacts = useContacts()
  const segments = use(segmentsStore)
  const templates = use(templatesStore)
  const waAll = use(waTemplatesStore)
  const messenger = use(messengerStore)
  const [step, setStep] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const [test, setTest] = useState(false)
  const [preview, setPreview] = useState(false)
  const [newWa, setNewWa] = useState(false)
  // Everything the draft holds is loaded, so editing never resets what was saved.
  const [d, setD] = useState(() => ({
    channel: 'email', name: '', segment: segments[0].label, product: 'Both', from: CHANNELS[draft.channel || 'email'].from[0],
    date: '2026-11-24', time: '10:00', when: 'later', tz: false, track: true, ab: false, abSize: 20, abMetric: 'Open rate', abWait: '4 hours',
    tplName: 'Blank', subject: '', subjectB: '', body: '', button: '', template: undefined, vars: {}, ...draft,
    blocks: draft.blocks ?? (draft.body ? [newBlock('text', { text: draft.body })] : [newBlock('text')]),
  }))
  const set = (k) => (e) => setD((x) => ({ ...x, [k]: e?.target ? e.target.value : e }))
  const ch = d.channel
  const meta = CHANNELS[ch]
  const setChannel = (id) => setD((x) => ({ ...x, channel: id, from: CHANNELS[id].from[0], product: productOf(CHANNELS[id].from[0]) ?? x.product, ab: id === 'email' && x.ab, template: undefined, vars: {} }))
  const setFrom = (e) => setD((x) => ({ ...x, from: e.target.value, product: productOf(e.target.value) ?? x.product, template: x.channel === 'whatsapp' ? undefined : x.template, vars: {} }))
  const seg = segments.find((s) => segmentLabel(s) === d.segment || s.label === d.segment) ?? segments[0]
  const { size, can: reachable } = reach(seg, ch, contacts)
  // WhatsApp: the templates of the chosen number, from the one list in Settings › Channels.
  const num = waNumberId(d.from)
  const waList = waAll.filter((t) => t.num === num)
  const approved = waList.filter((t) => t.status === 'Approved')
  const tpl = waList.find((t) => t.name === d.template) ?? approved.find((t) => t.cat === 'Marketing') ?? approved[0]
  const vars = tpl ? waVars(tpl) : []
  const preview1 = tpl ? tpl.body.replace(/{{(\d+)}}/g, (_, i) => d.vars[i] ?? vars[i - 1]?.[1] ?? `{{${i}}}`) : ''
  // Meta does not deliver marketing templates to US (+1) numbers: those contacts are skipped.
  const inSeg = contacts.filter((c) => inSegment(c, seg))
  const usShare = inSeg.length ? inSeg.filter((c) => c.country === 'United States' || c.phone.startsWith('+1 ')).length / inSeg.length : 0
  const usSkip = ch === 'whatsapp' && tpl?.cat === 'Marketing' ? Math.round(reachable * usShare) : 0
  const can = reachable - usSkip
  const smsFull = `${d.body}\nReply STOP to opt out`
  const smsUnicode = !GSM.test(smsFull)
  const pickTemplate = (name) => {
    const t = templates.find((x) => x.name === name)
    setD((x) => ({ ...x, tplName: name, tplId: t?.id, subject: t ? t.subject : x.subject, blocks: t ? [newBlock('text', { text: t.body })] : x.blocks }))
  }
  const setBlock = (id, p) => setD((x) => ({ ...x, blocks: x.blocks.map((b) => (b.id === id ? { ...b, ...p } : b)) }))
  const moveBlock = (i, by) => setD((x) => { const next = [...x.blocks]; const [b] = next.splice(i, 1); next.splice(i + by, 0, b); return { ...x, blocks: next } })
  const removeBlock = (b) => { const before = d.blocks; setD((x) => ({ ...x, blocks: x.blocks.filter((y) => y.id !== b.id) })); toastUndo(`${BLOCK[b.type].label} block removed`, () => setD((x) => ({ ...x, blocks: before }))) }
  const emailBody = blocksText(d.blocks)
  const contentOk = ch === 'whatsapp' ? !!tpl && tpl.status === 'Approved' : ch === 'email' ? d.subject.trim() && emailBody.trim() && (!d.ab || d.subjectB.trim()) : d.body.trim()
  const ahead = hoursAhead(d.date, d.time)
  const tzOk = d.when === 'later' && ahead >= 24
  const ok = [true, d.name.trim() && can > 0, contentOk, d.when === 'now' || (d.date && d.time && ahead > 0)]
  const allOk = ok.every(Boolean)
  const why = !d.name.trim() ? 'Name the campaign on the Audience step.' : can === 0 ? 'Nobody in this segment can receive this channel.' : !contentOk ? 'Finish the content first.' : d.when === 'later' && ahead <= 0 ? 'Pick a time in the future.' : ''
  const save = (status) => onSave({
    ...d, id: draft.id || 'cp' + Date.now(), name: d.name.trim() || 'Untitled campaign', status, segment: segmentLabel(seg), recipients: can,
    body: ch === 'email' ? emailBody : d.body, tz: tzOk && d.tz,
    sent: status === 'Draft' ? '—' : status === 'Sending' ? 'Today' : fmtWhen(d.date, d.time), sentKey: status === 'Sending' ? '2026-11-17' : undefined,
    open: null, click: null, reply: null, unsub: null, ab: ch === 'email' && d.ab, template: ch === 'whatsapp' ? tpl?.name : undefined,
  })
  const last = step === STEPS.length - 1
  return (
    <>
      <Modal open onClose={onClose} title={draft.id ? `Edit · ${draft.name}` : 'Create campaign'} width={720}
        footer={(
          <>
            <Button variant="ghost" className="crm-foot-left" onClick={() => save('Draft')}>Save draft</Button>
            {step > 0 && <Button onClick={() => setStep(step - 1)}>Back</Button>}
            {!last && <Button variant="primary" disabled={!ok[step]} onClick={() => setStep(step + 1)}>Continue to {STEPS[step + 1].toLowerCase()}</Button>}
            {last && <Button variant="primary" icon={Send} disabled={!allOk} title={why || undefined} onClick={() => (d.when === 'now' ? setConfirm(true) : save('Scheduled'))}>{d.when === 'now' ? 'Send now' : 'Schedule campaign'}</Button>}
          </>
        )}>
        <ol className="crm-steps" aria-label="Steps">
          {STEPS.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : ''}><span className="ez-mono">{i + 1}</span>{s}</li>)}
        </ol>
        {step === 0 && (
          <div className="stack">
            <div className="crm-ch-pick" role="radiogroup" aria-label="Channel">
              {Object.entries(CHANNELS).map(([id, c]) => {
                const I = CH_ICON[id]
                return (
                  <button key={id} type="button" role="radio" aria-checked={ch === id} className={`crm-ch-card ${ch === id ? 'on' : ''}`} onClick={() => setChannel(id)}>
                    <I strokeWidth={1.8} aria-hidden="true" /><b className="small">{c.label}</b>
                    <span className="xs muted">{c.optin == null ? 'All subscribed contacts' : <><span className="ez-mono">{c.optin.toLocaleString()}</span> opted in</>}</span>
                  </button>
                )
              })}
            </div>
            <Field label={ch === 'email' ? 'From' : ch === 'messenger' ? 'Facebook page' : ch === 'sms' ? 'Sender number' : 'WhatsApp number'}>
              <Select options={meta.from} value={d.from} onChange={setFrom} />
            </Field>
            {POLICY[ch] && <Alert tone="info">{POLICY[ch]}</Alert>}
            {ch === 'messenger' && (
              <div className="row between crm-top">
                <div><div className="small">Ask for marketing opt-in in Messenger conversations</div><div className="xs muted">Agents' replies offer the opt-in while the 24-hour window is open. Opt-ins grow this audience.</div></div>
                <Switch on={messenger.askOptIn} onChange={(v) => messengerStore.set({ ...messenger, askOptIn: v })} label="Ask for marketing opt-in" />
              </div>
            )}
          </div>
        )}
        {step === 1 && (
          <div className="stack">
            <Field label="Campaign name"><Input value={d.name} onChange={set('name')} placeholder={ch === 'whatsapp' ? 'e.g. Black Friday early access' : 'e.g. December product update'} /></Field>
            <div className="grid g2">
              <Field label="Segment" hint="Segments are made on the Contacts page"><Select options={segments.map((s) => segmentLabel(s))} value={segmentLabel(seg)} onChange={set('segment')} /></Field>
              <Field label="Product" hint="Replies land in this product's inbox"><Select options={['Both', ...PRODUCTS.map((p) => p.name)]} value={d.product} onChange={set('product')} /></Field>
            </div>
            <div className="crm-stat">
              <small>Audience</small>
              <b className="small"><span className="ez-mono">{n(can)}</span> of <span className="ez-mono">{n(size)}</span> contacts in the segment will get this</b>
              <Progress value={size ? (can / size) * 100 : 0} tone="ok" />
              <span className="xs muted">{ch === 'email' ? 'Unsubscribed contacts are already left out of the segment count.' : <><span className="ez-mono">{n(size - reachable)}</span> skipped: {NO_REACH[ch]}{usSkip ? <>; <span className="ez-mono">{n(usSkip)}</span> with a US number</> : ''}</>}</span>
              {ch === 'messenger' && <span className="xs muted">Meta limits how often one person gets marketing messages from your Page. Anyone who got one recently gets this one when their limit resets.</span>}
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="row between crm-pad-b">
            <span className="small muted">{ch === 'email' ? 'Build the email from blocks.' : ch === 'whatsapp' ? 'Pick an approved template.' : 'Write the message.'}</span>
            <span className="row crm-gap-sm">
              {ch === 'email' && <Button size="sm" variant="ghost" icon={Eye} onClick={() => setPreview(true)}>Preview</Button>}
              <Button size="sm" variant="ghost" icon={FlaskConical} disabled={!contentOk} onClick={() => setTest(true)}>Send test</Button>
            </span>
          </div>
        )}
        {step === 2 && ch === 'email' && (
          <div className="stack">
            <Field label="Start from a template" hint="Loads the template's subject and text. Merge fields are filled in per contact."><Select options={['Blank', ...templates.map((t) => t.name)]} value={d.tplName} onChange={(e) => pickTemplate(e.target.value)} /></Field>
            <Field label={d.ab ? 'Subject (A)' : 'Subject'}><Input value={d.subject} onChange={set('subject')} placeholder="December at Acme: what's new" /></Field>
            <div className="row between"><span className="small">A/B test the subject line</span><Switch on={d.ab} onChange={set('ab')} label="A/B test" /></div>
            {d.ab && (
              <>
                <Field label="Subject (B)"><Input value={d.subjectB} onChange={set('subjectB')} /></Field>
                <div className="grid g3">
                  <Field label="Test group" hint="Split evenly between A and B"><Pick options={[10, 20, 30, 50].map((v) => [v, `${v}% of the audience`])} value={d.abSize} onChange={(e) => setD((x) => ({ ...x, abSize: Number(e.target.value) }))} /></Field>
                  <Field label="Winner by"><Select options={['Open rate', 'Click rate', 'Manual']} value={d.abMetric} onChange={set('abMetric')} /></Field>
                  {d.abMetric !== 'Manual' && <Field label="Wait before picking"><Select options={['1 hour', '4 hours', '12 hours', '1 day']} value={d.abWait} onChange={set('abWait')} /></Field>}
                </div>
                <div className="xs muted">{d.abMetric === 'Manual' ? `${d.abSize}% get A or B. You pick the winner from the results; the rest wait until you do.` : `${d.abSize}% get A or B. After ${d.abWait}, the one with the higher ${d.abMetric.toLowerCase()} goes to the other ${100 - d.abSize}%.`}</div>
              </>
            )}
            <div>
              <div className="crm-sub ez-overline">Content</div>
              <div className="stack sm">
                {d.blocks.map((b, i) => {
                  const B = BLOCK[b.type]
                  return (
                    <div key={b.id} className="crm-block-row">
                      <span className="crm-flow-icon" title={B.label}><B.icon strokeWidth={1.8} aria-hidden="true" /></span>
                      <div className="grow stack sm crm-min0">
                        {b.type === 'heading' && <Input value={b.text} onChange={(e) => setBlock(b.id, { text: e.target.value })} placeholder="Heading" aria-label="Heading" />}
                        {b.type === 'text' && <Textarea rows={4} value={b.text} onChange={(e) => setBlock(b.id, { text: e.target.value })} placeholder={'Hi {{first_name}},'} aria-label="Text" />}
                        {b.type === 'button' && <div className="grid g2"><Input value={b.text} onChange={(e) => setBlock(b.id, { text: e.target.value })} aria-label="Button label" /><Input value={b.url} onChange={(e) => setBlock(b.id, { url: e.target.value })} aria-label="Button link" /></div>}
                        {b.type === 'image' && <div className="grid g2"><Input value={b.url} onChange={(e) => setBlock(b.id, { url: e.target.value })} placeholder="Image link" aria-label="Image link" /><Input value={b.alt} onChange={(e) => setBlock(b.id, { alt: e.target.value })} placeholder="Describe the image" aria-label="Image description" /></div>}
                        {b.type === 'divider' && <hr className="divider" />}
                      </div>
                      <Menu align="right" width={170} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${B.label.toLowerCase()} block`} />}>
                        <MenuItem icon={ArrowUp} disabled={i === 0} onClick={() => moveBlock(i, -1)}>Move up</MenuItem>
                        <MenuItem icon={ArrowDown} disabled={i === d.blocks.length - 1} onClick={() => moveBlock(i, 1)}>Move down</MenuItem>
                        <MenuSep />
                        <MenuItem icon={Trash2} danger onClick={() => removeBlock(b)}>Remove block</MenuItem>
                      </Menu>
                    </div>
                  )
                })}
                <div>
                  <Menu width={190} trigger={<Button size="sm" icon={Plus}>Add block</Button>}>
                    {Object.entries(BLOCK).map(([type, B]) => <MenuItem key={type} icon={B.icon} onClick={() => setD((x) => ({ ...x, blocks: [...x.blocks, newBlock(type)] }))}>{B.label}</MenuItem>)}
                  </Menu>
                </div>
              </div>
            </div>
          </div>
        )}
        {step === 2 && ch === 'whatsapp' && (!tpl ? (
          <Empty icon={MessageCircle} title="No approved template" action={<Button icon={Plus} onClick={() => setNewWa(true)}>Create template</Button>}>This number has no template that Meta has approved yet.</Empty>
        ) : (
          <div className="crm-wa-split">
            <div className="stack">
              <Field label="Template" hint="Only templates approved by Meta can be sent.">
                <Pick value={tpl.name} onChange={(e) => setD((x) => ({ ...x, template: e.target.value, vars: {} }))}
                  options={waList.map((t) => [t.name, `${t.name} · ${t.cat}${t.status !== 'Approved' ? ` (${t.status === 'Pending' ? 'in review' : t.status.toLowerCase()})` : ''}`, t.status !== 'Approved'])} />
              </Field>
              <div className="xs muted">{tpl.cat} · {tpl.lang}. <button type="button" className="crm-link" onClick={() => setNewWa(true)}>Create template</button></div>
              {waList.filter((t) => t.status !== 'Approved').map((t) => (
                <div key={t.id} className="xs muted"><span className="ez-mono">{t.name}</span>: {t.status === 'Pending' ? 'in review with Meta' : `rejected by Meta${t.reason ? `, ${t.reason.toLowerCase()}` : ''}`}. {t.status === 'Rejected' && <button type="button" className="crm-link" onClick={() => navigate('/settings/channels?tab=templates')}>Fix and resubmit</button>}</div>
              ))}
              {usSkip > 0 && <Alert tone="warning">Meta does not deliver marketing templates to US phone numbers. {n(usSkip)} contacts with a +1 number are skipped.</Alert>}
              {vars.length > 0 && (
                <div>
                  <div className="crm-sub ez-overline">Variables</div>
                  <div className="stack sm">
                    {vars.map(([v], i) => (
                      <div key={`${tpl.name}-${i}`} className="crm-var-row">
                        <span className="ez-mono xs muted">{`{{${i + 1}}}`}</span>
                        <Select aria-label={`Variable ${i + 1}`} options={[...new Set([v, 'first_name', 'company', 'order_number', 'discount_code'])]}
                          value={d.vars[i + 1] ? d.vars[i + 1].slice(1, -1) : v}
                          onChange={(e) => setD((x) => ({ ...x, vars: { ...x.vars, [i + 1]: e.target.value === v ? undefined : `[${e.target.value}]` } }))} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="crm-phone" aria-label="WhatsApp preview">
              <div className="crm-phone-head"><Avatar name={d.from.split(' · ')[0]} size={24} /><div><b>{d.from.split(' · ')[0]}</b><div className="xs muted">Business account</div></div></div>
              <div className="crm-phone-body">
                <div className="crm-bubble">{preview1}<span className="crm-bubble-time">{d.when === 'later' ? d.time : '10:40'}</span></div>
                {tpl.button && <div className="crm-bubble-btn">{tpl.button}</div>}
              </div>
              <div className="xs muted crm-phone-note">Preview with sample values</div>
            </div>
          </div>
        ))}
        {step === 2 && ch === 'sms' && (
          <div className="stack">
            <Field label="Message" hint={`${smsFull.length} characters with the opt-out line · ${smsUnicode ? 'Unicode (an emoji or special character): 70 per message, 67 per part' : 'GSM-7: 160 per message, 153 per part'} · ${smsParts(smsFull)} ${smsParts(smsFull) === 1 ? 'part' : 'parts'} per contact`}>
              <Textarea rows={4} value={d.body} onChange={set('body')} placeholder="Acme Pay: payouts now arrive the next business day. Details: acmepay.io/payouts" />
            </Field>
            <div className="crm-preview small crm-pre">{smsFull}</div>
            <div className="xs muted">Estimated cost: <span className="ez-mono">${(smsParts(smsFull) * SMS_RATE).toFixed(4)}</span> per contact, about <span className="ez-mono">${(smsParts(smsFull) * SMS_RATE * can).toFixed(2)}</span> for {n(can)} contacts at the Twilio US rate.</div>
          </div>
        )}
        {step === 2 && ch === 'messenger' && (
          <div className="stack">
            <Field label="Message"><Textarea rows={4} value={d.body} onChange={set('body')} placeholder="Hi {{first_name}}, …" /></Field>
            <Field label="Button" hint="Optional"><Input value={d.button} onChange={set('button')} placeholder="Save my seat" /></Field>
          </div>
        )}
        {step === 3 && (
          <div className="stack">
            <Segmented value={d.when} onChange={set('when')} items={[{ id: 'later', label: 'Schedule' }, { id: 'now', label: 'Send now' }]} />
            {d.when === 'later' && (
              <>
                <div className="grid g2"><Field label="Date"><Input type="date" value={d.date} min="2026-11-17" onChange={set('date')} /></Field><Field label="Time"><Input type="time" value={d.time} onChange={set('time')} /></Field></div>
                {tzOk
                  ? <div className="row between"><span className="small">Send at this time in each contact's timezone</span><Switch on={d.tz} onChange={set('tz')} label="Contact timezone" /></div>
                  : <div className="xs muted">Sending in each contact's timezone needs a send time at least 24 hours from now.</div>}
              </>
            )}
            <div className="row between"><span className="small">{ch === 'email' ? 'Track opens and clicks' : 'Track link clicks'}</span><Switch on={d.track} onChange={set('track')} label="Tracking" /></div>
            <div className="crm-stat">
              <small>Summary</small>
              <b className="small">{d.name.trim() || 'Untitled campaign'} · {meta.label}</b>
              <span className="xs muted"><span className="ez-mono">{n(can)}</span> contacts in “{segmentLabel(seg)}” · from {d.from}</span>
            </div>
            {why && <Alert tone="warning">{why}</Alert>}
            <div className="xs muted">{meta.unsub}</div>
          </div>
        )}
      </Modal>
      <Confirm open={confirm} title={`Send to ${n(can)} contacts now?`} confirmLabel="Send now" onConfirm={() => save('Sending')} onClose={() => setConfirm(false)}>
        “{d.name.trim()}” goes out by {meta.label} right away. Messages that are out cannot be taken back.
      </Confirm>
      {test && <TestModal channel={ch} onClose={() => setTest(false)} />}
      {preview && <EmailPreview subject={d.subject} from={d.from} blocks={d.blocks} onClose={() => setPreview(false)} onTest={() => setTest(true)} />}
      {newWa && <WaTemplateModal num={num} onClose={() => setNewWa(false)} onSaved={() => setNewWa(false)} />}
    </>
  )
}

/* ---------------- Sequences (email automation builder) ---------------- */
const STEP_ICON = { email: Mail, wait: Clock, cond: GitBranch, task: CheckSquare }
const WAITS = [
  ['Wait X time', 'Wait 2 days', 'Any time'],
  ['Wait until weekday', 'Wait until weekday', 'Next Monday, 09:00 contact time'],
  ['Wait until date', 'Wait until date', '1 Dec 2026'],
  ['Wait until date + time', 'Wait until date + time', '1 Dec 2026 · 10:00'],
  ['Wait for business hours', 'Wait for business hours', 'Mon–Fri 09:00–17:00 contact time'],
  ['Wait until condition', 'Wait until condition', 'Until contact opens last email, max 5 days'],
]
const STOPS = [['stopReply', 'Stop when the contact replies'], ['stopMeeting', 'Stop when a meeting is booked'], ['stopChat', 'Stop when the contact opens a chat'], ['businessDays', 'Only send on business days']]
const NEW_SET = { stopReply: true, stopMeeting: true, stopChat: false, businessDays: true, window: '09:00–17:00 contact time' }

export function Sequences() {
  const seqs = use(sequencesStore)
  const templates = use(templatesStore)
  const [openId, setOpenId] = useOpenId()
  const [tab, setTab] = useState('steps')
  const [editStep, setEditStep] = useState(null)
  const [del, setDel] = useState(null)
  const navigate = useNavigate()
  const s = seqs.find((x) => x.id === openId) ?? (openId ? null : seqs[0])
  const patch = (p) => patchIn(sequencesStore, s.id, p)
  const newSequence = () => {
    const id = 's' + Date.now()
    sequencesStore.set((all) => [...all, { id, name: 'Untitled sequence', from: "Contact owner's mailbox", trigger: 'Added by hand', active: 0, total: 0, replied: 0, meetings: 0, status: 'off', set: NEW_SET, steps: [{ id: 'st1', type: 'email', label: 'First email', tpl: null }] }])
    setOpenId(id); setTab('steps'); toast('Sequence created. Name it, add steps, then activate it.')
  }
  const setSteps = (fn) => patch((x) => ({ steps: fn(x.steps) }))
  const addStep = (step) => { const st = { id: 'st' + Date.now(), ...step }; setSteps((all) => [...all, st]); if (st.type === 'email' || isCondWait(st)) setEditStep(st) }
  const removeStep = (st) => { const before = s.steps; setSteps((all) => all.filter((x) => x.id !== st.id)); toastUndo('Step removed', () => patchIn(sequencesStore, s.id, { steps: before })) }
  const moveStep = (i, by) => setSteps((all) => { const next = [...all]; const [x] = next.splice(i, 1); next.splice(i + by, 0, x); return next })
  const toggle = () => {
    if (s.status !== 'on' && s.steps.some((st) => st.type === 'email' && !templates.some((t) => t.id === st.tpl))) return toast('Choose a template for every email step before activating')
    if (s.status !== 'on' && !s.steps.length) return toast('Add a step before activating')
    patch({ status: s.status === 'on' ? 'off' : 'on' })
    toast(s.status === 'on' ? `"${s.name}" paused. Nobody new is enrolled.` : `"${s.name}" is active`)
  }
  const rows = s ? enrollRows(use(enrollStore), s.id) : []

  return (
    <>
      <PageHeader title="Sequences" subtitle="Automated email steps sent from the rep's own mailbox. A reply stops the sequence."
        actions={<Button variant="primary" icon={Plus} onClick={newSequence}>Create sequence</Button>} />
      {seqs.length === 0 ? <Empty icon={Mail} title="No sequences yet" action={<Button icon={Plus} onClick={newSequence}>Create sequence</Button>}>A sequence sends a few emails on a schedule and stops when the contact replies.</Empty> : (
        <div className={`crm-split ${openId ? 'crm-split--open' : ''}`}>
          <Panel pad={false} className="crm-split-list">
            {seqs.map((x) => (
              <button key={x.id} type="button" className={`crm-seq ${s?.id === x.id ? 'on' : ''}`} aria-current={s?.id === x.id ? 'true' : undefined} onClick={() => { setOpenId(x.id); setTab('steps') }}>
                <span className="row between"><b className="small strong truncate">{x.name}</b>{x.status !== 'on' && <Chip>Paused</Chip>}</span>
                <span className="xs muted crm-seq-meta">{x.steps.filter((t) => t.type === 'email').length} emails · {x.active} enrolled · {x.replied} replied</span>
              </button>
            ))}
          </Panel>

          {!s ? <NotFound what="Sequence" all="sequences" onBack={() => setOpenId(null)} /> : (
            <div className="crm-min0">
              <Panel title={<input className="crm-title-input" value={s.name} onChange={(e) => patch({ name: e.target.value })} aria-label="Sequence name" />}
                actions={(
                  <>
                    <Button size="sm" icon={s.status === 'on' ? Pause : Play} onClick={toggle}>{s.status === 'on' ? 'Pause' : 'Activate'}</Button>
                    <Menu align="right" width={190} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More actions" />}>
                      <MenuItem icon={Trash2} danger onClick={() => setDel(s)}>Delete sequence</MenuItem>
                    </Menu>
                  </>
                )}>
                <div className="crm-pad-b-lg">
                  <MiniStats items={[
                    { label: 'Enrolled now', value: s.active },
                    { label: 'Replied', value: s.replied },
                    { label: 'Meetings booked', value: s.meetings },
                    { label: 'Reply rate', value: s.total ? `${Math.round((s.replied / s.total) * 100)}%` : '—', extra: s.total ? <div className="xs muted">of {s.total} enrolled so far</div> : null },
                  ]} />
                </div>
                <Tabs variant="chip" value={tab} onChange={setTab} items={[{ id: 'steps', label: 'Steps' }, { id: 'settings', label: 'Settings' }, { id: 'enrolled', label: 'Enrolled' }]} />

                {tab === 'steps' && (
                  <div className="crm-flow">
                    <div className="crm-flow-trigger"><b className="small strong">Trigger</b><span className="small muted">{s.trigger}</span></div>
                    {s.steps.length === 0 && <div className="xs muted crm-pad-t">No steps yet.</div>}
                    {s.steps.map((st, i) => {
                      const I = STEP_ICON[st.type]
                      const t = st.type === 'email' ? templates.find((x) => x.id === st.tpl) : null
                      return (
                        <div key={st.id} className="crm-flow-step-wrap">
                          <div className="crm-flow-line" />
                          <div className="crm-flow-step">
                            <span className="crm-flow-icon"><I strokeWidth={1.8} aria-hidden="true" /></span>
                            <div className="grow">
                              <div className="small strong">{st.type === 'email' ? `Email ${s.steps.slice(0, i + 1).filter((x) => x.type === 'email').length}: ` : ''}{st.label}</div>
                              <div className="xs muted truncate">
                                {st.type !== 'email' ? st.meta
                                  : t ? <>Template: <button type="button" className="crm-link" onClick={() => navigate(`/crm/templates?id=${t.id}`)}>{t.name}</button></>
                                    : <button type="button" className="crm-link" onClick={() => setEditStep(st)}>Choose a template</button>}
                              </div>
                            </div>
                            {t && s.total > 0 && t.used > 0 && <span className="xs muted crm-nowrap"><span className="ez-mono">{t.open}%</span> open</span>}
                            <Menu align="right" width={170} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for step ${i + 1}`} />}>
                              <MenuItem icon={Pencil} onClick={() => setEditStep(st)}>Edit step</MenuItem>
                              <MenuItem icon={ArrowUp} disabled={i === 0} onClick={() => moveStep(i, -1)}>Move up</MenuItem>
                              <MenuItem icon={ArrowDown} disabled={i === s.steps.length - 1} onClick={() => moveStep(i, 1)}>Move down</MenuItem>
                              <MenuSep />
                              <MenuItem icon={Trash2} danger onClick={() => removeStep(st)}>Remove step</MenuItem>
                            </Menu>
                          </div>
                        </div>
                      )
                    })}
                    <div className="crm-flow-step-wrap">
                      <div className="crm-flow-line" />
                      <Menu width={260} trigger={<Button size="sm" icon={Plus}>Add step</Button>}>
                        <MenuItem icon={Mail} onClick={() => addStep({ type: 'email', label: 'New email', tpl: null })}>Email</MenuItem>
                        <MenuItem icon={CheckSquare} onClick={() => addStep({ type: 'task', label: 'Task for owner', meta: 'Due same day' })}>Task for owner</MenuItem>
                        <MenuItem icon={GitBranch} onClick={() => addStep({ type: 'cond', label: 'If no reply', meta: 'Else: exit' })}>Condition</MenuItem>
                        <MenuLabel>Wait</MenuLabel>
                        {WAITS.map(([l, label, meta]) => <MenuItem key={l} icon={Clock} onClick={() => addStep({ type: 'wait', label, meta })}>{l}</MenuItem>)}
                      </Menu>
                    </div>
                    <div className="crm-flow-end"><Reply size={14} strokeWidth={1.8} aria-hidden="true" />Exits when a stop rule in Settings is met, or on unsubscribe</div>
                  </div>
                )}

                {tab === 'settings' && (
                  <div className="stack">
                    <Field label="Trigger" hint="What enrolls a contact"><Select options={[...new Set([s.trigger, ...SEQ_TRIGGERS])]} value={s.trigger} onChange={(e) => patch({ trigger: e.target.value })} /></Field>
                    <Field label="Send from" hint="Each email goes from this connected mailbox and lands in its Sent folder.">
                      <Select options={["Contact owner's mailbox", 'sara@acme.com', 'tanvir@acme.com', 'rafi@acme.com']} value={s.from} onChange={(e) => patch({ from: e.target.value })} />
                    </Field>
                    {STOPS.map(([k, l]) => (
                      <div key={k} className="row between"><span className="small">{l}</span><Switch on={!!s.set?.[k]} label={l} onChange={(v) => patch((x) => ({ set: { ...x.set, [k]: v } }))} /></div>
                    ))}
                    <Field label="Sending window"><Select options={['09:00–17:00 contact time', '08:00–18:00 contact time', 'Any time']} value={s.set?.window} onChange={(e) => patch((x) => ({ set: { ...x.set, window: e.target.value } }))} /></Field>
                    <div className="xs muted">Settings save as you change them.</div>
                  </div>
                )}

                {tab === 'enrolled' && (rows.length > 0 ? (
                  <>
                    <Table columns={[
                      { key: 'n', label: 'Contact', render: (r) => <span className="row"><Avatar name={r.n} size={24} />{r.n}</span> },
                      { key: 'step', label: 'Current step' },
                      { key: 'next', label: 'Next send', render: (r) => <span className="xs muted ez-mono">{r.next}</span> },
                      { key: 'st', label: 'State', render: (r) => <Chip tone={r.st === 'Replied' ? 'ok' : r.st === 'Bounced' ? 'bad' : undefined}>{r.st}</Chip> },
                    ]} rows={rows} onRowClick={(r) => navigate(contactHref(r.contact))} />
                    <div className="xs muted crm-pad-t">The latest {rows.length} of {s.total} contacts enrolled so far. Enroll more from a contact, or select contacts on the Contacts page.</div>
                  </>
                ) : <Empty icon={Users} title="Nobody is enrolled" action={s.status === 'on' ? <Button onClick={() => navigate('/crm/contacts')}>Enroll from Contacts</Button> : undefined}>{s.status === 'on' ? `Contacts are enrolled when this happens: ${s.trigger.toLowerCase()}, or by hand.` : 'Activate the sequence. Contacts are enrolled when its trigger fires.'}</Empty>)}
              </Panel>
            </div>
          )}
        </div>
      )}

      {editStep && s && <StepModal step={s.steps.find((x) => x.id === editStep.id) ?? editStep} templates={templates} onClose={() => setEditStep(null)}
        onSave={(p) => { setSteps((all) => all.map((x) => (x.id === editStep.id ? { ...x, ...p } : x))); setEditStep(null) }} />}
      <Confirm open={!!del} title="Delete sequence?" confirmLabel="Delete sequence" danger onClose={() => setDel(null)}
        onConfirm={() => { sequencesStore.set((all) => all.filter((x) => x.id !== del.id)); setOpenId(null); toast(`Sequence "${del.name}" deleted`) }}>
        “{del?.name}” and its steps are removed.{del?.active ? ` The ${del.active} contacts enrolled now get no more emails from it.` : ''}
      </Confirm>
    </>
  )
}

/* "Wait until" (Customer.io): wait for one of several conditions, each with its own path, up to a max time. */
const PATH_KINDS = {
  'Opens or clicks a message': ['Opens the last email', 'Clicks a link in the last email', 'Replies to the last email'],
  'Performs an event': ['Logged in', 'Imported contacts', 'Connected mailbox', 'Exported report', 'Viewed pricing'],
  'Joins a segment': null, // the saved segments
  'Contact attribute': ['Status changes to Client', 'Plan changes', 'Lead score passes the hot threshold'],
}
const PATH_THEN = ['Continue to the next step', 'Skip to the last email', 'Exit the sequence']
const pathText = (p) => `${p.value.charAt(0).toLowerCase()}${p.value.slice(1)}`
const waitMeta = (paths, max, timeout) => `Until ${paths.map(pathText).join(' or ')}, max ${max} ${max === 1 ? 'day' : 'days'}. Then: ${timeout.toLowerCase()}`
const isCondWait = (st) => st.type === 'wait' && /condition/i.test(st.label)

function StepModal({ step, templates, onClose, onSave }) {
  const segments = use(segmentsStore)
  const [label, setLabel] = useState(step.label)
  const [tpl, setTpl] = useState(step.tpl ?? '')
  const [meta, setMeta] = useState(step.meta ?? '')
  const [paths, setPaths] = useState(() => step.paths ?? [{ id: 1, kind: 'Opens or clicks a message', value: /logs in/i.test(step.meta || '') ? 'Logged in' : 'Opens the last email', then: PATH_THEN[0] }].map((p) => (/logs in/i.test(step.meta || '') ? { ...p, kind: 'Performs an event' } : p)))
  const [max, setMax] = useState(step.max ?? (Number(/max (\d+)/.exec(step.meta || '')?.[1]) || 5))
  const [timeout, setTimeoutThen] = useState(step.timeout ?? PATH_THEN[0])
  const email = step.type === 'email'
  const cond = isCondWait(step)
  const values = (kind) => PATH_KINDS[kind] ?? segments.map((x) => `Joins "${x.label}"`)
  const setPath = (id, p) => setPaths((all) => all.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const valid = label.trim() && (!email || tpl) && (!cond || (paths.length && max > 0))
  const save = () => onSave(email ? { label: label.trim(), tpl } : cond ? { label: label.trim(), paths, max: Number(max), timeout, meta: waitMeta(paths, Number(max), timeout) } : { label: label.trim(), meta: meta.trim() })
  return (
    <Modal open onClose={onClose} title="Edit step" width={cond ? 620 : 460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={save}>Save step</Button></>}>
      <div className="stack">
        <Field label="Name"><Input value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
        {email && <Field label="Template" hint="Edit the wording on the Templates page"><Pick options={[['', 'Choose a template'], ...templates.map((t) => [t.id, `${t.name} · ${t.folder}`])]} value={tpl} onChange={(e) => setTpl(e.target.value)} /></Field>}
        {!email && !cond && <Field label={step.type === 'wait' ? 'How long, or until when' : step.type === 'cond' ? 'Otherwise' : 'Due'}><Input value={meta} onChange={(e) => setMeta(e.target.value)} /></Field>}
        {cond && (
          <>
            <div className="small muted">The contact waits here until one of these happens. Each one can lead somewhere else.</div>
            {paths.map((p, i) => (
              <div key={p.id} className="crm-path">
                <span className="xs muted ez-mono">Path {i + 1}</span>
                <Pick aria-label="Condition type" options={Object.keys(PATH_KINDS).map((k) => [k])} value={p.kind} onChange={(e) => setPath(p.id, { kind: e.target.value, value: values(e.target.value)[0] })} />
                <Pick aria-label="Condition" options={values(p.kind).map((v) => [v])} value={p.value} onChange={(e) => setPath(p.id, { value: e.target.value })} />
                <Pick aria-label="Then" options={PATH_THEN.map((v) => [v, `Then: ${v.toLowerCase()}`])} value={p.then} onChange={(e) => setPath(p.id, { then: e.target.value })} />
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove path ${i + 1}`} disabled={paths.length === 1} onClick={() => setPaths((all) => all.filter((x) => x.id !== p.id))} />
              </div>
            ))}
            <div><Button size="sm" icon={Plus} onClick={() => setPaths((all) => [...all, all.some((x) => x.value === 'Opens the last email') ? { id: Date.now(), kind: 'Performs an event', value: 'Logged in', then: PATH_THEN[0] } : { id: Date.now(), kind: 'Opens or clicks a message', value: 'Opens the last email', then: PATH_THEN[0] }])}>Add path</Button></div>
            <div className="grid g2">
              <Field label="Wait at most (days)"><Input type="number" min="1" value={max} onChange={(e) => setMax(Math.max(1, Number(e.target.value) || 1))} /></Field>
              <Field label="If nothing happens by then"><Select options={PATH_THEN} value={timeout} onChange={(e) => setTimeoutThen(e.target.value)} /></Field>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

/* ---------------- Templates ---------------- */
/* AI rewrite of the template body. Built-in AI, paid with workspace AI credits (one credit per rewrite). */
const CONTRACT = [[/\bdo not\b/g, "don't"], [/\bDo not\b/g, "Don't"], [/\bit is\b/g, "it's"], [/\bIt is\b/g, "It's"], [/\bI am\b/g, "I'm"], [/\byou are\b/g, "you're"], [/\bwe are\b/g, "we're"], [/\bhas not\b/g, "hasn't"], [/\bhave not\b/g, "haven't"], [/\bI will\b/g, "I'll"]]
const EXPAND = [[/\bdon't\b/gi, 'do not'], [/\bit's\b/g, 'it is'], [/\bIt's\b/g, 'It is'], [/\bI'm\b/g, 'I am'], [/\byou're\b/g, 'you are'], [/\bwe're\b/g, 'we are'], [/\bhasn't\b/g, 'has not'], [/\bhaven't\b/g, 'have not'], [/\bI'll\b/g, 'I will'], [/\bThanks\b/g, 'Thank you'], [/\bHappy to\b/g, 'I would be glad to'], [/\bWant a\b/g, 'Would you like a']]
const paras = (body) => body.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)
const firstSentence = (p) => (/^\d\./.test(p) ? p : (p.match(/^[^.?!]*[.?!:]/)?.[0] ?? p))
const AI_MODES = {
  shorter: ['Make it shorter', (body) => {
    const ps = paras(body)
    if (ps.length <= 2) return ps.map(firstSentence).join('\n\n')
    const [hi, ...rest] = ps
    const sign = rest.pop()
    // Keep the greeting, the first sentence of each paragraph (lists lose their last items) and the sign-off.
    const mid = rest.map((p) => (/^\d\./m.test(p) ? p.split('\n').slice(0, 2).join('\n') : firstSentence(p))).slice(0, 2)
    return [hi, ...mid, sign].join('\n\n')
  }],
  friendlier: ['Make it friendlier', (body) => {
    const ps = paras(body)
    if (ps.length < 2) return CONTRACT.reduce((t, [a, b]) => t.replace(a, b), body)
    const sign = ps.pop()
    const out = ps.map((p, i) => (i === 0 && /^(Hi|Hello|Dear)\b/.test(p) ? `${p.replace(/^Dear\b/, 'Hi').replace(/,$/, '')}, hope your week is going well.` : p))
    return CONTRACT.reduce((t, [a, b]) => t.replace(a, b), [...out, 'Just reply to this email if anything is unclear. Happy to help.', sign].join('\n\n'))
  }],
  formal: ['Make it more formal', (body) => {
    const ps = paras(body)
    const sign = ps.length > 1 ? ps.pop() : null
    const out = ps.map((p, i) => (i === 0 ? p.replace(/^(Hi|Hello)\b/, 'Dear') : p))
    return EXPAND.reduce((t, [a, b]) => t.replace(a, b), [...out, ...(sign ? [`Kind regards,\n${sign}`] : [])].join('\n\n'))
  }],
}
const MERGE = ['first_name', 'company', 'sender_name', 'booking_link', 'meeting_recording', 'meeting_action_items']

export function Templates() {
  const navigate = useNavigate()
  const list = use(templatesStore)
  const seqs = use(sequencesStore)
  const campaigns = use(campaignsStore)
  const [openId, setOpenId] = useOpenId()
  const [q, setQ] = useState('')
  const [preview, setPreview] = useState('edit')
  const [ai, setAi] = useState(null) // null | { mode, text } | { out: true }
  const [del, setDel] = useState(null)
  const focus = useRef({ k: 'body', at: null }) // where the next merge field goes
  const fields = useRef({})
  const t = list.find((x) => x.id === openId) ?? (openId ? null : list[0])
  useEffect(() => { setAi(null); focus.current = { k: 'body', at: null } }, [t?.id])
  const rewrite = (mode) => {
    // One AI credit per rewrite; nothing runs when the workspace is out of credits.
    if (!spendCredits(1, 'Reply drafts and rewrites')) { setAi({ out: true }); return }
    setAi({ mode, text: AI_MODES[mode][1](t.body) })
  }
  const set = (k, v) => patchIn(templatesStore, t.id, { [k]: v, updated: 'Just now' })
  const shown = list.filter((x) => `${x.name} ${x.subject}`.toLowerCase().includes(q.trim().toLowerCase()))
  const folders = [...new Set(shown.map((x) => x.folder))]
  const allFolders = [...new Set(list.map((x) => x.folder))]
  const render = (s) => s.replace(/{{first_name}}/g, 'Priya').replace(/{{company}}/g, 'Kite HQ').replace(/{{sender_name}}/g, 'Sara Ali').replace(/{{booking_link}}/g, 'acme.ezydesk.com/sara/setup').replace(/{{meeting_recording}}/g, 'acme.ezydesk.com/r/m1').replace(/{{meeting_action_items}}/g, '- Send SSO setup docs\n- Prepare pricing for 20 seats')
  const usedIn = t ? [
    ...seqs.filter((s) => s.steps.some((st) => st.tpl === t.id)).map((s) => ({ label: `Sequence · ${s.name}`, to: `/crm/sequences?id=${s.id}` })),
    ...campaigns.filter((c) => c.tplId === t.id).map((c) => ({ label: `Campaign · ${c.name}`, to: `/crm/campaigns?id=${c.id}` })),
  ] : []
  const create = (from) => {
    const id = 'tp' + Date.now()
    templatesStore.set((all) => [...all, from ? { ...from, id, name: `${from.name} (copy)`, used: 0, open: 0, updated: 'Just now', owner: 'Rafi Hasan' } : { id, name: 'Untitled template', folder: t?.folder ?? 'Sales', subject: '', body: '', used: 0, open: 0, updated: 'Just now', owner: 'Rafi Hasan' }])
    setOpenId(id); setQ(''); setPreview('edit')
  }
  // Merge fields go in at the cursor of the field that was used last (subject or body).
  const insert = (v) => {
    const { k, at } = focus.current
    const text = t[k] ?? ''
    const pos = at ?? text.length
    const token = `{{${v}}}`
    set(k, text.slice(0, pos) + token + text.slice(pos))
    focus.current = { k, at: pos + token.length }
    requestAnimationFrame(() => { const el = fields.current[k]; if (el) { el.focus(); el.setSelectionRange(pos + token.length, pos + token.length) } })
  }
  const track = (k) => ({
    ref: (el) => { fields.current[k] = el },
    onSelect: (e) => { focus.current = { k, at: e.target.selectionStart } },
    onFocus: (e) => { focus.current = { k, at: e.target.selectionStart } },
  })
  const remove = () => {
    // Email steps that used it are left without a template (the sequence shows "Choose a template").
    sequencesStore.set((all) => all.map((s) => ({ ...s, steps: s.steps.map((st) => (st.tpl === del.id ? { ...st, tpl: null } : st)) })))
    templatesStore.set((all) => all.filter((x) => x.id !== del.id))
    setOpenId(null); toast(`Template "${del.name}" deleted`)
  }

  return (
    <>
      <PageHeader title="Templates" subtitle="Reusable emails for campaigns, sequences and one-off sends."
        actions={<Button variant="primary" icon={Plus} onClick={() => create()}>Create template</Button>} />
      {list.length === 0 ? <Empty icon={Mail} title="No templates yet" action={<Button icon={Plus} onClick={() => create()}>Create template</Button>}>Save an email you send often, then reuse it in campaigns, sequences and one-off emails.</Empty> : (
        <div className={`crm-split ${openId ? 'crm-split--open' : ''}`}>
          <Panel pad={false} className="crm-split-list">
            <div className="crm-list-search"><Input icon={Search} placeholder="Search templates" aria-label="Search templates" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            {shown.length === 0 && <div className="small muted crm-list-none">No template matches “{q.trim()}”.</div>}
            {folders.map((f) => (
              <div key={f}>
                <div className="ez-overline crm-folder">{f}</div>
                {shown.filter((x) => x.folder === f).map((x) => (
                  <button key={x.id} type="button" className={`crm-seq ${t?.id === x.id ? 'on' : ''}`} aria-current={t?.id === x.id ? 'true' : undefined} onClick={() => setOpenId(x.id)}>
                    <b className="small strong truncate crm-block">{x.name}</b>
                    <span className="xs muted crm-block">{x.used ? <>Sent {x.used} times · {x.open}% open</> : 'Not sent yet'}</span>
                  </button>
                ))}
              </div>
            ))}
          </Panel>

          {!t ? <NotFound what="Template" all="templates" onBack={() => setOpenId(null)} /> : (
            <Panel title={<input className="crm-title-input" value={t.name} onChange={(e) => set('name', e.target.value)} aria-label="Template name" />}
              actions={(
                <>
                  <Segmented value={preview} onChange={setPreview} items={[{ id: 'edit', label: 'Edit' }, { id: 'preview', label: 'Preview' }]} />
                  <Menu align="right" width={190} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More actions" />}>
                    <MenuItem icon={Copy} onClick={() => create(t)}>Duplicate template</MenuItem>
                    <MenuSep />
                    <MenuItem icon={Trash2} danger onClick={() => setDel(t)}>Delete template</MenuItem>
                  </Menu>
                </>
              )}>
              {preview === 'edit' ? (
                <div className="stack">
                  <Field label="Folder" hint="Pick a folder or type a new name">
                    <Input list="crm-folders" value={t.folder} onChange={(e) => set('folder', e.target.value)} onBlur={(e) => { if (!e.target.value.trim()) set('folder', 'Sales') }} />
                    <datalist id="crm-folders">{allFolders.map((f) => <option key={f} value={f} />)}</datalist>
                  </Field>
                  <Field label="Subject"><Input value={t.subject} onChange={(e) => set('subject', e.target.value)} {...track('subject')} /></Field>
                  <Field label="Body"><Textarea rows={10} className="crm-body-input" value={t.body} onChange={(e) => set('body', e.target.value)} {...track('body')} /></Field>
                  <div className="row wrap between">
                    <span className="row wrap crm-gap-sm">
                      <span className="xs muted">Insert at the cursor:</span>
                      {MERGE.map((v) => (
                        <button key={v} type="button" className="vela-tag crm-var" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(v)}>{`{{${v}}}`}</button>
                      ))}
                    </span>
                    <Menu align="right" width={260} trigger={<Button size="sm" variant="ghost" icon={Sparkles} disabled={!t.body.trim()}>Rewrite with AI</Button>}>
                      <MenuLabel>Rewrite the body</MenuLabel>
                      {Object.entries(AI_MODES).map(([id, [l]]) => <MenuItem key={id} onClick={() => rewrite(id)}>{l}</MenuItem>)}
                      <MenuSep />
                      <div className="crm-menu-note"><AiSource /></div>
                    </Menu>
                  </div>
                  {ai?.out && <AiSource out />}
                  {ai?.text != null && (
                    <div className="crm-ai">
                      <span className="row small strong"><Sparkles size={16} strokeWidth={1.8} aria-hidden="true" className="crm-ai-icon" />{AI_MODES[ai.mode][0]}</span>
                      <pre className="crm-ai-draft">{ai.text}</pre>
                      <div className="row wrap between">
                        <span className="row"><Button size="sm" onClick={() => { const before = t.body; set('body', ai.text); setAi(null); toastUndo('Body replaced', () => set('body', before)) }}>Replace body</Button><Button size="sm" variant="ghost" onClick={() => rewrite(ai.mode)}>Try again</Button><Button size="sm" variant="ghost" onClick={() => setAi(null)}>Discard</Button></span>
                        <AiSource />
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="crm-sub ez-overline">Used in</div>
                    {usedIn.length === 0 ? <div className="small muted">No sequence or campaign uses this template yet.</div> : (
                      <div className="stack sm small">{usedIn.map((u) => <div key={u.to}><button type="button" className="crm-link" onClick={() => navigate(u.to)}>{u.label}</button></div>)}</div>
                    )}
                  </div>
                  <div className="xs muted">Owner: {t.owner} · {t.used ? `sent ${t.used} times, ${t.open}% opened · ` : ''}changes save as you type · updated {t.updated.toLowerCase()}</div>
                </div>
              ) : (
                <div className="crm-preview">
                  <div className="xs muted">From: Sara Ali &lt;sara@acme.com&gt; · To: priya@kitehq.com</div>
                  <div className="strong crm-preview-subject">{render(t.subject) || '(no subject)'}</div>
                  <div className="small crm-pre">{render(t.body)}</div>
                </div>
              )}
            </Panel>
          )}
        </div>
      )}
      <Confirm open={!!del} title="Delete template?" confirmLabel="Delete template" danger onConfirm={remove} onClose={() => setDel(null)}>
        “{del?.name}” is removed.{del && seqs.some((s) => s.steps.some((st) => st.tpl === del.id)) ? ' Sequence steps that use it will need another template.' : ''}
      </Confirm>
    </>
  )
}
