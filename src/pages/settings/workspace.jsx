// General, Branding, Section names
import { useState } from 'react'
import { Upload, Plus, X, RotateCcw } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Table, Modal, Field } from '../../components/ui'
import { ORG, PRODUCTS } from '../../data/mock'
import { ALL_PRODUCTS } from './catalog'
import { SECTIONS } from '../../nav'
import { SettingsPage, Group, Row, useDirty } from './kit'

/* ---------------- General ---------------- */
const HOURS = [
  { day: 'Mon', on: true, from: '09:00', to: '18:00' },
  { day: 'Tue', on: true, from: '09:00', to: '18:00' },
  { day: 'Wed', on: true, from: '09:00', to: '18:00' },
  { day: 'Thu', on: true, from: '09:00', to: '18:00' },
  { day: 'Fri', on: true, from: '09:00', to: '17:00' },
  { day: 'Sat', on: false, from: '10:00', to: '14:00' },
  { day: 'Sun', on: false, from: '10:00', to: '14:00' },
]
const HOLIDAYS = [
  { id: 1, name: 'Victory Day', date: 'Wed 16 Dec 2026' },
  { id: 2, name: 'Christmas Day', date: 'Fri 25 Dec 2026' },
  { id: 3, name: 'New Year’s Day', date: 'Fri 1 Jan 2027' },
]

function BusinessHours() {
  const d = useDirty()
  const [rows, setRows] = useState(HOURS)
  return rows.map((r, i) => (
    <div key={r.day} className="settings-row settings-row--hours">
      <div className="row settings-w120">
        <Switch on={r.on} label={r.day} onChange={(v) => { d(); setRows(rows.map((x, j) => (j === i ? { ...x, on: v } : x))) }} />
        <b className="settings-b">{r.day}</b>
      </div>
      {r.on ? (
        <div className="row settings-hours">
          <Input type="time" className="ez-mono settings-time" defaultValue={r.from} onChange={d} />
          <span className="muted">to</span>
          <Input type="time" className="ez-mono settings-time" defaultValue={r.to} onChange={d} />
        </div>
      ) : <span className="muted small">Closed</span>}
    </div>
  ))
}

export function General() {
  const [holidays, setHolidays] = useState(HOLIDAYS)
  const [adding, setAdding] = useState(false)
  return (
    <SettingsPage title="General" subtitle="Organization profile, email sender and working hours">
      <Inner holidays={holidays} setHolidays={setHolidays} onAdd={() => setAdding(true)} />
      <Modal open={adding} onClose={() => setAdding(false)} title="Add holiday" width={420}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={() => { setHolidays([...holidays, { id: Date.now(), name: 'Company offsite', date: 'Thu 21 Jan 2027' }]); setAdding(false) }}>Add holiday</Button></>}>
        <div className="stack">
          <Field label="Name"><Input defaultValue="Company offsite" /></Field>
          <Field label="Date"><Input type="date" defaultValue="2027-01-21" /></Field>
          <Field label="Applies to" hint="Chats and SLA timers pause on holidays for the selected products."><Select options={['All products', ...ALL_PRODUCTS.map((p) => p.name)]} /></Field>
        </div>
      </Modal>
    </SettingsPage>
  )
}

function Inner({ holidays, setHolidays, onAdd }) {
  const d = useDirty()
  return (
    <>
      <Group title="Organization">
        <Row label="Organization name"><Input defaultValue={ORG.name} onChange={d} /></Row>
        <Row label="Website"><Input defaultValue={`https://${ORG.domain}`} onChange={d} /></Row>
        <Row label="Workspace URL" desc="Used for links to your dashboard."><Input defaultValue="acme.ezydesk.app" onChange={d} /></Row>
        <Row label="Default timezone" desc="Members still see times in their own timezone.">
          <Select defaultValue="Asia/Dhaka (GMT+6)" onChange={d} options={['Asia/Dhaka (GMT+6)', 'Europe/Berlin (GMT+1)', 'Europe/London (GMT+0)', 'America/New_York (GMT−5)']} />
        </Row>
        <Row label="Default language" desc="For new members and customer emails.">
          <Select defaultValue="English" onChange={d} options={['English', 'Bangla', 'Deutsch', 'Español', 'Français']} />
        </Row>
        <Row label="Week starts on"><Select defaultValue="Monday" onChange={d} options={['Monday', 'Sunday', 'Saturday']} /></Row>
      </Group>

      <Group title="Email sender" desc="Customer emails from chat, requests and CRM are sent from this address.">
        <Row label="From name"><Input defaultValue="Acme Support" onChange={d} /></Row>
        <Row label="From address"><Input defaultValue="support@acme.com" onChange={d} /></Row>
        <Row label="Reply-to"><Input defaultValue="help@acme.com" onChange={d} /></Row>
        <Row label="Sender status" auto><Chip tone="ok">Verified</Chip></Row>
      </Group>

      <Group title="Business hours" desc="Default hours. Products and shifts can override these.">
        <BusinessHours />
      </Group>

      <Group title="Holidays" desc="Off-hours message is shown and SLA timers pause on these days."
        actions={<Button size="sm" icon={Plus} onClick={onAdd}>Add holiday</Button>}>
        {holidays.map((h) => (
          <div key={h.id} className="settings-list-row">
            <div className="grow"><div className="ez-row-title">{h.name}</div><div className="muted small ez-mono">{h.date}</div></div>
            <span className="muted small">All products</span>
            <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove" onClick={() => setHolidays(holidays.filter((x) => x.id !== h.id))} />
          </div>
        ))}
      </Group>
    </>
  )
}

/* ---------------- Branding ---------------- */
const BRAND = [
  { id: 'indigo', label: 'Indigo', v: 'var(--color-primary)' },
  { id: 'crm', label: 'Acme CRM', v: PRODUCTS[0].color },
  { id: 'green', label: 'Acme Pay', v: PRODUCTS[1].color },
  { id: 'blue', label: 'Blue', v: 'var(--color-info)' },
  { id: 'amber', label: 'Amber', v: 'var(--color-warning)' },
  { id: 'red', label: 'Red', v: 'var(--color-danger)' },
]

function BrandingForm() {
  const d = useDirty()
  const [color, setColor] = useState('indigo')
  const [font, setFont] = useState('Inter')
  const c = BRAND.find((b) => b.id === color).v
  return (
    <>
      <Group title="Logo">
        <Row label="Logo" desc="PNG or SVG, at least 256 × 256. Used in the sidebar, widget, portal and emails.">
          <div className="settings-logo" style={{ background: c }}>{ORG.initials}</div>
          <Button size="sm" icon={Upload} onClick={d}>Upload</Button>
        </Row>
        <Row label="Favicon" desc="Shown in browser tabs for the portal and help center.">
          <Button size="sm" icon={Upload} onClick={d}>Upload</Button>
        </Row>
      </Group>

      <Group title="Colors and type">
        <Row label="Brand color" desc="Buttons, links and the chat widget header.">
          <div className="settings-swatches">
            {BRAND.map((b) => (
              <button key={b.id} title={b.label} aria-label={b.label} className={color === b.id ? 'on' : ''} style={{ background: b.v }}
                onClick={() => { setColor(b.id); d() }} />
            ))}
          </div>
        </Row>
        <Row label="Font">
          <Select value={font} onChange={(e) => { setFont(e.target.value); d() }} options={['Inter', 'System default', 'IBM Plex Sans', 'Source Sans 3']} />
        </Row>
        <Row label="Customer-facing theme" desc="Widget, client portal and booking page.">
          <Select defaultValue="Follow visitor’s system" onChange={d} options={['Follow visitor’s system', 'Light', 'Dark']} />
        </Row>
      </Group>

      <Group title="Preview" pad>
        <div className="settings-preview" style={{ fontFamily: font === 'Inter' ? undefined : font === 'System default' ? 'system-ui' : font }}>
          <div className="settings-preview-side">
            <div className="row" style={{ marginBottom: 8 }}>
              <span className="settings-logo" style={{ width: 22, height: 22, borderRadius: 6, fontSize: 10, background: c }}>{ORG.initials}</span>
              <b>{ORG.name}</b>
            </div>
            <span className="nav">Home</span>
            <span className="nav on">Acme Support</span>
            <span className="nav">Requests</span>
            <span className="nav">Projects</span>
          </div>
          <div className="settings-preview-main">
            <div className="row"><b>Acme Support</b><span className="grow" /><span className="btn sm" style={{ background: c, borderColor: c, color: 'var(--color-on-primary)' }}>New message</span></div>
            <div className="settings-preview-widget">
              <div className="hd" style={{ background: c }}><b>Acme Support</b><div style={{ opacity: .85 }}>Typically replies in a few minutes</div></div>
              <div className="bd">Hi there. How can we help?</div>
            </div>
          </div>
        </div>
      </Group>
    </>
  )
}

export const Branding = () => (
  <SettingsPage title="Branding" subtitle="Logo, colors and fonts across the dashboard, widget, portal and emails">
    <BrandingForm />
  </SettingsPage>
)

/* ---------------- Section names ---------------- */
const SHOWN_IN = {
  inbox: ['Sidebar', 'Widget', 'Emails'],
  tickets: ['Sidebar', 'Portal', 'Emails'],
  kb: ['Sidebar', 'Portal', 'Widget'],
  'portal-admin': ['Sidebar', 'Portal header'],
  calendar: ['Sidebar', 'Booking page'],
  incidents: ['Sidebar', 'Status page'],
}

function NamesForm() {
  const d = useDirty()
  const rows0 = SECTIONS.filter((s) => !s.external).map((s) => ({ id: s.id, icon: s.icon, def: s.defaultLabel ?? s.label, name: s.label }))
  const [rows, setRows] = useState(rows0)
  const set = (id, name) => { d(); setRows(rows.map((r) => (r.id === id ? { ...r, name } : r))) }
  return (
    <>
      <Group title="Sections" desc="New names show in the sidebar, page titles, notifications, the chat widget and customer emails.">
        <div className="settings-names">
          <Table
            columns={[
              { key: 'def', label: 'EzyDesk name', width: 200, render: (r) => <span className="row"><r.icon strokeWidth={1.8} size={16} className="faint" aria-hidden="true" />{r.def}</span> },
              { key: 'name', label: 'Your name', render: (r) => <Input value={r.name} onChange={(e) => set(r.id, e.target.value)} aria-label={`Name for ${r.def}`} /> },
              { key: 'shown', label: 'Also shown in', width: 170, render: (r) => <span className="small muted">{(SHOWN_IN[r.id] ?? ['Sidebar']).join(', ')}</span> },
              { key: 'reset', label: '', width: 44, render: (r) => r.name !== r.def && <Button size="sm" variant="ghost" iconOnly icon={RotateCcw} aria-label="Reset to default" title={`Reset to “${r.def}”`} onClick={() => set(r.id, r.def)} /> },
            ]}
            rows={rows}
          />
        </div>
      </Group>

      <Group title="Chat widget">
        <Row label="Widget name" desc="Title at the top of the chat widget."><Input defaultValue="Acme Support" onChange={d} /></Row>
        <Row label="Requests in the portal" desc="What customers call a ticket.">
          <Select defaultValue="Request" onChange={d} options={['Request', 'Ticket', 'Case', 'Issue']} />
        </Row>
      </Group>
    </>
  )
}

export const SectionNames = () => (
  <SettingsPage title="Section names" subtitle="Rename any section with your own wording">
    <NamesForm />
  </SettingsPage>
)
