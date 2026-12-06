// Small shared pieces of Team chat: popover, room tile, rich text, reference previews, text helpers.
import { contactHref } from '../../data/crm'
import { cloneElement, isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  Hash, Headset, Code, Moon, Shield, Wallet, Megaphone, Rocket, Coffee, Star, Flame, LifeBuoy, Lock,
  ThumbsUp, Check, Eye, Heart, Laugh, PartyPopper, SquareKanban, Ticket, Contact, FileText, Image, Video, Globe,
} from 'lucide-react'
import { Avatar, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { cardHref, requestHref } from '../projects/toast'
import { ME, LINK_META } from './data'

export const SW = 1.8
export const person = (n) => TEAM.find((t) => t.name === n)
export const first = (n = '') => n.split(' ')[0]

export const ROOM_ICON = { hash: Hash, headset: Headset, code: Code, moon: Moon, shield: Shield, wallet: Wallet, megaphone: Megaphone, rocket: Rocket, coffee: Coffee, star: Star, flame: Flame, lifebuoy: LifeBuoy }
export const REACT = { up: ThumbsUp, check: Check, eye: Eye, heart: Heart, laugh: Laugh, party: PartyPopper }
export const REACT_LABEL = { up: 'Thumbs up', check: 'Done', eye: 'Looking', heart: 'Love', laugh: 'Funny', party: 'Celebrate' }
export const FILE_ICON = { file: FileText, image: Image, video: Video }

/** Square tile for a room: its icon, with a small lock when the room is private. */
export function RoomTile({ room, size = 36 }) {
  const Icon = ROOM_ICON[room.icon] ?? Hash
  return (
    <span className="tc-tile" style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.46)} strokeWidth={SW} aria-hidden="true" />
      {room.type === 'private' && <span className="tc-tile__lock" title="Private room"><Lock size={9} strokeWidth={2.2} aria-hidden="true" /></span>}
    </span>
  )
}
export const ConvAvatar = ({ conv, size = 36 }) => (conv.kind === 'dm'
  ? <Avatar name={conv.name} size={size} presence={person(conv.name)?.status} />
  : <RoomTile room={conv} size={size} />)

/** Menu that positions itself on screen (flips up near the bottom) and is not clipped by scrolling panes.
 *  trigger: element; children: MenuItem and friends. Anything with class "menu-item" closes it on click. */
export function Pop({ trigger, children, align = 'right', width = 220, className }) {
  const [rect, setRect] = useState(null)
  const ref = useRef(null)
  const pop = useRef(null)
  const open = !!rect
  useLayoutEffect(() => {
    const el = pop.current
    if (!rect || !el) return
    const w = el.offsetWidth
    const h = el.offsetHeight
    let top = rect.bottom + 6
    if (top + h > window.innerHeight - 8) top = Math.max(8, rect.top - h - 6)
    const left = Math.min(Math.max(8, align === 'right' ? rect.right - w : rect.left), Math.max(8, window.innerWidth - w - 8))
    el.style.top = `${top}px`
    el.style.left = `${left}px`
    el.style.visibility = 'visible'
  }, [rect, align])
  useEffect(() => {
    if (!open) return
    const inside = (t) => ref.current?.contains(t) || pop.current?.contains(t)
    const down = (e) => { if (!inside(e.target)) setRect(null) }
    const key = (e) => e.key === 'Escape' && setRect(null)
    const scroll = (e) => { if (!pop.current?.contains(e.target)) setRect(null) }
    const resize = () => setRect(null)
    document.addEventListener('mousedown', down)
    document.addEventListener('keydown', key)
    document.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', resize)
    return () => {
      document.removeEventListener('mousedown', down)
      document.removeEventListener('keydown', key)
      document.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', resize)
    }
  }, [open])
  const trig = isValidElement(trigger) ? cloneElement(trigger, { 'aria-expanded': open, 'aria-haspopup': 'menu' }) : trigger
  return (
    <span ref={ref} className="tc-pop-anchor" onClick={(e) => { e.stopPropagation(); if (trigger?.props?.disabled) return; setRect(open ? null : ref.current.getBoundingClientRect()) }}>
      {trig}
      {open && createPortal(
        <div ref={pop} className={cx('ez-menu tc-pop', className)} style={{ width, minWidth: width ? 0 : undefined }} role="menu"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); if (e.target.closest('.menu-item, [data-close]')) setRect(null) }}>
          {children}
        </div>, document.body)}
    </span>
  )
}

// ---- text
const TOKEN = /\{(@|card:|ticket:|contact:)([^}]+)\}/g
/** Message text without tokens or formatting marks (previews, search, task titles). */
export const plain = (t = '') => t.replace(TOKEN, (_, p, body) => (p === '@' ? `@${body}` : body.split('|')[0])).replace(/```/g, '').replace(/\*\*/g, '')
/** One line that sums up a message for list rows and quotes. */
export function summary(m) {
  if (!m) return ''
  if (m.event) return m.event
  if (m.deleted) return 'Message deleted'
  const t = plain(m.text).replace(/\s+/g, ' ').trim()
  if (t) return t
  if (m.voice) return 'Voice message'
  if (m.poll) return `Poll: ${m.poll.q}`
  if (m.files?.length) return m.files.length === 1 ? m.files[0].name : `${m.files.length} files`
  if (m.fwd) return 'Forwarded a message'
  return ''
}
/** Text for the composer when editing: mentions as @Name, references as [ID]. `map` puts the references back. */
export function toEditable(text = '') {
  const map = {}
  const out = text.replace(TOKEN, (full, p, body) => {
    if (p === '@') return `@${body}`
    const key = `[${body.split('|')[0]}]`
    map[key] = full
    return key
  })
  return { text: out, map }
}
/** Turn "@Full Name" into mention tokens for the people in `names`, and put edited references back. */
export function encodeText(text, names = [], map = {}) {
  let t = text.replace(/[{}]/g, '')
  Object.entries(map).forEach(([k, v]) => { t = t.split(k).join(v) })
  ;[...names].sort((a, b) => b.length - a.length).forEach((nm) => { t = t.split(`@${nm}`).join(`{@${nm}}`) })
  return t
}
export const fileSize = (bytes) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`)
export const fileKind = (type = '') => (type.startsWith('image/') ? 'image' : type.startsWith('video/') ? 'video' : 'file')
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Where a card / request / contact reference goes. */
export function useRefNav() {
  const navigate = useNavigate()
  return (kind, id) => {
    if (kind === 'card') navigate(cardHref(id))
    else if (kind === 'ticket') navigate(requestHref(id))
    else if (kind === 'contact') navigate(contactHref(id))
    else if (kind === '@' && id !== ME && person(id)) navigate(`/messages/chat?dm=${encodeURIComponent(id)}`)
  }
}

const INLINE = /(\{(?:@|card:|ticket:|contact:)[^}]+\}|\*\*[^*\n]+\*\*|`[^`\n]+`|\b_[^_\n]+_\b|https?:\/\/[^\s<>]+)/g
const esc = (q) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function hit(text, q, key) {
  if (!q) return text
  return text.split(new RegExp(`(${esc(q)})`, 'ig')).map((s, j) => (s.toLowerCase() === q.toLowerCase() ? <mark key={`${key}-${j}`} className="tc-hit">{s}</mark> : s))
}
function Inline({ text, q, go }) {
  return text.split(INLINE).map((s, i) => {
    if (!s) return null
    if (s.startsWith('{')) {
      const m = /^\{(@|card:|ticket:|contact:)([^}]+)\}$/.exec(s)
      if (!m) return s
      const [id, title] = m[2].split('|')
      if (m[1] === '@') return <button type="button" key={i} className={cx('tc-mention', id === ME && 'me')} onClick={() => go('@', id)}>@{id}</button>
      const Icon = m[1] === 'card:' ? SquareKanban : m[1] === 'ticket:' ? Ticket : Contact
      const kind = m[1] === 'card:' ? 'card' : m[1] === 'ticket:' ? 'ticket' : 'contact'
      const tip = kind === 'card' ? `${title ?? id} · open card` : kind === 'ticket' ? `${title ?? id} · open in Requests` : 'Open contact in CRM'
      return <button type="button" key={i} className="tc-ref" title={tip} onClick={() => go(kind, id)}><Icon size={12} strokeWidth={SW} aria-hidden="true" />{id}</button>
    }
    if (/^\*\*[^*]+\*\*$/.test(s)) return <b key={i}>{hit(s.slice(2, -2), q, i)}</b>
    if (/^`[^`]+`$/.test(s)) return <code key={i} className="tc-code">{s.slice(1, -1)}</code>
    if (/^_[^_]+_$/.test(s)) return <i key={i}>{hit(s.slice(1, -1), q, i)}</i>
    if (/^https?:\/\//.test(s)) return <a key={i} className="tc-link" href={s} target="_blank" rel="noreferrer">{s}</a>
    return <span key={i}>{hit(s, q, i)}</span>
  })
}

/** Message text: tokens, **bold**, _italic_, `code`, ``` code blocks ```, "- " and "1. " lists, links, search hits. */
export function Rich({ text = '', q }) {
  const go = useRefNav()
  const out = []
  text.split(/```/).forEach((seg, si) => {
    if (si % 2 === 1) { out.push(<pre key={`p${si}`} className="tc-pre">{seg.replace(/^\n|\n$/g, '')}</pre>); return }
    let list = null
    const flush = () => {
      if (!list) return
      const Tag = list.type
      out.push(<Tag key={`l${si}-${out.length}`} className="tc-ul">{list.items.map((it, i) => <li key={i}><Inline text={it} q={q} go={go} /></li>)}</Tag>)
      list = null
    }
    const lines = seg.replace(/^\n|\n$/g, '').split('\n')
    lines.forEach((line, li) => {
      const b = /^\s*[-•]\s+(.*)$/.exec(line)
      const o = /^\s*\d+[.)]\s+(.*)$/.exec(line)
      const type = b ? 'ul' : o ? 'ol' : null
      if (type) {
        if (list && list.type !== type) flush()
        list = list ?? { type, items: [] }
        list.items.push((b ?? o)[1])
        return
      }
      flush()
      if (line === '' && lines.length === 1) return
      out.push(<span key={`t${si}-${li}`} className="tc-line"><Inline text={line} q={q} go={go} />{'\n'}</span>)
    })
    flush()
  })
  return out
}

/** Preview cards under a message: every card and request it mentions, and the first link. */
export function Previews({ text = '' }) {
  const go = useRefNav()
  const refs = [...text.matchAll(/\{(card:|ticket:)([^}]+)\}/g)]
  const url = /https?:\/\/[^\s<>]+/.exec(text.replace(/```[\s\S]*?```/g, ''))?.[0]
  if (!refs.length && !url) return null
  let host = ''
  let path = ''
  if (url) { try { const u = new URL(url); host = u.host; path = u.pathname } catch { /* not a full link */ } }
  const meta = url ? (LINK_META[url.replace(/[.,)]+$/, '')] ?? LINK_META[`https://${host}`]) : null
  return (
    <div className="tc-previews">
      {refs.map((m, i) => {
        const [id, title] = m[2].split('|')
        const isCard = m[1] === 'card:'
        const Icon = isCard ? SquareKanban : Ticket
        return (
          <button type="button" key={`${id}-${i}`} className="tc-preview" onClick={() => go(isCard ? 'card' : 'ticket', id)}>
            <Icon size={16} strokeWidth={SW} aria-hidden="true" />
            <span className="grow">
              <span className="tc-preview__title truncate">{title ?? id}</span>
              <span className="tc-preview__meta">{isCard ? `Card ${id} · open on board` : `Request ${id} · open in Requests`}</span>
            </span>
          </button>
        )
      })}
      {url && host && (
        <a className="tc-preview" href={url} target="_blank" rel="noreferrer">
          <Globe size={16} strokeWidth={SW} aria-hidden="true" />
          <span className="grow">
            <span className="tc-preview__title truncate">{meta?.title ?? `${host}${path === '/' ? '' : path}`}</span>
            <span className="tc-preview__meta truncate">{meta?.desc ?? host}</span>
          </span>
        </a>
      )}
    </div>
  )
}

/** Do I follow this thread? Yes when I started it or replied, unless I chose otherwise. */
export const isFollowing = (m) => m.following ?? (m.who === ME || (m.thread ?? []).some((r) => r.who === ME))
export const mentionsMe = (text = '') => text.includes(`{@${ME}}`)
/** Time shown in lists: the clock time today, otherwise the day. */
export const when = (m) => (!m ? '' : m.day === 'Today' ? m.time : m.day)
