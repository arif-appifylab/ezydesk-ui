// Social comments: shared pieces (network icons, status chips, the comment with its replies, the reply box).
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, Send, UserPlus, ShieldCheck, Ticket, MessageSquareQuote, Eye, Check, UserX } from 'lucide-react'
import { Avatar, Button, Chip, Field, MenuItem, MenuLabel, MenuSep, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { useStore } from '../settings/toast'
import { savedRepliesStore } from '../../data/savedReplies'
import { Facebook, Instagram } from './threadChannels'
import { ListPopup } from './composerParts'
import { firstName } from './bits'
import { NETWORKS, LABELS } from './commentsData'

const SW = 1.8
export const AGENTS = TEAM.filter((m) => m.team === 'Support' || m.role === 'Manager' || m.team === 'Sales')
export const tick = <Check size={14} strokeWidth={SW} aria-hidden="true" />

/* ---------- network glyphs (lucide has no brand icons), same drawing style as threadChannels ---------- */
const glyph = (paths) => function Glyph({ size = 14, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{paths}</svg>
  )
}
export const YouTube = glyph(<>
  <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
  <path d="m10 9.2 5 2.8-5 2.8z" />
</>)
export const LinkedIn = glyph(<>
  <rect x="3" y="3" width="18" height="18" rx="3" />
  <path d="M7.5 10.5v6" />
  <path d="M7.5 7.3h.01" />
  <path d="M11.5 16.5v-6" />
  <path d="M11.5 13.2a2.5 2.5 0 0 1 5 0v3.3" />
</>)
const ICONS = { facebook: Facebook, instagram: Instagram, youtube: YouTube, linkedin: LinkedIn }
export function NetworkIcon({ id, size = 14 }) {
  const I = ICONS[id]
  return <I size={size} />
}
export const NetworkBadge = ({ id }) => <span className="ez-channel-badge" title={NETWORKS[id].label}><NetworkIcon id={id} size={12} /></span>

/** Native select with value / label pairs (the kit Select only takes plain strings). options: [value, label][] */
export const Pick = ({ label, value, onChange, options }) => (
  <Field label={label}>
    <select className="vela-input ez-kit-control ez-kit-select select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  </Field>
)

export const STATUS = { open: 'Open', followup: 'Follow up', done: 'Done', spam: 'Spam' }
/** Badges that matter on a comment: its state when it is not open, and negative sentiment. */
export function StateChips({ c }) {
  return (
    <>
      {c.status === 'done' && <Chip tone="ok">Done</Chip>}
      {c.status === 'followup' && <Chip tone="warn">Follow up</Chip>}
      {c.status === 'spam' && <Chip>Spam</Chip>}
      {c.negative && <Chip tone="bad">Negative</Chip>}
    </>
  )
}

/** Collision alert: a teammate has the same comment open. */
export function Collision({ c }) {
  return (
    <>
      {c.viewing && <span className="inbox-collide"><Eye size={14} strokeWidth={SW} aria-hidden="true" />{c.viewing.split(' ')[0]} is viewing</span>}
      {c.replying && <span className="inbox-collide"><span className="inbox-dots" aria-hidden="true"><i /><i /><i /></span>{c.replying.split(' ')[0]} is replying…</span>}
    </>
  )
}

/* ---------- menu contents shared by the comment header and the bulk bar ---------- */
export const AssignItems = ({ current, onPick }) => (
  <>
    <MenuLabel>Assign to</MenuLabel>
    {AGENTS.map((m) => (
      <MenuItem key={m.name} onClick={() => onPick(m.name)} right={current === m.name ? tick : null}>
        <span className="row"><Avatar name={m.name} size={24} presence={m.status} />{m.name}</span>
      </MenuItem>
    ))}
    {current !== undefined && current && <><MenuSep /><MenuItem icon={UserX} onClick={() => onPick(null)}>Unassign</MenuItem></>}
  </>
)
export const LabelItems = ({ current = [], onPick }) => (
  <>
    <MenuLabel>Labels</MenuLabel>
    {LABELS.map((l) => <MenuItem key={l.id} onClick={() => onPick(l.id)} right={current.includes(l.id) ? tick : null}>{l.name}</MenuItem>)}
  </>
)

/* ---------- one comment with everything under it: public replies, private reply, notes, team events ---------- */
const EVENT_ICON = { assign: UserPlus, rule: ShieldCheck, request: Ticket }
export function CommentThread({ c, post, onAuthor }) {
  const net = NETWORKS[post.platform]
  return (
    <div className={cx('inbox-cmt', c.hidden && 'hidden')}>
      <Avatar name={c.author} size={28} />
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="inbox-cmt-body">
          {onAuthor
            ? <button type="button" className="ez-row-title cmt-author" onClick={onAuthor} aria-label={`Open ${c.author}'s profile`}>{c.author}</button>
            : <div className="ez-row-title">{c.author}</div>}
          <div>{c.text}</div>
        </div>
        <div className="ez-meta inbox-cmt-meta">
          <span className="ez-mono">{c.at}</span>{c.liked && <> · <span className="inbox-acc">Liked by {post.page}</span></>}{c.hidden && ' · Hidden from public'}
        </div>
        {c.replies.map((r, i) => {
          if (r.event) {
            const I = EVENT_ICON[r.kind] ?? UserPlus
            return (
              <div key={i} className="ez-event inbox-event inbox-cmt-private">
                <I strokeWidth={SW} aria-hidden="true" /><span>{r.text}</span>
                <span className="inbox-event-meta">· {r.link && <><Link to={r.link.to} className="inbox-syslink">{r.link.label}</Link> · </>}Team only · <span className="ez-mono">{r.at}</span></span>
              </div>
            )
          }
          if (r.note) {
            return (
              <div key={i} className="ez-note inbox-cmt-note">
                <div className="ez-note__label"><Lock strokeWidth={SW} aria-hidden="true" />Internal note</div>
                <div className="inbox-text">{r.text}</div>
                <div className="ez-bubble__meta">{r.agent} · <span className="ez-mono">{r.at}</span></div>
              </div>
            )
          }
          if (r.private) {
            return (
              <div key={i} className="ez-event inbox-event inbox-cmt-private">
                <Lock strokeWidth={SW} aria-hidden="true" /><span>Private reply sent in {net.dm} by {r.agent}: "{r.text}"</span>
                <span className="inbox-event-meta">· {r.to ? <Link to={r.to} className="inbox-syslink">Continues in the inbox</Link> : 'continues in the inbox'} · <span className="ez-mono">{r.at}</span></span>
              </div>
            )
          }
          return (
            <div key={i} className="inbox-cmt inbox-cmt-reply">
              <Avatar name={post.page.replace('@', '')} size={22} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="inbox-cmt-body"><div className="ez-row-title">{post.page}</div><div>{r.text}</div></div>
                <div className="ez-meta inbox-cmt-meta"><span className="ez-mono">{r.at}</span> · by {r.agent}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- reply box: public reply, private reply, note. Type ! for saved replies. ---------- */
export function ReplyBox({ c, post, onSend, inline, autoFocus }) {
  const net = NETWORKS[post.platform]
  const [mode, setMode] = useState('public')
  const [text, setText] = useState('')
  const [caret, setCaret] = useState(0)
  const [active, setActive] = useState(0)
  const [pop, setPop] = useState(false) // opened from the toolbar button
  const [dismissed, setDismissed] = useState(null)
  const [replies] = useStore(savedRepliesStore)
  const taRef = useRef(null)
  const pendingSel = useRef(null)
  useLayoutEffect(() => {
    const el = taRef.current
    if (!el || pendingSel.current == null) return
    el.focus(); el.setSelectionRange(pendingSel.current, pendingSel.current); pendingSel.current = null
  })

  const privateUsed = c.replies.some((r) => r.private)
  const blocked = mode === 'private' && privateUsed
  const m = text.slice(0, caret).match(/(^|\s)!([\w-]*)$/)
  const trigger = m && !blocked ? { query: m[2].toLowerCase(), start: caret - m[2].length - 1 } : null
  const menuOpen = !blocked && (pop || (!!trigger && dismissed !== trigger.start))
  const query = pop ? '' : trigger?.query ?? ''
  const items = menuOpen
    ? replies.filter((r) => (r.name + r.text).toLowerCase().includes(query)).map((r) => ({ key: r.id, title: `!${r.name}`, desc: r.text, mono: true, text: r.text }))
    : []
  const act = Math.min(active, Math.max(0, items.length - 1))

  const put = (next, pos) => { setText(next); setCaret(pos); pendingSel.current = pos }
  const pick = (it) => {
    if (pop || !trigger) {
      const el = taRef.current
      const a = el?.selectionStart ?? text.length
      const b = el?.selectionEnd ?? text.length
      setPop(false)
      return put(text.slice(0, a) + it.text + text.slice(b), a + it.text.length)
    }
    put(text.slice(0, trigger.start) + it.text + text.slice(caret), trigger.start + it.text.length)
  }
  const send = () => {
    const body = text.trim()
    if (!body || blocked) return
    onSend(mode, body)
    setText(''); setCaret(0); setPop(false)
  }
  const onKeyDown = (e) => {
    if (menuOpen) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setPop(false); if (trigger) setDismissed(trigger.start); return }
      if (items.length && e.key === 'ArrowDown') { e.preventDefault(); return setActive((act + 1) % items.length) }
      if (items.length && e.key === 'ArrowUp') { e.preventDefault(); return setActive((act - 1 + items.length) % items.length) }
      if (items.length && (e.key === 'Enter' || e.key === 'Tab')) { e.preventDefault(); return pick(items[act]) }
    }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }
  const track = (e) => setCaret(e.target.selectionStart ?? 0)

  return (
    <div className={cx('cmt-replybox', inline && 'cmt-replybox--inline')}>
      {menuOpen && <ListPopup label="Saved replies" items={items} active={act} onPick={pick}
        empty={replies.length ? 'No saved reply matches.' : 'No saved replies yet. Add them in Settings.'} />}
      <div className={cx('ez-composer', mode === 'note' && 'ez-composer--note')}>
        <div className="ez-composer__head">
          <div className="ez-chip-tabs" role="tablist" aria-label="Reply mode">
            <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'public'} onClick={() => setMode('public')}>Reply publicly</button>
            {net.dm && <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'private'} onClick={() => setMode('private')}>Reply privately</button>}
            <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'note'} onClick={() => setMode('note')}>Note</button>
          </div>
          <span className="grow" />
          {mode === 'note' && <span className="ez-note__label inbox-hide-sm"><Lock strokeWidth={SW} aria-hidden="true" />Only your team sees notes</span>}
        </div>
        {blocked
          ? <div className="ez-composer__input inbox-ta-blocked ez-meta">A private reply was already sent for this comment. Continue in the {net.dm} conversation.</div>
          : (
            <textarea ref={taRef} className="ez-composer__input" rows={inline ? 2 : 3} aria-label="Reply" value={text} autoFocus={autoFocus}
              onChange={(e) => { setText(e.target.value); setCaret(e.target.selectionStart ?? e.target.value.length); setActive(0); setDismissed(null) }}
              onKeyDown={onKeyDown} onKeyUp={track} onClick={track} onBlur={() => setPop(false)}
              placeholder={mode === 'note' ? 'Note for the team about this comment.'
                : mode === 'public' ? `Reply as ${post.page}. Type ! for saved replies` : `Message ${firstName(c.author)} in ${net.dm}. Type ! for saved replies`} />
          )}
        <div className="ez-composer__tools">
          {!blocked && <Button size="sm" variant="ghost" iconOnly icon={MessageSquareQuote} aria-label="Saved replies" aria-pressed={pop}
            onMouseDown={(e) => e.preventDefault()} onClick={() => { setPop((v) => !v); setActive(0); taRef.current?.focus() }} />}
          <span className="ez-meta inbox-hint">
            {mode === 'note' ? 'Not posted anywhere'
              : mode === 'public' ? `Posted under the comment on ${net.label}`
                : `One private reply per comment, within 7 days. Opens a ${net.dm} conversation.`}
          </span>
          <span className="grow" />
          <Button size="sm" variant="primary" icon={mode === 'note' ? Lock : Send} onClick={send} disabled={!text.trim() || blocked}>
            {mode === 'note' ? 'Add note' : mode === 'public' ? 'Reply' : 'Send privately'}
          </Button>
        </div>
      </div>
    </div>
  )
}
