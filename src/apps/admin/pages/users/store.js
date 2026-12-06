// Users and sessions shown in the super admin (Users pages and the Organizations member list read these).
import { createStore, useStore } from '../../../../pages/settings/toast'
import { orgById } from '../../data'

const U = (id, name, org, role, twofa, seen, extra = {}) => ({ id, name, email: `${name.split(' ')[0].toLowerCase()}@${orgById(org).domain}`, org, role, twofa, seen, status: 'active', ...extra })
const USERS0 = [
  U('u1', 'Arif Sarkar', 'acme', 'Owner', true, 'Online now', { joined: '12 Feb 2026' }),
  U('u2', 'Lena Kraus', 'acme', 'Admin', true, 'Online now'),
  U('u3', 'Tanvir Ahmed', 'acme', 'Agent', false, '20 min ago'),
  U('u4', 'Marco Rossi', 'rossi', 'Owner', true, '1 h ago'),
  U('u5', 'Giulia Conti', 'rossi', 'Agent', true, 'Today 08:55'),
  U('u6', 'Priya Mehta', 'kite', 'Owner', false, 'Online now'),
  U('u7', 'Yuki Tanaka', 'hoshi', 'Owner', true, '5 min ago'),
  U('u8', 'Kenji Mori', 'hoshi', 'Manager', true, 'Yesterday'),
  U('u9', 'Sam Patel', 'northwind', 'Owner', true, '9 days ago'),
  U('u10', 'Rakib Hasan', 'daraz-mart', 'Owner', true, 'Online now'),
  U('u11', 'Nusrat Jahan', 'daraz-mart', 'Agent', false, 'Online now'),
  U('u12', 'Imran Khan', 'daraz-mart', 'Agent', true, '3 min ago'),
  U('u13', 'Tahmina Akter', 'shikho', 'Owner', true, '40 min ago'),
  U('u14', 'Rafiq Islam', 'shikho', 'Developer', false, 'Today 10:12'),
  U('u15', 'Ana Lopez', 'lopez', 'Owner', true, '6 days ago', { status: 'blocked', blockedReason: 'Organization suspended for WhatsApp spam', blockedBy: 'Farhan Hossain', blockedOn: '11 Nov 2026' }),
  U('u16', 'Diego Reyes', 'lopez', 'Agent', false, '6 days ago', { status: 'blocked', blockedReason: 'Sent bulk messages from purchased contact lists', blockedBy: 'Farhan Hossain', blockedOn: '11 Nov 2026' }),
  U('u17', 'Ingrid Berg', 'fjord', 'Owner', true, '10 Nov'),
  U('u18', 'John Carter', 'carter', 'Owner', false, 'Today 08:40'),
  U('u19', 'Mark Hale', 'hoshi', 'Agent', false, '14 Nov', { status: 'blocked', blockedReason: '23 failed sign-ins from 4 countries in 1 hour', blockedBy: 'Automatic', blockedOn: '14 Nov 2026' }),
]
const SESSIONS0 = [
  { id: 's1', user: 'u1', device: 'Chrome on macOS', kind: 'desktop', ip: '73.162.10.4', loc: 'Austin, United States', started: 'Today 08:02', last: 'Now' },
  { id: 's2', user: 'u2', device: 'Firefox on Windows', kind: 'desktop', ip: '84.142.77.19', loc: 'Berlin, Germany', started: 'Today 07:45', last: '1 min ago' },
  { id: 's3', user: 'u2', device: 'EzyDesk for iOS', kind: 'mobile', ip: '84.142.77.19', loc: 'Berlin, Germany', started: '15 Nov', last: 'Yesterday' },
  { id: 's4', user: 'u6', device: 'Chrome on Windows', kind: 'desktop', ip: '49.36.12.201', loc: 'Bengaluru, India', started: 'Today 09:30', last: 'Now' },
  { id: 's5', user: 'u10', device: 'Edge on Windows', kind: 'desktop', ip: '103.112.55.8', loc: 'Dhaka, Bangladesh', started: 'Today 09:01', last: 'Now' },
  { id: 's6', user: 'u11', device: 'EzyDesk for Android', kind: 'mobile', ip: '103.112.55.40', loc: 'Dhaka, Bangladesh', started: 'Today 09:05', last: 'Now', flag: 'New device' },
  { id: 's7', user: 'u12', device: 'Chrome on Linux', kind: 'desktop', ip: '45.251.231.7', loc: 'Chattogram, Bangladesh', started: 'Today 08:48', last: '3 min ago' },
  { id: 's8', user: 'u7', device: 'Safari on macOS', kind: 'desktop', ip: '126.75.3.90', loc: 'Osaka, Japan', started: 'Today 10:10', last: '5 min ago' },
  { id: 's9', user: 'u3', device: 'Chrome on Windows', kind: 'desktop', ip: '185.220.101.33', loc: 'Amsterdam, Netherlands', started: 'Today 10:18', last: '20 min ago', flag: 'Unusual location' },
  { id: 's10', user: 'u13', device: 'Chrome on Android', kind: 'mobile', ip: '103.4.145.2', loc: 'Dhaka, Bangladesh', started: 'Today 10:20', last: '40 min ago' },
]

export const usersStore = createStore(USERS0)
export const sessionsStore = createStore(SESSIONS0)
export const useUsers = () => useStore(usersStore)[0]
export const useSessions = () => useStore(sessionsStore)[0]
/** Users of one organization in this demo list (Organizations shows them first in its member list). */
export const usersOfOrg = (orgId, list = usersStore.get()) => list.filter((u) => u.org === orgId)
export const patchUser = (id, p) => usersStore.set((list) => list.map((u) => (u.id === id ? { ...u, ...p } : u)))
export const dropSessions = (pred) => { const n = sessionsStore.get().filter(pred).length; sessionsStore.set((list) => list.filter((s) => !pred(s))); return n }

