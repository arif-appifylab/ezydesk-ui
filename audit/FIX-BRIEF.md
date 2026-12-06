# Audit fixes: shared brief for every area agent

You are one of seven agents fixing audit findings in the EzyDesk UI prototype at the same time, in the same folder. Nobody is available to answer questions: make sensible decisions and list them in your final report.

EzyDesk is a clickable dummy UI: Vite + React 19, mock data, local state, no backend, no tests. Three apps: dashboard (`index.html`, `src/pages/`), client portal (`portal.html`, `src/apps/portal/`), super admin (`admin.html`, `src/apps/admin/`). Routes are `/:section/:page` (hash router) in `src/nav.js`; the sidebar is `src/menu.js`.

Read first: `DESIGN.md` (binding), then your audit report in `audit/`. `CONVERSATIONS_PLAN.md` and `BOARDS_CHAT_PLAN.md` hold decisions the owner already made: do not undo anything in them.

## What to fix (sections A, C and D of your audit report)

- **A, items marked Unrealistic or contradictory:** make them realistic or remove the false claim. Make mock data consistent across pages (see "Canonical demo facts" below).
- **C, items marked broken or missing:** make the connection real. Where two pages keep separate copies of the same thing, move it to one shared module-level store so an action in one place shows in the other. Make deep links open the exact record.
- **D, UX issues:** edits lost on tab or page change, dead controls (give them real local behaviour, or remove them if they have no purpose), missing edit / delete, missing confirm on destructive actions and Undo on reversible ones, missing empty states, inconsistent patterns, DESIGN.md breaches, keyboard access for clickable rows, phone layout problems the report names.

The owner's standing instruction: **the UI must be clean and the UX easier.** Prefer removing clutter and duplicate controls over adding more. One toast pattern, one confirm-dialog pattern, one way to do each thing. Sentence case, verbs on buttons, one primary button per area, no counts on tabs.

## What NOT to touch

- **Nothing about AI.** Skip every AI finding: `src/pages/ai/**`, `src/apps/admin/pages/ai/**`, the Ask AI panel and its wording, AI agents, MCP, AI approvals, AI summaries / drafts / "Plan with AI" / "Write with AI" behaviour and copy, the AI topics report (`reports/Topics.jsx`). Leave those files and features exactly as they are, even where the audit calls them wrong. (A one-line non-AI change in a shared file that also contains AI code is fine.)
- **Section B (improvements):** do not build new features from section B. Only exception: when a B item is the direct, smallest fix for an A, C or D finding (a confirm dialog, an Undo…).
- Do not rename "Conversations". Do not re-add sprints, story points, the Reminders page, two-way Slack sync of chat rooms, or a Discord channel per incident.
- Do not redo Conversations (`src/pages/inbox/`), Boards (`src/pages/projects/`), Team chat (`src/pages/messages/`), Social comments or the Slack and Discord drawers (`src/pages/integrations/chatApps.jsx`).
- No new npm packages. No real network calls. Do not edit `audit/0*.md` or this file.
- No git commands that change state (no commit, stash, reset, checkout, add).

## File ownership

You may only create or edit files inside the folders your task names. **Never edit any other file**, including: `src/nav.js`, `src/menu.js`, `src/components/ui.jsx`, `src/styles/*`, `src/layout/parts.jsx`, `src/designs/d4/*`, `src/pages/settings/toast.js`, `src/data/*` (except the one data file your task hands to you), `src/pages/inbox/*`, `src/pages/projects/*`, `src/pages/messages/*`, and other agents' folders. You may *import* from anywhere. If you need a change outside your folders, do not make it: list it under "Needs from others" in your final report (file, what, why) and the lead will do it afterwards.

`npx vite build` (run from the repo root) may fail because of another agent's half-written file. If the error is not in your files, wait a little and retry; never touch their files. Before you finish, your own files must build.

## Shared building blocks (already in place, use them)

**Toast, one pattern** — `import { toast, toastUndo } from '<…>/pages/settings/toast'`
- `toast('Saved')`; `toast('Opened', { label: 'Open', onClick })`; `toastUndo('Rule deleted', () => restore())`.
- `useToast()` from `pages/projects/toast` and `useFlash()` style helpers may stay where they are used, but every toast must end up as the same `.ez-toast` bottom left. Do not add another toast implementation. If your area has its own toast/flash component, make it call `toast()`.

**Confirm, one pattern** — `import { Confirm } from '<…>/components/ui'`
`<Confirm open={!!target} title="Delete form?" confirmLabel="Delete form" danger onConfirm={doIt} onClose={close}>One sentence on what happens.</Confirm>`
Use it for destructive actions that cannot be undone. Reversible actions (archive, remove from a list, approve / decline, mark done) get `toastUndo` instead of a confirm. Replace every `window.confirm`.

**Keyboard rows** — `import { rowKeys } from '<…>/components/ui'`: `<tr className="clickable" onClick={open} {...rowKeys(open)}>`. The shared `Table` (`onRowClick`) and `ListItem` already do this. A clickable `<div>` should become a `<button>` where the markup allows it, otherwise add `role="button"` and `{...rowKeys(fn)}`.

**Stores** — `createStore` / `useStore` in `pages/settings/toast.js` (state that survives page changes). `sharedStore(key, initial)` in `src/data/shared.js` has the same API and also reaches other open tabs (the chat widget, booking page, meeting room and client portal open in their own tab or document); its value must be plain data (no functions, icons, JSX).

| Module | What it holds | Main exports |
|---|---|---|
| `src/data/clock.js` | the one demo clock | `DEMO` (`dateKey`, `label`, `short`, `dayIndex`, `time`, `minutes`, `hour`, `date`), `span`, `minutesUntil` |
| `src/data/tasks.js` | My work tasks | `addTask(fields)`, `updateTask`, `setTaskDone`, `removeTask`, `restoreTask`, `useTasks`, `getTasks` (see the header comment for the task shape; give every task you create a `source` line and an `href` back to where it came from) |
| `src/data/articles.js` | the one help article list | `articlesStore`, `useArticles`, `getArticles`, `liveArticles(list, 'help'｜'widget'｜'portal', productName?)`, `findArticle`, `articleHref(idOrTitle)`, `addArticle`, `patchArticle`, `removeArticle`, `restoreArticle`, `readMins`, `inboxArticles` |
| `src/data/calendarStore.js` | calendar events and bookings, linked | `eventsStore`, `bookingsStore`, `useEvents`, `useBookings`, `getEvents`, `getBookings`, `findEvent`, `findBooking`, `addEvent`, `patchEvent`, `removeEvent`, `bookMeeting({ who, email, type, host, where, source, tag, day｜date, start, dur })`, `patchBooking`, `cancelBooking`, `rescheduleBooking`, `eventHref`, `bookingHref`, `whenLabel`, `timeLabel`, `dayFields(dateOrIso)` |
| `src/data/crm.js` | contacts and deals | `contactsStore`, `dealsStore`, `useContacts`, `useDeals`, `getContacts`, `getDeals`, `findContact(idOrEmailOrName)`, `findDeal`, `contactHref`, `dealHref`, `addContact`, `patchContact`, `removeContact`, `addDeal`, `patchDeal`, `removeDeal` |
| `src/data/workspace.js` | settings other sections read | `sectionNamesStore` (`{ [sidebar item id]: name }`, ids listed by `RENAMABLE` in `src/menu.js`; the shell already shows them), `productsStore` / `useProducts` / `getProducts` / `productNames`, `identityTagsStore` / `useIdentityTags` / `tagById`, `shiftsStore` / `useShifts` / `getShifts` / `shiftHours` / `shiftNames`, `presenceStore` / `usePresence` (my status from the profile menu) |
| `src/data/incidents.js` | live incident and status-page state | `incidentsStore`, `useIncidentState`, `getIncidents`, `findIncident`, `isOpen`, `openIncidents`, `incidentHref`, `patchIncident`, `addIncident`, `setComponentStatus`, `resolveIncident`, `statusBanner`, `STAGES` |
| `src/pages/tickets/store.js` | requests | `useRequests`, `getRequests`, `findRequest`, `addRequest`, `patchRequest`, `setRequests` |
| `src/pages/projects/store.js` | boards and cards | `boardsStore`, `useBoards`, `addCard(boardId, listId, title, extra)` (returns the card id), `getCard`, `cardLink(cardId)`, `patchCard`; `cardHref` / `requestHref` in `pages/projects/toast.jsx` |
| `src/pages/settings/catalog.js` | routing teams | `teamsStore`, `useTeamNames` |
| `src/pages/integrations/store.js` | connected apps | `appsStore`, `chatAppsStore` |
| `src/data/chatBridge.js` | Team chat rooms | `chatRoomsStore`, `postToRoom(roomId, { text, card? })` |
| `src/pages/inbox/threadStore.js` | inbox conversations | `addThread(fields)` returns the link to the new conversation |

Each data file has one owner who may extend it (add fields and exports, fix seeds) but must keep the exports above working: `articles.js` → requests/help center agent; `calendarStore.js` → calendar agent; `crm.js` → CRM agent; `workspace.js` → settings agent; `incidents.js` → incidents agent. Everyone else only imports. The seed arrays the stores start from live in `pages/calendar/data.js` (`EVENTS`, `BOOKINGS`), `pages/crm/data.js` (`CONTACTS`, `DEALS`): their owners must not import the store file from those data files (import cycle), only from components.

Already done by the lead (do not redo): top bar Create menu writes real cards, requests, contacts and meetings to these stores; shell shift pill and demo clock; notifications fixes; `mock.js` `TEAM` now has all 13 people (Jay Das and Nadia Islam added); sentence-case labels in `nav.js`.

## Deep-link conventions

A page that is a link target must read these query parameters and open exactly that record. A page that links out must send them.

| Target | Parameter |
|---|---|
| Docs | `/docs/<space>?doc=<slug of the page title>` (lowercase, non-alphanumerics to `-`, e.g. `refund-runbook`, `queue-backlog`, `shift-handover-guide`). Match across spaces and switch to the right space. |
| Help center article | `/kb/articles?article=<id>` (number) or `?q=<text>`; use `articleHref()` |
| Integrations app | `/integrations/connected?app=<app id from integrations/data.js>` opens that app's drawer |
| Incident | `/incidents/active?incident=INC-263`, `/incidents/history?incident=INC-258`; use `incidentHref()` |
| Team member | `/team/directory?member=<full name>` opens the profile |
| SLA policy | `/tickets/sla?policy=<policy name>` |
| Booking | `/calendar/bookings?booking=<id>`; event: `/calendar/week?event=<id>` (exists) |
| Meeting room | `/meeting/room?with=<contact name>&title=<text>` plus one of `&request=<id>`, `&card=<id>`, `&incident=<id>`, `&event=<event id>` when the meeting belongs to one. The room shows that person / record instead of the fixed Kite HQ demo. |
| Already supported | `/tickets/<view>?id=` or `?request=`, `/inbox/<view>?thread=`, `/projects/<board>?card=`, `/crm/contacts?id=` or `?q=`, `/crm/deals?id=`, `/crm/companies?id=`, `/calendar/recordings?id=&tab=`, `/automations/rules?rule=`, `/settings/members?tab=teams`, `/team/announcements?id=`, `/settings/messaging?m=`, `/home/my-work?tab=&view=` |

## Canonical demo facts (one story everywhere)

- **Clock:** Tue 17 Nov 2026, 10:40, GMT+6. The viewer is Rafi Hasan (Support lead, Morning shift). Week shown: Mon 16 – Sun 22 Nov. No other "now" (not 11:30, 11:33 or 11:40).
- **People:** the 13 in `src/data/mock.js` `TEAM`. "Whole organization" = 13.
- **Shifts** (source: `src/data/workspace.js` `shiftsStore`, and `team/data.js` `SCHEDULE` for who works when): Morning 09:00–17:00, products Acme CRM + Acme Pay + Acme Store, lead Rafi Hasan, backlog checks 09:00 and 14:00. Evening 14:00–22:00, Acme CRM + Acme Pay, lead Tanvir Ahmed, backlog check 18:30. Night 22:00–06:00, lead Mina Roy. On-call: Kai Chen today (Lena Kraus from Wednesday).
- **On shift today (Tue):** Morning has 7 people: Rafi Hasan, Arif Sarkar, Sara Ali, Lena Kraus, Kai Chen, Leila Noor, Joel Martin. Evening from 14:00: Tanvir Ahmed, Jay Das, Ines Duarte (Omar Faruk is off on Tuesday). Sara Ali is clocked in and online everywhere. Kai Chen clocked in 14 minutes late.
- **Shift swap:** Tanvir Ahmed's Friday shift ↔ Jay Das's Saturday shift, pending, approver Rafi (manager approval by Arif only where a page already says so for the viewer's own requests).
- **Leave:** Tanvir Ahmed Thu 19 Nov, Mina Roy Fri 20 Nov, Sara Ali 24–26 Nov. No other leave dates.
- **Requests** (source: `pages/tickets/data.js`; one title per request): #1042 "November invoice $40 too high after plan change" (John Carter, Acme Pay); #1036 "Webhook retries returning 502" (Yuki Tanaka); #1041 "Login fails on Safari 17" (Marco Rossi); #1052 "Export stops at 1,000 rows" (Priya Mehta, from chat thread t1).
- **Incident:** INC-263 "Webhook delivery delays", SEV-2, Acme Pay, started today 09:01, stage Identified at 10:40, lead Kai Chen, card WEB-232, linked requests #1036 and #1044, 12 customers affected.
- **Deals and contacts** (source: `pages/crm/data.js`): e.g. Northwind · payments rollout $14,000 (Sam Patel, score 64, demo today 15:00), Kite HQ · 20 seats $4,800 (Priya Mehta, demo Thu 19 Nov 11:00), Rossi Labs +40 seats $18,000, Carter & Co · Acme CRM $7,200.
- **Card ids:** WEB- (Web App), MOB- (Mobile App), PAY- (Billing board). Never BIL-.
- No impossible dates or totals: a list's rows must add up to its KPI, percentages to 100, "today" items must be on 17 Nov.

## Final report (your last message)

Plain text, short bullets:
1. Fixed (by audit section A / C / D).
2. Skipped, with the reason (AI, section B, out of scope, too risky).
3. Decisions you made that nobody specified.
4. Needs from others: exact file, change and reason.
5. Whether `npx vite build` passed at the end.
