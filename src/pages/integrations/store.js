// Connected apps, shared by the Integrations pages and the inbox's right panel (integration sections).
import { APPS } from './data'
import { createStore } from '../settings/toast'

export const appsStore = createStore(APPS)
