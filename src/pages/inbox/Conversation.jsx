import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Mail, CalendarDays, Ticket, SquareKanban, ScanSearch, Sparkles, UserRound, Moon, Video, CircleCheck,
  Lock, Merge, Eye, Languages, Paperclip, Send, Clock, ChevronDown, Ellipsis, PanelRight, Ban, Bot,
  BookOpen, CalendarPlus, Slash, Star, UserPlus, X, Check, RotateCcw, Tag as TagIcon,
  Bell, BellOff, Split, ShoppingBag, Megaphone, Package, FileText, Plus, CreditCard, Bug, Search,
} from 'lucide-react'
import { PaymentModal, PaymentCard, AdChip, newPayId, fmtMoney, gatewayById } from './payments'
import { Alert, Avatar, Button, Chip, Menu, MenuItem, MenuLabel, MenuSep, Modal, Field, Input, Textarea, Select, Switch, Tag, cx } from '../../components/ui'
import { PRODUCTS, TEAM } from '../../data/mock'
import { SLASH, KB_ARTICLES, KB_BY_PRODUCT, BACKLOG_KINDS, CONV_TAGS } from './data'
import { ChannelIcon, channelById, MAILBOX, waRoute } from './threadChannels'
import {
  EmailMessage, StoryBlock, ProductCardBubble, ScheduledBubble, WaWindow, MsgMenu, ViaChannel,
  TemplateModal, ProductPickerModal, ScheduleModal,
} from './threadParts'
import { productById, ProductTag, firstName } from './bits'
import { addRequest } from '../tickets/store'
import { CUSTOMERS } from '../../data/mock'
import { requestHref, cardLink } from './links'

const ICONS = { mail: Mail, calendar: CalendarDays, ticket: Ticket, card: SquareKanban, search: ScanSearch, sparkles: Sparkles, user: UserRound, moon: Moon, video: Video, check: CircleCheck, merge: Merge, ban: Ban, task: CircleCheck, tag: TagIcon, shop: ShoppingBag, split: Split, megaphone: Megaphone, clock: Clock, bell: Bell, pay: CreditCard }
const ME = 'Rafi Hasan'
const AGENTS = TEAM.filter((m) => m.team === 'Support' || m.role === 'Manager')
const SNOOZE = ['In 1 hour', 'Tomorrow 09:00', 'Thu 19 Nov', 'Until customer replies']
const CANNED = {
  '/refund-policy': 'Refunds for duplicate or incorrect charges go back to the original payment method within 5 to 10 business days.',
  '/hours': 'Our support team is online 24 hours on weekdays across three shifts. Weekend replies may take a few hours.',
}
const LATER = ['Today 13:00', 'Today 16:00', 'Tomorrow 09:00', 'Mon 23 Nov, 09:00']
let nextCard = 266
const BOARD_PREFIX = { 'Web App': 'WEB', 'Mobile App': 'MOB', 'Billing board': 'PAY' }

// Turn "Request #1042" / "card WEB-239" in system notes into links to Requests / Projects.
const linkify = (text) => text.split(/(Request #\d+|request #\d+|[Cc]ard [A-Z]{3}-\d+)/g).map((part, i) => {
  const req = part.match(/^[Rr]equest (#\d+)$/)
  if (req) return <Link key={i} to={requestHref(req[1])} className="inbox-syslink">{part}</Link>
  const card = part.match(/^[Cc]ard ([A-Z]{3}-\d+)$/)
  if (card) return <Link key={i} to={cardLink(card[1])} className="inbox-syslink">{part}</Link>
  return part
})

const withMentions = (text) =>
  text.split(/(@[A-Z][a-z]+ [A-Z][a-z]+)/g).map((part, i) =>
    part.startsWith('@') ? <b key={i} className="inbox-mention">{part}</b> : part)

export default function Conversation({ t, view, backlogItem, update, addEvent, clearBacklog, merge, split, allThreads, sideOpen, onToggleSide }) {
  const [mode, setMode] = useState('reply')
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [showOriginal, setShowOriginal] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [mergeOpen, setMergeOpen] = useState(false)
  const [schedOpen, setSchedOpen] = useState(false)
  const [tplOpen, setTplOpen] = useState(false)
  const [productOpen, setProductOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const endRef = useRef(null)
  const taRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [t.messages.length])

  const product = productById(t.product)
  const ch = channelById(t.channel)
  const isEmail = t.channel === 'email'
  const waClosed = t.channel === 'whatsapp' && t.wa && !t.wa.open
  const canShop = t.product === 'acme-store'
  const address = isEmail ? t.contact.email : t.contact.handle
  const sys = (icon, txt, vis = 'agent') => ({ k: 'sys', vis, icon, text: txt, at: 'Just now' })
  const slashQuery = text.startsWith('/') && !text.includes(' ') ? text.toLowerCase() : null
  const slashItems = slashQuery != null ? SLASH.filter((s) => s.cmd.startsWith(slashQuery)) : []

  const send = () => {
    if (!text.trim()) return
    if (mode === 'reply') {
      addEvent(t.id, { k: 'out', by: ME, text: text.trim(), at: 'Just now' }, { snippet: text.trim(), status: t.status === 'resolved' || t.status === 'snoozed' ? 'open' : t.status, draft: null })
      clearBacklog(t.id)
    } else {
      addEvent(t.id, { k: 'note', by: ME, text: text.trim(), at: 'Just now' })
    }
    setText(''); setFiles([])
  }

  const sendLater = (when) => {
    if (!text.trim()) return
    addEvent(t.id, { k: 'scheduled', by: ME, text: text.trim(), when, at: 'Just now' })
    setText(''); setFiles([]); setSchedOpen(false)
  }
  const cancelScheduled = (idx) => update(t.id, (x) => ({ ...x, messages: [...x.messages.filter((_, i) => i !== idx), sys('clock', `Scheduled message cancelled by ${ME}`)] }))
  const sendScheduledNow = (idx) => update(t.id, (x) => {
    const m = x.messages[idx]
    return { ...x, snippet: m.text, messages: [...x.messages.filter((_, i) => i !== idx), { k: 'out', by: m.by, text: m.text, at: 'Just now' }] }
  })
  const sendTemplate = (tpl, body) => {
    addEvent(t.id, { k: 'out', by: ME, text: body, template: tpl.id, at: 'Just now' }, { snippet: body })
    setTplOpen(false)
  }
  const sendProduct = (p) => {
    addEvent(t.id, { k: 'product', product: p, by: ME, at: 'Just now' }, { snippet: `Product card: ${p.name}` })
    setProductOpen(false)
  }
  // Payment links: the card's status moves on in place; demo timers fake the customer opening and paying.
  const setPay = (pid, from, to, extra = {}, ev) => update(t.id, (x) => {
    const hit = x.messages.some((m) => m.k === 'payment' && m.pay.id === pid && from.includes(m.pay.status))
    if (!hit) return x
    const messages = x.messages.map((m) => (m.k === 'payment' && m.pay.id === pid ? { ...m, pay: { ...m.pay, status: to, statusAt: 'Just now', ...extra } } : m))
    return { ...x, messages: ev ? [...messages, ev] : messages }
  })
  const sendPayment = (draft) => {
    const pay = { ...draft, id: newPayId(), status: 'sent', statusAt: 'Just now' }
    const amt = fmtMoney(pay.amount, pay.currency)
    const g = gatewayById(pay.gateway)
    addEvent(t.id, { k: 'payment', by: ME, at: 'Just now', pay }, { snippet: `Payment link · ${amt} · ${pay.desc}`, status: t.status === 'resolved' || t.status === 'snoozed' ? 'open' : t.status })
    setPayOpen(false)
    setTimeout(() => setPay(pay.id, ['sent'], 'opened'), 4000)
    setTimeout(() => {
      const txn = g.txn()
      setPay(pay.id, ['opened'], 'paid', { txn }, sys('pay', `Payment received · ${amt} via ${g.label} · TXN ${txn}`))
    }, 9000)
  }
  const payAction = (action, pid) => {
    if (action === 'cancel') setPay(pid, ['sent', 'opened', 'failed'], 'cancelled', {}, sys('pay', `Payment link ${pid} cancelled by ${ME} · the link no longer opens`))
    if (action === 'resend') addEvent(t.id, sys('pay', `Payment link ${pid} resent to ${firstName(t.name)} by ${ME}`, 'customer'))
  }

  const addTag = (tag) => update(t.id, (x) => ({ ...x, convTags: x.convTags.includes(tag) ? x.convTags : [...x.convTags, tag] }))
  const removeTag = (tag) => update(t.id, (x) => ({ ...x, convTags: x.convTags.filter((g) => g !== tag) }))
  const toggleFollow = () => addEvent(t.id, sys('bell', t.following ? `${ME} stopped following` : `${ME} is following · notified on every new message`), { following: !t.following })

  const runSlash = (cmd) => {
    setText('')
    if (cmd === '/create-ticket') return setCreateOpen(true)
    if (cmd === '/payment') return setPayOpen(true)
    if (cmd === '/book-call') return addEvent(t.id, { k: 'slots', at: 'Just now' })
    if (cmd === '/meet') return addEvent(t.id, sys('video', `Native meeting started by ${ME} · link sent to ${firstName(t.name)}`, 'customer'))
    if (cmd === '/create-task') return addEvent(t.id, sys('task', `Task added to My Work: Follow up with ${firstName(t.name)} · due today`))
    if (cmd === '/kb') { const kb = KB_BY_PRODUCT[t.product] ?? KB_BY_PRODUCT['acme-crm']; return setText(`This guide should help: "${KB_ARTICLES[kb.items[0]]}" help.acme.com/a/${kb.slug}`) }
    if (CANNED[cmd]) setText(CANNED[cmd])
    taRef.current?.focus()
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (slashItems.length) runSlash(slashItems[0].cmd)
      else send()
    }
  }

  const assign = (name) => addEvent(t.id, sys('user', name ? `Assigned to ${name} by ${ME}` : 'Assigned by round-robin to Rafi Hasan (on shift)'), { assignee: name ?? ME })
  const snooze = (until) => addEvent(t.id, sys('moon', `Snoozed until ${until.replace('Until customer replies', 'the customer replies')}`), { status: 'snoozed', snoozedUntil: until })
  const resolve = () => addEvent(t.id, sys('check', `Conversation resolved by ${ME} · CSAT survey sent`, 'customer'), { status: 'resolved' })
  const reopen = () => addEvent(t.id, sys('user', `Reopened by ${ME}`), { status: 'open' })
  const setProduct = (id) => {
    if (id === t.product) return
    const p = productById(id)
    addEvent(t.id, sys('sparkles', `Product changed to ${p.name} · moved to the ${p.name} inbox`), { product: id, productSuggested: false })
  }

  const createRequest = (f) => {
    const crm = CUSTOMERS.find((c) => c.email && c.email === t.contact.email)
    const r = addRequest({
      subject: f.title, product: product.name, priority: f.priority, assignee: t.assignee ?? ME, source: 'Chat', category: 'General',
      tags: t.convTags.slice(0, 2), thread: t.id, isNew: true,
      contact: crm ?? { name: t.name, email: t.contact.email ?? t.contact.handle ?? '', company: t.contact.company ?? '', country: t.contact.country, tag: t.tag },
      sla: { label: f.priority === 'Urgent' ? '30m' : f.priority === 'High' ? '1h' : '4h', kind: 'Resolution' },
      ...(f.card ? { card: { id: `${BOARD_PREFIX[f.board]}-${nextCard}`, column: 'Triage', board: f.board } } : {}),
    })
    const req = `#${r.id}`
    const card = `${BOARD_PREFIX[f.board]}-${nextCard++}`
    update(t.id, (x) => ({
      ...x,
      messages: [...x.messages,
        sys('ticket', `Request ${req} created: ${f.title}`, 'customer'),
        ...(f.card ? [sys('card', `Card ${card} added to ${f.board} · Triage`)] : [])],
      contact: { ...x.contact, linked: {
        ...x.contact.linked,
        requests: [...x.contact.linked.requests, { id: req, title: f.title, status: 'Open' }],
        cards: f.card ? [...x.contact.linked.cards, { id: card, title: f.title, status: 'Triage' }] : x.contact.linked.cards,
      } },
    }))
    setCreateOpen(false)
  }

  const sendBacklogDraft = () => {
    addEvent(t.id, { k: 'out', by: ME, text: backlogItem.draft, at: 'Just now', ai: true }, { snippet: backlogItem.draft, draft: null })
    clearBacklog(t.id)
  }

  const statusBadge = t.status === 'pending' ? <Chip>Pending</Chip> : t.status === 'snoozed' ? <Chip tone="info">Snoozed</Chip> : t.status === 'resolved' ? <Chip tone="ok">Resolved</Chip> : null

  return (
    <div className="inbox-conv">
      {/* header */}
      <div className="inbox-conv-head">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row" style={{ gap: 10 }}>
            <h2 className="ez-section-title truncate">{t.name}</h2>
            {statusBadge}
            {t.viewing && <span className="inbox-collide"><Eye size={14} strokeWidth={1.8} aria-hidden="true" />{t.viewing.split(' ')[0]} is viewing</span>}
          </div>
          <div className="inbox-conv-sub">
            <Menu width={220} trigger={<button type="button" className="inbox-prod-btn" aria-label={`Product: ${product.name}. Move thread`}><ProductTag id={t.product} /><ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" /></button>}>
              <MenuLabel>Move thread to product</MenuLabel>
              {PRODUCTS.map((p) => (
                <MenuItem key={p.id} onClick={() => setProduct(p.id)} right={p.id === t.product ? <Check size={14} strokeWidth={1.8} /> : null}>
                  <ProductTag id={p.id} />
                </MenuItem>
              ))}
            </Menu>
            <span className="inbox-conv-ch">
              <ChannelIcon id={t.channel} boxed={false} size={14} />
              <span className="truncate" title={waRoute(t) ? `Came in on WhatsApp ${t.waRoute === 'twilio' ? 'through Twilio' : 'through the Meta Cloud API'}` : undefined}>
                {ch.label}{waRoute(t) ? ` · ${waRoute(t)}` : ''}{address && t.channel !== 'chat' ? ` · ${address}` : ''} · {t.contact.country}
              </span>
            </span>
            {t.ad && <AdChip ad={t.ad} />}
          </div>
          <div className="inbox-conv-tags">
            {t.convTags.map((g) => <Tag key={g} onRemove={() => removeTag(g)}># {g}</Tag>)}
            <Menu width={200} trigger={<button type="button" className="inbox-addtag"><Plus size={12} strokeWidth={1.8} aria-hidden="true" />Tag</button>}>
              <MenuLabel>Conversation tags</MenuLabel>
              {CONV_TAGS.map((g) => (
                <MenuItem key={g} onClick={() => (t.convTags.includes(g) ? removeTag(g) : addTag(g))} right={t.convTags.includes(g) ? <Check size={14} strokeWidth={1.8} /> : null}># {g}</MenuItem>
              ))}
            </Menu>
          </div>
        </div>
        <div className="inbox-conv-actions">
          <Menu align="right" width={240} trigger={
            <Button size="sm" className="inbox-assign" aria-label={t.assignee ? `Assigned to ${t.assignee}. Reassign` : 'Assign'}>
              {t.assignee ? <Avatar name={t.assignee} size={20} /> : <UserPlus strokeWidth={1.8} aria-hidden="true" />}
              <span className="inbox-hide-sm">{t.assignee ? t.assignee.split(' ')[0] : 'Assign'}</span>
            </Button>
          }>
            <MenuLabel>Assign to</MenuLabel>
            {AGENTS.map((m) => (
              <MenuItem key={m.name} onClick={() => assign(m.name)} right={<span className="ez-meta">{m.shift}</span>}>
                <span className="row"><Avatar name={m.name} size={24} presence={m.status} />{m.name}</span>
              </MenuItem>
            ))}
            <MenuSep />
            <MenuItem icon={RotateCcw} onClick={() => assign(null)}>Round-robin (on shift)</MenuItem>
          </Menu>
          <Button size="sm" variant="ghost" iconOnly icon={t.following ? BellOff : Bell} aria-label={t.following ? 'Unfollow' : 'Follow'} title={t.following ? 'Following. Click to unfollow' : 'Follow: get notified on every new message'}
            className={t.following ? 'inbox-on' : ''} onClick={toggleFollow} />
          {t.status !== 'resolved' && (
            <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={Moon} aria-label="Snooze" />}>
              <MenuLabel>Snooze until</MenuLabel>
              {SNOOZE.map((s) => <MenuItem key={s} onClick={() => snooze(s)}>{s}</MenuItem>)}
            </Menu>
          )}
          <Menu align="right" width={240} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label="More actions" />}>
            <MenuItem icon={Ticket} onClick={() => setCreateOpen(true)}>Create request</MenuItem>
            <MenuItem icon={SquareKanban} onClick={() => addEvent(t.id, sys('card', `Card created in Stafflog by ${ME} · ${t.snippet.slice(0, 48)}`))}>Create card in Stafflog</MenuItem>
            <MenuItem icon={Bug} onClick={() => addEvent(t.id, sys('ticket', `Bug reported with Skreno by ${ME} · screen recording attached`))}>Report bug with Skreno</MenuItem>
            <MenuSep />
            <MenuItem icon={CalendarPlus} onClick={() => runSlash('/book-call')}>Send booking slots</MenuItem>
            <MenuItem icon={Video} onClick={() => runSlash('/meet')}>Start meeting</MenuItem>
            <MenuItem icon={Merge} onClick={() => setMergeOpen(true)}>Merge threads</MenuItem>
            {t.translate && <MenuItem icon={Languages} onClick={() => setShowOriginal((s) => !s)}>{showOriginal ? 'Hide original text' : 'Show original text'}</MenuItem>}
            <MenuSep />
            <MenuItem icon={Ban} danger onClick={() => addEvent(t.id, sys('ban', `${t.channel === 'chat' ? 'Visitor' : 'Contact'} blocked by ${ME}`))}>Block {t.channel === 'chat' ? 'visitor' : 'contact'}</MenuItem>
          </Menu>
          {t.status === 'resolved'
            ? <Button size="sm" onClick={reopen}>Reopen</Button>
            : <Button size="sm" variant="primary" icon={CircleCheck} onClick={resolve}>Resolve</Button>}
          <Button size="sm" variant="ghost" iconOnly icon={PanelRight} aria-label={sideOpen ? 'Hide details' : 'Show details'} aria-pressed={sideOpen} className={sideOpen ? 'inbox-on' : ''} onClick={onToggleSide} />
        </div>
      </div>

      {/* banners */}
      {t.productSuggested && (
        <div className="inbox-banner">
          <Sparkles size={16} strokeWidth={1.8} className="inbox-acc" aria-hidden="true" />
          <span className="grow">AI suggests <b>{product.name}</b> from the first messages. Confirm to route it to the {product.name} team.</span>
          <Button size="sm" onClick={() => addEvent(t.id, sys('check', `Product confirmed: ${product.name} by ${ME}`), { productSuggested: false })}>Confirm</Button>
          <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost">Change</Button>}>
            {PRODUCTS.map((p) => <MenuItem key={p.id} onClick={() => setProduct(p.id)}><ProductTag id={p.id} /></MenuItem>)}
          </Menu>
        </div>
      )}
      {backlogItem && (
        <div className="inbox-finding">
          <div className="row between" style={{ marginBottom: 4 }}>
            <span className="row ez-row-title"><ScanSearch size={16} strokeWidth={1.8} className="inbox-acc" aria-hidden="true" />Backlog · {BACKLOG_KINDS.find((k) => k.id === backlogItem.kind)?.label}</span>
            <Chip tone={backlogItem.severity === 'High' ? 'bad' : backlogItem.severity === 'Medium' ? 'warn' : undefined}>{backlogItem.severity}</Chip>
          </div>
          <p className="ez-meta" style={{ whiteSpace: 'normal' }}>Waiting <span className="ez-mono">{backlogItem.wait}</span> · found in the <span className="ez-mono">09:00</span> check. {backlogItem.finding}</p>
          <div className="inbox-finding-draft"><span className="ez-ai-suggestion__label">AI draft, not sent</span>{backlogItem.draft}</div>
          <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
            <Button size="sm" icon={Send} onClick={sendBacklogDraft}>Send AI draft</Button>
            <Button size="sm" variant="ghost" onClick={() => { setText(backlogItem.draft); taRef.current?.focus() }}>Edit first</Button>
            <Button size="sm" variant="ghost" onClick={() => setCreateOpen(true)}>Create card</Button>
            <Menu width={220} trigger={<Button size="sm" variant="ghost" icon={ChevronDown}>More</Button>}>
              <MenuLabel>Reassign to</MenuLabel>
              {AGENTS.filter((m) => m.name !== t.assignee).map((m) => <MenuItem key={m.name} onClick={() => { assign(m.name); clearBacklog(t.id) }}>{m.name}</MenuItem>)}
              <MenuSep />
              <MenuItem onClick={() => { addEvent(t.id, sys('user', `Escalated to Arif Sarkar by ${ME}`)); clearBacklog(t.id) }}>Escalate to manager</MenuItem>
              <MenuItem onClick={() => { snooze('Tomorrow 09:00'); clearBacklog(t.id) }}>Snooze until tomorrow</MenuItem>
            </Menu>
            <span className="grow" />
            <Button size="sm" variant="ghost" onClick={() => clearBacklog(t.id)}>Dismiss</Button>
          </div>
        </div>
      )}
      {t.translate && (
        <div className="inbox-strip"><Languages size={14} strokeWidth={1.8} aria-hidden="true" />Auto-translated from {t.translate}<button type="button" className="inbox-link" onClick={() => setShowOriginal((s) => !s)}>{showOriginal ? 'Hide original' : 'Show original'}</button></div>
      )}
      {t.status === 'snoozed' && (
        <div className="inbox-strip"><Moon size={14} strokeWidth={1.8} aria-hidden="true" />Snoozed until <span className="ez-mono">{t.snoozedUntil}</span><button type="button" className="inbox-link" onClick={() => addEvent(t.id, sys('user', `Unsnoozed by ${ME}`), { status: 'open' })}>Unsnooze</button></div>
      )}

      {/* messages */}
      <div className="ez-thread inbox-msgs">
        {isEmail && t.subject && <h3 className="inbox-mail-subject">{t.subject}</h3>}
        {groupNotes(t.messages).map((g) => (g.notes
          ? <NoteGroup key={g.i} notes={g.notes} />
          : (
            <Message key={g.i} m={g.m} t={t} showOriginal={showOriginal} onPay={payAction}
              onSplit={g.m.k === 'in' ? () => split(t.id, g.i) : undefined}
              onCancel={() => cancelScheduled(g.i)} onSendNow={() => sendScheduledNow(g.i)} />
          )))}
        {t.typing && t.online && (
          <div className="inbox-typing"><span className="inbox-dots"><i /><i /><i /></span>{firstName(t.name)} is typing: <em>{t.typing}</em></div>
        )}
        <div ref={endRef} />
      </div>

      {/* composer */}
      <div className="inbox-composer-wrap">
        {slashItems.length > 0 && (
          <div className="ez-menu inbox-slash" role="listbox" aria-label="Commands">
            {slashItems.map((s, i) => (
              <button type="button" key={s.cmd} role="option" aria-selected={i === 0} className={cx('ez-menu__item', 'inbox-slash-item', i === 0 && 'first')} onMouseDown={(e) => { e.preventDefault(); runSlash(s.cmd) }}>
                <span className="ez-mono">{s.cmd}</span><span className="ez-meta">{s.desc}</span>
              </button>
            ))}
          </div>
        )}
        <div className={cx('ez-composer', mode === 'note' && 'ez-composer--note')}>
          {t.draft && mode === 'reply' && !backlogItem && (
            <div className="ez-ai-suggestion">
              <Sparkles size={16} strokeWidth={1.8} className="inbox-acc" aria-hidden="true" />
              <div className="grow">
                <div className="ez-ai-suggestion__label">Suggested reply</div>
                <p className="inbox-ai-text">{t.draft}</p>
                <div className="row" style={{ gap: 6, marginTop: 8 }}>
                  <Button size="sm" onClick={() => { setText(t.draft); update(t.id, (x) => ({ ...x, draft: null })); taRef.current?.focus() }}>Use draft</Button>
                  <Menu width={180} trigger={<Button size="sm" variant="ghost">Rewrite</Button>}>
                    <MenuItem onClick={() => update(t.id, (x) => ({ ...x, draft: x.draft.replace(/^Yes, /, 'Good news: ') }))}>Friendlier</MenuItem>
                    <MenuItem onClick={() => update(t.id, (x) => ({ ...x, draft: x.draft.split('. ')[0] + '.' }))}>Shorter</MenuItem>
                    <MenuItem onClick={() => update(t.id, (x) => ({ ...x, draft: x.draft.replace('I can', 'We can') }))}>More formal</MenuItem>
                  </Menu>
                </div>
              </div>
              <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Dismiss suggestion" onClick={() => update(t.id, (x) => ({ ...x, draft: null }))} />
            </div>
          )}
          <div className="ez-composer__head">
            <div className="ez-chip-tabs" role="tablist" aria-label="Composer mode">
              <button type="button" role="tab" aria-selected={mode === 'reply'} className="ez-chip-tab" onClick={() => setMode('reply')}>Reply</button>
              <button type="button" role="tab" aria-selected={mode === 'note'} className="ez-chip-tab" onClick={() => setMode('note')}>Note</button>
            </div>
            <span className="grow" />
            {mode === 'note' && <span className="ez-note__label inbox-hide-sm"><Lock strokeWidth={1.8} aria-hidden="true" />Only your team sees notes</span>}
            {mode === 'reply' && t.channel === 'chat' && !t.online && t.contact.email && <span className="ez-meta inbox-hint inbox-hide-sm"><Mail size={14} strokeWidth={1.8} aria-hidden="true" />{firstName(t.name)} is offline. Reply also goes by email.</span>}
            {mode === 'reply' && t.channel === 'whatsapp' && <WaWindow wa={t.wa} />}
            {mode === 'reply' && !['chat', 'email', 'whatsapp'].includes(t.channel) && <span className="ez-meta inbox-hint inbox-hide-sm"><ChannelIcon id={t.channel} boxed={false} size={14} />Replies go to {ch.label}{address ? ` · ${address}` : ''}</span>}
          </div>
          {mode === 'reply' && isEmail && (
            <div className="inbox-mail-fields">
              <span><span className="muted">From</span> {MAILBOX[t.product]}</span>
              <span className="truncate"><span className="muted">To</span> {t.contact.email}</span>
              <span className="truncate inbox-hide-sm"><span className="muted">Subject</span> Re: {t.subject}</span>
            </div>
          )}
          {mode === 'reply' && waClosed ? (
            <div className="inbox-wa-closed">
              <p>The 24-hour window closed at <span className="ez-mono">{t.wa.closedAt}</span>. WhatsApp only allows approved templates until {firstName(t.name)} replies.</p>
              <Button size="sm" variant="primary" icon={FileText} onClick={() => setTplOpen(true)}>Choose template</Button>
            </div>
          ) : (
            <textarea ref={taRef} className="ez-composer__input" rows={3} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey}
              aria-label={mode === 'note' ? 'Internal note' : 'Reply'}
              placeholder={mode === 'note' ? 'Note for the team. Use @ to mention someone.' : isEmail ? `Reply to ${firstName(t.name)} by email. Type / for snippets` : 'Reply. Type / for commands and snippets'} />
          )}
          {files.length > 0 && (
            <div className="row wrap" style={{ padding: '0 16px 6px', gap: 6 }}>
              {files.map((f) => <Tag key={f} onRemove={() => setFiles((fs) => fs.filter((x) => x !== f))}><Paperclip size={14} strokeWidth={1.8} aria-hidden="true" />{f}</Tag>)}
            </div>
          )}
          {!(mode === 'reply' && waClosed) && <div className="ez-composer__tools">
            <Button size="sm" variant="ghost" iconOnly icon={Paperclip} aria-label="Attach file" onClick={() => setFiles((f) => [...f, `screenshot-${f.length + 1}.png`])} />
            <Button size="sm" variant="ghost" iconOnly icon={Slash} aria-label="Snippets and commands" onClick={() => { setText('/'); taRef.current?.focus() }} />
            <Button size="sm" variant="ghost" iconOnly icon={BookOpen} aria-label="Share help article" onClick={() => runSlash('/kb')} />
            <Button size="sm" variant="ghost" iconOnly icon={CalendarPlus} aria-label="Send booking link" onClick={() => runSlash('/book-call')} />
            {mode === 'reply' && <Button size="sm" variant="ghost" iconOnly icon={CreditCard} aria-label="Send payment link" onClick={() => setPayOpen(true)} />}
            {canShop && mode === 'reply' && <Button size="sm" variant="ghost" iconOnly icon={Package} aria-label="Send product card" onClick={() => setProductOpen(true)} />}
            {t.channel === 'whatsapp' && mode === 'reply' && <Button size="sm" variant="ghost" iconOnly icon={FileText} aria-label="WhatsApp templates" onClick={() => setTplOpen(true)} />}
            <Menu width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={Sparkles} aria-label="AI writing tools" />}>
              <MenuLabel>AI</MenuLabel>
              <MenuItem onClick={() => setText((s) => (s ? s.replace(/^./, (c) => c.toUpperCase()).replace(/\s+/g, ' ').trim() : s))}>Fix grammar</MenuItem>
              <MenuItem onClick={() => setText((s) => (s ? `Thanks for your patience. ${s}` : s))}>Make friendlier</MenuItem>
              <MenuItem onClick={() => setText((s) => (s ? s.split('. ')[0].replace(/\.?$/, '.') : s))}>Make shorter</MenuItem>
              <MenuItem onClick={() => update(t.id, (x) => ({ ...x, draft: x.draft ?? `Hi ${firstName(x.name)}, thanks for your message. ${x.snippet.endsWith('?') ? 'Let me answer that for you.' : 'I am looking into this now.'}` }))}>Draft a reply</MenuItem>
            </Menu>
            <span className="grow" />
            {t.channel === 'sms' && mode === 'reply' && <span className="ez-meta ez-mono">{text.length}/160{text.length > 160 ? ` · ${Math.ceil(text.length / 153)} parts` : ''}</span>}
            <span className="ez-meta inbox-hide-sm inbox-enter"><kbd>Enter</kbd> to send</span>
            {mode === 'reply' ? (
              <span className="inbox-split">
                <Button size="sm" variant="primary" icon={Send} onClick={send} disabled={!text.trim()}>Send</Button>
                <Menu align="right" width={240} trigger={<Button size="sm" variant="primary" iconOnly icon={ChevronDown} aria-label="Send later" disabled={!text.trim()} />}>
                  <MenuLabel>Send later · their time <span className="ez-mono">{t.contact.localTime}</span></MenuLabel>
                  {LATER.map((w) => <MenuItem key={w} icon={Clock} onClick={() => sendLater(w)}>{w}</MenuItem>)}
                  <MenuSep />
                  <MenuItem icon={CalendarDays} onClick={() => setSchedOpen(true)}>Pick date and time</MenuItem>
                </Menu>
              </span>
            ) : <Button size="sm" variant="primary" icon={Lock} onClick={send} disabled={!text.trim()}>Add note</Button>}
          </div>}
        </div>
      </div>

      <CreateRequestModal open={createOpen} onClose={() => setCreateOpen(false)} t={t} onCreate={createRequest} />
      {tplOpen && <TemplateModal open onClose={() => setTplOpen(false)} t={t} onSend={sendTemplate} />}
      <ProductPickerModal open={productOpen} onClose={() => setProductOpen(false)} onPick={sendProduct} />
      {payOpen && <PaymentModal open onClose={() => setPayOpen(false)} t={t} onSend={sendPayment} />}
      {schedOpen && <ScheduleModal open onClose={() => setSchedOpen(false)} t={t} onPick={sendLater} />}
      <MergeModal open={mergeOpen} onClose={() => setMergeOpen(false)} t={t} threads={allThreads} onMerge={(ids) => { merge(t.id, ids); setMergeOpen(false) }} />
    </div>
  )
}

// Consecutive internal notes render as one amber block: the first note plus its replies.
function groupNotes(messages) {
  const out = []
  messages.forEach((m, i) => {
    const prev = out[out.length - 1]
    if (m.k === 'note' && prev?.notes) prev.notes.push(m)
    else if (m.k === 'note') out.push({ i, notes: [m] })
    else out.push({ i, m })
  })
  return out
}

function NoteGroup({ notes }) {
  return (
    <div className="ez-note">
      <div className="ez-note__label"><Lock strokeWidth={1.8} aria-hidden="true" />Internal note{notes.length > 1 ? 's' : ''}</div>
      {notes.map((n, j) => (
        <div key={j} className={cx('inbox-note-item', j > 0 && 'inbox-note-reply')}>
          <div className="inbox-text">{withMentions(n.text)}</div>
          <div className="ez-bubble__meta">{n.by} · <span className="ez-mono">{n.at}</span></div>
        </div>
      ))}
    </div>
  )
}

function Message({ m, t, showOriginal, onSplit, onCancel, onSendNow, onPay }) {
  if (m.k === 'scheduled') return <ScheduledBubble m={m} onCancel={onCancel} onSendNow={onSendNow} />
  if (m.k === 'product') return <ProductCardBubble m={m} />
  if (m.k === 'payment') return <PaymentCard m={m} onAction={onPay} />
  if ((m.k === 'in' || m.k === 'out') && t.channel === 'email' && !m.ch) return <EmailMessage m={m} t={t} onSplit={onSplit} />
  if (m.k === 'session') return <div className="ez-event inbox-session"><Merge strokeWidth={1.8} aria-hidden="true" /><span>{m.text}</span></div>
  if (m.k === 'sys') {
    const I = ICONS[m.icon] ?? CircleCheck
    return (
      <div className="ez-event inbox-event">
        <I strokeWidth={1.8} aria-hidden="true" /><span>{linkify(m.text)}</span>
        <span className="inbox-event-meta">· {m.vis === 'agent' ? 'Team only' : 'Customer sees this'} · <span className="ez-mono">{m.at}</span></span>
      </div>
    )
  }
  if (m.k === 'csat') {
    return (
      <div className="ez-event inbox-event">
        <span className="row" style={{ gap: 2 }} aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <Star key={n} strokeWidth={1.8} className={n <= m.score ? 'inbox-star on' : 'inbox-star'} />)}</span>
        <span>CSAT <span className="ez-mono">{m.score}/5</span>{m.text && ` · "${m.text}"`}</span>
      </div>
    )
  }
  if (m.k === 'slots') {
    return (
      <div className="ez-thread-card inbox-card">
        <div className="inbox-card-body">
          <div className="ez-row-title">Book a support call</div>
          <div className="ez-meta">30 min · native meeting</div>
          <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
            {['Thu 19 Nov · 11:00', 'Thu 19 Nov · 14:30', 'Fri 20 Nov · 10:00'].map((s) => <span key={s} className="vela-tag ez-mono">{s}</span>)}
          </div>
        </div>
        <div className="inbox-card-foot">Sent by {ME} · <span className="ez-mono">{m.at}</span> · waiting for {firstName(t.name)} to pick</div>
      </div>
    )
  }
  const inbound = m.k === 'in'
  return (
    <div className={cx('inbox-line', inbound ? 'in' : 'out')}>
      {inbound && <Avatar name={t.contact.avatarName} size={24} />}
      <div className={cx('ez-bubble', inbound ? 'ez-bubble--customer' : 'ez-bubble--agent')}>
        {m.k === 'bot' && <div className="inbox-bubble-label"><Bot strokeWidth={1.8} aria-hidden="true" />AI agent</div>}
        {m.template && <div className="inbox-bubble-label"><FileText strokeWidth={1.8} aria-hidden="true" />WhatsApp template · <span className="ez-mono">{m.template}</span></div>}
        {m.story && <StoryBlock story={m.story} name={t.name} />}
        {m.text && <div className="inbox-text">{m.text}</div>}
        {showOriginal && m.orig && <div className="inbox-orig">{m.orig}</div>}
        <div className="ez-bubble__meta">
          {!inbound && <>{m.k === 'bot' ? 'Answered from help center' : m.by}{m.ai ? ' · AI draft, reviewed' : ''} · </>}
          <span className="ez-mono">{m.at}</span>
          {m.lowConf && <span className="inbox-lowconf"> · Low translation confidence</span>}
          {m.ch && m.ch !== t.channel && <ViaChannel ch={m.ch} />}
        </div>
      </div>
      {inbound && onSplit && <MsgMenu onSplit={onSplit} />}
    </div>
  )
}

function CreateRequestModal({ open, onClose, t, onCreate }) {
  const lastIn = [...t.messages].reverse().find((m) => m.k === 'in')
  const [title, setTitle] = useState(t.snippet.replace(/\.$/, ''))
  const [card, setCard] = useState(true)
  const [priority, setPriority] = useState(t.tag === 'vip' ? 'Urgent' : 'Normal')
  const [board, setBoard] = useState(t.product === 'acme-crm' ? 'Web App' : 'Billing board')
  return (
    <Modal open={open} onClose={onClose} title="Create request from chat" width={540}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!title.trim()} onClick={() => onCreate({ title: title.trim(), card, board, priority })}>Create request</Button></>}>
      <div className="stack">
        <Alert icon={Sparkles}>Filled by AI from the conversation. Check before creating.</Alert>
        <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Description">
          <Textarea defaultValue={`${t.name}${t.contact.company ? ` (${t.contact.company})` : ''} reports: ${lastIn?.text ?? t.snippet}\n\nProduct: ${productById(t.product).name} · Plan: ${t.contact.crm?.plan ?? 'unknown'}`} />
        </Field>
        <div className="grid g2">
          <Field label="Priority"><Select options={['Urgent', 'High', 'Normal', 'Low']} value={priority} onChange={(e) => setPriority(e.target.value)} /></Field>
          <Field label="Requester"><Input value={t.contact.email ?? t.name} readOnly /></Field>
        </div>
        <div className="row between">
          <div><div className="ez-row-title">Also create a card</div><div className="ez-meta">Card moves update the request and the customer.</div></div>
          <Switch on={card} onChange={setCard} label="Also create a card" />
        </div>
        {card && <Field label="Board"><Select options={['Web App', 'Mobile App', 'Billing board']} value={board} onChange={(e) => setBoard(e.target.value)} /></Field>}
      </div>
    </Modal>
  )
}

function MergeModal({ open, onClose, t, threads = [], onMerge }) {
  const [q, setQ] = useState('')
  const [pick, setPick] = useState([])
  const others = threads.filter((x) => x.id !== t.id && (x.name + (x.contact.email || '')).toLowerCase().includes(q.toLowerCase()))
  const toggle = (id) => setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  return (
    <Modal open={open} onClose={onClose} title={`Merge into ${t.name}'s thread`} width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Merge} disabled={!pick.length} onClick={() => onMerge(pick)}>{pick.length > 1 ? 'Merge threads' : 'Merge thread'}</Button></>}>
      <div className="stack">
        <p className="ez-meta" style={{ whiteSpace: 'normal' }}>Selected threads move into this one in date order and continue in the latest session. Merges are final.</p>
        <Input icon={Search} placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search threads" />
        <div className="inbox-merge-list">
          {others.map((x) => (
            <button type="button" key={x.id} className="inbox-merge-row" aria-pressed={pick.includes(x.id)} onClick={() => toggle(x.id)}>
              <span className={cx('check', pick.includes(x.id) && 'on')} aria-hidden="true">{pick.includes(x.id) && <Check strokeWidth={3} />}</span>
              <Avatar name={x.contact.avatarName} size={24} />
              <span className="grow" style={{ minWidth: 0 }}><span className="ez-row-title" style={{ display: 'block' }}>{x.name}</span><span className="ez-meta" style={{ display: 'block' }}>{x.snippet}</span></span>
              <ProductTag id={x.product} short />
            </button>
          ))}
          {!others.length && <div className="ez-meta" style={{ padding: 12 }}>No threads found.</div>}
        </div>
      </div>
    </Modal>
  )
}

