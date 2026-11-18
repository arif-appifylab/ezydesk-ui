import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus, Mail, Clock, GitBranch, CheckSquare, Sparkles, Trash2, Copy, Users, Send, Search, Reply, Pause, Play,
  MessageCircle, Smartphone, MessagesSquare, Info, Inbox,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Table, Tabs, Segmented, Switch, Field, Input, Textarea, Select,
  Drawer, Modal, Menu, MenuItem, MenuLabel, KpiRow, Progress, Empty, Alert,
} from '../../components/ui'
import { CAMPAIGNS, CHANNELS, WA_TEMPLATES, SEQUENCES, TEMPLATES, SEGMENTS, CONTACTS } from './data'
import { contactHref } from './links'
import { useFlash } from './flash'
import { MiniStats } from './Contacts'

const pct = (v) => (v == null ? <span className="muted">—</span> : <span className="ez-mono small">{v.toFixed(1)}%</span>)
const CSTATUS = { Sent: 'ok', Scheduled: 'info', Sending: 'acc', Draft: undefined }
const CH_ICON = { email: Mail, whatsapp: MessageCircle, sms: Smartphone, messenger: MessagesSquare }
const ChannelLabel = ({ ch }) => { const I = CH_ICON[ch]; return <span className="crm-ch"><I strokeWidth={1.8} aria-hidden="true" />{CHANNELS[ch].label}</span> }
const READ_LABEL = { email: 'Opened', whatsapp: 'Read', sms: 'Delivered', messenger: 'Read' }

/* ---------------- Campaigns ---------------- */
export function Campaigns() {
  const navigate = useNavigate()
  const [campaigns, setCampaigns] = useState(CAMPAIGNS)
  const [tab, setTab] = useState('all')
  const [channel, setChannel] = useState('all')
  const [open, setOpen] = useState(null)
  const [builder, setBuilder] = useState(null) // null | {} (new) | campaign (edit draft)
  const [flash, flashNode] = useFlash()
  const rows = campaigns.filter((c) => (tab === 'all' || c.status.toLowerCase() === tab) && (channel === 'all' || c.channel === channel))
  const c = campaigns.find((x) => x.id === open)
  const duplicate = (x) => {
    const copy = { ...x, id: 'cp' + Date.now(), name: `${x.name} (copy)`, status: 'Draft', sent: '—', open: null, click: null, reply: null, unsub: null }
    setCampaigns((all) => [copy, ...all]); setOpen(copy.id); flash('Duplicated as a draft')
  }
  const saveCampaign = (x) => {
    setCampaigns((all) => (all.some((y) => y.id === x.id) ? all.map((y) => (y.id === x.id ? x : y)) : [x, ...all]))
    setBuilder(null); setOpen(null)
    flash(x.status === 'Draft' ? `"${x.name}" saved as a draft` : x.status === 'Sending' ? `"${x.name}" is sending now` : `"${x.name}" scheduled for ${x.sent}`)
  }
  const tpl = c?.template && WA_TEMPLATES.find((t) => t.id === c.template)
  const columns = [
    { key: 'name', label: 'Campaign', render: (r) => <div><div className="strong">{r.name}</div><div className="xs muted">{r.audience}</div></div> },
    { key: 'channel', label: 'Channel', render: (r) => <ChannelLabel ch={r.channel} /> },
    { key: 'status', label: 'Status', render: (r) => <Chip tone={CSTATUS[r.status]}>{r.status}</Chip> },
    { key: 'product', label: 'Product', render: (r) => <span className="small">{r.product}</span> },
    { key: 'sent', label: 'Send date', render: (r) => <span className="xs muted ez-mono">{r.sent}</span> },
    { key: 'open', label: 'Open / read', align: 'right', render: (r) => pct(r.open) },
    { key: 'click', label: 'Click', align: 'right', render: (r) => pct(r.click) },
    { key: 'reply', label: 'Reply', align: 'right', render: (r) => pct(r.reply) },
    { key: 'unsub', label: 'Opt-out', align: 'right', render: (r) => pct(r.unsub) },
  ]
  return (
    <>
      <PageHeader title="Campaigns" subtitle="One-off messages to a segment by email, WhatsApp, SMS or Messenger. Replies go to the inbox."
        actions={<Button variant="primary" icon={Plus} onClick={() => setBuilder({})}>New campaign</Button>} />
      <KpiRow items={[
        { label: 'Messages sent (30 days)', value: '4,126', delta: '3,184 email · 942 other' },
        { label: 'Avg. open / read rate', value: '51.3%', delta: '+2.4 pts', trend: 'up' },
        { label: 'Replies to the inbox', value: '96', delta: '+18', trend: 'up' },
        { label: 'Opt-outs', value: '0.4%', delta: 'Flat' },
      ]} />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'all', label: 'All' }, { id: 'sent', label: 'Sent' }, { id: 'sending', label: 'Sending' }, { id: 'scheduled', label: 'Scheduled' }, { id: 'draft', label: 'Drafts' }]} />
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="crm-toolbar-sel">
            <select className="select" value={channel} onChange={(e) => setChannel(e.target.value)} aria-label="Channel">
              <option value="all">All channels</option>
              {Object.entries(CHANNELS).map(([id, ch]) => <option key={id} value={id}>{ch.label}</option>)}
            </select>
          </div>
          <span className="crm-table-count">{rows.length} of {campaigns.length}</span>
        </div>
        {rows.length ? <Table columns={columns} rows={rows} onRowClick={(r) => setOpen(r.id)} /> : <Empty icon={Send} title="No campaigns">Nothing matches these filters.</Empty>}
      </div>

      <Drawer open={!!c} onClose={() => setOpen(null)} title={c?.name}
        footer={c && <><Button icon={Copy} onClick={() => duplicate(c)}>Duplicate</Button>{c.status === 'Draft' || c.status === 'Scheduled' ? <Button variant="primary" onClick={() => { setOpen(null); setBuilder(c) }}>{c.status === 'Draft' ? 'Edit draft' : 'Edit'}</Button> : null}</>}>
        {c && (
          <div className="stack">
            <div className="row wrap"><Chip tone={CSTATUS[c.status]}>{c.status}</Chip><ChannelLabel ch={c.channel} /><span className="small muted">{c.audience} · <span className="ez-mono">{c.sent}</span></span></div>
            {tpl && <div className="small muted">Template: <span className="ez-mono">{tpl.id}</span> · {tpl.category} · {tpl.lang}</div>}
            {c.open != null || c.click != null ? (
              <>
                <MiniStats items={[[READ_LABEL[c.channel], c.channel === 'sms' ? 98.4 : c.open], ['Clicked', c.click], ['Replied', c.reply], [c.channel === 'email' ? 'Unsubscribed' : 'Opted out', c.unsub]].map(([l, v]) => (
                  { label: l, value: `${v.toFixed(1)}%`, extra: <Progress value={v} /> }
                ))} />
                {c.ab && (
                  <div>
                    <div className="crm-sub ez-overline">A/B test · subject line</div>
                    <div className="stack sm">
                      <div className="crm-ab win"><Chip tone="ok">A · winner</Chip><span className="small grow">{c.id === 'cp3' ? 'Your trial ends Friday: 3 quick tips' : "November at Acme: what's new"}</span><b className="small ez-mono">{(c.open + 4.1).toFixed(1)}%</b></div>
                      <div className="crm-ab"><span className="small strong">B</span><span className="small grow">{c.id === 'cp3' ? 'Get more out of your last 3 days' : 'Six updates you asked for'}</span><b className="small ez-mono">{(c.open - 4.3).toFixed(1)}%</b></div>
                    </div>
                    <div className="xs muted" style={{ marginTop: 'var(--space-1-5)' }}>20% test split · winner sent to the rest after 4 hours.</div>
                  </div>
                )}
                <div>
                  <div className="crm-sub ez-overline">Top links</div>
                  <div className="stack sm small">
                    {c.channel === 'email' ? (
                      <>
                        <div className="row between"><span className="truncate">acme.com/changelog</span><span className="muted"><span className="ez-mono">212</span> clicks</span></div>
                        <div className="row between"><span className="truncate">help.acme.com/reports</span><span className="muted"><span className="ez-mono">98</span> clicks</span></div>
                      </>
                    ) : c.channel === 'whatsapp' ? (
                      <div className="row between"><span className="truncate">Button: Leave a review</span><span className="muted"><span className="ez-mono">56</span> clicks</span></div>
                    ) : (
                      <div className="row between"><span className="truncate">acmepay.io/payouts</span><span className="muted"><span className="ez-mono">20</span> clicks</span></div>
                    )}
                  </div>
                </div>
              </>
            ) : <div className="small muted">Results show here once the campaign is sent.</div>}
            <Alert tone="info" icon={Inbox}>Replies go to the inbox{c.channel === 'whatsapp' ? ' and open a 24-hour window for free-form answers' : ''}.
              {c.reply != null && <div style={{ marginTop: 'var(--space-1)' }}><button className="crm-link" onClick={() => navigate(`/inbox/mine?campaign=${c.id}`)}>View replies in the inbox</button></div>}</Alert>
          </div>
        )}
      </Drawer>

      {builder && <CampaignBuilder key={builder.id || 'new'} draft={builder} onClose={() => setBuilder(null)} onSave={saveCampaign} />}
      {flashNode}
    </>
  )
}

const POLICY = {
  whatsapp: 'WhatsApp campaigns can only use message templates approved by Meta, and only reach contacts who opted in.',
  sms: 'Sent through Twilio. Only contacts who agreed to SMS. Quiet hours 21:00–08:00 contact time are respected.',
  messenger: 'Messenger only allows promotional messages to people who opted in to marketing messages from your Page. Others are skipped.',
}

const fmtWhen = (d, t) => {
  const dt = new Date(`${d}T${t || '10:00'}`)
  return isNaN(dt) ? d : `${dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${t}`
}

function CampaignBuilder({ draft, onClose, onSave }) {
  const [step, setStep] = useState('channel')
  const [ch, setCh] = useState(draft.channel || 'email')
  const [name, setName] = useState(draft.name || '')
  const [segment, setSegment] = useState(SEGMENTS[0].label)
  const [date, setDate] = useState('2026-12-01')
  const [time, setTime] = useState('10:00')
  const [ab, setAb] = useState(false)
  const [when, setWhen] = useState('later')
  const [tplId, setTplId] = useState('bf_early_access')
  const [vars, setVars] = useState({})
  const [sms, setSms] = useState('Acme Pay: payouts now arrive the next business day. Details: acmepay.io/payouts')
  const tpl = WA_TEMPLATES.find((t) => t.id === tplId)
  const pickTpl = (id) => { setTplId(id); setVars({}) }
  const preview = tpl.body.replace(/{{(\d)}}/g, (_, n) => vars[n] ?? tpl.sample[n - 1])
  const smsFull = `${sms}\nReply STOP to opt out`
  const meta = CHANNELS[ch]
  const finalName = name.trim() || (ch === 'whatsapp' ? 'Black Friday early access' : 'December product update')
  const audience = ch === 'email' ? `${segment} · 1,222` : `${segment} · ${meta.optin.toLocaleString()} opted in`
  const save = (status) => onSave({
    id: draft.id || 'cp' + Date.now(), channel: ch, name: finalName, status, audience, product: draft.product || 'Acme CRM',
    sent: status === 'Draft' ? '—' : status === 'Sending' ? 'Today' : fmtWhen(date, time),
    open: status === 'Sending' ? 0 : null, click: status === 'Sending' ? 0 : null, reply: status === 'Sending' ? 0 : null, unsub: status === 'Sending' ? 0 : null,
    ab: ch === 'email' && ab, template: ch === 'whatsapp' ? tplId : undefined,
  })
  return (
    <Modal open onClose={onClose} title={draft.id ? `Edit · ${draft.name}` : 'New campaign'} width={680}
      footer={<><Button onClick={() => save('Draft')}>Save draft</Button><Button variant="primary" icon={Send} onClick={() => save(when === 'now' ? 'Sending' : 'Scheduled')}>{when === 'now' ? 'Send now' : 'Schedule'}</Button></>}>
      <Tabs className="crm-modal-tabs" value={step} onChange={setStep} items={[{ id: 'channel', label: 'Channel' }, { id: 'audience', label: 'Audience' }, { id: 'content', label: 'Content' }, { id: 'send', label: 'Send' }]} />
      {step === 'channel' && (
        <div className="stack">
          <div className="crm-ch-pick" role="radiogroup">
            {Object.entries(CHANNELS).map(([id, c]) => {
              const I = CH_ICON[id]
              return (
                <button key={id} role="radio" aria-checked={ch === id} className={`crm-ch-card ${ch === id ? 'on' : ''}`} onClick={() => setCh(id)}>
                  <I strokeWidth={1.8} aria-hidden="true" /><b className="small">{c.label}</b>
                  <span className="xs muted">{c.optin == null ? 'All subscribed contacts' : <><span className="ez-mono">{c.optin.toLocaleString()}</span> opted in</>}</span>
                </button>
              )
            })}
          </div>
          <Field label={ch === 'email' ? 'From' : ch === 'messenger' ? 'Facebook page' : ch === 'sms' ? 'Sender number' : 'WhatsApp number'}>
            <Select key={ch} options={meta.from} />
          </Field>
          {POLICY[ch] && <Alert tone="info">{POLICY[ch]}</Alert>}
          <div className="small muted row" style={{ gap: 6 }}><Inbox size={14} strokeWidth={1.8} aria-hidden="true" />Replies go to the inbox, under the right product.</div>
        </div>
      )}
      {step === 'audience' && (
        <div className="stack">
          <Field label="Campaign name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={ch === 'whatsapp' ? 'Black Friday early access' : 'December product update'} /></Field>
          <Field label="Segment"><Select options={SEGMENTS.map((s) => s.label)} value={segment} onChange={(e) => setSegment(e.target.value)} /></Field>
          <Field label="Product status" hint="Only contacts with this status on the product"><Select options={['Any', 'Acme CRM · Client', 'Acme CRM · Trial', 'Acme Pay · Client', 'Acme Pay · Lead']} /></Field>
          {ch === 'email' ? (
            <div className="small muted row" style={{ gap: 6 }}><Users size={14} strokeWidth={1.8} aria-hidden="true" /><span><span className="ez-mono">1,240</span> contacts · <span className="ez-mono">18</span> excluded (unsubscribed)</span></div>
          ) : (
            <div className="crm-stat">
              <small>Audience</small>
              <b className="small"><span className="ez-mono">{meta.optin.toLocaleString()}</span> of <span className="ez-mono">1,240</span> contacts can receive this</b>
              <Progress value={(meta.optin / 1240) * 100} tone="ok" />
              <span className="xs muted"><span className="ez-mono">{(1240 - meta.optin).toLocaleString()}</span> skipped: no {ch === 'messenger' ? 'Messenger opt-in' : ch === 'sms' ? 'SMS consent or mobile number' : 'WhatsApp opt-in or number'}</span>
            </div>
          )}
        </div>
      )}
      {step === 'content' && ch === 'email' && (
        <div className="stack">
          <Field label="Template"><Select options={['Blank', ...TEMPLATES.map((t) => t.name)]} /></Field>
          <Field label="Subject (A)"><Input defaultValue="December at Acme: what's new" /></Field>
          <div className="row between"><span className="small">A/B test the subject line</span><Switch on={ab} onChange={setAb} label="A/B test" /></div>
          {ab && <Field label="Subject (B)" hint="20% get A or B; the winner by opens goes to the rest after 4 hours"><Input defaultValue="Five things we shipped for you" /></Field>}
          <Field label="Body"><Textarea rows={5} defaultValue={'Hi {{first_name}},\n\nHere is what changed in Acme this month…'} /></Field>
        </div>
      )}
      {step === 'content' && ch === 'whatsapp' && (
        <div className="crm-wa-split">
          <div className="stack">
            <Field label="Approved template" hint="Free-form text is not allowed for campaigns. New templates go to Meta for review.">
              <select className="select" value={tplId} onChange={(e) => pickTpl(e.target.value)}>
                {WA_TEMPLATES.map((t) => <option key={t.id} value={t.id} disabled={t.status !== 'Approved'}>{t.id} · {t.category}{t.status !== 'Approved' ? ` (${t.status})` : ''}</option>)}
              </select>
            </Field>
            <div className="xs muted">Approved by Meta · {tpl.category} · {tpl.lang}</div>
            <div>
              <div className="crm-sub ez-overline">Variables</div>
              <div className="stack sm">
                {tpl.vars.map((v, i) => (
                  <div key={v} className="crm-var-row">
                    <span className="ez-mono xs muted">{`{{${i + 1}}}`}</span>
                    <select className="select" defaultValue={v} aria-label={`Variable ${i + 1}`} onChange={(e) => setVars((x) => ({ ...x, [i + 1]: e.target.value === v ? undefined : `[${e.target.value}]` }))}>
                      {[...new Set([v, 'first_name', 'company', 'order_number', 'discount_code'])].map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="crm-phone" aria-label="WhatsApp preview">
            <div className="crm-phone-head"><Avatar name="Acme Store" size={24} /><div><b>Acme Store</b><div className="xs muted">Business account</div></div></div>
            <div className="crm-phone-body">
              <div className="crm-bubble">{preview}<span className="crm-bubble-time">09:00</span></div>
              {tpl.button && <div className="crm-bubble-btn">{tpl.button}</div>}
            </div>
            <div className="xs muted" style={{ textAlign: 'center', marginTop: 'var(--space-2)' }}>Preview with sample values</div>
          </div>
        </div>
      )}
      {step === 'content' && ch === 'sms' && (
        <div className="stack">
          <Field label="Message" hint={`${smsFull.length} characters · ${Math.ceil(smsFull.length / 160)} SMS per contact`}>
            <Textarea rows={4} value={sms} onChange={(e) => setSms(e.target.value)} />
          </Field>
          <div className="crm-preview small" style={{ whiteSpace: 'pre-wrap' }}>{smsFull}</div>
        </div>
      )}
      {step === 'content' && ch === 'messenger' && (
        <div className="stack">
          <Field label="Message"><Textarea rows={4} defaultValue={'Hi {{first_name}}, our reporting webinar starts Thursday at 15:00 GMT. Want a seat?'} /></Field>
          <Field label="Button"><Input defaultValue="Save my seat" /></Field>
          <Alert tone="info">{POLICY.messenger}</Alert>
        </div>
      )}
      {step === 'send' && (
        <div className="stack">
          <Segmented value={when} onChange={setWhen} items={[{ id: 'later', label: 'Schedule' }, { id: 'now', label: 'Send now' }]} />
          {when === 'later' && <div className="grid g2"><Field label="Date"><Input type="date" value={date} min="2026-11-17" onChange={(e) => setDate(e.target.value)} /></Field><Field label="Time"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field></div>}
          <div className="row between"><span className="small">Send in each contact's timezone</span><Switch on label="Contact timezone" /></div>
          <div className="row between"><span className="small">{ch === 'email' ? 'Track opens and clicks' : 'Track link clicks'}</span><Switch on label="Tracking" /></div>
          <div className="xs muted">{meta.unsub}</div>
          <div className="small muted row" style={{ gap: 6 }}><Inbox size={14} strokeWidth={1.8} aria-hidden="true" />Replies go to the inbox and are linked to this campaign.</div>
        </div>
      )}
    </Modal>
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

export function Sequences() {
  const [seqs, setSeqs] = useState(SEQUENCES)
  const [sel, setSel] = useState('s1')
  const [tab, setTab] = useState('steps')
  const navigate = useNavigate()
  const [flash, flashNode] = useFlash()
  const s = seqs.find((x) => x.id === sel)
  const newSequence = () => {
    const id = 's' + Date.now()
    setSeqs((all) => [...all, { id, name: 'Untitled sequence', from: "Contact owner's mailbox", active: 0, replied: 0, meetings: 0, status: 'off', steps: [{ id: 'st1', type: 'email', label: 'First email', meta: 'Choose a template' }] }])
    setSel(id); setTab('steps'); flash('Sequence created. Add steps, then activate it.')
  }
  const setSteps = (fn) => setSeqs((all) => all.map((x) => (x.id === sel ? { ...x, steps: fn(x.steps) } : x)))
  const addStep = (step) => setSteps((st) => [...st, { id: 'st' + Date.now(), ...step }])

  return (
    <>
      <PageHeader title="Sequences" subtitle="Automated email steps sent from the rep's own mailbox. A reply stops the sequence."
        actions={<Button variant="primary" icon={Plus} onClick={newSequence}>New sequence</Button>} />
      <div className="crm-split">
        <Panel pad={false} className="crm-split-list">
          {seqs.map((x) => (
            <button key={x.id} className={`crm-seq ${sel === x.id ? 'on' : ''}`} onClick={() => setSel(x.id)}>
              <div className="row between"><b className="small strong truncate">{x.name}</b>{x.status === 'on' && <Chip tone="ok">Active</Chip>}</div>
              <div className="xs muted" style={{ marginTop: 'var(--space-1)' }}>{x.steps.filter((t) => t.type === 'email').length} emails · {x.active} enrolled · {x.status === 'on' ? `${x.replied} replied` : 'Paused'}</div>
            </button>
          ))}
        </Panel>

        <div style={{ minWidth: 0 }}>
          <Panel title={s.name} actions={<Button size="sm" icon={s.status === 'on' ? Pause : Play}
            onClick={() => setSeqs((all) => all.map((x) => (x.id === sel ? { ...x, status: x.status === 'on' ? 'off' : 'on' } : x)))}>{s.status === 'on' ? 'Pause' : 'Activate'}</Button>}>
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <MiniStats items={[
                { label: 'Enrolled', value: s.active },
                { label: 'Replied', value: s.replied },
                { label: 'Meetings booked', value: s.meetings },
                { label: 'Reply rate', value: `${s.active ? Math.round((s.replied / s.active) * 100) : 0}%` },
              ]} />
            </div>
            <Tabs value={tab} onChange={setTab} items={[{ id: 'steps', label: 'Steps' }, { id: 'settings', label: 'Settings' }, { id: 'enrolled', label: 'Enrolled' }]} />

            {tab === 'steps' && (
              <div className="crm-flow">
                <div className="crm-flow-trigger"><b className="small strong">Trigger</b><span className="small muted">{s.id === 's1' ? 'Status on Acme CRM changes to Trial' : s.id === 's2' ? 'Meeting of type Product demo completed' : s.id === 's3' ? 'Status changes to Inactive' : 'Added manually'}</span></div>
                {s.steps.length === 0 && <div className="xs muted" style={{ padding: 'var(--space-2-5) 0 0' }}>No steps yet.</div>}
                {s.steps.map((st, i) => {
                  const I = STEP_ICON[st.type]
                  return (
                    <div key={st.id} className="crm-flow-step-wrap">
                      <div className="crm-flow-line" />
                      <div className="crm-flow-step">
                        <span className="crm-flow-icon"><I strokeWidth={1.8} aria-hidden="true" /></span>
                        <div className="grow" style={{ minWidth: 0 }}>
                          <div className="small strong">{st.type === 'email' ? `Email ${s.steps.slice(0, i + 1).filter((x) => x.type === 'email').length}: ` : ''}{st.label}</div>
                          <div className="xs muted truncate">{st.meta}</div>
                        </div>
                        {st.type === 'email' && <span className="xs muted"><span className="ez-mono">{[62, 48, 41, 37][i % 4]}%</span> open</span>}
                        <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove step" onClick={() => setSteps((all) => all.filter((x) => x.id !== st.id))} />
                      </div>
                    </div>
                  )
                })}
                <div className="crm-flow-step-wrap">
                  <div className="crm-flow-line" />
                  <Menu width={260} trigger={<Button size="sm" icon={Plus}>Add step</Button>}>
                    <MenuItem icon={Mail} onClick={() => addStep({ type: 'email', label: 'New email', meta: 'Choose a template' })}>Email</MenuItem>
                    <MenuItem icon={CheckSquare} onClick={() => addStep({ type: 'task', label: 'Task for owner', meta: 'Due same day' })}>Task for owner</MenuItem>
                    <MenuItem icon={GitBranch} onClick={() => addStep({ type: 'cond', label: 'If condition', meta: 'Contact field, email activity or status' })}>Condition</MenuItem>
                    <MenuLabel>Wait</MenuLabel>
                    {WAITS.map(([l, label, meta]) => <MenuItem key={l} icon={Clock} onClick={() => addStep({ type: 'wait', label, meta })}>{l}</MenuItem>)}
                  </Menu>
                </div>
                <div className="crm-flow-end"><Reply size={14} strokeWidth={1.8} aria-hidden="true" />Exits on reply, meeting booked, or unsubscribe</div>
              </div>
            )}

            {tab === 'settings' && (
              <div className="stack" key={sel}>
                <Field label="Send from" hint="Each email goes from the contact owner's connected company mailbox and lands in their Sent folder.">
                  <Select options={["Contact owner's mailbox", 'sara@acme.com', 'tanvir@acme.com', 'rafi@acme.com']} defaultValue={s.from} />
                </Field>
                {[['Stop when the contact replies', true], ['Stop when a meeting is booked', true], ['Stop when the contact opens a chat', false], ['Only send on business days', true]].map(([l, on]) => (
                  <div key={l} className="row between"><span className="small">{l}</span><Switch on={on} label={l} /></div>
                ))}
                <Field label="Sending window"><Select options={['09:00–17:00 contact time', '08:00–18:00 contact time', 'Any time']} /></Field>
              </div>
            )}

            {tab === 'enrolled' && s.active > 0 && (
              <Table columns={[
                { key: 'n', label: 'Contact', render: (r) => <span className="row"><Avatar name={r.n} size={24} />{r.n}</span> },
                { key: 'step', label: 'Current step' },
                { key: 'next', label: 'Next send', render: (r) => <span className="xs muted ez-mono">{r.next}</span> },
                { key: 'st', label: 'State', render: (r) => <Chip tone={r.st === 'Replied' ? 'ok' : r.st === 'Bounced' ? 'bad' : undefined}>{r.st}</Chip> },
              ]} rows={ENROLLED[s.id] || ENROLLED.s1} onRowClick={(r) => CONTACTS.some((c) => c.name === r.n) ? navigate(contactHref(r.n)) : flash(`${r.n} is not in Contacts yet (email bounced)`)} />
            )}
            {tab === 'enrolled' && s.active === 0 && (
              <Empty icon={Users} title="Nobody is enrolled">Activate the sequence or add contacts from a segment.</Empty>
            )}
          </Panel>
        </div>
      </div>
      {flashNode}
    </>
  )
}

const ENROLLED = {
  s1: [
    { id: 1, n: 'Priya Mehta', step: 'Email 2', next: 'Exited', st: 'Replied' },
    { id: 2, n: 'Hana Kim', step: 'Wait until weekday', next: 'Tue 24 Nov · 09:00', st: 'Active' },
    { id: 3, n: 'Leo Brandt', step: 'Email 2', next: 'Thu 19 Nov · 09:00', st: 'Active' },
    { id: 4, n: 'Mei Lin', step: 'Email 1', next: '—', st: 'Bounced' },
  ],
  s2: [
    { id: 1, n: 'Sam Patel', step: 'Email 1', next: 'Wed 18 Nov · 09:00', st: 'Active' },
    { id: 2, n: 'Ana Lopez', step: 'Email 2', next: 'Exited', st: 'Replied' },
  ],
  s3: [
    { id: 1, n: 'Daniel Weiss', step: 'Wait until condition', next: 'When he logs in, max Fri 20 Nov', st: 'Active' },
    { id: 2, n: 'Grace Okafor', step: 'Email 1', next: 'Exited', st: 'Replied' },
  ],
}

/* ---------------- Templates ---------------- */
const AI_DRAFT = 'Hi {{first_name}},\n\nThanks for trying Acme CRM. Teams like {{company}} usually get the most out of the first week by importing contacts and connecting a mailbox. Both take about ten minutes.\n\nIf it helps, I can walk you through it on a short call: {{booking_link}}\n\n{{sender_name}}'

export function Templates() {
  const [list, setList] = useState(TEMPLATES)
  const [sel, setSel] = useState('tp1')
  const [q, setQ] = useState('')
  const [preview, setPreview] = useState('edit')
  const [ai, setAi] = useState(false)
  const [flash, flashNode] = useFlash()
  const t = list.find((x) => x.id === sel)
  const set = (k, v) => setList((all) => all.map((x) => (x.id === sel ? { ...x, [k]: v } : x)))
  const folders = [...new Set(list.map((x) => x.folder))]
  const render = (s) => s.replace(/{{first_name}}/g, 'Priya').replace(/{{company}}/g, 'Kite HQ').replace(/{{sender_name}}/g, 'Sara Ali').replace(/{{booking_link}}/g, 'acme.ezydesk.com/sara/setup').replace(/{{meeting_recording}}/g, 'acme.ezydesk.com/r/8f2k').replace(/{{meeting_action_items}}/g, '- Send SSO docs\n- Pricing for 20 seats')

  return (
    <>
      <PageHeader title="Templates" subtitle="Reusable emails for campaigns, sequences and one-off sends."
        actions={<Button variant="primary" icon={Plus} onClick={() => { const id = 'tp' + Date.now(); setList([...list, { id, name: 'Untitled template', folder: 'Sales', subject: '', body: '', used: 0, open: 0, updated: 'Just now', owner: 'Rafi Hasan' }]); setSel(id) }}>New template</Button>} />
      <div className="crm-split">
        <Panel pad={false} className="crm-split-list">
          <div className="crm-list-search"><Input icon={Search} placeholder="Search templates" aria-label="Search templates" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {folders.map((f) => (
            <div key={f}>
              <div className="ez-overline crm-folder">{f}</div>
              {list.filter((x) => x.folder === f && x.name.toLowerCase().includes(q.toLowerCase())).map((x) => (
                <button key={x.id} className={`crm-seq ${sel === x.id ? 'on' : ''}`} onClick={() => { setSel(x.id); setAi(false) }}>
                  <b className="small strong truncate" style={{ display: 'block' }}>{x.name}</b>
                  <div className="xs muted">Used {x.used}x · {x.open}% open</div>
                </button>
              ))}
            </div>
          ))}
        </Panel>

        <Panel title={<input className="crm-title-input" value={t.name} onChange={(e) => set('name', e.target.value)} aria-label="Template name" />}
          actions={<><Segmented value={preview} onChange={setPreview} items={[{ id: 'edit', label: 'Edit' }, { id: 'preview', label: 'Preview' }]} /><Button size="sm" variant="primary" onClick={() => { set('updated', 'Just now'); flash(`"${t.name}" saved`) }}>Save</Button></>}>
          {preview === 'edit' ? (
            <div className="stack">
              <div className="grid g2">
                <Field label="Folder"><Select options={folders} value={t.folder} onChange={(e) => set('folder', e.target.value)} /></Field>
                <Field label="Owner"><Input value={t.owner} readOnly /></Field>
              </div>
              <Field label="Subject"><Input value={t.subject} onChange={(e) => set('subject', e.target.value)} /></Field>
              <Field label="Body"><Textarea rows={10} value={t.body} onChange={(e) => set('body', e.target.value)} style={{ minHeight: 200 }} /></Field>
              <div className="row wrap">
                <span className="xs muted">Insert:</span>
                {['first_name', 'company', 'sender_name', 'booking_link', 'meeting_recording', 'meeting_action_items'].map((v) => (
                  <button key={v} type="button" className="vela-tag crm-var" onClick={() => set('body', t.body + `{{${v}}}`)}>{`{{${v}}}`}</button>
                ))}
              </div>
              <div className="crm-ai">
                <div className="row between wrap">
                  <span className="row small strong"><Sparkles size={16} strokeWidth={1.8} aria-hidden="true" className="crm-ai-icon" />Write with AI</span>
                  {!ai && <Button size="sm" onClick={() => setAi(true)}>Draft a shorter, friendlier version</Button>}
                </div>
                {ai && (
                  <>
                    <pre className="crm-ai-draft">{AI_DRAFT}</pre>
                    <div className="row"><Button size="sm" onClick={() => { set('body', AI_DRAFT); setAi(false) }}>Replace body</Button><Button size="sm" variant="ghost" onClick={() => setAi(false)}>Discard</Button></div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="crm-preview">
              <div className="xs muted">From: Sara Ali &lt;sara@acme.com&gt; · To: priya@kitehq.com</div>
              <div className="strong" style={{ margin: 'var(--space-2) 0 var(--space-3)' }}>{render(t.subject) || '(no subject)'}</div>
              <div className="small" style={{ whiteSpace: 'pre-wrap' }}>{render(t.body)}</div>
            </div>
          )}
        </Panel>
      </div>
      {flashNode}
    </>
  )
}
