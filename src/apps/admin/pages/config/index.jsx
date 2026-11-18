import './config.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Upload, Plus, X, ArrowRight, Trash2 } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Input, Textarea, Field, Modal, Progress } from '../../../../components/ui'
import { useToast, Confirm, SaveBar, useForm, Toggle, SelectV } from '../support/kit'

const Row = ({ label, sub, children }) => (
  <div className="adm-support-setrow"><div><b>{label}</b>{sub && <small>{sub}</small>}</div>{children}</div>
)

/* ---------------- general ---------------- */
function General() {
  const f = useForm({ name: 'EzyDesk', appUrl: 'https://app.ezydesk.app', support: 'support@ezydesk.app', status: 'https://status.ezydesk.app', trial: '14 days', signups: true, verify: true, maintenance: false, mfaOrgs: false, msg: 'EzyDesk is being upgraded. Chats keep working; settings are read-only for about 15 minutes.' })
  const [ask, setAsk] = useState(false)
  const [toast, toastNode] = useToast()
  return (
    <>
      <PageHeader title="General" subtitle="Platform-wide settings for EzyDesk itself" />
      {f.v.maintenance && <div className="adm-config-banner">Maintenance mode is on. Org members see the banner below and settings are read-only.</div>}
      <div className="stack">
        <Panel title="Platform" pad={false}>
          <Row label="Product name" sub="Used in emails, page titles and the widget footer"><Input value={f.v.name} onChange={(e) => f.set('name', e.target.value)} /></Row>
          <Row label="App URL"><Input value={f.v.appUrl} onChange={(e) => f.set('appUrl', e.target.value)} /></Row>
          <Row label="Support email" sub="Where org admins reach the EzyDesk team"><Input value={f.v.support} onChange={(e) => f.set('support', e.target.value)} /></Row>
          <Row label="Status page URL" sub={<>Managed in <Link to="/comms/status">Announcements, status page</Link></>}><Input value={f.v.status} onChange={(e) => f.set('status', e.target.value)} /></Row>
        </Panel>
        <Panel title="Sign-up" pad={false}>
          <Row label="Allow new sign-ups" sub="Off means new orgs can only be created by staff"><Toggle on={f.v.signups} onChange={(v) => f.set('signups', v)} label="Allow sign-ups" /></Row>
          <Row label="Require email verification"><Toggle on={f.v.verify} onChange={(v) => f.set('verify', v)} label="Verify email" /></Row>
          <Row label="Trial length"><SelectV value={f.v.trial} onChange={(v) => f.set('trial', v)} options={['7 days', '14 days', '21 days', '30 days']} /></Row>
          <Row label="Require two-factor for org owners" sub="Applies at the owner's next sign-in"><Toggle on={f.v.mfaOrgs} onChange={(v) => f.set('mfaOrgs', v)} label="Owner 2FA" /></Row>
        </Panel>
        <Panel title="Maintenance" pad={false}>
          <Row label="Maintenance mode" sub="Shows a banner to every org and makes settings read-only"><Toggle on={f.v.maintenance} onChange={(v) => (v ? setAsk(true) : f.set('maintenance', false))} label="Maintenance mode" /></Row>
          <div style={{ padding: 14 }}><Field label="Banner message"><Textarea value={f.v.msg} onChange={(e) => f.set('msg', e.target.value)} style={{ minHeight: 60 }} /></Field></div>
        </Panel>
      </div>
      <SaveBar dirty={f.dirty} onReset={f.reset} onSave={() => { f.save(); toast('Platform settings saved') }} />
      <Confirm open={ask} onClose={() => setAsk(false)} danger confirmLabel="Turn on maintenance" reason title="Turn on maintenance mode?"
        onConfirm={() => { f.set('maintenance', true); setAsk(false); toast('Maintenance mode on; save to publish the banner') }}>
        <p className="small">All {128} organizations see the banner. Inbox, widget and channels keep working; settings, imports and automations editing are paused.</p>
      </Confirm>
      {toastNode}
    </>
  )
}

/* ---------------- branding ---------------- */
function Branding() {
  const f = useForm({ sender: 'EzyDesk', from: 'hello@mail.ezydesk.app', reply: 'support@ezydesk.app', color: '#524ef0', company: 'EzyDesk Ltd.', address: 'Level 9, 72 Gulshan Avenue, Dhaka 1212, Bangladesh', terms: 'https://ezydesk.app/terms', privacy: 'https://ezydesk.app/privacy', poweredBy: true })
  const [logo, setLogo] = useState('EzyDesk wordmark.svg')
  const [toast, toastNode] = useToast()
  return (
    <>
      <PageHeader title="EzyDesk branding" subtitle="How EzyDesk itself appears in system emails, legal footers and the widget badge. Org branding is set by each org." />
      <div className="adm-config-split">
        <div className="stack">
          <Panel title="Logo & colour" pad={false}>
            <Row label="Logo" sub={logo}><Button size="sm" icon={Upload} onClick={() => { setLogo('EzyDesk wordmark v2.svg'); toast('Logo uploaded') }}>Replace</Button></Row>
            <Row label="Brand colour" sub="Buttons and links in system emails">
              <span className="row"><input type="color" className="adm-config-color" value={f.v.color} onChange={(e) => f.set('color', e.target.value)} aria-label="Brand colour" /><Input className="mono" value={f.v.color} onChange={(e) => f.set('color', e.target.value)} style={{ width: 110 }} /></span>
            </Row>
            <Row label='Show "Powered by EzyDesk"' sub="On widgets and help centers of orgs that have not turned it off"><Toggle on={f.v.poweredBy} onChange={(v) => f.set('poweredBy', v)} label="Powered by" /></Row>
          </Panel>
          <Panel title="System emails" pad={false}>
            <Row label="Sender name"><Input value={f.v.sender} onChange={(e) => f.set('sender', e.target.value)} /></Row>
            <Row label="From address" sub="Password resets, invites and system notices"><Input value={f.v.from} onChange={(e) => f.set('from', e.target.value)} /></Row>
            <Row label="Reply-to"><Input value={f.v.reply} onChange={(e) => f.set('reply', e.target.value)} /></Row>
          </Panel>
          <Panel title="Legal footer" pad={false}>
            <Row label="Company name"><Input value={f.v.company} onChange={(e) => f.set('company', e.target.value)} /></Row>
            <Row label="Registered address"><Input value={f.v.address} onChange={(e) => f.set('address', e.target.value)} /></Row>
            <Row label="Terms URL"><Input value={f.v.terms} onChange={(e) => f.set('terms', e.target.value)} /></Row>
            <Row label="Privacy URL"><Input value={f.v.privacy} onChange={(e) => f.set('privacy', e.target.value)} /></Row>
          </Panel>
        </div>
        <Panel title="Email preview">
          <div className="adm-config-mail">
            <div className="adm-config-mail-head"><span className="adm-config-mark" style={{ background: f.v.color }}>E</span><b>{f.v.sender}</b></div>
            <div className="small muted">From {f.v.sender} &lt;{f.v.from}&gt;</div>
            <h4>You're invited to Acme Inc.</h4>
            <p className="small">Arif Sarkar invited you to join their workspace on EzyDesk.</p>
            <span className="adm-config-btn" style={{ background: f.v.color }}>Accept invite</span>
            <div className="adm-config-foot">{f.v.company} · {f.v.address}<br /><a style={{ color: f.v.color }}>Terms</a> · <a style={{ color: f.v.color }}>Privacy</a></div>
          </div>
          <Button size="sm" style={{ marginTop: 12 }} onClick={() => toast('Test email sent to nadia@ezydesk.app')}>Send test email</Button>
        </Panel>
      </div>
      <SaveBar dirty={f.dirty} onReset={f.reset} onSave={() => { f.save(); toast('Branding saved; new emails use it right away') }} />
      {toastNode}
    </>
  )
}

/* ---------------- languages & regions ---------------- */
const LANGS = [
  ['English', 100, true], ['Bangla', 100, true], ['Spanish', 98, true], ['Japanese', 96, true], ['Italian', 94, true], ['Hindi', 88, true], ['German', 71, false], ['Arabic', 64, false],
]
const REGIONS = [
  { id: 'eu', name: 'EU (Frankfurt)', orgs: 54 }, { id: 'us', name: 'US (Virginia)', orgs: 41 }, { id: 'ap', name: 'Asia Pacific (Singapore)', orgs: 33 },
]
function Locales() {
  const f = useForm({ langs: Object.fromEntries(LANGS.map(([l, , on]) => [l, on])), defLang: 'English', tz: 'Detect from browser', region: 'auto', date: 'D MMM YYYY', week: 'Monday' })
  const [toast, toastNode] = useToast()
  return (
    <>
      <PageHeader title="Languages & regions" subtitle="Interface languages and where new organizations' data is stored" />
      <div className="grid g2" style={{ alignItems: 'start' }}>
        <Panel title="Interface languages" pad={false}>
          {LANGS.map(([l, pct]) => (
            <div key={l} className="adm-support-setrow">
              <div className="grow"><b>{l}</b><div className="row" style={{ marginTop: 4 }}><span style={{ width: 120 }}><Progress value={pct} tone={pct < 90 ? 'warn' : undefined} /></span><small>{pct}% translated</small></div></div>
              {l === 'English' ? <Chip>Source</Chip> : <Toggle on={f.v.langs[l]} onChange={(v) => f.set('langs', { ...f.v.langs, [l]: v })} label={`Enable ${l}`} />}
            </div>
          ))}
        </Panel>
        <div className="stack">
          <Panel title="Defaults for new organizations" pad={false}>
            <Row label="Default language"><SelectV value={f.v.defLang} onChange={(v) => f.set('defLang', v)} options={LANGS.filter(([l]) => f.v.langs[l]).map(([l]) => l)} /></Row>
            <Row label="Default timezone"><SelectV value={f.v.tz} onChange={(v) => f.set('tz', v)} options={['Detect from browser', 'UTC', 'Asia/Dhaka', 'Europe/London', 'America/New_York', 'Asia/Tokyo']} /></Row>
            <Row label="Date format"><SelectV value={f.v.date} onChange={(v) => f.set('date', v)} options={['D MMM YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']} /></Row>
            <Row label="Week starts on"><SelectV value={f.v.week} onChange={(v) => f.set('week', v)} options={['Monday', 'Sunday', 'Saturday']} /></Row>
          </Panel>
          <Panel title="Data region for new organizations" pad={false}>
            <label className={`adm-config-region ${f.v.region === 'auto' ? 'on' : ''}`}><input type="radio" checked={f.v.region === 'auto'} onChange={() => f.set('region', 'auto')} /><div className="grow"><b>Closest to sign-up country</b><small>EU for Europe and Africa, US for the Americas, Asia Pacific for Asia and Oceania</small></div></label>
            {REGIONS.map((r) => (
              <label key={r.id} className={`adm-config-region ${f.v.region === r.id ? 'on' : ''}`}><input type="radio" checked={f.v.region === r.id} onChange={() => f.set('region', r.id)} /><div className="grow"><b>Always {r.name}</b><small>{r.orgs} orgs stored here today</small></div></label>
            ))}
            <div className="small muted" style={{ padding: '10px 14px' }}>Existing orgs keep their region. Moving an org is done from its page in Organizations.</div>
          </Panel>
        </div>
      </div>
      <SaveBar dirty={f.dirty} onReset={f.reset} onSave={() => { f.save(); toast('Language and region defaults saved') }} />
      {toastNode}
    </>
  )
}

/* ---------------- new org defaults ---------------- */
const MODULES = [
  ['Inbox & live chat', true, true], ['Requests', true], ['Contacts & CRM', true], ['Campaigns', false], ['Projects', true], ['Calendar & meetings', true], ['Docs', true],
  ['Team chat', true], ['Shifts', false], ['Help center', true], ['Client portal', false], ['Status page', false], ['Automations', true], ['AI agents & MCP', true], ['Integrations', true], ['Reports', true],
]
function Defaults() {
  const f = useForm({
    mods: Object.fromEntries(MODULES.map(([m, on]) => [m, on])),
    tags: ['Customer', 'Lead', 'VIP', 'Partner', 'Vendor'],
    shifts: [{ name: 'Morning', from: '09:00', to: '17:00', days: 'Mon to Fri' }, { name: 'Evening', from: '17:00', to: '01:00', days: 'Mon to Fri' }],
    sample: true, checklist: true,
  })
  const [tag, setTag] = useState('')
  const [shift, setShift] = useState(null)
  const [toast, toastNode] = useToast()
  return (
    <>
      <PageHeader title="New org defaults" subtitle="What a new organization starts with. Orgs can change all of this after sign-up." />
      <div className="grid g2" style={{ alignItems: 'start' }}>
        <Panel title="Modules turned on" pad={false}>
          <div className="adm-config-mods">
            {MODULES.map(([m, , locked]) => (
              <div key={m} className="adm-config-mod"><span className="grow">{m}</span>{locked ? <Chip>Always on</Chip> : <Toggle on={f.v.mods[m]} onChange={(v) => f.set('mods', { ...f.v.mods, [m]: v })} label={m} />}</div>
            ))}
          </div>
        </Panel>
        <div className="stack">
          <Panel title="Identity tags for contacts">
            <p className="small muted" style={{ marginBottom: 10 }}>Tags every new org gets on contacts. Used by routing, AI agents and the client portal.</p>
            <div className="row wrap">{f.v.tags.map((t) => <Chip key={t} tone="acc">{t}<button className="adm-config-x" aria-label={`Remove ${t}`} onClick={() => f.set('tags', f.v.tags.filter((x) => x !== t))}><X /></button></Chip>)}</div>
            <form className="row" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); if (tag.trim() && !f.v.tags.includes(tag.trim())) { f.set('tags', [...f.v.tags, tag.trim()]); setTag('') } }}>
              <Input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Add tag" style={{ width: 180 }} /><Button size="sm" icon={Plus} type="submit" disabled={!tag.trim()}>Add</Button>
            </form>
          </Panel>
          <Panel title="Default shifts" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => setShift({ name: '', from: '09:00', to: '17:00', days: 'Mon to Fri' })}>Add shift</Button>}>
            {f.v.shifts.length === 0 && <div className="small muted" style={{ padding: 14 }}>No default shifts. New orgs start with no schedule.</div>}
            {f.v.shifts.map((s, i) => (
              <div key={i} className="list-item"><div className="li-main"><div className="li-title">{s.name}</div><div className="li-sub">{s.from} to {s.to} · {s.days} · org's timezone</div></div>
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove ${s.name}`} onClick={() => f.set('shifts', f.v.shifts.filter((_, j) => j !== i))} /></div>
            ))}
          </Panel>
          <Panel title="Onboarding" pad={false}>
            <Row label="Add sample data" sub="A demo conversation, request and help article"><Toggle on={f.v.sample} onChange={(v) => f.set('sample', v)} label="Sample data" /></Row>
            <Row label="Show setup checklist"><Toggle on={f.v.checklist} onChange={(v) => f.set('checklist', v)} label="Checklist" /></Row>
          </Panel>
          <Link to="/limits/defaults" className="adm-config-link"><div className="grow"><b>Default limits & quotas</b><div className="small muted">Seats, chats, AI actions, storage and imports for new orgs</div></div><ArrowRight /></Link>
        </div>
      </div>
      <SaveBar dirty={f.dirty} onReset={f.reset} onSave={() => { f.save(); toast('New org defaults saved; applies to orgs created from now on') }} />
      <Modal open={!!shift} onClose={() => setShift(null)} title="Add default shift" width={420}
        footer={<><Button onClick={() => setShift(null)}>Cancel</Button><Button variant="primary" disabled={!shift?.name.trim()} onClick={() => { f.set('shifts', [...f.v.shifts, shift]); setShift(null) }}>Add shift</Button></>}>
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
      {toastNode}
    </>
  )
}

export default function ConfigPage({ page }) {
  if (page === 'branding') return <Branding />
  if (page === 'locales') return <Locales />
  if (page === 'defaults') return <Defaults />
  return <General />
}
