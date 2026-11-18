import './templates.css'
import { Fragment, useEffect, useState } from 'react'
import { CircleCheck, Search, Plus, Pencil, Copy, Eye, EyeOff, Send, CircleX } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, KpiRow, Table, Tabs, Input, Select, Field, Textarea, Modal, Drawer, Empty, ListItem,
} from '../../../../components/ui'
import { orgById } from '../../data'

/* ---------- helpers ---------- */
const initials = (n) => n.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
const orgName = (id) => orgById(id)?.name ?? id
function Org({ id, sub }) {
  const name = orgName(id)
  return <span className="adm-templates-org"><span className="adm-templates-logo">{initials(name)}</span><span><span className="truncate">{name}</span>{sub && <span className="muted xs">{sub}</span>}</span></span>
}
function useToast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 2800); return () => clearTimeout(t) }, [msg])
  return [msg ? <div className="adm-templates-toast" role="status"><CircleCheck />{msg}</div> : null, setMsg]
}
function Confirm({ c, onClose }) {
  const [reason, setReason] = useState('')
  if (!c) return null
  return (
    <Modal open onClose={onClose} title={c.title} width={470}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={c.danger ? 'danger' : 'primary'} disabled={c.reason && !reason.trim()} onClick={() => { c.onYes(reason.trim()); onClose() }}>{c.label}</Button></>}>
      <div className="stack">
        <div style={{ fontSize: 13.5 }}>{c.body}</div>
        {c.reason && <Field label={c.reasonLabel ?? 'Reason'}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} style={{ minHeight: 70 }} placeholder="Shown in the audit log" /></Field>}
      </div>
    </Modal>
  )
}

/* ---------- libraries ---------- */
const LIBS = {
  automations: {
    title: 'Automation templates', sub: 'Starter automations orgs can add from Automations → Templates', noun: 'automation template',
    cats: ['Routing', 'Ecommerce', 'SaaS', 'Feedback', 'Housekeeping'], contentLabel: 'Steps',
    items: [
      { name: 'Route WhatsApp order questions to the orders team', cat: 'Routing', status: 'Published', used: 64, updated: '12 Nov', desc: 'Assigns WhatsApp messages that mention an order number.', content: 'When: new conversation on WhatsApp\nIf: message contains an order number\nThen: assign to team "Orders"\n      add tag "order"' },
      { name: 'Abandoned cart nudge after 2 hours', cat: 'Ecommerce', status: 'Published', used: 41, updated: '3 Nov', desc: 'Proactive message to identified visitors with a cart and no order.', content: 'When: cart updated\nWait: 2 hours\nIf: no order placed and visitor is identified\nThen: send chat message "Still thinking it over?" with cart link' },
      { name: 'Auto-close solved chats after 48 hours', cat: 'Housekeeping', status: 'Published', used: 102, updated: '21 Oct', desc: 'Closes conversations marked solved with no reply.', content: 'When: conversation marked solved\nWait: 48 hours\nIf: no new customer message\nThen: close conversation' },
      { name: 'Escalate VIP contacts', cat: 'Routing', status: 'Published', used: 37, updated: '9 Oct', desc: 'Priority and senior team for contacts tagged VIP.', content: 'When: new conversation\nIf: contact has tag "VIP"\nThen: set priority high\n      assign to team "Tier 2"' },
      { name: 'CSAT survey after resolution', cat: 'Feedback', status: 'Published', used: 88, updated: '2 Oct', desc: 'One-question rating sent after a conversation is closed.', content: 'When: conversation closed\nWait: 10 minutes\nThen: send CSAT survey in the same channel' },
      { name: 'Trial user check-in on day 3', cat: 'SaaS', status: 'Draft', used: 0, updated: 'Yesterday', desc: 'In-app message for trial users who have not used a key feature.', content: 'When: user attribute "signup date" is 3 days ago\nIf: plan is "trial" and event "invited teammate" not seen\nThen: send in-app message from account owner' },
    ],
  },
  agents: {
    title: 'AI agent templates', sub: 'Preset AI agents orgs can start from in AI agents → New agent', noun: 'agent template',
    cats: ['Ecommerce', 'SaaS', 'Sales', 'Localization'], contentLabel: 'Instructions and tools',
    items: [
      { name: 'Order status assistant', cat: 'Ecommerce', status: 'Published', used: 52, updated: '14 Nov', desc: 'Answers "where is my order" from Shopify or WooCommerce data.', content: 'Instructions: Look up the order by email and order number. Share status, carrier and tracking link. Never promise delivery dates the carrier has not given.\nTools: contacts.get, orders.read, conversations.reply\nApproval: not needed for replies' },
      { name: 'Returns & exchanges agent', cat: 'Ecommerce', status: 'Published', used: 29, updated: '6 Nov', desc: 'Collects return reason and photos, creates a return request.', content: 'Instructions: Check the order is within the return window. Ask for reason and photos. Create a return request with the order attached.\nTools: orders.read, requests.create\nApproval: required for refunds' },
      { name: 'SaaS onboarding guide', cat: 'SaaS', status: 'Published', used: 33, updated: '30 Oct', desc: 'Answers setup questions from the help center, hands off to a human when stuck.', content: 'Instructions: Use help center articles only. If the user asks the same thing twice, hand off.\nTools: kb.search, conversations.reply, conversations.assign' },
      { name: 'Bangla support agent', cat: 'Localization', status: 'Published', used: 18, updated: '22 Oct', desc: 'Replies in Bangla or English to match the customer.', content: 'Instructions: Reply in the language the customer used. Keep product names in English.\nTools: kb.search, conversations.reply' },
      { name: 'Pricing page lead qualifier', cat: 'Sales', status: 'Draft', used: 0, updated: 'Today', desc: 'Asks team size and use case, books a demo for qualified leads.', content: 'Instructions: Ask team size, current tool and timeline. If team size is 10 or more, offer a demo slot.\nTools: contacts.update, calendar.book' },
    ],
  },
  docs: {
    title: 'Doc & KB templates', sub: 'Starting points for Docs and Help center articles', noun: 'doc template',
    cats: ['Help center', 'Policy', 'Team docs'], contentLabel: 'Body (Markdown)',
    items: [
      { name: 'Getting started article', cat: 'Help center', status: 'Published', used: 96, updated: '1 Nov', desc: 'Intro, three setup steps, next steps.', content: '# Getting started with {{product}}\n\n## 1. Create your account\n\n## 2. Invite your team\n\n## 3. Connect your first channel\n\n## Next steps' },
      { name: 'Shipping & delivery FAQ', cat: 'Help center', status: 'Published', used: 48, updated: '28 Oct', desc: 'Delivery times, costs, tracking, international orders.', content: '# Shipping & delivery\n\n## How long does delivery take?\n\n## How do I track my order?\n\n## Do you ship internationally?' },
      { name: 'Refund policy', cat: 'Policy', status: 'Published', used: 57, updated: '15 Oct', desc: 'Eligibility, timeline and how to request a refund.', content: '# Refund policy\n\nLast updated: {{date}}\n\n## Who can request a refund\n\n## How long it takes\n\n## How to request one' },
      { name: 'Service level agreement', cat: 'Policy', status: 'Published', used: 22, updated: '4 Oct', desc: 'Response targets by priority and channel.', content: '# Support SLA\n\n| Priority | First response | Resolution |\n|---|---|---|\n| Urgent | 1 hour | 8 hours |' },
      { name: 'Incident postmortem', cat: 'Team docs', status: 'Published', used: 31, updated: '20 Sep', desc: 'Summary, timeline, impact, root cause, actions.', content: '# Postmortem: {{incident}}\n\n## Summary\n\n## Timeline\n\n## Impact\n\n## Root cause\n\n## Action items' },
      { name: 'Release notes', cat: 'Team docs', status: 'Draft', used: 0, updated: 'Yesterday', desc: 'New, improved, fixed.', content: '# Release {{version}}\n\n## New\n\n## Improved\n\n## Fixed' },
    ],
  },
}

function Editor({ lib, item, onClose, onSave }) {
  const [d, setD] = useState(item)
  return (
    <Drawer open onClose={onClose} title={item.id ? `Edit ${lib.noun}` : `New ${lib.noun}`}
      footer={<>
        <Button onClick={onClose} style={{ marginRight: 'auto' }}>Cancel</Button>
        <Button disabled={!d.name.trim()} onClick={() => onSave({ ...d, status: item.status === 'Published' ? 'Published' : 'Draft' })}>{item.status === 'Published' ? 'Save' : 'Save draft'}</Button>
        {item.status !== 'Published' && <Button variant="primary" disabled={!d.name.trim() || !d.content.trim()} onClick={() => onSave({ ...d, status: 'Published' })}>Save & publish</Button>}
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

function Library({ lib, items, setItems, toast, confirm, editing, setEditing }) {
  const [q, setQ] = useState('')
  const [st, setSt] = useState('all')
  const rows = items.filter((i) => (st === 'all' || i.status === st) && `${i.name} ${i.cat}`.toLowerCase().includes(q.toLowerCase()))
  const patch = (id, p) => setItems((all) => all.map((x) => (x.id === id ? { ...x, ...p } : x)))
  return (
    <>
      <KpiRow items={[
        { label: 'Published', value: items.filter((i) => i.status === 'Published').length },
        { label: 'Drafts', value: items.filter((i) => i.status === 'Draft').length },
        { label: 'Orgs using', value: items.reduce((s, i) => s + i.used, 0) },
        { label: 'Most used', value: [...items].sort((a, b) => b.used - a.used)[0]?.name.split(' ').slice(0, 3).join(' ') ?? '–' },
      ]} />
      <Panel pad={false} className="adm-templates-section">
        <div className="adm-templates-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates" />
          <Tabs value={st} onChange={setSt} items={[{ id: 'all', label: 'All' }, { id: 'Published', label: 'Published' }, { id: 'Draft', label: 'Drafts' }, { id: 'Unpublished', label: 'Unpublished' }]} />
        </div>
        <Table onRowClick={(r) => setEditing(r)} columns={[
          { key: 'name', label: 'Template', render: (r) => <span><b style={{ fontWeight: 500 }}>{r.name}</b><div className="xs muted">{r.desc}</div></span> },
          { key: 'cat', label: 'Category', render: (r) => <Chip>{r.cat}</Chip> },
          { key: 'used', label: 'Orgs using', align: 'right' },
          { key: 'updated', label: 'Updated', render: (r) => <span className="small muted">{r.updated}</span> },
          { key: 'status', label: 'Status', render: (r) => <Chip tone={{ Published: 'ok', Draft: 'info' }[r.status]}>{r.status}</Chip> },
          { key: 'act', label: '', align: 'right', render: (r) => (
            <div className="row" style={{ justifyContent: 'flex-end' }} onClick={(e) => e.stopPropagation()}>
              <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label="Edit" title="Edit" onClick={() => setEditing(r)} />
              <Button size="sm" variant="ghost" iconOnly icon={Copy} aria-label="Duplicate" title="Duplicate" onClick={() => { setItems((all) => [...all, { ...r, id: `t${Date.now()}`, name: `${r.name} (copy)`, status: 'Draft', used: 0, updated: 'Just now' }]); toast('Duplicated as draft') }} />
              {r.status === 'Published'
                ? <Button size="sm" icon={EyeOff} onClick={() => confirm({ title: 'Unpublish template', label: 'Unpublish', danger: true, body: <><b>{r.name}</b> is hidden from the template picker. The {r.used} orgs that already use it keep their copy.</>, onYes: () => { patch(r.id, { status: 'Unpublished', updated: 'Just now' }); toast('Template unpublished') } })}>Unpublish</Button>
                : <Button size="sm" icon={Eye} onClick={() => confirm({ title: 'Publish template', label: 'Publish', body: <><b>{r.name}</b> becomes available to every org.</>, onYes: () => { patch(r.id, { status: 'Published', updated: 'Just now' }); toast('Template published') } })}>Publish</Button>}
            </div>
          ) },
        ]} rows={rows} />
        {rows.length === 0 && <Empty title="No templates match" />}
      </Panel>
      {editing && <Editor key={editing.id ?? 'new'} lib={lib} item={editing} onClose={() => setEditing(null)} onSave={(d) => {
        if (d.id) setItems((all) => all.map((x) => (x.id === d.id ? { ...d, updated: 'Just now' } : x)))
        else setItems((all) => [{ ...d, id: `t${Date.now()}`, used: 0, updated: 'Just now' }, ...all])
        setEditing(null); toast(d.status === 'Published' ? 'Template saved and published' : 'Draft saved')
      }} />}
    </>
  )
}

/* ---------- WhatsApp template review ---------- */
const WA = [
  { id: 'wa1', org: 'daraz-mart', name: 'order_shipped_bn', category: 'Utility', lang: 'Bengali', submitted: 'Today 09:20', header: 'অর্ডার পাঠানো হয়েছে', body: 'হ্যালো {{1}}, আপনার অর্ডার #{{2}} পাঠানো হয়েছে। ট্র্যাক করতে নিচের বাটনে চাপ দিন।', footer: 'Bazar Mart', buttons: ['Track order'], samples: ['Rahim', '100482'] },
  { id: 'wa2', org: 'hoshi', name: 'winter_sale_reminder', category: 'Utility', lang: 'English', submitted: 'Today 08:05', header: 'Winter sale', body: '{{1}}, our winter sale starts Friday. Get 20% off everything with code WINTER20.', footer: 'Reply STOP to opt out', buttons: ['Shop now', 'Stop promotions'], samples: ['Yuki'], flag: 'Promotional content in Utility category; body starts with a variable' },
  { id: 'wa3', org: 'shikho', name: 'class_reminder', category: 'Utility', lang: 'English', submitted: 'Yesterday 18:40', header: null, body: 'Hi {{1}}, your live class "{{2}}" starts at {{3}}. Join from the Pathshala app.', footer: null, buttons: ['Open app'], samples: ['Nusrat', 'Physics: Motion', '7:00 pm'] },
]
const REJECT_REASONS = ['Wrong category (marketing content)', 'Variable at start or end of body', 'Missing or unclear sample values', 'Policy: prohibited content', 'Duplicate of an existing template', 'Other']

function Body({ text }) {
  return text.split(/(\{\{\d+\}\})/).map((p, i) => (/^\{\{\d+\}\}$/.test(p) ? <span key={i} className="var">{p}</span> : <Fragment key={i}>{p}</Fragment>))
}

function WhatsApp({ toast, confirm }) {
  const [items, setItems] = useState(WA)
  const [tab, setTab] = useState('pending')
  const [sel, setSel] = useState('wa1')
  const [rejecting, setRejecting] = useState(false)
  const [why, setWhy] = useState(REJECT_REASONS[0])
  const [note, setNote] = useState('')
  const list = items.filter((i) => (tab === 'pending' ? !i.decision : !!i.decision))
  const t = items.find((i) => i.id === sel && list.includes(i)) ?? list[0]
  const decide = (decision, reason) => {
    setItems((all) => all.map((x) => (x.id === t.id ? { ...x, decision, reason } : x)))
    const next = items.find((x) => !x.decision && x.id !== t.id)
    if (next) setSel(next.id)
  }
  return (
    <>
      <div className="adm-templates-banner" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}><CircleCheck /><span className="grow">EzyDesk pre-reviews templates before submitting them to Meta. Catching issues here keeps org quality ratings up and avoids Meta rejections.</span></div>
      <Panel pad={false} className="adm-templates-section">
        <div className="adm-templates-toolbar"><Tabs value={tab} onChange={setTab} items={[{ id: 'pending', label: 'Pending' }, { id: 'done', label: 'Reviewed' }]} /></div>
        {!t ? <Empty icon={CircleCheck} title={tab === 'pending' ? 'All templates reviewed' : 'Nothing reviewed yet'} /> : (
          <div className="adm-templates-wa" style={{ padding: 14 }}>
            <div className="stack sm">
              {list.map((i) => (
                <div key={i.id} style={{ border: '1px solid var(--line)', borderRadius: 10, overflow: 'hidden' }}>
                  <ListItem active={i.id === t.id} onClick={() => setSel(i.id)} title={<span className="mono">{i.name}</span>} sub={`${orgName(i.org)} · ${i.lang} · ${i.submitted}`}
                    right={i.decision ? <Chip tone={i.decision === 'Approved' ? 'ok' : 'bad'}>{i.decision}</Chip> : i.flag ? <Chip tone="warn">Flagged</Chip> : <Chip>{i.category}</Chip>} />
                </div>
              ))}
            </div>
            <div className="stack" style={{ gap: 14 }}>
              <div className="row wrap"><b className="mono grow" style={{ fontSize: 14 }}>{t.name}</b><Chip>{t.category}</Chip><Chip>{t.lang}</Chip></div>
              <dl className="adm-templates-kv">
                <dt>Organization</dt><dd><Org id={t.org} /></dd>
                <dt>Submitted</dt><dd>{t.submitted}</dd>
                <dt>Sample values</dt><dd>{t.samples.map((s, i) => <Chip key={i} style={{ marginRight: 4 }}>{`{{${i + 1}}}`} = {s}</Chip>)}</dd>
              </dl>
              {t.flag && !t.decision && <div className="adm-templates-banner" style={{ marginBottom: 0 }}><CircleX />Automatic check: {t.flag}</div>}
              <div className="adm-templates-phone">
                <div className="adm-templates-bubble">
                  {t.header && <div className="hd">{t.header}</div>}
                  <div><Body text={t.body} /></div>
                  {t.footer && <div className="ft">{t.footer}</div>}
                </div>
                {t.buttons.length > 0 && <div className="adm-templates-btns">{t.buttons.map((b) => <span key={b}>{b}</span>)}</div>}
              </div>
              {t.decision ? (
                <div className="adm-templates-banner" style={{ marginBottom: 0, background: 'var(--panel-2)', color: 'var(--fg)' }}><span>{t.decision === 'Approved' ? 'Approved and submitted to Meta' : `Rejected: ${t.reason}`} · Nadia Karim</span></div>
              ) : (
                <div className="row wrap">
                  <Button variant="primary" icon={Send} onClick={() => confirm({ title: 'Approve and submit to Meta', label: 'Approve & submit', body: <><span className="mono">{t.name}</span> goes to Meta for final review. {orgName(t.org)} sees it as "Submitted to Meta"; Meta usually decides within minutes.</>, onYes: () => { decide('Approved'); toast(`${t.name} submitted to Meta`) } })}>Approve & submit</Button>
                  <Button variant="ghost" icon={CircleX} onClick={() => { setRejecting(true); setWhy(REJECT_REASONS[0]); setNote('') }}>Reject</Button>
                </div>
              )}
            </div>
          </div>
        )}
      </Panel>
      <div className="adm-templates-layer"><Modal open={rejecting} onClose={() => setRejecting(false)} title="Reject template" width={480}
        footer={<><Button onClick={() => setRejecting(false)}>Cancel</Button><Button variant="danger" disabled={why === 'Other' && !note.trim()} onClick={() => { decide('Rejected', note.trim() ? `${why}. ${note.trim()}` : why); setRejecting(false); toast(`${t.name} rejected, ${orgName(t.org)} notified`) }}>Reject template</Button></>}>
        <div className="stack">
          <Field label="Reason"><Select value={why} onChange={(e) => setWhy(e.target.value)} options={REJECT_REASONS} /></Field>
          <Field label="Note to the org" hint="Shown next to the template in their WhatsApp settings."><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: switch the category to Marketing and resubmit" /></Field>
        </div>
      </Modal></div>
    </>
  )
}

const withIds = (k) => LIBS[k].items.map((x, i) => ({ ...x, id: `${k}${i}` }))
export default function Page({ page }) {
  const [toastNode, toast] = useToast()
  const [c, confirm] = useState(null)
  const [libs, setLibs] = useState({ automations: withIds('automations'), agents: withIds('agents'), docs: withIds('docs') })
  const [editing, setEditing] = useState(null)
  useEffect(() => setEditing(null), [page])
  const lib = LIBS[page]
  return (
    <>
      {lib
        ? <PageHeader title={lib.title} subtitle={lib.sub} actions={<Button variant="primary" icon={Plus} onClick={() => setEditing({ name: '', cat: lib.cats[0], desc: '', content: '', status: 'Draft', used: 0 })}>New template</Button>} />
        : <PageHeader title="WhatsApp template review" subtitle="Message templates submitted by orgs, checked before they go to Meta" />}
      {lib
        ? <Library lib={lib} items={libs[page]} setItems={(fn) => setLibs((all) => ({ ...all, [page]: typeof fn === 'function' ? fn(all[page]) : fn }))} toast={toast} confirm={confirm} editing={editing} setEditing={setEditing} />
        : <WhatsApp toast={toast} confirm={confirm} />}
      <div className="adm-templates-layer"><Confirm key={c?.title} c={c} onClose={() => confirm(null)} /></div>
      {toastNode}
    </>
  )
}
