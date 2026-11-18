import './support.css'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, Send, StickyNote, UserPlus, Eye, Link2, CheckCircle2, RotateCcw, ThumbsUp, Plus, GitMerge,
  ExternalLink, MessageSquareReply,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Avatar, Panel, KpiRow, Segmented, Input, Textarea, Field, Modal, Drawer,
  Menu, MenuItem, MenuLabel, Empty, Progress,
} from '../../../../components/ui'
import { ORGS, STAFF, STAFF_ME, orgById } from '../../data'
import { useToast, OrgTag, SelectV, fmt } from './kit'

/* ---------------- data ---------------- */
const THREADS = [
  { id: 'S-2291', org: 'daraz-mart', from: 'Rakib Hasan', role: 'Owner', subject: 'WhatsApp messages delayed by 10+ minutes since this morning', topic: 'Channels', priority: 'high', status: 'open', assignee: 'Tom Becker', updated: '9 min ago', unread: true,
    msgs: [
      { by: 'Rakib Hasan', kind: 'org', at: '09:12', text: 'Since around 8:30 our WhatsApp chats arrive in the inbox 10 to 15 minutes late. Customers are sending the same message three times. Website chat is fine.' },
      { by: 'Tom Becker', kind: 'note', at: '09:20', text: 'Meta webhook queue for this number shows backlog of 1,240. Same pattern as the degraded channel webhooks on the health page.' },
      { by: 'Tom Becker', kind: 'staff', at: '09:24', text: 'Thanks Rakib, we can see the delay on our side and are working on it. Nothing is lost; delayed messages will land in order. I will update you within 30 minutes.' },
      { by: 'Rakib Hasan', kind: 'org', at: '09:41', text: 'Still seeing delays. Can you tell us if we should switch customers to website chat for now?' },
    ] },
  { id: 'S-2290', org: 'kite', from: 'Priya Mehta', role: 'Owner', subject: 'Help importing 3 Jira projects before trial ends', topic: 'Data import', priority: 'normal', status: 'open', assignee: null, updated: '32 min ago', unread: true,
    msgs: [{ by: 'Priya Mehta', kind: 'org', at: '08:55', text: 'We want to bring over 3 Jira projects (about 4,800 issues) into Projects. The importer stops at 2,000 items. Can the limit be raised for us during the trial?' }] },
  { id: 'S-2288', org: 'hoshi', from: 'Yuki Tanaka', role: 'Owner', subject: 'AI agent replied in English to Japanese customers', topic: 'AI & MCP', priority: 'normal', status: 'open', assignee: 'Lina Haque', updated: '1 hour ago',
    msgs: [
      { by: 'Yuki Tanaka', kind: 'org', at: 'Yesterday', text: 'Our Order help agent answered several Japanese chats in English. Agent language is set to "Match customer". Examples: chats 88213, 88240.' },
      { by: 'Lina Haque', kind: 'staff', at: '08:10', text: 'Thanks Yuki, I have the chat IDs and passed them to the AI team. Short-term fix: add Japanese as a fixed reply language on that agent.' },
    ] },
  { id: 'S-2286', org: 'northwind', from: 'Sam Patel', role: 'Owner', subject: 'How do we pause the workspace instead of cancelling?', topic: 'Account', priority: 'normal', status: 'pending', assignee: 'Lina Haque', updated: '3 hours ago',
    msgs: [
      { by: 'Sam Patel', kind: 'org', at: 'Mon', text: 'We are quiet until January. Is there a way to pause everything so the team does not lose data?' },
      { by: 'Lina Haque', kind: 'staff', at: 'Mon', text: 'Hi Sam, yes. I can set the workspace to read-only until 6 January; data, channels and help center stay as they are. Would you like that?' },
    ] },
  { id: 'S-2284', org: 'rossi', from: 'Giulia Conti', role: 'Admin', subject: 'Chat widget not loading on our checkout page', topic: 'Widget', priority: 'high', status: 'open', assignee: null, updated: '4 hours ago',
    msgs: [{ by: 'Giulia Conti', kind: 'org', at: '06:02', text: 'Widget loads on the homepage but not on /checkout. Console shows "Refused to load script" from widget.ezydesk.app. We added your domain to our CSP last week.' }] },
  { id: 'S-2281', org: null, email: 'ops@brightlane.co', from: 'Kofi Mensah', role: 'Unknown', subject: 'Cannot log in after domain change', topic: 'Account', priority: 'normal', status: 'open', assignee: null, updated: 'Yesterday',
    msgs: [{ by: 'Kofi Mensah', kind: 'org', at: 'Yesterday', text: 'We changed our company email domain from brightlane.io to brightlane.co and now nobody can log in with SSO.' }] },
  { id: 'S-2279', org: 'shikho', from: 'Tahmina Akter', role: 'Owner', subject: 'Campaign stuck at 62% sending', topic: 'Campaigns', priority: 'normal', status: 'resolved', assignee: 'Tom Becker', updated: 'Mon',
    msgs: [
      { by: 'Tahmina Akter', kind: 'org', at: 'Sun', text: 'Our "Exam week" email campaign has been at 62% for two hours.' },
      { by: 'Tom Becker', kind: 'staff', at: 'Mon', text: 'The job was retried and finished: 18,420 of 18,420 sent. Sorry for the delay.' },
    ] },
  { id: 'S-2275', org: 'carter', from: 'John Carter', role: 'Owner', subject: 'Can we connect two Instagram accounts?', topic: 'Channels', priority: 'low', status: 'pending', assignee: 'Lina Haque', updated: 'Sun',
    msgs: [
      { by: 'John Carter', kind: 'org', at: 'Sat', text: 'We run two brands. Can both Instagram accounts go into one inbox?' },
      { by: 'Lina Haque', kind: 'staff', at: 'Sun', text: 'Yes, add the second one under Settings, Channels, Instagram. Each account can route to its own team. Let me know once it is connected.' },
    ] },
]
const ORG_ERRORS = {
  'daraz-mart': [{ t: '09:38', text: 'WhatsApp webhook delivery delayed (queue 1,240)', tone: 'warn' }, { t: '08:31', text: 'Meta Cloud API 429 rate limit, 14 times', tone: 'bad' }],
  kite: [{ t: '08:52', text: 'Import job stopped at item limit (2,000)', tone: 'warn' }],
  hoshi: [{ t: 'Yesterday', text: 'AI agent language detection fell back to default, 12 times', tone: 'warn' }],
  rossi: [{ t: '06:00', text: 'Widget script blocked by CSP on rossilabs.it/checkout', tone: 'bad' }],
  northwind: [],
  shikho: [{ t: 'Sun', text: 'Campaign send job timed out, retried', tone: 'warn' }],
}
const LIMITS = { chats30: 10000, aiActions30: 6000 }

const REQUESTS = [
  { id: 'FR-118', title: 'Shopify order edits from the inbox', area: 'Integrations', status: 'planned', votes: ['acme', 'hoshi', 'daraz-mart', 'northwind', 'fjord'], mrr: false, notes: 'Planned for January. Needs write scope on Shopify app.' },
  { id: 'FR-121', title: 'WhatsApp Flows support', area: 'Channels', status: 'review', votes: ['daraz-mart', 'shikho', 'kite'], notes: '' },
  { id: 'FR-109', title: 'Agent-level CSAT breakdown in reports', area: 'Reports', status: 'progress', votes: ['acme', 'rossi', 'shikho', 'carter'], notes: 'Design done, in build.' },
  { id: 'FR-124', title: 'Japanese help center theme', area: 'Help center', status: 'review', votes: ['hoshi'], notes: '' },
  { id: 'FR-102', title: 'Round-robin by shift for requests', area: 'Requests', status: 'shipped', votes: ['acme', 'rossi', 'daraz-mart', 'shikho', 'northwind', 'hoshi'], notes: 'Shipped 4 Nov. Announced in changelog.' },
  { id: 'FR-125', title: 'Pause workspace instead of cancelling', area: 'Account', status: 'review', votes: ['northwind', 'fjord'], notes: '' },
  { id: 'FR-126', title: 'Edit Shopify orders inside chat', area: 'Integrations', status: 'review', votes: ['carter'], notes: 'Looks like a duplicate of FR-118.' },
  { id: 'FR-113', title: 'Telegram channel bots in campaigns', area: 'Campaigns', status: 'planned', votes: ['kite', 'shikho'], notes: '' },
  { id: 'FR-097', title: 'MCP tool to create invoices', area: 'AI & MCP', status: 'progress', votes: ['acme', 'carter', 'kite'], notes: '' },
  { id: 'FR-090', title: 'Help center article versions', area: 'Help center', status: 'shipped', votes: ['acme', 'shikho'], notes: '' },
]
const COLS = [
  { id: 'review', label: 'Under review' }, { id: 'planned', label: 'Planned' }, { id: 'progress', label: 'In progress' }, { id: 'shipped', label: 'Shipped' },
]
const NPS = [
  { id: 1, org: 'hoshi', by: 'Yuki Tanaka', score: 10, at: '16 Nov', text: 'The AI agent handles most order questions now. Setup took one afternoon.', followed: false },
  { id: 2, org: 'northwind', by: 'Sam Patel', score: 4, at: '15 Nov', text: 'Too many sections we do not use. Hard to find settings.', followed: false },
  { id: 3, org: 'daraz-mart', by: 'Rakib Hasan', score: 7, at: '15 Nov', text: 'Good overall but WhatsApp reliability this month was not great.', followed: false },
  { id: 4, org: 'acme', by: 'Arif Sarkar', score: 9, at: '14 Nov', text: 'Inbox plus projects in one place is why we moved.', followed: true },
  { id: 5, org: 'rossi', by: 'Marco Rossi', score: 8, at: '12 Nov', text: 'Would love better reports per agent.', followed: false },
  { id: 6, org: 'shikho', by: 'Tahmina Akter', score: 9, at: '11 Nov', text: 'Support team is quick to reply.', followed: false },
  { id: 7, org: 'carter', by: 'John Carter', score: 6, at: '10 Nov', text: 'Still learning it. Onboarding emails helped.', followed: false },
  { id: 8, org: 'kite', by: 'Priya Mehta', score: 10, at: '10 Nov', text: '', followed: false },
  { id: 9, org: 'fjord', by: 'Ingrid Berg', score: 3, at: '8 Nov', text: 'Moving to a simpler tool, we are a small shop.', followed: true },
]

const prTone = { high: 'bad', normal: undefined, low: undefined }
const stTone = { open: 'info', pending: 'warn', resolved: 'ok' }
const orgStatusTone = { active: 'ok', trial: 'info', 'at-risk': 'warn', suspended: 'bad', deletion: 'bad' }

/* ---------------- inbox ---------------- */
function OrgContext({ thread, onLink, toast }) {
  const o = thread.org ? orgById(thread.org) : null
  if (!o) {
    return (
      <aside className="adm-support-side">
        <div className="adm-support-side-sec">
          <div className="muted small" style={{ marginBottom: 8 }}>Sender</div>
          <div className="row"><Avatar name={thread.from} size={28} /><div className="grow"><b>{thread.from}</b><div className="muted small truncate">{thread.email}</div></div></div>
        </div>
        <div className="adm-support-side-sec">
          <Empty icon={Link2} title="Not linked to an organization" action={<Button size="sm" variant="primary" icon={Link2} onClick={onLink}>Link to organization</Button>}>
            <div className="small">The sender's email did not match any workspace member.</div>
          </Empty>
        </div>
      </aside>
    )
  }
  const errs = ORG_ERRORS[o.id] ?? []
  return (
    <aside className="adm-support-side">
      <div className="adm-support-side-sec">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <OrgTag id={o.id} sub={o.domain} lg />
          <Chip tone={orgStatusTone[o.status]}>{o.status === 'at-risk' ? 'At risk' : o.status[0].toUpperCase() + o.status.slice(1)}</Chip>
        </div>
        <div className="row wrap" style={{ marginTop: 12, gap: 6 }}>
          <Button size="sm" icon={Eye} onClick={() => toast(`Impersonation for ${o.name} starts from Organizations; reason will be required`)}>Impersonate</Button>
          <Link to="/orgs/all" className="btn sm ghost"><ExternalLink />Open org</Link>
          <Button size="sm" variant="ghost" iconOnly icon={Link2} onClick={onLink} aria-label="Link to a different org" title="Link to a different org" />
        </div>
      </div>
      <div className="adm-support-side-sec">
        <div className="muted small" style={{ marginBottom: 8 }}>Organization</div>
        <dl className="adm-support-kv">
          <dt>Type</dt><dd>{o.type}</dd>
          <dt>Country</dt><dd>{o.country}</dd>
          <dt>Owner</dt><dd>{o.owner}</dd>
          <dt>Seats</dt><dd>{o.seats}</dd>
          <dt>Products</dt><dd>{o.products}</dd>
          <dt>Created</dt><dd>{o.created}</dd>
          {o.trialEnds && <><dt>Trial ends</dt><dd>{o.trialEnds}</dd></>}
          <dt>Health</dt><dd className="row"><span style={{ width: 70 }}><Progress value={o.health} tone={o.health < 50 ? 'bad' : o.health < 75 ? 'warn' : 'ok'} /></span>{o.health}</dd>
        </dl>
      </div>
      <div className="adm-support-side-sec">
        <div className="muted small" style={{ marginBottom: 8 }}>Usage, last 30 days</div>
        <div className="stack sm">
          <div><div className="row between small"><span>Chats</span><span className="muted">{fmt(o.chats30)} / {fmt(LIMITS.chats30)}</span></div><Progress value={Math.min(100, (o.chats30 / LIMITS.chats30) * 100)} /></div>
          <div><div className="row between small"><span>AI agent actions</span><span className="muted">{fmt(o.aiActions30)} / {fmt(LIMITS.aiActions30)}</span></div><Progress value={Math.min(100, (o.aiActions30 / LIMITS.aiActions30) * 100)} tone={o.aiActions30 / LIMITS.aiActions30 > 0.8 ? 'warn' : undefined} /></div>
        </div>
      </div>
      <div className="adm-support-side-sec">
        <div className="muted small" style={{ marginBottom: 8 }}>Recent errors</div>
        {errs.length === 0 && <div className="small muted">No errors in the last 7 days.</div>}
        {errs.map((e, i) => (
          <div key={i} className="adm-support-err"><Dot tone={e.tone} /><span className="grow small">{e.text}</span><span className="xs faint">{e.t}</span></div>
        ))}
      </div>
      <div className="adm-support-side-sec">
        <div className="muted small" style={{ marginBottom: 6 }}>Other requests from this org</div>
        <div className="small">{THREADS.filter((t) => t.org === o.id && t.id !== thread.id).map((t) => t.id).join(', ') || 'None'}</div>
      </div>
    </aside>
  )
}

function Inbox() {
  const [threads, setThreads] = useState(THREADS)
  const [view, setView] = useState('open')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState('S-2291')
  const [mode, setMode] = useState('reply')
  const [draft, setDraft] = useState('')
  const [linking, setLinking] = useState(false)
  const [linkTo, setLinkTo] = useState('acme')
  const [toast, toastNode] = useToast()

  const list = threads.filter((t) => {
    if (view === 'mine' && (t.assignee !== STAFF_ME.name || t.status === 'resolved')) return false
    if (view === 'unassigned' && (t.assignee || t.status === 'resolved')) return false
    if (['open', 'pending', 'resolved'].includes(view) && t.status !== view) return false
    const org = t.org ? orgById(t.org)?.name : t.email
    return `${t.subject} ${t.from} ${org} ${t.id}`.toLowerCase().includes(q.toLowerCase())
  })
  const cur = threads.find((t) => t.id === sel) ?? list[0]
  const patch = (id, p) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)))
  const send = () => {
    if (!draft.trim() || !cur) return
    const msg = { by: STAFF_ME.name, kind: mode === 'note' ? 'note' : 'staff', at: 'Just now', text: draft.trim() }
    patch(cur.id, { msgs: [...cur.msgs, msg], updated: 'Just now', status: mode === 'reply' && cur.status === 'open' ? 'pending' : cur.status })
    setDraft('')
    toast(mode === 'note' ? 'Internal note added' : `Reply sent to ${cur.from}; marked pending`)
  }

  return (
    <>
      <PageHeader title="Support inbox" subtitle="Requests from organizations to the EzyDesk team" />
      <div className="adm-support-inbox">
        <div className="adm-support-list">
          <div className="adm-support-list-head">
            <Input icon={Search} placeholder="Search requests" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="vela-tabs adm-support-views" role="tablist" aria-label="Views">
              {[['open', 'Open'], ['mine', 'Mine'], ['unassigned', 'Unassigned'], ['pending', 'Pending'], ['resolved', 'Resolved']].map(([id, l]) => (
                <button key={id} role="tab" aria-selected={view === id} className="vela-tab" onClick={() => setView(id)}>{l}</button>
              ))}
            </div>
          </div>
          <div className="adm-support-list-body">
            {list.length === 0 && <Empty title="Nothing here">No requests match this view.</Empty>}
            {list.map((t) => (
              <button key={t.id} className={`adm-support-thread ${cur?.id === t.id ? 'on' : ''}`} onClick={() => { setSel(t.id); patch(t.id, { unread: false }) }}>
                <div className="row between">
                  <span className="row truncate small" style={{ gap: 6 }}>{t.unread && <Dot tone="info" />}<b className="truncate">{t.org ? orgById(t.org).name : t.email}</b></span>
                  <span className="xs faint" style={{ flex: 'none' }}>{t.updated}</span>
                </div>
                <div className={`truncate ${t.unread ? 'strong' : ''}`} style={{ margin: '3px 0 5px' }}>{t.subject}</div>
                <div className="row" style={{ gap: 6 }}>
                  <span className="xs faint">{t.id}</span>
                  <Chip>{t.topic}</Chip>
                  {t.priority === 'high' && <Chip tone="bad">High</Chip>}
                  <span className="grow" />
                  {t.assignee ? <Avatar name={t.assignee} size={18} /> : <span className="xs faint">Unassigned</span>}
                </div>
              </button>
            ))}
          </div>
        </div>

        {cur ? (
          <div className="adm-support-conv">
            <div className="adm-support-conv-head">
              <div className="adm-support-conv-title">
                <div className="strong" style={{ fontSize: 14.5 }}>{cur.subject}</div>
                <div className="adm-support-conv-meta">
                  <span>{cur.id}</span><span>·</span><span>{cur.from}, {cur.role}</span>
                  <Chip tone={stTone[cur.status]}>{cur.status[0].toUpperCase() + cur.status.slice(1)}</Chip>
                  <Chip tone={prTone[cur.priority]}>{cur.priority[0].toUpperCase() + cur.priority.slice(1)} priority</Chip>
                </div>
              </div>
              <span className="grow" />
              <Menu align="right" width={220} trigger={<Button size="sm" icon={UserPlus}>{cur.assignee ? cur.assignee.split(' ')[0] : 'Assign'}</Button>}>
                <MenuLabel>Assign to staff</MenuLabel>
                {STAFF.map((s) => <MenuItem key={s.name} right={cur.assignee === s.name ? <Dot tone="ok" /> : null} onClick={() => { patch(cur.id, { assignee: s.name }); toast(`Assigned to ${s.name}`) }}>{s.name}<div className="xs faint">{s.role}</div></MenuItem>)}
                {cur.assignee && <MenuItem onClick={() => { patch(cur.id, { assignee: null }); toast('Unassigned') }}>Unassign</MenuItem>}
              </Menu>
              <Menu align="right" width={170} trigger={<Button size="sm">Priority</Button>}>
                {['high', 'normal', 'low'].map((p) => <MenuItem key={p} onClick={() => { patch(cur.id, { priority: p }); toast(`Priority set to ${p}`) }}>{p[0].toUpperCase() + p.slice(1)}</MenuItem>)}
              </Menu>
              {cur.status === 'resolved'
                ? <Button size="sm" icon={RotateCcw} onClick={() => { patch(cur.id, { status: 'open' }); toast(`${cur.id} reopened`) }}>Reopen</Button>
                : <Button size="sm" variant="primary" icon={CheckCircle2} onClick={() => { patch(cur.id, { status: 'resolved' }); toast(`${cur.id} resolved`) }}>Resolve</Button>}
            </div>
            <div className="adm-support-msgs">
              {cur.msgs.map((m, i) => (
                <div key={i} className={`adm-support-msg ${m.kind}`}>
                  <Avatar name={m.by} size={26} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="row small" style={{ gap: 6 }}>
                      <b>{m.by}</b>
                      {m.kind === 'staff' && <Chip tone="acc">EzyDesk</Chip>}
                      {m.kind === 'note' && <Chip tone="warn">Internal note</Chip>}
                      <span className="faint xs">{m.at}</span>
                    </div>
                    <div className="adm-support-bubble">{m.text}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className={`adm-support-compose ${mode}`}>
              <div className="row" style={{ marginBottom: 8 }}>
                <Segmented value={mode} onChange={setMode} items={[{ id: 'reply', label: 'Reply' }, { id: 'note', label: 'Internal note' }]} />
                <span className="xs muted grow">{mode === 'reply' ? `Emailed to ${cur.from} and shown in their help menu` : 'Only EzyDesk staff can see notes'}</span>
              </div>
              <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={mode === 'reply' ? `Reply to ${cur.from}` : 'Add a note for the team'} style={{ minHeight: 70 }}
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send() }} />
              <div className="row between" style={{ marginTop: 8 }}>
                <span className="xs faint">Ctrl + Enter to send</span>
                <Button variant="primary" size="sm" icon={mode === 'note' ? StickyNote : Send} disabled={!draft.trim()} onClick={send}>{mode === 'note' ? 'Add note' : 'Send reply'}</Button>
              </div>
            </div>
          </div>
        ) : <div className="adm-support-conv"><Empty title="No request selected" /></div>}

        {cur && <OrgContext thread={cur} toast={toast} onLink={() => { setLinkTo(cur.org ?? 'acme'); setLinking(true) }} />}
      </div>

      <Modal open={linking} onClose={() => setLinking(false)} title="Link to organization" width={440}
        footer={<><Button onClick={() => setLinking(false)}>Cancel</Button><Button variant="primary" onClick={() => { patch(cur.id, { org: linkTo }); setLinking(false); toast(`${cur.id} linked to ${orgById(linkTo).name}`) }}>Link</Button></>}>
        <div className="stack">
          <p className="muted small">Link this request so the org's context, usage and errors show alongside it. The sender is not added to the workspace.</p>
          <Field label="Organization"><SelectV value={linkTo} onChange={setLinkTo} options={ORGS.map((o) => ({ value: o.id, label: `${o.name} (${o.domain})` }))} /></Field>
        </div>
      </Modal>
      {toastNode}
    </>
  )
}

/* ---------------- feature requests ---------------- */
function Feedback() {
  const [reqs, setReqs] = useState(REQUESTS)
  const [open, setOpen] = useState(null)
  const [merge, setMerge] = useState(null)
  const [mergeInto, setMergeInto] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ title: '', area: 'Channels', org: 'acme' })
  const [area, setArea] = useState('All areas')
  const [toast, toastNode] = useToast()
  const areas = ['All areas', ...new Set(REQUESTS.map((r) => r.area))]
  const cur = reqs.find((r) => r.id === open)
  const patch = (id, p) => setReqs((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const doMerge = () => {
    const src = reqs.find((r) => r.id === merge)
    const dst = reqs.find((r) => r.id === mergeInto)
    const votes = [...new Set([...dst.votes, ...src.votes])]
    setReqs((rs) => rs.filter((r) => r.id !== src.id).map((r) => (r.id === dst.id ? { ...r, votes } : r)))
    setMerge(null); setOpen(dst.id)
    toast(`${src.id} merged into ${dst.id}; ${votes.length} orgs now voting`)
  }
  const shown = reqs.filter((r) => area === 'All areas' || r.area === area)

  return (
    <>
      <PageHeader title="Feature requests" subtitle="Ideas from organizations, voted per org"
        actions={<><SelectV value={area} onChange={setArea} options={areas} style={{ width: 'auto' }} /><Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Add request</Button></>} />
      <div className="adm-support-board">
        {COLS.map((c) => {
          const items = shown.filter((r) => r.status === c.id).sort((a, b) => b.votes.length - a.votes.length)
          return (
            <div key={c.id} className="adm-support-col">
              <div className="adm-support-col-head"><b>{c.label}</b><span className="faint small">{items.length}</span></div>
              {items.map((r) => (
                <button key={r.id} className="adm-support-card" onClick={() => setOpen(r.id)}>
                  <div className="row" style={{ alignItems: 'flex-start' }}>
                    <span className="adm-support-votes"><ThumbsUp />{r.votes.length}</span>
                    <div className="grow"><div className="strong">{r.title}</div><div className="row xs muted" style={{ marginTop: 4, gap: 6 }}><span>{r.id}</span>·<span>{r.area}</span></div></div>
                  </div>
                  <div className="row xs muted" style={{ marginTop: 8, gap: 4, flexWrap: 'wrap' }}>
                    {r.votes.slice(0, 3).map((v) => <Chip key={v}>{orgById(v)?.name}</Chip>)}{r.votes.length > 3 && <span>+{r.votes.length - 3}</span>}
                  </div>
                </button>
              ))}
              {items.length === 0 && <div className="small faint" style={{ padding: 10 }}>No requests</div>}
            </div>
          )
        })}
      </div>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur?.id}
        footer={cur && <><Button icon={GitMerge} onClick={() => { setMerge(cur.id); setMergeInto(reqs.find((r) => r.id !== cur.id)?.id) }} style={{ marginRight: 'auto' }}>Merge into…</Button><Button variant="primary" onClick={() => setOpen(null)}>Done</Button></>}>
        {cur && (
          <div className="stack" style={{ gap: 16 }}>
            <div><div className="strong" style={{ fontSize: 16 }}>{cur.title}</div><div className="muted small" style={{ marginTop: 4 }}>{cur.area}</div></div>
            <Field label="Status">
              <Segmented value={cur.status} onChange={(s) => { patch(cur.id, { status: s }); toast(`Status changed to ${COLS.find((c) => c.id === s).label.toLowerCase()}`) }} items={COLS} />
            </Field>
            {cur.status === 'shipped' && <div className="small muted">Voting orgs get a note with the next changelog entry.</div>}
            <Field label="Internal notes"><Textarea value={cur.notes} onChange={(e) => patch(cur.id, { notes: e.target.value })} placeholder="Context for the product team" style={{ minHeight: 70 }} /></Field>
            <div>
              <div className="row between" style={{ marginBottom: 6 }}><b className="small">Voting organizations ({cur.votes.length})</b>
                <Menu align="right" width={220} trigger={<Button size="sm" icon={Plus}>Add vote</Button>}>
                  <MenuLabel>Add on behalf of</MenuLabel>
                  {ORGS.filter((o) => !cur.votes.includes(o.id)).map((o) => <MenuItem key={o.id} onClick={() => { patch(cur.id, { votes: [...cur.votes, o.id] }); toast(`Vote added for ${o.name}`) }}>{o.name}</MenuItem>)}
                </Menu>
              </div>
              <div className="panel" style={{ boxShadow: 'none' }}>
                {cur.votes.map((v) => {
                  const o = orgById(v)
                  return <div key={v} className="list-item"><OrgTag id={v} sub={`${o.type} · ${o.seats} seats`} /><span className="grow" /><Button size="sm" variant="ghost" onClick={() => patch(cur.id, { votes: cur.votes.filter((x) => x !== v) })}>Remove</Button></div>
                })}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={!!merge} onClose={() => setMerge(null)} title={`Merge ${merge}`} width={460}
        footer={<><Button onClick={() => setMerge(null)}>Cancel</Button><Button variant="primary" icon={GitMerge} onClick={doMerge}>Merge</Button></>}>
        <div className="stack">
          <p className="muted small">Votes move to the request you pick and {merge} is closed as a duplicate. Orgs that voted on both count once.</p>
          <Field label="Merge into"><SelectV value={mergeInto} onChange={setMergeInto} options={reqs.filter((r) => r.id !== merge).map((r) => ({ value: r.id, label: `${r.id} · ${r.title}` }))} /></Field>
        </div>
      </Modal>

      <Modal open={creating} onClose={() => setCreating(false)} title="Add feature request" width={460}
        footer={<><Button onClick={() => setCreating(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={() => {
          const id = `FR-${127 + reqs.length - REQUESTS.length}`
          setReqs([{ id, title: form.title.trim(), area: form.area, status: 'review', votes: [form.org], notes: '' }, ...reqs])
          setCreating(false); setForm({ title: '', area: 'Channels', org: 'acme' }); toast(`${id} added under review`)
        }}>Add request</Button></>}>
        <div className="stack">
          <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What do they want to do?" /></Field>
          <div className="grid g2">
            <Field label="Area"><SelectV value={form.area} onChange={(v) => setForm({ ...form, area: v })} options={['Channels', 'Inbox', 'Requests', 'AI & MCP', 'Integrations', 'Reports', 'Help center', 'Campaigns', 'Account']} /></Field>
            <Field label="Requested by"><SelectV value={form.org} onChange={(v) => setForm({ ...form, org: v })} options={ORGS.map((o) => ({ value: o.id, label: o.name }))} /></Field>
          </div>
        </div>
      </Modal>
      {toastNode}
    </>
  )
}

/* ---------------- NPS ---------------- */
function Nps() {
  const [rows, setRows] = useState(NPS)
  const [seg, setSeg] = useState('all')
  const [follow, setFollow] = useState(null)
  const [msg, setMsg] = useState('')
  const [toast, toastNode] = useToast()
  const kind = (s) => (s >= 9 ? 'promoter' : s >= 7 ? 'passive' : 'detractor')
  const stats = useMemo(() => {
    const p = rows.filter((r) => kind(r.score) === 'promoter').length
    const d = rows.filter((r) => kind(r.score) === 'detractor').length
    return { p, d, pa: rows.length - p - d, nps: Math.round(((p - d) / rows.length) * 100) }
  }, [rows])
  const dist = Array.from({ length: 11 }, (_, i) => rows.filter((r) => r.score === i).length)
  const max = Math.max(...dist, 1)
  const list = rows.filter((r) => seg === 'all' || kind(r.score) === seg || (seg === 'todo' && !r.followed && r.score <= 6))

  return (
    <>
      <PageHeader title="NPS & feedback" subtitle="Survey answers from org owners and admins, sent 30 days after signup and every quarter" />
      <KpiRow items={[
        { label: 'NPS, last 30 days', value: stats.nps, delta: '+4 vs October', trend: 'up' },
        { label: 'Responses', value: rows.length },
        { label: 'Promoters (9 to 10)', value: stats.p },
        { label: 'Passives (7 to 8)', value: stats.pa },
        { label: 'Detractors (0 to 6)', value: stats.d },
      ]} />
      <div className="grid g21">
        <Panel title="Responses" pad={false} actions={<Segmented value={seg} onChange={setSeg} items={[{ id: 'all', label: 'All' }, { id: 'todo', label: 'Needs follow-up' }, { id: 'promoter', label: 'Promoters' }, { id: 'detractor', label: 'Detractors' }]} />}>
          {list.length === 0 && <Empty title="All caught up">No responses in this view.</Empty>}
          {list.map((r) => (
            <div key={r.id} className="adm-support-nps">
              <span className={`adm-support-score ${kind(r.score)}`}>{r.score}</span>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="row small" style={{ gap: 6 }}><b>{orgById(r.org).name}</b><span className="muted">{r.by}</span><span className="faint xs">· {r.at}</span></div>
                <div style={{ marginTop: 3 }} className={r.text ? '' : 'faint small'}>{r.text || 'No comment left'}</div>
              </div>
              {r.followed ? <Chip tone="ok">Followed up</Chip> : <Button size="sm" icon={MessageSquareReply} onClick={() => { setFollow(r); setMsg(`Hi ${r.by.split(' ')[0]}, thanks for the score and the note. `) }}>Follow up</Button>}
            </div>
          ))}
        </Panel>
        <div className="stack">
          <Panel title="Score distribution">
            <div className="adm-support-dist">
              {dist.map((n, i) => (
                <div key={i} title={`${n} responses scored ${i}`}><span style={{ height: `${(n / max) * 100}%`, background: i >= 9 ? 'var(--ok)' : i >= 7 ? 'var(--faint)' : 'var(--bad)' }} /><small>{i}</small></div>
              ))}
            </div>
          </Panel>
          <Panel title="Common themes">
            {[['Reliability of WhatsApp', 3, 'bad'], ['AI agent quality', 2, 'ok'], ['Too many sections', 2, 'warn'], ['Reports per agent', 1, 'warn'], ['Support speed', 1, 'ok']].map(([t, n, tone]) => (
              <div key={t} className="row between small" style={{ padding: '5px 0' }}><span className="row"><Dot tone={tone} />{t}</span><span className="muted">{n}</span></div>
            ))}
          </Panel>
        </div>
      </div>
      <Modal open={!!follow} onClose={() => setFollow(null)} title={follow ? `Follow up with ${follow.by}` : ''} width={480}
        footer={<><Button onClick={() => setFollow(null)}>Cancel</Button><Button variant="primary" icon={Send} disabled={!msg.trim()} onClick={() => { setRows(rows.map((x) => (x.id === follow.id ? { ...x, followed: true } : x))); toast(`Follow-up sent; new support request opened for ${orgById(follow.org).name}`); setFollow(null) }}>Send</Button></>}>
        {follow && (
          <div className="stack">
            <div className="adm-support-quote"><b>{follow.score}</b> {follow.text || 'No comment left'}</div>
            <Field label="Message" hint="Opens a request in the support inbox so replies land there."><Textarea value={msg} onChange={(e) => setMsg(e.target.value)} style={{ minHeight: 100 }} /></Field>
          </div>
        )}
      </Modal>
      {toastNode}
    </>
  )
}

export default function SupportPage({ page }) {
  if (page === 'feedback') return <Feedback />
  if (page === 'nps') return <Nps />
  return <Inbox />
}
