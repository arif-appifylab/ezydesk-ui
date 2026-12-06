// Sidebar structure (DESIGN.md "Navigation"). Routes stay /:section/:page (see nav.js);
// this file only decides where each route shows up in the shell.
//
// MODULES: [{ id, label, icon, link?, to?, count?, items: [{ id, label, to, count?, pages: [{ key, to, label }], tabs? }] }]
// - A module with `link: true` (Settings) is a plain sidebar link, no dropdown.
// - Every other module is a dropdown; its `items` are the sub-pages.
// - `pages` are all routes that belong to an item. When an item has more than one page, the shell shows
//   them as page tabs above the content (unless `tabs: false`, where the page has its own navigation).
import { House, MessagesSquare, BookUser, BriefcaseBusiness, UsersRound, LifeBuoy, Workflow, Settings } from 'lucide-react'
import { findSection, findPage } from './nav'

/** One route. Label defaults to nav.js's label (already sentence case, names keep their capitals). */
const pg = (sid, slug, label) => {
  const p = findPage(findSection(sid), slug)
  return { key: `${sid}/${slug}`, to: `/${sid}/${slug}`, label: label ?? p.label }
}
/** Every route of a section, in nav.js order. */
const all = (sid) => findSection(sid).pages.flatMap((g) => g.items.map((i) => pg(sid, i.slug)))
const item = (id, label, pages, extra = {}) => ({ id, label, pages, to: pages[0].to, ...extra })

/** Unread counts. The only numbers the shell shows. */
export const UNREAD = { conversations: findSection('inbox').count ?? 0, chat: findSection('messages').count ?? 0 }

export const MODULES = [
  { id: 'home', label: 'Home', icon: House, items: [
    item('my-work', 'My work', [pg('home', 'my-work', 'My work')]),
    item('my-calendar', 'My calendar', [pg('home', 'calendar')]),
  ] },
  // Conversation views and product inboxes live in the inbox header menu; requests have their own.
  // `live: true` = the count follows the inbox as conversations are read (see pages/inbox/unread.js).
  { id: 'conversations', label: 'Conversations', icon: MessagesSquare, items: [
    item('inbox', 'Conversations', all('inbox').filter((x) => x.key !== 'inbox/visitors' && x.key !== 'inbox/comments'),
      { tabs: false, to: '/inbox/mine', count: UNREAD.conversations, live: true }),
    item('visitors', 'Live visitors', [pg('inbox', 'visitors')]),
    item('chat', 'Team chat', all('messages'), { tabs: false, to: '/messages/chat', count: UNREAD.chat }),
    item('comments', 'Social comments', [pg('inbox', 'comments')]),
    item('requests', 'Requests', all('tickets'), { tabs: false }),
  ] },
  { id: 'customers', label: 'Customers', icon: BookUser, items: [
    item('contacts', 'Contacts', [pg('crm', 'contacts'), pg('crm', 'companies'), pg('crm', 'forms'), pg('crm', 'lead-scoring')]),
    item('deals', 'Deals', [pg('crm', 'deals')]),
    item('campaigns', 'Campaigns', [pg('crm', 'campaigns'), pg('crm', 'sequences'), pg('crm', 'templates'), pg('settings', 'messaging', 'Messages and triggers')]),
  ] },
  { id: 'work', label: 'Work', icon: BriefcaseBusiness, items: [
    item('boards', 'Boards', all('projects')),
    item('calendar', 'Calendar', [pg('calendar', 'week', 'Calendar')]),
    item('bookings', 'Bookings', [pg('calendar', 'bookings'), pg('calendar', 'event-types'), pg('calendar', 'availability'), pg('calendar', 'routing')]),
    item('meetings', 'Meetings', [pg('calendar', 'recordings', 'Recordings and notes')]),
    item('docs', 'Docs', all('docs')),
  ] },
  { id: 'team', label: 'Team', icon: UsersRound, items: [
    item('people', 'People', [pg('team', 'directory'), pg('team', 'leave'), pg('team', 'onboarding'), pg('team', 'goals')]),
    item('shifts', 'Shifts', [pg('team', 'on-now'), pg('team', 'schedule'), pg('team', 'swaps'), pg('team', 'attendance')]),
    item('handover', 'Handover notes', [pg('team', 'handover', 'Handover notes')]),
    item('announcements', 'Announcements', [pg('team', 'announcements')]),
  ] },
  { id: 'selfservice', label: 'Self-service', icon: LifeBuoy, items: [
    item('kb', 'Help center', all('kb')),
    item('portal', 'Client portal', all('portal-admin')),
    item('status', 'Status page', all('incidents')),
  ] },
  { id: 'automate', label: 'Automate', icon: Workflow, items: [
    item('automations', 'Automations', all('automations')),
    item('ai', 'AI agents', [pg('ai', 'agents'), pg('ai', 'approvals'), pg('ai', 'log'), pg('ai', 'connections')]),
    item('reports', 'Reports', all('reports')),
  ] },
]

/** Bottom of the sidebar, above the user. */
export const SETTINGS = { id: 'settings', label: 'Settings', icon: Settings, link: true, to: '/settings/general', items: [
  item('settings', 'Settings', [...all('settings').map((p) => (p.key === 'settings/messaging' ? { ...p, label: 'Messages and triggers' } : p)),
    pg('integrations', 'connected', 'Integrations'), pg('integrations', 'all', 'App directory')]),
] }

/** Customer-facing previews, opened from the workspace menu ("Open as a customer"). */
export const CUSTOMER_VIEWS = [
  { key: 'widget/chat', to: '/widget/chat', label: 'Chat widget' },
  { key: 'portal/home', to: '/portal/home', label: 'Client portal' },
  { key: 'booking/demo', to: '/booking/demo', label: 'Booking page' },
  { key: 'meeting/room', to: '/meeting/room', label: 'Meeting room' },
]

export const ALL_MODULES = [...MODULES, SETTINGS]

/** Sidebar items an org can rename in Settings › Section names: [{ id, label, group, icon }]. Names are stored by `id` (data/workspace sectionNamesStore). */
export const RENAMABLE = MODULES.flatMap((m) => m.items.map((it) => ({ id: it.id, label: it.label, group: m.label, icon: m.icon })))

/**
 * The module, item and page for a route. A route can sit under two items (Messages and triggers is
 * both a Campaigns page and a Settings page); `preferItem` keeps the one you came from.
 */
export function locate(sectionId, slug, preferItem) {
  const key = `${sectionId}/${slug}`
  let hit = null
  for (const m of ALL_MODULES) for (const it of m.items) {
    const page = it.pages.find((p) => p.key === key)
    if (!page) continue
    if (it.id === preferItem) return { module: m, item: it, page }
    hit ??= { module: m, item: it, page }
  }
  return hit ?? { module: MODULES[0], item: MODULES[0].items[0], page: null }
}
