// App directory state: the catalog, per-org installs and the review queue. Module-level, so an approval in the
// review queue shows in the catalog and nothing is lost when you leave the section.
//
// The catalog is the dashboard's Integrations list (src/pages/integrations/data.js): same ids, names and categories.
// Channels, payment gateways and EzyDesk's own API / MCP entries are left out: they are managed in Channel providers,
// Payment gateways and AI & MCP. Apps that are not live yet (draft, in review, rejected) exist only here.
//
//   useApps(), useOrgInstalls(), useReviews()
//   findApp(id), appsOfOrg(orgId) -> [app]
//   saveApp(fields), createDraft(fields), removeDraft(id), restoreDraft(app)
//   setAppStatus(id, status, reason), submitForReview(id), requestScopeChange(id, scopes, note)
//   decideReview(id, 'Approved' | 'Changes requested' | 'Rejected', note)
//   uninstallForOrg(orgId, appId, reason)
import { createStore, useStore } from '../../../../pages/settings/toast'
import { APPS as DASHBOARD_APPS } from '../../../../pages/integrations/data'
import { STAFF_ME } from '../../data'
import { findOrg, logAudit, nowLabel } from '../../store'

export const TOTAL_ORGS = 128
const MANAGED_ELSEWHERE = ['Payments', 'Channels & social', 'Build your own']
export const CATEGORIES = ['Ecommerce', 'CRM', 'Communication', 'Developer', 'Calendar & email', 'Monitoring', 'Automation', 'Team', 'Files', 'Logistics']
export const SCOPES = ['inbox:read', 'inbox:write', 'contacts:read', 'contacts:write', 'deals:read', 'deals:write', 'requests:read', 'requests:write', 'orders:read', 'commerce:write', 'calendar:write', 'projects:read', 'projects:write', 'incidents:write', 'team:read', 'files:read', 'api:read', 'api:write']

// What the admin knows on top of the dashboard listing: scopes, version, who builds it, installs out of 128 orgs.
const META = {
  shopify: { scopes: ['contacts:read', 'orders:read', 'commerce:write'], version: '2.3.1', installs: 46 },
  woocommerce: { scopes: ['contacts:read', 'orders:read', 'commerce:write'], version: '1.6.0', installs: 31 },
  hubspot: { scopes: ['contacts:read', 'contacts:write', 'deals:read'], version: '1.9.4', installs: 22 },
  slack: { scopes: ['inbox:read', 'inbox:write', 'requests:write'], version: '3.0.2', installs: 71 },
  discord: { scopes: ['inbox:read', 'inbox:write'], version: '1.3.0', installs: 14 },
  github: { scopes: ['projects:read', 'projects:write'], version: '2.2.0', installs: 19 },
  trello: { scopes: ['inbox:read', 'contacts:read'], version: '1.1.2', installs: 12 },
  jira: { scopes: ['inbox:read', 'inbox:write'], version: '2.1.0', installs: 17 },
  gitlab: { scopes: ['projects:read', 'projects:write'], version: '1.0.4', installs: 6 },
  google: { scopes: ['calendar:write', 'contacts:read'], version: '2.0.5', installs: 88 },
  outlook: { scopes: ['calendar:write', 'contacts:read'], version: '1.4.1', installs: 34 },
  tracker: { scopes: ['team:read', 'projects:write'], version: '1.2.0', installs: 9 },
  sentry: { scopes: ['projects:write', 'incidents:write'], version: '1.1.0', installs: 11 },
  datadog: { scopes: ['incidents:write'], version: '1.0.2', installs: 5 },
  uptimerobot: { scopes: ['incidents:write'], version: '1.0.6', installs: 13 },
  zapier: { scopes: ['api:read', 'api:write'], version: '3.1.0', installs: 27, partner: 'Zapier' },
  make: { scopes: ['api:read', 'api:write'], version: '1.5.0', installs: 8, partner: 'Make' },
  pabbly: { scopes: ['api:read', 'api:write'], version: '1.2.1', installs: 6, partner: 'Pabbly' },
  drive: { scopes: ['files:read'], version: '1.3.3', installs: 41 },
}
const LIVE = DASHBOARD_APPS.filter((a) => !MANAGED_ELSEWHERE.includes(a.cat)).map((a) => {
  const m = META[a.id] ?? { scopes: ['api:read'], version: '1.0.0', installs: 0 }
  return { id: a.id, name: a.name, cat: a.cat, dev: m.partner ? `${m.partner} (partner)` : 'EzyDesk', partner: !!m.partner, desc: a.short, scopes: m.scopes, version: m.version, installs: m.installs, status: 'Published' }
})
// Not live yet, so not in the dashboard's Integrations page.
const PENDING = [
  { id: 'pathao', name: 'Pathao Courier', cat: 'Logistics', dev: 'Pathao Ltd. (partner)', partner: true, desc: 'Parcel tracking for Bangladeshi stores; answers "where is my order".', scopes: ['orders:read', 'contacts:read', 'requests:write'], version: '1.0.0', installs: 0, status: 'In review' },
  { id: 'steadfast', name: 'Steadfast Courier', cat: 'Logistics', dev: 'Steadfast (partner)', partner: true, desc: 'Consignment tracking.', scopes: ['orders:read'], version: '0.3.0', installs: 0, status: 'Draft' },
]

export const appsStore = createStore([...LIVE, ...PENDING])
export const useApps = () => useStore(appsStore)[0]
export const findApp = (id) => appsStore.get().find((a) => a.id === id)
const patchApp = (id, patch) => appsStore.set((all) => all.map((a) => (a.id === id ? { ...a, ...(typeof patch === 'function' ? patch(a) : patch) } : a)))
export const isLive = (a) => a.status === 'Published' || a.status === 'Unpublished'

/* ---------- installs for the organizations listed in the demo ---------- */
const liveIds = LIVE.map((a) => a.id)
export const orgInstallsStore = createStore({
  acme: DASHBOARD_APPS.filter((a) => a.connected && liveIds.includes(a.id)).map((a) => a.id),
  rossi: ['slack', 'github', 'jira', 'google'],
  kite: ['slack', 'google'],
  hoshi: ['shopify', 'slack', 'google', 'zapier'],
  northwind: ['woocommerce', 'google'],
  'daraz-mart': ['woocommerce', 'slack', 'google', 'drive', 'zapier'],
  shikho: ['slack', 'hubspot', 'google', 'outlook', 'sentry'],
  lopez: ['hubspot'],
  fjord: ['shopify'],
  carter: ['google'],
})
export const useOrgInstalls = () => useStore(orgInstallsStore)[0]
export const appsOfOrg = (orgId, installs = orgInstallsStore.get(), apps = appsStore.get()) => (installs[orgId] ?? []).map((id) => apps.find((a) => a.id === id)).filter(Boolean)

export function uninstallForOrg(orgId, appId, reason) {
  const app = findApp(appId)
  if (!app || !(orgInstallsStore.get()[orgId] ?? []).includes(appId)) return
  orgInstallsStore.set((all) => ({ ...all, [orgId]: all[orgId].filter((x) => x !== appId) }))
  patchApp(appId, (a) => ({ installs: Math.max(0, a.installs - 1) }))
  logAudit({ action: 'App uninstalled for org', org: orgId, target: app.name, reason, before: { installed: 'yes' }, after: { installed: 'no' }, detail: `Token revoked for ${findOrg(orgId)?.name ?? orgId}` })
}

/* ---------- review queue ---------- */
// kind: New app | Update | Scope change. scopesAdded / scopesRemoved are applied to the app only when approved.
export const reviewsStore = createStore([
  { id: 'r1', app: 'pathao', kind: 'New app', version: '1.0.0', submitted: '14 Nov 2026', by: 'dev@pathao.com', scopesAdded: ['orders:read', 'contacts:read', 'requests:write'], scopesRemoved: [],
    checks: [['Privacy policy and terms URLs', true], ['Support contact', true], ['OAuth redirect uses HTTPS', true], ['Test account provided', true], ['3 listing screenshots', false]],
    notes: 'Creates a request when a parcel is marked returned to sender.' },
  { id: 'r2', app: 'hubspot', kind: 'Update', version: '2.0.0', submitted: '16 Nov 2026', by: 'integrations@ezydesk.app', scopesAdded: ['deals:write'], scopesRemoved: [],
    checks: [['Changelog provided', true], ['No breaking changes for installed orgs', true], ['Security review for new scope', true], ['Tested on 3 sandbox portals', true]],
    notes: 'Adds "Create deal" from a conversation. Organizations that installed it are asked to approve the new scope.' },
])
export const useReviews = () => useStore(reviewsStore)[0]
export const pendingReviewFor = (appId, reviews = reviewsStore.get()) => reviews.find((r) => r.app === appId && !r.decision)

let seq = 2
const addReview = (r) => { seq += 1; const row = { id: `r${seq}`, submitted: nowLabel(), by: STAFF_ME.name, scopesRemoved: [], ...r }; reviewsStore.set((all) => [row, ...all]); return row }

/** A draft (or a rejected app) goes to the review queue. It is published only when a review approves it. */
export function submitForReview(id) {
  const a = findApp(id)
  if (!a || pendingReviewFor(id)) return null
  patchApp(id, { status: 'In review' })
  logAudit({ action: 'App submitted for review', target: a.name, before: { status: a.status }, after: { status: 'In review' } })
  return addReview({ app: id, kind: 'New app', version: a.version, scopesAdded: a.scopes,
    checks: [['Listing name and description', !!a.desc.trim()], ['At least one scope', a.scopes.length > 0], ['Developer contact', !!a.dev.trim()], ['Security review for requested scopes', true]],
    notes: 'Submitted from the catalog by staff.' })
}

/** Scopes of an approved app never change in place: the change waits in the review queue. */
export function requestScopeChange(id, scopes, note) {
  const a = findApp(id)
  if (!a) return null
  const scopesAdded = scopes.filter((s) => !a.scopes.includes(s))
  const scopesRemoved = a.scopes.filter((s) => !scopes.includes(s))
  if (scopesAdded.length + scopesRemoved.length === 0) return null
  logAudit({ action: 'App scope change requested', target: a.name, reason: note, before: { scopes: a.scopes.join(', ') }, after: { scopes: scopes.join(', ') } })
  return addReview({ app: id, kind: 'Scope change', version: a.version, scopesAdded, scopesRemoved,
    checks: [['Reason given', !!note.trim()], ['Security review for added scopes', scopesAdded.length === 0 ? true : !a.partner], ['Installed organizations re-approve added scopes', true]],
    notes: note })
}

export function decideReview(id, decision, note) {
  const r = reviewsStore.get().find((x) => x.id === id)
  const a = r && findApp(r.app)
  if (!r || !a || r.decision) return
  reviewsStore.set((all) => all.map((x) => (x.id === id ? { ...x, decision, note, decidedBy: STAFF_ME.name, decidedAt: nowLabel() } : x)))
  const before = { status: a.status, version: a.version, scopes: a.scopes.join(', ') }
  if (decision === 'Approved') {
    const scopes = [...a.scopes.filter((s) => !r.scopesRemoved.includes(s)), ...r.scopesAdded.filter((s) => !a.scopes.includes(s))]
    patchApp(a.id, { status: r.kind === 'New app' ? 'Published' : a.status, version: r.version, scopes })
    logAudit({ action: 'App review approved', target: `${a.name} ${r.version}`, reason: note, before, after: { status: r.kind === 'New app' ? 'Published' : a.status, version: r.version, scopes: scopes.join(', ') }, detail: r.kind })
  } else {
    if (r.kind === 'New app') patchApp(a.id, { status: decision === 'Rejected' ? 'Rejected' : 'Draft' })
    logAudit({ action: decision === 'Rejected' ? 'App review rejected' : 'App changes requested', target: `${a.name} ${r.version}`, reason: note, before, detail: r.kind })
  }
}

/* ---------- catalog ---------- */
/** Publish again or unpublish an app that already passed review. */
export function setAppStatus(id, status, reason) {
  const a = findApp(id)
  if (!a || !isLive(a) || a.status === status) return
  patchApp(id, { status })
  logAudit({ action: status === 'Published' ? 'App published' : 'App unpublished', target: a.name, reason, before: { status: a.status }, after: { status } })
}

/** Listing fields only. Scopes are saved here only while the app is still a draft. */
export function saveApp(d) {
  const a = findApp(d.id)
  if (!a) return
  const editableScopes = a.status === 'Draft' || a.status === 'Rejected'
  patchApp(d.id, { name: d.name.trim(), cat: d.cat, dev: d.dev.trim(), desc: d.desc, partner: /partner/i.test(d.dev), ...(editableScopes ? { scopes: d.scopes } : {}) })
  if (isLive(a)) logAudit({ action: 'App listing edited', target: a.name, before: { name: a.name, category: a.cat }, after: { name: d.name.trim(), category: d.cat } })
}
export function createDraft(d) {
  const app = { ...d, name: d.name.trim(), dev: d.dev.trim(), partner: /partner/i.test(d.dev), id: `app-${Date.now().toString(36)}`, status: 'Draft', installs: 0, version: '0.1.0' }
  appsStore.set((all) => [...all, app])
  return app
}
export const removeDraft = (id) => appsStore.set((all) => all.filter((a) => a.id !== id))
export const restoreDraft = (app) => appsStore.set((all) => (all.some((a) => a.id === app.id) ? all : [...all, app]))
