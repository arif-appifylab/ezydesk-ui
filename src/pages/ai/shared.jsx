import { useState } from 'react'
import { Bot, Copy, Check } from 'lucide-react'
import { Button } from '../../components/ui'

export function AppTile({ name, size = 32 }) {
  const ini = name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return <span className="ai-tile" style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>{ini}</span>
}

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
