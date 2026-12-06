// Chat box and thread pieces: drafts, attachments, voice messages, emoji and saved-reply popups, format bar,
// the knowledge base and booking pickers, the email confirmation, and the cards they send into the thread.
import { useEffect, useRef, useState } from 'react'
import {
  Bold, Italic, Link2, List, ListOrdered, TextQuote, Code, Paperclip, FileText, X, Play, Pause, Mic, Square, Trash2, Send,
  Check, CheckCheck, BookOpen, Search, CalendarCheck, CalendarX, ExternalLink, Clock, Mail,
} from 'lucide-react'
import { Avatar, Button, Checkbox, Field, Input, Modal, Select, Textarea, cx } from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { useArticles, inboxArticles } from '../../data/articles'
import { ProductTag, firstName } from './bits'
import { NOW_LOCAL } from './headerParts'
import { TaskFields, emptyTask, saveTask } from '../home/TaskForm'
import { linkables } from '../home/linkables'

const SW = 1.8

/* ---------- drafts: one per conversation, kept while you look at other conversations ---------- */
const DRAFTS = {}
export const getDraft = (id) => DRAFTS[id] ?? { text: '', mode: 'reply', files: [] }
export const saveDraft = (id, d) => { if (d.text || d.files.length) DRAFTS[id] = d; else delete DRAFTS[id] }
export const hasDraft = (id) => !!DRAFTS[id]

/* ---------- attachments ---------- */
const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
/** Browser File → what a message keeps. Images get an object URL for the preview. */
export const toAttachment = (f) => ({ name: f.name || 'pasted-image.png', size: kb(f.size), image: f.type.startsWith('image/'), url: f.type.startsWith('image/') ? URL.createObjectURL(f) : null })
const norm = (f) => (typeof f === 'string' ? { name: f, size: null, image: /\.(png|jpe?g|gif|webp)$/i.test(f), url: null } : f)

/** Files inside a message: images as a preview, other files as a row. onRemove: chips in the chat box. */
export function Attachments({ files = [], onRemove }) {
  if (!files.length) return null
  return (
    <div className="inbox-files">
      {files.map(norm).map((f, i) => (f.image && f.url && !onRemove
        ? <a key={i} href={f.url} target="_blank" rel="noreferrer" className="inbox-file-img" title={f.name}><img src={f.url} alt={f.name} /></a>
        : (
          <span key={i} className="inbox-file">
            {f.image && f.url ? <img src={f.url} alt="" className="inbox-file-thumb" /> : <span className="inbox-file-ic">{f.image ? <Paperclip size={14} strokeWidth={SW} aria-hidden="true" /> : <FileText size={14} strokeWidth={SW} aria-hidden="true" />}</span>}
            <span className="inbox-file-text"><span className="truncate">{f.name}</span>{f.size && <span className="ez-meta ez-mono">{f.size}</span>}</span>
            {onRemove && <button type="button" className="vela-tag__close" aria-label={`Remove ${f.name}`} onClick={() => onRemove(i)}><X strokeWidth={SW} aria-hidden="true" /></button>}
          </span>
        )))}
    </div>
  )
}

/* ---------- voice messages ---------- */
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const BARS = [5, 9, 14, 8, 12, 16, 7, 11, 15, 9, 6, 13, 10, 16, 8, 12, 5, 9, 14, 7, 11, 6, 10, 13]

/** Audio player shown in the thread and when reviewing a recording. Playback is simulated. */
export function VoicePlayer({ secs }) {
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const h = setInterval(() => setAt((x) => { if (x + 0.25 >= secs) { setPlaying(false); return 0 } return x + 0.25 }), 250)
    return () => clearInterval(h)
  }, [playing, secs])
  return (
    <div className="inbox-voice">
      <button type="button" className="inbox-voice-btn" aria-label={playing ? 'Pause voice message' : 'Play voice message'} onClick={() => setPlaying((p) => !p)}>
        {playing ? <Pause size={14} strokeWidth={SW} aria-hidden="true" /> : <Play size={14} strokeWidth={SW} aria-hidden="true" />}
      </button>
      <span className="inbox-voice-bars" aria-hidden="true">
        {BARS.map((h, i) => <i key={i} style={{ height: h }} className={i / BARS.length < at / secs ? 'on' : undefined} />)}
      </span>
      <span className="ez-mono inbox-voice-time">{mmss(playing || at ? at : secs)}</span>
    </div>
  )
}

/** Recorder that replaces the text area: record with a timer and Stop, play back, then Send or Delete. */
export function VoiceRecorder({ onSend, onClose }) {
  const [secs, setSecs] = useState(0)
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (done) return
    const h = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(h)
  }, [done])
  return (
    <div className="inbox-rec" role="group" aria-label="Voice message">
      {done ? (
        <>
          <VoicePlayer secs={Math.max(1, secs)} />
          <span className="grow" />
          <Button size="sm" variant="ghost" icon={Trash2} onClick={onClose}>Delete</Button>
          <Button size="sm" variant="primary" icon={Send} onClick={() => onSend(Math.max(1, secs))}>Send</Button>
        </>
      ) : (
        <>
          <span className="inbox-rec-dot" aria-hidden="true" />
          <span>Recording <span className="ez-mono">{mmss(secs)}</span></span>
          <span className="grow" />
          <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button size="sm" icon={Square} onClick={() => setDone(true)}>Stop</Button>
        </>
      )}
    </div>
  )
}
export const MicIcon = Mic

/* ---------- message status ticks ---------- */
export function Ticks({ status }) {
  const label = status === 'read' ? 'Read' : status === 'delivered' ? 'Delivered' : 'Sent'
  const I = status === 'sent' ? Check : CheckCheck
  return <span className={cx('inbox-ticks', status === 'read' && 'read')} title={label} role="img" aria-label={label}><I size={14} strokeWidth={SW} aria-hidden="true" /></span>
}

/* ---------- format bar ---------- */
const FORMATS = [['bold', Bold, 'Bold'], ['italic', Italic, 'Italic'], ['link', Link2, 'Link'], ['ul', List, 'Bullet list'], ['ol', ListOrdered, 'Numbered list'], ['quote', TextQuote, 'Quote'], ['code', Code, 'Code']]
export function FormatBar({ onFormat, hint }) {
  return (
    <div className="inbox-fmt" role="toolbar" aria-label="Formatting">
      {FORMATS.map(([id, I, label]) => (
        <button key={id} type="button" className="inbox-fmt-btn" aria-label={label} title={label} onMouseDown={(e) => { e.preventDefault(); onFormat(id) }}>
          <I size={14} strokeWidth={SW} aria-hidden="true" />
        </button>
      ))}
      {hint && <span className="ez-meta inbox-fmt-hint">{hint}</span>}
    </div>
  )
}

/* ---------- popups above the chat box ---------- */
const EMOJI = ['😀', '😊', '😉', '😂', '🙂', '😍', '🤔', '😅', '😢', '😮', '🙏', '👍', '👎', '👏', '🙌', '💪', '👋', '🤝', '❤️', '🎉', '🔥', '⭐', '✅', '❌', '⚠️', '💡', '📎', '📅', '⏰', '💳', '📦', '🚚']
export function EmojiPopup({ onPick }) {
  return (
    <div className="ez-menu inbox-slash inbox-emoji" role="dialog" aria-label="Emoji">
      {EMOJI.map((e) => <button key={e} type="button" className="inbox-emoji-btn" onMouseDown={(ev) => { ev.preventDefault(); onPick(e) }}>{e}</button>)}
    </div>
  )
}

/** List popup driven by the keyboard from the text area: commands (/), people (@), saved replies (!). */
export function ListPopup({ label, items, active, onPick, empty }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [active])
  return (
    <div ref={ref} className="ez-menu inbox-slash" role="listbox" aria-label={label}>
      <div className="ez-menu__label">{label}</div>
      {items.length === 0 && <div className="ez-meta inbox-pop-empty">{empty}</div>}
      {items.map((it, i) => (
        <button type="button" key={it.key} role="option" aria-selected={i === active} className={cx('ez-menu__item', 'inbox-slash-item', i === active && 'first')}
          onMouseDown={(e) => { e.preventDefault(); onPick(it) }}>
          {it.avatar && <Avatar name={it.avatar} size={24} presence={it.presence} />}
          <span className={cx(it.mono && 'ez-mono', 'inbox-pop-main')}>{it.title}</span>
          <span className="ez-meta truncate">{it.desc}</span>
        </button>
      ))}
    </div>
  )
}

/* ---------- knowledge base picker ---------- */
export function KbPickerModal({ open, onClose, t, onSend }) {
  const [q, setQ] = useState('')
  const [product, setProduct] = useState(PRODUCTS.find((p) => p.id === t.product)?.name ?? 'All products')
  const library = inboxArticles(useArticles()) // the help center's published articles
  const list = library.filter((a) => (product === 'All products' || PRODUCTS.find((p) => p.id === a.product)?.name === product) && (a.title + a.body).toLowerCase().includes(q.toLowerCase()))
  const [id, setId] = useState(null)
  const cur = list.find((a) => a.id === id) ?? list[0]
  return (
    <Modal open={open} onClose={onClose} title="Share a help article" width={680}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" icon={Send} disabled={!cur} onClick={() => onSend(cur)}>Send article</Button></>}>
      <div className="stack">
        <div className="row" style={{ gap: 8 }}>
          <div className="grow"><Input icon={Search} placeholder="Search articles" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search articles" autoFocus /></div>
          <Select options={['All products', ...PRODUCTS.map((p) => p.name)]} value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Product" style={{ width: 170 }} />
        </div>
        <div className="inbox-tpl">
          <div className="inbox-tpl-list inbox-kb-list">
            {list.map((a) => (
              <button type="button" key={a.id} className="inbox-tpl-item" aria-current={cur?.id === a.id ? 'true' : undefined} onClick={() => setId(a.id)}>
                <span className="ez-row-title">{a.title}</span>
                <ProductTag id={a.product} />
              </button>
            ))}
            {!list.length && <div className="ez-meta" style={{ padding: 8 }}>No articles found.</div>}
          </div>
          <div className="grow inbox-kb-preview" style={{ minWidth: 0 }}>
            {cur ? (
              <>
                <div className="ez-overline">Preview</div>
                <h3 className="ez-section-title" style={{ margin: '6px 0' }}>{cur.title}</h3>
                <p>{cur.body}</p>
                <div className="ez-meta" style={{ marginTop: 8 }}>help.acme.com/a/{cur.slug} · {cur.read} read</div>
              </>
            ) : <p className="ez-meta">Pick an article to preview it.</p>}
          </div>
        </div>
      </div>
    </Modal>
  )
}

export function ArticleCard({ m }) {
  const a = m.article
  return (
    <div className="ez-thread-card inbox-card">
      <div className="inbox-card-body">
        <div className="row" style={{ gap: 6 }}><BookOpen size={14} strokeWidth={SW} className="inbox-icon" aria-hidden="true" /><span className="ez-meta">Help article · {a.read} read</span></div>
        <div className="ez-row-title">{a.title}</div>
        <p className="ez-meta inbox-card-clamp">{a.body}</p>
        <div className="inbox-card-link"><ExternalLink size={14} strokeWidth={SW} aria-hidden="true" /><span className="truncate">help.acme.com/a/{a.slug}</span></div>
      </div>
      <div className="inbox-card-foot">Article card · {m.by} · <span className="ez-mono">{m.at}</span></div>
    </div>
  )
}

/* ---------- booking link picker and the slots card ---------- */
const MEETING_TYPES = [['Support call', 30], ['Product demo', 45], ['Onboarding', 60]]
const SLOT_OPTIONS = ['Wed 18 Nov · 15:00', 'Thu 19 Nov · 11:00', 'Thu 19 Nov · 14:30', 'Fri 20 Nov · 10:00', 'Mon 23 Nov · 09:30']
const DEFAULT_SLOTS = ['Thu 19 Nov · 11:00', 'Thu 19 Nov · 14:30', 'Fri 20 Nov · 10:00']

export function BookingModal({ open, onClose, t, onSend }) {
  const [type, setType] = useState(MEETING_TYPES[0][0])
  const [slots, setSlots] = useState(DEFAULT_SLOTS)
  const len = MEETING_TYPES.find((x) => x[0] === type)[1]
  const toggle = (s, on) => setSlots((cur) => (on ? SLOT_OPTIONS.filter((x) => cur.includes(x) || x === s) : cur.filter((x) => x !== s)))
  const draft = { type, len, slots, state: 'waiting' }
  return (
    <Modal open={open} onClose={onClose} title="Send booking link" width={620}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" icon={Send} disabled={!slots.length} onClick={() => onSend(draft)}>Send</Button></>}>
      <div className="inbox-tpl">
        <div className="grow stack" style={{ minWidth: 0 }}>
          <Field label="Meeting type"><Select options={MEETING_TYPES.map((x) => x[0])} value={type} onChange={(e) => setType(e.target.value)} aria-label="Meeting type" /></Field>
          <fieldset className="inbox-slotpick">
            <legend className="vela-field__label">Slots to offer</legend>
            {SLOT_OPTIONS.map((s) => (
              <div key={s} className="row" style={{ gap: 8 }}>
                <Checkbox checked={slots.includes(s)} onChange={(on) => toggle(s, on)} label={s} /><span className="ez-mono">{s}</span>
              </div>
            ))}
          </fieldset>
        </div>
        <div style={{ width: 280, flex: 'none' }}>
          <div className="ez-overline" style={{ marginBottom: 6 }}>Preview</div>
          <SlotsCard m={{ k: 'slots', booking: draft, at: 'now' }} t={t} preview />
        </div>
      </div>
    </Modal>
  )
}

/** Booking slots in the thread. Waiting → the customer picks a slot → Booked. The operator can cancel. */
export function SlotsCard({ m, t, onCancel, preview }) {
  const b = m.booking ?? { type: 'Support call', len: 30, slots: DEFAULT_SLOTS, state: 'waiting' }
  return (
    <div className="ez-thread-card inbox-card" style={preview ? { width: '100%' } : undefined}>
      <div className="inbox-card-body">
        <div className="ez-row-title">{b.state === 'booked' ? `${b.type} booked` : b.state === 'cancelled' ? `${b.type} cancelled` : `Book a ${b.type.toLowerCase()}`}</div>
        <div className="ez-meta"><span className="ez-mono">{b.len}</span> min · native meeting</div>
        {b.state === 'booked' && <div className="row inbox-slot-booked"><CalendarCheck size={16} strokeWidth={SW} aria-hidden="true" /><span className="ez-mono">{b.booked}</span></div>}
        {b.state === 'cancelled' && <div className="row ez-meta" style={{ gap: 6, marginTop: 10 }}><CalendarX size={14} strokeWidth={SW} aria-hidden="true" />{b.booked ? <>Was <span className="ez-mono">{b.booked}</span></> : 'No slot was picked'}</div>}
        {b.state === 'waiting' && (
          <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
            {b.slots.map((s) => <span key={s} className="vela-tag ez-mono">{s}</span>)}
          </div>
        )}
      </div>
      <div className="inbox-card-foot row" style={{ gap: 8 }}>
        <span className="grow">{preview ? `What ${firstName(t.name)} will see`
          : b.state === 'booked' ? <>Picked by {firstName(t.name)} · added to the calendar</>
            : b.state === 'cancelled' ? 'Cancelled · the link no longer opens'
              : <>Sent <span className="ez-mono">{m.at}</span> · waiting for {firstName(t.name)} to pick</>}</span>
        {!preview && b.state !== 'cancelled' && onCancel && <button type="button" className="inbox-link" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  )
}

/* ---------- send by email confirmation ---------- */
export function EmailConfirmModal({ open, onClose, to, cc, subject, from, onSend }) {
  return (
    <Modal open={open} onClose={onClose} title="Send by email?" width={440}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" icon={Mail} onClick={onSend} autoFocus>Send</Button></>}>
      <dl className="ez-facts inbox-facts">
        <div className="inbox-fact"><dt>To</dt><dd>{to}</dd></div>
        {cc && <div className="inbox-fact"><dt>Cc</dt><dd>{cc}</dd></div>}
        <div className="inbox-fact"><dt>From</dt><dd>{from}</dd></div>
        <div className="inbox-fact"><dt>Subject</dt><dd>{subject}</dd></div>
      </dl>
    </Modal>
  )
}

/* ---------- schedule: new or edit. Past times are blocked. ---------- */
export function ScheduleModal({ open, onClose, onPick, t, editing }) {
  const [value, setValue] = useState('2026-11-18T09:00')
  const [text, setText] = useState(editing?.text ?? '')
  const past = !value || value <= NOW_LOCAL
  const label = () => {
    const [date, time] = value.split('T')
    const days = Math.round((new Date(`${date}T00:00:00`) - new Date('2026-11-17T00:00:00')) / 86400000)
    const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    return `${day} ${time}`
  }
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit scheduled message' : 'Send later'} width={440}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" icon={Clock} disabled={past || (editing && !text.trim())} onClick={() => onPick(label(), text.trim())}>{editing ? 'Save' : 'Schedule'}</Button></>}>
      <div className="stack">
        {editing && <Field label="Message"><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" /></Field>}
        <Field label="Send at (your time, GMT+6)" error={value && past ? 'Pick a time in the future.' : undefined} hint={editing ? `Now set for ${editing.when}.` : undefined}>
          <Input type="datetime-local" min={NOW_LOCAL} value={value} onChange={(e) => setValue(e.target.value)} aria-label="Send at" />
        </Field>
        <p className="ez-meta">{firstName(t.name)}'s local time is <span className="ez-mono">{t.contact.localTime}</span> now.</p>
      </div>
    </Modal>
  )
}

/* ---------- edit a sent message or note ---------- */
export function EditMessageModal({ open, onClose, m, onSave }) {
  const [text, setText] = useState(m?.text ?? '')
  return (
    <Modal open={open} onClose={onClose} title={m?.k === 'note' ? 'Edit note' : 'Edit message'} width={480}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!text.trim() || text === m?.text} onClick={() => onSave(text.trim())}>Save</Button></>}>
      <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} aria-label="Message text" autoFocus />
    </Modal>
  )
}

/* ---------- the real task form, linked to the conversation ---------- */
export function TaskModal({ open, onClose, t, title, onSaved }) {
  const [form, setForm] = useState(() => ({ ...emptyTask(title), link: linkables().find((l) => l.key === `t${t.id}`) ?? null }))
  return (
    <Modal open={open} onClose={onClose} title="Add task" width={560}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={() => onSaved(saveTask(form))}>Add task</Button></>}>
      <TaskFields form={form} setForm={setForm} />
    </Modal>
  )
}
