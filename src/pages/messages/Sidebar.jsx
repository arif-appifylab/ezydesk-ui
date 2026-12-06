// Left list: Threads / Mentions / Saved, one search, direct messages and rooms.
import { useState } from 'react'
import { Search, Plus, MessagesSquare, AtSign, Bookmark, BellOff, Bell, MoreHorizontal, Mail, MailOpen, X } from 'lucide-react'
import { Avatar, MenuItem, Empty, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { useStore } from '../settings/toast'
import { ME } from './data'
import { chat, isMember, convLabel, markRead, markUnread, setMuted } from './store'
import { Pop, ConvAvatar, SW, summary, plain, first, when, mentionsMe } from './parts'

const VIEWS = [
  { id: 'threads', label: 'Threads', icon: MessagesSquare },
  { id: 'mentions', label: 'Mentions', icon: AtSign },
  { id: 'saved', label: 'Saved', icon: Bookmark },
]

function preview(c, s, active) {
  const typing = s.typing[c.id] ?? []
  if (typing.length) return { text: `${first(typing[0])} is typing`, typing: true }
  if (c.kind === 'room' && !isMember(c)) return { text: c.myRequest ? 'Request pending' : c.topic || (c.type === 'private' ? 'Private room' : 'Public room') }
  const draft = !active && (s.drafts[c.id] ?? '').trim()
  if (draft) return { text: draft, draft: true }
  const last = c.messages[c.messages.length - 1]
  if (!last) return { text: c.kind === 'dm' ? 'No messages yet' : c.topic || 'No messages yet' }
  const who = last.event ? '' : last.who === ME ? 'You: ' : c.kind === 'room' ? `${first(last.who ?? last.bot)}: ` : ''
  return { text: `${who}${summary(last)}` }
}

function Row({ c, s, active, onOpen }) {
  const member = isMember(c)
  const p = preview(c, s, active)
  const last = c.messages[c.messages.length - 1]
  const unread = member && c.unread > 0
  return (
    <div className={cx('tc-row', active && 'on', unread && !c.muted && 'tc-row--unread')}>
      <button type="button" className="tc-row__main" onClick={onOpen} aria-current={active ? 'true' : undefined}>
        <ConvAvatar conv={c} size={36} />
        <span className="tc-row__text">
          <span className="tc-row__top">
            <span className="tc-row__name truncate">{c.name}</span>
            {c.muted && <BellOff size={12} strokeWidth={SW} className="tc-icon" aria-label="Muted" />}
            {member && <span className="tc-time tc-row__time">{when(last)}</span>}
          </span>
          <span className="tc-row__bottom">
            <span className={cx('tc-row__preview truncate', p.typing && 'typing')}>{p.draft && <span className="tc-draft">Draft: </span>}{p.text}</span>
            {unread && !c.muted && <span className="tc-pill" aria-label={`${c.unread} unread`}>{c.unread}</span>}
          </span>
        </span>
      </button>
      {member && (
        <Pop width={200} trigger={<button type="button" className="vela-iconbtn vela-iconbtn--sm tc-row__more" aria-label={`More for ${c.name}`}><MoreHorizontal strokeWidth={SW} aria-hidden="true" /></button>}>
          {c.unread > 0
            ? <MenuItem icon={MailOpen} onClick={() => markRead(c.id)}>Mark as read</MenuItem>
            : <MenuItem icon={Mail} onClick={() => markUnread(c.id)} disabled={!c.messages.length}>Mark as unread</MenuItem>}
          <MenuItem icon={c.muted ? Bell : BellOff} onClick={() => setMuted(c.id, !c.muted)}>{c.muted ? 'Unmute' : 'Mute'}</MenuItem>
        </Pop>
      )}
    </div>
  )
}

function snippet(text, q) {
  const t = plain(text).replace(/\s+/g, ' ')
  const i = t.toLowerCase().indexOf(q)
  if (i < 0) return t
  const from = Math.max(0, i - 24)
  return [from > 0 ? '…' : '', t.slice(from, i), <mark key="m" className="tc-hit">{t.slice(i, i + q.length)}</mark>, t.slice(i + q.length, i + q.length + 60)]
}

export function Sidebar({ sel, go, goConv, onNewRoom, onNewDm }) {
  const [s] = useStore(chat)
  const [q, setQ] = useState('')
  const all = Object.values(s.convs).filter((c) => !c.archived)
  const byTime = (a, b) => b.ts - a.ts
  const dms = all.filter((c) => c.kind === 'dm').sort(byTime)
  const mine = all.filter((c) => c.kind === 'room' && isMember(c)).sort(byTime)
  const other = all.filter((c) => c.kind === 'room' && !isMember(c)).sort((a, b) => a.name.localeCompare(b.name))
  const activeId = sel.kind === 'conv' ? sel.id : null
  const newMention = all.some((c) => isMember(c) && c.unread > 0 && c.messages.slice(Math.max(0, c.messages.findIndex((m) => m.id === c.unreadFrom))).some((m) => mentionsMe(m.text)))

  const term = q.trim().toLowerCase()
  let results = null
  if (term) {
    const convHits = all.filter((c) => c.name.toLowerCase().includes(term))
    const people = TEAM.filter((p) => p.name !== ME && p.name.toLowerCase().includes(term) && !s.convs[`dm:${p.name}`])
    const msgHits = []
    all.filter(isMember).forEach((c) => c.messages.forEach((m) => {
      if (!m.event && !m.deleted && msgHits.length < 40 && plain(m.text ?? '').toLowerCase().includes(term)) msgHits.push({ c, m })
    }))
    results = { convHits, people, msgHits }
  }

  return (
    <aside className="tc-list" aria-label="Conversations">
      <div className="tc-list__top">
        <div className="vela-input-group tc-search">
          <span className="vela-input-group__icon"><Search strokeWidth={SW} aria-hidden="true" /></span>
          <input className="vela-input vela-input--has-icon" placeholder="Search conversations and messages" aria-label="Search conversations and messages" value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setQ('')} />
          {q && <button type="button" className="vela-iconbtn vela-iconbtn--sm tc-search__clear" aria-label="Clear search" onClick={() => setQ('')}><X strokeWidth={SW} aria-hidden="true" /></button>}
        </div>
        {!term && (
          <nav className="tc-boxes" aria-label="Views">
            {VIEWS.map((v) => (
              <button type="button" key={v.id} className="tc-box" aria-current={sel.kind === 'view' && sel.view === v.id ? 'page' : undefined} onClick={() => go({ view: v.id })}>
                <v.icon size={18} strokeWidth={SW} aria-hidden="true" />
                <span>{v.label}</span>
                {v.id === 'mentions' && newMention && <span className="ez-unread-dot tc-box__dot" aria-label="New mention" />}
              </button>
            ))}
          </nav>
        )}
      </div>

      <div className="tc-list__scroll">
        {results ? (
          <>
            {results.convHits.length + results.people.length > 0 && <div className="tc-group"><span>Conversations</span></div>}
            {results.convHits.map((c) => <Row key={c.id} c={c} s={s} active={false} onOpen={() => { setQ(''); goConv(c.id) }} />)}
            {results.people.map((p) => (
              <div key={p.name} className="tc-row">
                <button type="button" className="tc-row__main" onClick={() => { setQ(''); go({ dm: p.name }) }}>
                  <Avatar name={p.name} size={36} presence={p.status} />
                  <span className="tc-row__text"><span className="tc-row__top"><span className="tc-row__name truncate">{p.name}</span></span><span className="tc-row__bottom"><span className="tc-row__preview truncate">{p.role} · start a conversation</span></span></span>
                </button>
              </div>
            ))}
            {results.msgHits.length > 0 && <div className="tc-group"><span>Messages</span></div>}
            {results.msgHits.map(({ c, m }) => (
              <div key={`${c.id}-${m.id}`} className="tc-row">
                <button type="button" className="tc-row__main" onClick={() => goConv(c.id, m.id)}>
                  <ConvAvatar conv={c} size={36} />
                  <span className="tc-row__text">
                    <span className="tc-row__top"><span className="tc-row__name truncate">{convLabel(c)}</span><span className="tc-time tc-row__time">{when(m)}</span></span>
                    <span className="tc-row__hit"><b>{first(m.who ?? m.bot)}:</b> {snippet(m.text, term)}</span>
                  </span>
                </button>
              </div>
            ))}
            {!results.convHits.length && !results.people.length && !results.msgHits.length && <Empty icon={Search} title="Nothing found">No conversation or message matches "{q.trim()}".</Empty>}
          </>
        ) : (
          <>
            <div className="tc-group">
              <span>Direct messages</span>
              <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label="New direct message" title="New direct message" onClick={onNewDm}><Plus strokeWidth={SW} aria-hidden="true" /></button>
            </div>
            {dms.map((c) => <Row key={c.id} c={c} s={s} active={activeId === c.id} onOpen={() => goConv(c.id)} />)}
            {!dms.length && <div className="tc-meta tc-list__none">No direct messages yet.</div>}
            <div className="tc-group">
              <span>Rooms</span>
              <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label="Create room" title="Create room" onClick={onNewRoom}><Plus strokeWidth={SW} aria-hidden="true" /></button>
            </div>
            {[...mine, ...other].map((c) => <Row key={c.id} c={c} s={s} active={activeId === c.id} onOpen={() => goConv(c.id)} />)}
          </>
        )}
      </div>
    </aside>
  )
}
