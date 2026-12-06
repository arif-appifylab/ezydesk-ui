// What the Settings pages pick from: products, routing teams and identity tags.
// Products and tags are live (data/workspace stores); the static exports stay for older callers.
import { PRODUCTS, ROUTING_TEAMS } from '../../data/mock'
import { getProducts, useProducts, useIdentityTags } from '../../data/workspace'
import { createStore, useStore } from './toast'

export const STORE = PRODUCTS.find((p) => p.id === 'acme-store')
export const ALL_PRODUCTS = PRODUCTS
/** Live lookup: also finds products added in Settings › Products. */
export const productById = (id) => getProducts().find((p) => p.id === id) ?? ALL_PRODUCTS.find((p) => p.id === id)
export { useProducts }

// Routing teams are editable in Settings → Members & roles → Teams; every team picker reads this store.
export const teamsStore = createStore(ROUTING_TEAMS)
export const TEAMS = ROUTING_TEAMS.map((t) => t.name)
export function useTeamNames() {
  const [teams] = useStore(teamsStore)
  return teams.map((t) => t.name)
}
export const TAG_LABELS = ['Lead', 'Known lead', 'Trial user', 'Client', 'VIP', 'Churned', 'Inactive', 'Partner', 'Reseller']
/** Identity tag names a contact can be given (everything except Blocked), from Settings › Identity tags. */
export const useTagLabels = () => useIdentityTags().filter((t) => t.id !== 'blocked').map((t) => t.label)
