// Identity tags: priority-ordered list of default + custom tags, edit drawer with rules, section, routing, sidebar fields.
// Reads and writes data/workspace identityTagsStore: the inbox and CRM resolve tags through it.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, ChevronUp, ChevronDown, X, ChevronRight, ArrowRight, UserRound, Star, Handshake, Store, FlaskConical, Ban, Clock, Sparkles, CircleDollarSign, Building2 } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Drawer, Field, Checkbox, rowKeys } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { identityTagsStore, useProducts } from '../../data/workspace'
import { useTeamNames } from './catalog'
import { toast, toastUndo } from './toast'
import { SettingsPage, Group, Row, useDraft, formStore, fields } from './kit'
import { logAudit } from './stores'

const ICONS = { user: UserRound, star: Star, handshake: Handshake, store: Store, flask: FlaskConical, ban: Ban, clock: Clock, sparkles: Sparkles, dollar: CircleDollarSign, building: Building2 }
const TONES = [{ id: '', label: 'Gray' }, { id: 'info', label: 'Blue' }, { id: 'ok', label: 'Green' }, { id: 'warn', label: 'Amber' }, { id: 'bad', label: 'Red' }, { id: 'acc', label: 'Indigo' }]

const FIELDS = ['CRM status', 'Plan', 'Company MRR', 'Company size', 'Country', 'Identify call: status', 'Identify call: plan', 'Email', 'Last login', 'URL / domain', 'Source / UTM', 'Lead score', 'Custom field: Partner']
const OPS = ['is', 'is not', 'contains', 'greater than', 'less than', 'is known', 'more than … days ago']
const SIDEBAR = ['Company', 'Plan', 'Status per product', 'Trial days left', 'Owner', 'Deal stage', 'Open requests', 'Past threads', 'MRR', 'Lead score', 'Partner tier']
// The conditions behind each seeded tag's rule line (a tag saved from the drawer stores its own `conds`).
const SEED_CONDS = {
  vip: [['Company MRR', 'greater than', '$2,000']], partner: [['Custom field: Partner', 'is', 'yes']], reseller: [['Source / UTM', 'is', 'reseller']],
  client: [['CRM status', 'is', 'Active']], trial: [['Identify call: status', 'is', 'trialing']], beta: [['Plan', 'contains', 'Beta']],
  churned: [['CRM status', 'is', 'Canceled']], known: [['Email', 'is known', ''], ['Plan', 'is', 'none']], lead: [['Lead score', 'greater than', '19']],
  inactive: [['Last login', 'more than … days ago', '60']],
}
const FIXED = { blocked: 'Set by an agent with Block contact.', visitor: 'Everyone no other tag matches.' }
const ruleText = (conds, match) => conds.map(([f, op, v]) => `${f} ${op}${v ? ` ${v}` : ''}`).join(match === 'any' ? ' or ' : ' and ')

const behaviorStore = formStore('tag-behavior', { multiple: true, manual: true, perProduct: true })

const TagChip = ({ t }) => {
  const Ic = ICONS[t.icon] ?? UserRound
  return <Chip tone={t.tone || undefined}><Ic strokeWidth={1.8} size={12} aria-hidden="true" />{t.label}</Chip>
}

function TagDrawer({ tag, all, onClose, onSave, onDelete }) {
  const isNew = !tag.id
  const navigate = useNavigate()
  const teams = useTeamNames()
  const products = useProducts()
  const fixed = FIXED[tag.id]
  const [t, setT] = useState({
    label: '', tone: 'acc', icon: 'handshake', team: 'Support', agent: 'Anyone on shift', skip: false, match: 'all', scope: 'Each product separately',
    sidebar: SIDEBAR.slice(0, 4), ...tag,
    conds: (tag.conds ?? SEED_CONDS[tag.id] ?? [['CRM status', 'is', '']]).map((c, i) => ({ id: i + 1, f: c[0], op: c[1], v: c[2] })),
    mode: tag.section?.startsWith('Grouped') ? 'group' : tag.section === 'Hidden' ? 'hidden' : 'own',
    under: tag.section?.startsWith('Grouped') ? tag.section.replace('Grouped under ', '') : 'Client',
  })
  const set = (p) => setT((x) => ({ ...x, ...p }))
  const setCond = (id, p) => set({ conds: t.conds.map((c) => (c.id === id ? { ...c, ...p } : c)) })
  const others = all.filter((x) => x.id !== tag.id && x.id !== 'blocked').map((x) => x.label)
  const complete = t.label.trim() && (fixed || (t.conds.length > 0 && t.conds.every((c) => c.op === 'is known' || c.v.trim())))
  const save = () => {
    const { conds, mode, under, ...rest } = t
    const list = conds.map((c) => [c.f, c.op, c.op === 'is known' ? '' : c.v.trim()])
    const same = JSON.stringify(list) === JSON.stringify(tag.conds ?? SEED_CONDS[tag.id])
    onSave({ ...rest, label: t.label.trim(), conds: fixed ? undefined : list, rule: fixed || same ? tag.rule : ruleText(list, t.match),
      section: mode === 'own' ? 'Own section' : mode === 'hidden' ? 'Hidden' : `Grouped under ${under}` })
  }
  return (
    <Drawer open onClose={onClose} title={isNew ? 'New identity tag' : 'Edit tag'}
      footer={<>
        {!isNew && tag.custom && <Button variant="danger" onClick={() => onDelete(tag)} style={{ marginRight: 'auto' }}>Delete tag</Button>}
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!complete} onClick={save}>{isNew ? 'Create tag' : 'Save tag'}</Button>
      </>}>
      <div className="stack settings-gap18">
        <div className="row"><span className="muted small">Preview</span><TagChip t={{ ...t, label: t.label || 'New tag' }} />{!isNew && !tag.custom && <Chip>Default tag</Chip>}</div>
        <Field label="Name"><Input value={t.label} onChange={(e) => set({ label: e.target.value })} placeholder="e.g. Partner" autoFocus={isNew} /></Field>
        <div className="grid g2">
          <Field label="Color"><Select value={TONES.find((x) => x.id === t.tone)?.label} onChange={(e) => set({ tone: TONES.find((x) => x.label === e.target.value).id })} options={TONES.map((x) => x.label)} /></Field>
          <Field label="Icon">
            <div className="row wrap settings-kws">
              {Object.entries(ICONS).map(([k, Ic]) => (
                <Button key={k} size="sm" iconOnly icon={Ic} variant={t.icon === k ? undefined : 'ghost'} aria-label={k} aria-pressed={t.icon === k} onClick={() => set({ icon: k })} style={t.icon === k ? { borderColor: 'var(--color-primary)', color: 'var(--color-primary)' } : undefined} />
              ))}
            </div>
          </Field>
        </div>

        <div className="divider" style={{ margin: 0 }} />
        {fixed ? (
          <div><b>Applied when</b><div className="muted small">{fixed}</div></div>
        ) : (
          <div className="stack sm">
            <div className="row between"><b>Auto-apply when</b><Segmented value={t.match} onChange={(v) => set({ match: v })} items={[{ id: 'all', label: 'All match' }, { id: 'any', label: 'Any matches' }]} /></div>
            <div className="muted small">From CRM fields, identify-call data, URL, source/UTM, lead score or a custom field.</div>
            {t.conds.map((c) => (
              <div key={c.id} className="settings-cond">
                <Select value={c.f} onChange={(e) => setCond(c.id, { f: e.target.value })} options={[...new Set([...FIELDS, c.f])]} aria-label="Field" />
                <Select value={c.op} onChange={(e) => setCond(c.id, { op: e.target.value })} options={OPS} aria-label="Condition" />
                <Input value={c.op === 'is known' ? '' : c.v} disabled={c.op === 'is known'} onChange={(e) => setCond(c.id, { v: e.target.value })} placeholder="Value" aria-label="Value" />
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove condition" disabled={t.conds.length === 1} onClick={() => set({ conds: t.conds.filter((x) => x.id !== c.id) })} />
              </div>
            ))}
            <div><Button size="sm" variant="ghost" icon={Plus} onClick={() => set({ conds: [...t.conds, { id: Date.now(), f: 'Country', op: 'is', v: '' }] })}>Add condition</Button></div>
            <Field label="Products"><Select value={t.scope} onChange={(e) => set({ scope: e.target.value })} options={['Each product separately', ...products.map((p) => `${p.name} only`)]} /></Field>
          </div>
        )}

        <div className="divider" style={{ margin: 0 }} />
        {tag.id === 'blocked' ? <div><b>Inbox section</b><div className="muted small">Hidden. Blocked contacts cannot start a chat.</div></div> : (
          <>
            <Field label="Inbox section" hint="Shown inside each product’s inbox.">
              <Segmented value={t.mode} onChange={(v) => set({ mode: v })} items={[{ id: 'own', label: 'Own section' }, { id: 'group', label: 'Group under another' }]} />
            </Field>
            {t.mode === 'group' && <Field label="Group under"><Select value={t.under} onChange={(e) => set({ under: e.target.value })} options={[...new Set([...others, t.under])]} /></Field>}
            <div className="grid g2">
              <Field label="Route to"><Select value={t.team} onChange={(e) => set({ team: e.target.value })} options={[...new Set([...teams, t.team])]} /></Field>
              <Field label="Specific agent"><Select value={t.agent} onChange={(e) => set({ agent: e.target.value })} options={['Anyone on shift', ...TEAM.map((m) => m.name)]} /></Field>
            </div>
            <div className="row between"><div><b style={{ fontWeight: 500 }}>Skip the queue</b><div className="muted small">These threads go to the top of the list.</div></div><Switch on={!!t.skip} onChange={(v) => set({ skip: v })} label="Skip the queue" /></div>
          </>
        )}

        <div className="divider" style={{ margin: 0 }} />
        <Field label="Sidebar fields" hint="CRM fields agents see in the contact sidebar for this tag.">
          <div className="grid g2 settings-gap8">
            {SIDEBAR.map((f) => <label key={f} className="row small"><Checkbox checked={t.sidebar.includes(f)} onChange={(on) => set({ sidebar: on ? [...t.sidebar, f] : t.sidebar.filter((x) => x !== f) })} label={f} />{f}</label>)}
          </div>
        </Field>

        <div className="stack sm">
          <b style={{ fontWeight: 500 }}>Used by</b>
          <div className="muted small">SLA policies and automations can match on this tag. They are set up in their own sections.</div>
          <div className="row wrap">
            <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate('/tickets/sla')}>Open SLA policies</Button>
            <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate('/automations/rules')}>Open automations</Button>
          </div>
        </div>
      </div>
    </Drawer>
  )
}

export function IdentityTags() {
  const d = useDraft(identityTagsStore)
  const b = useDraft(behaviorStore)
  const f = fields(b)
  const [edit, setEdit] = useState(null)
  const [filter, setFilter] = useState('all')
  const tags = d.value
  const move = (i, dir) => d.set((ts) => { const n = [...ts]; [n[i], n[i + dir]] = [n[i + dir], n[i]]; return n })
  const shown = tags.filter((t) => filter === 'all' || (filter === 'custom' ? t.custom : !t.custom))
  const save = (t) => {
    if (t.id) d.commit((ts) => ts.map((x) => (x.id === t.id ? t : x)))
    // A new tag goes just above the catch-all at the bottom; move it up to raise its priority.
    else d.commit((ts) => { const tagNew = { ...t, id: `tag-${Date.now()}`, custom: true, contacts: 0 }; const i = ts.findIndex((x) => x.id === 'visitor'); return i < 0 ? [...ts, tagNew] : [...ts.slice(0, i), tagNew, ...ts.slice(i)] })
    logAudit('Identity tags', t.id ? 'Edited tag' : 'Created tag', t.label, { after: t.rule, to: '/settings/identity-tags' })
    toast(t.id ? `${t.label} saved` : `${t.label} created. Move it up to raise its priority.`)
    setEdit(null)
  }
  const remove = (t) => {
    const at = tags.findIndex((x) => x.id === t.id)
    d.commit((ts) => ts.filter((x) => x.id !== t.id))
    setEdit(null)
    toastUndo(`Tag “${t.label}” deleted`, () => d.commit((ts) => [...ts.slice(0, at), t, ...ts.slice(at)]))
  }
  return (
    <SettingsPage title="Identity tags" subtitle="Who a contact is decides their inbox section, routing and sidebar" drafts={[d, b]}
      actions={<Button variant="primary" icon={Plus} onClick={() => setEdit({})}>New tag</Button>}>
      <Group title="Tags" desc="Highest priority first. When a contact has several tags, the top one decides the section."
        actions={<Segmented value={filter} onChange={setFilter} items={[{ id: 'all', label: 'All' }, { id: 'default', label: 'Default' }, { id: 'custom', label: 'Custom' }]} />}>
        {shown.length === 0 && <div className="settings-pad muted small">No custom tags yet. Add one with New tag.</div>}
        {shown.map((t) => {
          const i = tags.indexOf(t)
          const open = () => setEdit(t)
          return (
            <div key={t.id} className="settings-list-row clickable" role="button" aria-label={`Edit ${t.label}`} onClick={open} {...rowKeys(open)}>
              {filter === 'all' && (
                <div className="settings-prio" onClick={(e) => e.stopPropagation()}>
                  <button type="button" disabled={i === 0} aria-label={`Move ${t.label} up`} onClick={() => move(i, -1)}><ChevronUp strokeWidth={1.8} aria-hidden="true" /></button>
                  <button type="button" disabled={i === tags.length - 1} aria-label={`Move ${t.label} down`} onClick={() => move(i, 1)}><ChevronDown strokeWidth={1.8} aria-hidden="true" /></button>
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
        <Row label="Multiple tags per contact"><Switch {...f.sw('multiple')} label="Multiple tags" /></Row>
        <Row label="Agents can add and remove tags" desc="From the contact sidebar. Changes sync to the CRM."><Switch {...f.sw('manual')} label="Manual tags" /></Row>
        <Row label="Keep tags per product" desc="A contact can be a Client of Acme CRM and a Lead of Acme Pay or Acme Store."><Switch {...f.sw('perProduct')} label="Per product" /></Row>
      </Group>

      {edit && <TagDrawer key={edit.id ?? 'new'} tag={edit} all={tags} onClose={() => setEdit(null)} onDelete={remove} onSave={save} />}
    </SettingsPage>
  )
}
