// The middle pane: header, join screen or timeline, join requests for admins, composer.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowDown, Search, Pin, Files, Users, Bell, BellOff, Settings, MoreHorizontal, Mail, Clock, LogOut, Ban, X, Lock, Globe, UserPlus, Archive,
} from 'lucide-react'
import { Button, Chip, Avatar, AvatarStack, MenuItem, MenuSep, Input, Textarea, Field, Alert, Empty, cx } from '../../components/ui'
import { useStore } from '../settings/toast'
import { useToast } from '../projects/toast'
import { ME } from './data'
import {
  chat, isMember, isAdmin, convLabel, setActive, markRead, markUnread, setMuted, setBlocked, setPane, sendMessage, retryMessage, editMessage,
  deleteMessage, react, togglePin, toggleSave, votePoll, scheduleMessage, joinRoom, leaveRoom, requestJoin, withdrawRequest, acceptRequest, declineRequest,
} from './store'
import { Pop, ConvAvatar, RoomTile, SW, plain, toEditable, person } from './parts'
import { MessageRow, Typing } from './Message'
import { Composer, stampLabel, dueFromStamp } from './Composer'
import { ConfirmModal, RoomSettingsModal, ForwardModal, TaskModal, LinkModal, ReactorsModal, ScheduledModal } from './Dialogs'
import { RightPane } from './RightPane'

const minutes = (m) => Number(m.time.slice(0, 2)) * 60 + Number(m.time.slice(3))

function JoinScreen({ conv, show }) {
  const [note, setNote] = useState('')
  const isPrivate = conv.type === 'private'
  return (
    <div className="tc-join">
      <div className="tc-join__card">
        <RoomTile room={conv} size={56} />
        <h2 className="ez-section-title">#{conv.name}</h2>
        <Chip>{isPrivate ? <Lock size={12} strokeWidth={SW} aria-hidden="true" /> : <Globe size={12} strokeWidth={SW} aria-hidden="true" />}{isPrivate ? 'Private room' : 'Public room'}</Chip>
        {conv.topic && <p className="tc-join__topic">{conv.topic}</p>}
        <div className="row tc-meta"><AvatarStack names={conv.members.slice(0, 4)} size={24} /><span>{conv.members.length} members · owner {conv.owner}</span></div>
        {!isPrivate ? (
          <>
            <p className="tc-meta">Join to read the messages and post.</p>
            <Button variant="primary" icon={UserPlus} onClick={() => { joinRoom(conv.id); show(`You joined #${conv.name}`) }}>Join room</Button>
          </>
        ) : conv.myRequest ? (
          <>
            <Alert tone="info">Request pending since <span className="mono">{conv.myRequest.at}</span>. {conv.owner} and the room admins can accept it.</Alert>
            {conv.myRequest.note && <div className="tc-quote tc-join__note"><b>Your note</b> <span>{conv.myRequest.note}</span></div>}
            <Button onClick={() => { withdrawRequest(conv.id); show('Request withdrawn') }}>Withdraw request</Button>
          </>
        ) : (
          <>
            <p className="tc-meta">Only members see the messages in this room.</p>
            <div className="tc-join__form">
              <Field label="Note for the admins (optional)"><Textarea rows={2} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Why you would like to join" /></Field>
            </div>
            <Button variant="primary" icon={UserPlus} onClick={() => { requestJoin(conv.id, note); show(`Request sent to the admins of #${conv.name}`) }}>Request to join</Button>
          </>
        )}
      </div>
    </div>
  )
}

/** conv: the open conversation. at: message id to jump to. goConv(id, at): open another conversation. onBack: phone back button. */
export function ChatView({ conv, at, goConv, onBack, onGone }) {
  const [s] = useStore(chat)
  const [toast, show] = useToast()
  const member = isMember(conv)
  const admin = isAdmin(conv)
  const isDm = conv.kind === 'dm'
  const other = isDm ? person(conv.name) : null
  const [q, setQ] = useState('')
  const [searching, setSearching] = useState(false)
  const [editing, setEditing] = useState(null)
  const [dlg, setDlg] = useState(null) // { type, m?, kind?, tab? }
  const [mark] = useState(() => conv.unreadFrom) // where "New" starts for this visit
  const [away, setAway] = useState(false)
  const [flash, setFlash] = useState(null)
  const stream = useRef(null)
  const nearBottom = useRef(true)
  const pane = s.pane?.conv === conv.id && member ? s.pane : null
  const typing = member ? (s.typing[conv.id] ?? []) : []
  const scheduled = s.scheduled.filter((x) => x.convId === conv.id)
  const canPost = member && !conv.blocked && !conv.archived

  // While this conversation is on screen, what arrives in it is read.
  useEffect(() => {
    if (!member) return undefined
    setActive(conv.id)
    markRead(conv.id)
    return () => setActive(null)
  }, [conv.id, member])

  const toBottom = () => { const el = stream.current; if (el) { el.scrollTop = el.scrollHeight; nearBottom.current = true; setAway(false) } }
  useLayoutEffect(() => { toBottom() }, [member])
  const lastMsg = conv.messages[conv.messages.length - 1]
  useEffect(() => {
    if (nearBottom.current || lastMsg?.who === ME) toBottom()
  }, [lastMsg?.id, typing.length])
  useEffect(() => {
    if (!at || !member) return undefined
    const el = stream.current?.querySelector(`[data-mid="${String(at).replace(/"/g, '')}"]`)
    if (!el) return undefined
    el.scrollIntoView({ block: 'center' })
    setFlash(at)
    const t = setTimeout(() => setFlash(null), 2400)
    return () => clearTimeout(t)
  }, [at, member, conv.id])
  const onScroll = (e) => {
    const el = e.currentTarget
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight
    nearBottom.current = gap < 120
    setAway(gap > 320)
  }

  const togglePane = (type) => setPane(pane?.type === type ? null : { conv: conv.id, type })
  const on = {
    thread: (id) => setPane({ conv: conv.id, type: 'thread', id }),
    react: (id, k) => react(conv.id, id, k),
    pin: (id) => { const m = conv.messages.find((x) => x.id === id); togglePin(conv.id, id); show(m?.pinned ? 'Message unpinned' : 'Message pinned', m?.pinned ? undefined : { label: 'See pinned', onClick: () => setPane({ conv: conv.id, type: 'pins' }) }) },
    save: (id) => { const m = conv.messages.find((x) => x.id === id); toggleSave(conv.id, id); show(m?.saved ? 'Removed from saved' : 'Saved for later') },
    task: (m) => setDlg({ type: 'task', m }),
    link: (m, kind) => {
      if (kind !== 'copy') { setDlg({ type: 'link', m, kind }); return }
      const where = isDm ? `dm=${encodeURIComponent(conv.name)}` : `r=${conv.id}`
      navigator.clipboard?.writeText(`https://desk.acme.com/#/messages/chat?${where}&at=${m.id}`).catch(() => {})
      show('Link to message copied')
    },
    forward: (m) => setDlg({ type: 'forward', m }),
    edit: (m) => setEditing({ id: m.id, ...toEditable(m.text) }),
    remove: (m) => (m.status === 'failed' ? deleteMessage(conv.id, m.id) : setDlg({ type: 'delete', m })),
    retry: (id) => retryMessage(conv.id, id),
    vote: (id, opt) => votePoll(conv.id, id, opt),
    reactors: (m) => setDlg({ type: 'reactors', m }),
    openConv: goConv,
  }

  // ---- timeline rows
  const term = q.trim().toLowerCase()
  const list = term
    ? conv.messages.filter((m) => !m.event && !m.deleted && `${plain(m.text ?? '')} ${m.poll?.q ?? ''} ${(m.files ?? []).map((f) => f.name).join(' ')}`.toLowerCase().includes(term))
    : conv.messages
  const seen = [...conv.messages].reverse().find((m) => m.who === ME && m.status === 'sent' && !m.deleted && m.seenBy?.length)
  const receipt = !seen ? null : isDm ? { label: 'Seen' } : { label: `Seen by ${seen.seenBy.length}`, names: seen.seenBy }
  const rows = []
  list.forEach((m, i) => {
    const prev = list[i - 1]
    if (!prev || prev.day !== m.day) rows.push(<div key={`d-${m.id}`} className="tc-day"><span>{m.day}</span></div>)
    const isNew = !term && mark === m.id
    if (isNew) rows.push(<div key={`n-${m.id}`} className="tc-new"><span>New</span></div>)
    const grouped = !term && !isNew && prev && prev.day === m.day && !m.event && !prev.event && !m.bot && !prev.bot && prev.who === m.who && !prev.deleted && minutes(m) - minutes(prev) < 6
    rows.push(<MessageRow key={m.id} m={m} conv={conv} grouped={!!grouped} q={term ? q.trim() : ''} flash={flash === m.id} canPost={canPost}
      receipt={seen?.id === m.id && !term ? receipt : null} on={on} />)
  })

  const liveDlgMsg = dlg?.m ? (conv.messages.find((x) => x.id === dlg.m.id) ?? dlg.m) : null
  const sub = isDm
    ? `${other?.role ?? 'Teammate'} · ${other?.shift ?? ''} shift · ${other?.status ?? 'offline'}`
    : conv.topic || `${conv.members.length} members`

  return (
    <>
      <section className="tc-main" aria-label={convLabel(conv)}>
        <header className="tc-head">
          <Button className="tc-back" size="sm" variant="ghost" iconOnly icon={ArrowLeft} aria-label="Back to conversations" onClick={onBack} />
          <ConvAvatar conv={conv} size={32} />
          <div className="grow tc-head__text">
            <div className="row tc-head__name"><b className="truncate">{conv.name}</b>{conv.muted && <BellOff size={14} strokeWidth={SW} className="tc-icon" aria-label="Muted" />}</div>
            <div className="tc-meta truncate">{sub}</div>
          </div>
          {member && !conv.archived && (
            <div className="tc-head__actions">
              <Button size="sm" variant="ghost" iconOnly icon={Search} aria-label="Search in conversation" aria-pressed={searching} className={cx(searching && 'tc-on')} onClick={() => { setSearching((x) => !x); setQ('') }} />
              <Button size="sm" variant="ghost" iconOnly icon={Pin} aria-label="Pinned messages" aria-pressed={pane?.type === 'pins'} className={cx('tc-hide-sm', pane?.type === 'pins' && 'tc-on')} onClick={() => togglePane('pins')} />
              <Button size="sm" variant="ghost" iconOnly icon={Files} aria-label="Files" aria-pressed={pane?.type === 'files'} className={cx('tc-hide-sm', pane?.type === 'files' && 'tc-on')} onClick={() => togglePane('files')} />
              {!isDm && <Button size="sm" variant="ghost" iconOnly icon={Users} aria-label="Members" aria-pressed={pane?.type === 'members'} className={cx('tc-hide-sm', pane?.type === 'members' && 'tc-on')} onClick={() => togglePane('members')} />}
              <Button size="sm" variant="ghost" iconOnly icon={conv.muted ? BellOff : Bell} aria-label={conv.muted ? 'Unmute conversation' : 'Mute conversation'} className="tc-hide-sm"
                onClick={() => { setMuted(conv.id, !conv.muted); show(conv.muted ? 'Conversation unmuted' : 'Conversation muted. No unread count will show.') }} />
              {admin && <Button size="sm" variant="ghost" iconOnly icon={Settings} aria-label="Room settings" className="tc-hide-sm" onClick={() => setDlg({ type: 'settings', tab: 'general' })} />}
              <Pop width={230} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More" />}>
                <MenuItem className="tc-only-sm" icon={Pin} onClick={() => togglePane('pins')}>Pinned messages</MenuItem>
                <MenuItem className="tc-only-sm" icon={Files} onClick={() => togglePane('files')}>Files</MenuItem>
                {!isDm && <MenuItem className="tc-only-sm" icon={Users} onClick={() => togglePane('members')}>Members</MenuItem>}
                <MenuItem className="tc-only-sm" icon={conv.muted ? Bell : BellOff} onClick={() => setMuted(conv.id, !conv.muted)}>{conv.muted ? 'Unmute' : 'Mute'}</MenuItem>
                {admin && <MenuItem className="tc-only-sm" icon={Settings} onClick={() => setDlg({ type: 'settings', tab: 'general' })}>Room settings</MenuItem>}
                <MenuItem icon={Mail} onClick={() => { markUnread(conv.id); show('Marked as unread') }} disabled={!conv.messages.length}>Mark as unread</MenuItem>
                <MenuItem icon={Clock} onClick={() => setDlg({ type: 'scheduled' })}>Scheduled messages</MenuItem>
                <MenuSep />
                {isDm
                  ? <MenuItem icon={Ban} danger onClick={() => (conv.blocked ? (setBlocked(conv.id, false), show(`${conv.name} unblocked`)) : setDlg({ type: 'block' }))}>{conv.blocked ? `Unblock ${conv.name}` : `Block ${conv.name}`}</MenuItem>
                  : <MenuItem icon={LogOut} danger onClick={() => setDlg({ type: 'leave' })}>Leave room</MenuItem>}
              </Pop>
            </div>
          )}
        </header>

        {conv.archived ? (
          <div className="tc-join"><Empty icon={Archive} title="This room was archived">Nobody can post here any more.</Empty></div>
        ) : !member ? <JoinScreen conv={conv} show={show} /> : (
          <>
            {searching && (
              <div className="tc-searchbar">
                <Input icon={Search} autoFocus placeholder={`Search in ${convLabel(conv)}`} aria-label={`Search in ${convLabel(conv)}`} value={q} onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setSearching(false); setQ('') } }} />
                {term && <span className="tc-meta"><span className="mono">{list.length}</span> {list.length === 1 ? 'result' : 'results'}</span>}
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Close search" onClick={() => { setSearching(false); setQ('') }} />
              </div>
            )}
            {admin && conv.requests.length > 0 && (
              <div className="tc-requests" aria-label="Requests to join">
                {conv.requests.map((r) => (
                  <div key={r.who} className="tc-request">
                    <Avatar name={r.who} size={32} presence={person(r.who)?.status} />
                    <div className="grow">
                      <div className="tc-request__line"><b>{r.who}</b> asked to join <span className="tc-time">{r.at}</span></div>
                      <div className="tc-meta truncate">{r.note || `${person(r.who)?.role ?? 'Teammate'} · no note`}</div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => { declineRequest(conv.id, r.who); show(`Request from ${r.who} declined`) }}>Decline</Button>
                    <Button size="sm" onClick={() => { acceptRequest(conv.id, r.who); show(`${r.who} is now in #${conv.name}`) }}>Accept</Button>
                  </div>
                ))}
              </div>
            )}

            <div className="tc-streamwrap">
              <div className="tc-stream" ref={stream} onScroll={onScroll}>
                {!term && (
                  <div className="tc-intro">
                    <ConvAvatar conv={conv} size={44} />
                    <b className="ez-section-title">{convLabel(conv)}</b>
                    <span className="tc-meta">{isDm ? `Direct messages between you and ${conv.name}.` : `${conv.type === 'private' ? 'Private' : 'Public'} room with ${conv.members.length} members. Owner: ${conv.owner}.`}</span>
                  </div>
                )}
                {rows}
                {term && !list.length && <Empty icon={Search} title="No messages found">Nothing in this conversation matches "{q.trim()}".</Empty>}
                {!term && <Typing names={typing} />}
              </div>
              {away && <button type="button" className="tc-jump" onClick={toBottom}><ArrowDown size={14} strokeWidth={SW} aria-hidden="true" />Jump to latest</button>}
            </div>

            <div className="tc-foot">
              {scheduled.length > 0 && (
                <button type="button" className="tc-schedstrip" onClick={() => setDlg({ type: 'scheduled' })}>
                  <Clock size={14} strokeWidth={SW} aria-hidden="true" />
                  <span className="grow">{scheduled.length === 1 ? `1 message scheduled for ${scheduled[0].label}` : `${scheduled.length} messages scheduled`}</span>
                  <span className="tc-linkbtn">See scheduled</span>
                </button>
              )}
              {conv.blocked ? (
                <div className="tc-blocked">
                  <Ban size={16} strokeWidth={SW} aria-hidden="true" />
                  <span className="grow">You blocked {conv.name}. Unblock to send messages.</span>
                  <Button size="sm" onClick={() => { setBlocked(conv.id, false); show(`${conv.name} unblocked`) }}>Unblock</Button>
                </div>
              ) : (
                <Composer key={conv.id} conv={conv} draftKey={conv.id} placeholder={`Message ${convLabel(conv)}`}
                  onSend={(payload) => { setQ(''); setSearching(false); sendMessage(conv.id, payload) }}
                  onSchedule={(text, stamp) => { scheduleMessage(conv.id, text, stampLabel(stamp), dueFromStamp(stamp)); show(`Message scheduled for ${stampLabel(stamp)}`, { label: 'See scheduled', onClick: () => setDlg({ type: 'scheduled' }) }) }}
                  editing={editing} onCancelEdit={() => setEditing(null)}
                  onSaveEdit={(text) => { editMessage(conv.id, editing.id, text); setEditing(null) }} />
              )}
            </div>
          </>
        )}
      </section>

      {pane && <RightPane conv={conv} pane={pane} goConv={goConv} show={show} canPost={canPost} onSettings={(tab) => setDlg({ type: 'settings', tab })} />}

      {dlg?.type === 'task' && <TaskModal m={liveDlgMsg} conv={conv} show={show} onClose={() => setDlg(null)} />}
      {dlg?.type === 'link' && <LinkModal m={liveDlgMsg} kind={dlg.kind} conv={conv} show={show} onClose={() => setDlg(null)} />}
      {dlg?.type === 'forward' && <ForwardModal m={liveDlgMsg} from={conv} show={show} goConv={goConv} onClose={() => setDlg(null)} />}
      {dlg?.type === 'reactors' && <ReactorsModal m={liveDlgMsg} onClose={() => setDlg(null)} />}
      {dlg?.type === 'scheduled' && <ScheduledModal conv={conv} show={show} onClose={() => setDlg(null)} />}
      {dlg?.type === 'settings' && admin && <RoomSettingsModal conv={conv} tab={dlg.tab} show={show} onClose={() => setDlg(null)} onArchived={(c) => { setDlg(null); onGone?.(`#${c.name} archived`) }} />}
      <ConfirmModal open={dlg?.type === 'delete'} onClose={() => setDlg(null)} title="Delete this message?" action="Delete message" danger
        onConfirm={() => { if (editing?.id === dlg.m.id) setEditing(null); deleteMessage(conv.id, dlg.m.id); show('Message deleted') }}>
        It is removed for everyone in {convLabel(conv)}. This cannot be undone.
      </ConfirmModal>
      <ConfirmModal open={dlg?.type === 'leave'} onClose={() => setDlg(null)} title={`Leave #${conv.name}?`} action="Leave room" danger
        onConfirm={() => { leaveRoom(conv.id); setPane(null); show(`You left #${conv.name}`) }}>
        {conv.owner === ME ? `You own this room. ${conv.admins[0] ?? conv.members.find((w) => w !== ME) ?? 'Nobody'} becomes the owner. ` : ''}
        {conv.type === 'private' ? 'This room is private, so you will need to ask to join again.' : 'This room is public, so you can join again at any time.'}
      </ConfirmModal>
      <ConfirmModal open={dlg?.type === 'block'} onClose={() => setDlg(null)} title={`Block ${conv.name}?`} action={`Block ${first(conv.name)}`} danger
        onConfirm={() => { setBlocked(conv.id, true); show(`${conv.name} blocked`) }}>
        You will not get direct messages from {conv.name}, and you cannot write to them until you unblock. Rooms you share are not affected.
      </ConfirmModal>
      {toast}
    </>
  )
}

function first(name = '') { return name.split(' ')[0] }
