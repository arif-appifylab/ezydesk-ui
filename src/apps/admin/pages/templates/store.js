// Templates state: the three template libraries and the WhatsApp templates organizations submitted to Meta.
// Module-level, so edits survive switching pages and leaving the section.
//
//   LIBS                         meta per library (title, categories, labels)
//   useLibrary(key) -> items     key: automations | agents | docs
//   saveTemplate(key, item), addTemplate(key, item), duplicateTemplate(key, item), removeTemplate(key, id),
//   restoreTemplate(key, item, index), setTemplateStatus(key, id, status)
//   useWaTemplates(), flagWaTemplate(id, reason), clearWaFlag(id), pauseWaTemplate(id, reason), resumeWaTemplate(id)
//   checksFor(template) -> [{ id, label, result: 'pass' | 'warn' | 'fail', detail }]   automatic checks, run on submit
//   pipelineOf(template) -> [{ label, at, state: 'done' | 'current' | 'bad' | 'next' }]  provider steps (Twilio or Meta Cloud API)
import { createStore, useStore } from '../../../../pages/settings/toast'
import { TEMPLATES as AUTOMATION_TEMPLATES, TPL_STEPS } from '../../../../pages/automations/data'
import { STAFF_ME } from '../../data'
import { findOrg, logAudit, nowLabel } from '../../store'

/* ---------- libraries ---------- */
// Automation templates are the ones the dashboard offers in Automations (same names, categories and descriptions).
// "used" is the number of organizations (out of 128) that added the template.
const AUTOMATION_UPDATED = ['12 Nov', '3 Nov', '21 Oct', '9 Oct', '2 Oct', '28 Sep']
const automationItems = AUTOMATION_TEMPLATES.map((t, i) => {
  const s = TPL_STEPS[t.id]
  return {
    name: t.name, cat: t.cat, status: 'Published', used: Math.min(112, Math.max(4, (t.uses ? Math.round(t.uses / 28) : 6 + ((i * 17) % 60)))), updated: AUTOMATION_UPDATED[i % AUTOMATION_UPDATED.length], desc: t.desc,
    content: s ? `When: ${s[1]} (${s[0]})\nIf: ${s[2]}\nThen: ${s[4]} (${s[3]})` : `When: \nIf: \nThen: `,
  }
})

export const LIBS = {
  automations: {
    title: 'Automation templates', sub: 'Starter automations organizations can add from Automations', noun: 'automation template',
    cats: [...new Set(AUTOMATION_TEMPLATES.map((t) => t.cat))], contentLabel: 'Steps',
    items: [
      ...automationItems,
      { name: 'Trial user check-in on day 3', cat: 'CRM & email', status: 'Draft', used: 0, updated: 'Yesterday', desc: 'In-app message for trial users who have not used a key feature.', content: 'When: user attribute "signup date" is 3 days ago\nIf: plan is "trial" and event "invited teammate" not seen\nThen: send in-app message from account owner' },
    ],
  },
  agents: {
    title: 'AI agent templates', sub: 'Preset AI agents orgs can start from in AI agents → New agent', noun: 'agent template',
    cats: ['Ecommerce', 'SaaS', 'Sales', 'Localization'], contentLabel: 'Instructions and tools',
    items: [
      { name: 'Order status assistant', cat: 'Ecommerce', status: 'Published', used: 52, updated: '14 Nov', desc: 'Answers "where is my order" from Shopify or WooCommerce data.', content: 'Instructions: Look up the order by email and order number. Share status, carrier and tracking link. Never promise delivery dates the carrier has not given.\nTools: contacts.get, orders.read, conversations.reply\nApproval: not needed for replies' },
      { name: 'Returns & exchanges agent', cat: 'Ecommerce', status: 'Published', used: 29, updated: '6 Nov', desc: 'Collects return reason and photos, creates a return request.', content: 'Instructions: Check the order is within the return window. Ask for reason and photos. Create a return request with the order attached.\nTools: orders.read, requests.create\nApproval: required for refunds' },
      { name: 'SaaS onboarding guide', cat: 'SaaS', status: 'Published', used: 33, updated: '30 Oct', desc: 'Answers setup questions from the help center, hands off to a human when stuck.', content: 'Instructions: Use help center articles only. If the user asks the same thing twice, hand off.\nTools: kb.search, conversations.reply, conversations.assign' },
      { name: 'Bangla support agent', cat: 'Localization', status: 'Published', used: 18, updated: '22 Oct', desc: 'Replies in Bangla or English to match the customer.', content: 'Instructions: Reply in the language the customer used. Keep product names in English.\nTools: kb.search, conversations.reply' },
      { name: 'Pricing page lead qualifier', cat: 'Sales', status: 'Draft', used: 0, updated: 'Today', desc: 'Asks team size and use case, books a demo for qualified leads.', content: 'Instructions: Ask team size, current tool and timeline. If team size is 10 or more, offer a demo slot.\nTools: contacts.update, calendar.book' },
    ],
  },
  docs: {
    title: 'Doc & KB templates', sub: 'Starting points for Docs and Help center articles', noun: 'doc template',
    cats: ['Help center', 'Policy', 'Team docs'], contentLabel: 'Body (Markdown)',
    items: [
      { name: 'Getting started article', cat: 'Help center', status: 'Published', used: 96, updated: '1 Nov', desc: 'Intro, three setup steps, next steps.', content: '# Getting started with {{product}}\n\n## 1. Create your account\n\n## 2. Invite your team\n\n## 3. Connect your first channel\n\n## Next steps' },
      { name: 'Shipping & delivery FAQ', cat: 'Help center', status: 'Published', used: 48, updated: '28 Oct', desc: 'Delivery times, costs, tracking, international orders.', content: '# Shipping & delivery\n\n## How long does delivery take?\n\n## How do I track my order?\n\n## Do you ship internationally?' },
      { name: 'Refund policy', cat: 'Policy', status: 'Published', used: 57, updated: '15 Oct', desc: 'Eligibility, timeline and how to request a refund.', content: '# Refund policy\n\nLast updated: {{date}}\n\n## Who can request a refund\n\n## How long it takes\n\n## How to request one' },
      { name: 'Service level agreement', cat: 'Policy', status: 'Published', used: 22, updated: '4 Oct', desc: 'Response targets by priority and channel.', content: '# Support SLA\n\n| Priority | First response | Resolution |\n|---|---|---|\n| Urgent | 1 hour | 8 hours |' },
      // The Docs templates every organization starts with (same names as Docs, Templates in the dashboard).
      { name: 'SOP', cat: 'Team docs', status: 'Published', used: 74, updated: '20 Sep', desc: 'Step-by-step procedure with owner and review date.', content: '# {{title}}\n\n## Purpose\n\nWhat this procedure is for and when to use it.\n\n## Steps\n\n1. \n\n## Owner and review date' },
      { name: 'Runbook', cat: 'Team docs', status: 'Published', used: 41, updated: '20 Sep', desc: 'Checks and mitigation for one failure. Attaches to incidents.', content: '# Runbook: {{component}}\n\n> Component and severity this runbook covers.\n\n## Check\n\n## Mitigate\n\n## Escalate' },
      { name: 'Meeting notes', cat: 'Team docs', status: 'Published', used: 88, updated: '12 Sep', desc: 'Attendees, notes and action items that become tasks.', content: '# {{meeting}}\n\nAttendees:\n\n## Notes\n\n- Topic\n\n## Action items\n\n- [ ] ' },
      { name: 'Onboarding', cat: 'Team docs', status: 'Published', used: 36, updated: '12 Sep', desc: 'First-week checklist for a new team member.', content: '# Onboarding: {{name}}\n\n## Day 1\n\n- [ ] Accounts and access\n- [ ] Meet your buddy\n\n## Week 1' },
      { name: 'Spec', cat: 'Team docs', status: 'Published', used: 27, updated: '4 Sep', desc: 'Problem, proposal, scope and open questions.', content: '# {{title}}\n\n## Problem\n\nWho has it and how we know.\n\n## Proposal\n\n## Scope\n\n## Open questions' },
      { name: 'Retro', cat: 'Team docs', status: 'Published', used: 19, updated: '4 Sep', desc: 'What went well, what to improve, actions.', content: '# Retro: {{period}}\n\n| Went well | To improve |\n|---|---|\n| | |\n\n## Action items\n\n- [ ] ' },
      { name: 'Incident review', cat: 'Team docs', status: 'Published', used: 31, updated: '20 Sep', desc: 'Impact, timeline, root cause, follow-ups.', content: '# Incident review: {{incident}}\n\n> Incident ID · duration · customers affected\n\n## Timeline\n\n## Root cause\n\n## Follow-ups' },
      { name: 'Release notes', cat: 'Team docs', status: 'Draft', used: 0, updated: 'Yesterday', desc: 'New, improved, fixed.', content: '# Release {{version}}\n\n## New\n\n## Improved\n\n## Fixed' },
    ],
  },
}

const withIds = (k) => LIBS[k].items.map((x, i) => ({ ...x, id: `${k}${i}` }))
export const libsStore = createStore({ automations: withIds('automations'), agents: withIds('agents'), docs: withIds('docs') })
export const useLibrary = (key) => useStore(libsStore)[0][key] ?? []
const setLib = (key, fn) => libsStore.set((all) => ({ ...all, [key]: fn(all[key]) }))
const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

export const saveTemplate = (key, item) => setLib(key, (list) => list.map((x) => (x.id === item.id ? { ...item, updated: nowLabel() } : x)))
export function addTemplate(key, item) {
  const row = { ...item, id: newId(), used: 0, updated: nowLabel() }
  setLib(key, (list) => [row, ...list])
  return row
}
export function duplicateTemplate(key, item) {
  const row = { ...item, id: newId(), name: `${item.name} (copy)`, status: 'Draft', used: 0, updated: nowLabel() }
  setLib(key, (list) => { const i = list.findIndex((x) => x.id === item.id); return [...list.slice(0, i + 1), row, ...list.slice(i + 1)] })
  return row
}
export function removeTemplate(key, id) {
  const list = libsStore.get()[key]
  const index = list.findIndex((x) => x.id === id)
  if (index < 0) return null
  setLib(key, (l) => l.filter((x) => x.id !== id))
  return { item: list[index], index }
}
export const restoreTemplate = (key, item, index) => setLib(key, (list) => (list.some((x) => x.id === item.id) ? list : [...list.slice(0, index), item, ...list.slice(index)]))
export const setTemplateStatus = (key, id, status, updated = nowLabel()) => setLib(key, (list) => list.map((x) => (x.id === id ? { ...x, status, updated } : x)))

/* ---------- WhatsApp templates ---------- */
// Meta reviews every template (the dashboard says the same in Settings, Channels). EzyDesk does not approve them:
// staff see what organizations submitted and Meta's status, and can flag or pause a template that breaks policy.
// meta: Pending | Approved | Rejected (metaReason: Meta's rejection reason). flag / paused: set by staff.
// EzyDesk runs automatic checks (checksFor) when the org submits; they warn the org but never hold the template.
export const waStore = createStore([
  { id: 'wa1', org: 'daraz-mart', name: 'order_shipped_bn', category: 'Utility', lang: 'Bengali', via: 'Meta Cloud API', submitted: 'Today 09:20', meta: 'Pending', header: 'অর্ডার পাঠানো হয়েছে', body: 'হ্যালো {{1}}, আপনার অর্ডার #{{2}} পাঠানো হয়েছে। ট্র্যাক করতে নিচের বাটনে চাপ দিন।', footer: 'Bazar Mart', buttons: ['Track order'], samples: ['Rahim', '100482'] },
  { id: 'wa2', org: 'acme', name: 'abandoned_cart_reminder', category: 'Marketing', lang: 'English (US)', via: 'Twilio', submitted: 'Today 09:05', meta: 'Pending', header: null, body: 'You left {{1}} in your cart. Complete your order with code {{2}} for 10% off.', footer: null, buttons: [], samples: ['Canvas tote bag', 'BACK10'] },
  { id: 'wa3', org: 'hoshi', name: 'winter_sale_reminder', category: 'Utility', lang: 'English', via: 'Meta Cloud API', submitted: 'Today 08:05', meta: 'Pending', header: 'Winter sale', body: '{{1}}, our winter sale starts Friday. Get 20% off everything with code WINTER20.', footer: 'Reply STOP to opt out', buttons: ['Shop now', 'Stop promotions'], samples: ['Yuki'] },
  { id: 'wa4', org: 'shikho', name: 'class_reminder', category: 'Utility', lang: 'English', via: 'Meta Cloud API', submitted: 'Yesterday 18:40', meta: 'Approved', metaAt: 'Yesterday 18:52', header: null, body: 'Hi {{1}}, your live class "{{2}}" starts at {{3}}. Join from the Pathshala app.', footer: null, buttons: ['Open app'], samples: ['Nusrat', 'Physics: Motion', '7:00 pm'] },
  { id: 'wa5', org: 'acme', name: 'black_friday_early', category: 'Marketing', lang: 'English (US)', via: 'Twilio', submitted: '14 Nov 11:12', meta: 'Rejected', metaAt: '14 Nov 11:40', metaReason: 'Marketing message without a way to opt out', metaCode: 'INVALID_FORMAT', header: null, body: 'Black Friday starts early for you! Shop now.', footer: null, buttons: [], samples: [] },
  { id: 'wa6', org: 'lopez', name: 'limited_offer_blast', category: 'Marketing', lang: 'Spanish', via: 'Meta Cloud API', submitted: '9 Nov 16:30', meta: 'Approved', metaAt: '9 Nov 16:44', header: 'Oferta limitada', body: 'Hola {{1}}, solo hoy: asesoría gratis para tu negocio. Responde SI para reservar.', footer: 'Responde BAJA para no recibir más mensajes', buttons: ['Reservar'], samples: ['Carlos'],
    paused: { by: 'Farhan Hossain', at: '11 Nov', reason: 'Spam reports on the WhatsApp number; sent to contacts who had not opted in.' } },
])
export const useWaTemplates = () => useStore(waStore)[0]
const patchWa = (id, patch) => waStore.set((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)))
const findWa = (id) => waStore.get().find((t) => t.id === id)
const stamp = (reason) => ({ by: STAFF_ME.name, at: nowLabel(), reason })
const orgNameOf = (t) => findOrg(t.org)?.name ?? t.org

export function flagWaTemplate(id, reason) {
  const t = findWa(id)
  if (!t) return
  patchWa(id, { flag: stamp(reason) })
  logAudit({ action: 'WhatsApp template flagged', org: t.org, target: t.name, reason, detail: `Owner of ${orgNameOf(t)} emailed` })
}
export function clearWaFlag(id) {
  const t = findWa(id)
  if (!t?.flag) return null
  patchWa(id, { flag: null })
  return t.flag
}
export const restoreWaFlag = (id, flag) => patchWa(id, { flag })
export function pauseWaTemplate(id, reason) {
  const t = findWa(id)
  if (!t) return
  patchWa(id, { paused: stamp(reason) })
  logAudit({ action: 'WhatsApp template paused', org: t.org, target: t.name, reason, before: { sending: 'on' }, after: { sending: 'paused' } })
}
export function resumeWaTemplate(id) {
  const t = findWa(id)
  if (!t?.paused) return null
  patchWa(id, { paused: null })
  logAudit({ action: 'WhatsApp template resumed', org: t.org, target: t.name, before: { sending: 'paused' }, after: { sending: 'on' } })
  return t.paused
}
/** Undo of a resume: puts the earlier pause back. */
export function repauseWaTemplate(id, paused) {
  const t = findWa(id)
  if (!t) return
  patchWa(id, { paused })
  logAudit({ action: 'WhatsApp template paused', org: t.org, target: t.name, reason: paused.reason, detail: 'Resume undone' })
}

/* ---------- automatic checks and provider pipeline ---------- */
const PROMO = /\b(sale|% off|discount|code [A-Z0-9]+|coupon|offer|shop now|black friday|deal)\b/i
const OPT_OUT = /\b(stop|opt.?out|unsubscribe|baja)\b/i
/** What EzyDesk checks automatically when an organization submits a template (Meta's published template rules). */
export function checksFor(t) {
  const vars = (t.body.match(/\{\{(\d+)\}\}/g) ?? []).map((v) => Number(v.slice(2, -2)))
  const inOrder = vars.every((n, i) => n === i + 1)
  const edge = /^\s*\{\{\d+\}\}/.test(t.body) || /\{\{\d+\}\}[.!?\s]*$/.test(t.body)
  const promo = PROMO.test(`${t.header ?? ''} ${t.body} ${t.buttons.join(' ')}`)
  const optOut = OPT_OUT.test(`${t.footer ?? ''} ${t.buttons.join(' ')} ${t.body}`)
  return [
    { id: 'vars', label: 'Variables', result: !inOrder || edge ? 'fail' : 'pass',
      detail: !inOrder ? 'Numbers must run {{1}}, {{2}}, {{3}} in order' : edge ? 'A variable starts or ends the message; Meta rejects that' : vars.length ? `${vars.length} in order` : 'None' },
    { id: 'samples', label: 'Sample values', result: t.samples.length < vars.length ? 'fail' : 'pass',
      detail: t.samples.length < vars.length ? `${vars.length - t.samples.length} variable without a sample` : vars.length ? 'One for every variable' : 'Not needed' },
    { id: 'category', label: 'Category', result: t.category === 'Utility' && promo ? 'fail' : 'pass',
      detail: t.category === 'Utility' && promo ? 'Promotional wording in a Utility template; Meta moves it to Marketing or rejects it' : `Matches ${t.category}` },
    { id: 'optout', label: 'Opt-out', result: t.category === 'Marketing' && !optOut ? 'warn' : 'pass',
      detail: t.category === 'Marketing' ? (optOut ? 'Opt-out offered' : 'No opt-out text or button') : 'Not needed' },
  ]
}
export const checksFailed = (t) => checksFor(t).some((c) => c.result === 'fail')

/** The steps a template goes through at its provider. Twilio statuses: received, pending, approved, rejected. */
export function pipelineOf(t) {
  const final = t.meta === 'Approved' ? { label: 'Approved', at: t.metaAt, state: 'done' }
    : t.meta === 'Rejected' ? { label: 'Rejected', at: t.metaAt, state: 'bad' }
      : { label: 'Meta decision', at: 'Usually within 24 hours', state: 'next' }
  const pending = { label: 'Pending at Meta', at: t.submitted, state: t.meta === 'Pending' ? 'current' : 'done' }
  return t.via === 'Twilio'
    ? [{ label: 'Submitted in EzyDesk', at: t.submitted, state: 'done' }, { label: 'Received by Twilio', at: t.submitted, state: 'done' }, pending, final]
    : [{ label: 'Submitted in EzyDesk', at: t.submitted, state: 'done' }, pending, final]
}
/** Twilio's own status name for a template sent through Twilio. */
export const twilioStatus = (t) => (t.via === 'Twilio' ? { Pending: 'pending', Approved: 'approved', Rejected: 'rejected' }[t.meta] : null)
