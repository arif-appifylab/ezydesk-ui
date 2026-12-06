// Threads, Mentions and Saved: messages from every conversation the viewer is in.
import { ArrowLeft, MessagesSquare, AtSign, Bookmark, BookmarkCheck } from 'lucide-react'
import { Button, Empty } from '../../components/ui'
import { useStore } from '../settings/toast'
import { chat, isMember, convLabel, setPane, toggleSave } from './store'
import { ConvAvatar, summary, isFollowing, mentionsMe, when, first } from './parts'

const VIEW = {
  threads: { title: 'Threads', icon: MessagesSquare, sub: 'Threads you started, replied to or follow.', none: 'No threads yet', hint: 'Reply to a message to start a thread. It will show here.' },
  mentions: { title: 'Mentions', icon: AtSign, sub: 'Messages where a teammate mentioned you.', none: 'No mentions yet', hint: 'When someone writes @Rafi in a room, the message shows here.' },
  saved: { title: 'Saved', icon: Bookmark, sub: 'Messages you saved for later. Only you see this list.', none: 'Nothing saved', hint: 'Use the bookmark on a message to keep it here.' },
}

export function ListView({ view, goConv, onBack }) {
  const [s] = useStore(chat)
  const v = VIEW[view]
  const convs = Object.values(s.convs).filter((c) => !c.archived && isMember(c))
  const items = []
  convs.forEach((c) => c.messages.forEach((m) => {
    if (m.event || m.deleted) return
    if (view === 'threads' && m.thread?.length && isFollowing(m)) items.push({ c, m, last: m.thread[m.thread.length - 1] })
    if (view === 'saved' && m.saved) items.push({ c, m })
    if (view === 'mentions') {
      if (mentionsMe(m.text)) items.push({ c, m })
      ;(m.thread ?? []).forEach((r) => { if (mentionsMe(r.text)) items.push({ c, m, reply: r }) })
    }
  }))
  const order = (x) => ((x.reply ?? x.last ?? x.m).day === 'Yesterday' ? 0 : 1440) + Number(((x.reply ?? x.last ?? x.m).time ?? '00:00').replace(':', '.')) * 60
  items.sort((a, b) => order(b) - order(a))
  const open = ({ c, m, reply }) => {
    if (view === 'threads' || reply) setPane({ conv: c.id, type: 'thread', id: m.id })
    goConv(c.id, m.id)
  }
  return (
    <section className="tc-main" aria-label={v.title}>
      <header className="tc-head">
        <Button className="tc-back" size="sm" variant="ghost" iconOnly icon={ArrowLeft} aria-label="Back to conversations" onClick={onBack} />
        <span className="tc-tile" style={{ width: 32, height: 32 }}><v.icon size={16} strokeWidth={1.8} aria-hidden="true" /></span>
        <div className="grow tc-head__text"><b>{v.title}</b><div className="tc-meta truncate">{v.sub}</div></div>
      </header>
      <div className="tc-stream tc-viewlist">
        {items.length ? items.map((it) => {
          const { c, m, reply, last } = it
          const shown = reply ?? m
          return (
            <div key={`${c.id}-${m.id}-${reply?.id ?? ''}`} className="tc-viewrow">
              <button type="button" className="tc-viewrow__main" onClick={() => open(it)}>
                <ConvAvatar conv={c} size={36} />
                <span className="grow">
                  <span className="tc-viewrow__top"><b className="truncate">{convLabel(c)}</b><span className="tc-meta truncate">{shown.who ?? shown.bot}{reply ? ' · in a thread' : ''}</span><span className="tc-time">{when({ day: reply ? 'Today' : m.day, time: shown.time })}</span></span>
                  <span className="tc-viewrow__text">{summary(shown)}</span>
                  {view === 'threads' && <span className="tc-meta">{m.thread.length} {m.thread.length === 1 ? 'reply' : 'replies'} · last from {first(last.who)} at <span className="mono">{last.time}</span></span>}
                </span>
              </button>
              {view === 'saved' && <Button size="sm" variant="ghost" iconOnly icon={BookmarkCheck} aria-label="Remove from saved" onClick={() => toggleSave(c.id, m.id)} />}
            </div>
          )
        }) : <Empty icon={v.icon} title={v.none}>{v.hint}</Empty>}
      </div>
    </section>
  )
}
