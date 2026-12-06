# EzyDesk audit: Home, app shell, Team

Method: read every file in `src/pages/home`, `src/data/tasks.js`, `src/designs/d4/Shell.jsx`, `src/layout/parts.jsx`, `src/pages/team`, plus the target files of each outgoing link. Code reading only; the app was not run. Paths are relative to `src/`. Verdicts: R = realistic, U = unrealistic, ? = unclear.

## A. Feature inventory and realism

### Home › My work (`pages/home/MyWork.jsx`, `data/tasks.js`)

- Greeting, date and team subtitle: hard-coded "Good morning, Rafi", Tue 17 Nov. R (Asana Home), but static.
- Role-based KPI row (support / developer / sales / manager / shift): three fixed numbers per role. R as a concept; values are literals and cells are not clickable.
- "Preview My work as" role switcher in the profile menu: demo-only, labelled as such. Not a product feature.
- Buckets Today / Upcoming / Later / Overdue / Done (Done kept 30 days). R (Asana My Tasks: Today/Upcoming/Later).
- Unified list of tasks from seven sources (card, request, CRM follow-up, meeting action item, comment, shift task, manual). R (ClickUp/Asana "assigned to me"), but only seeded; see C.
- Source filter and "Assigned by me" view. R (Asana inbox filter "tasks you've assigned to others").
- Quick capture field with Enter, shortcut Ctrl/Cmd+T. U: Chrome and Safari reserve Ctrl/Cmd+T (new tab) and do not let a page capture it. The hint also shows "Ctrl T" on Mac.
- Tick to complete with Undo toast; Undo button in Done. R.
- Team task with "Claim" (first to claim), and unclaim through Undo. R (Salesforce task queues: any queue member takes ownership).
- Assign to a team by "round robin (one person on shift)". ?: round robin is standard for tickets/conversations; HubSpot's community says task round robin is not native. The code picks by online status, not by shift (`nextInRotation`).
- "Assigned to X · they've been notified" toast. R as copy, but nothing is sent anywhere in the prototype.
- Add task dialog: title, when (Today/Tomorrow/This week/Later/Pick a date), time, priority, assignee (me/person/team), reminder, add to my calendar (date/start/length, auto next free slot), link to a record (search requests, conversations, cards, deals, contacts), notes. R.
- Reminder option ("At the due time", "15 minutes before"...). R, but no reminder ever fires, and "At the due time" is accepted with no time set.
- Task panel (`TaskPanel.jsx`): edit title, notes (save on blur), priority; shows due, estimate, reminder, assignee, calendar block (add / remove / download .ics), linked record with Open button, activity log, Delete with Undo, Mark done. R. Due date, assignee, reminder and link cannot be edited after creation: U for a task product.
- "Focus on these 3" AI plan with reasons and times, "Add to my calendar" (creates blocks, Undo). R (Motion, Reclaim auto-schedule). Regenerate only shows a toast "these 3 still matter most".
- Meetings today panel with Join. R.
- Announcements panel with Acknowledge. R (Deputy News Feed "require confirmation").

### Home › My calendar (`pages/home/Calendar.jsx`, `calData.js`, `ics.js`, `MiniMonth.jsx`)

- Day / week (Mon to Fri) time grid 08:00 to 19:00, shift hours shaded, now line. R.
- "To schedule" list grouped Overdue / Due today / Later, source filter, drag onto grid, drag block to move, drag bottom edge to resize, drag back to list to unschedule. R (Sunsama, Motion, ClickUp calendar).
- Capacity summary: shift, meetings, planned, free or "Over by". R (Sunsama workload).
- "Plan my day": four ghost suggestions with reasons, accept one or all, discard. R (Motion, Reclaim). Suggestions are fixed.
- Text "Suggested by your connected Claude via EzyDesk MCP". U as worded: see Ask AI below.
- Meetings read-only here, opened in a drawer, "Open in Calendar", Join for the next meeting. R.
- Mini month with meeting and overdue dots. R; overdue dots are a hard-coded set of two dates.
- Calendar sync menu: real .ics download of the week; "Send my task blocks to Google / Outlook" switches; link to connections. R (Reclaim, Morgen push task blocks). Switches only toast.
- Weekend = "No shift" for everyone (`isWeekend`), week view has no Sat/Sun. U for a shift product where Evening and Night staff work weekends (`team/data.js` SCHEDULE).

### App shell (`designs/d4/Shell.jsx`, `layout/parts.jsx`)

- Sidebar with module dropdowns, live unread count on Conversations and Team chat only, collapsed rail with hover flyouts, state kept in localStorage, phone drawer. R.
- Breadcrumb and page tabs per sidebar item, side tabs for Settings. R.
- Command palette (Ctrl/Cmd+K): Create actions, 7 hard-coded "Recent" records, every page, "Open as a customer" previews, "Ask AI <query>" fallback, arrow/Enter keys. R (Linear, Slack). Searches no people, no tasks, no real records.
- Create menu: Task (really saved to the shared store), Card, Request, Contact, Meeting (form then a success dialog; nothing is saved). R as a pattern; the four record forms are fake.
- Ask AI side sheet: keyword-matched canned answers, "read N records" line, buttons to cited records, suggestions, page context. R (Intercom Copilot, Notion AI).
- Ask AI footer "Uses your connected Claude via EzyDesk MCP". U as worded: with MCP the user's Claude app is the client that calls EzyDesk's server. An assistant inside EzyDesk's own UI cannot run on the user's Claude through MCP unless a Claude client session is connected and supports the optional "sampling" flow. No help desk found that ships this.
- Notifications popover: tabs All / Mentions / Assigned to me / Unread, mark all read, click to open target, Snooze (fixed 1 hour) with Undo. R (Linear inbox snooze, Asana inbox filters). Snoozed items never return.
- Shift pill: ring, time left, popover with elapsed/left, who is on, next change, links to On now, Schedule, Handover notes. R in spirit (Zendesk WFM/Assembled show schedule state). The pill uses the real clock but falls back to 11:33 outside 09:00 to 14:00, so after 14:00 it freezes.
- Workspace switcher: current, "Rossi Labs (guest)" (confirm dialog then toast), Create workspace (form then toast), four customer-view previews in a new tab. R (Slack, Notion, Linear).
- Profile menu: status Online / Away / In a meeting / Do not disturb, My profile, Notification preferences (matrix of in-app/email/desktop, digest, quiet hours "Outside my shift"), Keyboard shortcuts (?), theme toggle, Log out (signed-out overlay). R (Slack, Zendesk unified agent status). Status changes nothing else in the app and resets on reload.
- Signed-out card says "Your status was set to offline"; "Sign in again" needs no credentials. Prototype shortcut.

### Team › Who's on now (`OnNow.jsx`)

- 24-hour strip of shift types with now line. R (Deputy, Zendesk WFM agent status).
- Shift cards: lead, coverage minimum, products that get new chats, backlog check times, members with clock-in time, late minutes, "Missing" chip. R.
- Ping a missing member ("pinged in Team chat and on mobile"). R; toast only.
- Upcoming shift changes list linking to Schedule / Handover. R.
- On-call now with Page ("push, SMS and Team chat") and open incident link. R (PagerDuty-style); toast only.
- "Backlog checks 09:00 · 14:00" (scheduled AI scan of unanswered threads). ?: no named product found; internal to EzyDesk.

### Team › Schedule (`Schedule.jsx`)

- Week grid person × day with shift blocks, split days (Morning + On-call), leave and swap flags, coverage rows vs minimum, gap chip. R (Deputy, When I Work, Sling).
- Click a cell to edit shifts in a drawer, "Save to draft", Publish N changes, "Members are asked to confirm", "8/10 confirmed". R (publish and notify is standard; confirm exists in Deputy). The 8/10 is a literal while the grid has 13 people.
- Templates menu (apply to 23–29 Nov as a draft) and "Rotation: 2 weeks Morning → 2 weeks Night". R (Deputy/Zoho Shifts templates). Toast and a jump to next week only.
- "Plan with AI": prompt plus four options (workload-aware, demand-based, fair rotation, respect leave), produces one fixed change. R (Deputy auto-scheduling from demand). "Workload-aware: reads open cards and tickets per person" is ?: no scheduler found doing that.
- Team filter, week navigation −2 to +2, past weeks read only, empty future week with "Copy week of 16 Nov". R.

### Team › Shift swaps (`Swaps.jsx`)

- Flow: request, teammate accepts, manager approves, schedule updates; tabs Pending / Approved / Declined; coverage note; request dialog. R (Deputy: manager approval after co-worker accepts; When I Work; Teams Shifts).
- "Only teammates on the same shift with no clash are listed" but the list is hard-coded Sara Ali (Sales) and Arif Sarkar (Manager) for a support lead. U as shown.

### Team › Attendance (`Attendance.jsx`)

- Scheduled shift vs clock-in from an external "Staff tracker"; statuses on time / late / not clocked in / upcoming; grace note; today and week views; KPIs; Sync; Export CSV. R (Zendesk WFM agent attendance, Deputy live dashboard).
- "EzyDesk doesn't track time itself". R (integration model), but it leaves no clock-out, no hours and no corrections: the Clock out column is always "—".

### Team › Handover notes (`Handover.jsx`)

- Per shift change: AI shift summary, backlog count, open threads carried over with owner, free notes, warm transfer for VIPs, send to incoming shift, read receipts. ?: no help desk found with a native shift handover; Zendesk Copilot only summarises single tickets and vendors build shift briefings outside it. Plausible, not proven.
- "Rule: open threads stay with their owner until 17:30, then move to the Evening shift." R (Intercom "reassign replies" at shift end).
- "Sent to the Evening shift. They see it when they start at 14:00" on a handover dated "Today 17:00". U: contradictory, the Evening shift has been on for three hours by the handover time.

### Team › Directory (`Directory.jsx`)

- People table (search name/role/skill, department, usual shift), presence dot, timezone, manager. R (BambooHR directory).
- Profile drawer: teams, manager, timezone, joined, skills, last-30-day stats (cards, tickets, chats, CSAT, on time %, tracker hours), this-week shifts, Message, View schedule. R for the profile; ? for showing a colleague's CSAT, punctuality and hours to everyone (HR tools gate this by role).
- Departments and teams tab; Routing teams table with link to Settings. R.
- Invite member dialog (email, role, department, onboarding checklist). R.

### Team › Leave (`Leave.jsx`)

- Pending requests with coverage impact and balance change, Approve / Decline, recent decisions, month calendar, balances table, request dialog (Annual / Sick / Unpaid, from/to). R (BambooHR time off + Who's Out, Deputy leave).
- Approved leave flags the Schedule and drops out of coverage. R.
- Day count = calendar days including weekends, no half days, balance can go negative. U for a leave product (BambooHR zeroes company holidays and offers half days).

### Team › Onboarding (`Onboarding.jsx`)

- Per-hire checklist in phases, an assignee per step, buddy, progress, templates table, start dialog. R (BambooHR task lists).
- "Tasks show up in each assignee's My work." U in the prototype: nothing is written to the task store.

### Team › Announcements (`Announcements.jsx`)

- Published / Scheduled / Drafts; audience by organization, department, team, role or shift; require acknowledgement; pin; urgent; expiry; seen and acknowledged lists; Remind all; "shown when they start that shift". R (Deputy News Feed confirmation list; Bizimply, Staffbase).

### Team › Goals (`Goals.jsx`)

- Objectives and key results per quarter, team filter, progress = average of key results, status chip, linked cards / requests / docs, new goal. R (Asana Goals, ClickUp Goals). A second, different Goals page exists at `/projects/goals`.

### Data that cannot be true together (all mock, but visible to a reviewer)

- Three demo clocks: Home 10:40 (`data/tasks.js`, `home/dates.js`), Team 11:40 (`team/data.js` NOW), shift pill 11:33 fallback (`Shell.jsx` useShift); Settings › Shifts uses 11:30.
- People on the Morning shift: 5 (OnNow, Attendance KPI), 6 (`SHIFT.onNow`, manager KPI), 7 (shift pill filter on TEAM; `team/data.js` SCHEDULE).
- Shift pill "Next change" lists Tanvir, Omar, Ines; OnNow says Tanvir and Jay; SCHEDULE says Omar is off on Tuesday.
- Swap: task w7 says "Tanvir's shift swap (Thu → Fri)" (`home/data.js`); Swaps and notification n3 say Fri ↔ Sat.
- Request #1042: tickets data says "November invoice $40 too high after plan change"; palette, notification and Ask AI say "Proration applied twice on plan change".
- Request #1036: task tm1 says "EUR payout delay"; tickets data says "Webhook retries returning 502".
- Leave: Leave page has Tanvir 19 Nov, Mina 20 Nov, Sara 24–26 Nov; Work › Calendar has Tanvir 23–24 Nov, Rafi 27 Nov, Mina 7–9 Dec (`calendar/data.js`).
- Sara Ali is "Not clocked in, no reply" in Attendance and OnNow but online in Directory and in TEAM.
- Shift setup differs between Settings › Shifts and Team: Evening products (CRM + Store vs CRM + Pay), Evening backlog check (18:00 vs 18:30), on-call lead (Lena vs Kai).
- Announcements "Whole organization" = 10 people (fixed list) while the directory has 13; new announcements use 13.

## B. Improvements (each shipped by a named product)

### Tasks and My work

1. Recurring tasks. Add "Repeat" to the task form and panel. Asana (next occurrence created on completion): <https://help.asana.com/s/article/scheduling-tasks-using-start-dates-due-dates-and-times>; Todoist "every Friday": <https://todoist.com/help/articles/set-a-recurring-due-date>
2. Natural-language quick capture ("Call Yuki tomorrow 3pm p1") in the My work capture field, and replace Ctrl+T with a single key (Todoist uses q). <https://www.todoist.com/help/articles/use-task-quick-add-in-todoist-va4Lhpzz>
3. Edit due date and reassign from the task panel (today only title, notes, priority). Asana lets the assignee change due date and reassign: <https://help.asana.com/s/article/scheduling-tasks-using-start-dates-due-dates-and-times>
4. Tasks with a due date move from Later to Upcoming to Today on their own (buckets are static strings today). Asana My Tasks: <https://asana.com/resources/asana-tips-my-tasks>
5. Shared task queue view for the team, so "claim" tasks have a home beyond one row label. Salesforce task queues: <https://admin.salesforce.com/blog/2020/learn-moar-in-spring-20-with-queue-assignment-for-tasks>
6. "Plan my day" that respects deadlines and re-plans when a meeting moves, and really pushes blocks to Google/Outlook. Motion and Reclaim: <https://reclaim.ai/blog/motion-vs-reclaim>; <https://www.morgen.so/blog-posts/motion-vs-todoist>

### Shell

7. Command palette: add people (jump to a profile or DM) and commands (set status, switch theme, assign). Linear command menu runs any action; Slack Quick Switcher jumps to people. <https://linear.app/enablement/guides/navigating-linear>
8. Notification snooze with a choice (1 hour, tomorrow, next week, custom) and the item coming back; cancel the snooze on new activity. Linear: <https://linear.app/docs/snooze>; <https://linear.app/docs/inbox>
9. Per-notification mark unread, archive, bookmark, plus "Archive all" and a filter for "assigned by me". Asana Inbox: <https://help.asana.com/s/article/inbox>; Notion read/unread/archived filters: <https://www.notion.com/help/updates-and-notifications>
10. Status with "clear after…" and "pause notifications until then", and auto-away after inactivity. Slack: <https://slack.com/intl/en-gb/help/articles/201864558-Set-your-Slack-status-and-availability>
11. Make status affect routing: Away stops round-robin assignment; option to reassign replies when leaving a shift; mandatory away reasons; automatic away. Intercom: <https://www.intercom.com/help/en/articles/6522874-manage-teammate-inbox-status>; <https://www.intercom.com/help/en/articles/6899988-automatic-away-mode>. Zendesk custom unified statuses and idle timeout: <https://support.zendesk.com/hc/en-us/articles/4410525357594-Creating-custom-unified-agent-statuses>

### Shifts

12. "Offer shift" (give a shift away without taking one back) and open shifts that qualified people claim, with optional manager approval. Add to Shift swaps and Schedule. Deputy: <https://help.deputy.com/hc/en-au/articles/4688726501135>; <https://deputy.com/blog/ensure-the-most-suitable-employee-fills-your-open-shift>. When I Work OpenShifts: <https://help.wheniwork.com/articles/bid-on-openshifts-android>. Teams Shifts: <https://support.microsoft.com/en-gb/office/request-open-shifts-swap-or-offer-shifts-in-shifts-50920ad2-a0e7-4f4a-aeb8-adf57d3b0c88>
13. Setting to skip manager approval for swaps. Deputy ("Require manager approval before a swap is final"): <https://www.deputy.com/blog/when-i-cant-work>; When I Work: <https://help.wheniwork.com/articles/giving-your-team-schedule-flexibility>
14. Drag people or shifts on the Schedule grid and save a week as a template (the Templates menu only toasts). Deputy: <https://help.deputy.com/hc/en-au/articles/4688731978639>
15. Auto-scheduling from demand that builds the whole shift structure, not one fixed move. Deputy: <https://www.deputy.com/blog/roster-juggle>
16. Attendance: clock-out, worked hours, late / left-early metrics, adherence against schedule, and timesheet approval with "import scheduled details" when someone forgot to clock in. Zendesk WFM: <https://support.zendesk.com/hc/en-us/articles/6514633060634-Getting-started-with-Zendesk-WFM-Manager-guide>; Deputy: <https://help.deputy.com/hc/en-au/articles/4689459710351>; <https://deputy.com/timesheets>
17. Ask a late person for a reason at clock-in (attestation) instead of only a manager Ping. Deputy time clock: <https://www.deputy.com/features/time-clock>
18. Feed agent status into attendance and adherence, since EzyDesk already has presence. Zendesk WFM unified status sync: <https://support.zendesk.com/hc/en-us/articles/5133523363226-About-unified-agent-statuses>

### People

19. Leave: half-day requests and company holidays counted as zero; holidays and weekends shown on the leave calendar. BambooHR: <https://bamboohr.screenstepslive.com/m/61968/l/640810-request-time-off>
20. Onboarding steps with due dates relative to the start date, and assignee reminders before the due date. BambooHR: <https://bamboohr.screenstepslive.com/m/53914/l/587615-set-up-onboarding-and-offboarding>; <https://www.bamboohr.com/product-updates/onboarding-task-and-notifications-updates>
21. Announcements: put posts that need confirmation at the top of the reader's feed and limit who may require confirmation by access level. Deputy: <https://help.deputy.com/hc/en-au/articles/4689392516495-Sending-News-Feed-posts>
22. Goals: progress computed from linked work or sub-goals, and scheduled status-update reminders for the owner (today progress is typed-in and links are decorative). Asana: <https://help.asana.com/s/article/progress-status-and-connecting-work-to-goals>
23. Handover: per-thread AI summary written into an internal note when a thread changes owner, as a tested base for the shift summary. Zendesk Copilot summaries (third-party description): <https://www.eesel.ai/blog/zendesk-copilot-side-panel-and-summaries>

## C. Connections

### Outgoing from Home

| From | Target | Result |
|---|---|---|
| Task w1 | `/inbox/backlog?t=t1` | works (`inbox/index.jsx` reads `thread` or `t`; t1 is backlog item b1) |
| Tasks rm1, notification n4 | `/inbox/mine?thread=t1` | works |
| Tasks w2, w13 | `/tickets/mine?id=1042`, `1032` | works (`tickets/RequestList.jsx` reads `id`) |
| Tasks tm1, o1, rm2 | `/tickets/all-open?id=…` | works, but #1036 opens a request about webhooks, not the payout delay |
| Card tasks | `/projects/web-app?card=WEB-239` / 244 / 232 | works (`projects/Space.jsx` reads `card`) |
| Task w14 | `/crm/contacts?q=priya%40kitehq.com` | works (single match opens) |
| Tasks w4, w9 | `/crm/deals` | broken: no id, lands on the pipeline (Deals reads `?id`) |
| Task w18 | `/crm/companies` | broken: no id |
| Task w5 | `/calendar/recordings` | broken: no id (Recordings reads `?id` and `?tab`) |
| Task w11 | `/calendar/week` | broken: no `?event` |
| Tasks w7, w8, w16, w17 | `/team/swaps`, `/team/handover`, `/team/schedule`, `/kb/gaps` | works (page level) |
| Linked records chosen in the task form (`home/linkables.js`) | requests `?id`, threads `?thread`, cards `?card`, deals `?id`, contacts `?id` | works |
| Meetings today title | `/calendar/week?event=<id>` | works (`calendar/Week.jsx`) |
| Join | `/meeting/room` | works, always the default demo meeting (no `?m`) |
| Announcement title | `/team/announcements?id=a6` / `a1` | works (opens drawer, highlights row) |
| Acknowledge on Home | — | broken: local state in MyWork only; Team › Announcements still shows Rafi as not acknowledged; lost on leaving the page |
| "Open my calendar", "Manage calendar connections", "Open in Calendar" | `/home/calendar`, `/calendar/availability`, `/calendar/week` | works (the last one without the event) |
| Send task blocks to Google / Outlook | — | toast only |

### Incoming to Home

| From | Result |
|---|---|
| Top bar Create › Task (`parts.jsx` CreateTask) | works: `saveTask`, then `/home/my-work?tab=&view=assigned` is read by MyWork |
| Inbox composer "Add task" (`inbox/composerParts.jsx`) and conversation reminder (`inbox/Conversation.jsx`) | works: shared task store, linked back to the thread |
| Team chat message → task (`messages/Dialogs.jsx`) | works: `addTask` with a link back to the message |
| Work › Calendar shows task blocks, "Open in My calendar" (`calendar/Week.jsx`) | works |
| Requests, cards, CRM follow-ups, meeting action items assigned to me | missing: no `addTask` in tickets, projects, crm or recordings; those My work rows are seed data only |
| Onboarding steps, leave or swap approvals, announcements needing acknowledgement | missing as tasks (Onboarding even promises it) |
| Reminder firing as a notification | missing |
| Assigning a task to someone | missing: no notification entry, despite the toast |

### Shell

| From | Target | Result |
|---|---|---|
| Palette / Ask AI records Priya, WEB-247, #1041, #1042, t1 | deep links | works |
| Palette "Refund policy", "How to reset your password" | `/docs/support`, `/kb/articles` | broken: target does not open the item |
| Palette "Open as a customer" and workspace menu previews | `#/widget/chat` etc. in a new tab | works |
| Create › Card / Request / Contact / Meeting | success dialog, "Open <list>" | broken: record is not added to the board, request list, contacts or calendar. Tickets already has its own New request modal and Calendar reads `?new=1&with=&where=`, neither is used |
| Create › Card on Billing board | id "BIL-262" | broken: the real prefix is PAY (`tickets/data.js` SPACE_OF) |
| Create › Request | product list | missing Acme Store |
| Notifications n1, n2, n4 | card, request, thread | works |
| Notification n3 | `/team/swaps` | works (page level) |
| Notification n5 | `/team/announcements` | broken: no `?id=a1` although the page supports it |
| Shift pill links | `/team/on-now`, `/team/schedule`, `/team/handover` | works |
| Profile › My profile; Settings › Members › View profile | `/team/directory` | broken: Directory reads no parameter, the profile does not open |
| Status (presence) | inbox operators popup, routing, OnNow, Directory | missing: inbox uses TEAM status and clock-ins (`inbox/listParts.jsx`), not the status set here |
| Workspace switch, Create workspace, notification preferences | — | toast only |
| Ask AI answer "Shift swaps" | `/team/swaps` | works |
| Sidebar labels | Settings › Section names | not traced; `menu.js` hard-codes the labels |

### Team

| From | Target | Result |
|---|---|---|
| OnNow shift changes | schedule, handover | works |
| OnNow incident row | `/incidents/active` | works |
| OnNow on-call | `/incidents/on-call` | missing (route exists) |
| OnNow Ping / Page | Team chat | toast only, no message appears |
| OnNow SHIFTS_TODAY | inbox "Operators on shift" popup | works (shared data) |
| Schedule cell flag "Open request" | `/team/swaps` or `/team/leave` | works |
| Schedule shift types | Settings › Shifts | missing: separate data, no link either way |
| Swap approve | Schedule (SWAP_STORE) | works for the schedule; broken on return: `Swaps.jsx` computes START at module load, so s1 shows Pending again while the Schedule shows it swapped |
| Leave approve | Schedule flags and coverage (LEAVE_STORE) | works |
| Leave approve | Balances tab, Work › Calendar, Directory, OnNow | missing ("balance updated" is only text) |
| Attendance | Integrations "Staff tracker" → `/team/attendance` | works inbound; no link back to the integration |
| Handover "Open backlog" | `/inbox/backlog` | works |
| Handover open thread rows | `/inbox/acme-pay` or `/inbox/acme-crm` | broken: no `?thread`, opens the product inbox only |
| Handover summary text (PAY-257, INC-263, WEB-232, #1030) | — | missing links (Announcements links PAY-257) |
| Handover send | task w8 "Write handover notes" | missing: task stays open |
| Directory Message, Lena / Tanvir | `/messages/dm-lena`, `dm-tanvir` | works |
| Directory Message, anyone else | inline input + toast | broken: Team chat accepts `?dm=<name>` (`messages/index.jsx`) but is not used |
| Directory View schedule | `/team/schedule` | works, no person filter |
| Directory Manage teams | `/settings/members?tab=teams` | works (`settings/access.jsx` reads `tab`) |
| Directory Invite | Settings › Members invites, Onboarding | missing: separate invite lists, no onboarding entry created |
| Announcements | PAY-257 card, `/docs/support` | works (doc link is the space, not the runbook) |
| Announcements "shown when they start the shift" | shift start screen | missing |
| Goals linked work | cards (`?card`), requests (`?id`), `/docs/support` | works for cards and requests; doc link is generic |
| Reports overview | `/team/on-now`, `/team/schedule` | works inbound |
| AI action log "Shift handover writer" | `/team/handover` | works inbound |

## D. UX issues

### State that is lost or contradicts itself

- Shift swaps: an approved swap returns to Pending after leaving the page (`Swaps.jsx` START at module scope); a swap the user requests disappears on navigation.
- Schedule: unpublished edits, "Draft" state and the AI note live in component state; leaving the page discards them with no warning.
- Handover: "sent" and the typed notes are local; the handover is a draft again after navigation.
- Home announcement acknowledgements, notification read state, snoozes, presence and notification preferences reset on reload.
- Notification "Snooze" removes the item for good after the 5-second Undo.
- Deleting a task that is in "Focus on these 3" leaves an empty row (`MyWork.jsx` planTasks, `task?.title`).
- Schedule week header always shows Mon 16 … Sun 22 and the same grid for every week offset; templates always target "23–29 Nov" whatever week is open.
- Leave requested outside November is stored with day 99 and never appears on the calendar; the calendar has no month navigation.

### Dead controls (no effect beyond a toast, or values thrown away)

- `parts.jsx`: Create Card/Request/Contact/Meeting (and their Label, Product, Assign to, Phone, Owner, Location, Guests fields have no handlers); workspace switch; Create workspace; notification preferences (Save and Cancel do the same).
- MyWork: Regenerate plan. Calendar: sync switches.
- OnNow: Ping, Page. Attendance: Sync, Export CSV (no file, while Home really downloads .ics).
- Schedule: Rotation item, "Note for member", the Plan with AI prompt and its four checkboxes (no onChange).
- Handover: Regenerate (appends one fixed line), warm-transfer select.
- Directory: invite Role / Department / Checklist selects. Onboarding: template Edit.
- Announcements: Expires and "Publish at" inputs are ignored (always "Thu 19 Nov 09:00", expiry "—").
- Goals: no control to add a key result, update progress or link work, although the form hint promises both.

### Missing actions

- Tasks: cannot change due date, assignee, reminder or link after creation; "Mark done" and Delete are offered on tasks assigned to other people.
- Swaps and Leave: no cancel/withdraw for own request, no reason on decline, no Undo on approve or decline.
- A user's own swap request shows "Manager approval · You" while the toast says Arif approves.
- Announcements: no way to save a draft, edit, unpublish, delete, or acknowledge from the Team page.
- Onboarding: cannot add or edit steps, finish or archive an onboarding; every template creates the same four steps (developers get "Read the Support handbook").
- Notifications: no link to preferences, no full-page list.
- Ask AI: no clear / new conversation.
- Palette and shortcuts dialog do not list Ctrl+T; only three global shortcuts exist.

### Inconsistent patterns

- Two dialog and drawer implementations and two toast systems (`layout/parts.jsx` Dialog/Drawer/toast vs `components/ui` Modal/Drawer + `projects/toast` useToast); both render an `.ez-toast-region` and can overlap (Create › Task shows a toast and a success dialog at once).
- Team filter is a chip switcher in Schedule and a select in Goals and Directory; Attendance mixes both.
- Page title "Handover" vs sidebar and breadcrumb "Handover notes".
- "Role" means job title in the Directory table and permission role in the invite dialog.
- Goals sits as a tab under Team › People, and a second Goals lives under Work › Boards.
- Sidebar has Self-service › Status page; DESIGN.md lists only Help center and Client portal.
- Message button behaves differently per person (navigate vs inline field).
- Notification kinds: an SLA warning and a swap approval are filed under "Assigned to me"; an announcement under "Mentions".

### DESIGN.md breaches

- "Never put click handlers on a div": `Calendar.jsx` `.home-drag` (role=button div), task block div, meeting div; `parts.jsx` palette option divs and scrims.
- Sentence case: "Team & Shifts" (`TaskPanel.jsx` RECORD, `home/data.js` sources, `calData.js` "Open Team & Shifts"), "Open in My Work" (`calData.js`), `nav.js` "My Work".
- Buttons start with a verb: "Calendar sync", "Templates", "Today".
- Toast "with an Undo link when an action can be undone": none on leave/swap decisions, publish schedule, send handover, publish announcement, mark all read.
- Empty states (icon tile, title, sentence, one secondary button): most have no button; the notifications empty state has no icon or title.
- Rule 3 (do not repeat the shift): role "shift" KPI "Shift time left 6h 20m · Ends 17:00" and manager KPI "People on shift 6 · Evening joins 14:00" repeat the shift pill; My calendar repeats shift length.
- Rule 1 (no counts on tabs): respected everywhere checked.
- No hard-coded colours, gradients on cards or colored left borders found in `home.css`, `calendar.css`, `team.css`, `shell.css` (one repeating-linear-gradient draws the timeline ticks in `team.css:27`).

### Missing empty or error states

- Ask AI, palette and forms have no error path. Leave allows a negative balance without warning. Task form accepts a reminder "at the due time" with no time. Schedule lets you add shifts on an approved leave day without a warning beyond the chip.
- Directory with no matches shows a table header plus the empty state.

### Phone

- My calendar scheduling relies on HTML5 drag and drop (`draggable`), which does not work on touch; the page subtitle still says "Drag tasks into your day". Only the task panel's "Add to my calendar" works there.
- Notification Snooze button is opacity 0 until hover (`shell.css:172–173`) with no touch rule: unreachable on a phone.
- Ask AI button is hidden under 480px (`shell.css:228–229`); only reachable by typing in the palette.
- "Ctrl T" hint shown on touch devices.
- Week view squeezes five day columns into the phone width (no minimum width); Leave month grid uses seven `minmax(0,1fr)` columns, so names are clipped.
- Schedule grid scrolls sideways at 790px minimum (acceptable); its six-item team switcher wraps.
- Rail flyouts are hover/click only, but the rail is not shown under 900px (drawer instead).

## Not checked

- The app was not run; phone and hover findings come from CSS and JSX only.
- Front, Homebase, Sling, Rippling and ClickUp were not searched; comparisons rest on Deputy, When I Work, Teams Shifts, Zendesk, Intercom, Asana, Todoist, Linear, Slack, Notion, BambooHR, Salesforce, Motion/Reclaim.
- Deputy "members confirm shifts after publish" and BambooHR weekend counting were not confirmed by a source. The Chrome Ctrl+T sources are old bug threads, not current Chromium docs.
- No native "AI shift handover" or "round-robin task assignment" product was found; both stay marked unclear.
- Whether Settings › Section names renames sidebar items was not traced. `src/apps` (admin, portal) and `dist` were not read.

## Sources

- [Deputy: shift swaps and offers](https://help.deputy.com/hc/en-au/articles/4688726501135)
- [Deputy blog: shift trading](https://www.deputy.com/blog/when-i-cant-work)
- [Deputy blog: manager approvals for open shifts](https://deputy.com/blog/ensure-the-most-suitable-employee-fills-your-open-shift)
- [Deputy: building a schedule, templates](https://help.deputy.com/hc/en-au/articles/4688731978639)
- [Deputy blog: auto-scheduling](https://www.deputy.com/blog/roster-juggle)
- [Deputy: approving timesheets](https://help.deputy.com/hc/en-au/articles/4689459710351)
- [Deputy: timesheets](https://deputy.com/timesheets)
- [Deputy: time clock](https://www.deputy.com/features/time-clock)
- [Deputy: sending News Feed posts](https://help.deputy.com/hc/en-au/articles/4689392516495-Sending-News-Feed-posts)
- [When I Work: schedule flexibility](https://help.wheniwork.com/articles/giving-your-team-schedule-flexibility)
- [When I Work: bid on OpenShifts](https://help.wheniwork.com/articles/bid-on-openshifts-android)
- [Microsoft Teams Shifts: request open shifts, swap or offer shifts](https://support.microsoft.com/en-gb/office/request-open-shifts-swap-or-offer-shifts-in-shifts-50920ad2-a0e7-4f4a-aeb8-adf57d3b0c88)
- [Linear: inbox](https://linear.app/docs/inbox)
- [Linear: snooze](https://linear.app/docs/snooze)
- [Linear: navigating Linear](https://linear.app/enablement/guides/navigating-linear)
- [Asana: scheduling tasks with start dates, due dates and times](https://help.asana.com/s/article/scheduling-tasks-using-start-dates-due-dates-and-times)
- [Asana: My Tasks tips](https://asana.com/resources/asana-tips-my-tasks)
- [Asana: inbox](https://help.asana.com/s/article/inbox)
- [Asana: progress, status and connecting work to goals](https://help.asana.com/s/article/progress-status-and-connecting-work-to-goals)
- [Notion: inbox and notifications](https://www.notion.com/help/updates-and-notifications)
- [Todoist: task Quick Add](https://www.todoist.com/help/articles/use-task-quick-add-in-todoist-va4Lhpzz)
- [Todoist: recurring due dates](https://todoist.com/help/articles/set-a-recurring-due-date)
- [Slack: set your status and availability](https://slack.com/intl/en-gb/help/articles/201864558-Set-your-Slack-status-and-availability)
- [Intercom: manage teammate inbox status](https://www.intercom.com/help/en/articles/6522874-manage-teammate-inbox-status)
- [Intercom: automatic away mode](https://www.intercom.com/help/en/articles/6899988-automatic-away-mode)
- [Zendesk: creating custom unified agent statuses](https://support.zendesk.com/hc/en-us/articles/4410525357594-Creating-custom-unified-agent-statuses)
- [Zendesk: about unified agent statuses](https://support.zendesk.com/hc/en-us/articles/5133523363226-About-unified-agent-statuses)
- [Zendesk WFM: manager guide](https://support.zendesk.com/hc/en-us/articles/6514633060634-Getting-started-with-Zendesk-WFM-Manager-guide)
- [Salesforce: queue assignment for tasks](https://admin.salesforce.com/blog/2020/learn-moar-in-spring-20-with-queue-assignment-for-tasks)
- [HubSpot community: round robin task assignment in workflow](https://community.hubspot.com/t/round-robin-task-assignment-in-workflow/121739)
- [Reclaim: Motion vs Reclaim](https://reclaim.ai/blog/motion-vs-reclaim)
- [Morgen: Motion vs Todoist](https://www.morgen.so/blog-posts/motion-vs-todoist)
- [BambooHR: request time off](https://bamboohr.screenstepslive.com/m/61968/l/640810-request-time-off)
- [BambooHR: set up onboarding and offboarding](https://bamboohr.screenstepslive.com/m/53914/l/587615-set-up-onboarding-and-offboarding)
- [BambooHR: onboarding task and notification updates](https://www.bamboohr.com/product-updates/onboarding-task-and-notifications-updates)
- [Model Context Protocol: sampling](https://modelcontextprotocol.info/specification/2025-06-18/client/sampling/)
- [eesel: AI for shift handover](https://www.eesel.ai/blog/ai-for-shift-handover)
- [eesel: Zendesk Copilot side panel and summaries](https://www.eesel.ai/blog/zendesk-copilot-side-panel-and-summaries)
- [Mozilla bug 735113: reserved shortcuts (Ctrl+T)](https://bugzilla.mozilla.org/show_bug.cgi?id=735113)
- [Chromium blink-dev: browser shortcuts in fullscreen](https://groups.google.com/a/chromium.org/g/blink-dev/c/wlRDnLbyVlk)
