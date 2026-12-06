// Help center admin state that must survive switching between its pages (each page remounts).
import { createStore } from '../settings/toast'
import { CATEGORIES, GAPS, LANGUAGES } from './data'

export const categoriesStore = createStore(CATEGORIES)
export const gapsStore = createStore(GAPS)
export const languagesStore = createStore(LANGUAGES)
// Weekly email of gap recommendations (Help center › Gaps from chat › Weekly digest).
export const digestStore = createStore({ on: true, day: 'Monday', to: 'Article owners' })
