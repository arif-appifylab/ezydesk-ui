// Pieces of the conversation list: display menu, row menu, new conversation, available operators.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, CircleCheck, RotateCcw, Mail, MailOpen, Ban, SlidersHorizontal, UserX } from 'lucide-react'
import { Avatar, Button, Field, Input, Menu, MenuItem, MenuLabel, MenuSep, Modal, Select, Switch, Textarea, cx } from '../../components/ui'
import { CUSTOMERS, PRODUCTS, TEAM, ME as ME_USER } from '../../data/mock'
import { presenceStore } from '../../data/workspace'
import { useMyStatus } from '../../designs/d4/status'
import { useStore as useAppStore } from '../settings/toast'

const ME_NAME = ME_USER.name
import { SHIFTS_TODAY } from '../team/data'
import { CHANNELS, MAILBOX } from './threadChannels'

const ME = 'Rafi Hasan'
const SW = 1.8
const tick = <Check size={14} strokeWidth={SW} />

/* ---------- display menu (what each row shows; saved per person) ---------- */
const DISPLAY_KEY = 'ezy-inbox-display'
const DISPLAY_DEFAULT = { product: true, sla: true, vip: true, tags: false, channel: true, preview: true }
const DISPLAY_ROWS = [['product', 'Product'], ['sla', 'SLA'], ['vip', 'VIP'], ['tags', 'Tags'], ['channel', 'Channel'], ['preview', 'Message preview']]

export function useDisplay() {
  const [display, setState] = useState(() => {
    try { return { ...DISPLAY_DEFAULT, ...JSON.parse(localStorage.getItem(DISPLAY_KEY) || '{}') } } catch { return DISPLAY_DEFAULT }
  })
  const setDisplay = (key, on) => setState((d) => {
    const next = { ...d, [key]: on }
    try { localStorage.setItem(DISPLAY_KEY, JSON.stringify(next)) } catch { /* ignore */ }
    return next
  })
  return [display, setDisplay]
}

export function DisplayMenu({ display, setDisplay, sort, setSort, showSort }) {
  return (
    <Menu align="right" width={220} trigger={<Button variant="ghost" size="sm" iconOnly icon={SlidersHorizontal} aria-label="Display" />}>
      {showSort && (
        <>
          <MenuLabel>Sort</MenuLabel>
          {['Newest', 'Oldest', 'Priority'].map((s) => <MenuItem key={s} onClick={() => setSort(s)} right={sort === s ? tick : null}>{s}</MenuItem>)}
          <MenuSep />
        </>
      )}
      <MenuLabel>Show on rows</MenuLabel>
      {DISPLAY_ROWS.map(([key, label]) => (
        <div key={key} className="inbox-disp-row">
          <span className="grow">{label}</span>
          <Switch on={display[key]} onChange={(on) => setDisplay(key, on)} label={`Show ${label.toLowerCase()}`} />
        </div>
      ))}
    </Menu>
  )
}

/* ---------- row menu: opens on right-click and from the row's "more" button ---------- */
export function RowMenu({ at, t, agents, onClose, onResolve, onReopen, onUnread, onAssign, onBlock }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ left: at.x, top: at.y })
  useLayoutEffect(() => {
    const r = ref.current.getBoundingClientRect()
    setPos({ left: Math.max(8, Math.min(at.x, window.innerWidth - r.width - 8)), top: Math.max(8, Math.min(at.y, window.innerHeight - r.height - 8)) })
  }, [at.x, at.y])
  useEffect(() => {
    const out = (e) => { if (!ref.current?.contains(e.target)) onClose() }
    const key = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('mousedown', out); document.addEventListener('keydown', key); document.addEventListener('scroll', out, true)
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', key); document.removeEventListener('scroll', out, true) }
  }, [onClose])
  useEffect(() => { ref.current?.querySelector('button')?.focus() }, [])
  return (
    <div ref={ref} className="ez-menu inbox-ctx" role="menu" aria-label={`Actions for ${t.name}`} style={pos}
      onClick={(e) => e.target.closest('.menu-item') && onClose()}>
      {t.status === 'resolved'
        ? <MenuItem icon={RotateCcw} onClick={onReopen}>Reopen</MenuItem>
        : <MenuItem icon={CircleCheck} onClick={onResolve}>Resolve</MenuItem>}
      <MenuItem icon={t.unread ? MailOpen : Mail} onClick={onUnread}>{t.unread ? 'Mark as read' : 'Mark as unread'}</MenuItem>
      <MenuSep />
      <MenuLabel>Assign to</MenuLabel>
      {agents.map((m) => (
        <MenuItem key={m.name} onClick={() => onAssign(m.name)} right={t.assignee === m.name ? tick : null}>
          <span className="row"><Avatar name={m.name} size={24} presence={m.status} />{m.name === ME ? 'Me' : m.name}</span>
        </MenuItem>
      ))}
      {t.assignee && <MenuItem icon={UserX} onClick={() => onAssign(null)}>Unassign</MenuItem>}
      <MenuSep />
      <MenuItem icon={Ban} danger onClick={onBlock}>{t.blocked ? 'Unblock' : 'Block'}</MenuItem>
    </div>
  )
}

/* ---------- new conversation ---------- */
let nextNew = 1
export function NewConversationModal({ open, onClose, threads, onCreate }) {
  const [who, setWho] = useState(CUSTOMERS[0].name)
  const [channel, setChannel] = useState('Email')
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  useEffect(() => { if (open) { setWho(CUSTOMERS[0].name); setChannel('Email'); setSubject(''); setText('') } }, [open])

  const c = CUSTOMERS.find((x) => x.name === who)
  const ch = CHANNELS.find((x) => x.label === channel)
  const product = PRODUCTS.find((p) => p.name === c.product) ?? PRODUCTS[0]
  const isEmail = ch.id === 'email'
  const ready = text.trim() && (!isEmail || subject.trim())

  const create = () => {
    const known = threads.find((t) => t.contact.email === c.email)?.contact
    onCreate({
      id: `new${nextNew++}`, name: c.name, product: product.id, tag: c.tag, status: 'open', assignee: ME, shift: 'Morning', time: 'now',
      unread: false, sessions: 1, snippet: text.trim(), flags: [], online: false, typing: null, channel: ch.id, convTags: [], following: false,
      ...(isEmail ? { subject: subject.trim() } : {}),
      contact: known ?? {
        email: c.email, company: c.company, country: c.country, localTime: '10:40', avatarName: c.name,
        tags: { [product.id]: [c.tag] }, confidence: { level: 'Verified', how: 'Email confirmed' }, crm: null,
        visitor: { pages: [], source: `Started by ${ME}`, ipCompany: c.company },
        linked: { requests: [], cards: [], meetings: [] }, past: [],
      },
      messages: [
        { k: 'sys', vis: 'agent', icon: 'user', text: `Conversation started by ${ME} on ${ch.label}`, at: 'Just now' },
        { k: 'out', by: ME, text: text.trim(), at: 'Just now' },
      ],
    })
  }

  return (
    <Modal open={open} onClose={onClose} title="New conversation" width={520}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ready} onClick={create}>Start conversation</Button></>}>
      <div className="inbox-form">
        <Field label="Contact" hint={`${c.email} · ${c.company}`}>
          <Select options={CUSTOMERS.map((x) => x.name)} value={who} onChange={(e) => setWho(e.target.value)} aria-label="Contact" />
        </Field>
        <Field label="Channel" hint={isEmail ? `Sent from ${MAILBOX[product.id]}` : undefined}>
          <Select options={CHANNELS.map((x) => x.label)} value={channel} onChange={(e) => setChannel(e.target.value)} aria-label="Channel" />
        </Field>
        {isEmail && (
          <Field label="Subject">
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="What is this about?" aria-label="Subject" />
          </Field>
        )}
        <Field label="Message">
          <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Write to ${c.name.split(' ')[0]}`} aria-label="Message" />
        </Field>
      </div>
    </Modal>
  )
}

/* ---------- available operators (same shift data as Team › On now) ---------- */
const STATUS_LABEL = { online: 'Online', away: 'Away', offline: 'Offline' }
export function Operators({ threads, current, onShow, onTransfer }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const out = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const key = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', out); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', key) }
  }, [open])

  const [myStatus] = useAppStore(presenceStore) // my status from the profile menu
  const myReason = useMyStatus().reason
  const shift = SHIFTS_TODAY.find((s) => s.state === 'active')
  const ops = shift.members.map((m) => {
    const p = TEAM.find((x) => x.name === m.name)
    return {
      name: m.name,
      status: m.name === ME_NAME ? (myStatus === 'online' ? 'online' : 'away') : !m.clock ? 'offline' : p?.status === 'online' ? 'online' : 'away',
      chats: threads.filter((t) => (t.status === 'open' || t.status === 'pending') && t.assignee === m.name).length,
    }
  })
  const online = ops.filter((o) => o.status === 'online').length

  return (
    <div className="inbox-list-foot" ref={ref}>
      {open && (
        <div className="ez-menu inbox-ops" role="dialog" aria-label="Available operators">
          <MenuLabel>Operators on shift</MenuLabel>
          {ops.map((o) => (
            <div key={o.name} className="inbox-op">
              <button type="button" className="inbox-op-main" title={`Show ${o.name.split(' ')[0]}'s conversations`} onClick={() => { setOpen(false); onShow(o.name) }}>
                <Avatar name={o.name} size={32} presence={o.status} />
                <span className="inbox-op-text">
                  <span className="ez-row-title truncate">{o.name === ME ? `${o.name} (you)` : o.name}</span>
                  <span className="ez-meta">{STATUS_LABEL[o.status]}{o.name === ME_NAME && o.status !== 'online' && myReason ? ` · ${myReason}` : ''} · <span className="ez-mono">{o.chats}</span> open</span>
                </span>
              </button>
              {current && current.assignee !== o.name && o.status !== 'offline' && (
                <Button size="sm" variant="ghost" onClick={() => { setOpen(false); onTransfer(o.name) }} aria-label={`Transfer this conversation to ${o.name}`}>Transfer</Button>
              )}
            </div>
          ))}
        </div>
      )}
      <button type="button" className={cx('inbox-ops-btn', open && 'on')} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
        <span className="inbox-ops-dot" aria-hidden="true" /><span><span className="ez-mono">{online}</span> online</span>
      </button>
    </div>
  )
}
