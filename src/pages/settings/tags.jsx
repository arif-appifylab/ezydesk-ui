// Identity tags: priority-ordered list of default + custom tags, edit drawer with rules, section, routing, sidebar fields
import { useState } from 'react'
import { Plus, ChevronUp, ChevronDown, X, ChevronRight, UserRound, Star, Handshake, Store, FlaskConical, Ban, Clock, Sparkles, CircleDollarSign, Building2 } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Drawer, Field, Checkbox } from '../../components/ui'
import { ALL_PRODUCTS as PRODUCTS, useTeamNames } from './catalog'
import { toast } from './toast'
import { SettingsPage, Group, Row, useDirty } from './kit'

const ICONS = { user: UserRound, star: Star, handshake: Handshake, store: Store, flask: FlaskConical, ban: Ban, clock: Clock, sparkles: Sparkles, dollar: CircleDollarSign, building: Building2 }
const TONES = [{ id: '', label: 'Gray' }, { id: 'info', label: 'Blue' }, { id: 'ok', label: 'Green' }, { id: 'warn', label: 'Amber' }, { id: 'bad', label: 'Red' }, { id: 'acc', label: 'Indigo' }]

// Highest priority first. Default tags from EzyDesk + org's custom tags.
const TAGS = [
  { id: 'blocked', label: 'Blocked', tone: 'bad', icon: 'ban', rule: 'Blocked by an agent', section: 'Hidden', team: '—', contacts: 14 },
  { id: 'vip', label: 'VIP', tone: 'info', icon: 'star', rule: 'Company MRR > $2,000', section: 'Own section', team: 'Senior agents', contacts: 38, skip: true },
  { id: 'partner', label: 'Partner', tone: 'acc', icon: 'handshake', custom: true, rule: 'Custom field “Partner” = yes', section: 'Own section', team: 'Partner team', contacts: 52 },
  { id: 'reseller', label: 'Reseller', tone: 'acc', icon: 'store', custom: true, rule: 'Source / UTM = reseller', section: 'Grouped under Partner', team: 'Partner team', contacts: 19 },
  { id: 'client', label: 'Client', tone: 'ok', icon: 'building', rule: 'CRM status = Active', section: 'Own section', team: 'Support', contacts: 1284 },
  { id: 'trial', label: 'Trial', tone: 'warn', icon: 'clock', rule: 'Identify call status = trialing', section: 'Own section', team: 'Onboarding', contacts: 211 },
  { id: 'beta', label: 'Beta tester', tone: 'info', icon: 'flask', custom: true, rule: 'Plan contains “Beta”', section: 'Grouped under Client', team: 'Support', contacts: 47 },
  { id: 'churned', label: 'Churned', tone: 'bad', icon: 'dollar', rule: 'CRM status = Canceled', section: 'Grouped under Lead', team: 'Sales', contacts: 96 },
  { id: 'known', label: 'Known lead', tone: '', icon: 'user', rule: 'Email known, no plan', section: 'Grouped under Lead', team: 'Sales', contacts: 402 },
  { id: 'lead', label: 'Lead', tone: '', icon: 'sparkles', rule: 'Lead score ≥ 20', section: 'Own section', team: 'Sales', contacts: 738 },
  { id: 'inactive', label: 'Inactive', tone: '', icon: 'clock', rule: 'No login for 60 days', section: 'Grouped under Client', team: 'Support', contacts: 165 },
  { id: 'visitor', label: 'Visitor', tone: '', icon: 'user', rule: 'Anyone not matched', section: 'Own section', team: 'Sales', contacts: 5310 },
]

const FIELDS = ['CRM status', 'Plan', 'Company size', 'Country', 'Identify call: status', 'Identify call: plan', 'URL / domain', 'Source / UTM', 'Lead score', 'Custom field: Partner']
const OPS = ['is', 'is not', 'contains', 'greater than', 'less than']
const SIDEBAR = ['Company', 'Plan', 'Status per product', 'Trial days left', 'Owner', 'Deal stage', 'Open requests', 'Past threads', 'MRR', 'Lead score', 'Partner tier']

const TagChip = ({ t }) => {
  const Ic = ICONS[t.icon] ?? UserRound
  return <Chip tone={t.tone || undefined}><Ic strokeWidth={1.8} size={12} aria-hidden="true" />{t.label}</Chip>
}

function TagDrawer({ tag, all, onClose, onSave, onDelete }) {
  const isNew = !tag.id
  const teams = useTeamNames()
  const [label, setLabel] = useState(tag.label ?? '')
  const [tone, setTone] = useState(tag.tone ?? 'acc')
  const [icon, setIcon] = useState(tag.icon ?? 'handshake')
  const [conds, setConds] = useState(isNew ? [{ id: 1, f: 'Custom field: Partner', op: 'is', v: 'yes' }] : [{ id: 1, f: FIELDS[0], op: 'is', v: tag.rule?.split('= ')[1] ?? '' }])
  const [mode, setMode] = useState(tag.section?.startsWith('Grouped') ? 'group' : 'own')
  const preview = { label: label || 'New tag', tone, icon }
  return (
    <Drawer open onClose={onClose} title={isNew ? 'New identity tag' : `Edit tag`}
      footer={<>
        {!isNew && tag.custom && <Button variant="danger" onClick={() => onDelete(tag.id)} style={{ marginRight: 'auto' }}>Delete tag</Button>}
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!label} onClick={() => onSave({ ...tag, label, tone, icon, section: mode === 'own' ? 'Own section' : tag.section?.startsWith('Grouped') ? tag.section : 'Grouped under Client' })}>{isNew ? 'Create tag' : 'Save tag'}</Button>
      </>}>
      <div className="stack settings-gap18">
        <div className="row"><span className="muted small">Preview</span><TagChip t={preview} />{!isNew && !tag.custom && <Chip>Default tag</Chip>}</div>
        <Field label="Name"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Partner" disabled={!isNew && !tag.custom} /></Field>
        <div className="grid g2">
          <Field label="Color"><Select value={TONES.find((x) => x.id === tone)?.label} onChange={(e) => setTone(TONES.find((x) => x.label === e.target.value).id)} options={TONES.map((x) => x.label)} /></Field>
          <Field label="Icon">
            <div className="row wrap settings-kws">
              {Object.entries(ICONS).map(([k, Ic]) => (
                <Button key={k} size="sm" iconOnly icon={Ic} variant={icon === k ? undefined : 'ghost'} aria-label={k} onClick={() => setIcon(k)} style={icon === k ? { borderColor: 'var(--color-primary)', color: 'var(--color-primary)' } : undefined} />
              ))}
            </div>
          </Field>
        </div>

        <div className="divider" style={{ margin: 0 }} />
        <div className="stack sm">
          <div className="row between"><b>Auto-apply when</b><Segmented items={['All match', 'Any matches']} /></div>
          <div className="muted small">From CRM fields, identify-call data, URL, source/UTM, lead score or a custom field.</div>
          {conds.map((c) => (
            <div key={c.id} className="settings-cond">
              <Select defaultValue={c.f} options={FIELDS} />
              <Select defaultValue={c.op} options={OPS} />
              <Input defaultValue={c.v} placeholder="Value" />
              <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove condition" onClick={() => setConds(conds.filter((x) => x.id !== c.id))} />
            </div>
          ))}
          <div><Button size="sm" variant="ghost" icon={Plus} onClick={() => setConds([...conds, { id: Date.now(), f: 'Country', op: 'is', v: '' }])}>Add condition</Button></div>
          <Field label="Products"><Select options={['Each product separately', ...PRODUCTS.map((p) => `${p.name} only`)]} /></Field>
        </div>

        <div className="divider" style={{ margin: 0 }} />
        <Field label="Inbox section" hint="Shown inside each product’s inbox.">
          <Segmented value={mode} onChange={setMode} items={[{ id: 'own', label: 'Own section' }, { id: 'group', label: 'Group under another' }]} />
        </Field>
        {mode === 'group' && <Field label="Group under"><Select defaultValue={tag.section?.replace('Grouped under ', '') ?? 'Client'} options={all.filter((t) => t.id !== tag.id).map((t) => t.label)} /></Field>}

        <div className="grid g2">
          <Field label="Route to"><Select defaultValue={tag.team ?? 'Support'} options={[...new Set([...teams, 'Partner team', 'Onboarding'])]} /></Field>
          <Field label="Specific agent"><Select options={['Anyone on shift', 'Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Sara Ali']} /></Field>
        </div>
        <div className="row between"><div><b style={{ fontWeight: 500 }}>Skip the queue</b><div className="muted small">These threads go to the top of the list.</div></div><Switch on={!!tag.skip} label="Skip the queue" /></div>

        <div className="divider" style={{ margin: 0 }} />
        <Field label="Sidebar fields" hint="CRM fields agents see in the contact sidebar for this tag.">
          <div className="grid g2 settings-gap8">
            {SIDEBAR.map((f, i) => <label key={f} className="row small"><Checkbox checked={i < 4 || (tag.id === 'partner' && f === 'Partner tier')} label={f} />{f}</label>)}
          </div>
        </Field>

        <div className="grid g3">
          <Field label="SLA policy"><Select options={['Default', 'Priority (1h)', 'Standard (8h)']} /></Field>
          <Field label="Bot flow"><Select options={['None', 'Partner welcome', 'Trial onboarding', 'Lead qualify']} /></Field>
          <Field label="Automations"><Select options={['None', '2 rules', 'Trial follow-up']} /></Field>
        </div>
      </div>
    </Drawer>
  )
}

function TagsBody({ edit, setEdit }) {
  const d = useDirty()
  const [tags, setTags] = useState(TAGS)
  const [filter, setFilter] = useState('all')
  const move = (i, dir) => { d(); const n = [...tags]; [n[i], n[i + dir]] = [n[i + dir], n[i]]; setTags(n) }
  const shown = tags.filter((t) => filter === 'all' || (filter === 'custom' ? t.custom : !t.custom))
  return (
    <>
      <Group title="Tags" desc="Highest priority first. When a contact has several tags, the top one decides the section."
        actions={<Segmented value={filter} onChange={setFilter} items={[{ id: 'all', label: 'All' }, { id: 'default', label: 'Default' }, { id: 'custom', label: 'Custom' }]} />}>
        {shown.map((t) => {
          const i = tags.indexOf(t)
          return (
            <div key={t.id} className="settings-list-row clickable" onClick={() => setEdit(t)}>
              {filter === 'all' && (
                <div className="settings-prio" onClick={(e) => e.stopPropagation()}>
                  <button disabled={i === 0} aria-label="Move up" onClick={() => move(i, -1)}><ChevronUp strokeWidth={1.8} aria-hidden="true" /></button>
                  <button disabled={i === tags.length - 1} aria-label="Move down" onClick={() => move(i, 1)}><ChevronDown strokeWidth={1.8} aria-hidden="true" /></button>
                </div>
              )}
              <span className="muted small ez-mono settings-rank">{i + 1}</span>
              <div className="settings-w130"><TagChip t={t} /></div>
              <div className="grow">
                <div className="small truncate">{t.rule}</div>
                <div className="muted xs truncate">{t.section} · {t.team}{t.skip ? ' · Skips queue' : ''}</div>
              </div>
              {t.custom ? <span className="ez-meta">Custom</span> : null}
              <span className="ez-row__time settings-w100">{t.contacts.toLocaleString()} contacts</span>
              <ChevronRight strokeWidth={1.8} className="settings-chev" aria-hidden="true" />
            </div>
          )
        })}
      </Group>

      <Group title="Tagging behavior">
        <Row label="Multiple tags per contact"><Switch on onChange={d} label="Multiple tags" /></Row>
        <Row label="Agents can add and remove tags" desc="From the contact sidebar. Changes sync to the CRM."><Switch on onChange={d} label="Manual tags" /></Row>
        <Row label="Keep tags per product" desc="A contact can be a Client of Acme CRM and a Lead of Acme Pay or Acme Store."><Switch on onChange={d} label="Per product" /></Row>
      </Group>

      {edit && (
        <TagDrawer tag={edit} all={tags} onClose={() => setEdit(null)}
          onDelete={(id) => { d(); toast(`Tag “${tags.find((t) => t.id === id).label}” deleted`); setTags(tags.filter((t) => t.id !== id)); setEdit(null) }}
          onSave={(t) => {
            d()
            if (t.id) setTags(tags.map((x) => (x.id === t.id ? t : x)))
            else setTags([...tags.slice(0, 4), { ...t, id: `tag-${Date.now()}`, custom: true, rule: 'Custom field “Partner” = yes', team: 'Support', contacts: 0 }, ...tags.slice(4)])
            setEdit(null)
          }} />
      )}
    </>
  )
}

export function IdentityTags() {
  const [edit, setEdit] = useState(null)
  return (
    <SettingsPage title="Identity tags" subtitle="Who a contact is decides their inbox section, routing and sidebar"
      actions={<Button variant="primary" icon={Plus} onClick={() => setEdit({})}>New tag</Button>}>
      <TagsBody edit={edit} setEdit={setEdit} />
    </SettingsPage>
  )
}
