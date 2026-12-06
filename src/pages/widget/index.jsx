import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, ChevronDown, X, ShoppingCart, SlidersHorizontal, Sparkles } from 'lucide-react'
import { Avatar, Menu, Switch, cx } from '../../components/ui'
import { useAi, aiSourceLine, creditsUsable, aiFeatureOn, AI_SETTINGS_HREF, ADD_CREDITS_HREF } from '../../data/aiCredits'
import { useIncidentState, statusBanner, maintenanceBanner } from '../../data/incidents'
import { SaasMessenger, SaasSite, TourTip, SAAS_VISITOR } from './saas'
import { StoreMessenger, StoreSite } from './store'
import { NpsSheet, toast, useWidgetAi } from './shared'
import { SHOPPER, CART, cartTotal } from './data'
import './widget.css'

const SITES = [
  ['saas', 'Acme CRM', 'SaaS'],
  ['store', 'Acme Store', 'Ecommerce'],
]

// away: outside office hours (Settings › Messaging "Show off-hours message"); anon: visitor not signed in (pre-chat email);
// selfService: contact options show only after an article or a failed search (Help Scout Beacon).
const DEFAULTS = {
  saas: { open: true, banner: true, nps: false, tour: null, nudge: false, away: false, anon: false, selfService: false },
  store: { open: false, banner: true, nps: false, tour: null, nudge: true, away: false, anon: false, selfService: false },
}
const SETTINGS = [
  ['away', 'Out of office', 'Outside office hours: visitors leave a message and get a reply by email.'],
  ['anon', 'Visitor not signed in', 'Asks for an email before the chat starts.'],
  ['selfService', 'Help first', 'Contact options show after the visitor reads an article or a search finds nothing.'],
]
// The status page lives under Incidents and status › Components.
const STATUS_HREF = '#/incidents/components'

export default function Page() {
  const [site, setSite] = useState('saas')
  // Each demo site keeps its own preview state, so switching sites and back does not reset it.
  const [states, setStates] = useState(DEFAULTS)
  const [entry, setEntry] = useState(null)
  const s = states[site]
  const set = (patch) => setStates((all) => ({ ...all, [site]: { ...all[site], ...patch } }))
  const incidents = useIncidentState()
  const [ai] = useAi()
  const { outOfCredits } = useWidgetAi()
  const noCredits = outOfCredits && !(ai.source === 'own-key' && ai.ownKey) && creditsUsable(ai) < 1
  const prefs = { away: s.away, anon: s.anon, selfService: s.selfService }

  const switchSite = (id) => { setSite(id); setEntry(null) }
  const isStore = site === 'store'
  // SaaS site: an open incident first (Incidents and status), else the next planned maintenance with a banner.
  const live = statusBanner(incidents)
  const planned = !live && maintenanceBanner(incidents)
  const saasText = live ? `${live.title}: ${live.text}` : planned ? `Scheduled maintenance ${planned.when}: ${planned.text}` : null

  const banner = s.banner && (isStore
    ? <SiteBanner onClose={() => set({ banner: false })} text="Free shipping on orders over $75 until Sunday 22 Nov."
      link={<button type="button" className="widget-banner-link" onClick={() => toast('Opened the card readers collection')}>Shop readers</button>} />
    : saasText && <SiteBanner onClose={() => set({ banner: false })} text={saasText}
      link={<a className="widget-banner-link" href={STATUS_HREF} target="_blank" rel="noreferrer">View status</a>} />)

  const toggles = isStore
    ? [['banner', 'Banner'], ['nudge', 'Abandoned cart'], ['nps', 'NPS survey']]
    : [['banner', 'Banner'], ['tour', 'Product tour'], ['nps', 'NPS survey']]
  const isOn = (k) => (k === 'tour' ? s.tour !== null : s[k])
  const toggle = (k) => {
    if (k === 'tour') set(s.tour !== null ? { tour: null } : { tour: 0, open: false, nps: false })
    else if (k === 'nudge') set(s.nudge ? { nudge: false } : { nudge: true, open: false, nps: false })
    else if (k === 'nps') set(s.nps ? { nps: false } : { nps: true, open: true, tour: null, nudge: false })
    else set({ [k]: !s[k] })
  }
  const close = () => set({ open: false })

  return (
    <div className="widget-stage">
      <div className="widget-preview" aria-label="Preview controls">
        <span className="widget-preview-tag">Preview</span>
        <span className="xs muted">Demo site</span>
        <div className="ez-chip-tabs ez-chip-tabs--sm widget-preview-seg" role="radiogroup" aria-label="Demo site">
          {SITES.map(([id, name, kind]) => (
            <button key={id} type="button" role="radio" aria-checked={site === id} className="ez-chip-tab" onClick={() => switchSite(id)}>
              {name} <span className="muted">· {kind}</span>
            </button>
          ))}
        </div>
        <span className="widget-preview-sep" />
        <span className="xs muted">Show</span>
        {toggles.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={isOn(k)} className="widget-preview-tog" onClick={() => toggle(k)}
            disabled={k === 'banner' && !isStore && !saasText} title={k === 'banner' && !isStore && !saasText ? 'No incident or planned maintenance right now' : undefined}>{label}</button>
        ))}
        <Menu width={300} trigger={<button type="button" className="widget-preview-tog row" style={{ gap: 4 }}><SlidersHorizontal size={14} strokeWidth={1.8} aria-hidden="true" />Messenger settings</button>}>
          <div className="widget-settings">
            {SETTINGS.map(([k, label, hint]) => (
              <div key={k}>
                <div className="row between small"><span>{label}</span><Switch on={!!s[k]} label={label} onChange={(v) => set({ [k]: v, open: true })} /></div>
                <div className="ez-meta">{hint}</div>
              </div>
            ))}
            <div className="divider" style={{ margin: 0 }} />
            <div className="ez-meta row" style={{ gap: 4 }}><Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />{aiFeatureOn('customer', ai) ? <>AI agent answers take one credit each. <Link to={AI_SETTINGS_HREF}>{aiSourceLine(ai)}</Link></> : <>AI agent answers are off. <Link to={AI_SETTINGS_HREF}>AI settings</Link></>}</div>
          </div>
        </Menu>
        {noCredits && <span className="widget-preview-note">Out of AI credits: the AI agent hands chats to the team. <Link to={ADD_CREDITS_HREF}>Add credits</Link></span>}
      </div>

      <div className={cx('widget-viewport', s.open && 'is-open')}>
        {isStore
          ? <StoreSite banner={banner} />
          : <SaasSite banner={banner} tourStep={s.tour} onTour={(t) => set({ tour: t })} />}

        <div className="widget-panel" role="dialog" aria-label="Acme messenger" hidden={!s.open}>
          {isStore ? <StoreMessenger key="store" entry={entry} onClose={close} prefs={prefs} /> : <SaasMessenger key="saas" onClose={close} prefs={prefs} />}
          {s.nps && (
            <NpsSheet product={isStore ? 'Acme Store' : 'Acme CRM'} name={isStore ? SHOPPER.first : SAAS_VISITOR}
              onClose={() => set({ nps: false })} />
          )}
        </div>

        {isStore && s.nudge && !s.open && (
          <div className="widget-nudge" role="status">
            <button className="widget-icon widget-nudge-x" aria-label="Dismiss" onClick={() => set({ nudge: false })}><X size={14} strokeWidth={1.8} /></button>
            <button className="widget-nudge-body" onClick={() => { setEntry({ to: 'cart', n: Date.now() }); set({ nudge: false, open: true }) }}>
              <div className="row"><Avatar name="Sara Ali" size={26} presence="online" /><span className="small"><b>Sara</b> <span className="muted">from Acme Store</span></span></div>
              <p className="small">Still deciding on the Reader Mini? Happy to help with setup or anything else.</p>
              <div className="widget-nudge-cart"><ShoppingCart size={14} strokeWidth={1.8} /><span><span className="ez-mono">{CART.length}</span> items in your cart · <span className="ez-mono">${cartTotal}</span> · ships free</span></div>
            </button>
          </div>
        )}

        {!isStore && s.tour === 1 && !s.open && (
          <TourTip step={2} of={2} last className="launcher" title="Questions about plans?"
            text="Message the team from here any time. We usually reply in 3 minutes." onNext={() => set({ tour: null })} />
        )}

        <button className="widget-launcher" aria-label={s.open ? 'Close messenger' : 'Open messenger'}
          onClick={() => set({ open: !s.open, nudge: false, tour: s.tour === 1 ? null : s.tour })}>
          {s.open ? <ChevronDown size={22} strokeWidth={1.8} /> : <MessageCircle size={22} strokeWidth={1.8} />}
          {isStore && s.nudge && !s.open && <span className="widget-badge">1</span>}
        </button>
      </div>
    </div>
  )
}

function SiteBanner({ text, link, onClose }) {
  return (
    <div className="widget-banner">
      <span className="widget-logo sm">A</span>
      <span className="grow small">{text} {link}</span>
      <button className="widget-icon" aria-label="Dismiss banner" onClick={onClose}><X size={16} strokeWidth={1.8} /></button>
    </div>
  )
}
