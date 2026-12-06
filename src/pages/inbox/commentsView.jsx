// Inbox → Social comments: Facebook, Instagram, YouTube and LinkedIn comments on posts, ads and videos.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search, ThumbsUp, EyeOff, Eye, Trash2, CircleCheck, RotateCcw, ShieldAlert, ShieldCheck, ListFilter, UserPlus, Flag, Ban, Ellipsis, Ticket,
  PanelRight, ArrowLeft, ListChecks, Tag as TagIcon, Plus, MessagesSquare, MailOpen, Frown, Smile, GalleryVerticalEnd,
} from 'lucide-react'
import { Avatar, Button, Chip, Empty, Input, Menu, MenuItem, MenuSep, Modal, Segmented, Tag, cx } from '../../components/ui'
import { toast, useStore } from '../settings/toast'
import { POSTS, NETWORKS, NETWORK_IDS, LABELS, KIND_LABEL, INCOMING, postTitle, labelName } from './commentsData'
import { ProductTag, firstName } from './bits'
import { AGENTS, NetworkIcon, NetworkBadge, Pick, StateChips, Collision, AssignItems, LabelItems, CommentThread, ReplyBox } from './commentsParts'
import { PostCard, PostView, PostItems, AuthorPanel, CreateRequestModal } from './commentsPanels'
import RulesDrawer from './commentsRules'
import {
  ME, commentsStore, updateComment, updateMany, removeComments, assignTo, toggleLabel, addLabel, setStatus, setHidden, sendReply, createRequestFrom, receiveComment,
} from './commentsStore'
import './comments.css'

const SW = 1.8
const VIEWS = [{ id: 'open', label: 'Open' }, { id: 'followup', label: 'Follow up' }, { id: 'hidden', label: 'Hidden' }, { id: 'done', label: 'Done' }, { id: 'spam', label: 'Spam' }]
const NO_FILTERS = { network: 'all', post: 'all', assignee: 'any', label: 'all', unread: false, negative: false }
const narrow = () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 1360px)').matches

// Spam has its own view; Hidden lists what is hidden from the public and is not spam.
const inView = (c, v) => (v === 'spam' ? c.status === 'spam' : v === 'hidden' ? c.hidden && c.status !== 'spam' : c.status === v && !c.hidden)
const assigneeMatch = (a, c) => a === 'any' || (a === 'me' && c.assignee === ME) || (a === 'none' && !c.assignee) || c.assignee === a
const assigneeLabel = (a) => (a === 'me' ? 'Me' : a === 'none' ? 'Unassigned' : a)

export default function CommentsView() {
  const [{ items, rules, notes }] = useStore(commentsStore)
  const [params, setParams] = useSearchParams()
  const postId = POSTS[params.get('post')] ? params.get('post') : null
  const [view, setView] = useState('open')
  const [f, setF] = useState(NO_FILTERS)
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)
  const [opened, setOpened] = useState(false) // phone: the list shows first
  const [selecting, setSelecting] = useState(false)
  const [picked, setPicked] = useState([])
  const [panel, setPanel] = useState(() => !narrow())
  const [rulesOpen, setRulesOpen] = useState(false)
  const [requestFor, setRequestFor] = useState(null)
  const [confirm, setConfirm] = useState(null) // ids to delete

  // One comment arrives while the page is open, after the moderation rules ran on it.
  useEffect(() => {
    if (commentsStore.get().arrived) return undefined
    const t = setTimeout(() => { const c = receiveComment(INCOMING); if (c) toast(`New comment from ${c.author}`) }, 20000)
    return () => clearTimeout(t)
  }, [])

  const ql = q.trim().toLowerCase()
  const base = items.filter((c) => {
    const p = POSTS[c.post]
    return (f.network === 'all' || p.platform === f.network) && (f.post === 'all' || c.post === f.post) && assigneeMatch(f.assignee, c)
      && (f.label === 'all' || c.labels.includes(f.label)) && (!f.unread || c.unread) && (!f.negative || c.negative)
      && (!ql || (c.author + c.text + p.caption).toLowerCase().includes(ql))
  })
  const rows = base.filter((c) => inView(c, view))
  const current = items.find((c) => c.id === (selected ?? rows[0]?.id)) ?? null
  const pickedIds = picked.filter((id) => rows.some((r) => r.id === id))

  // Deep link: /inbox/comments?comment=<id> opens that comment in the view it lives in.
  const linked = params.get('comment')
  useEffect(() => {
    const c = linked && items.find((x) => x.id === linked)
    if (!c) return
    setView(VIEWS.find((v) => inView(c, v.id))?.id ?? 'open'); setF(NO_FILTERS); setQ(''); setSelected(c.id); setOpened(true)
  }, [linked]) // eslint-disable-line react-hooks/exhaustive-deps

  const setPost = (id) => { setParams(id ? { post: id } : {}); if (id) setOpened(true) }
  const open = (id) => {
    setSelected(id); setOpened(true)
    if (postId) setParams({})
    updateComment(id, (c) => (c.unread ? { ...c, unread: false } : c))
  }
  // Acting on a comment keeps it open, even when it moves out of the current view (e.g. Open → Done)
  const update = (id, fn) => { setSelected(id); updateComment(id, fn) }
  const remove = (ids) => {
    removeComments(ids)
    if (ids.includes(current?.id)) setSelected(null)
    setPicked((p) => p.filter((id) => !ids.includes(id)))
    setConfirm(null)
    toast(ids.length === 1 ? 'Comment deleted' : `${ids.length} comments deleted`)
  }
  const bulk = (fn, done) => { updateMany(pickedIds, fn); toast(`${pickedIds.length} ${pickedIds.length === 1 ? 'comment' : 'comments'} ${done}`); setPicked([]) }
  const createRequest = (fields) => {
    const id = createRequestFrom(requestFor, fields)
    setRequestFor(null)
    if (id) toast(`Request #${id} created`)
  }

  const active = [
    f.network !== 'all' && { key: 'network', label: NETWORKS[f.network].label },
    f.post !== 'all' && { key: 'post', label: postTitle(POSTS[f.post]) },
    f.assignee !== 'any' && { key: 'assignee', label: `Assignee: ${assigneeLabel(f.assignee)}` },
    f.label !== 'all' && { key: 'label', label: labelName(f.label) },
    f.unread && { key: 'unread', label: 'Unread' },
    f.negative && { key: 'negative', label: 'Negative' },
  ].filter(Boolean)
  const requestComment = items.find((c) => c.id === requestFor)
  const confirmOne = confirm?.length === 1 ? items.find((c) => c.id === confirm[0]) : null

  return (
    <div className={cx('inbox-root', opened && 'inbox-root--open')}>
      <div className="inbox-list">
        <div className="inbox-list-head">
          <div className="inbox-list-bar">
            <h1 className="ez-section-title">Social comments</h1>
            <span className="inbox-list-tools">
              <Menu align="right" width={320} trigger={<Button variant="ghost" size="sm" iconOnly icon={GalleryVerticalEnd} aria-label="Browse posts" className={postId ? 'inbox-on' : ''} />}>
                <PostItems current={postId} onPick={setPost} />
              </Menu>
              <Button variant="ghost" size="sm" iconOnly icon={ShieldCheck} aria-label="Moderation rules" onClick={() => setRulesOpen(true)} />
              <Button variant="ghost" size="sm" iconOnly icon={ListChecks} aria-label={selecting ? 'Stop selecting' : 'Select comments'} aria-pressed={selecting}
                className={selecting ? 'inbox-on' : ''} onClick={() => { setSelecting(!selecting); setPicked([]) }} />
              <Menu align="right" width={288} trigger={
                <Button variant="ghost" size="sm" iconOnly icon={ListFilter} aria-label={active.length ? `Filters: ${active.map((a) => a.label).join(', ')}` : 'Filter comments'} className={active.length ? 'inbox-on' : ''} />
              }>
                <div className="cmt-filter">
                  <Pick label="Network" value={f.network} onChange={(network) => setF({ ...f, network })} options={[['all', 'All networks'], ...NETWORK_IDS.map((n) => [n, NETWORKS[n].label])]} />
                  <Pick label="Post or ad" value={f.post} onChange={(post) => setF({ ...f, post })}
                    options={[['all', 'All posts and ads'], ...Object.entries(POSTS).map(([id, p]) => [id, `${NETWORKS[p.platform].label} ${p.kind} · ${postTitle(p)}`])]} />
                  <Pick label="Assignee" value={f.assignee} onChange={(assignee) => setF({ ...f, assignee })}
                    options={[['any', 'Anyone'], ['me', 'Me'], ['none', 'Unassigned'], ...AGENTS.filter((a) => a.name !== ME).map((a) => [a.name, a.name])]} />
                  <Pick label="Label" value={f.label} onChange={(label) => setF({ ...f, label })} options={[['all', 'All labels'], ...LABELS.map((l) => [l.id, l.name])]} />
                  <label className="cmt-check"><input type="checkbox" className="ez-checkbox" checked={f.unread} onChange={(e) => setF({ ...f, unread: e.target.checked })} />Unread only</label>
                  <label className="cmt-check"><input type="checkbox" className="ez-checkbox" checked={f.negative} onChange={(e) => setF({ ...f, negative: e.target.checked })} />Negative only</label>
                  {active.length > 0 && <div><Button size="sm" variant="ghost" onClick={() => setF(NO_FILTERS)}>Clear filters</Button></div>}
                </div>
              </Menu>
            </span>
          </div>
          <Input icon={Search} placeholder="Search comments or posts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search comments" />
          <Segmented size="sm" value={view} onChange={(v) => { setView(v); setSelected(null); setPicked([]) }} items={VIEWS} />
          {active.length > 0 && (
            <div className="inbox-filters">
              {active.map((a) => <Tag key={a.key} className="cmt-ftag" onRemove={() => setF({ ...f, [a.key]: NO_FILTERS[a.key] })}>{a.label}</Tag>)}
            </div>
          )}
          {selecting && (
            <div className="cmt-bulk" role="toolbar" aria-label="Bulk actions">
              <label className="cmt-check">
                <input type="checkbox" className="ez-checkbox" aria-label="Select all comments in this view" checked={rows.length > 0 && pickedIds.length === rows.length}
                  onChange={(e) => setPicked(e.target.checked ? rows.map((r) => r.id) : [])} />
                <span className="ez-meta"><span className="ez-mono">{pickedIds.length}</span> selected</span>
              </label>
              <span className="grow" />
              {pickedIds.length > 0 && (
                <span className="inbox-list-tools">
                  <Menu align="right" width={240} trigger={<Button variant="ghost" size="sm" iconOnly icon={UserPlus} aria-label="Assign selected" />}>
                    <AssignItems onPick={(name) => bulk((c) => assignTo(c, name), `assigned to ${firstName(name)}`)} />
                  </Menu>
                  <Menu align="right" width={200} trigger={<Button variant="ghost" size="sm" iconOnly icon={TagIcon} aria-label="Label selected" />}>
                    <LabelItems onPick={(id) => bulk((c) => addLabel(c, id), `labelled ${labelName(id)}`)} />
                  </Menu>
                  <Button variant="ghost" size="sm" iconOnly icon={CircleCheck} aria-label="Mark selected done" onClick={() => bulk((c) => setStatus(c, 'done'), 'marked done')} />
                  <Button variant="ghost" size="sm" iconOnly icon={EyeOff} aria-label="Hide selected from public" onClick={() => bulk((c) => setHidden(c, true), 'hidden')} />
                  <Button variant="ghost" size="sm" iconOnly icon={Trash2} aria-label="Delete selected" onClick={() => setConfirm(pickedIds)} />
                </span>
              )}
            </div>
          )}
        </div>
        <div className="inbox-list-scroll">
          {rows.length === 0 && <Empty title="No comments">{active.length || ql ? 'Nothing matches the search and filters.' : 'Nothing in this view.'}</Empty>}
          {rows.map((c) => (
            <CommentRow key={c.id} c={c} active={!postId && current?.id === c.id} onClick={() => open(c.id)} selecting={selecting}
              picked={picked.includes(c.id)} onPick={(on) => setPicked((p) => (on ? [...p, c.id] : p.filter((id) => id !== c.id)))} />
          ))}
        </div>
      </div>

      {postId
        ? <PostView key={postId} postId={postId} items={items} onBack={() => { setParams({}); setOpened(!!selected) }} onPickPost={setPost} onOpenComment={open} />
        : current
          ? (
            <CommentDetail key={current.id} c={current} update={update} panel={panel} onPanel={() => setPanel(!panel)} onBack={() => setOpened(false)}
              onDelete={() => setConfirm([current.id])} onRules={() => setRulesOpen(true)} onRequest={() => setRequestFor(current.id)} onViewPost={() => setPost(current.post)} />
          )
          : <div className="inbox-conv"><Empty title="No comment selected">Pick a comment from the list.</Empty></div>}
      {!postId && current && panel && <AuthorPanel key={current.author} c={current} items={items} notes={notes} onClose={() => setPanel(false)} onOpenComment={open} />}

      <RulesDrawer open={rulesOpen} onClose={() => setRulesOpen(false)} rules={rules} items={items} />
      {requestComment && <CreateRequestModal key={requestComment.id} c={requestComment} onClose={() => setRequestFor(null)} onCreate={createRequest} />}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={confirmOne || !confirm ? 'Delete comment?' : `Delete ${confirm.length} comments?`} width={420}
        footer={<><Button onClick={() => setConfirm(null)}>Cancel</Button><Button variant="danger" icon={Trash2} onClick={() => remove(confirm)}>Delete</Button></>}>
        {confirmOne
          ? <p>This deletes {firstName(confirmOne.author)}'s comment on {NETWORKS[POSTS[confirmOne.post].platform].label} for everyone. It cannot be undone. To keep it visible only to the author, hide it instead.</p>
          : <p>This deletes the selected comments on their networks for everyone. It cannot be undone. To keep them visible only to their authors, hide them instead.</p>}
      </Modal>
    </div>
  )
}

function CommentRow({ c, active, onClick, selecting, picked, onPick }) {
  const post = POSTS[c.post]
  const replied = c.replies.some((r) => !r.note && !r.event)
  return (
    <div className={cx('inbox-row-wrap', 'cmt-row', selecting && 'cmt-row--select')}>
      {selecting && (
        <label className="cmt-row-check">
          <input type="checkbox" className="ez-checkbox" checked={picked} onChange={(e) => onPick(e.target.checked)} aria-label={`Select comment from ${c.author}`} />
        </label>
      )}
      <button type="button" className={cx('ez-conv', 'inbox-row', c.unread && 'ez-conv--unread')} aria-current={active ? 'true' : undefined} onClick={onClick}>
        <span className="inbox-row-av"><Avatar name={c.author} size={36} /><NetworkBadge id={post.platform} /></span>
        <span className="inbox-row-body">
          <span className="ez-conv__top"><span className="ez-conv__name">{c.author}</span><span className="ez-conv__time">{c.at}</span></span>
          <span className="ez-conv__preview">{c.text}</span>
          <span className="ez-conv__meta">
            <ProductTag id={post.product} short />
            <span className="ez-meta cmt-row-kind">{KIND_LABEL[post.kind]}{replied ? ' · replied' : ''}</span>
            {c.negative && <Chip tone="bad">Negative</Chip>}
            {c.hidden && c.status !== 'spam' && <Chip>{c.autoHidden ? 'Auto-hidden' : 'Hidden'}</Chip>}
            {c.labels.slice(0, 1).map((l) => <span key={l} className="inbox-row-tag"># {labelName(l)}</span>)}
            <span className="inbox-row-end">
              {(c.viewing || c.replying) && <Eye size={14} strokeWidth={SW} className="inbox-icon" aria-label={`${c.viewing ?? c.replying} has this open`} />}
              {c.assignee && <Avatar name={c.assignee} size={20} />}
              {c.unread && <span className="ez-unread-dot" aria-label="Unread" />}
            </span>
          </span>
        </span>
      </button>
    </div>
  )
}

function CommentDetail({ c, update, panel, onPanel, onBack, onDelete, onRules, onRequest, onViewPost }) {
  const post = POSTS[c.post]
  const net = NETWORKS[post.platform]
  const set = (fn) => update(c.id, fn)

  return (
    <div className="inbox-conv">
      <div className="inbox-conv-head">
        <Button size="sm" variant="ghost" iconOnly icon={ArrowLeft} aria-label="Back to comments" className="inbox-back" onClick={onBack} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row cmt-head-title">
            <h2 className="ez-section-title truncate">{c.author}</h2>
            <StateChips c={c} />
            <Collision c={c} />
          </div>
          <div className="inbox-conv-sub">
            <ProductTag id={post.product} />
            <span className="inbox-conv-ch"><NetworkIcon id={post.platform} />{net.label} {post.kind} comment{c.handle && ` · ${c.handle}`}</span>
            {c.hidden && <Chip>Hidden</Chip>}
          </div>
          <div className="cmt-labels">
            {c.labels.map((l) => <Tag key={l} className="cmt-ftag" onRemove={() => set((x) => toggleLabel(x, l))}>{labelName(l)}</Tag>)}
            <Menu width={200} trigger={<button type="button" className="inbox-addtag"><Plus size={12} strokeWidth={SW} aria-hidden="true" />Label</button>}>
              <LabelItems current={c.labels} onPick={(id) => set((x) => toggleLabel(x, id))} />
            </Menu>
          </div>
        </div>
        <div className="inbox-conv-actions">
          <Menu align="right" width={240} trigger={
            <Button size="sm" className="inbox-assign" aria-label={c.assignee ? `Assigned to ${c.assignee}. Reassign` : 'Assign'}>
              {c.assignee ? <Avatar name={c.assignee} size={20} /> : <UserPlus strokeWidth={SW} aria-hidden="true" />}
              <span className="inbox-hide-sm">{c.assignee ? c.assignee.split(' ')[0] : 'Assign'}</span>
            </Button>
          }>
            <AssignItems current={c.assignee ?? null} onPick={(name) => set((x) => assignTo(x, name))} />
          </Menu>
          <Button size="sm" variant="ghost" iconOnly icon={ThumbsUp} aria-label={c.liked ? 'Unlike' : 'Like'}
            className={c.liked ? 'inbox-on inbox-liked' : ''} onClick={() => set((x) => ({ ...x, liked: !x.liked }))} />
          <Button size="sm" variant="ghost" iconOnly icon={c.hidden ? Eye : EyeOff} aria-label={c.hidden ? 'Unhide' : 'Hide from public'} onClick={() => set((x) => setHidden(x, !x.hidden))} />
          <Button size="sm" variant="ghost" iconOnly icon={Flag} aria-label={c.status === 'followup' ? 'Remove follow up' : 'Mark for follow up'} aria-pressed={c.status === 'followup'}
            className={c.status === 'followup' ? 'inbox-on' : ''} onClick={() => set((x) => setStatus(x, x.status === 'followup' ? 'open' : 'followup'))} />
          <Button size="sm" variant="ghost" iconOnly icon={Ban} aria-label={c.status === 'spam' ? 'Not spam' : 'Mark as spam'} aria-pressed={c.status === 'spam'}
            className={c.status === 'spam' ? 'inbox-on' : ''} onClick={() => set((x) => setStatus(x, x.status === 'spam' ? 'open' : 'spam'))} />
          <Menu align="right" width={248} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label="More actions" />}>
            {c.request
              ? <Link to={`/tickets/all-open?id=${c.request}`} className="ez-menu__item menu-item"><Ticket strokeWidth={SW} aria-hidden="true" /><span className="grow">Open request #{c.request}</span></Link>
              : <MenuItem icon={Ticket} onClick={onRequest}>Create request</MenuItem>}
            <MenuItem icon={MessagesSquare} onClick={onViewPost}>View all comments on this {post.kind}</MenuItem>
            <MenuItem icon={MailOpen} onClick={() => set((x) => ({ ...x, unread: true }))}>Mark as unread</MenuItem>
            <MenuItem icon={c.negative ? Smile : Frown} onClick={() => set((x) => ({ ...x, negative: !x.negative }))}>{c.negative ? 'Remove negative flag' : 'Flag as negative'}</MenuItem>
            <MenuSep />
            <MenuItem icon={Trash2} danger onClick={onDelete}>Delete on {net.label}</MenuItem>
          </Menu>
          <Button size="sm" variant="ghost" iconOnly icon={PanelRight} aria-label={panel ? 'Hide author panel' : 'Show author panel'} aria-pressed={panel}
            className={panel ? 'inbox-on' : ''} onClick={onPanel} />
          {c.status === 'open'
            ? <Button size="sm" variant="primary" icon={CircleCheck} onClick={() => set((x) => setStatus(x, 'done'))}>Mark done</Button>
            : <Button size="sm" icon={RotateCcw} onClick={() => set((x) => setStatus(x, 'open'))}>Reopen</Button>}
        </div>
      </div>

      {c.replying && (
        <div className="inbox-banner">
          <Avatar name={c.replying} size={24} />
          <span className="grow"><b>{c.replying}</b> is writing a reply to this comment. Wait for it, so {firstName(c.author)} is not answered twice.</span>
        </div>
      )}
      {c.autoHidden && c.hidden && (
        <div className="inbox-banner inbox-banner-warn">
          <ShieldAlert size={16} strokeWidth={SW} className="inbox-warn" aria-hidden="true" />
          <span className="grow">Auto-hidden by rule <b>{c.autoHidden}</b>. Only the author and their friends can still see it. <button type="button" className="inbox-syslink" onClick={onRules}>Edit moderation rules</button></span>
          <Button size="sm" onClick={() => set((x) => setHidden(x, false))}>Unhide</Button>
        </div>
      )}

      <div className="ez-thread inbox-msgs">
        <PostCard post={post} onViewAll={onViewPost} />
        <CommentThread c={c} post={post} onAuthor={panel ? undefined : onPanel} />
      </div>

      <div className="inbox-composer-wrap">
        <ReplyBox c={c} post={post} onSend={(mode, body) => { update(c.id, (x) => x); sendReply(c.id, mode, body) }} />
      </div>
    </div>
  )
}
