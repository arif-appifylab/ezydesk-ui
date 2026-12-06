// General, Branding, Section names
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, Plus, X, RotateCcw, ArrowRight } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Table, Modal, Field } from '../../components/ui'
import { ORG, PRODUCTS } from '../../data/mock'
import { RENAMABLE } from '../../menu'
import { sectionNamesStore, sectionSingularStore, defaultSingular, brandingStore, useProducts, holidaysStore } from '../../data/workspace'
import { SettingsPage, Group, Row, useDraft, formStore, fields } from './kit'
import { toastUndo } from './toast'
import { logAudit } from './stores'

/* ---------------- General ---------------- */
const VERIFIED_SENDER = 'support@acme.com'
const generalStore = formStore('general', {
  name: ORG.name, website: `https://${ORG.domain}`, url: 'acme.ezydesk.app', tz: 'Asia/Dhaka (GMT+6)', lang: 'English', week: 'Monday',
  fromName: 'Acme Support', fromAddress: VERIFIED_SENDER, replyTo: 'help@acme.com',
  hours: [
    { day: 'Mon', on: true, from: '09:00', to: '18:00' }, { day: 'Tue', on: true, from: '09:00', to: '18:00' }, { day: 'Wed', on: true, from: '09:00', to: '18:00' },
    { day: 'Thu', on: true, from: '09:00', to: '18:00' }, { day: 'Fri', on: true, from: '09:00', to: '17:00' },
    { day: 'Sat', on: false, from: '10:00', to: '14:00' }, { day: 'Sun', on: false, from: '10:00', to: '14:00' },
  ],
  holidays: holidaysStore.get(), // the shared list in data/workspace.js; saving here updates it
})
generalStore.sub(() => { const h = generalStore.get().holidays; if (h !== holidaysStore.get()) holidaysStore.set(h) })
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dateLabel = (iso) => { const [y, m, d] = iso.split('-').map(Number); const dt = new Date(y, m - 1, d); return `${DOW[dt.getDay()]} ${d} ${MON[m - 1]} ${y}` }

export function General() {
  const d = useDraft(generalStore)
  const f = fields(d)
  const products = useProducts()
  const [adding, setAdding] = useState(null) // { name, date, applies }
  const setHour = (i, p) => d.patch({ hours: f.v.hours.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const removeHoliday = (h) => {
    d.patch({ holidays: f.v.holidays.filter((x) => x.id !== h.id) })
    toastUndo(`${h.name} removed. Save to apply.`, () => d.set((v) => ({ ...v, holidays: [...v.holidays, h].sort((a, b) => a.date.localeCompare(b.date)) })))
  }
  return (
    <SettingsPage title="General" subtitle="Organization profile, email sender and working hours" drafts={d}>
      <Group title="Organization">
        <Row label="Organization name"><Input {...f.text('name')} /></Row>
        <Row label="Website"><Input {...f.text('website')} /></Row>
        <Row label="Workspace URL" desc="Used for links to your dashboard."><Input {...f.text('url')} /></Row>
        <Row label="Default timezone" desc="Members still see times in their own timezone.">
          <Select {...f.text('tz')} options={['Asia/Dhaka (GMT+6)', 'Europe/Berlin (GMT+1)', 'Europe/London (GMT+0)', 'America/New_York (GMT−5)']} />
        </Row>
        <Row label="Default language" desc="For new members and customer emails.">
          <Select {...f.text('lang')} options={['English', 'Bangla', 'Deutsch', 'Español', 'Français']} />
        </Row>
        <Row label="Week starts on"><Select {...f.text('week')} options={['Monday', 'Sunday', 'Saturday']} /></Row>
      </Group>

      <Group title="Email sender" desc="Customer emails from conversations, requests and campaigns are sent from this address.">
        <Row label="From name"><Input {...f.text('fromName')} /></Row>
        <Row label="From address"><Input {...f.text('fromAddress')} /></Row>
        <Row label="Reply-to"><Input {...f.text('replyTo')} /></Row>
        <Row label="Sender status" desc={f.v.fromAddress.trim() === VERIFIED_SENDER ? undefined : 'A new address must be verified. We email a link to it when you save.'} auto>
          {f.v.fromAddress.trim() === VERIFIED_SENDER ? <Chip tone="ok">Verified</Chip> : <Chip tone="warn">Not verified</Chip>}
        </Row>
      </Group>

      <Group title="Business hours" desc="Default hours. Products and shifts can override these.">
        {f.v.hours.map((r, i) => (
          <div key={r.day} className="settings-row settings-row--hours">
            <div className="row settings-w120">
              <Switch on={r.on} label={r.day} onChange={(v) => setHour(i, { on: v })} />
              <b className="settings-b">{r.day}</b>
            </div>
            {r.on ? (
              <div className="row settings-hours">
                <Input type="time" className="ez-mono settings-time" value={r.from} onChange={(e) => setHour(i, { from: e.target.value })} aria-label={`${r.day} opens`} />
                <span className="muted">to</span>
                <Input type="time" className="ez-mono settings-time" value={r.to} onChange={(e) => setHour(i, { to: e.target.value })} aria-label={`${r.day} closes`} />
              </div>
            ) : <span className="muted small">Closed</span>}
          </div>
        ))}
      </Group>

      <Group title="Holidays" desc="The off-hours message is shown and SLA timers pause on these days."
        actions={<Button size="sm" icon={Plus} onClick={() => setAdding({ name: '', date: '', applies: 'All products' })}>Add holiday</Button>}>
        {f.v.holidays.length === 0 && <div className="settings-pad muted small">No holidays. SLA timers follow business hours only.</div>}
        {f.v.holidays.map((h) => (
          <div key={h.id} className="settings-list-row">
            <div className="grow"><div className="ez-row-title">{h.name}</div><div className="muted small ez-mono">{dateLabel(h.date)}</div></div>
            <span className="muted small">{h.applies}</span>
            <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Remove ${h.name}`} onClick={() => removeHoliday(h)} />
          </div>
        ))}
      </Group>

      <Modal open={!!adding} onClose={() => setAdding(null)} title="Add holiday" width={420}
        footer={<><Button onClick={() => setAdding(null)}>Cancel</Button><Button variant="primary" disabled={!adding?.name.trim() || !adding?.date}
          onClick={() => { d.patch({ holidays: [...f.v.holidays, { ...adding, name: adding.name.trim(), id: Date.now() }].sort((a, b) => a.date.localeCompare(b.date)) }); setAdding(null) }}>Add holiday</Button></>}>
        {adding && (
          <div className="stack">
            <Field label="Name"><Input value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} placeholder="e.g. Company offsite" autoFocus /></Field>
            <Field label="Date"><Input type="date" value={adding.date} min="2026-11-17" onChange={(e) => setAdding({ ...adding, date: e.target.value })} /></Field>
            <Field label="Applies to" hint="Chats and SLA timers pause on the holiday for the selected products.">
              <Select value={adding.applies} onChange={(e) => setAdding({ ...adding, applies: e.target.value })} options={['All products', ...products.map((p) => p.name)]} />
            </Field>
          </div>
        )}
      </Modal>
    </SettingsPage>
  )
}

/* ---------------- Branding ---------------- */
const BRAND = [
  { label: 'Indigo', v: 'var(--color-primary)' },
  { label: 'Acme CRM', v: PRODUCTS[0].color },
  { label: 'Acme Pay', v: PRODUCTS[1].color },
  { label: 'Blue', v: 'var(--color-info)' },
  { label: 'Amber', v: 'var(--color-warning)' },
  { label: 'Red', v: 'var(--color-danger)' },
]
const FONTS = ['Geist', 'System default', 'IBM Plex Sans', 'Source Sans 3']
const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v)

export function Branding() {
  const d = useDraft(brandingStore)
  const navigate = useNavigate()
  const b = d.value
  const [hex, setHex] = useState(isHex(b.color) ? b.color : '')
  const pick = (kind, file) => d.patch({ [kind]: file })
  return (
    <SettingsPage title="Branding" subtitle="Logo, color and font for the dashboard and customer emails" drafts={d}>
      <Group title="Logo">
        <Row label="Logo" desc="PNG or SVG, at least 256 × 256. Used in the sidebar and emails." auto>
          <div className="settings-logo" style={{ background: b.color }}>{ORG.initials}</div>
          {b.logo && <span className="small muted truncate">{b.logo}</span>}
          <Button size="sm" icon={Upload} onClick={() => pick('logo', 'acme-logo.svg')}>{b.logo ? 'Replace' : 'Upload'}</Button>
          {b.logo && <Button size="sm" variant="ghost" onClick={() => pick('logo', null)}>Remove</Button>}
        </Row>
        <Row label="Favicon" desc="Shown in browser tabs." auto>
          {b.favicon && <span className="small muted truncate">{b.favicon}</span>}
          <Button size="sm" icon={Upload} onClick={() => pick('favicon', 'favicon-32.png')}>{b.favicon ? 'Replace' : 'Upload'}</Button>
          {b.favicon && <Button size="sm" variant="ghost" onClick={() => pick('favicon', null)}>Remove</Button>}
        </Row>
      </Group>

      <Group title="Color and type">
        <Row label="Brand color" desc="Buttons and links. Pick a preset or type a hex value." auto>
          <div className="settings-swatches">
            {BRAND.map((x) => (
              <button key={x.label} type="button" title={x.label} aria-label={x.label} aria-pressed={b.color === x.v} className={b.color === x.v ? 'on' : ''} style={{ background: x.v }}
                onClick={() => { d.patch({ color: x.v }); setHex('') }} />
            ))}
          </div>
          <Input className="ez-mono settings-w120" placeholder="#4F46E5" value={hex} aria-label="Hex color"
            onChange={(e) => { const v = e.target.value.trim(); setHex(v); if (isHex(v)) d.patch({ color: v }) }} />
        </Row>
        <Row label="Font"><Select value={b.font} onChange={(e) => d.patch({ font: e.target.value })} options={FONTS} /></Row>
      </Group>

      <Group title="Customer-facing pages" desc="The client portal has its own name, color and logo. The chat widget takes its color from each product.">
        <Row label="Client portal" auto><Button size="sm" icon={ArrowRight} onClick={() => navigate('/portal-admin/branding')}>Open portal branding</Button></Row>
        <Row label="Chat widget" auto><Button size="sm" icon={ArrowRight} onClick={() => navigate('/settings/products')}>Open products</Button></Row>
      </Group>

      <Group title="Preview" pad>
        <div className="settings-preview" style={{ fontFamily: b.font === 'Geist' ? undefined : b.font === 'System default' ? 'system-ui' : b.font }}>
          <div className="settings-preview-side">
            <div className="row" style={{ marginBottom: 8 }}>
              <span className="settings-logo" style={{ width: 22, height: 22, borderRadius: 6, fontSize: 10, background: b.color }}>{ORG.initials}</span>
              <b>{ORG.name}</b>
            </div>
            <span className="nav">Home</span>
            <span className="nav on">Conversations</span>
            <span className="nav">Customers</span>
            <span className="nav">Work</span>
          </div>
          <div className="settings-preview-main">
            <div className="row"><b>Conversations</b><span className="grow" /><span className="btn sm" style={{ background: b.color, borderColor: b.color, color: 'var(--color-on-primary)' }}>Create</span></div>
            <div className="settings-preview-widget">
              <div className="hd" style={{ background: b.color }}><b>{ORG.name}</b><div style={{ opacity: .85 }}>Email header</div></div>
              <div className="bd">Hi John, we replied to your request. <span style={{ color: b.color }}>View the reply</span></div>
            </div>
          </div>
        </div>
      </Group>
    </SettingsPage>
  )
}

/* ---------------- Section names ---------------- */
const wordingStore = formStore('wording', { ticket: 'Request' })

export function SectionNames() {
  const d = useDraft(sectionNamesStore)
  const one = useDraft(sectionSingularStore)
  const w = useDraft(wordingStore)
  const names = d.value
  const rows = RENAMABLE.map((r) => ({ ...r, name: names[r.id] ?? r.label, single: one.value[r.id] ?? '' }))
  const setOne = (r, v) => one.set((x) => { const next = { ...x }; if (!v.trim()) delete next[r.id]; else next[r.id] = v; return next })
  // Stored as { [id]: name }; an entry equal to the default (or empty) is removed.
  const set = (r, name) => d.set((v) => { const next = { ...v }; if (name === r.label) delete next[r.id]; else next[r.id] = name; return next })
  const clean = () => sectionNamesStore.set((v) => Object.fromEntries(Object.entries(v).filter(([, n]) => n.trim())))
  return (
    <SettingsPage title="Section names" subtitle="Rename any item in the sidebar with your own wording" drafts={[d, one, w]}
      onSaved={(changed) => { if (changed.includes(d)) { clean(); logAudit('Settings', 'Renamed sections', Object.entries(sectionNamesStore.get()).map(([id, n]) => `${RENAMABLE.find((r) => r.id === id)?.label} → ${n}`).join(', ') || 'Back to default names', { to: '/settings/section-names' }) } }}>
      <Group title="Sidebar" desc="The plural shows in the sidebar and the breadcrumb. The singular is used on buttons and in messages, like “New case”.">
        <div className="settings-names">
          <Table
            columns={[
              { key: 'label', label: 'EzyDesk name', width: 200, render: (r) => <span className="row"><r.icon strokeWidth={1.8} size={16} className="faint" aria-hidden="true" />{r.label}</span> },
              { key: 'group', label: 'Group', width: 130, render: (r) => <span className="small muted">{r.group}</span> },
              { key: 'name', label: 'Your name (plural)', render: (r) => <Input value={r.name} placeholder={r.label} onChange={(e) => set(r, e.target.value)} aria-label={`Name for ${r.label}`} /> },
              { key: 'single', label: 'One item is called', width: 170, render: (r) => <Input value={r.single} placeholder={names[r.id]?.trim() ? defaultSingular('', names[r.id].trim()) : defaultSingular(r.id, r.label)} onChange={(e) => setOne(r, e.target.value)} aria-label={`Singular name for ${r.label}`} /> },
              { key: 'reset', label: '', width: 44, render: (r) => (r.id in names || r.id in one.value) && <Button size="sm" variant="ghost" iconOnly icon={RotateCcw} aria-label={`Reset ${r.label} to default`} title={`Reset to “${r.label}”`} onClick={() => { set(r, r.label); setOne(r, '') }} /> },
            ]}
            rows={rows}
          />
        </div>
      </Group>

      <Group title="Wording">
        <Row label="What customers call a request" desc="Used in emails to customers.">
          <Select value={w.value.ticket} onChange={(e) => w.patch({ ticket: e.target.value })} options={['Request', 'Ticket', 'Case', 'Issue']} />
        </Row>
      </Group>
    </SettingsPage>
  )
}
