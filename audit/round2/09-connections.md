# Round 2, connections pass (cross-area needs)

## Done, by item

1. **Settings › Plan & billing** (`src/pages/settings/billing.jsx`, new data module `src/data/billing.js`). Added to `src/nav.js` under the Workspace group. The Settings item in `src/menu.js` picks it up on its own through `all('settings')`. The page shows:
   - Plan: Growth, $199 a month, renews Tue 1 Dec, Visa ending 4417.
   - Limits and usage: seats 13/25, products 3/3, channels 17/20, chats 4,210/10,000, storage 38/50 GB, API 600 a minute.
   - AI credits, read live from `aiCredits.js`: 3,000 included by the plan, plus packs added.
   - Invoices: INV-1205, INV-1198 and INV-1150. Each credit pack bought becomes an invoice.
   - Payment disputes: DSP-2038, "Waiting for evidence, due 28 Nov", with a Submit evidence dialog. Sending is logged in the audit log and can be undone from the toast. `?dispute=DSP-2038` opens the dialog.
2. **Settings › Security** has a new "EzyDesk support access" group:
   - A switch that shows "Allowed by Arif Sarkar on 16 Nov 14:50, until Fri 20 Nov 18:00". When access is off, you choose a duration.
   - The list of support sessions (Tom Becker, S-2280, read-only, 19 min).
   - The org audit log has three seeded rows: access granted, session started and session ended. It also has a "Support access" category and an "EzyDesk support" actor type, which is used in the drawer and the CSV export.
3. **AI › Connections**: the credits panel says "3,000 a month come with your Growth plan. The 1,000 added came from a credit pack bought 9 Nov (INV-1205)." with a link to Plan & billing. This line replaces the old "Last added" line.
4. **Platform banner**: one slot under the top bar (`PlatformBanner` in `src/designs/d4/Shell.jsx`, styles `.sh-banner` in `shell.css`). It shows one message at a time: first the maintenance notice (Mon 23 Nov, 08:00 to 08:30 local, from status-page maintenance m1), then the live announcement a1 ("Set up payment links", linking to `/integrations/connected`). Each one follows its dismiss setting. Dismissed ids are shared across tabs.
5. **Singular names**:
   - The Create menu, its dialogs and the Ctrl K "New …" items use `sectionSingular()` (`createName()` in `parts.jsx`).
   - New helper `newLabel(id, verb)` in `src/data/workspace.js`, used on the main "New X" buttons: Requests, Help center articles, Boards (Space and Views), Contacts and Deals ("Add …"), Campaigns ("Create …").
6. **Inbox `?q=`** fills in the search box. Reports now pass it:
   - Topics drawer: "Open conversations" with a keyword per topic, or the first keyword of a custom topic.
   - Ecommerce contact reasons: a row click opens the store inbox with a keyword.
   - Overview alert: "Payout chats" opens `/inbox/acme-pay?q=payout`.
7. **WhatsApp templates**:
   - `bf_early_access` and `review_request` are now in the `templatesStore` seed (ids 12 and 13), and the load-time insert in `crm/store.js` is gone.
   - The WhatsApp row in Settings › Channels now counts its templates live (a1 shows 8).
8. **Tasks**:
   - `repeat` (and `repeatOf`) are documented in the task shape. d3 is seeded with `repeat` in `tasks.js` and w8 in `home/data.js`.
   - The runtime patch in `taskLogic.js` is removed, along with its unused imports.
   - `nextInRotation` had no callers and is deleted.
9. **Holidays**:
   - `holidaysStore`, `getHolidays()`, `useHolidays()` and `holidayOn()` now live in `src/data/workspace.js`.
   - Settings › General starts from that list and updates it when you save.
   - `team/store.js` re-exports them instead of its own `HOLIDAYS` copy, and `Leave.jsx` uses `useHolidays()`.
10. **Delegating to AI agents**:
    - New in `src/pages/ai/store.js`: `delegatableAgents` / `useDelegatableAgents` (agent turned on, internal, "Can be delegated work" on) and `delegateLine()`.
    - Card Members picker: a "Delegate to an AI agent" section. The card shows "Delegated to Triage agent · owner …". If the card has no members, you are added as the human owner.
    - Request details: an "AI agent" select under Assignee that keeps the human assignee.
    - Seed change: Triage agent now has `assignable: true`. Before this, no agent could be delegated work.
11. **Integrations**: the MCP app's link now reads "Open AI settings". The old label was "Connections in AI agents"; "Open AI & MCP" no longer existed.
12. **Notifications** (`NOTIFS` in `parts.jsx`):
    - n9: a rule was auto-paused, linking to `/automations/failures`. Rule r8 "Outage webhook → system-issue card" is now seeded as auto-paused, so the notification matches what Automations shows.
    - n10: "Verification expired 15 Nov on Escalation SOP", linking to `/docs/support?doc=escalation-sop`.
13. **Reports › Meetings**: a new "Topics in recorded meetings" panel built from `topicCounts(useRecordings())`. Each topic opens the first recording that mentions it (`/calendar/recordings?id=`).
14. **CRM and Create › Contact**:
    - The deal drawer lists tasks whose `dealId` is that deal; each opens My work with `?task=`.
    - Create › Contact calls `linkCompanies([id])` through a dynamic import of `pages/crm/store`, so the shell does not load CRM up front.
15. **Seed task** `ap1` for Arif Sarkar: "Approve refund over $200 for Carlos Mendes", from automation r18, href `/automations/runs`, today 12:00, High.
16. **Links**:
    - Settings › Members › Teams: an inline "status rules" link to `/team/on-now?rules=1`.
    - The off-hours message (it lives on Settings › Shifts, not Messaging) has "Preview in the widget".
    - The Widget group in Settings › Products has "Preview the widget". Both open `#/widget/chat` in a new tab.

## Skipped or partly done

- 11 was mostly done already: the "Open AI & MCP" text no longer existed. I only changed the label to match the request.
- 6: the period drill-ins (Chat and Overview bar charts) still open the product inbox without `?q=`. A period is not a search term.
- 16: I added no link on the Messaging page. Its header already has three buttons, and the off-hours message is on Shifts.

## Decisions

- **Credit pack price**: the 1,000-credit pack now costs $20 in `aiCredits.js` (was $18), to match admin INV-1205. Seed purchases carry `invoice: 'INV-1205'`, and new packs get INV-1220 onward.
- **Dashboard data copy**: the dashboard keeps its own copy of the admin numbers in `src/data/billing.js`, because the admin app is a separate document. The header comment lists which admin seed each number mirrors. I did not edit `src/apps/admin`.
- **Banner order**: maintenance comes before the announcement. The maintenance notice can be dismissed until the admin's sticky a2 banner takes over on 20 Nov, which the demo never reaches. External links open in a new tab.
- **Support access and disputes**: the support access switch applies straight away, with Undo in the toast and a row in the audit log; it does not go through the save bar. The dispute store is shared across tabs; the support access store is not.

## Build

- `npx vite build` passes ("built in 797ms").
- I checked in the preview, with no console errors:
  - Plan & billing, including the dispute dialog
  - Security (switch on and off)
  - Audit log
  - AI › Connections
  - Reports › Meetings
  - `/inbox/acme-pay?q=payout` (the search box is filled in)
  - Card picker (delegated and shown on the card)
  - Request details (AI agent select is there)
  - Members › Teams link
  - Create menu
  - The banner
