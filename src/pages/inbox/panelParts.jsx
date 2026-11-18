// Right panel pieces: customizable section order, conversation tags, contact notes and integration sections.
import { useState } from 'react'
import { Check, Plus, Settings2, ExternalLink, SquareKanban, RotateCcw } from 'lucide-react'
import { Button, Menu, MenuItem, MenuLabel, MenuSep, Switch, Tag } from '../../components/ui'
import { CONV_TAGS } from './data'

const SW = 1.8
const ME = 'Rafi Hasan'
const sys = (icon, text, vis = 'agent') => ({ k: 'sys', vis, icon, text, at: 'Just now' })

/* ---------- section order and visibility, saved per person ---------- */
const PANEL_KEY = 'ezy-inbox-panel'
export function usePanelPrefs(defaultOrder) {
  const [prefs, setState] = useState(() => {
    try { return { order: [], hidden: [], ...JSON.parse(localStorage.getItem(PANEL_KEY) || '{}') } } catch { return { order: [], hidden: [] } }
  })
  const save = (next) => { try { localStorage.setItem(PANEL_KEY, JSON.stringify(next)) } catch { /* ignore */ } return next }
  // Saved order first, then any section added since (new integrations).
  const order = [...prefs.order.filter((id) => defaultOrder.includes(id)), ...defaultOrder.filter((id) => !prefs.order.includes(id))]
  return {
    order,
    hidden: prefs.hidden,
    toggle: (id, show) => setState((p) => save({ ...p, hidden: show ? p.hidden.filter((x) => x !== id) : [...p.hidden, id] })),
    move: (id, beforeId) => setState((p) => {
      if (id === beforeId) return p
      const next = order.filter((x) => x !== id)
      next.splice(next.indexOf(beforeId), 0, id)
      return save({ ...p, order: next })
    }),
    reset: () => setState(() => save({ order: [], hidden: [] })),
  }
}

export function CustomizeMenu({ sections, prefs }) {
  return (
    <Menu align="right" width={248} trigger={<Button size="sm" variant="ghost" iconOnly icon={Settings2} aria-label="Customize panel" />}>
      <MenuLabel>Show sections</MenuLabel>
      {sections.map((s) => (
        <div key={s.id} className="inbox-disp-row">
          <span className="grow truncate">{s.title}</span>
          <Switch on={!prefs.hidden.includes(s.id)} onChange={(on) => prefs.toggle(s.id, on)} label={`Show ${s.title}`} />
        </div>
      ))}
      <div className="ez-meta inbox-custom-hint">Drag a section by its title to reorder.</div>
      <MenuSep />
      <MenuItem icon={RotateCcw} onClick={prefs.reset}>Reset to default</MenuItem>
    </Menu>
  )
}

/* ---------- conversation tags (moved here from the header) ---------- */
export function ConvTags({ t, update }) {
  const add = (tag) => update(t.id, (x) => ({ ...x, convTags: x.convTags.includes(tag) ? x.convTags : [...x.convTags, tag] }))
  const remove = (tag) => update(t.id, (x) => ({ ...x, convTags: x.convTags.filter((g) => g !== tag) }))
  return (
    <div className="row wrap" style={{ gap: 4 }}>
      {t.convTags.map((g) => <Tag key={g} onRemove={() => remove(g)}># {g}</Tag>)}
      <Menu width={200} trigger={<button type="button" className="inbox-addtag"><Plus size={12} strokeWidth={SW} aria-hidden="true" />Tag</button>}>
        <MenuLabel>Conversation tags</MenuLabel>
        {CONV_TAGS.map((g) => (
          <MenuItem key={g} onClick={() => (t.convTags.includes(g) ? remove(g) : add(g))} right={t.convTags.includes(g) ? <Check size={14} strokeWidth={SW} /> : null}># {g}</MenuItem>
        ))}
      </Menu>
    </div>
  )
}

/* ---------- contact notes: a private notepad that follows the contact across conversations ---------- */
const NOTES = { 'priya@kitehq.com': 'Decision maker is her CTO. Prefers email over calls. IT team is in Bengaluru (IST).' }
export const contactKey = (t) => t.contact.email ?? t.contact.handle ?? t.name
export function ContactNotes({ t }) {
  const key = contactKey(t)
  const [text, setText] = useState(NOTES[key] ?? '')
  const [saved, setSaved] = useState(false)
  return (
    <>
      <textarea className="vela-input textarea inbox-notepad" rows={4} value={text} aria-label={`Private notes about ${t.name}`}
        placeholder="Private notes about this contact. Only your team sees them."
        onChange={(e) => { setText(e.target.value); setSaved(false) }}
        onBlur={() => { if ((NOTES[key] ?? '') !== text) { NOTES[key] = text; setSaved(true) } }} />
      <div className="ez-meta" style={{ marginTop: 4 }}>{saved ? 'Saved' : 'Saved when you click away. Kept across conversations.'}</div>
    </>
  )
}

/* ---------- integration sections (shown only when the app is connected on the Integrations page) ---------- */
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const Facts = ({ rows }) => (
  <dl className="ez-facts inbox-facts">
    {rows.map(([k, v]) => <div key={k} className="inbox-fact"><dt>{k}</dt><dd>{v}</dd></div>)}
  </dl>
)
const OpenIn = ({ name }) => (
  <button type="button" className="vela-btn vela-btn--ghost vela-btn--sm" style={{ marginTop: 12 }}><ExternalLink strokeWidth={SW} aria-hidden="true" />Open in {name}</button>
)

export function StripeSection({ t }) {
  if (!t.contact.email) return <p className="ez-meta">No Stripe customer yet. Add an email to look one up.</p>
  const h = hash(t.contact.email)
  const client = t.tag === 'client' || t.tag === 'vip'
  return (
    <>
      <Facts rows={[
        ['Customer', <span className="ez-mono">cus_{h.toString(36).slice(0, 8)}</span>],
        ['Card', client ? <span className="ez-mono">Visa •• {String(h % 9000 + 1000)}</span> : 'None on file'],
        ['Paid to date', <span className="ez-mono">{client ? `$${(h % 40 + 4) * 80}.00` : '$0.00'}</span>],
        ['Last charge', client ? <span className="ez-mono">3 Nov</span> : '—'],
      ]} />
      <OpenIn name="Stripe" />
    </>
  )
}

const STAGE = { visitor: 'Lead', trial: 'Opportunity', client: 'Customer', vip: 'Customer', partner: 'Partner' }
export function HubSpotSection({ t }) {
  if (!t.contact.email) return <p className="ez-meta">No HubSpot contact yet. Add an email to look one up.</p>
  return (
    <>
      <Facts rows={[
        ['Lifecycle stage', STAGE[t.tag] ?? 'Lead'],
        ['Owner', t.contact.crm?.owner ?? 'Unassigned'],
        ['Last activity', 'Email opened · 2 days ago'],
      ]} />
      <OpenIn name="HubSpot" />
    </>
  )
}

/** Trello cards / Jira issues created from this conversation. kind: 'trello' | 'jira' */
const ISSUE = {
  trello: { name: 'Trello', noun: 'card', where: 'Acme Support board · Inbox', id: (n) => `TRL-${n}` },
  jira: { name: 'Jira', noun: 'issue', where: 'ACME project · To do', id: (n) => `ACME-${n}` },
}
let nextIssue = 412
export function IssueSection({ t, kind, update }) {
  const k = ISSUE[kind]
  const items = t.ext?.[kind] ?? []
  const create = () => {
    const item = { id: k.id(nextIssue++), title: t.snippet.replace(/\.$/, '').slice(0, 60), status: kind === 'jira' ? 'To do' : 'Inbox' }
    update(t.id, (x) => ({
      ...x, ext: { ...x.ext, [kind]: [...(x.ext?.[kind] ?? []), item] },
      messages: [...x.messages, sys('card', `${k.name} ${k.noun} ${item.id} created by ${ME} · ${k.where}`)],
    }))
  }
  return (
    <>
      {items.length === 0 && <p className="ez-meta">No {k.name} {k.noun}s for this conversation.</p>}
      <div className="stack sm">
        {items.map((i) => (
          <div key={i.id} className="inbox-link-row">
            <SquareKanban size={16} strokeWidth={SW} className="inbox-icon" aria-hidden="true" />
            <span className="grow truncate"><span className="ez-mono muted">{i.id} </span>{i.title}</span>
            <span className="ez-meta">{i.status}</span>
          </div>
        ))}
      </div>
      <Button size="sm" icon={Plus} onClick={create} style={{ marginTop: 12 }}>Create {k.name} {k.noun}</Button>
    </>
  )
}
