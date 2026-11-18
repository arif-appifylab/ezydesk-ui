// Translation settings (Settings › Messages and triggers) and the demo translator used by the inbox.
import { createStore } from '../pages/settings/toast'

export const LANGUAGES = ['English', 'Bengali', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Japanese', 'Arabic', 'Hindi']
// lang: what operators read. auto: translate conversations started after it was switched on.
export const translationStore = createStore({ lang: 'English', auto: false })

// Demo only: there is no translation service behind this UI. Common words are swapped for a few languages
// so "Show original" has something believable to show; everything else is passed through.
const WORDS = {
  Italian: { hi: 'ciao', hello: 'ciao', thanks: 'grazie', thank: 'grazie', you: 'te', yes: 'sì', no: 'no', and: 'e', the: 'il', is: 'è', it: 'esso', we: 'noi', will: 'sarà', for: 'per', with: 'con', today: 'oggi', tomorrow: 'domani', now: 'ora', here: 'qui', update: 'aggiornamento', date: 'data', team: 'team', your: 'tuo', our: 'nostro', this: 'questo', not: 'non', yet: 'ancora', soon: 'presto', please: 'per favore', a: 'un', i: 'io', on: 'su', in: 'in', to: 'a', of: 'di' },
  Spanish: { hi: 'hola', hello: 'hola', thanks: 'gracias', thank: 'gracias', you: 'ti', yes: 'sí', and: 'y', the: 'el', is: 'es', we: 'nosotros', for: 'para', with: 'con', today: 'hoy', tomorrow: 'mañana', now: 'ahora', here: 'aquí', your: 'tu', our: 'nuestro', this: 'esto', not: 'no', soon: 'pronto', please: 'por favor', a: 'un', i: 'yo', to: 'a', of: 'de' },
}
const PREFIX = { Japanese: '（日本語訳）', Arabic: '(ترجمة) ', Hindi: '(अनुवाद) ', Bengali: '(অনুবাদ) ' }
export function fakeTranslate(text, lang) {
  const map = WORDS[lang]
  if (!map) return `${PREFIX[lang] ?? `(${lang}) `}${text}`
  return text.replace(/[A-Za-z']+/g, (w) => {
    const hit = map[w.toLowerCase()]
    return hit ? (w[0] === w[0].toUpperCase() ? hit[0].toUpperCase() + hit.slice(1) : hit) : w
  })
}
