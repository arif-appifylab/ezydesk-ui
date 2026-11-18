// Inbox → Social comments: Facebook / Instagram comments on posts and ads.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ThumbsUp, EyeOff, Eye, Trash2, CircleCheck, RotateCcw, Image, ExternalLink, Lock, Send, ShieldAlert, Check, Filter, UserPlus, UserX } from 'lucide-react'
import { Avatar, Button, Chip, Empty, Input, Menu, MenuItem, MenuLabel, MenuSep, Modal, Segmented, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { addThread } from './threadStore'
import { POSTS, COMMENTS } from './commentsData'
import { ProductTag, firstName } from './bits'
import { Facebook, Instagram } from './threadChannels'

const ME = 'Rafi Hasan'
const PLATFORM = { facebook: { label: 'Facebook', Icon: Facebook }, instagram: { label: 'Instagram', Icon: Instagram } }
const DM = { facebook: 'Messenger', instagram: 'Instagram DM' }
const DM_CHANNEL = { facebook: 'messenger', instagram: 'instagram' }
const AGENTS = TEAM.filter((m) => m.team === 'Support' || m.role === 'Manager')
const VIEWS = [{ id: 'open', label: 'Open' }, { id: 'hidden', label: 'Hidden' }, { id: 'done', label: 'Done' }]

const inView = (c, v) => (v === 'hidden' ? c.hidden : v === 'open' ? c.status === 'open' && !c.hidden : c.status === 'done' && !c.hidden)

export default function CommentsView() {
  const [items, setItems] = useState(() => structuredClone(COMMENTS))
  const [view, setView] = useState('open')
  const [platform, setPlatform] = useState('all')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)

  const base = items.filter((c) => (platform === 'all' || POSTS[c.post].platform === platform)
    && (!q || (c.author + c.text + POSTS[c.post].caption).toLowerCase().includes(q.toLowerCase())))
  const rows = base.filter((c) => inView(c, view))
  const current = items.find((c) => c.id === (selected ?? rows[0]?.id)) ?? null

  // Acting on a comment keeps it open, even when it moves out of the current view (e.g. Open → Done)
  const update = (id, fn) => { setSelected(id); setItems((cs) => cs.map((c) => (c.id === id ? fn(c) : c))) }
  const remove = (id) => { setItems((cs) => cs.filter((c) => c.id !== id)); setSelected(null) }

  return (
    <div className="inbox-root">
      <div className="inbox-list">
        <div className="inbox-list-head">
          <div className="inbox-list-bar">
            <h1 className="ez-section-title">Social comments</h1>
            <Menu align="right" width={200} trigger={
              <Button variant="ghost" size="sm" iconOnly icon={Filter} aria-label={platform === 'all' ? 'Filter by platform' : `Platform: ${PLATFORM[platform].label}`} className={platform !== 'all' ? 'inbox-on' : ''} />
            }>
              <MenuLabel>Platform</MenuLabel>
              {['all', 'facebook', 'instagram'].map((p) => (
                <MenuItem key={p} onClick={() => setPlatform(p)} right={platform === p ? <Check size={14} strokeWidth={1.8} /> : null}>
                  {p === 'all' ? 'All platforms' : <span className="row">{(() => { const I = PLATFORM[p].Icon; return <I size={16} /> })()}{PLATFORM[p].label}</span>}
                </MenuItem>
              ))}
            </Menu>
          </div>
          <Input icon={Search} placeholder="Search comments or posts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search comments" />
          <Segmented size="sm" value={view} onChange={(v) => { setView(v); setSelected(null) }} items={VIEWS} />
        </div>
        <div className="inbox-list-scroll">
          {rows.length === 0 && <Empty title="No comments">Nothing in this view.</Empty>}
          {rows.map((c) => <CommentRow key={c.id} c={c} active={current?.id === c.id} onClick={() => setSelected(c.id)} />)}
        </div>
      </div>

      {current
        ? <CommentDetail key={current.id} c={current} update={update} remove={remove} />
        : <div className="inbox-conv"><Empty title="No comment selected">Pick a comment from the list.</Empty></div>}
    </div>
  )
}

function PlatformIcon({ id, size = 12 }) {
  const I = PLATFORM[id].Icon
  return <span className="ez-channel-badge" title={PLATFORM[id].label}><I size={size} /></span>
}

function CommentRow({ c, active, onClick }) {
  const post = POSTS[c.post]
  return (
    <button type="button" className="ez-conv inbox-row" aria-current={active ? 'true' : undefined} onClick={onClick}>
      <span className="inbox-row-av"><Avatar name={c.author} size={36} /><PlatformIcon id={post.platform} /></span>
      <span className="inbox-row-body">
        <span className="ez-conv__top"><span className="ez-conv__name">{c.author}</span><span className="ez-conv__time">{c.at}</span></span>
        <span className="ez-conv__preview">{c.text}</span>
        <span className="ez-conv__meta">
          <ProductTag id={post.product} />
          <span className="ez-meta">{post.kind === 'ad' ? 'Ad' : 'Post'}{c.replies.some((r) => !r.note && !r.event) ? ' · replied' : ''}</span>
          {c.hidden && <Chip>{c.autoHidden ? 'Auto-hidden' : 'Hidden'}</Chip>}
        </span>
      </span>
    </button>
  )
}

function CommentDetail({ c, update, remove }) {
  const post = POSTS[c.post]
  const P = PLATFORM[post.platform]
  const [mode, setMode] = useState('public')
  const [text, setText] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const privateUsed = c.replies.some((r) => r.private)

  const send = () => {
    const body = text.trim()
    if (!body) return
    if (mode === 'note') {
      update(c.id, (x) => ({ ...x, replies: [...x.replies, { note: true, agent: ME, text: body, at: 'Just now' }] }))
      return setText('')
    }
    // A private reply opens a real conversation in the inbox, linked from the comment.
    const to = mode === 'private' ? addThread({
      id: `cmt-${c.id}`, name: c.author, product: post.product, tag: 'visitor', channel: DM_CHANNEL[post.platform], snippet: body, online: false,
      contact: { handle: c.handle ?? c.author, avatarName: c.author, tags: { [post.product]: ['visitor'] }, confidence: { level: 'Probable', how: `${P.label} profile` }, visitor: { pages: [], source: `${P.label} ${post.kind} comment`, ipCompany: '' } },
      messages: [
        { k: 'sys', vis: 'agent', icon: 'megaphone', text: `Started from a ${P.label} ${post.kind} comment: "${c.text}"`, at: 'Just now' },
        { k: 'out', by: ME, text: body, at: 'Just now' },
      ],
    }) : null
    update(c.id, (x) => ({
      ...x, status: 'done',
      replies: [...x.replies, { by: post.page, agent: ME, text: body, at: 'Just now', private: mode === 'private', to }],
    }))
    setText('')
  }
  const assign = (name) => update(c.id, (x) => ({ ...x, assignee: name, replies: [...x.replies, { event: true, text: name ? `Assigned to ${name} by ${ME}` : `Unassigned by ${ME}`, at: 'Just now' }] }))

  return (
    <div className="inbox-conv">
      <div className="inbox-conv-head">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row" style={{ gap: 10 }}><h2 className="ez-section-title truncate">{c.author}</h2>{c.status === 'done' && <Chip tone="ok">Done</Chip>}</div>
          <div className="inbox-conv-sub">
            <ProductTag id={post.product} />
            <span className="inbox-conv-ch"><P.Icon size={14} />{P.label} {post.kind === 'ad' ? 'ad' : 'post'} comment{c.handle && ` · ${c.handle}`}</span>
            {c.hidden && <Chip>Hidden</Chip>}
          </div>
        </div>
        <div className="inbox-conv-actions">
          <Menu align="right" width={240} trigger={
            <Button size="sm" className="inbox-assign" aria-label={c.assignee ? `Assigned to ${c.assignee}. Reassign` : 'Assign'}>
              {c.assignee ? <Avatar name={c.assignee} size={20} /> : <UserPlus strokeWidth={1.8} aria-hidden="true" />}
              <span className="inbox-hide-sm">{c.assignee ? c.assignee.split(' ')[0] : 'Assign'}</span>
            </Button>
          }>
            <MenuLabel>Assign to</MenuLabel>
            {AGENTS.map((m) => (
              <MenuItem key={m.name} onClick={() => assign(m.name)} right={c.assignee === m.name ? <Check size={14} strokeWidth={1.8} /> : null}>
                <span className="row"><Avatar name={m.name} size={24} presence={m.status} />{m.name}</span>
              </MenuItem>
            ))}
            {c.assignee && <><MenuSep /><MenuItem icon={UserX} onClick={() => assign(null)}>Unassign</MenuItem></>}
          </Menu>
          <Button size="sm" variant="ghost" iconOnly icon={ThumbsUp} aria-label={c.liked ? 'Unlike' : 'Like'}
            className={c.liked ? 'inbox-on inbox-liked' : ''} onClick={() => update(c.id, (x) => ({ ...x, liked: !x.liked }))} />
          <Button size="sm" variant="ghost" iconOnly icon={c.hidden ? Eye : EyeOff} aria-label={c.hidden ? 'Unhide' : 'Hide from public'}
            onClick={() => update(c.id, (x) => ({ ...x, hidden: !x.hidden, autoHidden: null }))} />
          <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Delete on ${P.label}`} onClick={() => setConfirmDelete(true)} />
          {c.status === 'done'
            ? <Button size="sm" icon={RotateCcw} onClick={() => update(c.id, (x) => ({ ...x, status: 'open' }))}>Reopen</Button>
            : <Button size="sm" variant="primary" icon={CircleCheck} onClick={() => update(c.id, (x) => ({ ...x, status: 'done' }))}>Mark done</Button>}
        </div>
      </div>

      {c.autoHidden && c.hidden && (
        <div className="inbox-banner inbox-banner-warn">
          <ShieldAlert size={16} strokeWidth={1.8} className="inbox-warn" aria-hidden="true" />
          <span className="grow">Auto-hidden by rule <b>{c.autoHidden}</b>. Only the author and their friends can still see it. <Link to="/settings/channels" className="inbox-syslink">Edit auto-hide rules</Link></span>
          <Button size="sm" onClick={() => update(c.id, (x) => ({ ...x, hidden: false, autoHidden: null }))}>Unhide</Button>
        </div>
      )}

      <div className="ez-thread inbox-msgs">
        <div className="inbox-post">
          <div className="inbox-post-thumb"><Image size={24} strokeWidth={1.8} aria-hidden="true" /></div>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 6 }}>
              <span className="ez-row-title">{post.page}</span>
              {post.kind === 'ad' && <Chip>Sponsored</Chip>}
              <span className="ez-meta ez-mono">{post.at}</span>
            </div>
            <p style={{ marginTop: 4 }}>{post.caption}</p>
            <div className="row ez-meta" style={{ marginTop: 8, gap: 8 }}>
              <span>{post.stats}</span>
              {post.campaign && <span>· Campaign: {post.campaign}</span>}
              <span className="grow" />
              <a className="row inbox-syslink" style={{ gap: 4 }} href={post.platform === 'facebook' ? 'https://www.facebook.com/' : 'https://www.instagram.com/'} target="_blank" rel="noreferrer"><ExternalLink size={14} strokeWidth={1.8} aria-hidden="true" />View on {P.label}</a>
            </div>
          </div>
        </div>

        <div className={cx('inbox-cmt', c.hidden && 'hidden')}>
          <Avatar name={c.author} size={28} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="inbox-cmt-body">
              <div className="ez-row-title">{c.author}</div>
              <div>{c.text}</div>
            </div>
            <div className="ez-meta inbox-cmt-meta">
              <span className="ez-mono">{c.at}</span>{c.liked && <> · <span className="inbox-acc">Liked by {post.page}</span></>}{c.hidden && ' · Hidden from public'}
            </div>
            {c.replies.map((r, i) => (
              r.event ? <div key={i} className="ez-event inbox-event inbox-cmt-private"><UserPlus strokeWidth={1.8} aria-hidden="true" /><span>{r.text}</span><span className="inbox-event-meta">· Team only · <span className="ez-mono">{r.at}</span></span></div>
              : r.note ? (
                <div key={i} className="ez-note inbox-cmt-note">
                  <div className="ez-note__label"><Lock strokeWidth={1.8} aria-hidden="true" />Internal note</div>
                  <div className="inbox-text">{r.text}</div>
                  <div className="ez-bubble__meta">{r.agent} · <span className="ez-mono">{r.at}</span></div>
                </div>
              )
              : r.private
                ? <div key={i} className="ez-event inbox-event inbox-cmt-private"><Lock strokeWidth={1.8} aria-hidden="true" /><span>Private reply sent in {DM[post.platform]} by {r.agent}: "{r.text}"</span><span className="inbox-event-meta">· {r.to ? <Link to={r.to} className="inbox-syslink">Continues in the inbox</Link> : 'continues in the inbox'} · <span className="ez-mono">{r.at}</span></span></div>
                : (
                  <div key={i} className="inbox-cmt inbox-cmt-reply">
                    <Avatar name={post.page.replace('@', '')} size={22} />
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="inbox-cmt-body"><div className="ez-row-title">{post.page}</div><div>{r.text}</div></div>
                      <div className="ez-meta inbox-cmt-meta"><span className="ez-mono">{r.at}</span> · by {r.agent}</div>
                    </div>
                  </div>
                )
            ))}
          </div>
        </div>
      </div>

      <div className="inbox-composer-wrap">
        <div className={cx('ez-composer', mode === 'note' && 'ez-composer--note')}>
          <div className="ez-composer__head">
            <div className="ez-chip-tabs" role="tablist" aria-label="Reply mode">
              <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'public'} onClick={() => setMode('public')}>Reply publicly</button>
              <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'private'} onClick={() => setMode('private')}>Reply privately</button>
              <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'note'} onClick={() => setMode('note')}>Note</button>
            </div>
            <span className="grow" />
            {mode === 'note' && <span className="ez-note__label inbox-hide-sm"><Lock strokeWidth={1.8} aria-hidden="true" />Only your team sees notes</span>}
          </div>
          {mode === 'private' && privateUsed
            ? <div className="ez-composer__input inbox-ta-blocked ez-meta">A private reply was already sent for this comment. Continue in the {DM[post.platform]} conversation.</div>
            : (
              <textarea className="ez-composer__input" rows={3} aria-label="Reply" value={text} onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                placeholder={mode === 'note' ? 'Note for the team about this comment.' : mode === 'public' ? `Reply as ${post.page}. Everyone can see it.` : `Message ${firstName(c.author)} in ${DM[post.platform]}.`} />
            )}
          <div className="ez-composer__tools">
            <span className="ez-meta inbox-hint">
              {mode === 'note' ? 'Not posted anywhere'
                : mode === 'public'
                ? `Posted under the comment on ${P.label}`
                : `One private reply per comment, within 7 days. Opens a ${DM[post.platform]} conversation.`}
            </span>
            <span className="grow" />
            <Button size="sm" variant="primary" icon={mode === 'note' ? Lock : Send} onClick={send} disabled={!text.trim() || (mode === 'private' && privateUsed)}>
              {mode === 'note' ? 'Add note' : mode === 'public' ? 'Reply' : 'Send privately'}
            </Button>
          </div>
        </div>
      </div>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete comment?" width={420}
        footer={<><Button onClick={() => setConfirmDelete(false)}>Cancel</Button><Button variant="danger" icon={Trash2} onClick={() => { setConfirmDelete(false); remove(c.id) }}>Delete</Button></>}>
        <p>This deletes {firstName(c.author)}'s comment on {P.label} for everyone. It cannot be undone. To keep it visible only to the author, hide it instead.</p>
      </Modal>
    </div>
  )
}
