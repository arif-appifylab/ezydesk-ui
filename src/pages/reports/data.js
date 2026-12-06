// Deterministic mock series for reports. Values react to range / product / shift / channel filters.
// Period ends Tue 17 Nov 2026. Filter options come from Settings (products, shifts, channels) through
// filterOptions(); a product, shift or channel with no history yet has a share of 0, so it shows empty.
import { getProducts, getShifts } from '../../data/workspace'
import { channelsStore } from '../settings/stores'

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const RANGES = [{ id: '7d', label: 'Last 7 days' }, { id: '30d', label: 'Last 30 days' }, { id: '90d', label: 'Last 90 days' }]
// Share of conversations per product (same split as Overview → Chats by product). Unknown (new) products: 0.
const PRODUCT_SHARE = { 'All products': 1, 'Acme CRM': 0.48, 'Acme Pay': 0.3, 'Acme Store': 0.22 }
export const PRODUCT_F = new Proxy(PRODUCT_SHARE, { get: (t, k) => (k in t ? t[k] : 0) })
const SHIFT_SHARE = { 'All shifts': 1, Morning: 0.48, Evening: 0.33, Night: 0.19 }
const SHIFT_F = new Proxy(SHIFT_SHARE, { get: (t, k) => (k in t ? t[k] : 0) })
export const PRODUCT_OPTS = ['All products', 'Acme CRM', 'Acme Pay', 'Acme Store']
export const SHIFT_OPTS = ['All shifts', 'Morning', 'Evening', 'Night']
// compare: 'on' shows the change against the previous period of the same length on every KPI ('off' hides it).
export const DEFAULT_FILTERS = { range: '7d', product: 'All products', shift: 'All shifts', channel: 'All channels', store: 'All stores', compare: 'on' }

// Channels. share = of all conversations; fr / res = median seconds; target = first-response target (s).
// type = the Settings › Channels type. Every channel except email is a chat (the Chat report counts those).
export const CONVERSATIONS_PER_DAY = 227
export const CHANNELS = [
  { id: 'Website chat', type: 'web', share: 0.37, fr: 95, target: 180, res: 1380, csat: 94 },
  { id: 'Email', type: 'email', share: 0.19, fr: 7600, target: 14400, res: 30200, csat: 91 },
  { id: 'WhatsApp', type: 'whatsapp', share: 0.12, fr: 190, target: 900, res: 2400, csat: 95 },
  { id: 'Messenger', type: 'facebook', share: 0.11, fr: 230, target: 900, res: 2900, csat: 92 },
  { id: 'Instagram', type: 'instagram', share: 0.09, fr: 410, target: 900, res: 3300, csat: 90 },
  { id: 'Telegram', type: 'telegram', share: 0.04, fr: 280, target: 900, res: 2700, csat: 93 },
  { id: 'SMS', type: 'sms', share: 0.04, fr: 1020, target: 900, res: 3900, csat: 89 },
  { id: 'Viber', type: 'viber', share: 0.02, fr: 340, target: 900, res: 2600, csat: 92 },
  { id: 'Discord', type: 'discord', share: 0.02, fr: 520, target: 900, res: 3100, csat: 91 },
]
/** Channels connected in Settings › Channels, in report order. */
export const liveChannels = (list = channelsStore.get()) => CHANNELS.filter((c) => list.some((x) => x.type === c.type))

// WhatsApp numbers and how each is connected. share = of WhatsApp conversations.
export const WA_NUMBERS = [
  { num: '+1 415 555 0142', product: 'Acme Store', route: 'Twilio', share: 0.52, fr: 170, templates: 31 },
  { num: '+44 20 7946 0958', product: 'Acme Pay', route: 'Meta Cloud API', share: 0.29, fr: 210, templates: 18 },
  { num: '+1 415 555 0178', product: 'Acme CRM', route: 'Meta Cloud API', share: 0.19, fr: 220, templates: 9 },
]
export const CHANNEL_OPTS = ['All channels', ...CHANNELS.map((c) => c.id)]
export const channelShare = (f) => (f.channel === 'All channels' ? 1 : CHANNELS.find((c) => c.id === f.channel)?.share ?? 0)

/** Filter options from Settings: products (Settings › Products), shifts (Settings › Shifts), channels (Settings › Channels). */
export const filterOptions = () => ({
  products: ['All products', ...getProducts().map((p) => p.name)],
  shifts: ['All shifts', ...getShifts().filter((s) => !s.rotating).map((s) => s.name)],
  channels: ['All channels', ...liveChannels().map((c) => c.id)],
})

// Stores come from Integrations (Shopify, WooCommerce): see Ecommerce.jsx.
export const STORE_OPTS = ['All stores']
export const storeShare = () => 1

function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
function rng(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function periods(range) {
  const weekly = range === '90d'
  const n = range === '7d' ? 7 : range === '30d' ? 30 : 13
  return Array.from({ length: n }, (_, i) => {
    const back = weekly ? 7 * (n - 1 - i) : n - 1 - i
    const d = new Date(2026, 10, 17 - back)
    return {
      date: d,
      weekend: !weekly && (d.getDay() === 0 || d.getDay() === 6),
      label: range === '7d' ? `${DOW[d.getDay()]} ${d.getDate()}` : `${d.getDate()} ${MON[d.getMonth()]}`,
    }
  })
}
export const labels = (f) => periods(f.range).map((p) => p.label)

/** Count series (e.g. chats per day). base = per-day count for whole org. */
export function counts(f, key, base, { weekend = 0.55, noise = 0.18, shiftable = true, productable = true, mult = 1, salt = '' } = {}) {
  const r = rng(hash(`${key}|${f.range}|${f.product}|${f.shift}${salt}`))
  const scale = mult * (productable ? PRODUCT_F[f.product] : 1) * (shiftable ? SHIFT_F[f.shift] : 1) * (f.range === '90d' ? 6.2 : 1)
  return periods(f.range).map((p) => Math.max(0, Math.round(base * scale * (p.weekend ? weekend : 1) * (1 + (r() - 0.5) * 2 * noise))))
}

/** Rate series around a level (e.g. seconds, percent). levels: {all, Morning, Evening, Night} */
export function rates(f, key, levels, { noise = 0.08, productAdj = {}, round = 0, salt = '' } = {}) {
  const r = rng(hash(`${key}|${f.range}|${f.product}|${f.shift}${salt}`))
  const lvl = (f.shift === 'All shifts' ? levels.all : levels[f.shift]) + (productAdj[f.product] ?? 0)
  const k = 10 ** round
  return periods(f.range).map(() => Math.round(lvl * (1 + (r() - 0.5) * 2 * noise) * k) / k)
}

export const sum = (a) => a.reduce((s, v) => s + v, 0)
export const avg = (a) => sum(a) / (a.length || 1)

/** Previous-period change, seeded so it's stable per filter. lowerIsBetter flips the colour. */
export function delta(f, key, { lowerIsBetter = false, spread = 0.16, unit = '%', salt = '' } = {}) {
  if (f.compare === 'off') return {}
  const r = rng(hash(`d|${key}|${f.range}|${f.product}|${f.shift}${salt}`))
  const v = Math.round((r() - 0.38) * spread * 100)
  const good = lowerIsBetter ? v < 0 : v > 0
  return { delta: `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}${unit} vs previous`, trend: v === 0 ? undefined : good ? 'up' : 'down' }
}

export const fmtDur = (s) => {
  s = Math.round(s)
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m`
  if (s >= 60) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`
  return `${s}s`
}
export const fmtPct = (v) => `${Math.round(v)}%`
export const fmtN = (v) => Math.round(v).toLocaleString()
/** Split a total by shares so the parts add up exactly (largest remainder). */
export function split(total, shares) {
  const sumS = shares.reduce((a, b) => a + b, 0) || 1
  const raw = shares.map((x) => (total * x) / sumS)
  const out = raw.map(Math.floor)
  let left = Math.round(total) - out.reduce((a, b) => a + b, 0)
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i] += 1; left -= 1 } })
  return out
}
/** Percentages that add up to 100. */
export const pcts = (values) => split(100, values)
/** Rescale a series so it sums to `total` (keeps the shape, fixes rounding). */
export const fit = (series, total) => { const sh = series.map((v) => v || 0.0001); return split(total, sh) }

export const fmtMoney = (v) => (v >= 10000 ? `$${(v / 1000).toFixed(1)}k` : `$${Math.round(v).toLocaleString()}`)

/** Scale a fixed breakdown by the current filters (used for tables and ranked bars). */
export function scaled(f, value, { shiftable = true, productable = true, mult = 1 } = {}) {
  const days = f.range === '7d' ? 1 : f.range === '30d' ? 4.3 : 12.9
  return Math.round(mult * value * days * (productable ? PRODUCT_F[f.product] : 1) * (shiftable ? SHIFT_F[f.shift] : 1))
}
