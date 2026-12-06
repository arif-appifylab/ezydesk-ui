import Visitors from './Visitors'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, RefreshCw, Check, Megaphone, ListFilter, SquarePen, UserRound, UsersRound, UserX, CircleCheck, RotateCcw, Ellipsis } from 'lucide-react'
import { Avatar, Chip, Button, Empty, Input, Menu, MenuItem, MenuLabel, MenuSep, Modal, Segmented, Tag, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { identityTagsStore } from '../../data/workspace'
import { teamsStore } from '../settings/catalog'
import { THREADS, BACKLOG, BACKLOG_KINDS, threadsForView, viewOf } from './data'
import { ProductTag, firstName } from './bits'
import ViewMenu from './ViewMenu'
import Conversation from './Conversation'
import ContactPanel from './ContactPanel'
import CommentsView from './commentsView'
import { CHANNELS, ChannelIcon, channelById } from './threadChannels'
import { CAMPAIGNS } from '../crm/data'
import { useDisplay, DisplayMenu, RowMenu, NewConversationModal, Operators } from './listParts'
import { setConvUnread } from './unread'
import { translationStore } from '../../data/translation'
import { saved } from './threadStore'
import './inbox.css'

const ME = 'Rafi Hasan'
const AGENTS = TEAM.filter((m) => m.team === 'Support' || m.role === 'Manager')
const QUICK = [{ id: 'all', label: 'All' }, { id: 'unread', label: 'Unread' }, { id: 'unresolved', label: 'Unresolved' }]
const isActive = (t) => t.status === 'open' || t.status === 'pending'
const tick = <Check size={14} strokeWidth={1.8} />

let nextSplit = 1

const narrow = () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 1360px)').matches

// Assignee filter of the All view: any | me | none | p:<person> | t:<team id>
const assigneeLabel = (a) => (a === 'me' ? 'Me' : a === 'none' ? 'Unassigned' : a.startsWith('p:') ? a.slice(2) : teamsStore.get().find((x) => x.id === a.slice(2))?.name)
const assigneeMatch = (a, t) => a === 'any'
  || (a === 'me' && t.assignee === ME) || (a === 'none' && !t.assignee)
  || (a.startsWith('p:') && t.assignee === a.slice(2))
  || (a.startsWith('t:') && !!teamsStore.get().find((x) => x.id === a.slice(2))?.members.includes(t.assignee))

// Search covers every conversation and the full message text. Returns the matching line, or '' for a match on the contact.
function searchHit(t, ql) {
  const m = [...t.messages].reverse().find((x) => ['in', 'out', 'note', 'bot'].includes(x.k) && x.text?.toLowerCase().includes(ql))
  if (m) {
    const at = m.text.toLowerCase().indexOf(ql)
    const from = Math.max(0, at - 16)
    return (from > 0 ? '…' : '') + m.text.slice(from).replace(/\s+/g, ' ')
  }
  const head = [t.name, t.subject, t.snippet, t.contact.email, t.contact.handle, t.contact.company].filter(Boolean).join(' ').toLowerCase()
  return head.includes(ql) ? '' : null
}

function InboxView(props) {
  return props.page === 'comments' ? <CommentsView /> : <ThreadsView {...props} />
}

function ThreadsView({ page }) {
  const navigate = useNavigate()
  const [threads, setThreads] = useState(() => saved.threads ?? structuredClone(THREADS))
  const [backlog, setBacklog] = useState(() => saved.backlog ?? BACKLOG)
  useEffect(() => { saved.threads = threads; saved.backlog = backlog }, [threads, backlog])
  // The sidebar's unread count follows the list as conversations are read.
  useEffect(() => { setConvUnread(threads.filter((t) => t.unread && isActive(t)).length) }, [threads])
  const [tagFilter, setTagFilter] = useState('all')
  const [kind, setKind] = useState('all')
  const [channel, setChannel] = useState('all')
  const [assignee, setAssignee] = useState('any')
  const [quick, setQuick] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('Newest')
  const [display, setDisplay] = useDisplay()
  const [newOpen, setNewOpen] = useState(false)
  const [ctx, setCtx] = useState(null) // row menu: { id, x, y }
  const [blockId, setBlockId] = useState(null)
  const [insert, setInsert] = useState(null) // text for the chat box, from Copilot › Share
  // Deep links: /inbox/<view>?thread=<id> (or ?t=<id>) opens that thread, in any view. ?q=<text> searches.
  // ?campaign=<id> lists the replies to that CRM campaign, with a dismissible filter chip.
  const [params, setParams] = useSearchParams()
  const linked = params.get('thread') ?? params.get('t')
  const campaignId = params.get('campaign')
  // ?q=<text> prefills the search (Reports drill-ins and AI topics open a filtered list).
  const linkedQ = params.get('q')
  useEffect(() => { if (linkedQ != null) setQ(linkedQ) }, [linkedQ])
  const campaign = campaignId ? CAMPAIGNS.find((c) => c.id === campaignId) ?? { id: campaignId, name: campaignId } : null
  const [selected, setSelectedState] = useState(() => linked)
  // Phone: the list shows first; a conversation opens full width once one is picked.
  const [opened, setOpened] = useState(() => !!linked)
  const setSelected = (id) => {
    setSelectedState(id)
    setParams({ ...(campaignId ? { campaign: campaignId } : {}), ...(id ? { thread: id } : {}) }, { replace: true })
  }
  const clearCampaign = () => setParams(selected ? { thread: selected } : {}, { replace: true })
  useEffect(() => { if (linked && linked !== selected) { setSelectedState(linked); setOpened(true) } }, [params]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sideOpen, setSideOpen] = useState(() => !narrow())
  const [check, setCheck] = useState({ last: '09:00', running: false })

  const isBacklog = page === 'backlog'
  const isAll = page === 'all'
  const isProduct = page === 'acme-crm' || page === 'acme-pay' || page === 'acme-store'
  const ql = q.trim().toLowerCase()
  const searching = ql.length > 0

  const viewThreads = useMemo(() => threadsForView(page, threads), [page, threads])
  const tagCounts = useMemo(() => {
    const c = {}
    viewThreads.forEach((t) => { c[t.tag] = (c[t.tag] || 0) + 1 })
    return c
  }, [viewThreads])

  const [fromAd, setFromAd] = useState(false)
  const match = (t) => (channel === 'all' || t.channel === channel) && (!fromAd || !!t.ad)
    && (quick === 'all' || (quick === 'unread' ? t.unread : isActive(t)))

  const rows = useMemo(() => {
    if (searching) {
      return threads.filter(match).flatMap((t) => {
        const hit = searchHit(t, ql)
        return hit == null ? [] : [{ ...t, found: { view: viewOf(t), text: hit } }]
      })
    }
    if (campaign) return threads.filter((t) => t.campaign === campaign.id && match(t))
    if (isBacklog) {
      return backlog
        .filter((b) => kind === 'all' || b.kind === kind)
        .map((b) => ({ ...threads.find((t) => t.id === b.threadId), backlog: b }))
        .filter(match)
    }
    let list = viewThreads.filter((t) => (tagFilter === 'all' || t.tag === tagFilter) && (!isAll || assigneeMatch(assignee, t)) && match(t))
    if (sort === 'Oldest') list = [...list].reverse()
    if (sort === 'Priority') list = [...list].sort((a, b) => (b.tag === 'vip') - (a.tag === 'vip') || b.flags.length - a.flags.length)
    return list
  }, [campaign, isBacklog, isAll, backlog, kind, threads, viewThreads, tagFilter, ql, sort, channel, fromAd, assignee, quick]) // eslint-disable-line react-hooks/exhaustive-deps

  const current = threads.find((t) => t.id === (selected ?? rows[0]?.id)) ?? null
  const currentBacklog = isBacklog ? backlog.find((b) => b.threadId === current?.id) : null

  const update = (id, fn) => setThreads((ts) => ts.map((t) => (t.id === id ? fn(t) : t)))
  const addEvent = (id, ev, patch = {}) => update(id, (t) => ({ ...t, ...patch, messages: [...t.messages, ev] }))
  const clearBacklog = (threadId) => setBacklog((bs) => bs.filter((b) => b.threadId !== threadId))
  const sys = (icon, text, vis = 'agent') => ({ k: 'sys', vis, icon, text, at: 'Just now' })

  // Row actions (hover buttons and the right-click menu).
  const rowResolve = (id) => addEvent(id, sys('check', `Conversation resolved by ${ME} · CSAT survey sent`, 'customer'), { status: 'resolved', unread: false })
  const rowReopen = (id) => addEvent(id, sys('user', `Reopened by ${ME}`), { status: 'open' })
  const rowUnread = (id) => update(id, (t) => ({ ...t, unread: !t.unread }))
  const rowAssign = (id, name) => addEvent(id, sys('user', name ? `Assigned to ${name} by ${ME}` : `Unassigned by ${ME}`), { assignee: name })
  const rowBlock = (id) => {
    const t = threads.find((x) => x.id === id)
    const who = t.channel === 'chat' ? 'Visitor' : 'Contact'
    addEvent(id, sys('ban', t.blocked ? `${who} unblocked by ${ME}` : `${who} blocked by ${ME}`), { blocked: !t.blocked })
    setBlockId(null)
  }
  const closeCtx = useCallback(() => setCtx(null), [])
  const ctxThread = ctx ? threads.find((t) => t.id === ctx.id) : null
  const blockThread = blockId ? threads.find((t) => t.id === blockId) : null

  const open = (t) => { setSelected(t.id); setOpened(true); if (t.unread) update(t.id, (x) => ({ ...x, unread: false })) }
  const createConversation = (t) => {
    // Auto-translate (Settings) only applies to conversations started after it was switched on.
    setThreads((ts) => [{ ...t, translateOn: translationStore.get().auto }, ...ts])
    setNewOpen(false); setQ(''); setSelectedState(t.id); setOpened(true)
    navigate(`/inbox/mine?thread=${t.id}`)
  }
  const showOperator = (name) => { setQ(''); setAssignee(name === ME ? 'me' : `p:${name}`); navigate('/inbox/all') }

  // Merge other threads into the target, oldest first, with a session divider per merged thread.
  const merge = (targetId, ids) => setThreads((ts) => {
    const src = ts.filter((x) => ids.includes(x.id))
    const merged = src.flatMap((x) => [
      { k: 'session', text: `Session from ${/^\d/.test(x.time) ? `${x.time} ago` : x.time} ·${x.contact.visitor.pages[0]} · merged manually` },
      ...x.messages.filter((m) => m.k !== 'session'),
    ])
    return ts.filter((x) => !ids.includes(x.id)).map((x) => (x.id !== targetId ? x : {
      ...x,
      sessions: x.sessions + src.length,
      messages: [...merged, { k: 'session', text: 'Latest session' }, ...x.messages,
        { k: 'sys', vis: 'agent', icon: 'merge', text: `${src.length} thread${src.length > 1 ? 's' : ''} merged by Rafi Hasan`, at: 'Just now' }],
    }))
  })

  // Split one customer message out into a new conversation with the same contact.
  const split = (id, idx) => {
    const nid = `${id}-split${nextSplit++}`
    setThreads((ts) => {
      const src = ts.find((x) => x.id === id)
      const m = src.messages[idx]
      const note = (text) => ({ k: 'sys', vis: 'agent', icon: 'split', text, at: 'Just now' })
      const fresh = {
        ...src, id: nid, status: 'open', assignee: 'Rafi Hasan', shift: 'Morning', time: 'now', unread: false, sessions: 1,
        flags: [], slaLeft: undefined, draft: null, typing: null, viewing: null, productSuggested: false, convTags: [], following: false,
        subject: src.subject ? (m.text.split('\n').find((l) => l.length > 12) ?? m.text).slice(0, 60) : undefined,
        snippet: m.text || src.snippet,
        messages: [note(`Split from the conversation with ${src.name} by Rafi Hasan`), { ...m, quoted: undefined }],
      }
      const rest = { ...src, messages: [...src.messages.filter((_, i) => i !== idx), note('1 message split into a new conversation by Rafi Hasan')] }
      return [fresh, ...ts.map((x) => (x.id === id ? rest : x))]
    })
    setSelected(nid)
  }

  const runCheck = () => {
    setCheck({ last: '09:00', running: true })
    setTimeout(() => setCheck({ last: 'just now', running: false }), 1400)
  }

  const productTags = identityTagsStore.get().filter((t) => tagCounts[t.id])
  const filterOn = channel !== 'all' || fromAd
  const assigneeOn = isAll && assignee !== 'any'
  const people = [...new Set(threads.filter((t) => isActive(t) && t.assignee && t.assignee !== ME).map((t) => t.assignee))]

  return (
    <div className={cx('inbox-root', sideOpen && 'side-open', opened && current && 'inbox-root--open')}>
      {/* ---------- thread list ---------- */}
      <div className="inbox-list">
        <div className="inbox-list-head">
          <div className="inbox-list-bar">
            <ViewMenu section="inbox" page={page} />
            <span className="inbox-list-tools">
              <Button variant="ghost" size="sm" iconOnly icon={SquarePen} aria-label="New conversation" onClick={() => setNewOpen(true)} />
              {isAll && (
                <Menu align="right" width={220} trigger={
                  <Button variant="ghost" size="sm" iconOnly icon={UserRound} aria-label={assigneeOn ? `Assignee: ${assigneeLabel(assignee)}` : 'Filter by assignee'} className={assigneeOn ? 'inbox-on' : ''} />
                }>
                  <MenuLabel>Assignee</MenuLabel>
                  <MenuItem onClick={() => setAssignee('any')} right={assignee === 'any' ? tick : null}>Anyone</MenuItem>
                  <MenuItem icon={UserRound} onClick={() => setAssignee('me')} right={assignee === 'me' ? tick : null}>Me</MenuItem>
                  <MenuItem icon={UserX} onClick={() => setAssignee('none')} right={assignee === 'none' ? tick : null}>Unassigned</MenuItem>
                  {people.length > 0 && <MenuSep />}
                  {people.map((n) => (
                    <MenuItem key={n} onClick={() => setAssignee(`p:${n}`)} right={assignee === `p:${n}` ? tick : null}>
                      <span className="row"><Avatar name={n} size={24} />{n}</span>
                    </MenuItem>
                  ))}
                  <MenuSep />
                  <MenuLabel>Team</MenuLabel>
                  {teamsStore.get().map((g) => (
                    <MenuItem key={g.id} icon={UsersRound} onClick={() => setAssignee(`t:${g.id}`)} right={assignee === `t:${g.id}` ? tick : null}>{g.name}</MenuItem>
                  ))}
                </Menu>
              )}
              <Menu align="right" width={220} trigger={
                <Button variant="ghost" size="sm" iconOnly icon={ListFilter} aria-label={filterOn ? `Filter: ${channel === 'all' ? 'from an ad' : channelById(channel).label}` : 'Filter by channel'} className={filterOn ? 'inbox-on' : ''} />
              }>
                <MenuLabel>Channel</MenuLabel>
                <MenuItem onClick={() => setChannel('all')} right={channel === 'all' ? tick : null}>All channels</MenuItem>
                {CHANNELS.map((c) => (
                  <MenuItem key={c.id} onClick={() => setChannel(c.id)} right={channel === c.id ? tick : null}>
                    <span className="row"><ChannelIcon id={c.id} boxed={false} size={16} />{c.label}</span>
                  </MenuItem>
                ))}
                <MenuSep />
                <MenuLabel>Source</MenuLabel>
                <MenuItem icon={Megaphone} onClick={() => setFromAd((v) => !v)} right={fromAd ? tick : null}>Came from an ad</MenuItem>
              </Menu>
              <DisplayMenu display={display} setDisplay={setDisplay} sort={sort} setSort={setSort} showSort={!isBacklog && !searching} />
            </span>
          </div>
          <Input icon={Search} className="inbox-search" placeholder="Search all conversations" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search all conversations" />

          {!isBacklog && <Segmented size="sm" value={quick} onChange={setQuick} items={QUICK} />}

          {(filterOn || assigneeOn) && !campaign && (
            <div className="inbox-filters">
              {assigneeOn && !searching && <Tag onRemove={() => setAssignee('any')}><UserRound size={14} strokeWidth={1.8} aria-hidden="true" />{assigneeLabel(assignee)}</Tag>}
              {channel !== 'all' && <Tag onRemove={() => setChannel('all')}><ChannelIcon id={channel} boxed={false} size={14} />{channelById(channel).label}</Tag>}
              {fromAd && <Tag onRemove={() => setFromAd(false)}><Megaphone size={14} strokeWidth={1.8} aria-hidden="true" />From an ad</Tag>}
            </div>
          )}

          {campaign && !searching && (
            <div className="inbox-filters">
              <Tag onRemove={clearCampaign} className="inbox-campaign-tag">
                <Megaphone size={14} strokeWidth={1.8} aria-hidden="true" /><span className="truncate" title={`Replies to ${campaign.name}`}>Replies to {campaign.name}</span>
              </Tag>
            </div>
          )}

          {isProduct && !campaign && !searching && productTags.length > 0 && (
            <Segmented size="sm" value={tagFilter} onChange={setTagFilter}
              items={[{ id: 'all', label: 'All' }, ...productTags.map((t) => ({ id: t.id, label: t.label }))]} />
          )}

          {isBacklog && !campaign && !searching && (
            <>
              <div className="inbox-check">
                <div className="grow">
                  <div className="ez-row-title">{check.running ? 'Checking all open threads' : <>Last check <span className="ez-mono">{check.last}</span></>}</div>
                  <div className="ez-meta">Next check <span className="ez-mono">13:00</span> · Morning shift</div>
                </div>
                <Button size="sm" icon={RefreshCw} onClick={runCheck} disabled={check.running} className={check.running ? 'inbox-spin' : ''}>Run now</Button>
              </div>
              <Segmented size="sm" value={kind} onChange={setKind} items={BACKLOG_KINDS.map((k) => ({ id: k.id, label: k.label }))} />
            </>
          )}
        </div>

        <div className="inbox-list-scroll">
          {searching && rows.length > 0 && <div className="ez-meta inbox-search-note">Results from all conversations</div>}
          {rows.length === 0 && (searching
            ? <Empty title="No results">No conversation or message matches “{q.trim()}”.</Empty>
            : campaign
              ? <Empty title="No open replies">Replies to this campaign were all handled. Clear the filter to see the whole view.</Empty>
              : <Empty title={isBacklog ? 'Backlog is clear' : 'No conversations'}>{isBacklog ? 'Nothing was skipped in the last check.' : 'Nothing matches this view.'}</Empty>)}
          {rows.map((t) => (
            <ThreadRow key={t.id} t={t} active={current?.id === t.id} display={display} showProduct={!isProduct || !!campaign || searching}
              onClick={() => open(t)}
              onResolve={() => (t.status === 'resolved' ? rowReopen(t.id) : rowResolve(t.id))}
              onMenu={(x, y) => setCtx({ id: t.id, x, y })} />
          ))}
        </div>

        <Operators threads={threads} current={current} onShow={showOperator}
          onTransfer={(name) => rowAssign(current.id, name)} />
      </div>

      {/* ---------- conversation ---------- */}
      {current
        ? <Conversation key={current.id} t={current} view={page} backlogItem={currentBacklog}
            update={update} addEvent={addEvent} clearBacklog={clearBacklog} merge={merge} split={split} allThreads={threads}
            sideOpen={sideOpen} onToggleSide={() => setSideOpen((s) => !s)} onBack={() => setOpened(false)} insert={insert} />
        : <div className="inbox-conv"><Empty title="No conversation selected">Pick a conversation from the list.</Empty></div>}

      {/* ---------- contact sidebar ---------- */}
      {current && sideOpen && (
        <>
          <div className="inbox-side-scrim" onClick={() => setSideOpen(false)} />
          <ContactPanel key={current.id} t={current} update={update} addEvent={addEvent} onOpenThread={setSelected} onInsert={(text) => setInsert({ id: current.id, text, n: Date.now() })} />
        </>
      )}

      {ctxThread && (
        <RowMenu at={ctx} t={ctxThread} agents={AGENTS} onClose={closeCtx}
          onResolve={() => rowResolve(ctxThread.id)} onReopen={() => rowReopen(ctxThread.id)} onUnread={() => rowUnread(ctxThread.id)}
          onAssign={(name) => rowAssign(ctxThread.id, name)}
          onBlock={() => (ctxThread.blocked ? rowBlock(ctxThread.id) : setBlockId(ctxThread.id))} />
      )}
      <NewConversationModal open={newOpen} onClose={() => setNewOpen(false)} threads={threads} onCreate={createConversation} />
      <Modal open={!!blockThread} onClose={() => setBlockId(null)} title={blockThread ? `Block ${firstName(blockThread.name)}?` : ''} width={440}
        footer={<><Button variant="ghost" onClick={() => setBlockId(null)}>Cancel</Button><Button variant="danger" onClick={() => rowBlock(blockId)}>Block</Button></>}>
        <p>They will not be able to send new messages. You can unblock them at any time.</p>
      </Modal>
    </div>
  )
}

// Row: 36px avatar + channel badge, name + time, one-line preview, then product and at most two badges
// (SLA, VIP, Backlog: DESIGN "badges only when they matter"). The Display menu turns each part on or off.
function rowBadges(t, display) {
  const b = t.backlog
  const out = []
  if (b) out.push(<Chip key="b" tone={b.severity === 'High' ? 'bad' : b.severity === 'Medium' ? 'warn' : undefined}>{BACKLOG_KINDS.find((k) => k.id === b.kind)?.label}</Chip>)
  if (display.sla && t.flags.includes('sla') && t.slaLeft && isActive(t)) out.push(<Chip key="sla" tone={parseInt(t.slaLeft, 10) < 15 ? 'bad' : 'warn'}>SLA <span className="ez-mono">{t.slaLeft}</span></Chip>)
  if (display.vip && t.tag === 'vip') out.push(<Chip key="vip" tone="acc">VIP</Chip>)
  if (!b && t.flags.includes('backlog')) out.push(<Chip key="bl" tone="bad">Backlog</Chip>)
  return out.slice(0, 2)
}

function ThreadRow({ t, active, onClick, onResolve, onMenu, showProduct, display }) {
  const b = t.backlog
  const badges = rowBadges(t, display)
  const time = b ? b.wait : t.status === 'snoozed' ? t.snoozedUntil : t.time
  const product = showProduct && display.product
  const tags = display.tags ? t.convTags.slice(0, 2) : []
  const preview = t.found?.text || (b ? b.finding : t.subject ?? t.snippet)
  const hasMeta = product || badges.length > 0 || tags.length > 0 || t.found || t.assignee || t.unread
  return (
    <div className="inbox-row-wrap" onContextMenu={(e) => { e.preventDefault(); onMenu(e.clientX, e.clientY) }}>
      <button type="button" className={cx('ez-conv', 'inbox-row', t.unread && 'ez-conv--unread')} aria-current={active ? 'true' : undefined} onClick={onClick}>
        <span className="inbox-row-av">
          <Avatar name={t.contact.avatarName} size={36} />
          {display.channel && <ChannelIcon id={t.channel} badge />}
        </span>
        <span className="inbox-row-body">
          <span className="ez-conv__top">
            <span className="ez-conv__name">{t.name}</span>
            <span className="ez-conv__time">{b ? `waiting ${time}` : time}</span>
          </span>
          {(display.preview || t.found?.text) && <span className="ez-conv__preview">{preview}</span>}
          {hasMeta && (
            <span className="ez-conv__meta">
              {t.found && <span className="inbox-row-view">{t.found.view}</span>}
              {product && <ProductTag id={t.product} />}
              {badges}
              {tags.map((g) => <span key={g} className="inbox-row-tag"># {g}</span>)}
              <span className="inbox-row-end">
                {t.assignee && <Avatar name={t.assignee} size={20} />}
                {t.unread && <span className="ez-unread-dot" aria-label="Unread" />}
              </span>
            </span>
          )}
        </span>
      </button>
      <span className="inbox-row-actions">
        <Button variant="ghost" size="sm" iconOnly icon={t.status === 'resolved' ? RotateCcw : CircleCheck} aria-label={t.status === 'resolved' ? 'Reopen' : 'Resolve'} onClick={onResolve} />
        <Button variant="ghost" size="sm" iconOnly icon={Ellipsis} aria-label={`More actions for ${t.name}`}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onMenu(r.left, r.bottom + 4) }} />
      </span>
    </div>
  )
}

export default function Page(props) {
  return props.page === 'visitors' ? <Visitors /> : <InboxView {...props} />
}
