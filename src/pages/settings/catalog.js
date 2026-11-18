// Products used across Settings: the three from mock data (Acme CRM, Acme Pay, Acme Store).
import { PRODUCTS, ROUTING_TEAMS } from '../../data/mock'
import { createStore, useStore } from './toast'

export const STORE = PRODUCTS.find((p) => p.id === 'acme-store')
export const ALL_PRODUCTS = PRODUCTS
export const productById = (id) => ALL_PRODUCTS.find((p) => p.id === id)

// Routing teams are editable in Settings → Members & roles → Teams; every team picker reads this store.
export const teamsStore = createStore(ROUTING_TEAMS)
export const TEAMS = ROUTING_TEAMS.map((t) => t.name)
export function useTeamNames() {
  const [teams] = useStore(teamsStore)
  return teams.map((t) => t.name)
}
export const TAG_LABELS = ['Lead', 'Known lead', 'Trial', 'Client', 'VIP', 'Churned', 'Inactive', 'Partner', 'Reseller']
