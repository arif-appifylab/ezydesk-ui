// Inbox header menu: the Conversations views live here (the sidebar only links to Conversations).
// Shown at the top of the inbox list, Live visitors, Social comments and every Requests page.
import { Link } from 'react-router-dom'
import {
  ChevronDown, UserRound, UserX, UsersRound, Clock, Bell, Moon, ScanSearch, CircleCheck, Radio, MessagesSquare,
  Ticket, TimerOff, Hourglass, FileText, Gauge, Zap,
} from 'lucide-react'
import { Menu, MenuLabel, MenuSep, cx } from '../../components/ui'

const PRODUCT_DOT = { 'acme-crm': 'crm', 'acme-pay': 'pay', 'acme-store': 'store' }

export const VIEW_GROUPS = [
  { label: 'Views', section: 'inbox', items: [
    ['mine', 'Mine', UserRound], ['unassigned', 'Unassigned', UserX], ['team', 'Team', UsersRound], ['my-shift', 'My shift', Clock],
    ['following', 'Following', Bell], ['snoozed', 'Snoozed', Moon], ['backlog', 'Backlog', ScanSearch], ['resolved', 'Resolved', CircleCheck],
  ] },
  { label: 'Products', section: 'inbox', items: [['acme-crm', 'Acme CRM'], ['acme-pay', 'Acme Pay'], ['acme-store', 'Acme Store']] },
  { label: 'Live', section: 'inbox', items: [['visitors', 'Live visitors', Radio], ['comments', 'Social comments', MessagesSquare]] },
  { label: 'Requests', section: 'tickets', items: [
    ['all-open', 'All open', Ticket], ['mine', 'My requests', UserRound], ['unassigned', 'Unassigned', UserX],
    ['sla-breached', 'SLA breached', TimerOff], ['pending', 'Pending customer', Hourglass], ['resolved', 'Resolved', CircleCheck],
  ] },
  { label: 'Request setup', section: 'tickets', items: [['forms', 'Forms', FileText], ['sla', 'SLA policies', Gauge], ['macros', 'Macros', Zap]] },
]

export const viewLabel = (section, page) => {
  for (const g of VIEW_GROUPS) {
    if (g.section !== section) continue
    const hit = g.items.find(([slug]) => slug === page)
    if (hit) return hit[1]
  }
  return section === 'tickets' ? 'Requests' : 'Conversations'
}

const ProductDot = ({ id }) => <span className={`ez-product ez-product--${PRODUCT_DOT[id]}`}><span className="ez-product__dot" /></span>

/** section: 'inbox' | 'tickets' ; page: current slug */
export default function ViewMenu({ section = 'inbox', page }) {
  const label = viewLabel(section, page)
  return (
    <Menu width={248} trigger={
      <button type="button" className="ez-view-btn" aria-label={`${label}. Switch view`}>
        {section === 'inbox' && PRODUCT_DOT[page] && <ProductDot id={page} />}
        <span className="truncate">{label}</span><ChevronDown strokeWidth={1.8} aria-hidden="true" />
      </button>
    }>
      {VIEW_GROUPS.map((g, gi) => (
        <div key={g.label} role="group" aria-label={g.label}>
          {gi > 0 && <MenuSep />}
          <MenuLabel>{g.label}</MenuLabel>
          {g.items.map(([slug, text, Icon]) => {
            const on = g.section === section && slug === page
            return (
              <Link key={slug} to={`/${g.section}/${slug}`} className={cx('ez-menu__item', 'menu-item')} aria-current={on ? 'page' : undefined}>
                {Icon ? <Icon strokeWidth={1.8} aria-hidden="true" /> : <ProductDot id={slug} />}
                <span className="grow">{text}</span>
              </Link>
            )
          })}
        </div>
      ))}
    </Menu>
  )
}
