import Visitors from './Visitors'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, RefreshCw, ArrowDownUp, Check, Megaphone, ListFilter } from 'lucide-react'
import { Avatar, Chip, Button, Empty, Input, Menu, MenuItem, MenuLabel, MenuSep, Segmented, Tag, cx } from '../../components/ui'
import { IDENTITY_TAGS } from '../../data/mock'
import { THREADS, BACKLOG, BACKLOG_KINDS, threadsForView } from './data'
import { ProductTag } from './bits'
import ViewMenu from './ViewMenu'
import Conversation from './Conversation'
import ContactPanel from './ContactPanel'
import CommentsView from './commentsView'
import { CHANNELS, ChannelIcon, channelById } from './threadChannels'
import { CAMPAIGNS } from '../crm/data'
import './inbox.css'

let nextSplit = 1
// Keep thread + backlog state for the session, so notes added here survive a visit to another section.
const saved = { threads: null, backlog: null }

const narrow = () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 1360px)').matches

function InboxView(props) {
  return props.page === 'comments' ? <CommentsView /> : <ThreadsView {...props} />
}

function ThreadsView({ page }) {
  const [threads, setThreads] = useState(() => saved.threads ?? structuredClone(THREADS))
  const [backlog, setBacklog] = useState(() => saved.backlog ?? BACKLOG)
  useEffect(() => { saved.threads = threads; saved.backlog = backlog }, [threads, backlog])
  const [tagFilter, setTagFilter] = useState('all')
  const [kind, setKind] = useState('all')
  const [channel, setChannel] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('Newest')
  // Deep links: /inbox/<view>?thread=<id> (or ?t=<id>) opens that thread, in any view.
  // ?campaign=<id> lists the replies to that CRM campaign, with a dismissible filter chip.
  const [params, setParams] = useSearchParams()
  const linked = params.get('thread') ?? params.get('t')
  const campaignId = params.get('campaign')
  const campaign = campaignId ? CAMPAIGNS.find((c) => c.id === campaignId) ?? { id: campaignId, name: campaignId } : null
  const [selected, setSelectedState] = useState(() => linked)
  const setSelected = (id) => {
    setSelectedState(id)
    setParams({ ...(campaignId ? { campaign: campaignId } : {}), ...(id ? { thread: id } : {}) }, { replace: true })
  }
  const clearCampaign = () => setParams(selected ? { thread: selected } : {}, { replace: true })
  useEffect(() => { if (linked && linked !== selected) setSelectedState(linked) }, [params]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sideOpen, setSideOpen] = useState(() => !narrow())
  const [check, setCheck] = useState({ last: '09:00', running: false })

  const isBacklog = page === 'backlog'
  const isProduct = page === 'acme-crm' || page === 'acme-pay' || page === 'acme-store'

  const viewThreads = useMemo(() => threadsForView(page, threads), [page, threads])
  const tagCounts = useMemo(() => {
    const c = {}
    viewThreads.forEach((t) => { c[t.tag] = (c[t.tag] || 0) + 1 })
    return c
  }, [viewThreads])

  const [fromAd, setFromAd] = useState(false)
  const match = (t) => (channel === 'all' || t.channel === channel) && (!fromAd || !!t.ad)
    && (!q || (t.name + t.snippet + (t.subject || '') + (t.contact.email || '') + (t.contact.handle || '')).toLowerCase().includes(q.toLowerCase()))

  const rows = useMemo(() => {
    if (campaign) return threads.filter((t) => t.campaign === campaign.id && match(t))
    if (isBacklog) {
      return backlog
        .filter((b) => kind === 'all' || b.kind === kind)
        .map((b) => ({ ...threads.find((t) => t.id === b.threadId), backlog: b }))
        .filter(match)
    }
    let list = viewThreads.filter((t) => (tagFilter === 'all' || t.tag === tagFilter) && match(t))
    if (sort === 'Oldest') list = [...list].reverse()
    if (sort === 'Priority') list = [...list].sort((a, b) => (b.tag === 'vip') - (a.tag === 'vip') || b.flags.length - a.flags.length)
    return list
  }, [campaign, isBacklog, backlog, kind, threads, viewThreads, tagFilter, q, sort, channel, fromAd]) // eslint-disable-line react-hooks/exhaustive-deps

  const current = threads.find((t) => t.id === (selected ?? rows[0]?.id)) ?? null
  const currentBacklog = isBacklog ? backlog.find((b) => b.threadId === current?.id) : null

  const update = (id, fn) => setThreads((ts) => ts.map((t) => (t.id === id ? fn(t) : t)))
  const addEvent = (id, ev, patch = {}) => update(id, (t) => ({ ...t, ...patch, messages: [...t.messages, ev] }))
  const clearBacklog = (threadId) => setBacklog((bs) => bs.filter((b) => b.threadId !== threadId))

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
        flags: [], draft: null, typing: null, viewing: null, productSuggested: false, convTags: [], following: false,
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

  const productTags = IDENTITY_TAGS.filter((t) => tagCounts[t.id])
  const filterOn = channel !== 'all' || fromAd

  return (
    <div className={cx('inbox-root', sideOpen && 'side-open')}>
      {/* ---------- thread list ---------- */}
      <div className="inbox-list">
        <div className="inbox-list-head">
          <div className="inbox-list-bar">
            <ViewMenu section="inbox" page={page} />
            <span className="inbox-list-tools">
              <Menu align="right" width={220} trigger={
                <Button variant="ghost" size="sm" iconOnly icon={ListFilter} aria-label={filterOn ? `Filter: ${channel === 'all' ? 'from an ad' : channelById(channel).label}` : 'Filter by channel'} className={filterOn ? 'inbox-on' : ''} />
              }>
                <MenuLabel>Channel</MenuLabel>
                <MenuItem onClick={() => setChannel('all')} right={channel === 'all' ? <Check size={14} strokeWidth={1.8} /> : null}>All channels</MenuItem>
                {CHANNELS.map((c) => (
                  <MenuItem key={c.id} onClick={() => setChannel(c.id)} right={channel === c.id ? <Check size={14} strokeWidth={1.8} /> : null}>
                    <span className="row"><ChannelIcon id={c.id} boxed={false} size={16} />{c.label}</span>
                  </MenuItem>
                ))}
                <MenuSep />
                <MenuLabel>Source</MenuLabel>
                <MenuItem icon={Megaphone} onClick={() => setFromAd((v) => !v)} right={fromAd ? <Check size={14} strokeWidth={1.8} /> : null}>Came from an ad</MenuItem>
              </Menu>
              {!isBacklog && (
                <Menu align="right" width={180} trigger={<Button variant="ghost" size="sm" iconOnly icon={ArrowDownUp} aria-label={`Sort: ${sort.toLowerCase()}`} />}>
                  <MenuLabel>Sort</MenuLabel>
                  {['Newest', 'Oldest', 'Priority'].map((s) => (
                    <MenuItem key={s} onClick={() => setSort(s)} right={sort === s ? <Check size={14} strokeWidth={1.8} /> : null}>{s}</MenuItem>
                  ))}
                </Menu>
              )}
            </span>
          </div>
          <Input icon={Search} className="inbox-search" placeholder="Search name, email or message" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search conversations" />

          {filterOn && !campaign && (
            <div className="inbox-filters">
              {channel !== 'all' && <Tag onRemove={() => setChannel('all')}><ChannelIcon id={channel} boxed={false} size={14} />{channelById(channel).label}</Tag>}
              {fromAd && <Tag onRemove={() => setFromAd(false)}><Megaphone size={14} strokeWidth={1.8} aria-hidden="true" />From an ad</Tag>}
            </div>
          )}

          {campaign && (
            <div className="inbox-filters">
              <Tag onRemove={clearCampaign} className="inbox-campaign-tag">
                <Megaphone size={14} strokeWidth={1.8} aria-hidden="true" /><span className="truncate" title={`Replies to ${campaign.name}`}>Replies to {campaign.name}</span>
              </Tag>
            </div>
          )}

          {isProduct && !campaign && productTags.length > 0 && (
            <Segmented size="sm" value={tagFilter} onChange={setTagFilter}
              items={[{ id: 'all', label: 'All' }, ...productTags.map((t) => ({ id: t.id, label: t.label }))]} />
          )}

          {isBacklog && !campaign && (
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
          {rows.length === 0 && (campaign
            ? <Empty title="No open replies">Replies to this campaign were all handled. Clear the filter to see the whole view.</Empty>
            : <Empty title={isBacklog ? 'Backlog is clear' : 'No conversations'}>{isBacklog ? 'Nothing was skipped in the last check.' : 'Nothing matches this view.'}</Empty>)}
          {rows.map((t) => (
            <ThreadRow key={t.id} t={t} active={current?.id === t.id} showProduct={!isProduct || !!campaign}
              onClick={() => { setSelected(t.id); if (t.unread) update(t.id, (x) => ({ ...x, unread: false })) }} />
          ))}
        </div>
      </div>

      {/* ---------- conversation ---------- */}
      {current
        ? <Conversation key={current.id} t={current} view={page} backlogItem={currentBacklog}
            update={update} addEvent={addEvent} clearBacklog={clearBacklog} merge={merge} split={split} allThreads={threads}
            sideOpen={sideOpen} onToggleSide={() => setSideOpen((s) => !s)} />
        : <div className="inbox-conv"><Empty title="No conversation selected">Pick a conversation from the list.</Empty></div>}

      {/* ---------- contact sidebar ---------- */}
      {current && sideOpen && (
        <>
          <div className="inbox-side-scrim" onClick={() => setSideOpen(false)} />
          <ContactPanel key={current.id} t={current} update={update} addEvent={addEvent} />
        </>
      )}
    </div>
  )
}

// Row: 36px avatar + channel badge, name + time, one-line preview, then product and at most two badges
// (SLA, VIP, Backlog: DESIGN "badges only when they matter").
function rowBadges(t) {
  const b = t.backlog
  const out = []
  if (b) out.push(<Chip key="b" tone={b.severity === 'High' ? 'bad' : b.severity === 'Medium' ? 'warn' : undefined}>{BACKLOG_KINDS.find((k) => k.id === b.kind)?.label}</Chip>)
  if (t.flags.includes('sla')) out.push(<Chip key="sla" tone="warn">SLA <span className="ez-mono">25m</span></Chip>)
  if (t.tag === 'vip') out.push(<Chip key="vip" tone="acc">VIP</Chip>)
  if (!b && t.flags.includes('backlog')) out.push(<Chip key="bl" tone="bad">Backlog</Chip>)
  return out.slice(0, 2)
}

function ThreadRow({ t, active, onClick, showProduct }) {
  const b = t.backlog
  const badges = rowBadges(t)
  const time = b ? b.wait : t.status === 'snoozed' ? t.snoozedUntil : t.time
  return (
    <button type="button" className={cx('ez-conv', 'inbox-row', t.unread && 'ez-conv--unread')} aria-current={active ? 'true' : undefined} onClick={onClick}>
      <span className="inbox-row-av">
        <Avatar name={t.contact.avatarName} size={36} />
        <ChannelIcon id={t.channel} badge />
      </span>
      <span className="inbox-row-body">
        <span className="ez-conv__top">
          <span className="ez-conv__name">{t.name}</span>
          <span className="ez-conv__time">{b ? `waiting ${time}` : time}</span>
        </span>
        <span className="ez-conv__preview">{b ? b.finding : t.subject ?? t.snippet}</span>
        {(showProduct || badges.length > 0 || t.unread) && (
          <span className="ez-conv__meta">
            {showProduct && <ProductTag id={t.product} />}
            {badges}
            {t.unread && <span className="ez-unread-dot inbox-row-dot" aria-label="Unread" />}
          </span>
        )}
      </span>
    </button>
  )
}

export default function Page(props) {
  return props.page === 'visitors' ? <Visitors /> : <InboxView {...props} />
}
