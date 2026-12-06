// Right pane: Pinned, Files, Members or a thread. Only one shows at a time.
import { X, Pin, PinOff, Files, FileText, Users, Bell, BellOff, ShieldCheck, ShieldOff, UserMinus, UserPlus, MessageSquare, MoreHorizontal, Trash2, CornerDownRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, Avatar, Chip, Empty, MenuItem, MenuSep } from '../../components/ui'
import { ME } from './data'
import { isAdmin, convLabel, setPane, togglePin, toggleFollow, addReply, deleteReply, acceptRequest, declineRequest, removeMember, setAdmin } from './store'
import { Pop, FILE_ICON, SW, person, isFollowing } from './parts'
import { MessageRow } from './Message'
import { Composer } from './Composer'

const TITLE = { pins: 'Pinned', files: 'Files', members: 'Members', thread: 'Thread' }

export function RightPane({ conv, pane, goConv, show, canPost, onSettings }) {
  const navigate = useNavigate()
  const close = () => setPane(null)
  const admin = isAdmin(conv)
  const root = pane.type === 'thread' ? conv.messages.find((m) => m.id === pane.id) : null
  const pins = conv.messages.filter((m) => m.pinned && !m.deleted)
  const files = conv.messages.flatMap((m) => (m.deleted ? [] : (m.files ?? []).map((f) => ({ ...f, who: m.who ?? m.bot, mid: m.id, at: m.day === 'Today' ? m.time : m.day }))))
  const following = root ? isFollowing(root) : false
  const jump = (mid) => goConv(conv.id, mid)

  return (
    <aside className="tc-pane" aria-label={TITLE[pane.type]}>
      <div className="tc-pane__head">
        <b className="ez-section-title">{TITLE[pane.type]}</b>
        <span className="tc-meta truncate">{convLabel(conv)}</span>
        <span className="grow" />
        {root && (
          <Button size="sm" variant="ghost" icon={following ? BellOff : Bell}
            onClick={() => { toggleFollow(conv.id, root.id, !following); show(following ? 'You will not be told about new replies' : 'You follow this thread. It shows under Threads.') }}>
            {following ? 'Unfollow' : 'Follow'}
          </Button>
        )}
        <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Close pane" onClick={close} />
      </div>

      <div className="tc-pane__body">
        {pane.type === 'thread' && (root ? (
          <>
            <MessageRow m={root} conv={conv} compact />
            <div className="tc-day"><span>{(root.thread ?? []).length ? `${root.thread.length} ${root.thread.length === 1 ? 'reply' : 'replies'}` : 'No replies yet'}</span></div>
            {(root.thread ?? []).map((r) => (
              <div key={r.id} className="tc-reply">
                <MessageRow m={r} conv={conv} compact />
                {r.who === ME && <Button className="tc-reply__del" size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Delete reply" onClick={() => { deleteReply(conv.id, root.id, r.id); show('Reply deleted') }} />}
              </div>
            ))}
          </>
        ) : <Empty icon={CornerDownRight} title="Message not found">The message this thread started from was deleted.</Empty>)}

        {pane.type === 'pins' && (pins.length ? pins.map((m) => (
          <div key={m.id} className="tc-pincard">
            <MessageRow m={m} conv={conv} compact />
            <div className="row tc-pincard__foot">
              <Button size="sm" variant="ghost" onClick={() => jump(m.id)}>Jump to message</Button>
              <Button size="sm" variant="ghost" icon={PinOff} onClick={() => { togglePin(conv.id, m.id); show('Message unpinned') }}>Unpin</Button>
            </div>
          </div>
        )) : <Empty icon={Pin} title="No pinned messages">Pin a message to keep it here.</Empty>)}

        {pane.type === 'files' && (files.length ? (
          <div className="tc-pane__pad stack sm">
            {files.map((f, i) => {
              const Icon = FILE_ICON[f.kind] ?? FileText
              return (
                <button type="button" key={`${f.mid}-${i}`} className="tc-filerow" onClick={() => jump(f.mid)} title="Jump to message">
                  {f.kind === 'image' && f.url ? <img className="tc-attach__thumb" src={f.url} alt="" /> : <span className="tc-filerow__icon"><Icon size={16} strokeWidth={SW} aria-hidden="true" /></span>}
                  <span className="grow"><span className="tc-file__name truncate">{f.name}</span><span className="tc-meta truncate"><span className="mono">{f.size}</span> · {f.who} · {f.at}</span></span>
                </button>
              )
            })}
          </div>
        ) : <Empty icon={Files} title="No files yet">Files shared in this conversation show here.</Empty>)}

        {pane.type === 'members' && (
          <div className="tc-pane__pad stack">
            {admin && conv.requests.length > 0 && (
              <div>
                <div className="ez-overline tc-label">Requests to join</div>
                {conv.requests.map((r) => (
                  <div key={r.who} className="tc-member tc-member--request">
                    <Avatar name={r.who} size={32} presence={person(r.who)?.status} />
                    <span className="grow"><span className="tc-person__name">{r.who}</span><span className="tc-meta">{r.note || 'No note'}</span>
                      <span className="row tc-member__btns">
                        <Button size="sm" onClick={() => { acceptRequest(conv.id, r.who); show(`${r.who} is now in #${conv.name}`) }}>Accept</Button>
                        <Button size="sm" variant="ghost" onClick={() => { declineRequest(conv.id, r.who); show(`Request from ${r.who} declined`) }}>Decline</Button>
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div>
              <div className="row between tc-label">
                <span className="ez-overline">In this room</span>
                {admin && <Button size="sm" variant="ghost" icon={UserPlus} onClick={() => onSettings('members')}>Add people</Button>}
              </div>
              {[...conv.members].sort((a, b) => (isAdmin(conv, b) ? 1 : 0) - (isAdmin(conv, a) ? 1 : 0)).map((nm) => {
                const p = person(nm)
                const owner = conv.owner === nm
                const adm = isAdmin(conv, nm)
                return (
                  <div key={nm} className="tc-member">
                    <Avatar name={nm} size={32} presence={p?.status} />
                    <span className="grow"><span className="tc-person__name truncate">{nm}{nm === ME ? ' (you)' : ''}</span><span className="tc-meta truncate">{p?.role ?? 'Teammate'}</span></span>
                    {owner ? <Chip tone="acc">Owner</Chip> : adm ? <Chip>Admin</Chip> : null}
                    {nm !== ME && (
                      <Pop width={210} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${nm}`} />}>
                        <MenuItem icon={MessageSquare} onClick={() => navigate(`/messages/chat?dm=${encodeURIComponent(nm)}`)}>Message</MenuItem>
                        {admin && !owner && (
                          <>
                            <MenuItem icon={adm ? ShieldOff : ShieldCheck} onClick={() => { setAdmin(conv.id, nm, !adm); show(adm ? `${nm} is no longer an admin` : `${nm} is now an admin of #${conv.name}`) }}>{adm ? 'Remove admin' : 'Make admin'}</MenuItem>
                            <MenuSep />
                            <MenuItem icon={UserMinus} danger onClick={() => { removeMember(conv.id, nm); show(`${nm} removed from #${conv.name}`) }}>Remove from room</MenuItem>
                          </>
                        )}
                      </Pop>
                    )}
                  </div>
                )
              })}
            </div>
            {!admin && <div className="tc-meta row"><Users size={14} strokeWidth={SW} aria-hidden="true" />Room admins add and remove people.</div>}
          </div>
        )}
      </div>

      {pane.type === 'thread' && root && canPost && !root.deleted && (
        <div className="tc-pane__foot">
          <Composer key={`${conv.id}:${root.id}`} compact conv={conv} draftKey={`${conv.id}:${root.id}`} placeholder="Reply in thread" onSend={(payload) => addReply(conv.id, root.id, payload)} />
        </div>
      )}
    </aside>
  )
}
