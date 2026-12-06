import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Plus, Pencil, Ticket, SquareKanban, CalendarDays, Sparkles, BadgeCheck, TriangleAlert, ExternalLink, BookOpen, GripVertical, Link2, X } from 'lucide-react'
import { Avatar, Button, Menu, MenuItem, MenuLabel, MenuSep, Tabs, Input, cx } from '../../components/ui'
import { PRODUCTS, TEAM } from '../../data/mock'
import { identityTagsStore, tagById } from '../../data/workspace'
import { crmFacts, markPaid, saveCrmFields } from './crmFacts'
import { contactHref } from '../../data/crm'
import { useArticles, inboxArticles } from '../../data/articles'
import { getRequests } from '../tickets/store'
import { productById, ProductTag, TagChip } from './bits'
import { OrdersTab, ProductUsage, ChannelsUsed, hasStore, saasFor } from './ContactExtras'
import { requestHref, cardLink } from './links'
import { PaymentsList, paymentsIn, AdAttribution } from './payments'
import { usePanelPrefs, CustomizeMenu, ConvTags, ContactNotes, StripeSection, HubSpotSection, IssueSection } from './panelParts'
import { ConfirmModal } from './headerParts'
import { useStore } from '../settings/toast'
import { appsStore } from '../integrations/store'
import { CARDS } from '../projects/data'

const ME = 'Rafi Hasan'
const sys = (icon, text, vis = 'agent') => ({ k: 'sys', vis, icon, text, at: 'Just now' })
const SW = 1.8

const SUMMARY = {
  t1: 'Trial on Acme CRM, evaluating vendors. Asked about SAML SSO yesterday; Rafi promised a follow-up that was never sent. Lena confirmed SSO works on Business trials. Demo booked for Thu 19 Nov.',
  t2: 'Client on Acme Pay. November invoice shows $120 instead of $80 because the 3 Nov plan change was prorated twice. Request #1042 is open and card PAY-262 is on the Billing board. Waiting on refund timing.',
  t4: 'Client on Acme CRM. Custom field columns are missing from the CSV export. Request #1039 is open and card WEB-239 is in QA. Asked for a rough release date.',
  t7: 'VIP on Acme Pay. Webhook retries return 502 since this morning. Request #1036 and card WEB-232 created and escalated to engineering.',
}

/** Collapsible section of the details panel. flush: body without side padding (orders list).
 *  drag: { onStart, onOver, onDrop, over } makes the title row a drag handle for reordering. */
function Section({ title, children, right, open: initial = true, flush, drag }) {
  const [open, setOpen] = useState(initial)
  return (
    <section className={cx('inbox-sec', drag?.over && 'inbox-sec--over')}
      onDragOver={drag ? (e) => { e.preventDefault(); drag.onOver() } : undefined} onDrop={drag ? (e) => { e.preventDefault(); drag.onDrop() } : undefined}>
      <div className="inbox-sec-head" draggable={!!drag} onDragStart={drag ? (e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', title); drag.onStart() } : undefined} onDragEnd={drag?.onEnd}>
        {drag && <GripVertical size={14} strokeWidth={SW} className="inbox-grip" aria-hidden="true" />}
        <button type="button" className="inbox-sec-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          <ChevronDown size={16} strokeWidth={SW} className={cx('inbox-chev', !open && 'closed')} aria-hidden="true" /><h3 className="inbox-sec-title">{title}</h3>
        </button>
        {right}
      </div>
      {open && <div className={cx('inbox-sec-body', flush && 'flush')}>{children}</div>}
    </section>
  )
}

/** .ez-facts list: label left, value right. */
const Facts = ({ rows }) => (
  <dl className="ez-facts inbox-facts">
    {rows.filter(Boolean).map(([k, v]) => <div key={k} className="inbox-fact"><dt>{k}</dt><dd>{v}</dd></div>)}
  </dl>
)

export default function ContactPanel({ t, update, addEvent, onOpenThread, onInsert }) {
  const [tab, setTab] = useState('details')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ company: t.contact.company ?? '', owner: crmFacts(t.contact, t.product).crm?.owner ?? 'Sara Ali' })
  const [email, setEmail] = useState('')
  const [who, setWho] = useState(null) // editing name, email and phone: { name, email, phone }
  const [confirmPaid, setConfirmPaid] = useState(false)
  const [dragId, setDragId] = useState(null)
  const [overId, setOverId] = useState(null)
  const [apps] = useStore(appsStore)
  const connected = (id) => !!apps.find((a) => a.id === id)?.connected
  const c = t.contact
  const { crm, rec } = crmFacts(c, t.product) // CRM values win when the person is a CRM contact
  const articles = useArticles()
  const suggested = inboxArticles(articles).filter((a) => a.product === t.product).slice(0, 2)

  const setContact = (fn, ev) => update(t.id, (x) => ({ ...x, contact: fn(x.contact), messages: ev ? [...x.messages, ev] : x.messages }))

  const addTag = (pid, tag) => setContact((k) => ({ ...k, tags: { ...k.tags, [pid]: [...(k.tags[pid] || []), tag] } }),
    sys('tag', `Tag "${tagById(tag)?.label}" added for ${productById(pid).name} · synced to CRM`))
  const removeTag = (pid, tag) => setContact((k) => ({ ...k, tags: { ...k.tags, [pid]: k.tags[pid].filter((x) => x !== tag) } }),
    sys('tag', `Tag "${tagById(tag)?.label}" removed for ${productById(pid).name} · synced to CRM`))

  const mergeDup = () => update(t.id, (x) => ({
    ...x,
    sessions: x.sessions + 1,
    contact: { ...x.contact, dup: null },
    messages: [
      { k: 'session', text: `Session from 9 Nov · Safari on iPhone · ${x.contact.dup.who} · merged` },
      { k: 'in', text: 'Hi, does Acme CRM work on mobile?', at: '9 Nov, 20:14' },
      { k: 'bot', text: 'Yes, there are apps for iOS and Android. Here is the guide: "Using Acme CRM on mobile".', at: '9 Nov, 20:14' },
      ...x.messages,
      sys('merge', `Thread from ${x.contact.dup.who} merged by ${ME}`),
    ],
  }))
  const notSame = () => setContact((k) => ({ ...k, dup: null }), sys('merge', `Marked as not the same person as ${c.dup.who}`))

  const convert = () => { markPaid(rec, t.product); setContact((k) => ({
    ...k,
    tags: { ...k.tags, [t.product]: (k.tags[t.product] || []).map((x) => (x === 'trial' ? 'client' : x)) },
    crm: k.crm ? { ...k.crm, plan: k.crm.plan.replace(' (trial)', ''), trialLeft: null, deal: 'Won · today' } : k.crm,
  }), sys('check', `Converted to paid by ${ME} · tag changed to Client in the CRM`)) }

  const saveEmail = () => {
    if (!email.includes('@')) return
    setContact((k) => ({
      ...k, email,
      confidence: { level: 'Probable', how: 'Email typed · not verified' },
      crm: { plan: 'None', owner: 'Sara Ali', deal: 'New lead', score: 20 },
    }), sys('user', `Email ${email} added · CRM lookup found no match · new contact created`))
    setEmail('')
  }

  const saveFields = () => {
    saveCrmFields(rec, { owner: form.owner, ...(form.company ? { company: form.company } : {}) })
    setContact((k) => ({ ...k, company: form.company || null, crm: k.crm ? { ...k.crm, owner: form.owner } : k.crm }), sys('user', `CRM fields updated by ${ME}`))
    setEditing(false)
  }

  // Edit name, email and phone. Each change is logged in the thread.
  const saveWho = () => {
    const name = who.name.trim() || t.name
    const mail = who.email.trim() || null
    const phone = who.phone.trim() || null
    const events = [
      name !== t.name && sys('user', `Name changed by ${ME} · ${t.name} → ${name}`),
      mail !== (c.email ?? null) && sys('user', `Email changed by ${ME}${mail ? ` · ${mail}` : ' · removed'}`),
      phone !== (c.phone ?? null) && sys('user', `Phone changed by ${ME}${phone ? ` · ${phone}` : ' · removed'}`),
    ].filter(Boolean)
    if (events.length) update(t.id, (x) => ({ ...x, name, contact: { ...x.contact, avatarName: name, email: mail, phone }, messages: [...x.messages, ...events] }))
    setWho(null)
  }

  // Linked: link an existing request or card, and unlink.
  const linkedIds = [...c.linked.requests, ...c.linked.cards].map((r) => String(r.id))
  const linkable = {
    requests: getRequests().filter((r) => !linkedIds.includes(`#${r.id}`)).slice(0, 4),
    cards: CARDS.filter((k) => !linkedIds.includes(k.id)).slice(0, 4),
  }
  const link = (kind, item, label) => setContact((k) => ({ ...k, linked: { ...k.linked, [kind]: [...k.linked[kind], item] } }),
    sys(kind === 'requests' ? 'ticket' : 'card', `${label} linked by ${ME}`))
  const unlink = (kind, id, label) => setContact((k) => ({ ...k, linked: { ...k.linked, [kind]: k.linked[kind].filter((r) => r.id !== id) } }),
    sys(kind === 'requests' ? 'ticket' : 'card', `${label} unlinked by ${ME}`))

  const verified = c.confidence.level === 'Verified'
  const productIds = Object.keys(c.tags)
  const missingProducts = PRODUCTS.filter((p) => !productIds.includes(p.id))
  const store = hasStore(c)
  const saas = saasFor(c)
  const pays = paymentsIn(t)

  // Sections of the Details tab. The Customize menu hides or shows each one; drag a title to reorder.
  const sections = [
    { id: 'tags', title: 'Tags', body: <ConvTags t={t} update={update} /> },
    { id: 'identity', title: 'Identity tags', body: (
      <>
            <div className="stack sm">
              {productIds.map((pid) => (
                <div key={pid} className="inbox-tagrow">
                  <div className="row between"><ProductTag id={pid} />{pid === t.product && <span className="ez-meta">This thread</span>}</div>
                  <div className="row wrap" style={{ gap: 4, marginTop: 6 }}>
                    {c.tags[pid].map((tg) => <TagChip key={tg} id={tg} onRemove={() => removeTag(pid, tg)} />)}
                    <Menu width={200} trigger={<button type="button" className="inbox-addtag" aria-label={`Add tag for ${productById(pid).name}`}><Plus size={12} strokeWidth={SW} aria-hidden="true" />Tag</button>}>
                      <MenuLabel>{productById(pid).name}</MenuLabel>
                      {identityTagsStore.get().filter((x) => x.id !== 'blocked' && !c.tags[pid].includes(x.id)).map((x) => (
                        <MenuItem key={x.id} onClick={() => addTag(pid, x.id)} right={x.custom ? <span className="ez-meta">Custom</span> : null}>{x.label}</MenuItem>
                      ))}
                    </Menu>
                  </div>
                </div>
              ))}
              {missingProducts.map((p) => <div key={p.id} className="ez-meta">Not known in {p.name}</div>)}
            </div>
      </>
    ) },
    { id: 'thread', title: 'Thread', body: (
      <>
            <Facts rows={[
              ['Product', (
                <select className="inbox-inline-select" aria-label="Product" value={t.product} onChange={(e) => {
                  const p = productById(e.target.value)
                  addEvent(t.id, sys('sparkles', `Product changed to ${p.name} · moved to the ${p.name} inbox`), { product: p.id, productSuggested: false })
                }}>
                  {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              )],
              ['Assignee', t.assignee ?? 'Unassigned'],
              ['Status', t.status[0].toUpperCase() + t.status.slice(1)],
              ['Shift', t.shift],
              ['Sessions', <span className="ez-mono">{t.sessions > 1 ? `${t.sessions} merged` : '1'}</span>],
            ]} />
      </>
    ) },
    { id: 'notes', title: 'Contact notes', body: <ContactNotes key={t.contact.email ?? t.name} t={t} /> },
    store && connected('shopify') && { id: 'shopify', title: 'Shopify', flush: true, body: <OrdersTab t={t} addEvent={addEvent} /> },
    { id: 'crm', title: 'CRM', right: crm && (editing
            ? <Button size="sm" variant="ghost" onClick={saveFields}>Save</Button>
            : <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label="Edit CRM fields" onClick={() => setEditing(true)} />), body: (
      <>
            {crm ? (
              <>
                <Facts rows={[
                  ['Company', editing ? <input className="inbox-inline-input" aria-label="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /> : (c.company ?? '—')],
                  ['Plan', crm.plan],
                  crm.trialLeft != null && ['Trial ends', <span className="warn">in <span className="ez-mono">{crm.trialLeft}</span> days</span>],
                  ['Owner', editing
                    ? <select className="inbox-inline-select" aria-label="Owner" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })}>{TEAM.map((m) => <option key={m.name}>{m.name}</option>)}</select>
                    : crm.owner],
                  ['Deal', crm.deal],
                  ['Lead score', <span className="ez-mono">{crm.score ?? '—'}</span>],
                  ['Open requests', <span className="ez-mono">{c.linked.requests.filter((r) => r.status !== 'Resolved').length}</span>],
                ]} />
                <div className="row" style={{ gap: 6, marginTop: 12 }}>
                  {crm.trialLeft != null && <Button size="sm" onClick={() => setConfirmPaid(true)}>Convert to paid</Button>}
                  {c.email && <Link to={contactHref(c.email)} className="vela-btn vela-btn--ghost vela-btn--sm"><ExternalLink strokeWidth={SW} aria-hidden="true" />Open in CRM</Link>}
                </div>
              </>
            ) : <p className="ez-meta">No CRM contact yet. Add an email to look one up.</p>}
      </>
    ) },
    pays.length > 0 && { id: 'payments', title: 'Payments', body: <PaymentsList pays={pays} /> },
    connected('stripe') && { id: 'stripe', title: 'Stripe', open: false, body: <StripeSection t={t} /> },
    connected('hubspot') && { id: 'hubspot', title: 'HubSpot', open: false, body: <HubSpotSection t={t} /> },
    connected('trello') && { id: 'trello', title: 'Trello', open: false, body: <IssueSection t={t} kind="trello" update={update} /> },
    connected('jira') && { id: 'jira', title: 'Jira', open: false, body: <IssueSection t={t} kind="jira" update={update} /> },
    t.ad && { id: 'ad', title: 'Ad attribution', body: <AdAttribution ad={t.ad} /> },
    saas && { id: 'usage', title: 'Product usage', body: <ProductUsage saas={saas} /> },
    { id: 'channels', title: 'Channels', body: <ChannelsUsed t={t} /> },
    { id: 'linked', title: 'Linked', right: (
      <Menu align="right" width={280} trigger={<Button size="sm" variant="ghost" iconOnly icon={Link2} aria-label="Link an existing request or card" />}>
        <MenuLabel>Link a request</MenuLabel>
        {linkable.requests.map((r) => (
          <MenuItem key={r.id} icon={Ticket} onClick={() => link('requests', { id: `#${r.id}`, title: r.subject, status: r.status }, `Request #${r.id}`)}>
            <span className="truncate" style={{ display: 'block' }}><span className="ez-mono muted">#{r.id} </span>{r.subject}</span>
          </MenuItem>
        ))}
        <MenuSep />
        <MenuLabel>Link a card</MenuLabel>
        {linkable.cards.map((k) => (
          <MenuItem key={k.id} icon={SquareKanban} onClick={() => link('cards', { id: k.id, title: k.title, status: k.status }, `Card ${k.id}`)}>
            <span className="truncate" style={{ display: 'block' }}><span className="ez-mono muted">{k.id} </span>{k.title}</span>
          </MenuItem>
        ))}
      </Menu>
    ), body: (
      <>
        {c.linked.requests.length + c.linked.cards.length + c.linked.meetings.length === 0 && <p className="ez-meta">Nothing linked yet.</p>}
        <div className="stack sm">
          {c.linked.requests.map((r) => <LinkRow key={r.id} icon={Ticket} id={r.id} title={r.title} status={r.status} to={requestHref(r.id, r.status)} onUnlink={() => unlink('requests', r.id, `Request ${r.id}`)} />)}
          {c.linked.cards.map((r) => <LinkRow key={r.id} icon={SquareKanban} id={r.id} title={r.title} status={r.status} to={cardLink(r.id)} onUnlink={() => unlink('cards', r.id, `Card ${r.id}`)} />)}
          {c.linked.meetings.map((r) => <LinkRow key={r.title + r.when} icon={CalendarDays} title={r.title} status={r.when}
            to={r.event ? `/calendar/week?event=${r.event}` : /done/.test(r.when) ? '/calendar/recordings' : '/calendar/week'} />)}
        </div>
      </>
    ) },
    { id: 'past', title: 'Past conversations', open: c.past.length > 0, body: c.past.length === 0 ? <p className="ez-meta">First conversation.</p> : (
      <div className="stack sm">
        {c.past.map((p) => {
          const inner = (
            <>
              <div className="row between ez-meta"><span><span className="ez-mono">{p.date}</span> · {productById(p.product).name}</span><span>{p.status}</span></div>
              <div className="truncate">{p.text}</div>
            </>
          )
          return p.thread && p.thread !== t.id
            ? <button type="button" key={p.date + p.text} className="inbox-past inbox-past--link" onClick={() => onOpenThread?.(p.thread)} aria-label={`Open conversation from ${p.date}: ${p.text}`}>{inner}</button>
            : <div key={p.date + p.text} className="inbox-past">{inner}</div>
        })}
      </div>
    ) },
    { id: 'visitor', title: 'Visitor', body: (
      <>
            <Facts rows={[
              ['Location', <>{c.country} · <span className="ez-mono">{c.localTime}</span></>],
              ['Company (IP)', c.visitor.ipCompany],
              ['Source', c.visitor.source],
            ]} />
            <div className="ez-overline" style={{ margin: '14px 0 6px' }}>Pages visited</div>
            <div className="stack sm">{c.visitor.pages.map((p) => <span key={p} className="ez-mono inbox-page">{p}</span>)}</div>
      </>
    ) },
  ].filter(Boolean)
  const prefs = usePanelPrefs(sections.map((x) => x.id))
  const shown = prefs.order.map((id) => sections.find((x) => x.id === id)).filter((x) => x && !prefs.hidden.includes(x.id))

  return (
    <aside className="inbox-side" aria-label="Customer details">
      <div className="inbox-side-top">
        <div className="row" style={{ gap: 12 }}>
          <Avatar name={c.avatarName} size={44} presence={t.online ? 'online' : 'offline'} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 6 }}>
              <span className="ez-row-title">{t.name}</span>
              {verified && <BadgeCheck size={16} strokeWidth={SW} className="inbox-verified" aria-label="Verified" />}
            </div>
            <div className="ez-meta">{c.email ?? 'No email yet'}{c.company && ` · ${c.company}`}</div>
            {c.phone && <div className="ez-meta ez-mono">{c.phone}</div>}
          </div>
          {!who && <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label="Edit name, email and phone" onClick={() => setWho({ name: t.name, email: c.email ?? '', phone: c.phone ?? '' })} />}
        </div>
        {who && (
          <form className="inbox-who" onSubmit={(e) => { e.preventDefault(); saveWho() }}>
            <Input value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} placeholder="Name" aria-label="Name" autoFocus />
            <Input type="email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} placeholder="Email" aria-label="Email" />
            <Input type="tel" value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value })} placeholder="Phone" aria-label="Phone" />
            <div className="row" style={{ gap: 6 }}>
              <Button size="sm" variant="primary" type="submit">Save</Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setWho(null)}>Cancel</Button>
            </div>
          </form>
        )}
        {!verified && <div className="ez-meta inbox-conf"><span className={c.confidence.level === 'Probable' ? 'warn' : undefined}>{c.confidence.level}</span> · {c.confidence.how}</div>}
        {!c.email && !who && (
          <div className="row" style={{ marginTop: 12, gap: 6 }}>
            <Input placeholder="Add email to look up in CRM" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveEmail()} aria-label="Email" />
            <Button size="sm" onClick={saveEmail}>Save</Button>
          </div>
        )}
      </div>

      {c.dup && (
        <div className="vela-alert vela-alert--warning inbox-dup" role="status">
          <span className="vela-alert__icon"><TriangleAlert strokeWidth={SW} aria-hidden="true" /></span>
          <div className="grow">
            <b>Possible same person</b>
            <p className="ez-meta" style={{ whiteSpace: 'normal' }}>Thread from {c.dup.who} · {c.dup.how} · <span className="ez-mono">{c.dup.pct}%</span> match. Merges are final.</p>
            <div className="row" style={{ gap: 6, marginTop: 8 }}>
              <Button size="sm" onClick={mergeDup}>Merge</Button>
              <Button size="sm" variant="ghost" onClick={notSame}>Not the same</Button>
            </div>
          </div>
        </div>
      )}

      <div className="inbox-side-tabrow">
        <Tabs className="inbox-side-tabs" value={tab} onChange={setTab} items={[{ id: 'details', label: 'Details' }, { id: 'copilot', label: 'Copilot' }]} />
        {tab === 'details' && <CustomizeMenu sections={sections} prefs={prefs} />}
      </div>

      {tab === 'details' ? (
        <div className="inbox-side-scroll">
          {shown.map((sec) => (
            <Section key={sec.id} title={sec.title} right={sec.right} flush={sec.flush} open={sec.open}
              drag={{ over: overId === sec.id && dragId && dragId !== sec.id, onStart: () => setDragId(sec.id), onOver: () => dragId && setOverId(sec.id),
                onDrop: () => { if (dragId) prefs.move(dragId, sec.id); setDragId(null); setOverId(null) }, onEnd: () => { setDragId(null); setOverId(null) } }}>
              {sec.body}
            </Section>
          ))}
          {shown.length === 0 && <p className="ez-meta" style={{ padding: 16 }}>Every section is hidden. Use Customize to show them.</p>}
        </div>
      ) : (
        <div className="inbox-side-scroll">
          <Section title="Summary">
            <p>{SUMMARY[t.id] ?? `${t.name} asked: "${t.snippet}" No answer has been confirmed yet.`}</p>
            <div className="ez-meta row" style={{ marginTop: 8, gap: 4 }}><Sparkles size={14} strokeWidth={SW} aria-hidden="true" />AI · updated just now</div>
          </Section>
          <Section title="Suggested articles">
            <div className="stack sm">
              {suggested.map(({ title: a, slug }) => (
                <div key={a} className="row between">
                  <span className="row grow" style={{ minWidth: 0 }}><BookOpen size={16} strokeWidth={SW} className="inbox-icon" aria-hidden="true" /><span className="truncate">{a}</span></span>
                  <Button size="sm" variant="ghost" onClick={() => onInsert?.(`This guide should help: "${a}" help.acme.com/a/${slug}`)}>Share</Button>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Related requests">
            {t.product === 'acme-store'
              ? <div className="stack sm"><LinkRow icon={Ticket} id="#1019" title="Return for order #4610" status="Resolved" to={requestHref('#1019', 'Resolved')} /></div>
              : t.product === 'acme-pay'
              ? <div className="stack sm"><LinkRow icon={Ticket} id="#1025" title="Reports show wrong timezone" status="Resolved" to={requestHref('#1025', 'Resolved')} /><LinkRow icon={Ticket} id="#1035" title="Invoice PDF shows wrong VAT" status="Open" to={requestHref('#1035')} /></div>
              : <div className="stack sm"><LinkRow icon={Ticket} id="#1032" title="Set up SSO for 40 users" status="Pending" to={requestHref('#1032')} /><LinkRow icon={Ticket} id="#1039" title="CSV export missing custom field columns" status="In progress" to={requestHref('#1039')} /></div>}
          </Section>
        </div>
      )}
      <ConfirmModal open={confirmPaid} onClose={() => setConfirmPaid(false)} title={`Convert ${t.name} to paid?`} action="Convert to paid"
        onConfirm={() => { convert(); setConfirmPaid(false) }}>
        The trial ends now, the tag changes to Client and the CRM deal is marked won.
      </ConfirmModal>
    </aside>
  )
}

const LinkRow = ({ icon: I, id, title, status, to, onUnlink }) => {
  const body = (
    <>
      <I size={16} strokeWidth={SW} className="inbox-icon" aria-hidden="true" />
      <span className="grow truncate">{id && <span className="ez-mono muted">{id} </span>}{title}</span>
      <span className="ez-meta">{status}</span>
    </>
  )
  const main = to ? <Link to={to} className="inbox-link-row inbox-link-go grow">{body}</Link> : <div className="inbox-link-row grow">{body}</div>
  if (!onUnlink) return main
  return (
    <div className="inbox-linked">
      {main}
      <button type="button" className="inbox-unlink" aria-label={`Unlink ${id ?? title}`} title="Unlink" onClick={onUnlink}><X size={14} strokeWidth={SW} aria-hidden="true" /></button>
    </div>
  )
}
