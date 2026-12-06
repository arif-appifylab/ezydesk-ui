import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, KeyRound, ShieldCheck } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, Table, Input, Select, Switch, Modal, Drawer, Field, Avatar, Progress, Dot, Alert, Confirm,
} from '../../components/ui'
import {
  useAi, creditsTotal, creditsLeft, creditsUsable, CREDIT_PACKS, AI_FEATURES, addCredits, setAiSource, setOwnKey, removeOwnKey, setCreditCap, setAiFeature,
} from '../../data/aiCredits'
import { MCP_URL, TOOL_GROUPS, ALL_TOOLS, accessMap, scopesOf, pendingGroups } from './data'
import { useMcp, myAiRights, ME } from './store'
import { AppTile, CopyBtn, PermSelect } from './shared'
import { toast, toastUndo } from '../settings/toast'
import { PLAN, BILLING_HREF } from '../../data/billing'

const fmt = (n) => n.toLocaleString('en-US')
const first = (name) => name.split(' ')[0]

export default function Connections() {
  const [ai] = useAi()
  const [params, setParams] = useSearchParams()
  const rights = myAiRights()
  const [buyOpen, setBuyOpen] = useState(false)
  const wantsBuy = params.get('credits') === 'add'
  useEffect(() => { if (wantsBuy && !rights.manage) toast('Only owners and admins can add AI credits') }, [wantsBuy]) // eslint-disable-line react-hooks/exhaustive-deps
  const closeBuy = () => { setBuyOpen(false); if (wantsBuy) { params.delete('credits'); setParams(params, { replace: true }) } }

  return (
    <div>
      <PageHeader title="Connections" subtitle="EzyDesk's AI runs on your workspace's AI credits, or on your own API key if you add one."
        actions={rights.manage && <Button variant="primary" icon={Plus} onClick={() => setBuyOpen(true)}>Add credits</Button>} />

      <div className="grid g21 ai-grid">
        <div className="stack">
          <CreditsPanel ai={ai} manage={rights.manage} />
          <FeaturesPanel ai={ai} manage={rights.manage} />
        </div>
        <PaidBy ai={ai} manage={rights.manage} />
      </div>

      <AiApps />

      <BuyCredits open={buyOpen || (wantsBuy && rights.manage)} ai={ai} onClose={closeBuy} />
    </div>
  )
}

/* ---------------- AI credits ---------------- */
function CreditsPanel({ ai, manage }) {
  const total = creditsTotal(ai)
  const left = creditsLeft(ai)
  const usable = creditsUsable(ai)
  const ownKey = ai.source === 'own-key' && ai.ownKey
  const [capOn, setCapOn] = useState(ai.cap != null)
  const [cap, setCap] = useState(String(ai.cap ?? total))
  const capNum = Number(String(cap).replace(/[^0-9]/g, ''))
  const capDirty = capOn !== (ai.cap != null) || (capOn && capNum !== ai.cap)
  const capError = capOn && (!capNum || capNum < ai.used) ? `Set at least ${fmt(ai.used)}, the credits used so far.` : null
  const maxFeature = Math.max(...ai.byFeature.map(([, n]) => n))

  return (
    <Panel title="AI credits" actions={<span className="ez-meta">Resets <span className="ez-mono">{ai.resetsOn}</span></span>}>
      <div className="stack">
        <div className="ai-stats">
          {[['Included this month', ai.included], ['Added', ai.added], ['Used', ai.used], ['Left', left]].map(([l, n]) => (
            <div key={l} className="ai-statcell"><span className="ez-meta">{l}</span><span className="ez-stat">{fmt(n)}</span></div>
          ))}
        </div>
        <span className="ez-meta ai-wrap">
          <span className="ez-mono">{fmt(ai.included)}</span> a month come with your {PLAN.name} plan.
          {ai.purchases.length > 0 && <> {ai.purchases.length === 1
            ? <>The <span className="ez-mono">{fmt(ai.added)}</span> added came from a credit pack bought <span className="ez-mono">{ai.purchases[0].on}</span> ({ai.purchases[0].invoice}).</>
            : <>The <span className="ez-mono">{fmt(ai.added)}</span> added came from {ai.purchases.length} credit packs.</>}</>}
          {' '}<Link to={BILLING_HREF}>Plan & billing</Link>
        </span>
        <div className="stack sm">
          <div className="row between small"><span>Used this month</span><span className="muted ez-mono">{fmt(ai.used)} of {fmt(total)}</span></div>
          <Progress value={Math.min(100, Math.round((ai.used / total) * 100))} tone={usable < 200 ? 'warn' : undefined} />
          <span className="ez-meta ai-wrap">One credit is one AI action: an answer, a draft, a summary or an agent step.{ai.cap ? <> AI stops at the cap of <span className="ez-mono">{fmt(ai.cap)}</span> credits.</> : ''}</span>
        </div>
        {ownKey && <Alert tone="info">Your {ai.ownKey.provider} key is in use, so no credits are being used. They stay here if you switch back.</Alert>}
        {!ownKey && usable < 300 && <Alert tone="warning">AI stops in <span className="ez-mono">{fmt(usable)}</span> credits{ai.cap && ai.cap - ai.used <= left ? ', at your monthly cap' : ''}.</Alert>}

        <div className="stack sm">
          <span className="ez-overline">Where credits went</span>
          {ai.byFeature.map(([f, n]) => (
            <div key={f} className="ai-usage">
              <span className="small">{f}</span>
              <Progress value={Math.round((n / maxFeature) * 100)} />
              <span className="ez-mono small ai-num">{fmt(n)}</span>
            </div>
          ))}
        </div>

        <div className="divider" style={{ margin: 0 }} />
        <div className="stack sm">
          <div className="row between small">
            <span><span className="strong">Monthly cap</span><span className="ez-meta ai-wrap"> · AI stops when this many credits are used</span></span>
            {manage ? <Switch on={capOn} label="Monthly cap" onChange={setCapOn} /> : <span className="ez-mono small">{ai.cap ? fmt(ai.cap) : 'No cap'}</span>}
          </div>
          {manage && capOn && (
            <Field error={capError}>
              <div className="row"><Input className="ai-cap" inputMode="numeric" aria-label="Cap in credits" value={cap} onChange={(e) => setCap(e.target.value)} /><span className="small muted">credits a month</span></div>
            </Field>
          )}
          {manage && capDirty && (
            <div><Button size="sm" disabled={!!capError} onClick={() => { const prev = ai.cap; setCreditCap(capOn ? capNum : null); toastUndo(capOn ? `Cap set to ${fmt(capNum)} credits` : 'Cap removed', () => { setCreditCap(prev); setCapOn(prev != null); setCap(String(prev ?? total)) }) }}>Save cap</Button></div>
          )}
        </div>
      </div>
    </Panel>
  )
}

function BuyCredits({ open, ai, onClose }) {
  const [pick, setPick] = useState(1000)
  const pack = CREDIT_PACKS.find((p) => p.credits === pick)
  const capLimits = ai.cap && ai.cap < creditsTotal(ai) + pick
  return (
    <Modal open={open} onClose={onClose} title="Add AI credits" width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { addCredits(pack.credits, pack.price); onClose(); toast(`${fmt(pack.credits)} AI credits added`) }}>Buy {fmt(pack.credits)} credits · ${pack.price}</Button></>}>
      <div className="stack">
        <p className="small muted">Added credits are used after the ones included in your plan. They are charged to the card on your EzyDesk plan.</p>
        <fieldset className="stack sm ai-packs">
          <legend className="vela-field__label">Pack</legend>
          {CREDIT_PACKS.map((p) => (
            <label key={p.credits} className="vela-check vela-check--radio ai-pack">
              <input type="radio" name="credit-pack" checked={pick === p.credits} onChange={() => setPick(p.credits)} />
              <span className="vela-check__box" />
              <span className="grow"><span className="ez-mono">{fmt(p.credits)}</span> credits</span>
              <span className="ez-mono strong">${p.price}</span>
            </label>
          ))}
        </fieldset>
        {capLimits && <Alert tone="warning">Your monthly cap is <span className="ez-mono">{fmt(ai.cap)}</span> credits. Raise it to use all of them.</Alert>}
      </div>
    </Modal>
  )
}

function FeaturesPanel({ ai, manage }) {
  return (
    <Panel title="AI features">
      <div className="stack sm">
        {AI_FEATURES.map((f) => (
          <div key={f.id} className="row between small">
            <span>{f.label}</span>
            {manage
              ? <Switch on={ai.features[f.id] !== false} label={f.label} onChange={(v) => { setAiFeature(f.id, v); toastUndo(`${f.label.split(' (')[0]} ${v ? 'turned on' : 'turned off'}`, () => setAiFeature(f.id, !v)) }} />
              : <Chip tone={ai.features[f.id] !== false ? 'ok' : undefined}>{ai.features[f.id] !== false ? 'On' : 'Off'}</Chip>}
          </div>
        ))}
        {!manage && <span className="ez-meta ai-wrap">Only owners and admins can change these.</span>}
      </div>
    </Panel>
  )
}

/* ---------------- How AI is paid for ---------------- */
const KEY_PREFIX = { Anthropic: 'sk-ant-', OpenAI: 'sk-' }

function PaidBy({ ai, manage }) {
  const [keyOpen, setKeyOpen] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)
  const pickCredits = () => {
    if (ai.source === 'credits') return
    setAiSource('credits')
    toastUndo('EzyDesk AI now uses your workspace AI credits', () => setAiSource('own-key'))
  }
  const pickKey = () => {
    if (ai.source === 'own-key') return
    if (!ai.ownKey) { setKeyOpen(true); return }
    setAiSource('own-key')
    toastUndo(`EzyDesk AI now uses your ${ai.ownKey.provider} key`, () => setAiSource('credits'))
  }
  const opt = (id, title, sub, onPick) => (
    <label className={`vela-check vela-check--radio ai-paycard${ai.source === id ? ' on' : ''}`}>
      <input type="radio" name="ai-source" checked={ai.source === id} disabled={!manage} onChange={onPick} />
      <span className="vela-check__box" />
      <span className="stack ai-tight"><span className="strong">{title}</span><span className="ez-meta ai-wrap">{sub}</span></span>
    </label>
  )
  return (
    <Panel title="How AI is paid for">
      <div className="stack">
        <fieldset className="stack sm ai-packs">
          <legend className="sr-only">How AI is paid for</legend>
          {opt('credits', 'EzyDesk AI credits (included)', `${fmt(ai.included)} credits a month with your plan. Add more any time.`, pickCredits)}
          {opt('own-key', 'Our own API key', 'Anthropic or OpenAI. Your provider bills you and no credits are used.', pickKey)}
        </fieldset>
        {ai.ownKey && (
          <div className="ai-keyrow">
            <span className="ai-keyicon"><KeyRound strokeWidth={1.8} aria-hidden="true" /></span>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="strong small">{ai.ownKey.provider}</div>
              <div className="ez-mono ai-time">{KEY_PREFIX[ai.ownKey.provider]}•••• •••• {ai.ownKey.tail}</div>
              <div className="ez-meta ai-wrap">Added by {ai.ownKey.addedBy} on <span className="ez-mono">{ai.ownKey.addedOn}</span></div>
            </div>
            {ai.source === 'own-key' ? <Chip tone="ok">In use</Chip> : <Chip>Not in use</Chip>}
          </div>
        )}
        {manage && ai.ownKey && (
          <div className="row">
            <Button size="sm" onClick={() => setKeyOpen(true)}>Replace key</Button>
            <Button size="sm" variant="ghost" className="danger" onClick={() => setRemoveOpen(true)}>Remove key</Button>
          </div>
        )}
        {!manage && <span className="ez-meta ai-wrap">Only owners and admins can change how AI is paid for.</span>}
        <span className="ez-meta ai-wrap">Either way, EzyDesk runs the AI and logs every action. Your own Claude or Codex app, below, is separate.</span>
      </div>

      <KeyDialog open={keyOpen} current={ai.ownKey} onClose={() => setKeyOpen(false)} />
      <Confirm open={removeOpen} onClose={() => setRemoveOpen(false)} title="Remove API key?" confirmLabel="Remove key" danger
        onConfirm={() => { removeOwnKey(); toast('Key removed. EzyDesk AI uses your workspace AI credits.') }}>
        The {ai.ownKey?.provider} key is deleted from EzyDesk and AI switches back to your workspace AI credits.
      </Confirm>
    </Panel>
  )
}

function KeyDialog({ open, current, onClose }) {
  const [provider, setProvider] = useState(current?.provider ?? 'Anthropic')
  const [key, setKey] = useState('')
  const [touched, setTouched] = useState(false)
  const k = key.trim()
  const error = !k ? 'Paste the key.' : !k.startsWith(KEY_PREFIX[provider]) ? `${provider} keys start with "${KEY_PREFIX[provider]}".` : k.length < 20 ? 'This key looks too short.' : null
  const close = () => { setKey(''); setTouched(false); onClose() }
  return (
    <Modal open={open} onClose={close} title={current ? 'Replace API key' : 'Add your API key'} width={480}
      footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={() => { setTouched(true); if (error) return; setOwnKey(provider, k); close(); toast(`${provider} key saved. EzyDesk AI uses it from now on.`) }}>Save key</Button></>}>
      <div className="stack">
        <Field label="Provider"><Select value={provider} onChange={(e) => setProvider(e.target.value)} options={['Anthropic', 'OpenAI']} /></Field>
        <Field label="API key" error={touched ? error : null} hint="Stored encrypted. Admins see only the last four characters.">
          <Input type="password" autoComplete="off" placeholder={`${KEY_PREFIX[provider]}…`} value={key} onChange={(e) => setKey(e.target.value)} />
        </Field>
        <p className="ez-meta ai-wrap">Saving switches EzyDesk AI to this key. You can switch back to AI credits any time.</p>
      </div>
    </Modal>
  )
}

/* ---------------- Your AI apps (MCP) ---------------- */
const APPS = {
  Claude: { steps: ['Open Claude, then Settings, then Connectors.', 'Choose Add custom connector and paste the EzyDesk MCP server URL.', 'Sign in to EzyDesk when Claude asks, then come back here.'] },
  Codex: { steps: ['Open Codex, then Settings, then MCP servers.', 'Add a server and paste the EzyDesk MCP server URL.', 'Sign in to EzyDesk when Codex asks, then come back here.'] },
}
const DEFAULT_LEVELS = { chat: 'write', tickets: 'write', projects: 'write', crm: 'write', team: 'read', docs: 'write', reports: 'read' }
const sectionsOf = (perms) => {
  const g = TOOL_GROUPS.filter((x) => x.tools.some(([t]) => perms[t] && perms[t] !== 'block'))
  if (g.length === TOOL_GROUPS.length) return 'All sections'
  if (g.length > 3) return `${g.length} of ${TOOL_GROUPS.length} sections`
  return g.map((x) => x.label).join(', ') || 'None'
}
const canOf = (perms) => {
  const kinds = new Set(ALL_TOOLS.filter((x) => perms[x.tool] && perms[x.tool] !== 'block').map((x) => x.kind))
  const ask = Object.values(perms).includes('ask')
  return [kinds.has('read') && 'Read', kinds.has('write') && 'Write', kinds.has('delete') && 'Delete'].filter(Boolean).join(' · ') + (ask ? ' · some need approval' : '')
}

function AiApps() {
  const [{ access, apps }, setMcp] = useMcp()
  const rights = myAiRights()
  const [connect, setConnect] = useState(null)
  const [disconnect, setDisconnect] = useState(null)
  const [revoke, setRevoke] = useState(null)
  const [edit, setEdit] = useState(null) // row or 'new'
  const [consent, setConsent] = useState(null) // row
  const [token, setToken] = useState(null)
  const toolCount = TOOL_GROUPS.reduce((n, g) => n + g.tools.length, 0)
  const mine = (n) => access.find((a) => a.who === ME && a.client === n)

  const doDisconnect = (n) => {
    const row = mine(n)
    setMcp((m) => ({ apps: { ...m.apps, [n]: false }, access: m.access.filter((a) => a !== row) }))
    toast(`${n} disconnected. Its access was revoked.`)
  }

  return (
    <section className="ai-section">
      <div className="ai-section__head">
        <h2 className="ez-section-title">Your AI apps</h2>
        <p className="small muted">Optional. Connect your own Claude or Codex app to work in EzyDesk from that app, on your own subscription. It does not power EzyDesk's screens, and it uses no AI credits.</p>
      </div>
      <div className="grid g21 ai-grid">
        <div className="stack">
          <Panel title="Your apps" pad={false}>
            {Object.keys(APPS).map((n) => {
              const row = mine(n)
              return (
                <div key={n} className="list-item">
                  <AppTile name={n} />
                  <div className="li-main">
                    <div className="li-title">{n}</div>
                    <div className="li-sub">{apps[n] && row ? `Connected as ${ME} · last used ${row.last}` : `Work in EzyDesk from your own ${n} app`}</div>
                  </div>
                  {apps[n]
                    ? <><Chip tone="ok">Connected</Chip><Button size="sm" variant="ghost" onClick={() => setDisconnect(n)}>Disconnect</Button></>
                    : <Button size="sm" onClick={() => setConnect(n)}>Connect</Button>}
                </div>
              )
            })}
            <div className="list-item small muted">Also works with ChatGPT, Cursor and other MCP clients. Each person acts with their own EzyDesk permissions, and every change is in the action log.</div>
          </Panel>

          <Panel title="MCP access" pad={false} actions={<Button size="sm" icon={Plus} onClick={() => setEdit('new')}>New MCP access</Button>}>
            <Table rows={access} onRowClick={(r) => (r.who === ME || rights.manage) && setEdit(r)} columns={[
              { key: 'name', label: 'Name', render: (r) => (
                <div className="row"><Avatar name={r.who} size={24} /><div style={{ minWidth: 0 }}><div className="ez-row-title">{r.name}</div><div className="ez-meta">{r.client}</div></div></div>) },
              { key: 'sections', label: 'Sections', render: (r) => <span className="small muted">{sectionsOf(r.perms)}</span> },
              { key: 'perms', label: 'Can', render: (r) => <span className="small">{canOf(r.perms)}</span> },
              { key: 'exp', label: 'Expires', render: (r) => <span className="ez-mono ai-time">{r.expires ?? 'Never'}</span> },
              { key: 'last', label: 'Last used', render: (r) => <span className="ez-mono ai-time">{r.last}</span> },
              { key: 'x', label: '', align: 'right', render: (r) => (
                <div className="row ai-rowacts" onClick={(e) => e.stopPropagation()}>
                  {pendingGroups(r).length > 0 && (r.who === ME
                    ? <Button size="sm" onClick={() => setConsent(r)}>Review new tools</Button>
                    : <Chip tone="warn">Waiting for {first(r.who)}</Chip>)}
                  {(r.who === ME || rights.manage) && <Button size="sm" variant="ghost" className="danger" onClick={() => setRevoke(r)}>Revoke</Button>}
                </div>) },
            ]} />
            {access.length === 0 && <div className="list-item small muted">No one has MCP access.</div>}
          </Panel>
        </div>

        <Panel title="EzyDesk MCP server" actions={<Chip tone="ok"><Dot tone="ok" /> Online</Chip>}>
          <div className="stack sm">
            <span className="ez-overline">Server URL</span>
            <div className="row"><code className="ai-code grow truncate">{MCP_URL}</code><CopyBtn text={MCP_URL} /></div>
            <p className="small muted"><span className="ez-mono">{toolCount}</span> tools across <span className="ez-mono">{TOOL_GROUPS.length}</span> sections, for people's own AI apps.</p>
            <p className="small muted">{TOOL_GROUPS.map((g, i) => <span key={g.id}>{i > 0 && ' · '}{g.label} <span className="ez-mono">{g.tools.length}</span></span>)}</p>
            <p className="small muted">Meetings and Incidents tools were added on <span className="ez-mono">16 Nov</span>. Apps that ask for them need the person to approve again.</p>
          </div>
        </Panel>
      </div>

      <ConnectApp app={connect} onClose={() => setConnect(null)} onConnected={(n, perms) => {
        const row = { id: `a${Date.now()}`, name: `${first(ME)} — ${n}`, who: ME, client: n, consented: '17 Nov', expires: null, last: 'Just now', perms }
        setMcp((m) => ({ apps: { ...m.apps, [n]: true }, access: [row, ...m.access.filter((a) => !(a.who === ME && a.client === n))] }))
        setConnect(null); toast(`${n} connected. You can use EzyDesk from ${n} now.`)
      }} />

      <Confirm open={!!disconnect} onClose={() => setDisconnect(null)} title={`Disconnect ${disconnect}?`} confirmLabel="Disconnect" danger onConfirm={() => doDisconnect(disconnect)}>
        {disconnect} can no longer read or change anything in EzyDesk. You can connect it again later.
      </Confirm>
      <Confirm open={!!revoke} onClose={() => setRevoke(null)} title="Revoke access?" confirmLabel="Revoke access" danger
        onConfirm={() => { const r = revoke; setMcp((m) => ({ apps: r.who === ME && r.client in m.apps ? { ...m.apps, [r.client]: false } : m.apps, access: m.access.filter((a) => a.id !== r.id) })); toast(`Access revoked: ${r.name}`) }}>
        {revoke?.name} stops working at once. {revoke?.who === ME ? 'You' : first(revoke?.who ?? '')} will need to connect again.
      </Confirm>

      {edit && <AccessDrawer row={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSave={(row, isNew) => {
        setMcp((m) => ({ ...m, access: isNew ? [row, ...m.access] : m.access.map((a) => (a.id === row.id ? row : a)) }))
        setEdit(null)
        if (isNew) setToken({ name: row.name, value: `ezy_pat_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}` })
        else toast(`${row.name} saved`)
      }} />}

      <Modal open={!!token} onClose={() => setToken(null)} title="Copy your access token" width={480}
        footer={<Button variant="primary" onClick={() => setToken(null)}>Done</Button>}>
        {token && (
          <div className="stack">
            <p className="small">{token.name} is ready. Paste this token in your MCP client if it does not sign in with EzyDesk on its own.</p>
            <div className="row"><code className="ai-code grow truncate">{token.value}</code><CopyBtn text={token.value} /></div>
            <Alert tone="warning">You will not see this token again. Revoke the access and create a new one if you lose it.</Alert>
          </div>
        )}
      </Modal>

      <ConsentDialog row={consent} onClose={() => setConsent(null)} onApprove={(row, add) => {
        setMcp((m) => ({ ...m, access: m.access.map((a) => (a.id === row.id ? { ...a, perms: { ...a.perms, ...add }, pending: [], consented: '17 Nov' } : a)) }))
        setConsent(null); toast(`${row.client} can use the new tools`)
      }} />
    </section>
  )
}

/** Connect flow: steps, then the sign-in request EzyDesk receives from the app (OAuth consent). */
function ConnectApp({ app, onClose, onConnected }) {
  const [stage, setStage] = useState('steps') // steps | checking | waiting | consent
  const perms = useMemo(() => accessMap(DEFAULT_LEVELS), [])
  const [tries, setTries] = useState(0)
  useEffect(() => { if (app) { setStage('steps'); setTries(0) } }, [app])
  const check = () => {
    setStage('checking')
    setTimeout(() => { setStage(tries === 0 ? 'waiting' : 'consent'); setTries((t) => t + 1) }, 900)
  }
  if (!app) return null
  return (
    <Modal open onClose={onClose} title={`Connect ${app}`} width={520}
      footer={stage === 'consent'
        ? <><Button onClick={onClose}>Deny</Button><Button variant="primary" icon={ShieldCheck} onClick={() => onConnected(app, perms)}>Approve access</Button></>
        : <><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={stage === 'checking'} onClick={check}>{stage === 'checking' ? 'Checking…' : 'Check connection'}</Button></>}>
      {stage === 'consent' ? (
        <div className="stack">
          <p className="small"><span className="strong">{app}</span> is asking to use EzyDesk as <span className="strong">{ME}</span>. It can only do what your role allows.</p>
          <div className="ai-toolgroup stack sm">
            {TOOL_GROUPS.filter((g) => g.tools.some(([t]) => perms[t])).map((g) => (
              <div key={g.id} className="row between small"><span>{g.label}</span><span className="muted">{g.tools.some(([t, k]) => k !== 'read' && perms[t]) ? 'Read and write' : 'Read'}</span></div>
            ))}
          </div>
          <span className="ez-meta ai-wrap">Scopes: <span className="ez-mono">{scopesOf(perms).join(', ')}</span></span>
          <span className="ez-meta ai-wrap">Runs on your own {app} subscription. No EzyDesk AI credits are used.</span>
        </div>
      ) : (
        <div className="stack">
          <ol className="ai-steps">{APPS[app].steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <div className="row"><code className="ai-code grow truncate">{MCP_URL}</code><CopyBtn text={MCP_URL} /></div>
          {stage === 'waiting' && <Alert tone="warning">No sign-in from {app} yet. Finish step 3 in {app}, then check again.</Alert>}
          <p className="small muted">This uses your own {app} subscription, not your workspace AI credits. You can revoke it from MCP access any time.</p>
        </div>
      )}
    </Modal>
  )
}

function ConsentDialog({ row, onClose, onApprove }) {
  if (!row) return null
  const groups = pendingGroups(row)
  const add = Object.fromEntries(groups.flatMap((g) => g.tools.map(([t, k]) => [t, k === 'read' ? 'allow' : 'ask'])))
  return (
    <Modal open onClose={onClose} title={`${row.client} wants new tools`} width={480}
      footer={<><Button onClick={onClose}>Not now</Button><Button variant="primary" onClick={() => onApprove(row, add)}>Approve new tools</Button></>}>
      <div className="stack">
        <p className="small">EzyDesk added these tools after you connected on <span className="ez-mono">{row.consented}</span>. {row.client} asked to use them.</p>
        <div className="ai-toolgroup stack sm">
          {groups.map((g) => g.tools.map(([t, k]) => (
            <div key={t} className="row between small"><span className="ez-mono ai-tool">{t}</span><span className="muted">{k === 'read' ? 'Always allow' : 'Needs approval'}</span></div>
          )))}
        </div>
        <span className="ez-meta ai-wrap">Until you approve, {row.client} keeps working with the tools it already has.</span>
      </div>
    </Modal>
  )
}

const EXPIRY = { Never: null, 'In 30 days': '17 Dec', 'In 90 days': '15 Feb' }

/** New or edit MCP access: three-state permission per tool, grouped read vs write/delete. */
function AccessDrawer({ row, onClose, onSave }) {
  const isNew = !row
  const [name, setName] = useState(row?.name ?? '')
  const [client, setClient] = useState(row?.client ?? 'Claude')
  const [perms, setPerms] = useState(row?.perms ?? accessMap({ chat: 'write', tickets: 'write' }))
  const [expiry, setExpiry] = useState(row ? (Object.keys(EXPIRY).find((k) => EXPIRY[k] === row.expires) ?? 'Never') : 'In 90 days')
  const [touched, setTouched] = useState(false)
  const setTool = (t, v) => setPerms((p) => { const n = { ...p }; if (v === 'block') delete n[t]; else n[t] = v; return n })
  const setGroup = (g, level) => setPerms((p) => {
    const n = { ...p }
    g.tools.forEach(([t, k]) => { delete n[t]; if (level !== 'off' && (k === 'read' || level === 'write')) n[t] = k === 'read' ? 'allow' : (k === 'delete' ? 'ask' : 'allow') })
    return n
  })
  const levelOf = (g) => {
    const on = g.tools.filter(([t]) => perms[t])
    if (!on.length) return 'off'
    if (on.every(([, k]) => k === 'read') && g.tools.filter(([, k]) => k === 'read').length === on.length) return 'read'
    return 'custom'
  }
  const scopes = scopesOf(perms)
  const nameErr = touched && !name.trim() ? 'Give the access a name.' : null
  const save = () => {
    setTouched(true)
    if (!name.trim() || !scopes.length) return
    onSave({ ...(row ?? { id: `a${Date.now()}`, who: ME, last: 'Never', consented: '17 Nov' }), name: name.trim(), client, perms, expires: EXPIRY[expiry] }, isNew)
  }

  return (
    <Drawer open onClose={onClose} title={isNew ? 'New MCP access' : row.name}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{isNew ? 'Create access' : 'Save changes'}</Button></>}>
      <div className="stack">
        <div className="grid g2">
          <Field label="Name" error={nameErr}><Input placeholder="e.g. Rafi — Claude desktop" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="App"><Select value={client} onChange={(e) => setClient(e.target.value)} options={['Claude', 'Codex', 'ChatGPT', 'Cursor', 'Other MCP client']} /></Field>
        </div>
        <p className="ez-meta ai-wrap">Acts as {row?.who ?? ME}, never beyond that person's role. Runs on their own app's subscription.</p>
        <span className="vela-field__label">Tools</span>
        {TOOL_GROUPS.map((g) => {
          const lv = levelOf(g)
          return (
            <div key={g.id} className="ai-toolgroup stack sm">
              <div className="row between">
                <span className="strong small">{g.label}</span>
                <select className="vela-input ez-kit-control ez-kit-select ai-perm" aria-label={`${g.label} access`} value={lv}
                  onChange={(e) => e.target.value !== 'custom' && setGroup(g, e.target.value)}>
                  <option value="off">Off</option><option value="read">Read only</option><option value="write">Read and write</option>
                  {lv === 'custom' && <option value="custom">Custom</option>}
                </select>
              </div>
              {lv !== 'off' && [['Read', (k) => k === 'read'], ['Write and delete', (k) => k !== 'read']].map(([title, test]) => {
                const tools = g.tools.filter(([, k]) => test(k))
                if (!tools.length) return null
                return (
                  <div key={title} className="stack ai-tight">
                    <span className="ez-overline">{title}</span>
                    {tools.map(([t]) => (
                      <div key={t} className="row between small"><span className="ez-mono ai-tool">{t}</span><PermSelect value={perms[t] ?? 'block'} label={t} onChange={(v) => setTool(t, v)} /></div>
                    ))}
                  </div>
                )
              })}
            </div>
          )
        })}
        {touched && !scopes.length && <div className="vela-field__error">Turn on at least one tool.</div>}
        <span className="ez-meta ai-wrap">Scopes: <span className="ez-mono">{scopes.join(', ') || 'none'}</span></span>
        <Field label="Expires"><Select value={expiry} onChange={(e) => setExpiry(e.target.value)} options={Object.keys(EXPIRY)} /></Field>
      </div>
    </Drawer>
  )
}

