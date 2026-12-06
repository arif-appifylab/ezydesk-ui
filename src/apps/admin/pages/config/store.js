// Platform settings state. Saved values live at module level, so they survive leaving the page; each page edits a
// local draft and writes it here on save (with an audit log entry).
//
//   usePlatformSettings() -> { general, branding, locales, defaults }
//   useSettingsForm(area) -> { v, set, dirty, changes, save(reason), reset }   area: general | branding | locales | defaults
import { useEffect, useState } from 'react'
import { createStore, useStore } from '../../../../pages/settings/toast'
import { logAudit, nowLabel } from '../../store'

export const LANGS = [
  ['English', 100, true], ['Bangla', 100, true], ['Spanish', 98, true], ['Japanese', 96, true], ['Italian', 94, true], ['Hindi', 88, true], ['German', 71, false], ['Arabic', 64, false],
]
// 54 + 41 + 33 = 128 organizations.
export const REGIONS = [
  { id: 'eu', name: 'EU (Frankfurt)', orgs: 54 }, { id: 'us', name: 'US (Virginia)', orgs: 41 }, { id: 'ap', name: 'Asia Pacific (Singapore)', orgs: 33 },
]
// [module, on for new orgs, always on]
export const MODULES = [
  ['Inbox & live chat', true, true], ['Requests', true], ['Contacts & CRM', true], ['Campaigns', false], ['Projects', true], ['Calendar & meetings', true], ['Docs', true],
  ['Team chat', true], ['Shifts', false], ['Help center', true], ['Client portal', false], ['Status page', false], ['Automations', true], ['AI agents & MCP', true], ['Integrations', true], ['Reports', true],
]

export const settingsStore = createStore({
  general: { name: 'EzyDesk', appUrl: 'https://app.ezydesk.app', support: 'support@ezydesk.app', status: 'https://status.ezydesk.app', trial: '14 days', signups: true, verify: true, maintenance: false, maintenanceSince: null, mfaOrgs: false, msg: 'EzyDesk is being upgraded for about 15 minutes. Chats keep working; please hold settings changes until we are done.' },
  branding: { logo: 'EzyDesk wordmark.svg', sender: 'EzyDesk', from: 'hello@mail.ezydesk.app', reply: 'support@ezydesk.app', company: 'EzyDesk Ltd.', address: 'Level 9, 72 Gulshan Avenue, Dhaka 1212, Bangladesh', terms: 'https://ezydesk.app/terms', privacy: 'https://ezydesk.app/privacy', poweredBy: true },
  locales: { langs: Object.fromEntries(LANGS.map(([l, , on]) => [l, on])), defLang: 'English', tz: 'Detect from browser', region: 'auto', date: 'D MMM YYYY', week: 'Monday' },
  defaults: {
    mods: Object.fromEntries(MODULES.map(([m, on]) => [m, on])),
    tags: ['Customer', 'Lead', 'VIP', 'Partner', 'Vendor'],
    shifts: [{ name: 'Morning', from: '09:00', to: '17:00', days: 'Mon to Fri' }, { name: 'Evening', from: '17:00', to: '01:00', days: 'Mon to Fri' }],
    sample: true, checklist: true,
  },
})
export const usePlatformSettings = () => useStore(settingsStore)[0]

const AREA = { general: 'General', branding: 'EzyDesk branding', locales: 'Languages & regions', defaults: 'New org defaults' }
const show = (x) => (typeof x === 'boolean' ? (x ? 'On' : 'Off') : Array.isArray(x) ? x.map((i) => (typeof i === 'string' ? i : i.name)).join(', ') || 'None'
  : x && typeof x === 'object' ? Object.entries(x).filter(([, on]) => on).map(([k]) => k).join(', ') || 'None' : String(x ?? ''))

/** Draft of one settings area. changes: [{ key, before, after }] as short text, for the confirm dialog and the audit log. */
export function useSettingsForm(area) {
  const saved = usePlatformSettings()[area]
  const [v, setV] = useState(saved)
  useEffect(() => setV(saved), [saved])
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }))
  const changes = Object.keys(v).filter((k) => JSON.stringify(v[k]) !== JSON.stringify(saved[k])).map((k) => ({ key: k, before: show(saved[k]), after: show(v[k]) }))
  const save = (reason = '', labels = {}) => {
    if (changes.length === 0) return
    const next = area === 'general' && v.maintenance !== saved.maintenance ? { ...v, maintenanceSince: v.maintenance ? nowLabel() : null } : v
    settingsStore.set((all) => ({ ...all, [area]: next }))
    const pick = (side) => Object.fromEntries(changes.map((c) => [labels[c.key] ?? c.key, c[side]]))
    logAudit({ action: 'Platform settings changed', target: AREA[area], reason, before: pick('before'), after: pick('after') })
  }
  return { v, set, dirty: changes.length > 0, changes, save, reset: () => setV(saved) }
}
