// Connected apps, shared by the Integrations pages and the inbox's right panel (integration sections).
import { APPS, SETTINGS } from './data'
import { createStore } from '../settings/toast'

export const appsStore = createStore(APPS)
/** Connect, reconnect or disconnect an app. Settings (Products, Channels, Imports) call these too, so both sides agree. */
export const connectApp = (id, connected) => appsStore.set((as) => as.map((a) => (a.id === id ? { ...a, connected: { by: 'Rafi Hasan', since: '17 Nov', last: 'Just now', used: [], status: 'ok', ...a.connected, ...connected, status: 'ok', issue: undefined, reauth: undefined } } : a)))
export const disconnectApp = (id) => appsStore.set((as) => as.map((a) => (a.id === id ? { ...a, connected: undefined } : a)))
export const isConnected = (id) => !!appsStore.get().find((a) => a.id === id)?.connected

// Payment link settings (Integrations › Connected › Payment links). Gateway names refer to connected Payments apps.
// amount: how agents set what the customer pays (SleekFlow): type an amount, and/or build it from the store catalog.
export const paymentLinksStore = createStore({ defaults: { 'acme-crm': 'Stripe', 'acme-pay': 'Stripe', 'acme-store': 'Stripe' }, expiry: '24 hours', approval: '$200 / ৳20,000', agents: true, ai: true, note: true, typed: true, catalog: true })

// Slack and Discord settings from their Manage drawers. Incidents and the request Slack thread read them too.
export const chatAppsStore = createStore({
  slack: {
    linked: true, // the viewer's own Slack account
    joined: [], // private channels the EzyDesk app has been invited to
    answer: { on: true, channel: '#support-live', products: ['acme-crm', 'acme-pay', 'acme-store'] },
    posts: Object.fromEntries(SETTINGS.slack.channels),
    menuCard: true, menuRequest: true, emoji: true, emojiCard: ':pushpin:', emojiRequest: ':ticket:',
    previews: true,
    incidentChannel: true, inviteResponders: true, standups: false,
  },
  discord: {
    support: true, forum: '#help', emoji: true,
    posts: Object.fromEntries(SETTINGS.discord.channels),
    incidentAlerts: true, incidentChannel: '#incidents', incidentThread: true,
  },
})
export const patchChatApp = (app, patch) => chatAppsStore.set((s) => ({ ...s, [app]: { ...s[app], ...patch } }))
