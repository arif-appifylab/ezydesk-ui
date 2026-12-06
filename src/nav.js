// Sidebar + routing config. Every page lives at /:section/:page.
// `label` is the org's own (renamable) name; `defaultLabel` is the EzyDesk name.
import {
  House, MessageSquare, Ticket, SquareKanban, Contact, CalendarDays,
  UsersRound, FileText, MessagesSquare, BookOpen, AppWindow, TriangleAlert,
  Zap, Sparkles, Plug, ChartColumn, Settings, ShieldCheck,
  MessageCircle, PanelsTopLeft, CalendarCheck, Video,
} from 'lucide-react'

const p = (slug, label, count) => ({ slug, label, count })

export const SECTIONS = [
  // ---- Work
  { id: 'home', label: 'Home', icon: House, count: 8, pages: [
    { group: 'Home', items: [p('my-work', 'My work', 8), p('calendar', 'My calendar')] },
  ] },
  { id: 'inbox', label: 'Acme Support', defaultLabel: 'Live chat', icon: MessageSquare, count: 10, flush: true, pages: [
    { group: 'Views', items: [p('all', 'All'), p('mine', 'Mine', 8), p('backlog', 'Backlog', 5), p('unassigned', 'Unassigned', 7), p('team', 'Team'), p('mentions', 'Mentions'), p('scheduled', 'Scheduled'), p('my-shift', 'My shift'), p('following', 'Following'), p('snoozed', 'Snoozed', 2), p('resolved', 'Resolved')] },
    { group: 'Live', items: [p('visitors', 'Live visitors', 23), p('comments', 'Social comments', 5)] },
    { group: 'Products', items: [p('acme-crm', 'Acme CRM', 7), p('acme-pay', 'Acme Pay', 5), p('acme-store', 'Acme Store', 6)] },
  ] },
  { id: 'tickets', label: 'Requests', defaultLabel: 'Tickets', icon: Ticket, pages: [
    { group: 'Views', items: [p('all-open', 'All open', 42), p('mine', 'My requests', 8), p('unassigned', 'Unassigned', 9), p('sla-breached', 'SLA breached', 2), p('pending', 'Pending customer'), p('resolved', 'Resolved')] },
    { group: 'Setup', items: [p('forms', 'Forms'), p('sla', 'SLA policies'), p('macros', 'Macros')] },
  ] },
  { id: 'projects', label: 'Projects', icon: SquareKanban, pages: [
    { group: 'Boards', items: [p('boards', 'All boards')] },
    { group: 'Spaces', items: [p('web-app', 'Web App'), p('mobile-app', 'Mobile App'), p('billing-board', 'Billing board')] },
    { group: 'Views', items: [p('everything', 'Everything'), p('triage', 'Triage', 4), p('roadmap', 'Roadmap'), p('workload', 'Workload'), p('goals', 'Goals')] },
  ] },
  { id: 'crm', label: 'CRM', icon: Contact, pages: [
    { group: 'Records', items: [p('contacts', 'Contacts'), p('companies', 'Companies'), p('deals', 'Deals')] },
    { group: 'Email', items: [p('campaigns', 'Campaigns'), p('sequences', 'Sequences'), p('templates', 'Templates')] },
    { group: 'Capture', items: [p('forms', 'Forms'), p('lead-scoring', 'Lead scoring')] },
  ] },
  { id: 'calendar', label: 'Calendar and meetings', icon: CalendarDays, pages: [
    { group: 'Calendar', items: [p('week', 'Calendar'), p('bookings', 'Bookings')] },
    { group: 'Booking', items: [p('event-types', 'Event types'), p('availability', 'Availability'), p('routing', 'Routing forms')] },
    { group: 'Meetings', items: [p('recordings', 'Recordings and notes')] },
  ] },
  // ---- Team
  { id: 'team', label: 'Team and shifts', icon: UsersRound, sep: true, pages: [
    { group: 'Shifts', items: [p('on-now', "Who's on now"), p('schedule', 'Schedule'), p('swaps', 'Shift swaps', 1), p('attendance', 'Attendance'), p('handover', 'Handover notes')] },
    { group: 'People', items: [p('directory', 'Directory'), p('leave', 'Leave', 2), p('onboarding', 'Onboarding')] },
    { group: 'Team', items: [p('announcements', 'Announcements'), p('goals', 'Goals')] },
  ] },
  { id: 'docs', label: 'Team docs', icon: FileText, flush: true, pages: [
    { group: 'Spaces', items: [p('support', 'Support'), p('engineering', 'Engineering'), p('templates', 'Templates')] },
  ] },
  { id: 'messages', label: 'Messages', icon: MessagesSquare, count: 3, flush: true, pages: [
    // 'chat' is the full-screen Team chat. The older slugs stay valid so existing deep links open that room or DM.
    { group: 'Chat', items: [p('chat', 'Team chat', 3)] },
    { group: 'Channels', items: [p('support', '# support', 3), p('engineering', '# engineering'), p('night-shift', '# night-shift'), p('dm-lena', 'Lena Kraus'), p('dm-tanvir', 'Tanvir Ahmed')] },
  ] },
  // ---- Customers
  { id: 'kb', label: 'Help center', icon: BookOpen, sep: true, pages: [
    { group: 'Help center', items: [p('articles', 'Articles'), p('categories', 'Categories'), p('gaps', 'Gaps from chat', 6), p('languages', 'Languages')] },
  ] },
  { id: 'portal-admin', label: 'Client portal', icon: AppWindow, pages: [
    { group: 'Portal', items: [p('access', 'Client access'), p('visibility', 'What clients see'), p('branding', 'Branding')] },
  ] },
  { id: 'incidents', label: 'Incidents and status', icon: TriangleAlert, count: 1, pages: [
    { group: 'Incidents', items: [p('active', 'Active', 1), p('history', 'History'), p('on-call', 'On-call')] },
    { group: 'Status page', items: [p('components', 'Status page'), p('maintenance', 'Maintenance')] },
  ] },
  // ---- Automate
  { id: 'automations', label: 'Automations', icon: Zap, sep: true, pages: [
    { group: 'Automations', items: [p('rules', 'All rules'), p('templates', 'Templates'), p('runs', 'Run history'), p('failures', 'Failures', 2)] },
  ] },
  { id: 'ai', label: 'AI agents', icon: Sparkles, pages: [
    { group: 'AI agents', items: [p('connections', 'Connections'), p('agents', 'Agents'), p('approvals', 'Approval queue', 3), p('log', 'Action log')] },
  ] },
  { id: 'integrations', label: 'Integrations', icon: Plug, pages: [
    { group: 'Integrations', items: [p('connected', 'Connected'), p('all', 'All apps')] },
  ] },
  { id: 'reports', label: 'Reports', icon: ChartColumn, pages: [
    { group: 'Reports', items: [p('overview', 'Overview'), p('chat', 'Chat'), p('requests', 'Requests'), p('projects', 'Projects'), p('crm', 'CRM & email'), p('meetings', 'Meetings'), p('team', 'Team & shifts'), p('channels', 'Channels'), p('ecommerce', 'Ecommerce'), p('visitors', 'Visitors & proactive'), p('topics', 'AI topics & trends')] },
  ] },
  // ---- Admin
  { id: 'settings', label: 'Settings', icon: Settings, sep: true, pages: [
    { group: 'Workspace', items: [p('general', 'General'), p('billing', 'Plan & billing'), p('branding', 'Branding'), p('section-names', 'Section names'), p('products', 'Products'), p('identity-tags', 'Identity tags'), p('shifts', 'Shifts')] },
    { group: 'Channels', items: [p('channels', 'Channels'), p('messaging', 'Messages & triggers')] },
    { group: 'Access', items: [p('members', 'Members & roles'), p('security', 'Security')] },
    { group: 'Data', items: [p('imports', 'Imports'), p('api', 'API & webhooks'), p('audit', 'Audit log')] },
  ] },
  // ---- Customer-facing previews (open as full screens)
  { id: 'widget', label: 'Chat widget', icon: MessageCircle, sep: true, external: true, pages: [{ group: 'Preview', items: [p('chat', 'Chat')] }] },
  { id: 'portal', label: 'Client portal', icon: PanelsTopLeft, external: true, pages: [{ group: 'Preview', items: [p('home', 'Portal')] }] },
  { id: 'booking', label: 'Booking page', icon: CalendarCheck, external: true, pages: [{ group: 'Preview', items: [p('demo', 'Book a demo')] }] },
  { id: 'meeting', label: 'Meeting room', icon: Video, external: true, pages: [{ group: 'Preview', items: [p('room', 'Meeting room')] }] },
]

export const findSection = (id) => SECTIONS.find((s) => s.id === id)
export const firstPage = (s) => s.pages[0].items[0].slug
export const findPage = (s, slug) => s.pages.flatMap((g) => g.items).find((i) => i.slug === slug)
