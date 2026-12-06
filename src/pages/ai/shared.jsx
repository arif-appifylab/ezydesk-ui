import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, Copy, Check, Sparkles, Wand, Brain, Rocket, ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '../../components/ui'
import { useAi, aiSourceLine, spendCredits, aiFeatureOn, OUT_OF_CREDITS, ADD_CREDITS_HREF, AI_SETTINGS_HREF } from '../../data/aiCredits'
import { toast } from '../settings/toast'
import { PERM_STATES } from './data'

export function AppTile({ name, size = 32 }) {
  const ini = name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return <span className="ai-tile" style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>{ini}</span>
}

export const AVATARS = [['bot', Bot], ['sparkles', Sparkles], ['wand', Wand], ['brain', Brain], ['rocket', Rocket]]
export const iconOf = (id) => (AVATARS.find(([k]) => k === id) ?? AVATARS[0])[1]

export const AgentIcon = ({ size = 22, icon: Ic = Bot }) => (
  <span className="ai-bot" style={{ width: size, height: size }}><Ic strokeWidth={1.8} aria-hidden="true" style={{ width: size * 0.6, height: size * 0.6 }} /></span>
)

export function CopyBtn({ text }) {
  const [done, setDone] = useState(false)
  return (
    <Button size="sm" icon={done ? Check : Copy} onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setDone(true); setTimeout(() => setDone(false), 1500) }}>
      {done ? 'Copied' : 'Copy'}
    </Button>
  )
}

/** "Uses your workspace AI credits · 1,860 left · AI settings" under an AI feature. */
export function AiSource({ prefix, link = true }) {
  const [ai] = useAi()
  return (
    <span className="ez-meta ai-wrap ai-source">
      <Sparkles strokeWidth={1.8} size={14} aria-hidden="true" />
      <span>{prefix ? `${prefix} · ` : ''}{aiSourceLine(ai)}</span>
      {link && <Link to={AI_SETTINGS_HREF} className="ai-link">AI settings</Link>}
    </span>
  )
}

/**
 * Run an AI action: checks the feature switch and takes credits. Returns false (with a toast) when it cannot run.
 * feature: a `byFeature` label in aiCredits ('Internal agents', 'Customer AI agent'…). switchId: an AI_FEATURES id.
 */
export function runAi(navigate, { credits = 1, feature, switchId } = {}) {
  if (switchId && !aiFeatureOn(switchId)) {
    toast('This AI feature is turned off', { label: 'AI settings', onClick: () => navigate(AI_SETTINGS_HREF) })
    return false
  }
  if (!spendCredits(credits, feature)) {
    toast(OUT_OF_CREDITS, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) })
    return false
  }
  return true
}

/** Three-state tool permission: Always allow / Needs approval / Blocked. */
export function PermSelect({ value = 'block', onChange, label, locked, noAsk }) {
  return (
    <select className="vela-input ez-kit-control ez-kit-select ai-perm" aria-label={label} value={value} disabled={locked}
      onChange={(e) => onChange(e.target.value)}>
      {PERM_STATES.filter(([id]) => !(noAsk && id === 'ask')).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
    </select>
  )
}

/** "Why did it do this": trigger, instruction and sources the agent used. */
export function Why({ why, open: initial = false }) {
  const [open, setOpen] = useState(initial)
  if (!why) return null
  const Ic = open ? ChevronDown : ChevronRight
  return (
    <div className="ai-why">
      <button type="button" className="ai-why__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Ic strokeWidth={1.8} size={16} aria-hidden="true" /> Why did it do this
      </button>
      {open && (
        <div className="ai-kv ai-why__body">
          <span>Trigger</span><span>{why.trigger}</span>
          {why.instruction && <><span>Instruction</span><span>“{why.instruction}”</span></>}
          {why.sources?.length > 0 && <><span>Sources</span><span className="stack sm">{why.sources.map((s) => <span key={s}>{s}</span>)}</span></>}
        </div>
      )}
    </div>
  )
}
