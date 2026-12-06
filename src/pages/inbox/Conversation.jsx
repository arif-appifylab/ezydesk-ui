import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Mail, CalendarDays, Ticket, SquareKanban, ScanSearch, Sparkles, UserRound, Moon, Video, CircleCheck,
  Lock, Merge, Eye, Languages, Paperclip, Send, Clock, ChevronDown, Ellipsis, PanelRight, Ban, Bot,
  BookOpen, CalendarPlus, Slash, Star, UserPlus, X, Check, RotateCcw, Tag as TagIcon,
  Bell, BellOff, Split, ArrowLeft, Smile, Type, Copy, MousePointer2, ThumbsUp, Reply, Pencil, Trash2, ListPlus, MessageSquareQuote, AlarmClock, UsersRound, MailCheck, ShieldCheck, ShoppingBag, Megaphone, Package, FileText, Plus, CreditCard, Bug, Search,
} from 'lucide-react'
import { PaymentModal, PaymentCard, AdChip, newPayId, fmtMoney, gatewayById } from './payments'
import { Alert, Avatar, Button, Chip, Menu, MenuItem, MenuLabel, MenuSep, Modal, Field, Input, Textarea, Select, Switch, Tag, cx } from '../../components/ui'
import { PRODUCTS, TEAM } from '../../data/mock'
import { SLASH, BACKLOG_KINDS } from './data'
import { ChannelIcon, channelById, MAILBOX, MAILBOXES, FORMATTING, waRoute } from './threadChannels'
import {
  EmailMessage, StoryBlock, ProductCardBubble, ScheduledBubble, WaWindow, MsgMenu, ViaChannel,
  TemplateModal, ProductPickerModal,
} from './threadParts'
import {
  getDraft, saveDraft, toAttachment, Attachments, VoicePlayer, VoiceRecorder, MicIcon, Ticks, FormatBar, EmojiPopup, ListPopup,
  KbPickerModal, ArticleCard, BookingModal, SlotsCard, EmailConfirmModal, ScheduleModal, EditMessageModal, TaskModal,
} from './composerParts'
import { RichText, formatForChannel, applyFormat } from './richText'
import { savedRepliesStore } from '../../data/savedReplies'
import { useStore, toast } from '../settings/toast'
import { translationStore, fakeTranslate } from '../../data/translation'
import MagicBrowse from './MagicBrowse'
import { MeetingCard, RatingCard, durLabel } from './meetingParts'
import { isAssignable } from '../../designs/d4/status'
import { SHIFTS_TODAY } from '../team/data'
import { useAi, aiSourceLine, spendCredits, aiFeatureOn, OUT_OF_CREDITS, ADD_CREDITS_HREF } from '../../data/aiCredits'
import { addEvent as addCalEvent, bookMeeting, dayFields } from '../../data/calendarStore'
import { addCard, getBoard, getCard } from '../projects/store'
import { findContact } from '../../data/crm'
import { teamsStore } from '../settings/catalog'
import { productById, ProductTag, firstName } from './bits'
import { addRequest, patchRequest } from '../tickets/store'
import { CUSTOMERS } from '../../data/mock'
import { requestHref, cardLink, threadHref } from './links'
import { addTask } from '../../data/tasks'
import { CardModal, BugModal, TranscriptModal, DateTimeModal, ConfirmModal, whenLabel, bucketOf } from './headerParts'

const ICONS = { mail: Mail, calendar: CalendarDays, ticket: Ticket, card: SquareKanban, search: ScanSearch, sparkles: Sparkles, user: UserRound, moon: Moon, video: Video, check: CircleCheck, merge: Merge, ban: Ban, task: CircleCheck, tag: TagIcon, shop: ShoppingBag, split: Split, megaphone: Megaphone, clock: Clock, bell: Bell, pay: CreditCard, bug: Bug, browse: MousePointer2, star: Star }
const ME = 'Rafi Hasan'
const AGENTS = TEAM.filter((m) => m.team === 'Support' || m.role === 'Manager')
const SNOOZE = ['In 1 hour', 'Tomorrow 09:00', 'Thu 19 Nov', 'Until customer replies']
const CANNED = {
  '/refund-policy': 'Refunds for duplicate or incorrect charges go back to the original payment method within 5 to 10 business days.',
  '/hours': 'Our support team is online 24 hours on weekdays across three shifts. Weekend replies may take a few hours.',
}
const REMIND = ['In 1 hour', 'Today 15:00', 'Tomorrow 09:00']
const STATUS_LABEL = { open: 'Open', pending: 'Pending', snoozed: 'Snoozed', resolved: 'Resolved' }
const LATER = ['Today 13:00', 'Today 16:00', 'Tomorrow 09:00', 'Mon 23 Nov, 09:00']
let nextMid = 1
let nextBooking = 1
let nextMeeting = 1
// Day a message belongs to, for the dividers. Times without a date are today (the demo's 17 Nov).
const dayOf = (at) => (!at ? null : /^\d+ \w+,/.test(at) && !at.startsWith('17 Nov,') ? at.split(',')[0] : 'Today')
const dayLabel = (d) => (d === '16 Nov' ? 'Yesterday' : d)
const BOARD_ID = { 'Web App': 'web-app', 'Mobile App': 'mobile-app', 'Billing board': 'billing-board' }
/** A real card on the board (Work › Boards), in the named list when the board has it, else the first list. */
function newCard(board, column, title, t, requestId) {
  const id = BOARD_ID[board] ?? 'web-app'
  const list = getBoard(id)?.lists.find((l) => l.name === column && !l.archived)
  return addCard(id, list?.id, title, { description: `From the conversation with ${t.name}.`, contact: t.name, ...(requestId ? { ticket: `#${requestId}` } : {}) })
}
/** 'Thu 19 Nov · 10:15' → the day and start hour of a calendar event. */
function slotFields(slot = '') {
  const [d, time = '10:00'] = slot.split('·').map((x) => x.trim())
  const [h, m] = time.split(':').map(Number)
  const date = new Date(`${d.replace(/^\w+\s/, '')} 2026`)
  return { ...dayFields(Number.isNaN(date.getTime()) ? new Date(2026, 10, 18) : date), start: h + (m || 0) / 60 }
}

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

export default function Conversation({ t, view, backlogItem, update, addEvent, clearBacklog, merge, split, allThreads, sideOpen, onToggleSide, onBack, insert }) {
  // The draft (text, mode, files) is kept per conversation, so switching away and back keeps it.
  const [draft0] = useState(() => getDraft(t.id))
  const [mode, setMode] = useState(draft0.mode)
  const [text, setText] = useState(draft0.text)
  const [files, setFiles] = useState(draft0.files)
  useEffect(() => { saveDraft(t.id, { text, mode, files }) }, [t.id, text, mode, files])
  const [caret, setCaret] = useState(draft0.text.length)
  const [pop, setPop] = useState(null) // popup opened from a toolbar button: emoji | replies
  const [active, setActive] = useState(0)
  const [dismissed, setDismissed] = useState(null)
  const [rich, setRich] = useState(true)
  const [rec, setRec] = useState(false)
  const [quote, setQuote] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [mail, setMail] = useState(() => ({ from: (MAILBOXES[t.product] ?? [MAILBOX[t.product]])[0], cc: '', bcc: '', more: false, subject: `Re: ${(t.subject ?? '').replace(/^Re: /, '')}` }))
  const [editIdx, setEditIdx] = useState(null)
  const [delIdx, setDelIdx] = useState(null)
  const [schedIdx, setSchedIdx] = useState(null)
  const [taskTitle, setTaskTitle] = useState(null)
  const [origShown, setOrigShown] = useState({})
  const [replies] = useStore(savedRepliesStore)
  const [aiState] = useAi()
  const navigate = useNavigate()
  // Every AI writing action uses one workspace AI credit (or the workspace's own API key).
  const withAi = (fn) => () => {
    if (!aiFeatureOn('drafts')) return toast('AI drafts are turned off in AI agents › Connections')
    if (!spendCredits(1, 'Reply drafts and rewrites')) return toast(OUT_OF_CREDITS, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) })
    fn()
  }
  const [trSettings] = useStore(translationStore)
  const [translating, setTranslating] = useState({}) // message index → true while "translating"
  const [trReply, setTrReply] = useState(!!t.translateOn) // translate the reply before sending
  const threadRef = useRef(null)
  const fileRef = useRef(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [mergeOpen, setMergeOpen] = useState(false)
  const [schedOpen, setSchedOpen] = useState(false)
  const [tplOpen, setTplOpen] = useState(false)
  const [productOpen, setProductOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [dialog, setDialog] = useState(null) // card | bug | transcript | snooze | remind | block
  const endRef = useRef(null)
  const taRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [t.messages.length])
  // Chat box height: 2 lines to start, grows to 10, then scrolls.
  useLayoutEffect(() => {
    const el = taRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 238)}px`
  }, [text, mode, rec])
  // Copilot › Share puts the article in the chat box instead of sending it.
  useEffect(() => {
    if (!insert || insert.id !== t.id) return
    setMode('reply'); setText((x) => (x ? `${x}\n${insert.text}` : insert.text)); taRef.current?.focus()
  }, [insert?.n]) // eslint-disable-line react-hooks/exhaustive-deps

  const product = productById(t.product)
  const ch = channelById(t.channel)
  const isEmail = t.channel === 'email'
  const waClosed = t.channel === 'whatsapp' && t.wa && !t.wa.open
  const canShop = t.product === 'acme-store'
  const address = isEmail ? t.contact.email : t.contact.handle
  const sys = (icon, txt, vis = 'agent') => ({ k: 'sys', vis, icon, text: txt, at: 'Just now' })
  const boxes = MAILBOXES[t.product] ?? [MAILBOX[t.product]]
  // A reply goes out by email in an email conversation, or when a chat visitor is offline and has an email.
  const byEmail = isEmail || (t.channel === 'chat' && !t.online && !!t.contact.email)
  const formatting = FORMATTING[t.channel] ?? 'rich'
  const canVoice = !['email', 'sms'].includes(t.channel)

  // Typing shortcuts: / commands (at the start), @ people (switches to Note), ! saved replies.
  const trigger = (() => {
    if (pop || rec) return null
    if (text.startsWith('/') && !text.includes(' ')) return { kind: 'slash', query: text.toLowerCase(), start: 0 }
    const m = text.slice(0, caret).match(/(^|\s)([@!])([\w-]*)$/)
    return m ? { kind: m[2] === '@' ? 'mention' : 'reply', query: m[3].toLowerCase(), start: caret - m[3].length - 1 } : null
  })()
  const trigKey = trigger ? `${trigger.kind}:${trigger.start}` : null
  const replyItems = (q) => replies.filter((r) => (r.name + r.text).toLowerCase().includes(q)).map((r) => ({ key: r.id, title: `!${r.name}`, desc: r.text, mono: true, text: r.text }))
  const menu = pop === 'replies' ? { kind: 'reply', label: 'Saved replies', items: replyItems(''), empty: 'No saved replies yet. Add them in Settings.' }
    : !trigger || dismissed === trigKey ? null
      : trigger.kind === 'slash' ? { kind: 'slash', label: 'Commands', items: SLASH.filter((x) => x.cmd.startsWith(trigger.query)).map((x) => ({ key: x.cmd, title: x.cmd, desc: x.desc, mono: true })), empty: '' }
        : trigger.kind === 'mention' ? { kind: 'mention', label: 'Mention a teammate', items: TEAM.filter((p) => p.name !== ME && p.name.toLowerCase().includes(trigger.query)).map((p) => ({ key: p.name, title: p.name, desc: p.role, avatar: p.name, presence: p.status })), empty: 'No teammate found.' }
          : { kind: 'reply', label: 'Saved replies', items: replyItems(trigger.query), empty: 'No saved reply matches.' }
  const menuOpen = !!menu && (menu.items.length > 0 || menu.kind !== 'slash')
  useEffect(() => { setActive(0) }, [menu?.kind, trigger?.query])
  useEffect(() => { if (trigger?.kind === 'mention' && mode !== 'note') setMode('note') }, [trigger?.kind]) // eslint-disable-line react-hooks/exhaustive-deps

  // Selection to restore once React has written the new text (insert, format, pick from a popup).
  const pendingSel = useRef(null)
  const setSel = (start, end = start) => { pendingSel.current = [start, end]; setCaret(end) }
  useLayoutEffect(() => {
    const el = taRef.current
    if (!el || !pendingSel.current) return
    el.focus(); el.setSelectionRange(...pendingSel.current); pendingSel.current = null
  })
  const insertAtCaret = (str) => {
    const el = taRef.current
    const a = el?.selectionStart ?? text.length
    const b = el?.selectionEnd ?? text.length
    setText(text.slice(0, a) + str + text.slice(b)); setSel(a + str.length)
  }
  const replaceToken = (str) => { setText(text.slice(0, trigger.start) + str + text.slice(caret)); setSel(trigger.start + str.length) }
  const pickItem = (it) => {
    if (menu.kind === 'slash') return runSlash(it.key)
    if (menu.kind === 'mention') return replaceToken(`@${it.key} `)
    if (pop === 'replies') { setPop(null); return insertAtCaret(it.text) }
    replaceToken(it.text)
  }
  const format = (kind) => {
    const el = taRef.current
    const r = applyFormat(kind, text, el.selectionStart, el.selectionEnd)
    setText(r.text); setSel(r.start, r.end)
  }
  const addFiles = (list) => { const fs = [...list].map(toAttachment); if (fs.length) setFiles((cur) => [...cur, ...fs]) }

  const setMsg = (mid, patch) => update(t.id, (x) => ({ ...x, messages: x.messages.map((m) => (m.mid === mid ? { ...m, ...patch } : m)) }))
  // Sent → delivered → read. Read only when the customer is online to see it.
  const track = (mid) => {
    setTimeout(() => setMsg(mid, { status: 'delivered' }), 1200)
    if (t.online) setTimeout(() => setMsg(mid, { status: 'read' }), 4000)
  }
  const reopenIf = t.status === 'resolved' || t.status === 'snoozed' ? 'open' : t.status
  const canSend = !!text.trim() || files.length > 0

  const send = () => {
    if (!canSend) return
    const extra = { ...(files.length ? { files } : {}), ...(quote ? { quote } : {}) }
    if (mode === 'reply') {
      const body = formatForChannel(text.trim(), formatting)
      const mid = nextMid++
      const email = isEmail ? { from: mail.from, cc: mail.cc.trim() || undefined, bcc: mail.bcc.trim() || undefined, subject: mail.subject.trim() && mail.subject.trim() !== `Re: ${t.subject}` ? mail.subject.trim() : undefined } : {}
      const tr = t.lang && trReply && body ? { orig: fakeTranslate(body, t.lang), sentLang: t.lang } : {}
      addEvent(t.id, { k: 'out', by: ME, text: body, at: 'Just now', mid, status: 'sent', ...extra, ...email, ...tr }, { snippet: body || `Attachment: ${files[0].name}`, status: reopenIf, draft: null })
      clearBacklog(t.id); track(mid)
    } else {
      addEvent(t.id, { k: 'note', by: ME, text: text.trim(), at: 'Just now', ...extra })
    }
    setText(''); setFiles([]); setQuote(null); setDialog(null)
  }
  // Enter sends everywhere. A reply that goes out by email asks first, like Crisp.
  const trySend = () => { if (!canSend) return; if (mode === 'reply' && byEmail) setDialog('email'); else send() }

  const sendVoice = (secs) => {
    const mid = nextMid++
    addEvent(t.id, { k: 'out', by: ME, text: '', voice: { secs }, at: 'Just now', mid, status: 'sent' }, { snippet: 'Voice message', status: reopenIf })
    setRec(false); track(mid)
  }
  const sendArticle = (a) => {
    addEvent(t.id, { k: 'article', article: a, by: ME, at: 'Just now' }, { snippet: `Help article: ${a.title}`, status: reopenIf })
    setDialog(null)
  }
  // Booking slots: the card waits, then (demo) the customer picks the first slot a few seconds later.
  const setBooking = (id, fn, ev, patch) => update(t.id, (x) => {
    const hit = x.messages.find((m) => m.k === 'slots' && m.booking?.id === id)
    if (!hit) return x
    const next = fn(hit.booking)
    if (!next) return x
    const messages = x.messages.map((m) => (m === hit ? { ...m, booking: next } : m))
    return { ...x, ...(patch ? patch(x, next) : {}), messages: ev ? [...messages, ev(next)] : messages }
  })
  const sendBooking = (b) => {
    const id = `bk${nextBooking++}`
    addEvent(t.id, { k: 'slots', booking: { ...b, id }, by: ME, at: 'Just now' }, { snippet: `Booking link: ${b.type}`, status: reopenIf })
    setDialog(null)
    // The slot the customer picks becomes a real booking and calendar event (Work › Bookings and Calendar).
    let event = null
    setTimeout(() => setBooking(id, (bk) => {
      if (bk.state !== 'waiting') return null
      event ??= bookMeeting({ who: t.name, email: t.contact.email ?? '', type: bk.type, source: 'Chat · booking link', tag: t.tag ?? 'visitor', dur: (bk.len ?? 30) / 60, ...slotFields(bk.slots[0]) }).event.id
      return { ...bk, state: 'booked', booked: bk.slots[0], event }
    },
      (bk) => sys('calendar', `Call booked: ${bk.type} on ${bk.booked} · meeting link sent`, 'customer'),
      (x, bk) => ({ contact: { ...x.contact, linked: { ...x.contact.linked, meetings: [...x.contact.linked.meetings, { title: bk.type, when: bk.booked, event: bk.event }] } } })), 6000)
  }
  const cancelBooking = (id) => setBooking(id, (bk) => ({ ...bk, state: 'cancelled' }), (bk) => sys('calendar', `${bk.type} ${bk.booked ? 'booking' : 'booking link'} cancelled by ${ME}`, 'customer'))

  // Meeting. Start now: a card with Join that shows Live, then Ended with the duration.
  // Schedule: an invite card, and the meeting goes on the calendar.
  const setCard = (key, id, patch, ev) => update(t.id, (x) => ({ ...x, messages: [...x.messages.map((m) => (m[key]?.id === id ? { ...m, [key]: { ...m[key], ...patch } } : m)), ...(ev ? [ev] : [])] }))
  const startMeeting = () => {
    addEvent(t.id, { k: 'meeting', meeting: { id: `mt${nextMeeting++}`, state: 'live', startedAt: Date.now() }, by: ME, at: 'Just now' }, { snippet: 'Meeting started', status: reopenIf })
  }
  const endMeeting = (mt) => {
    const dur = Math.max(1, Math.round((Date.now() - mt.startedAt) / 1000))
    setCard('meeting', mt.id, { state: 'ended', dur }, sys('video', `Meeting ended by ${ME} · ${durLabel(dur)}`, 'customer'))
  }
  const scheduleMeeting = (value) => {
    const [date, time] = value.split('T')
    const [, mo, day] = date.split('-').map(Number)
    const [h, min] = time.split(':').map(Number)
    const when = whenLabel(value)
    const event = addCalEvent({ ...dayFields(new Date(2026, mo - 1, day)), start: h + min / 60, dur: 0.5, title: `Meeting · ${t.name}`, cal: 'me', kind: 'booked', type: 'Support call', where: 'native', with: [t.name], host: ME, contact: t.name, thread: t.id }).id
    update(t.id, (x) => ({
      ...x, snippet: `Meeting invite: ${when}`,
      messages: [...x.messages, { k: 'meeting', meeting: { id: `mt${nextMeeting++}`, state: 'scheduled', when, event }, by: ME, at: 'Just now' }],
      contact: { ...x.contact, linked: { ...x.contact.linked, meetings: [...x.contact.linked.meetings, { title: 'Meeting', when, event }] } },
    }))
    setDialog(null)
  }
  // Request feedback: a 1–5 rating card. (Demo) the customer answers a few seconds later.
  const requestFeedback = () => {
    const id = `rt${nextMeeting++}`
    addEvent(t.id, { k: 'rating', rating: { id, score: null }, by: ME, at: 'Just now' }, { snippet: 'Feedback requested' })
    setTimeout(() => update(t.id, (x) => ({
      ...x, csat: 5,
      messages: [...x.messages.map((m) => (m.rating?.id === id ? { ...m, rating: { ...m.rating, score: 5 } } : m)), { k: 'csat', score: 5, text: '' }],
    })), 5000)
  }
  const canBrowse = t.channel === 'chat' && t.online

  const sendLater = (when) => {
    if (!canSend) return
    addEvent(t.id, { k: 'scheduled', by: ME, text: formatForChannel(text.trim(), formatting), when, at: 'Just now', ...(files.length ? { files } : {}) })
    setText(''); setFiles([]); setQuote(null); setSchedOpen(false)
  }
  const cancelScheduled = (idx) => update(t.id, (x) => ({ ...x, messages: [...x.messages.filter((_, i) => i !== idx), sys('clock', `Scheduled message cancelled by ${ME}`)] }))
  const sendScheduledNow = (idx) => update(t.id, (x) => {
    const m = x.messages[idx]
    return { ...x, snippet: m.text, messages: [...x.messages.filter((_, i) => i !== idx), { k: 'out', by: m.by, text: m.text, files: m.files, at: 'Just now' }] }
  })
  const editScheduled = (when, body) => { update(t.id, (x) => ({ ...x, messages: x.messages.map((m, i) => (i === schedIdx ? { ...m, when, text: body } : m)) })); setSchedIdx(null) }

  // Edit and delete, for the operator's own messages and notes.
  const saveEdit = (body) => { update(t.id, (x) => ({ ...x, messages: x.messages.map((m, i) => (i === editIdx ? { ...m, text: body, edited: true } : m)) })); setEditIdx(null) }
  const deleteMsg = () => { update(t.id, (x) => ({ ...x, messages: x.messages.filter((_, i) => i !== delIdx) })); setDelIdx(null) }
  const taskSaved = (res) => { addEvent(t.id, sys('task', `Task added to My work: ${res.task.title}`)); setTaskTitle(null) }
  const actionsFor = (m, i) => {
    const mine = m.by === ME && (m.k === 'out' || m.k === 'note') && !m.voice
    return [
      m.text && { icon: Copy, label: 'Copy', onClick: () => navigator.clipboard?.writeText(m.text) },
      m.k !== 'note' && m.text && { icon: Reply, label: 'Quote reply', onClick: () => { setQuote({ who: m.k === 'in' ? t.name : m.by ?? 'AI agent', text: m.text.replace(/\s+/g, ' ').slice(0, 140) }); setMode('reply'); taRef.current?.focus() } },
      m.text && { icon: ListPlus, label: 'Create task', onClick: () => setTaskTitle(m.text.replace(/\s+/g, ' ').slice(0, 80)) },
      m.orig && m.k === 'in' && !m.tr && { icon: Languages, label: 'Translate', onClick: () => markTranslated([i]) },
      m.orig && (m.tr || m.k !== 'in') && { icon: Languages, label: origShown[i] ? 'Hide original' : 'Show original', onClick: () => toggleOrig(i) },
      m.k === 'in' && { icon: Split, label: 'Split into new conversation', onClick: () => split(t.id, i) },
      mine && { icon: Pencil, label: 'Edit', sep: true, onClick: () => setEditIdx(i) },
      mine && { icon: Trash2, label: 'Delete', danger: true, onClick: () => setDelIdx(i) },
    ]
  }
  // Translation, like Crisp: a message is translated when it comes on screen (more as you scroll up),
  // never the whole thread in one go unless "Translate all" is used.
  const markTranslated = (idxs) => {
    const todo = idxs.filter((i) => t.messages[i]?.orig && !t.messages[i].tr)
    if (!todo.length) return
    setTranslating((x) => ({ ...x, ...Object.fromEntries(todo.map((i) => [i, true])) }))
    setTimeout(() => {
      update(t.id, (x) => ({ ...x, messages: x.messages.map((m, i) => (todo.includes(i) && m.orig ? { ...m, tr: true } : m)) }))
      setTranslating((x) => { const n = { ...x }; todo.forEach((i) => delete n[i]); return n })
    }, 600)
  }
  const translateAll = () => markTranslated(t.messages.map((m, i) => (m.k === 'in' && m.orig ? i : -1)).filter((i) => i >= 0))
  const waitingTr = t.messages.filter((m) => m.k === 'in' && m.orig && !m.tr).length
  useEffect(() => {
    const root = threadRef.current
    if (!t.translateOn || !root || !waitingTr) return
    const seen = new IntersectionObserver((entries) => {
      const idxs = entries.filter((e) => e.isIntersecting).map((e) => Number(e.target.dataset.tr))
      if (idxs.length) markTranslated(idxs)
    }, { root, threshold: 0.4 })
    root.querySelectorAll('[data-tr]').forEach((el) => seen.observe(el))
    return () => seen.disconnect()
  }, [t.translateOn, waitingTr, t.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const toggleOrig = (i) => setOrigShown((o) => ({ ...o, [i]: !o[i] }))

  // Delivered once sent; read when the customer has answered since.
  const statusOf = (m, i) => (m.k !== 'out' || !m.by ? null : m.status ?? (t.messages.slice(i + 1).some((x) => x.k === 'in') ? 'read' : 'delivered'))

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

  const toggleFollow = () => addEvent(t.id, sys('bell', t.following ? `${ME} stopped following` : `${ME} is following · notified on every new message`), { following: !t.following })

  const runSlash = (cmd) => {
    setText('')
    if (cmd === '/create-ticket') return setCreateOpen(true)
    if (cmd === '/payment') return setPayOpen(true)
    if (cmd === '/book-call') return setDialog('booking')
    if (cmd === '/meet') return startMeeting()
    if (cmd === '/create-task') return setTaskTitle(`Follow up with ${t.name}`)
    if (cmd === '/kb') return setDialog('kb')
    if (CANNED[cmd]) setText(CANNED[cmd])
    taRef.current?.focus()
  }

  const onKey = (e) => {
    if (menuOpen && menu.items.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); return setActive((i) => (i + 1) % menu.items.length) }
      if (e.key === 'ArrowUp') { e.preventDefault(); return setActive((i) => (i - 1 + menu.items.length) % menu.items.length) }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); return pickItem(menu.items[Math.min(active, menu.items.length - 1)]) }
    }
    if (e.key === 'Escape' && (menuOpen || pop)) { e.stopPropagation(); setPop(null); return setDismissed(trigKey) }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); trySend() }
  }

  // Round robin: the on-shift teammate with the fewest open conversations who can take work now
  // (Away, In a meeting and Do not disturb are skipped when the status rule says so).
  const assign = (name) => {
    if (name) return addEvent(t.id, sys('user', `Assigned to ${name} by ${ME}`), { assignee: name })
    const onShift = (SHIFTS_TODAY.find((s) => s.state === 'active')?.members ?? []).filter((m) => m.clock).map((m) => m.name)
    const open = (n) => allThreads.filter((x) => (x.status === 'open' || x.status === 'pending') && x.assignee === n).length
    const pick = AGENTS.map((m) => m.name).filter((n) => onShift.includes(n) && isAssignable(n)).sort((a, b) => open(a) - open(b))[0]
    if (!pick) return addEvent(t.id, sys('user', `Round robin found nobody available on shift · left for the team to claim`), { assignee: null })
    addEvent(t.id, sys('user', `Assigned by round robin to ${pick} (on shift, ${open(pick)} open)`), { assignee: pick })
  }
  const snooze = (until) => addEvent(t.id, sys('moon', `Snoozed until ${until.replace('Until customer replies', 'the customer replies')}`), { status: 'snoozed', snoozedUntil: until })
  const assignTeam = (team) => addEvent(t.id, sys('user', `Assigned to the ${team} team by ${ME}`), { assignee: null, team })
  const resolve = (survey = true) => addEvent(t.id, sys('check', `Conversation resolved by ${ME}${survey ? ' · CSAT survey sent' : ' · no survey sent'}`, survey ? 'customer' : 'agent'), { status: 'resolved' })
  const reopen = () => addEvent(t.id, sys('user', `Reopened by ${ME}`), { status: 'open' })
  const setStatus = (st) => {
    if (st === t.status) return
    if (st === 'resolved') return resolve()
    if (st === 'open') return reopen()
    addEvent(t.id, sys('clock', `Marked as pending by ${ME} · waiting on the customer`), { status: 'pending' })
  }
  // A reminder is a task with a reminder time, linked to this conversation (My work).
  const remind = (when, bucket = when.startsWith('Tomorrow') ? 'upcoming' : 'today') => {
    const label = when === 'In 1 hour' ? 'Today 11:40' : when
    addTask({
      title: `Follow up with ${t.name}`, type: 'comment', bucket, due: label.replace(/^Today /, ''), remind: label,
      source: `Conversation · ${t.name} · ${product.name}`, href: threadHref(t), linkLabel: `${t.name} · ${t.snippet}`.slice(0, 90),
    })
    addEvent(t.id, sys('bell', `Reminder set for ${label} by ${ME} · task added to My work`))
    setDialog(null)
  }
  const sendTranscript = (email) => {
    addEvent(t.id, sys('mail', `Transcript emailed to ${email} by ${ME}`, 'customer'))
    setDialog(null)
  }
  const who = t.channel === 'chat' ? 'Visitor' : 'Contact'
  const setBlocked = (on) => { addEvent(t.id, sys('ban', `${who} ${on ? 'blocked' : 'unblocked'} by ${ME}`), { blocked: on }); setDialog(null) }
  const createCard = (f) => {
    const id = newCard(f.board, f.column, f.title, t)
    update(t.id, (x) => ({
      ...x,
      messages: [...x.messages, sys('card', `Card ${id} added to ${f.board} · ${f.column}`)],
      contact: { ...x.contact, linked: { ...x.contact.linked, cards: [...x.contact.linked.cards, { id, title: f.title, status: f.column }] } },
    }))
    setDialog(null)
  }
  const reportBug = (f) => {
    addEvent(t.id, sys('bug', `Bug reported with Skreno by ${ME}: ${f.title} · ${f.severity}${f.rec ? ' · screen recording attached' : ''}`))
    setDialog(null)
  }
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
    })
    const req = `#${r.id}`
    const card = f.card ? newCard(f.board, 'Triage', f.title, t, r.id) : null
    if (card) patchRequest(r.id, { card: { id: card, column: getCard(card)?.status ?? 'Triage', board: f.board } })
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
      {/* header: one row (name, status, product, channel, then actions) */}
      <div className="inbox-conv-head">
        <Button size="sm" variant="ghost" iconOnly icon={ArrowLeft} aria-label="Back to conversations" className="inbox-back" onClick={onBack} />
        <div className="inbox-conv-id">
          <h2 className="ez-section-title truncate">{t.name}</h2>
          <Menu width={200} trigger={
            <button type="button" className={cx('inbox-status', `is-${t.status}`)} aria-label={`Status: ${STATUS_LABEL[t.status]}. Change`}>
              {STATUS_LABEL[t.status]}<ChevronDown size={12} strokeWidth={1.8} aria-hidden="true" />
            </button>
          }>
            <MenuLabel>Status</MenuLabel>
            {['open', 'pending', 'resolved'].map((st) => (
              <MenuItem key={st} onClick={() => setStatus(st)} right={t.status === st ? <Check size={14} strokeWidth={1.8} /> : null}>{STATUS_LABEL[st]}</MenuItem>
            ))}
          </Menu>
          {t.blocked && <Chip tone="bad">Blocked</Chip>}
          <span className="inbox-cq-mid"><Menu width={220} trigger={<button type="button" className="inbox-prod-btn" aria-label={`Product: ${product.name}. Move thread`}><ProductTag id={t.product} short /><ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" /></button>}>
            <MenuLabel>Move thread to product</MenuLabel>
            {PRODUCTS.map((p) => (
              <MenuItem key={p.id} onClick={() => setProduct(p.id)} right={p.id === t.product ? <Check size={14} strokeWidth={1.8} /> : null}>
                <ProductTag id={p.id} />
              </MenuItem>
            ))}
          </Menu></span>
          <span className="inbox-conv-ch inbox-cq-mid" title={[ch.label, waRoute(t), address && t.channel !== 'chat' ? address : null, t.contact.country].filter(Boolean).join(' · ')}>
            <ChannelIcon id={t.channel} boxed={false} size={14} />
            <span className="truncate inbox-cq-wide">{ch.label}{waRoute(t) ? ` · ${waRoute(t)}` : ''}{address && t.channel !== 'chat' ? ` · ${address}` : ''}</span>
          </span>
          {t.ad && <span className="inbox-cq-wide"><AdChip ad={t.ad} /></span>}
          {t.viewing && <span className="inbox-collide"><Eye size={14} strokeWidth={1.8} aria-hidden="true" />{t.viewing.split(' ')[0]} is viewing</span>}
          {t.replying && <span className="inbox-collide"><span className="inbox-dots" aria-hidden="true"><i /><i /><i /></span>{t.replying.split(' ')[0]} is replying…</span>}
        </div>
        <div className="inbox-conv-actions">
          <Menu align="right" width={240} trigger={
            <Button size="sm" className="inbox-assign" aria-label={t.assignee ? `Assigned to ${t.assignee}. Reassign` : t.team ? `Assigned to the ${t.team} team. Reassign` : 'Assign'}>
              {t.assignee ? <Avatar name={t.assignee} size={20} /> : t.team ? <UsersRound strokeWidth={1.8} aria-hidden="true" /> : <UserPlus strokeWidth={1.8} aria-hidden="true" />}
              <span className="inbox-cq-wide">{t.assignee ? t.assignee.split(' ')[0] : t.team ?? 'Assign'}</span>
            </Button>
          }>
            <MenuLabel>Assign to</MenuLabel>
            {AGENTS.map((m) => (
              <MenuItem key={m.name} onClick={() => assign(m.name)} right={<span className="ez-meta">{m.shift}</span>}>
                <span className="row"><Avatar name={m.name} size={24} presence={m.status} />{m.name}</span>
              </MenuItem>
            ))}
            <MenuSep />
            <MenuLabel>Teams</MenuLabel>
            {teamsStore.get().map((g) => (
              <MenuItem key={g.id} icon={UsersRound} onClick={() => assignTeam(g.name)} right={!t.assignee && t.team === g.name ? <Check size={14} strokeWidth={1.8} /> : null}>{g.name}</MenuItem>
            ))}
            <MenuSep />
            <MenuItem icon={RotateCcw} onClick={() => assign(null)}>Round-robin (on shift)</MenuItem>
          </Menu>
          <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={Video} aria-label="Meeting" />}>
            <MenuLabel>Meeting</MenuLabel>
            <MenuItem icon={Video} onClick={startMeeting}>Start now</MenuItem>
            <MenuItem icon={CalendarDays} onClick={() => setDialog('meeting')}>Schedule</MenuItem>
          </Menu>
          <Menu align="right" width={220} trigger={<Button size="sm" variant="ghost" iconOnly icon={AlarmClock} aria-label="Remind me" />}>
            <MenuLabel>Remind me</MenuLabel>
            {REMIND.map((w) => <MenuItem key={w} onClick={() => remind(w)}>{w}</MenuItem>)}
            <MenuSep />
            <MenuItem icon={CalendarDays} onClick={() => setDialog('remind')}>Pick date and time</MenuItem>
          </Menu>
          {t.status !== 'resolved' && (
            <Menu align="right" width={220} trigger={<Button size="sm" variant="ghost" iconOnly icon={Moon} aria-label="Snooze" />}>
              <MenuLabel>Snooze until</MenuLabel>
              {SNOOZE.map((w) => <MenuItem key={w} onClick={() => snooze(w)}>{w}</MenuItem>)}
              <MenuSep />
              <MenuItem icon={CalendarDays} onClick={() => setDialog('snooze')}>Pick date and time</MenuItem>
            </Menu>
          )}
          <Menu align="right" width={240} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label="More actions" />}>
            <MenuItem icon={Ticket} onClick={() => setCreateOpen(true)}>Create request</MenuItem>
            <MenuItem icon={SquareKanban} onClick={() => setDialog('card')}>Create card in Stafflog</MenuItem>
            <MenuItem icon={Bug} onClick={() => setDialog('bug')}>Report bug with Skreno</MenuItem>
            <MenuSep />
            <MenuItem icon={CalendarPlus} onClick={() => setDialog('booking')}>Send booking slots</MenuItem>
            <MenuItem icon={ThumbsUp} onClick={requestFeedback}>Request feedback</MenuItem>
            {t.channel === 'chat' && <MenuItem icon={MousePointer2} disabled={!canBrowse} title={canBrowse ? undefined : 'The visitor is not on the site right now'} onClick={() => setDialog('browse')}>Magic browse</MenuItem>}
            <MenuItem icon={Merge} onClick={() => setMergeOpen(true)}>Merge threads</MenuItem>
            <MenuItem icon={t.following ? BellOff : Bell} onClick={toggleFollow}>{t.following ? 'Unfollow' : 'Follow'}</MenuItem>
            <MenuItem icon={Mail} onClick={() => { update(t.id, (x) => ({ ...x, unread: true })); onBack?.() }}>Mark as unread</MenuItem>
            <MenuItem icon={MailCheck} onClick={() => (t.contact.email ? sendTranscript(t.contact.email) : setDialog('transcript'))}>Send transcript</MenuItem>
            {t.lang && <MenuItem icon={Languages} onClick={() => update(t.id, (x) => ({ ...x, translateOn: !x.translateOn }))} right={t.translateOn ? <Check size={14} strokeWidth={1.8} /> : null}>Translate as I read</MenuItem>}
            {t.lang && waitingTr > 0 && <MenuItem icon={Languages} onClick={translateAll}>Translate all</MenuItem>}
            <MenuSep />
            {t.blocked
              ? <MenuItem icon={ShieldCheck} onClick={() => setBlocked(false)}>Unblock {who.toLowerCase()}</MenuItem>
              : <MenuItem icon={Ban} danger onClick={() => setDialog('block')}>Block {who.toLowerCase()}</MenuItem>}
          </Menu>
          {t.status === 'resolved'
            ? <Button size="sm" onClick={reopen}>Reopen</Button>
            : (
              <span className="inbox-split">
                <Button size="sm" variant="primary" icon={CircleCheck} onClick={() => resolve()}>Resolve</Button>
                <Menu align="right" width={240} trigger={<Button size="sm" variant="primary" iconOnly icon={ChevronDown} aria-label="Resolve options" />}>
                  <MenuItem icon={Star} onClick={() => resolve()}>Resolve</MenuItem>
                  <MenuItem icon={CircleCheck} onClick={() => resolve(false)}>Resolve without survey</MenuItem>
                </Menu>
              </span>
            )}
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
            <Button size="sm" variant="ghost" onClick={() => setCreateOpen(true)}>Create request</Button>
            <Button size="sm" variant="ghost" onClick={() => setDialog('card')}>Create card</Button>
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
      {t.blocked && (
        <div className="inbox-strip"><Ban size={14} strokeWidth={1.8} aria-hidden="true" />Blocked. {firstName(t.name).replace(/^t/, 'T')} cannot send new messages.<button type="button" className="inbox-link" onClick={() => setBlocked(false)}>Unblock</button></div>
      )}
      {t.status === 'snoozed' && (
        <div className="inbox-strip"><Moon size={14} strokeWidth={1.8} aria-hidden="true" />Snoozed until <span className="ez-mono">{t.snoozedUntil}</span><button type="button" className="inbox-link" onClick={() => addEvent(t.id, sys('user', `Unsnoozed by ${ME}`), { status: 'open' })}>Unsnooze</button></div>
      )}

      {/* messages, with a divider when the day changes */}
      <div className="ez-thread inbox-msgs" ref={threadRef}>
        {isEmail && t.subject && <h3 className="inbox-mail-subject">{t.subject}</h3>}
        {(() => {
          let last = null
          return groupNotes(t.messages).map((g) => {
            const day = dayOf((g.notes ? g.notes[0].m : g.m).at)
            const divider = day && day !== last ? <div className="ez-event inbox-session inbox-day"><span>{dayLabel(day)}</span></div> : null
            if (day) last = day
            return (
              <Fragment key={g.i}>
                {divider}
                {g.notes
                  ? <NoteGroup notes={g.notes} actionsFor={actionsFor} />
                  : (
                    <Message m={g.m} t={t} i={g.i} showOriginal={!!origShown[g.i]} onToggleOrig={() => toggleOrig(g.i)} translating={!!translating[g.i]} onTranslate={() => markTranslated([g.i])} readLang={trSettings.lang} onPay={payAction} status={statusOf(g.m, g.i)} actions={actionsFor(g.m, g.i)}
                      onCancel={() => cancelScheduled(g.i)} onSendNow={() => sendScheduledNow(g.i)} onEdit={() => setSchedIdx(g.i)} onCancelBooking={cancelBooking} onEndMeeting={endMeeting} />
                  )}
              </Fragment>
            )
          })
        })()}
        {t.typing && t.online && (
          <div className="inbox-typing"><span className="inbox-dots"><i /><i /><i /></span>{firstName(t.name)} is typing: <em>{t.typing}</em></div>
        )}
        <div ref={endRef} />
      </div>

      {/* composer */}
      <div className="inbox-composer-wrap">
        {pop === 'emoji' && <EmojiPopup onPick={insertAtCaret} />}
        {menuOpen && <ListPopup label={menu.label} items={menu.items} active={active} onPick={pickItem} empty={menu.empty} />}
        <div className={cx('ez-composer', mode === 'note' && 'ez-composer--note', dragging && 'inbox-dropping')}
          onDragOver={(e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); setDragging(true) } }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) }}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}>
          {t.draft && mode === 'reply' && !backlogItem && (
            <div className="ez-ai-suggestion">
              <Sparkles size={16} strokeWidth={1.8} className="inbox-acc" aria-hidden="true" />
              <div className="grow">
                <div className="ez-ai-suggestion__label">Suggested reply</div>
                <p className="inbox-ai-text">{t.draft}</p>
                <div className="row" style={{ gap: 6, marginTop: 8 }}>
                  <Button size="sm" onClick={() => { setText(t.draft); update(t.id, (x) => ({ ...x, draft: null })); taRef.current?.focus() }}>Use draft</Button>
                  <Menu width={180} trigger={<Button size="sm" variant="ghost">Rewrite</Button>}>
                    <MenuItem onClick={withAi(() => update(t.id, (x) => ({ ...x, draft: x.draft.replace(/^Yes, /, 'Good news: ') })))}>Friendlier</MenuItem>
                    <MenuItem onClick={withAi(() => update(t.id, (x) => ({ ...x, draft: x.draft.split('. ')[0] + '.' })))}>Shorter</MenuItem>
                    <MenuItem onClick={withAi(() => update(t.id, (x) => ({ ...x, draft: x.draft.replace('I can', 'We can') })))}>More formal</MenuItem>
                    <div className="ez-meta inbox-ai-source">{aiSourceLine(aiState)}</div>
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
            <div className="inbox-mailf">
              <div className="inbox-mailf-row">
                <label className="muted" htmlFor="mail-from">From</label>
                {boxes.length > 1
                  ? <select id="mail-from" className="inbox-mailf-input inbox-mailf-select" value={mail.from} onChange={(e) => setMail({ ...mail, from: e.target.value })}>{boxes.map((b) => <option key={b}>{b}</option>)}</select>
                  : <span id="mail-from">{boxes[0]}</span>}
                <span className="muted">To</span><span className="truncate">{t.contact.email}</span>
                {!mail.more && <button type="button" className="inbox-link" onClick={() => setMail({ ...mail, more: true })}>Cc Bcc</button>}
              </div>
              {mail.more && (
                <div className="inbox-mailf-row">
                  <label className="muted" htmlFor="mail-cc">Cc</label>
                  <input id="mail-cc" className="inbox-mailf-input grow" value={mail.cc} onChange={(e) => setMail({ ...mail, cc: e.target.value })} placeholder="name@company.com" />
                  <label className="muted" htmlFor="mail-bcc">Bcc</label>
                  <input id="mail-bcc" className="inbox-mailf-input grow" value={mail.bcc} onChange={(e) => setMail({ ...mail, bcc: e.target.value })} placeholder="name@company.com" />
                </div>
              )}
              <div className="inbox-mailf-row">
                <label className="muted" htmlFor="mail-subject">Subject</label>
                <input id="mail-subject" className="inbox-mailf-input grow" value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} />
              </div>
            </div>
          )}
          {quote && (
            <div className="inbox-quote-chip">
              <Reply size={14} strokeWidth={1.8} aria-hidden="true" />
              <span className="truncate grow"><b>{quote.who}:</b> {quote.text}</span>
              <button type="button" className="vela-tag__close" aria-label="Remove quote" onClick={() => setQuote(null)}><X strokeWidth={1.8} aria-hidden="true" /></button>
            </div>
          )}
          {mode === 'reply' && waClosed ? (
            <div className="inbox-wa-closed">
              <p>The 24-hour window closed at <span className="ez-mono">{t.wa.closedAt}</span>. WhatsApp only allows approved templates until {firstName(t.name)} replies.</p>
              <Button size="sm" variant="primary" icon={FileText} onClick={() => setTplOpen(true)}>Choose template</Button>
            </div>
          ) : rec ? <VoiceRecorder onSend={sendVoice} onClose={() => setRec(false)} /> : (
            <>
              {rich && <FormatBar onFormat={format} hint={mode === 'note' ? null : formatting === 'convert' ? `Converted to ${ch.label} formatting when sent` : formatting === 'strip' ? `${ch.label} shows plain text. Formatting is removed when sent.` : null} />}
              <textarea ref={taRef} className="ez-composer__input inbox-ta" rows={2} value={text} onKeyDown={onKey}
                onChange={(e) => { setText(e.target.value); setCaret(e.target.selectionStart); setDismissed(null) }}
                onSelect={(e) => setCaret(e.target.selectionStart)}
                onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files) } }}
                aria-label={mode === 'note' ? 'Internal note' : 'Reply'}
                placeholder={mode === 'note' ? 'Note for the team. Use @ to mention someone.' : isEmail ? `Reply to ${firstName(t.name)} by email. ! for saved replies` : 'Reply. Type / for commands, ! for saved replies, @ for a note'} />
            </>
          )}
          {mode === 'reply' && t.lang && trReply && text.trim() && !rec && !waClosed && (
            <div className="inbox-tr-preview"><Languages size={14} strokeWidth={1.8} aria-hidden="true" /><span className="truncate"><span className="muted">Sends in {t.lang}:</span> {fakeTranslate(text.trim(), t.lang).replace(/\s+/g, ' ')}</span></div>
          )}
          {files.length > 0 && <div className="inbox-composer-files"><Attachments files={files} onRemove={(i) => setFiles((fs) => fs.filter((_, j) => j !== i))} /></div>}
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
          {!(mode === 'reply' && waClosed) && !rec && <div className="ez-composer__tools">
            <Button size="sm" variant="ghost" iconOnly icon={Paperclip} aria-label="Attach file" title="Attach file. You can also drop or paste files" onClick={() => fileRef.current?.click()} />
            <Button size="sm" variant="ghost" iconOnly icon={Smile} aria-label="Emoji" aria-pressed={pop === 'emoji'} onMouseDown={(e) => e.preventDefault()} onClick={() => setPop(pop === 'emoji' ? null : 'emoji')} />
            <Button size="sm" variant="ghost" iconOnly icon={Type} aria-label={rich ? 'Hide formatting' : 'Show formatting'} aria-pressed={rich} className={rich ? 'inbox-on' : ''} onClick={() => setRich((r) => !r)} />
            <Button size="sm" variant="ghost" iconOnly icon={MessageSquareQuote} aria-label="Saved replies" aria-pressed={pop === 'replies'} onMouseDown={(e) => e.preventDefault()} onClick={() => setPop(pop === 'replies' ? null : 'replies')} />
            {mode === 'reply' && <Button size="sm" variant="ghost" iconOnly icon={BookOpen} aria-label="Share help article" onClick={() => setDialog('kb')} />}
            {mode === 'reply' && <Button size="sm" variant="ghost" iconOnly icon={CalendarPlus} aria-label="Send booking link" onClick={() => setDialog('booking')} />}
            {mode === 'reply' && <Button size="sm" variant="ghost" iconOnly icon={CreditCard} aria-label="Send payment link" onClick={() => setPayOpen(true)} />}
            {canShop && mode === 'reply' && <Button size="sm" variant="ghost" iconOnly icon={Package} aria-label="Send product card" onClick={() => setProductOpen(true)} />}
            {t.channel === 'whatsapp' && mode === 'reply' && <Button size="sm" variant="ghost" iconOnly icon={FileText} aria-label="WhatsApp templates" onClick={() => setTplOpen(true)} />}
            {mode === 'reply' && t.lang && <Button size="sm" variant="ghost" iconOnly icon={Languages} aria-label={trReply ? `Translating replies to ${t.lang}. Turn off` : `Translate replies to ${t.lang}`} aria-pressed={trReply} className={trReply ? 'inbox-on' : ''} onClick={() => setTrReply((v) => !v)} />}
            {mode === 'reply' && canVoice && <Button size="sm" variant="ghost" iconOnly icon={MicIcon} aria-label="Record voice message" onClick={() => { setPop(null); setRec(true) }} />}
            <Menu width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={Sparkles} aria-label="AI writing tools" />}>
              <MenuLabel>AI</MenuLabel>
              <MenuItem disabled={!text.trim()} onClick={withAi(() => setText((s) => (s ? s.replace(/^./, (c) => c.toUpperCase()).replace(/\s+/g, ' ').trim() : s)))}>Fix grammar</MenuItem>
              <MenuItem disabled={!text.trim()} onClick={withAi(() => setText((s) => (s ? `Thanks for your patience. ${s}` : s)))}>Make friendlier</MenuItem>
              <MenuItem disabled={!text.trim()} onClick={withAi(() => setText((s) => (s ? s.split('. ')[0].replace(/\.?$/, '.') : s)))}>Make shorter</MenuItem>
              <MenuItem onClick={withAi(() => update(t.id, (x) => ({ ...x, draft: x.draft ?? `Hi ${firstName(x.name)}, thanks for your message. ${x.snippet.endsWith('?') ? 'Let me answer that for you.' : 'I am looking into this now.'}` })))}>Draft a reply</MenuItem>
              <MenuSep />
              <div className="ez-meta inbox-ai-source">{aiSourceLine(aiState)}</div>
            </Menu>
            <span className="grow" />
            {t.channel === 'sms' && mode === 'reply' && <span className="ez-meta ez-mono">{text.length}/160{text.length > 160 ? ` · ${Math.ceil(text.length / 153)} parts` : ''}</span>}
            <span className="ez-meta inbox-hide-sm inbox-enter"><kbd>Enter</kbd> to send</span>
            {mode === 'reply' ? (
              <span className="inbox-split">
                <Button size="sm" variant="primary" icon={Send} onClick={trySend} disabled={!canSend}>Send</Button>
                <Menu align="right" width={240} trigger={<Button size="sm" variant="primary" iconOnly icon={ChevronDown} aria-label="Send later" disabled={!canSend} />}>
                  <MenuLabel>Send later · their time <span className="ez-mono">{t.contact.localTime}</span></MenuLabel>
                  {LATER.map((w) => <MenuItem key={w} icon={Clock} onClick={() => sendLater(w)}>{w}</MenuItem>)}
                  <MenuSep />
                  <MenuItem icon={CalendarDays} onClick={() => setSchedOpen(true)}>Pick date and time</MenuItem>
                </Menu>
              </span>
            ) : <Button size="sm" variant="primary" icon={Lock} onClick={send} disabled={!canSend}>Add note</Button>}
          </div>}
        </div>
      </div>

      <CreateRequestModal open={createOpen} onClose={() => setCreateOpen(false)} t={t} onCreate={createRequest} />
      {tplOpen && <TemplateModal open onClose={() => setTplOpen(false)} t={t} onSend={sendTemplate} />}
      <ProductPickerModal open={productOpen} onClose={() => setProductOpen(false)} onPick={sendProduct} />
      {payOpen && <PaymentModal open onClose={() => setPayOpen(false)} t={t} onSend={sendPayment} />}
      {schedOpen && <ScheduleModal open onClose={() => setSchedOpen(false)} t={t} onPick={sendLater} />}
      {schedIdx != null && <ScheduleModal open onClose={() => setSchedIdx(null)} t={t} editing={t.messages[schedIdx]} onPick={editScheduled} />}
      {dialog === 'meeting' && <DateTimeModal open onClose={() => setDialog(null)} title="Schedule meeting" action="Send invite" onPick={scheduleMeeting} />}
      <MagicBrowse open={dialog === 'browse'} onClose={() => setDialog(null)} name={t.name} site={product.name.toLowerCase().replace(/\s+/g, '') + '.com'} page={t.contact.visitor.pages[0] ?? '/'}
        onStart={() => addEvent(t.id, sys('browse', `Magic browse started by ${ME} · ${firstName(t.name)} accepted`, 'customer'))}
        onEnd={(d) => addEvent(t.id, sys('browse', `Magic browse ended by ${ME} · ${d}`, 'customer'))} />
      {dialog === 'kb' && <KbPickerModal open onClose={() => setDialog(null)} t={t} onSend={sendArticle} />}
      {dialog === 'booking' && <BookingModal open onClose={() => setDialog(null)} t={t} onSend={sendBooking} />}
      <EmailConfirmModal open={dialog === 'email'} onClose={() => setDialog(null)} to={t.contact.email} cc={isEmail ? mail.cc.trim() : ''} from={isEmail ? mail.from : MAILBOX[t.product]}
        subject={isEmail ? mail.subject : `New message from ${product.name} support`} onSend={send} />
      {editIdx != null && <EditMessageModal open onClose={() => setEditIdx(null)} m={t.messages[editIdx]} onSave={saveEdit} />}
      <ConfirmModal open={delIdx != null} onClose={() => setDelIdx(null)} title="Delete this message?" action="Delete" danger onConfirm={deleteMsg}>
        It is removed from the conversation for everyone. This cannot be undone.
      </ConfirmModal>
      {taskTitle != null && <TaskModal open onClose={() => setTaskTitle(null)} t={t} title={taskTitle} onSaved={taskSaved} />}
      {dialog === 'card' && <CardModal open onClose={() => setDialog(null)} t={t} onCreate={createCard} />}
      {dialog === 'bug' && <BugModal open onClose={() => setDialog(null)} t={t} onCreate={reportBug} />}
      {dialog === 'transcript' && <TranscriptModal open onClose={() => setDialog(null)} t={t} onSend={sendTranscript} />}
      {dialog === 'snooze' && <DateTimeModal open onClose={() => setDialog(null)} title="Snooze until" action="Snooze" onPick={(v) => { snooze(whenLabel(v)); setDialog(null) }} />}
      {dialog === 'remind' && <DateTimeModal open onClose={() => setDialog(null)} title="Remind me" action="Set reminder" onPick={(v) => remind(whenLabel(v), bucketOf(v))} />}
      <ConfirmModal open={dialog === 'block'} onClose={() => setDialog(null)} title={`Block ${firstName(t.name)}?`} action="Block" danger onConfirm={() => setBlocked(true)}>
        They will not be able to send new messages. You can unblock them at any time.
      </ConfirmModal>
      <MergeModal open={mergeOpen} onClose={() => setMergeOpen(false)} t={t} threads={allThreads} onMerge={(ids) => { merge(t.id, ids); setMergeOpen(false) }} />
    </div>
  )
}

// Consecutive internal notes render as one amber block: the first note plus its replies.
function groupNotes(messages) {
  const out = []
  messages.forEach((m, i) => {
    const prev = out[out.length - 1]
    if (m.k === 'note' && prev?.notes) prev.notes.push({ m, i })
    else if (m.k === 'note') out.push({ i, notes: [{ m, i }] })
    else out.push({ i, m })
  })
  return out
}

function NoteGroup({ notes, actionsFor }) {
  return (
    <div className="ez-note">
      <div className="ez-note__label"><Lock strokeWidth={1.8} aria-hidden="true" />Internal note{notes.length > 1 ? 's' : ''}</div>
      {notes.map(({ m: n, i }, j) => (
        <div key={i} className={cx('inbox-note-item', j > 0 && 'inbox-note-reply')}>
          <div className="inbox-note-row">
            <div className="grow" style={{ minWidth: 0 }}>
              {n.quote && <blockquote className="inbox-quoted"><b>{n.quote.who}</b>{n.quote.text}</blockquote>}
              <RichText text={n.text} mention={(part, key) => <Fragment key={key}>{withMentions(part)}</Fragment>} />
              <Attachments files={n.files} />
            </div>
            <MsgMenu actions={actionsFor(n, i)} align="right" />
          </div>
          <div className="ez-bubble__meta">{n.by} · <span className="ez-mono">{n.at}</span>{n.edited && ' · Edited'}</div>
        </div>
      ))}
    </div>
  )
}

function Message({ m, t, i, showOriginal, onToggleOrig, translating, onTranslate, readLang, status, actions, onCancel, onSendNow, onEdit, onPay, onCancelBooking, onEndMeeting }) {
  if (m.k === 'scheduled') return <ScheduledBubble m={m} onCancel={onCancel} onSendNow={onSendNow} onEdit={onEdit} />
  if (m.k === 'product') return <ProductCardBubble m={m} />
  if (m.k === 'article') return <ArticleCard m={m} />
  if (m.k === 'meeting') return <MeetingCard m={m} t={t} onEnd={() => onEndMeeting(m.meeting)} />
  if (m.k === 'rating') return <RatingCard m={m} t={t} />
  if (m.k === 'payment') return <PaymentCard m={m} onAction={onPay} />
  if ((m.k === 'in' || m.k === 'out') && t.channel === 'email' && !m.ch) return <EmailMessage m={m} t={t} actions={actions} status={status} />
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
  if (m.k === 'slots') return <SlotsCard m={m} t={t} onCancel={m.booking?.id ? () => onCancelBooking(m.booking.id) : undefined} />
  const inbound = m.k === 'in'
  const menu = <MsgMenu actions={actions} align={inbound ? undefined : 'right'} />
  // A customer message in another language shows as written until it is translated (on screen, or on request).
  const untranslated = inbound && m.orig && !m.tr
  const body = untranslated ? m.orig : m.text
  return (
    <div className={cx('inbox-line', inbound ? 'in' : 'out')}>
      {inbound && <Avatar name={t.contact.avatarName} size={24} />}
      {!inbound && menu}
      <div className={cx('ez-bubble', inbound ? 'ez-bubble--customer' : 'ez-bubble--agent')} data-tr={untranslated ? i : undefined}>
        {m.k === 'bot' && <div className="inbox-bubble-label"><Bot strokeWidth={1.8} aria-hidden="true" />AI agent</div>}
        {m.template && <div className="inbox-bubble-label"><FileText strokeWidth={1.8} aria-hidden="true" />WhatsApp template · <span className="ez-mono">{m.template}</span></div>}
        {m.story && <StoryBlock story={m.story} name={t.name} />}
        {m.quote && <blockquote className="inbox-quoted"><b>{m.quote.who}</b>{m.quote.text}</blockquote>}
        {m.voice && <VoicePlayer secs={m.voice.secs} />}
        {body && (inbound ? <div className="inbox-text">{body}</div> : <RichText text={body} />)}
        <Attachments files={m.files} />
        {showOriginal && m.orig && <div className="inbox-orig">{m.orig}</div>}
        <div className="ez-bubble__meta">
          {!inbound && <>{m.k === 'bot' ? 'Answered from help center' : m.by}{m.ai ? ' · AI draft, reviewed' : ''} · </>}
          <span className="ez-mono">{m.at}</span>
          {m.edited && ' · Edited'}
          {m.orig && (
            <span className="inbox-tr">
              {' · '}
              {translating ? 'Translating…'
                : untranslated ? <>{t.lang} · <button type="button" className="inbox-link" onClick={onTranslate}>Translate</button></>
                  : <>{inbound ? `Translated from ${t.lang ?? 'another language'} to ${readLang}` : `Sent in ${m.sentLang ?? t.lang}`} · <button type="button" className="inbox-link" onClick={onToggleOrig}>{showOriginal ? 'Hide original' : 'Show original'}</button></>}
            </span>
          )}
          {m.lowConf && m.tr && <span className="inbox-lowconf"> · Low translation confidence</span>}
          {m.ch && m.ch !== t.channel && <ViaChannel ch={m.ch} />}
          {status && <Ticks status={status} />}
        </div>
      </div>
      {inbound && menu}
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

