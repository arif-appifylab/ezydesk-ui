// Header menu. In the inbox it lists the conversation views and product inboxes only;
// on the Requests pages it lists the request views and setup. Live visitors and Social comments are sidebar items.
import { Link } from 'react-router-dom'
import {
  ChevronDown, UserRound, UserX, UsersRound, Clock, Bell, Moon, ScanSearch, CircleCheck, Inbox, AtSign, CalendarClock,
  Ticket, TimerOff, Hourglass, FileText, Gauge, Zap,
} from 'lucide-react'
import { Menu, MenuLabel, MenuSep, cx } from '../../components/ui'

const PRODUCT_DOT = { 'acme-crm': 'crm', 'acme-pay': 'pay', 'acme-store': 'store' }

export const VIEW_GROUPS = [
  { label: 'Views', section: 'inbox', items: [
    ['all', 'All', Inbox], ['mine', 'Mine', UserRound], ['backlog', 'Backlog', ScanSearch], ['unassigned', 'Unassigned', UserX], ['team', 'Team', UsersRound],
    ['mentions', 'Mentions', AtSign], ['scheduled', 'Scheduled', CalendarClock], ['my-shift', 'My shift', Clock],
    ['following', 'Following', Bell], ['snoozed', 'Snoozed', Moon], ['resolved', 'Resolved', CircleCheck],
  ] },
  { label: 'Products', section: 'inbox', items: [['acme-crm', 'Acme CRM'], ['acme-pay', 'Acme Pay'], ['acme-store', 'Acme Store']] },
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
      {VIEW_GROUPS.filter((g) => g.section === section).map((g, gi) => (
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
