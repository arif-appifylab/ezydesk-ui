// Minimal SVG/CSS charts, coloured from design tokens: first series primary, second accent, neutrals for gridlines.
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(560)
  useLayoutEffect(() => {
    if (!ref.current) return undefined
    setW(Math.max(200, ref.current.clientWidth))
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

function niceMax(v) {
  if (v <= 4) return 4
  const p = 10 ** Math.floor(Math.log10(v))
  // multipliers that split cleanly into 4 gridline steps
  for (const m of [1.2, 1.6, 2, 2.4, 3, 4, 6, 8, 12]) if (m * p >= v) return m * p
  return 10 * p
}

const PAD = { l: 44, r: 10, t: 10, b: 26 }
const SERIES_FILL = ['var(--color-primary)', 'var(--color-accent)']

function Axis({ w, h, max, fmt, labels, step }) {
  const ih = h - PAD.t - PAD.b
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const gw = (w - PAD.l - PAD.r) / labels.length
  return (
    <g>
      {ticks.map((t) => {
        const y = PAD.t + ih - t * ih
        return (
          <g key={t}>
            <line x1={PAD.l} x2={w - PAD.r} y1={y} y2={y} stroke="var(--border-subtle)" />
            <text x={PAD.l - 8} y={y + 3.5} textAnchor="end" className="rep-ax">{fmt(max * t)}</text>
          </g>
        )
      })}
      <line x1={PAD.l} x2={w - PAD.r} y1={PAD.t + ih} y2={PAD.t + ih} stroke="var(--border-default)" />
      {labels.map((l, i) => (i % step === 0 ? (
        <text key={i} x={PAD.l + gw * i + gw / 2} y={h - 8} textAnchor="middle" className="rep-ax">{l}</text>
      ) : null))}
    </g>
  )
}

function Readout({ series, labels, i, fmt, hint }) {
  return (
    <div className="rep-readout">
      {i == null ? <span className="muted">{hint ?? 'Hover the chart for values'}</span> : (
        <>
          <span className="strong">{labels[i]}</span>
          {series.map((s, k) => (
            <span key={s.name} className="row rep-keyrow"><i className={`rep-key ${k ? 's2' : ''}`} />{s.name} <span className="ez-mono">{fmt(s.values[i])}</span></span>
          ))}
        </>
      )}
    </div>
  )
}

/** Bars. series: [{name, values}] (max 2: accent + grey), labels: string[] */
/** onBarClick(i): drill in to what the bars of period i count. Bars become buttons (Enter or Space opens them). */
export function BarChart({ series, labels, height = 190, fmt = (v) => Math.round(v).toLocaleString(), yLabel, refLine, below, onBarClick }) {
  const [ref, w] = useWidth()
  const [hov, setHov] = useState(null)
  const max = niceMax(Math.max(...series.flatMap((s) => s.values), refLine?.value ?? 0))
  const ih = height - PAD.t - PAD.b
  const gw = (w - PAD.l - PAD.r) / labels.length
  const k = series.length
  const bw = Math.max(2, Math.min(26, (gw * 0.72) / k))
  const step = Math.ceil(labels.length / Math.max(3, Math.floor(w / 70)))
  return (
    <div ref={ref} className="rep-chart">
      {yLabel && <div className="rep-ylabel">{yLabel}</div>}
      <svg width={w} height={height} role="img" aria-label={yLabel} onMouseLeave={() => setHov(null)}>
        <Axis w={w} h={height} max={max} fmt={fmt} labels={labels} step={step} />
        {labels.map((_, i) => (
          <g key={i} onMouseEnter={() => setHov(i)}
            {...(onBarClick ? { role: 'button', tabIndex: 0, className: 'rep-bar-btn', 'aria-label': `${labels[i]}: ${series.map((s) => `${s.name} ${fmt(s.values[i])}`).join(', ')}. Open the list`,
              onClick: () => onBarClick(i), onFocus: () => setHov(i), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onBarClick(i) } } } : {})}>
            <rect x={PAD.l + gw * i} y={PAD.t} width={gw} height={ih} fill={hov === i ? 'var(--surface-hover)' : 'transparent'} />
            {series.map((s, j) => {
              const bh = (s.values[i] / max) * ih
              const x = PAD.l + gw * i + (gw - bw * k - (k - 1) * 2) / 2 + j * (bw + 2)
              return <rect key={s.name} x={x} y={PAD.t + ih - bh} width={bw} height={Math.max(0, bh)} rx={Math.min(3, bw / 3)} fill={SERIES_FILL[j]} opacity={hov == null || hov === i ? 1 : 0.55} />
            })}
          </g>
        ))}
        {refLine && (() => {
          const y = PAD.t + ih - (refLine.value / max) * ih
          return <g><line x1={PAD.l} x2={w - PAD.r} y1={y} y2={y} stroke="var(--text-muted)" strokeDasharray="4 4" /><text x={w - PAD.r} y={y - 4} textAnchor="end" className="rep-ax">{refLine.label}</text></g>
        })()}
      </svg>
      {below}
      <Readout series={series} labels={labels} i={hov} fmt={fmt} hint={onBarClick ? 'Hover for values, click a bar to see the list' : undefined} />
    </div>
  )
}

/** Lines. series: [{name, values}] (first = accent), optional target {value,label} drawn dashed. */
export function LineChart({ series, labels, height = 190, fmt = (v) => Math.round(v).toLocaleString(), yLabel, target, min = 0 }) {
  const [ref, w] = useWidth()
  const [hov, setHov] = useState(null)
  const max = niceMax(Math.max(...series.flatMap((s) => s.values), target?.value ?? 0) - min) + min
  const ih = height - PAD.t - PAD.b
  const gw = (w - PAD.l - PAD.r) / labels.length
  const x = (i) => PAD.l + gw * i + gw / 2
  const y = (v) => PAD.t + ih - ((v - min) / (max - min)) * ih
  const step = Math.ceil(labels.length / Math.max(3, Math.floor(w / 70)))
  return (
    <div ref={ref} className="rep-chart">
      {yLabel && <div className="rep-ylabel">{yLabel}</div>}
      <svg width={w} height={height} role="img" aria-label={yLabel} onMouseLeave={() => setHov(null)}>
        <Axis w={w} h={height} max={max - min} fmt={(v) => fmt(v + min)} labels={labels} step={step} />
        {target && <g><line x1={PAD.l} x2={w - PAD.r} y1={y(target.value)} y2={y(target.value)} stroke="var(--text-muted)" strokeDasharray="4 4" /><text x={w - PAD.r} y={y(target.value) - 4} textAnchor="end" className="rep-ax">{target.label}</text></g>}
        {hov != null && <line x1={x(hov)} x2={x(hov)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--border-default)" />}
        {[...series].reverse().map((s, ri) => {
          const j = series.length - 1 - ri
          const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
          return (
            <g key={s.name}>
              <path d={d} fill="none" stroke={SERIES_FILL[j]} strokeWidth={j ? 1.5 : 2} strokeLinejoin="round" />
              {hov != null && <circle cx={x(hov)} cy={y(s.values[hov])} r={3.5} fill={SERIES_FILL[j]} stroke="var(--surface-card)" strokeWidth="1.5" />}
            </g>
          )
        })}
        {labels.map((_, i) => <rect key={i} x={PAD.l + gw * i} y={PAD.t} width={gw} height={ih} fill="transparent" onMouseEnter={() => setHov(i)} />)}
      </svg>
      <Readout series={series} labels={labels} i={hov} fmt={fmt} />
    </div>
  )
}

/** Ranked horizontal bars (CSS). rows: [{label, value, note, to}]; `to` links the label to the list it counts. */
export function HBars({ rows, fmt = (v) => Math.round(v).toLocaleString(), accentFirst = false }) {
  const max = Math.max(...rows.map((r) => r.value)) || 1
  return (
    <div className="rep-hbars">
      {rows.map((r, i) => (
        <div key={r.label} className="rep-hbar">
          <span className="rep-hbar-l truncate" title={r.label}>{r.to ? <Link to={r.to} className="rep-link">{r.label}</Link> : r.label}</span>
          <div className="rep-hbar-t"><span style={{ width: `${(r.value / max) * 100}%` }} className={accentFirst && i > 0 ? 'grey' : ''} /></div>
          <span className="rep-hbar-v ez-mono">{fmt(r.value)}{r.note && <span className="muted"> {r.note}</span>}</span>
        </div>
      ))}
    </div>
  )
}

export function Legend({ items }) {
  return (
    <div className="row xs muted rep-legend">
      {items.map((n, i) => <span key={n} className="row rep-keyrow"><i className={`rep-key ${i ? 's2' : ''}`} />{n}</span>)}
    </div>
  )
}

// Ordinal shades of the accent for share-of-total stacks (largest share = full accent).
const SHADES = [1, 0.78, 0.6, 0.46, 0.34, 0.24, 0.16]

/** 100% stacked bars per period. series: [{name, values}] ordered largest first; one highlighted (others dimmed) when `focus` is set. */
export function StackBars({ series, labels, height = 190, focus }) {
  const [ref, w] = useWidth()
  const [hov, setHov] = useState(null)
  const ih = height - PAD.t - PAD.b
  const gw = (w - PAD.l - PAD.r) / labels.length
  const bw = Math.max(3, Math.min(30, gw * 0.7))
  const step = Math.ceil(labels.length / Math.max(3, Math.floor(w / 70)))
  const totals = labels.map((_, i) => series.reduce((s, x) => s + x.values[i], 0) || 1)
  const pct = (v) => `${Math.round(v * 100)}%`
  return (
    <div ref={ref} className="rep-chart">
      <div className="rep-ylabel">Share of conversations</div>
      <svg width={w} height={height} role="img" aria-label="Channel mix" onMouseLeave={() => setHov(null)}>
        <Axis w={w} h={height} max={1} fmt={pct} labels={labels} step={step} />
        {labels.map((_, i) => {
          let acc = 0
          return (
            <g key={i} onMouseEnter={() => setHov(i)}>
              <rect x={PAD.l + gw * i} y={PAD.t} width={gw} height={ih} fill={hov === i ? 'var(--surface-hover)' : 'transparent'} />
              {series.map((s, j) => {
                const h = (s.values[i] / totals[i]) * ih
                const y = PAD.t + ih - acc - h
                acc += h
                const dim = focus && focus !== s.name
                return <rect key={s.name} x={PAD.l + gw * i + (gw - bw) / 2} y={y} width={bw} height={Math.max(0, h - 1)} fill={dim ? 'var(--border-strong)' : 'var(--color-primary)'} opacity={dim ? 0.25 : focus ? 1 : SHADES[j % SHADES.length]} />
              })}
            </g>
          )
        })}
      </svg>
      <div className="rep-readout">
        {hov == null
          ? series.map((s, j) => <span key={s.name} className="row rep-keyrow"><i className="rep-key" style={{ opacity: focus ? (focus === s.name ? 1 : 0.25) : SHADES[j % SHADES.length], background: focus && focus !== s.name ? 'var(--border-strong)' : undefined }} />{s.name}</span>)
          : <><span className="strong">{labels[hov]}</span>{series.map((s) => <span key={s.name}>{s.name} <span className="ez-mono">{pct(s.values[hov] / totals[hov])}</span></span>)}</>}
      </div>
    </div>
  )
}

/** Single horizontal split bar, e.g. sentiment. parts: [{label, value, tone}] (tone = ok | bad | undefined for neutral) */
export function SplitBar({ parts }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1
  return (
    <div>
      <div className="rep-split">
        {parts.map((p) => <span key={p.label} className={p.tone ?? ''} style={{ width: `${(p.value / total) * 100}%` }} title={`${p.label} ${Math.round((p.value / total) * 100)}%`} />)}
      </div>
      <div className="row wrap xs muted rep-legend rep-split-legend">
        {parts.map((p) => <span key={p.label} className="row rep-keyrow"><i className={`rep-key rep-key-${p.tone ?? 'neutral'}`} />{p.label} <span className="ez-mono">{Math.round((p.value / total) * 100)}%</span></span>)}
      </div>
    </div>
  )
}
