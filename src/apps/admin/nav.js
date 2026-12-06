// Super admin (platform owner = the EzyDesk team). Routes: #/<section>/<page>.
// Each section is a module at src/apps/admin/pages/<id>/index.jsx: default export ({ page, section }) => JSX
import {
  LayoutDashboard, Building2, UsersRound, Gauge, ToggleRight, RadioTower, CreditCard, Bot, Plug,
  LayoutTemplate, Megaphone, LifeBuoy, ShieldCheck, Activity, ShieldUser, ScrollText, Settings, Receipt,
} from 'lucide-react'

// Sidebar counts are live: Shell.jsx reads them from store.js (setNavCount).
const p = (slug, label) => ({ slug, label })

export const ADMIN_GROUPS = [
  { id: 'overview', label: 'Overview', sections: ['dashboard'] },
  { id: 'customers', label: 'Customers', sections: ['orgs', 'users', 'billing', 'limits', 'flags'] },
  { id: 'platform', label: 'Platform', sections: ['channels', 'payments', 'ai', 'apps', 'templates'] },
  { id: 'engage', label: 'Engage', sections: ['comms', 'support'] },
  { id: 'trust', label: 'Trust & ops', sections: ['security', 'health', 'staff', 'audit', 'config'] },
]

export const ADMIN_SECTIONS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, pages: [
    { group: 'Overview', items: [p('home', 'Platform overview'), p('growth', 'Growth & activity'), p('alerts', 'Alerts')] },
  ] },
  { id: 'orgs', label: 'Organizations', icon: Building2, pages: [
    { group: 'Organizations', items: [p('all', 'All organizations'), p('trials', 'In trial'), p('at-risk', 'At risk'), p('suspended', 'Suspended'), p('deletion', 'Pending deletion')] },
    { group: 'Actions', items: [p('impersonation', 'Impersonation log'), p('onboarding', 'Onboarding & setup')] },
  ] },
  { id: 'users', label: 'Users', icon: UsersRound, pages: [
    { group: 'Users', items: [p('all', 'All users'), p('sessions', 'Active sessions'), p('blocked', 'Blocked users')] },
  ] },
  { id: 'billing', label: 'Billing', icon: Receipt, pages: [
    { group: 'Billing', items: [p('subscriptions', 'Subscriptions'), p('invoices', 'Invoices'), p('recovery', 'Failed payments')] },
  ] },
  { id: 'limits', label: 'Limits & quotas', icon: Gauge, pages: [
    { group: 'Limits', items: [p('defaults', 'Plan limits'), p('overrides', 'Org overrides'), p('usage', 'Usage vs limits')] },
  ] },
  { id: 'flags', label: 'Feature flags', icon: ToggleRight, pages: [
    { group: 'Features', items: [p('flags', 'Flags & rollouts'), p('betas', 'Beta programs'), p('modules', 'Modules per org')] },
  ] },
  { id: 'channels', label: 'Channel providers', icon: RadioTower, pages: [
    { group: 'Providers', items: [p('meta', 'Meta (Facebook, Instagram, WhatsApp)'), p('messaging', 'Telegram, Viber & Twilio'), p('email', 'Email delivery'), p('widget', 'Chat widget & CDN')] },
  ] },
  { id: 'payments', label: 'Org payment gateways', icon: CreditCard, pages: [
    { group: 'Gateways', items: [p('gateways', 'Gateways'), p('links', 'Payment links activity'), p('disputes', 'Failed & disputed')] },
  ] },
  { id: 'ai', label: 'AI & MCP', icon: Bot, pages: [
    { group: 'AI & MCP', items: [p('usage', 'AI credits'), p('keys', 'Org API keys'), p('mcp', 'MCP server'), p('safety', 'Agent actions & safety')] },
  ] },
  { id: 'apps', label: 'App directory', icon: Plug, pages: [
    { group: 'Apps', items: [p('catalog', 'Catalog'), p('installs', 'Installs'), p('review', 'Review queue')] },
  ] },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate, pages: [
    { group: 'Library', items: [p('automations', 'Automation templates'), p('agents', 'AI agent templates'), p('docs', 'Doc & KB templates'), p('whatsapp', 'WhatsApp templates')] },
  ] },
  { id: 'comms', label: 'Platform announcements', icon: Megaphone, pages: [
    { group: 'Communicate', items: [p('announcements', 'Announcements to orgs'), p('changelog', 'Changelog'), p('emails', 'Emails to orgs'), p('status', 'EzyDesk status page')] },
  ] },
  { id: 'support', label: 'Org support', icon: LifeBuoy, pages: [
    { group: 'Support', items: [p('inbox', 'Support inbox'), p('feedback', 'Feature requests'), p('nps', 'NPS & feedback')] },
  ] },
  { id: 'security', label: 'Security & compliance', icon: ShieldCheck, pages: [
    { group: 'Security', items: [p('abuse', 'Abuse & spam reports'), p('data', 'Data requests'), p('access', 'IP & access rules'), p('retention', 'Data retention')] },
  ] },
  { id: 'health', label: 'System health', icon: Activity, pages: [
    { group: 'Health', items: [p('services', 'Services'), p('jobs', 'Queues & jobs'), p('webhooks', 'Webhook deliveries'), p('incidents', 'Incidents')] },
  ] },
  { id: 'staff', label: 'Staff & roles', icon: ShieldUser, pages: [
    { group: 'Staff', items: [p('members', 'Staff members'), p('roles', 'Roles & permissions'), p('approvals', 'Approvals')] },
  ] },
  { id: 'audit', label: 'Audit log', icon: ScrollText, pages: [
    { group: 'Audit', items: [p('log', 'Platform audit log')] },
  ] },
  { id: 'config', label: 'Platform settings', icon: Settings, pages: [
    { group: 'Settings', items: [p('general', 'General'), p('branding', 'EzyDesk branding'), p('locales', 'Languages & regions'), p('defaults', 'New org defaults')] },
  ] },
]

export const findAdminSection = (id) => ADMIN_SECTIONS.find((s) => s.id === id)
export const adminPages = (s) => s.pages.flatMap((g) => g.items)
export const findAdminPage = (s, slug) => adminPages(s).find((i) => i.slug === slug)
