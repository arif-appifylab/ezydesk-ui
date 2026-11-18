import { useState } from 'react'
import { MessageCircle, ChevronDown, X, ShoppingCart } from 'lucide-react'
import { Avatar, cx } from '../../components/ui'
import { SaasMessenger, SaasSite, TourTip, SAAS_VISITOR } from './saas'
import { StoreMessenger, StoreSite } from './store'
import { NpsSheet, Toast, toast } from './shared'
import { SHOPPER, CART, cartTotal } from './data'
import './widget.css'

const SITES = [
  ['saas', 'Acme CRM', 'SaaS'],
  ['store', 'Acme Store', 'Ecommerce'],
]

const DEFAULTS = {
  saas: { open: true, banner: true, nps: false, tour: null, nudge: false },
  store: { open: false, banner: true, nps: false, tour: null, nudge: true },
}

export default function Page() {
  const [site, setSite] = useState('saas')
  const [s, setS] = useState(DEFAULTS.saas)
  const [entry, setEntry] = useState(null)
  const set = (patch) => setS((x) => ({ ...x, ...patch }))

  const switchSite = (id) => { setSite(id); setS(DEFAULTS[id]); setEntry(null) }
  const isStore = site === 'store'

  const banner = s.banner && (
    <SiteBanner onClose={() => set({ banner: false })}
      text={isStore ? 'Free shipping on orders over $75 until Sunday 22 Nov.' : 'Scheduled maintenance: Sat 21 Nov, 02:00–03:00 UTC. Acme CRM will be read-only.'}
      link={isStore ? 'Shop readers' : 'View status'} opened={isStore ? 'Opened the card readers collection' : 'Opened status.acme.com'} />
  )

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
          <button key={k} type="button" aria-pressed={isOn(k)} className="widget-preview-tog" onClick={() => toggle(k)}>{label}</button>
        ))}
      </div>

      <div className={cx('widget-viewport', s.open && 'is-open')}>
        {isStore
          ? <StoreSite banner={banner} />
          : <SaasSite banner={banner} tourStep={s.tour} onTour={(t) => set({ tour: t })} />}

        <div className="widget-panel" role="dialog" aria-label="Acme messenger" hidden={!s.open}>
          {isStore ? <StoreMessenger key="store" entry={entry} /> : <SaasMessenger key="saas" />}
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

        <Toast />

        <button className="widget-launcher" aria-label={s.open ? 'Close messenger' : 'Open messenger'}
          onClick={() => set({ open: !s.open, nudge: false, tour: s.tour === 1 ? null : s.tour })}>
          {s.open ? <ChevronDown size={22} strokeWidth={1.8} /> : <MessageCircle size={22} strokeWidth={1.8} />}
          {isStore && s.nudge && !s.open && <span className="widget-badge">1</span>}
        </button>
      </div>
    </div>
  )
}

function SiteBanner({ text, link, opened, onClose }) {
  return (
    <div className="widget-banner">
      <span className="widget-logo sm">A</span>
      <span className="grow small">{text} <button className="widget-banner-link" onClick={() => toast(opened)}>{link}</button></span>
      <button className="widget-icon" aria-label="Dismiss banner" onClick={onClose}><X size={16} strokeWidth={1.8} /></button>
    </div>
  )
}
