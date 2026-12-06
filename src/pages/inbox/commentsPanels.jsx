// Social comments: the post view, the author panel and the "Create request" dialog.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Image, ExternalLink, ThumbsUp, Eye, EyeOff, CircleCheck, RotateCcw, Reply, X, Lock, ChevronDown, ArrowUpRight } from 'lucide-react'
import { Avatar, Button, Chip, Empty, Field, Input, Menu, MenuItem, MenuLabel, Modal, Select, Textarea } from '../../components/ui'
import { POSTS, NETWORKS, AUTHORS, KIND_LABEL, postTitle, labelName } from './commentsData'
import { ProductTag, firstName } from './bits'
import { NetworkIcon, StateChips, Collision, CommentThread, ReplyBox, STATUS, tick } from './commentsParts'
import { updateComment, sendReply, setStatus, setHidden, addAuthorNote, defaultSubject } from './commentsStore'

const SW = 1.8

/** The post, ad or video a comment sits under. onViewAll: open every comment on it. */
export function PostCard({ post, onViewAll }) {
  const net = NETWORKS[post.platform]
  return (
    <div className="inbox-post">
      <div className="inbox-post-thumb"><Image size={24} strokeWidth={SW} aria-hidden="true" /></div>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row" style={{ gap: 6 }}>
          <span className="ez-row-title">{post.page}</span>
          {post.kind === 'ad' && <Chip>Sponsored</Chip>}
          <span className="ez-meta ez-mono">{post.at}</span>
        </div>
        <p style={{ marginTop: 4 }}>{post.caption}</p>
        <div className="row ez-meta cmt-post-foot">
          <span>{post.stats}</span>
          {post.campaign && <span>· Campaign: {post.campaign}</span>}
          <span className="grow" />
          {onViewAll && <button type="button" className="inbox-syslink" onClick={onViewAll}>View all comments</button>}
          <a className="row inbox-syslink" style={{ gap: 4 }} href={net.url} target="_blank" rel="noreferrer"><ExternalLink size={14} strokeWidth={SW} aria-hidden="true" />View on {net.label}</a>
        </div>
      </div>
    </div>
  )
}

/* ---------- post view: every comment on one post together, reply to each in place ---------- */
export function PostView({ postId, items, onBack, onPickPost, onOpenComment }) {
  const post = POSTS[postId]
  const net = NETWORKS[post.platform]
  const [replyTo, setReplyTo] = useState(null)
  const list = items.filter((c) => c.post === postId)

  return (
    <div className="inbox-conv">
      <div className="inbox-conv-head">
        <Button size="sm" variant="ghost" iconOnly icon={ArrowLeft} aria-label="Back to comments" onClick={onBack} />
        <div className="grow" style={{ minWidth: 0 }}>
          <h2 className="ez-section-title truncate">{post.page}</h2>
          <div className="inbox-conv-sub">
            <ProductTag id={post.product} />
            <span className="inbox-conv-ch"><NetworkIcon id={post.platform} />{net.label} {post.kind} · all comments</span>
          </div>
        </div>
        <div className="inbox-conv-actions">
          <Menu align="right" width={320} trigger={<Button size="sm"><span className="inbox-hide-sm">Change post</span><ChevronDown strokeWidth={SW} aria-hidden="true" /></Button>}>
            <PostItems current={postId} onPick={onPickPost} />
          </Menu>
        </div>
      </div>

      <div className="ez-thread inbox-msgs">
        <PostCard post={post} />
        {list.length === 0 && <Empty title="No comments">Nobody has commented on this {post.kind} yet.</Empty>}
        {list.map((c) => (
          <div key={c.id} className="cmt-post-item">
            {(c.status !== 'open' || c.negative || c.viewing || c.replying || c.labels.length > 0) && (
              <div className="cmt-post-tags">
                <StateChips c={c} />
                <Collision c={c} />
                {c.labels.map((l) => <span key={l} className="inbox-row-tag"># {labelName(l)}</span>)}
              </div>
            )}
            <CommentThread c={c} post={post} />
            <div className="cmt-post-actions">
              <Button size="sm" variant="ghost" icon={replyTo === c.id ? X : Reply} onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>{replyTo === c.id ? 'Close' : 'Reply'}</Button>
              <Button size="sm" variant="ghost" iconOnly icon={ThumbsUp} aria-label={c.liked ? `Unlike ${c.author}'s comment` : `Like ${c.author}'s comment`}
                className={c.liked ? 'inbox-on inbox-liked' : ''} onClick={() => updateComment(c.id, (x) => ({ ...x, liked: !x.liked }))} />
              <Button size="sm" variant="ghost" iconOnly icon={c.hidden ? Eye : EyeOff} aria-label={c.hidden ? `Unhide ${c.author}'s comment` : `Hide ${c.author}'s comment from public`}
                onClick={() => updateComment(c.id, (x) => setHidden(x, !x.hidden))} />
              {c.status === 'open'
                ? <Button size="sm" variant="ghost" iconOnly icon={CircleCheck} aria-label={`Mark ${c.author}'s comment done`} onClick={() => updateComment(c.id, (x) => setStatus(x, 'done'))} />
                : <Button size="sm" variant="ghost" iconOnly icon={RotateCcw} aria-label={`Reopen ${c.author}'s comment`} onClick={() => updateComment(c.id, (x) => setStatus(x, 'open'))} />}
              <Button size="sm" variant="ghost" iconOnly icon={ArrowUpRight} aria-label={`Open ${c.author}'s comment`} onClick={() => onOpenComment(c.id)} />
            </div>
            {replyTo === c.id && <ReplyBox c={c} post={post} inline autoFocus onSend={(mode, body) => { sendReply(c.id, mode, body); setReplyTo(null) }} />}
          </div>
        ))}
      </div>
    </div>
  )
}

export function PostItems({ current, onPick }) {
  return (
    <>
      <MenuLabel>Posts, ads and videos</MenuLabel>
      {Object.entries(POSTS).map(([id, p]) => (
        <MenuItem key={id} onClick={() => onPick(id)} right={current === id ? tick : <span className="ez-meta">{KIND_LABEL[p.kind]}</span>}>
          <span className="row" style={{ minWidth: 0 }}><NetworkIcon id={p.platform} size={16} /><span className="truncate">{postTitle(p)}</span></span>
        </MenuItem>
      ))}
    </>
  )
}

/* ---------- author panel: earlier comments, conversations and team notes about the author ---------- */
export function AuthorPanel({ c, items, notes, onClose, onOpenComment }) {
  const post = POSTS[c.post]
  const info = AUTHORS[c.author] ?? { history: [], conversations: [], notes: [] }
  const [note, setNote] = useState('')
  const mine = items.filter((x) => x.author === c.author)
  const earlier = mine.filter((x) => x.id !== c.id)
  // Private replies become inbox conversations; list them with what the team already knows.
  const started = mine.flatMap((x) => x.replies.filter((r) => r.private && r.to).map((r) => ({ title: r.text, where: NETWORKS[POSTS[x.post].platform].dm, at: r.at, status: 'Open', href: r.to })))
  const conversations = [...started, ...info.conversations]
  const list = notes[c.author] ?? []
  const add = () => { if (!note.trim()) return; addAuthorNote(c.author, note.trim()); setNote('') }

  return (
    <>
      <div className="inbox-side-scrim" onClick={onClose} />
      <aside className="inbox-side" aria-label={`About ${c.author}`}>
        <div className="inbox-side-top">
          <div className="row" style={{ gap: 12 }}>
            <Avatar name={c.author} size={44} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="ez-row-title truncate">{c.author}</div>
              <div className="ez-meta truncate">{c.handle ?? `${NETWORKS[post.platform].label} profile`}</div>
            </div>
            <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Close author panel" onClick={onClose} />
          </div>
          <dl className="ez-facts cmt-facts">
            <dt>Comments</dt><dd className="ez-mono">{mine.length + info.history.length}</dd>
            <dt>Negative</dt><dd className="ez-mono">{mine.filter((x) => x.negative).length}</dd>
            {info.since && <><dt>First seen</dt><dd>{info.since}</dd></>}
          </dl>
        </div>
        <div className="inbox-side-scroll">
          <section className="inbox-sec">
            <div className="inbox-sec-head"><h3 className="inbox-sec-title cmt-sec-title">Earlier comments</h3></div>
            <div className="inbox-sec-body cmt-stack">
              {earlier.length + info.history.length === 0 && <div className="ez-meta">This is {firstName(c.author)}'s first comment.</div>}
              {earlier.map((x) => (
                <button type="button" key={x.id} className="inbox-past inbox-past--link" onClick={() => onOpenComment(x.id)} aria-label={`Open comment: ${x.text}`}>
                  <div className="cmt-clamp">{x.text}</div>
                  <div className="ez-meta">{NETWORKS[POSTS[x.post].platform].label} {POSTS[x.post].kind} · {STATUS[x.status]} · <span className="ez-mono">{x.at}</span></div>
                </button>
              ))}
              {info.history.map((h) => (
                <div key={h.at + h.text} className="inbox-past">
                  <div className="cmt-clamp">{h.text}</div>
                  <div className="ez-meta">{h.where} · <span className="ez-mono">{h.at}</span></div>
                </div>
              ))}
            </div>
          </section>
          <section className="inbox-sec">
            <div className="inbox-sec-head"><h3 className="inbox-sec-title cmt-sec-title">Conversations</h3></div>
            <div className="inbox-sec-body cmt-stack">
              {conversations.length === 0 && <div className="ez-meta">No conversations with {firstName(c.author)} yet.</div>}
              {conversations.map((v) => {
                const inner = <><div className="cmt-clamp">{v.title}</div><div className="ez-meta">{v.where} · {v.status} · <span className="ez-mono">{v.at}</span></div></>
                return v.href
                  ? <Link key={v.at + v.title} to={v.href} className="inbox-past inbox-past--link cmt-past-link">{inner}</Link>
                  : <div key={v.at + v.title} className="inbox-past">{inner}</div>
              })}
            </div>
          </section>
          <section className="inbox-sec">
            <div className="inbox-sec-head"><h3 className="inbox-sec-title cmt-sec-title">Team notes</h3></div>
            <div className="inbox-sec-body cmt-stack">
              {list.map((n, i) => (
                <div key={i} className="ez-note cmt-author-note">
                  <div className="inbox-text">{n.text}</div>
                  <div className="ez-bubble__meta">{n.by} · <span className="ez-mono">{n.at}</span></div>
                </div>
              ))}
              <Textarea className="inbox-notepad" value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Note about ${firstName(c.author)}. Only your team sees it.`} aria-label={`Note about ${c.author}`} />
              <div><Button size="sm" icon={Lock} disabled={!note.trim()} onClick={add}>Add note</Button></div>
            </div>
          </section>
        </div>
      </aside>
    </>
  )
}

/* ---------- create a request from a comment, by hand ---------- */
export function CreateRequestModal({ c, onClose, onCreate }) {
  const post = POSTS[c.post]
  const [subject, setSubject] = useState(() => defaultSubject(c))
  const [priority, setPriority] = useState(c.negative ? 'High' : 'Normal')
  return (
    <Modal open onClose={onClose} title="Create request" width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!subject.trim()} onClick={() => onCreate({ subject: subject.trim(), priority })}>Create request</Button></>}>
      <div className="inbox-form">
        <p className="ez-meta">{c.author}'s {NETWORKS[post.platform].label} comment becomes a request. The comment stays in Social comments.</p>
        <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject" autoFocus /></Field>
        <Field label="Priority"><Select options={['Low', 'Normal', 'High', 'Urgent']} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority" /></Field>
      </div>
    </Modal>
  )
}
