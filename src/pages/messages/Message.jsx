// One row in a conversation: a system event, a bot post or a person's message with everything attached to it.
import { useEffect, useState } from 'react'
import {
  Pin, Bookmark, BookmarkCheck, MessageSquareReply, ListPlus, Link2, MoreHorizontal, SmilePlus, Forward, Pencil, Trash2,
  SquareKanban, Ticket, Contact, Bot, GitPullRequest, Play, Pause, CircleAlert, RotateCw, CheckCheck, Check, Users, FileText,
  ChartColumn, CornerUpRight,
} from 'lucide-react'
import { Button, Tag, Avatar, AvatarStack, MenuItem, MenuLabel, MenuSep, cx } from '../../components/ui'
import { ME } from './data'
import { Pop, Rich, Previews, REACT, REACT_LABEL, FILE_ICON, SW, mmss, first } from './parts'

/** Voice message: play / pause with a simulated position. */
export function VoiceNote({ secs }) {
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setPos((p) => {
      if (p + 0.25 >= secs) { setPlaying(false); return 0 }
      return p + 0.25
    }), 250)
    return () => clearInterval(t)
  }, [playing, secs])
  const bars = Array.from({ length: 28 }, (_, i) => 5 + ((i * 7 + secs * 3) % 13))
  return (
    <div className="tc-voice">
      <Button size="sm" variant="secondary" iconOnly icon={playing ? Pause : Play} aria-label={playing ? 'Pause voice message' : 'Play voice message'} onClick={() => setPlaying((p) => !p)} />
      <span className="tc-voice__bars" aria-hidden="true">
        {bars.map((h, i) => <i key={i} style={{ height: h }} className={i / bars.length < pos / secs ? 'on' : undefined} />)}
      </span>
      <span className="tc-time">{mmss(playing || pos ? pos : secs)}</span>
    </div>
  )
}

export function FileList({ files }) {
  if (!files?.length) return null
  return (
    <div className="tc-files">
      {files.map((f, i) => {
        if (f.kind === 'image' && f.url) return <a key={i} className="tc-media" href={f.url} target="_blank" rel="noreferrer" title={f.name}><img src={f.url} alt={f.name} /></a>
        if (f.kind === 'video' && f.url) return <video key={i} className="tc-media" src={f.url} controls aria-label={f.name} />
        const Icon = FILE_ICON[f.kind] ?? FileText
        return (
          <span key={i} className="tc-file">
            <Icon size={16} strokeWidth={SW} aria-hidden="true" />
            <span><span className="tc-file__name">{f.name}</span><span className="tc-file__size">{f.size}</span></span>
          </span>
        )
      })}
    </div>
  )
}

function Poll({ poll, onVote }) {
  const total = poll.options.reduce((a, o) => a + o.votes.length, 0)
  return (
    <div className="tc-poll">
      <div className="tc-poll__q"><ChartColumn size={14} strokeWidth={SW} aria-hidden="true" />{poll.q}</div>
      {poll.options.map((o) => {
        const pct = total ? Math.round((o.votes.length / total) * 100) : 0
        const mine = o.votes.includes(ME)
        return (
          <button type="button" key={o.id} className={cx('tc-poll__opt', mine && 'mine')} onClick={() => onVote?.(o.id)} disabled={!onVote}
            title={o.votes.length ? o.votes.join(', ') : 'No votes yet'} aria-pressed={mine}>
            <span className="tc-poll__bar" style={{ width: `${pct}%` }} />
            <span className="tc-poll__text">{mine && <Check size={12} strokeWidth={2.4} aria-hidden="true" />}{o.text}</span>
            <span className="tc-time">{pct}%</span>
          </button>
        )
      })}
      <div className="tc-meta">{total} {total === 1 ? 'vote' : 'votes'}{onVote ? ' · pick one, tap again to remove' : ''}</div>
    </div>
  )
}

function Forwarded({ fwd, onOpen }) {
  return (
    <div className="tc-fwd">
      <div className="tc-fwd__head">
        <CornerUpRight size={12} strokeWidth={SW} aria-hidden="true" />
        <span>Forwarded from {onOpen ? <button type="button" className="tc-linkbtn" onClick={onOpen}>{fwd.from}</button> : fwd.from}</span>
      </div>
      <div className="tc-fwd__who"><b>{fwd.who}</b><span className="tc-time">{fwd.time}</span></div>
      {fwd.text && <div className="tc-text"><Rich text={fwd.text} /></div>}
      {fwd.voice && <VoiceNote secs={fwd.voice.secs} />}
      {fwd.poll && <div className="tc-meta">Poll: {fwd.poll.q}</div>}
      <FileList files={fwd.files} />
    </div>
  )
}

/**
 * m: message. conv: its conversation. grouped: follows a message from the same sender (no avatar or name).
 * receipt: { label, names } shown under the viewer's last message. on: handlers (thread, react, pin, save, task, link,
 * forward, edit, remove, retry, vote, reactors, openConv). compact: used in panes and lists (no hover actions).
 */
export function MessageRow({ m, conv, grouped, q, flash, receipt, on = {}, compact, canPost = true }) {
  if (m.event) return <div className="ez-event tc-event" data-mid={m.id}><span>{m.event}</span><span className="tc-time">{m.time}</span></div>
  const mine = m.who === ME
  const bot = !!m.bot
  const BotIcon = m.bot === 'GitHub' ? GitPullRequest : Bot
  const name = m.bot ?? m.who
  const failed = m.status === 'failed'
  const reactions = Object.entries(m.reactions ?? {})
  const actions = !compact && !m.deleted && !failed
  return (
    <div className={cx('tc-msg', grouped && 'tc-msg--grouped', m.pinned && 'tc-msg--pinned', flash && 'tc-msg--flash', failed && 'tc-msg--failed')} data-mid={m.id}>
      <div className="tc-msg__gutter">
        {grouped ? <span className="tc-time tc-msg__hovertime">{m.time}</span>
          : bot ? <span className="tc-bot"><BotIcon size={16} strokeWidth={SW} aria-hidden="true" /></span>
            : <Avatar name={m.who} size={32} />}
      </div>
      <div className="tc-msg__body">
        {m.pinned && !compact && <div className="tc-pinlabel"><Pin size={12} strokeWidth={SW} aria-hidden="true" />Pinned</div>}
        {!grouped && (
          <div className="tc-msg__head">
            <b>{name}</b>
            {bot && <span className="tc-meta">App</span>}
            <span className="tc-time">{m.day && compact ? `${m.day} ` : ''}{m.time}</span>
            {m.edited && <span className="tc-meta">edited</span>}
            {m.saved && <span className="tc-meta tc-saved"><BookmarkCheck size={12} strokeWidth={SW} aria-hidden="true" />Saved</span>}
          </div>
        )}
        {m.deleted ? <div className="tc-text tc-deleted">Message deleted</div> : (
          <>
            {m.fromBoard && <div className="tc-meta">Posted from the card</div>}
            {m.text && <div className="tc-text"><Rich text={m.text} q={q} />{grouped && m.edited && <span className="tc-meta"> edited</span>}</div>}
            {m.summary && <ul className="tc-summary">{m.summary.map((s) => <li key={s}>{s}</li>)}</ul>}
            {m.fwd && <Forwarded fwd={m.fwd} onOpen={on.openConv && m.fwd.fromId ? () => on.openConv(m.fwd.fromId, m.fwd.mid) : undefined} />}
            {!compact && m.text && <Previews text={m.text} />}
            {m.voice && <VoiceNote secs={m.voice.secs} />}
            {m.poll && <Poll poll={m.poll} onVote={!compact && canPost && on.vote ? (id) => on.vote(m.id, id) : undefined} />}
            <FileList files={m.files} />
          </>
        )}
        {(reactions.length > 0 || m.task || m.links?.length > 0) && (
          <div className="tc-tags">
            {reactions.map(([k, who]) => {
              const Icon = REACT[k] ?? Check
              return (
                <button type="button" key={k} className={cx('tc-react', who.includes(ME) && 'mine')} title={`${REACT_LABEL[k] ?? k}: ${who.join(', ')}`}
                  onClick={() => on.react?.(m.id, k)} disabled={!on.react || !canPost}>
                  <Icon size={12} strokeWidth={SW} aria-hidden="true" />{who.length}
                </button>
              )
            })}
            {reactions.length > 0 && on.reactors && <button type="button" className="tc-react tc-react--who" onClick={() => on.reactors(m)} aria-label="See who reacted" title="See who reacted"><Users size={12} strokeWidth={SW} aria-hidden="true" /></button>}
            {m.task && <Tag className="tc-tag"><ListPlus size={12} strokeWidth={SW} aria-hidden="true" />{m.task}</Tag>}
            {m.links?.map((l) => <Tag key={l} className="tc-tag"><Link2 size={12} strokeWidth={SW} aria-hidden="true" /><span className="mono">{l}</span></Tag>)}
          </div>
        )}
        {!compact && m.thread?.length > 0 && (
          <button type="button" className="tc-threadlink" onClick={() => on.thread?.(m.id)}>
            <AvatarStack names={[...new Set(m.thread.map((r) => r.who))].slice(0, 3)} size={18} />
            <span><span className="mono">{m.thread.length}</span> {m.thread.length === 1 ? 'reply' : 'replies'}</span>
            <span className="tc-meta">Last reply <span className="mono">{m.thread[m.thread.length - 1].time}</span></span>
          </button>
        )}
        {m.status === 'sending' && <div className="tc-meta">Sending</div>}
        {failed && (
          <div className="tc-failed" role="alert">
            <CircleAlert size={14} strokeWidth={SW} aria-hidden="true" />
            <span>Not sent.</span>
            {on.retry && <button type="button" className="tc-linkbtn" onClick={() => on.retry(m.id)}><RotateCw size={12} strokeWidth={SW} aria-hidden="true" />Retry</button>}
            {on.remove && <button type="button" className="tc-linkbtn" onClick={() => on.remove(m)}>Delete</button>}
          </div>
        )}
        {receipt && (receipt.names
          ? (
            <Pop align="left" width={220} trigger={<button type="button" className="tc-receipt"><CheckCheck size={12} strokeWidth={SW} aria-hidden="true" />{receipt.label}</button>}>
              <MenuLabel>Seen by</MenuLabel>
              {receipt.names.map((nm) => <div key={nm} className="tc-poprow"><Avatar name={nm} size={24} /><span className="grow truncate">{nm}</span></div>)}
            </Pop>
          )
          : <div className="tc-receipt"><CheckCheck size={12} strokeWidth={SW} aria-hidden="true" />{receipt.label}</div>)}
      </div>
      {actions && (
        <div className="tc-actions">
          {canPost && (
            <Pop width={212} trigger={<Button size="sm" variant="ghost" iconOnly icon={SmilePlus} aria-label="Add reaction" />}>
              <div className="tc-reactpick">
                {Object.entries(REACT).map(([k, Icon]) => (
                  <button type="button" key={k} data-close className="vela-iconbtn vela-iconbtn--sm" onClick={() => on.react(m.id, k)} aria-label={REACT_LABEL[k]} title={REACT_LABEL[k]}><Icon strokeWidth={SW} aria-hidden="true" /></button>
                ))}
              </div>
            </Pop>
          )}
          <Button size="sm" variant="ghost" iconOnly icon={MessageSquareReply} aria-label="Reply in thread" onClick={() => on.thread(m.id)} />
          <Button size="sm" variant="ghost" iconOnly icon={Forward} aria-label="Forward" onClick={() => on.forward(m)} />
          <Button size="sm" variant="ghost" iconOnly icon={m.saved ? BookmarkCheck : Bookmark} aria-label={m.saved ? 'Remove from saved' : 'Save'} onClick={() => on.save(m.id)} />
          <Pop width={220} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More actions" />}>
            <MenuItem icon={Pin} onClick={() => on.pin(m.id)}>{m.pinned ? 'Unpin' : 'Pin to conversation'}</MenuItem>
            <MenuItem icon={ListPlus} onClick={() => on.task(m)}>Turn into task</MenuItem>
            {mine && !m.poll && !m.voice && <MenuItem icon={Pencil} onClick={() => on.edit(m)}>Edit message</MenuItem>}
            <MenuLabel>Link to</MenuLabel>
            <MenuItem icon={SquareKanban} onClick={() => on.link(m, 'card')}>Card</MenuItem>
            <MenuItem icon={Ticket} onClick={() => on.link(m, 'ticket')}>Request</MenuItem>
            <MenuItem icon={Contact} onClick={() => on.link(m, 'contact')}>Contact</MenuItem>
            <MenuItem icon={Link2} onClick={() => on.link(m, 'copy')}>Copy link</MenuItem>
            {mine && <><MenuSep /><MenuItem icon={Trash2} danger onClick={() => on.remove(m)}>Delete message</MenuItem></>}
          </Pop>
        </div>
      )}
    </div>
  )
}

/** "Lena is typing" line with three dots. */
export function Typing({ names }) {
  if (!names?.length) return null
  const who = names.length === 1 ? `${first(names[0])} is` : names.length === 2 ? `${first(names[0])} and ${first(names[1])} are` : 'Several people are'
  return (
    <div className="tc-typing" aria-live="polite">
      <span className="tc-dots" aria-hidden="true"><i /><i /><i /></span>{who} typing
    </div>
  )
}
