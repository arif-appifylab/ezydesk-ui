import './config.css'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Upload, Plus, X, ArrowRight, Trash2, CalendarClock, Tag } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Input, Textarea, Field, Modal, Progress, Empty, Alert } from '../../../../components/ui'
import { ConfirmModal, SelectV } from '../../admin-kit'
import { toast } from '../../Shell'
import { SaveBar, Toggle } from '../support/kit'
import { LANGS, REGIONS, MODULES, useSettingsForm } from './store'

const TOTAL_ORGS = 128
const Row = ({ label, sub, children }) => (
  <div className="adm-support-setrow"><div><b>{label}</b>{sub && <small>{sub}</small>}</div>{children}</div>
)

/**
 * Save bar for one settings area. Changes to a sensitive setting (sign-ups, maintenance mode, data region…) ask for a
 * reason first; every save goes to the audit log with before and after values.
 * labels: { key: 'Label' }. sensitive: { key: (newValue) => 'what happens' }.
 */
function Save({ f, labels, sensitive = {}, saved }) {
  const [ask, setAsk] = useState(false)
  const hot = f.changes.filter((c) => sensitive[c.key])
  const go = (reason) => { f.save(reason, labels); toast(saved); setAsk(false) }
  return (
    <>
      <SaveBar dirty={f.dirty} onReset={f.reset} onSave={() => (hot.length > 0 ? setAsk(true) : go(''))} />
      <ConfirmModal open={ask} onClose={() => setAsk(false)} title="Save these platform settings?" confirmLabel="Save settings" danger
        reasonPlaceholder="For example: database upgrade tonight, agreed with Arif Rahman"
        body={<>
          <p>This changes EzyDesk for all {TOTAL_ORGS} organizations:</p>
          <ul className="adm-config-changes">
            {hot.map((c) => <li key={c.key}><b>{labels[c.key] ?? c.key}</b>: {c.before} to {c.after}. {sensitive[c.key](f.v[c.key])}</li>)}
          </ul>
        </>}
        onConfirm={go} />
    </>
  )
}

/* ---------------- general ---------------- */
const GENERAL_LABELS = { name: 'Product name', appUrl: 'App URL', support: 'Support email', status: 'Status page URL', trial: 'Trial length', signups: 'Allow new sign-ups', verify: 'Require email verification', maintenance: 'Maintenance mode', mfaOrgs: 'Two-factor for org owners', msg: 'Maintenance notice' }
const GENERAL_SENSITIVE = {
  signups: (on) => (on ? 'Anyone can create an organization again.' : 'The sign-up page closes; only staff can create organizations.'),
  verify: (on) => (on ? 'New accounts must confirm their email before they can sign in.' : 'New accounts can sign in without confirming their email.'),
  mfaOrgs: (on) => (on ? 'Every organization owner must set up two-factor at their next sign-in.' : 'Owners can sign in without two-factor again.'),
  maintenance: (on) => (on ? 'Every organization owner is emailed the notice.' : 'Maintenance mode ends.'),
  trial: () => 'Applies to organizations that sign up from now on.',
}
function General() {
  const f = useSettingsForm('general')
  return (
    <>
      <PageHeader title="General" subtitle="Platform-wide settings for EzyDesk itself" />
      {f.v.maintenanceSince && f.v.maintenance && <Alert tone="warning" className="adm-config-alert">Maintenance mode is on since {f.v.maintenanceSince}. Organization owners were emailed the notice below.</Alert>}
      <div className="stack">
        <Panel title="Platform" pad={false}>
          <Row label="Product name" sub="Used in system emails and page titles"><Input value={f.v.name} onChange={(e) => f.set('name', e.target.value)} aria-label="Product name" /></Row>
          <Row label="App URL"><Input value={f.v.appUrl} onChange={(e) => f.set('appUrl', e.target.value)} aria-label="App URL" /></Row>
          <Row label="Support email" sub="Where org admins reach the EzyDesk team"><Input value={f.v.support} onChange={(e) => f.set('support', e.target.value)} aria-label="Support email" /></Row>
          <Row label="Status page URL" sub={<>Managed in <Link to="/comms/status">Announcements, status page</Link></>}><Input value={f.v.status} onChange={(e) => f.set('status', e.target.value)} aria-label="Status page URL" /></Row>
        </Panel>
        <Panel title="Sign-up" pad={false}>
          <Row label="Allow new sign-ups" sub="Off means new organizations can only be created by staff"><Toggle on={f.v.signups} onChange={(v) => f.set('signups', v)} label="Allow sign-ups" /></Row>
          <Row label="Require email verification"><Toggle on={f.v.verify} onChange={(v) => f.set('verify', v)} label="Verify email" /></Row>
          <Row label="Trial length" sub="For organizations that sign up from now on"><SelectV value={f.v.trial} onChange={(v) => f.set('trial', v)} options={['7 days', '14 days', '21 days', '30 days']} aria-label="Trial length" /></Row>
          <Row label="Require two-factor for org owners" sub="Applies at the owner's next sign-in"><Toggle on={f.v.mfaOrgs} onChange={(v) => f.set('mfaOrgs', v)} label="Owner 2FA" /></Row>
        </Panel>
        <Panel title="Maintenance" pad={false}>
          <Row label="Maintenance mode" sub={<>Emails the notice below to every organization owner when you save. Post the window on the <Link to="/comms/status">status page</Link> as well.</>}><Toggle on={f.v.maintenance} onChange={(v) => f.set('maintenance', v)} label="Maintenance mode" /></Row>
          <div className="adm-config-pad"><Field label="Notice to owners"><Textarea className="adm-config-msg" value={f.v.msg} onChange={(e) => f.set('msg', e.target.value)} /></Field></div>
        </Panel>
      </div>
      <Save f={f} labels={GENERAL_LABELS} sensitive={GENERAL_SENSITIVE} saved="Platform settings saved" />
    </>
  )
}

/* ---------------- branding ---------------- */
const BRANDING_LABELS = { logo: 'Logo', sender: 'Sender name', from: 'From address', reply: 'Reply-to', company: 'Company name', address: 'Registered address', terms: 'Terms URL', privacy: 'Privacy URL', poweredBy: 'Powered by EzyDesk' }
const BRANDING_SENSITIVE = {
  from: () => 'Password resets, invites and system notices are sent from the new address at once.',
  poweredBy: (on) => (on ? 'The badge shows again on widgets and help centers of organizations that have not turned it off.' : 'The badge is removed from every widget and help center.'),
}
function Branding() {
  const f = useSettingsForm('branding')
  const file = useRef(null)
  return (
    <>
      <PageHeader title="EzyDesk branding" subtitle="How EzyDesk itself appears in system emails, legal footers and the widget badge. Org branding is set by each org." />
      <div className="adm-config-split">
        <div className="stack">
          <Panel title="Logo and colour" pad={false}>
            <Row label="Logo" sub={f.v.logo}>
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const picked = e.target.files?.[0]; if (picked) f.set('logo', picked.name); e.target.value = '' }} />
              <Button size="sm" icon={Upload} onClick={() => file.current?.click()}>Replace logo</Button>
            </Row>
            <Row label="Brand colour" sub="System emails use the EzyDesk primary colour"><span className="adm-config-swatch" role="img" aria-label="EzyDesk primary colour" /></Row>
            <Row label='Show "Powered by EzyDesk"' sub="On widgets and help centers of orgs that have not turned it off"><Toggle on={f.v.poweredBy} onChange={(v) => f.set('poweredBy', v)} label="Powered by" /></Row>
          </Panel>
          <Panel title="System emails" pad={false}>
            <Row label="Sender name"><Input value={f.v.sender} onChange={(e) => f.set('sender', e.target.value)} aria-label="Sender name" /></Row>
            <Row label="From address" sub="Password resets, invites and system notices"><Input value={f.v.from} onChange={(e) => f.set('from', e.target.value)} aria-label="From address" /></Row>
            <Row label="Reply-to"><Input value={f.v.reply} onChange={(e) => f.set('reply', e.target.value)} aria-label="Reply-to" /></Row>
          </Panel>
          <Panel title="Legal footer" pad={false}>
            <Row label="Company name"><Input value={f.v.company} onChange={(e) => f.set('company', e.target.value)} aria-label="Company name" /></Row>
            <Row label="Registered address"><Input value={f.v.address} onChange={(e) => f.set('address', e.target.value)} aria-label="Registered address" /></Row>
            <Row label="Terms URL"><Input value={f.v.terms} onChange={(e) => f.set('terms', e.target.value)} aria-label="Terms URL" /></Row>
            <Row label="Privacy URL"><Input value={f.v.privacy} onChange={(e) => f.set('privacy', e.target.value)} aria-label="Privacy URL" /></Row>
          </Panel>
        </div>
        <Panel title="Email preview">
          <div className="adm-config-mail">
            <div className="adm-config-mail-head"><span className="adm-config-mark">E</span><b>{f.v.sender}</b></div>
            <div className="ez-meta">From {f.v.sender} &lt;{f.v.from}&gt;</div>
            <h4>You're invited to Acme Inc.</h4>
            <p className="small">Arif Sarkar invited you to join their workspace on EzyDesk.</p>
            <span className="adm-config-btn">Accept invite</span>
            <div className="adm-config-foot">{f.v.company} · {f.v.address}<br /><a href={f.v.terms} target="_blank" rel="noreferrer">Terms</a> · <a href={f.v.privacy} target="_blank" rel="noreferrer">Privacy</a></div>
          </div>
          <Button size="sm" className="adm-config-test" onClick={() => toast('Test email sent to nadia@ezydesk.app')}>Send test email</Button>
        </Panel>
      </div>
      <Save f={f} labels={BRANDING_LABELS} sensitive={BRANDING_SENSITIVE} saved="Branding saved. New system emails use it." />
    </>
  )
}

/* ---------------- languages & regions ---------------- */
const LOCALE_LABELS = { langs: 'Interface languages', defLang: 'Default language', tz: 'Default timezone', region: 'Data region for new organizations', date: 'Date format', week: 'Week starts on' }
const REGION_NAME = { auto: 'Closest to sign-up country', ...Object.fromEntries(REGIONS.map((r) => [r.id, r.name])) }
const LOCALE_SENSITIVE = {
  region: (id) => `New organizations are stored in: ${REGION_NAME[id]}. Existing organizations keep their region.`,
  langs: () => 'A language you turn off can no longer be picked; members who use it fall back to English.',
}
function Locales() {
  const f = useSettingsForm('locales')
  const setLang = (l, on) => {
    const langs = { ...f.v.langs, [l]: on }
    f.set('langs', langs)
    if (!on && f.v.defLang === l) f.set('defLang', 'English')
  }
  return (
    <>
      <PageHeader title="Languages & regions" subtitle="Interface languages and where new organizations' data is stored" />
      <div className="grid g2 adm-config-top">
        <Panel title="Interface languages" pad={false}>
          {LANGS.map(([l, pct]) => (
            <div key={l} className="adm-support-setrow">
              <div className="grow"><b>{l}</b><div className="row adm-config-lang"><span className="adm-config-bar"><Progress value={pct} tone={pct < 90 ? 'warn' : undefined} /></span><small>{pct}% translated</small></div></div>
              {l === 'English' ? <Chip>Source</Chip> : <Toggle on={f.v.langs[l]} onChange={(v) => setLang(l, v)} label={`Enable ${l}`} />}
            </div>
          ))}
        </Panel>
        <div className="stack">
          <Panel title="Defaults for new organizations" pad={false}>
            <Row label="Default language"><SelectV value={f.v.defLang} onChange={(v) => f.set('defLang', v)} options={LANGS.filter(([l]) => f.v.langs[l]).map(([l]) => l)} aria-label="Default language" /></Row>
            <Row label="Default timezone"><SelectV value={f.v.tz} onChange={(v) => f.set('tz', v)} options={['Detect from browser', 'UTC', 'Asia/Dhaka', 'Europe/London', 'America/New_York', 'Asia/Tokyo']} aria-label="Default timezone" /></Row>
            <Row label="Date format"><SelectV value={f.v.date} onChange={(v) => f.set('date', v)} options={['D MMM YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']} aria-label="Date format" /></Row>
            <Row label="Week starts on"><SelectV value={f.v.week} onChange={(v) => f.set('week', v)} options={['Monday', 'Sunday', 'Saturday']} aria-label="Week starts on" /></Row>
          </Panel>
          <Panel title="Data region for new organizations" pad={false}>
            <label className={`adm-config-region ${f.v.region === 'auto' ? 'on' : ''}`}><input type="radio" name="region" checked={f.v.region === 'auto'} onChange={() => f.set('region', 'auto')} /><div className="grow"><b>Closest to sign-up country</b><small>EU for Europe and Africa, US for the Americas, Asia Pacific for Asia and Oceania</small></div></label>
            {REGIONS.map((r) => (
              <label key={r.id} className={`adm-config-region ${f.v.region === r.id ? 'on' : ''}`}><input type="radio" name="region" checked={f.v.region === r.id} onChange={() => f.set('region', r.id)} /><div className="grow"><b>Always {r.name}</b><small>{r.orgs} of {TOTAL_ORGS} organizations stored here today</small></div></label>
            ))}
            <p className="ez-meta adm-config-foot-note">Existing organizations keep their region.</p>
          </Panel>
        </div>
      </div>
      <Save f={f} labels={LOCALE_LABELS} sensitive={LOCALE_SENSITIVE} saved="Language and region defaults saved" />
    </>
  )
}

/* ---------------- new org defaults ---------------- */
const DEFAULT_LABELS = { mods: 'Modules turned on', tags: 'Starting contact tags', shifts: 'Starting shifts', sample: 'Add sample data', checklist: 'Show setup checklist' }
const DEFAULT_SENSITIVE = { mods: () => 'Applies to organizations created from now on; existing organizations are not changed.' }
function Defaults() {
  const f = useSettingsForm('defaults')
  const [tag, setTag] = useState('')
  const [shift, setShift] = useState(null)
  const addTag = (e) => { e.preventDefault(); const t = tag.trim(); if (t && !f.v.tags.some((x) => x.toLowerCase() === t.toLowerCase())) f.set('tags', [...f.v.tags, t]); setTag('') }
  return (
    <>
      <PageHeader title="New org defaults" subtitle="What a new organization starts with. Each organization can change all of this after sign-up." />
      <div className="grid g2 adm-config-top">
        <Panel title="Modules turned on" pad={false}>
          <div className="adm-config-mods">
            {MODULES.map(([m, , locked]) => (
              <div key={m} className="adm-config-mod"><span className="grow">{m}</span>{locked ? <Chip>Always on</Chip> : <Toggle on={f.v.mods[m]} onChange={(v) => f.set('mods', { ...f.v.mods, [m]: v })} label={m} />}</div>
            ))}
          </div>
        </Panel>
        <div className="stack">
          <Panel title="Starting contact tags">
            <p className="ez-meta adm-config-help">Contact tags a new organization starts with. The organization can rename, remove or add to them.</p>
            {f.v.tags.length === 0
              ? <Empty icon={Tag} title="No starting tags">New organizations start without contact tags.</Empty>
              : <div className="row wrap">{f.v.tags.map((t) => <Chip key={t} tone="acc">{t}<button type="button" className="adm-config-x" aria-label={`Remove ${t}`} onClick={() => f.set('tags', f.v.tags.filter((x) => x !== t))}><X /></button></Chip>)}</div>}
            <form className="row adm-config-add" onSubmit={addTag}>
              <Input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="For example: Reseller" aria-label="New tag" className="adm-config-taginput" /><Button size="sm" icon={Plus} type="submit" disabled={!tag.trim()}>Add tag</Button>
            </form>
          </Panel>
          <Panel title="Starting shifts" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => setShift({ name: '', from: '09:00', to: '17:00', days: 'Mon to Fri' })}>Add shift</Button>}>
            {f.v.shifts.length === 0 && <Empty icon={CalendarClock} title="No starting shifts">New organizations start with no schedule.</Empty>}
            {f.v.shifts.map((s, i) => (
              <div key={`${s.name}-${i}`} className="list-item"><div className="li-main"><div className="li-title">{s.name}</div><div className="li-sub">{s.from} to {s.to} · {s.days} · in the organization's timezone</div></div>
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove ${s.name}`} onClick={() => f.set('shifts', f.v.shifts.filter((_, j) => j !== i))} /></div>
            ))}
          </Panel>
          <Panel title="Onboarding" pad={false}>
            <Row label="Add sample data" sub="A demo conversation, request and help article"><Toggle on={f.v.sample} onChange={(v) => f.set('sample', v)} label="Sample data" /></Row>
            <Row label="Show setup checklist"><Toggle on={f.v.checklist} onChange={(v) => f.set('checklist', v)} label="Checklist" /></Row>
          </Panel>
          <Link to="/limits/defaults" className="adm-config-link"><div className="grow"><b>Plan limits</b><div className="ez-meta">Seats, chats, AI credits and storage for each plan</div></div><ArrowRight aria-hidden="true" /></Link>
        </div>
      </div>
      <Save f={f} labels={DEFAULT_LABELS} sensitive={DEFAULT_SENSITIVE} saved="New org defaults saved. They apply to organizations created from now on." />
      <Modal open={!!shift} onClose={() => setShift(null)} title="Add starting shift" width={420}
        footer={<><Button onClick={() => setShift(null)}>Cancel</Button><Button variant="primary" disabled={!shift?.name.trim()} onClick={() => { f.set('shifts', [...f.v.shifts, { ...shift, name: shift.name.trim() }]); setShift(null) }}>Add shift</Button></>}>
        {shift && (
          <div className="stack">
            <Field label="Name"><Input value={shift.name} onChange={(e) => setShift({ ...shift, name: e.target.value })} placeholder="Night" /></Field>
            <div className="grid g2">
              <Field label="From"><Input type="time" value={shift.from} onChange={(e) => setShift({ ...shift, from: e.target.value })} /></Field>
              <Field label="To"><Input type="time" value={shift.to} onChange={(e) => setShift({ ...shift, to: e.target.value })} /></Field>
            </div>
            <Field label="Days"><SelectV value={shift.days} onChange={(v) => setShift({ ...shift, days: v })} options={['Mon to Fri', 'Sun to Thu', 'Every day', 'Sat and Sun']} /></Field>
          </div>
        )}
      </Modal>
    </>
  )
}

export default function ConfigPage({ page }) {
  if (page === 'branding') return <Branding />
  if (page === 'locales') return <Locales />
  if (page === 'defaults') return <Defaults />
  return <General />
}
