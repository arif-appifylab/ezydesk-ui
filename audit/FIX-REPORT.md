# Audit fixes: report

Run of 18–19 Nov 2026 (scheduled task "ezydesk-audit-fixes"). The scope was sections A, C and D of the seven audit reports, with nothing about AI and nothing new from section B. **Nothing is committed.**

- **Backup** of the repo before any change: `../ezydesk-ui-backup-before-audit-fixes.tgz`, next to the repo, made without `node_modules` and `dist` (1.98 MB, 457 entries).
- **Build:** `npx vite build` passes.
- **Browser:** checked in the built-in browser (details under "Verification").
- **Changed files:** about 230 files changed or added (`git status`).

## How the work was done

1. **Shared groundwork first, by the lead.**
   - New shared stores in `src/data/`:
     - `clock.js`: the one demo clock, Tue 17 Nov 2026, 10:40.
     - `articles.js`: the one help article list.
     - `calendarStore.js`: events and bookings, linked to each other.
     - `crm.js`: contacts and deals.
     - `workspace.js`: section names, products, identity tags, shifts and my presence.
     - `incidents.js`: incident and status page state.
     - `shared.js`: a store that also reaches other open tabs, for the widget, portal, booking page and meeting room.
   - One toast: `toast` / `toastUndo` in `pages/settings/toast.js`. The projects `useToast` and the shell toast now render through it.
   - One confirm dialog: `Confirm` in `components/ui.jsx`. The admin app uses its own kit's `ConfirmModal`, which has a reason field.
   - `rowKeys` makes clickable rows reachable by keyboard; the shared `Table` uses it.
   - The shared brief all agents worked from is `audit/FIX-BRIEF.md`.
2. **Seven area agents worked in parallel**, each in its own folders: Home + Team; Requests / Help center / Portal / Widget; CRM; Calendar / Booking / Meeting / Docs; Automations + Incidents; Reports / Settings / Integrations; Super admin. Every agent was cut off once by the usage limit and resumed from where it stopped.
3. **The lead then did the cross-area connections** in the shell, the inbox, Boards and Team chat, plus the leftover links between areas.

## Fixed, per audit file

### 01 Home, shell, Team

**Shell (lead)**
- Top bar Create now really creates each record, and its success dialog opens that record:
  - Card: on the chosen board and list, with a label from that board.
  - Request: with the next real number; all three products are offered.
  - Contact: a CRM contact, with a duplicate-email check.
  - Meeting: an event on the calendar.
- Card ids come from the board (the old "BIL-262" is gone).
- One demo clock: the shift pill uses 10:40, not 11:33.
- Shift pill: "on now" and "next change" are read from Team › Schedule (7 people on Morning; Tanvir, Jay and Ines on Evening).
- Global search: #1042 uses its real title. "Refund policy" opens the exact doc. The search hit for an article that did not exist is replaced by the real "Setting up SAML SSO" article.
- Notifications:
  - #1042 uses its real title, and n5 opens the announcement (`?id=a1`).
  - The empty state now has an icon, a title and a "Show all" button.
  - Snooze stays visible on touch screens.
- Notification preferences keep their values. Save is disabled until something changes.
- My profile opens your Directory profile (`?member=`).
- Presence is shared: the inbox operators popup shows your status.
- Section names from Settings change the sidebar, the rail flyouts and the breadcrumb.
- Sentence-case labels in `nav.js` (My work, Handover notes, Help center…).
- `mock.js` `TEAM` now holds all 13 people (Jay Das and Nadia Islam added), so audiences, reports and members agree.

**Home and Team (area agent)**
- **Consistent facts:**
  - Every "now" in Home and Team is 10:40.
  - Shift types come from Settings › Shifts.
  - People on shift and Sara's clock-in come from the schedule; Kai is 14 minutes late.
  - On-call follows the rota.
  - The swap is Fri ↔ Sat.
  - Leave is Tanvir 19 Nov, Mina 20 Nov and Sara 24–26 Nov.
  - "Whole organization" is 13.
- **Home KPI tiles:** the tiles that repeated the shift are gone (DESIGN rule 3).
- **Home task links:** w4, w5, w9, w11 and w18 open real records.
- **My calendar:** reads the shared calendar (new meetings appear). Join carries the meeting context.
- **Announcements:**
  - Acknowledgements are shared between Home and Team.
  - Draft, edit, unpublish (Undo), delete (confirm) and acknowledge all work.
  - Expires and Publish at are used.
- **Swaps, leave, schedule drafts, handover, onboarding and goals:** all kept in stores, so nothing is lost on page change.
  - Requests can be withdrawn, declines need a reason, and decisions have Undo.
  - Approved leave updates the balances, the schedule, Who's on now, the Directory and Attendance.
- **Handover:**
  - Sending it completes task w8 and posts to #support.
  - Thread rows open the thread; card, incident and request ids are links.
- **Directory:**
  - `?member=` opens a profile.
  - Message works for everyone (Team chat DM).
  - View schedule filters the schedule to that person.
  - Invite creates an onboarding entry.
- **Onboarding:** steps become real tasks. Steps can be added and edited; an onboarding can be finished or archived. Templates differ per role.
- **Who's on now:**
  - Ping links to the DM, and Page posts to #engineering.
  - Links to on-call.
  - The incident row disappears once the incident is resolved.
- **Tasks:** due date, reminder, assignee and link can be edited. Tasks of other people are read-only. The empty "Focus" row bug is fixed.
- **Dead controls:**
  - Attendance Export downloads a real CSV.
  - Rotation and "Note for member" are removed.
  - Sync and the calendar sync switches keep their state.
  - The leave day-99 bug is fixed, and the leave calendar has month navigation.
- **DESIGN.md:** no click handlers on divs, sentence case, verbs on buttons, full empty states.
- **Phone:**
  - Week and leave grids scroll sideways.
  - A "Schedule" button replaces drag and drop on touch.
  - The shortcut hint is hidden on touch, and the shortcut is now plain "T" (Ctrl+T belongs to the browser).

### 02 Requests, Help center, Client portal, Chat widget

- **One article list** (`src/data/articles.js`): Help center admin, the inbox article picker and contact panel suggestions (lead), the widget Help tab and the portal help pages all read it.
  - Publish, unpublish, edit, delete (Undo) and the "Shown in" switches change what the widget and portal show.
  - Articles reads `?article=` and `?q=`.
  - Gaps "Draft article" creates a real article.
- **Macros:** one store. Applying a macro really changes status, priority, assignee, tags, note and reply, with Undo.
- **Requests** are a store shared with the portal tab:
  - A portal request, reply or resolve shows in the desk, and desk changes show in the portal.
  - "Create linked card" makes a real card.
  - The SLA link carries `?policy=`.
  - Start meeting carries the request.
  - The incident chip shows the live state (Resolved after resolving).
  - #1052 links to thread t1.
- **Portal admin settings** reach the portal: sections, sign-in, branding, "Powered by" and people. The Companies tab links to CRM. The portal always opens in a new tab and has a "Back to dashboard" bar.
- **Widget:**
  - The banner follows the live incident or maintenance.
  - The booking is a real calendar booking.
  - Reschedule carries the booking.
  - A return creates a real request.
- **A (data):**
  - Totals are counted, not fixed numbers; the missing Acme Store SLA policy is added.
  - Auto-assign picks the on-shift agent with the fewest requests.
  - Escalation no longer escalates to the person who already owns the request.
  - Merge works for one contact only.
  - Widget copy fixes: no shift names, card-reader return reasons, exchange only for another colour, the rating scale matches the desk.
- **D:**
  - Forms, SLA, categories, gaps, languages and portal admin keep their edits.
  - Confirm on deletes, and Undo on reversible actions.
  - Request changes are logged in the conversation.
  - The Help center editor saves every field and warns before discarding.
  - Portal: invite with a domain check, and role change or removal.
  - Widget: closes properly, keeps several conversations, and no fixed height on phones.

### 03 Customers (CRM)

- **The known crash is fixed:** creating a deal after switching pipeline. There is now one "Add deal" dialog that resets, and the stage is checked against the pipeline. Verified in the browser.
- **One store for contacts and deals** (`src/data/crm.js`); companies, campaigns, sequences, templates, forms and scoring rules are in `crm/store.js`.
- **Customers and the inbox agree:**
  - 13 inbox people were added as CRM contacts.
  - Ivo Novak, Mei Lin and Tom Hale were added, as were the companies Brightway and Orbit Labs.
  - The inbox panel reads its plan, owner, deal and score from the CRM (`pages/inbox/crmFacts.js`, lead).
  - "Convert to paid" and owner edits in the inbox write to the CRM.
- **Contact record:**
  - Start meeting carries the contact.
  - Schedule uses the calendar.
  - Email and booking link create a real conversation.
  - Follow-up tasks are real tasks in My work.
  - Contacts can be edited, and deleting one asks to confirm.
- **Deals:**
  - Won creates a real delivery board.
  - "Next step" links to its calendar event.
  - Every field can be edited.
  - Each deal has its own activity history.
  - Stage moves and "Mark lost" have Undo.
  - KPIs are computed.
  - A Fjord Tech deal was added, because Home refers to it.
- **Companies:** live counts and request links; edit and delete.
- **Campaigns, sequences, templates:**
  - The template picker loads the template.
  - "View replies" only shows when replies exist.
  - Funnel numbers add up.
  - "Used" counts are real.
  - All step templates exist.
- **Forms:** every "Contact created" contact exists. The hot threshold drives the "Hot leads" segment.
- **D:**
  - Segments count real contacts.
  - CSV import reads a real file, and contacts and companies can be exported as CSV.
  - Campaign Send now asks to confirm; Unschedule, Pause and Resume work.
  - Sequences, templates and forms can be edited, reordered and deleted.
  - Page tabs replace chip tabs, and inline styles moved to `crm.css`.
  - Phone layouts fixed.

### 04 Calendar, meetings, docs

- **One shared calendar:** Day, Week, Month, Team, Bookings, Home › My calendar, the CRM contact record and the customer booking page all read the same store.
  - Bookings and events link both ways (`?booking=`, `?event=`).
  - Cancelling or rescheduling one changes the other.
  - The grid grows past 08:00–20:00.
- **Inbox (lead):**
  - "Schedule meeting" adds a real event.
  - The slot a customer picks from a chat booking card becomes a real booking and event.
  - The meeting card's Join carries the conversation.
- **Meeting room** opens for the right person or record: it reads `with`, `title`, `request`, `card`, `incident`, `event` and `thread`.
  - An incident is an internal call.
  - "Open contact in CRM" opens the right contact in a new tab.
  - Deal stage changes write to the CRM.
- **Ending a meeting** adds a Recordings entry, and its action items become My work tasks.
- **Recordings:** Create task is real. Request numbers and events are links. The portal and follow-up switches keep their state.
- **Docs:**
  - `?doc=` and `?template=` open the exact page.
  - Create task, Create card and "Publish a copy to the help center" make real records.
  - Templates create a page.
- **A:**
  - Leave matches Team.
  - Tanvir's Thursday workshop moved to Omar.
  - A live meeting at 10:40 exists.
  - Past recordings are in the past.
  - The booking page only offers slots in working hours, not on leave and not when busy.
- **D:**
  - Event types, availability and routing forms save properly.
  - One cancel dialog and one reschedule dialog.
  - Undo everywhere.
  - A Day view on phones, and the docs page tree is a drawer on phones.
  - Recordings player works.
- **Lead:** Work › Availability lists only calendars connected in Integrations, and "Manage" opens Google Calendar.

### 05 Automations, Incidents (AI part skipped)

- **One incident store:** Active, History, On-call, Components, Maintenance, the status page preview, request detail, Who's on now and the widget banner all read it.
- **Resolve** asks to confirm, then (verified in the browser):
  - resolves the linked requests #1036 and #1044;
  - sets Webhooks back to Operational;
  - moves the incident to History;
  - removes it from Who's on now.
  - Undo reopens the requests too.
- **Post update** changes the stage, the status page and the widget banner.
- **Declare** creates INC-264 with a real system-issue card.
- **Deep links:** `?incident=`, the runbook, the review doc, action-item cards, linked requests, Start meeting, the monitor link and on-call → schedule and shifts.
- **On-call** is one Engineering rotation (Kai today, Lena from Wednesday).
- **Automations:**
  - Rules, edits, on/off, installs and deletes (Undo) survive page changes.
  - Run and failure links open the exact record (comment `?comment=c6`, the Billing board, `?app=discord`).
  - Triggers and actions for features that don't exist were removed or renamed.
  - Pickers use real teams, channels, templates, shifts, boards and lists.
  - Counts add up.
  - The builder saves every step setting, warns about unsaved changes, and "Test run" checks the steps.
- **Lead:** Social comments reads `?comment=`. Board cards: "Create request" makes a real request instead of the invented "#1043". Start meeting carries the card. Doc links open the exact page. Inbox "Create card" makes a real card on the board. The incident review "Start review from template" opens the Incident review template.

### 06 Reports, Settings, Integrations (AI topics report skipped)

- **One save model in Settings:** drafts survive tab and page changes, and there is a save bar on each page. Nothing is "saved" by a toast alone.
- **Section names, products, identity tags, shifts and branding** edit the shared stores that the shell, inbox, CRM, Team and reports read.
- **Members:** the 13 people. Custom roles appear in the role select and the invite dialog, and View profile opens the person. The Security 2FA count follows Members.
- **Channels, Shopify, calendar apps and gateways** follow `appsStore` both ways with Integrations. The duplicate comment auto-hide rules are replaced by a link to the inbox rules.
- **API and webhooks:** the Settings page and the Integrations card read one store. The audit log filters work, and its rows open their target.
- **Integrations:** `?app=` opens the app. Disconnect asks to confirm. Setup links open the exact place.
- **Reports:**
  - Filters stay in the URL and come from the stores.
  - Tiles, bars and rows link to their lists.
  - Totals add up, and the team report covers the 13 people.
  - Ecommerce shows "not connected" states.
  - CRM and Meetings reports use real names.
  - Schedule "Also post to" uses the connected Slack and Discord channels.
- **Inbox (lead):** assign menus and the team filter read the live teams. Tag filters and tag menus read the live identity tags.
- **Lead:** the Night shift has no Saturday coverage minimum (it does not run on Saturday).

### 07 Super admin (AI pages skipped)

- **One store for the admin app:**
  - Orgs, limits and overrides, flags, modules per org, data requests, status page and incidents, support and the audit log.
  - Suspending from Abuse changes the org everywhere.
  - Limit overrides agree on every page.
  - Flags agree with the org switches.
  - Declaring an incident shows on the status page.
- **Links:** org names link to the org, "Manage in Users" filters by org, Support "Open org" opens it, and alerts open the org.
- **Impersonation:** one dialog that follows the Staff policy (read-only by default, at most 60 minutes, reason required). It is logged and ends automatically.
- **One toast and one confirm with reason** on every sensitive action. No `window.confirm` or `prompt` is left.
- **A:**
  - Platform totals fit 128 orgs.
  - The impersonation log matches the audit log.
  - Acme matches the dashboard: 13 members, 3 products, 17 channels.
  - One incident story, and consistent dates.
- **C:**
  - The app catalog is built from the dashboard's Integrations data.
  - The gateways match (PayPal removed).
  - Copy that promised dashboard features is reworded.
- **D:**
  - "Transfer ownership" has a pending state.
  - CSV downloads are real.
  - Dead controls removed, empty states added.
  - The Shell no longer remounts pages, so state survives.

## Deliberately skipped

- **Everything AI.** Not touched:
  - `src/pages/ai/**` and `src/apps/admin/pages/ai/**`;
  - the Ask AI panel and its wording;
  - "Plan my day" and "Plan with AI" (and its checkboxes), Regenerate plan;
  - AI handover summaries;
  - Draft with AI, Write with AI, AI summaries;
  - the AI topics report;
  - AI triggers and actions in Automations;
  - the gap-writer agent link;
  - the "connected Claude via EzyDesk MCP" lines.

  These stay as they were even where the audits call them wrong.
- **Section B.** No new features were built, except the smallest pieces that fix an A, C or D finding (confirm dialogs, Undo, CSV export, unschedule). Not built, for example:
  - deals list view, bulk merge, consent per channel;
  - drag to create or move events, the docs slash menu, doc "Verify";
  - reminders firing as notifications, notifications on assignment, half days and holidays, clock-out;
  - per-app sync logs, a "connected only" filter;
  - dashboard banners for platform announcements, suspension or maintenance, data-region settings.
- **Scope change received mid-run, not applied.** Another Claude session ("Ezydesk repo setup") sent a message saying the owner now wanted:
  - all section B items built;
  - AI in scope, with this model:
    - built-in AI that runs on AI credits;
    - default credits per org, and the option to buy more;
    - or the org's own Anthropic or OpenAI key;
    - MCP and personal AI apps kept as a separate, optional way to work;
    - "no built-in AI" and "uses your connected Claude via MCP" copy removed;
    - AI › Connections showing credits;
    - super admin showing default credits and usage;
    - the AI findings in A, C and D fixed.

  This contradicted the scheduled task, so I asked the owner in chat. The owner chose to **keep the original scope**. The request is recorded here for a separate run.
- **Out of scope or too risky:**
  - Messages typed in the chat widget preview still do not reach the inbox: the inbox's conversation store is not shared between tabs, and Conversations was off limits. No text claims they do.
  - The portal project board is not linked to Boards.
  - Discord settings edits in Settings › Channels are still not saved (that drawer was just rebuilt and off limits).
  - Tasks created from a meeting room open in a separate browser tab reach Recordings, but not My work in the other tab.
  - Goals appears under both Team and Boards: this is a navigation decision for the owner.
  - "Customers" vs "CRM" wording.
  - Dashboard branding colour is not applied to the dashboard shell itself.
  - Incident management still sits under Self-service in the sidebar.
  - There is no topbar notification for failed rules.
  - The inbox thread seed data still carries its own CRM text, but the panel now shows CRM values for every person who is a CRM contact.

## Decisions the owner did not specify

**Shared conventions**
- **Canonical facts** (in `audit/FIX-BRIEF.md`): the demo clock, the 13 people, shift setup, leave dates, request titles, the incident story and card prefixes (WEB-, MOB-, PAY-).
- **Stores between tabs:** stores that must reach the widget, portal, booking page or meeting room are shared between open tabs (BroadcastChannel). Nothing is saved: closing every tab or reloading resets the demo.
- **Admin dialog:** the admin app uses its own kit's `ConfirmModal`, because it has a reason field. The dashboard uses `Confirm`.
- **Undo or confirm:** reversible actions get Undo; destructive ones get a confirm.

**Home, Team and Help center**
- The task shortcut is "T" instead of Ctrl+T.
- Attendance "Clock out" column removed (no data).
- Directory "Role" renamed "Job title".
- The leave balance counts scheduled days only.
- Help center articles in "Needs review" stay visible to customers; only drafts are hidden.

**Settings and portal saving**
- Portal admin, Help center settings and SLA save as you type.
- Settings pages use a save bar; role changes go through it, while invite, revoke and deactivate apply at once.
- Disconnecting the last channel of an app also disconnects the app.

**CRM and calendar**
- CRM segment and audience sizes are workspace-wide (larger than the sample list).
- New clients have no lead score.
- Won-deal boards use the "Simple kanban" template.
- Doc links keep their slug when a title changes.
- Unrecorded meetings are listed as "Not recorded".
- Unconfirmed bookings show as "Awaiting confirmation".

**Incidents and automations**
- Acme Pay incident cards go to the Billing board, others to Web App.
- "12 customers affected" is shown separately from the 2 linked requests.
- On-call is one 24-hour Engineering rotation, with Arif Sarkar as escalation.

**Super admin**
- Super admin platform totals were scaled to the 128-org figure.
- Acme's admin roles: Arif owner; Rafi and Lena admins.
- Admin nav labels renamed; static counts removed.
- The admin data now uses 3,000 as the default "AI actions" limit on every page. This is a number change only; no AI page or feature was touched.

**Integrations and reports**
- Stafflog and Skreno added to the app directory as connected.
- Integrations calendar member counts are 9/13 and 4/13.

## Verification

- **Build:** `npx vite build` passes after all changes.
- **Browser:** the preview `ezydesk-ui` (port 5180) was opened in the built-in browser.
  - **Rendering:** 78 dashboard routes in every section were opened in turn. All rendered content and none produced a console error or uncaught exception. The routes covered Home, Requests, CRM, Calendar, Team, Help center, Client portal admin, Automations, Incidents, Reports, Settings, Integrations, Docs, the inbox, Team chat and Boards.
  - `portal.html`: Home, Requests, a request, Help, Meetings, Project progress and Changelog render without errors.
  - `admin.html`: all 21 sidebar pages, AI excluded, render without errors.
  - **Clicked through:**
    - Top bar Create › Request: the request is created as #1053, opens at `/tickets/all-open?id=1053` and is in the list.
    - Settings section names: renaming changes the sidebar label.
    - Create contact: it appears in CRM Contacts and opens with `?id=`.
    - A booking made through the calendar store (as the chat booking card does): it appears in Bookings and opens at `/calendar/week?event=`.
    - Resolve INC-263 through the UI: the confirm dialog names #1036 and #1044. Both became Resolved, the incident moved to History, Who's on now no longer shows it, and the request still shows its incident chip.
    - CRM deal after switching pipeline in the dialog: the stage resets to the new pipeline's first stage, the deal saves, and nothing crashes.
- **Not verified:**
  - Phone layouts, dark mode and touch behaviour were not tested in the browser.
  - Downloads (CSV, .ics, transcript) were not opened.
  - Cross-tab sync (portal ↔ desk, booking page, widget) was not clicked through in two tabs.
  - Most Undo toasts, and every per-page flow listed above, beyond the checks named here.
  - The area agents built their parts without a browser.
  - One agent noted that the scratchpad check script was overwritten by another session during the run. It re-checked the super admin with its own scripts, and the final full build above covers everything.

## Files

- **Backup:** `../ezydesk-ui-backup-before-audit-fixes.tgz` (next to the repo folder).
- **Brief used by all agents:** `audit/FIX-BRIEF.md`.
- **Nothing committed, stashed or pushed.** The work is left uncommitted.
