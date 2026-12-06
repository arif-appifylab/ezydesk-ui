# Audit: Calendar and meetings, booking page, meeting room, team docs

Read-only audit, code reading only; the app was not run.

Files read in full: `src/pages/calendar/{index,Week,Month,Bookings,Setup,Recordings}.jsx` + `data.js`, `src/pages/booking/index.jsx`, `src/pages/meeting/index.jsx`, `src/pages/docs/{index.jsx,data.js}`, `DESIGN.md`, `nav.js`, `menu.js`. CSS files were only grepped (media queries, layout rules). Link targets verified by reading: `crm/links.js`, `projects/toast.js`, `inbox/Conversation.jsx` (schedule/booking code), `inbox/meetingParts.jsx`, `inbox/ContactPanel.jsx`, `home/calData.js`, `layout/parts.jsx`, and the query-param readers in `tickets/RequestList`, `crm/Contacts`, `crm/Records`, `projects/Space`, `inbox/index`.

## A. Feature inventory and realism

Verdict key: **R** = Realistic, **U** = Unrealistic, **?** = Unclear.

### A1. Calendar (`calendar/Week.jsx`, `Month.jsx`)

- Week / Work week / Month views, Today, prev/next, mini month, now-line. **R** (Google Calendar, Outlook).
- Calendar list with show/hide per calendar (own, Google, Outlook, task blocks, team). **R** (Google Calendar).
- Two-way sync label "Synced 2 min ago", external events read-only. **R** (Calendly/Cal.com connected calendars).
- Task blocks from My calendar shown live on the work calendar, with drawer linking back. **R** (Google Calendar Tasks, Motion-style time blocking); the data really is shared (`useBlocks`/`useTasks`).
- Team availability view: per-person shift band + busy blocks for today. **R** as a concept (Outlook Scheduling Assistant, Google "Find a time"); showing shifts in it is **?** (see shift rule below).
- "Booking slots only open when a member is on shift and free" / "Round-robin skips members who are off shift, on leave or busy" / Availability "Limit to my shift", "Block approved leave". **?** I could not find a scheduling product that reads a shift roster. Closest: Microsoft Bookings takes availability from Outlook calendars; Cal.com has out-of-office. Feasible because shifts live in the same product, but no vendor reference found.
- Month view all-day chips for team leave and shift changes. **R** (Google Calendar out-of-office / working location; Outlook shared calendars).
- New meeting dialog (title, day, start, video type, guests, link to contact/deal/request/card, agenda). **R** in concept (HubSpot meetings associate to records). **U** in detail: fixed 30 min, current week only, no end time/recurrence; linking to a contact turns it into "Booked · Consultation" and the drawer then shows invented "Booking answers" for a meeting nobody booked; Deal/Request/Card links are dropped on save.
- Event drawer: type chips, time, location, attendees, CRM box, booking answers, Cancel / Reschedule / Join or View notes. **R**. **U** details: every Google Meet event shows the same link (meet.google.com/xqv-hzpe-kta); booking answers are hard-coded per type; CRM box claims "posted as a note in their chat thread" for every contact.
- Reschedule dialog "Move and notify guests". **R** (Calendly host reschedule). Limited to current week.
- Cancel meeting: one click, no confirm, no reason. **U** vs every scheduler (Calendly/Cal.com ask for a reason and confirm); also inconsistent with Bookings, which has a cancel dialog.
- Join on a native event opens `/meeting/room`; only e13 carries a room id, so every other event opens the "Acme CRM demo · Kite HQ" room. **U** (wrong meeting).
- Deep links `?event=`, `?new=1&with=&where=`. **R**.

### A2. Bookings (`calendar/Bookings.jsx`)

- Tabs Upcoming / Unconfirmed / Past / Cancelled, grouped by day, search, host filter. **R** (Cal.com bookings uses the same tabs).
- Confirm / Decline for unconfirmed bookings. **R** (Cal.com "Requires confirmation"). But Event types has no "requires confirmation" setting, so nothing in the prototype can produce an unconfirmed booking: orphan feature.
- Cancel dialog with reason + rebooking link. **R** (Calendly).
- Reschedule dialog "Ask invitee to pick a new time / Move to a specific time". **R**; but "Move to a specific time" shows no date/time fields.
- Mark as no-show + automatic rebooking email. **R** (Calendly "Mark no-show", rebooking email on paid plans). No undo (Calendly has undo).
- Source column (Chat /book-call, Routing form, Personal link, Client portal, Sequence email, Booking page). **R** (Calendly/HubSpot track source).
- Reminder status line (email, SMS, chat-thread reminder). Email/SMS **R** (Calendly workflows, Twilio SMS). "Chat thread note 1 hour before" **?** (no reference found; plausible only because chat is in-product).
- Group booking row "6 of 10 seats". **R** (Cal.com seats, Calendly group events). No attendee list; Reschedule on it sends a "link" to the string "Group · 6 of 10 seats".
- Past menu: Open notes, Open contact, Book follow-up. **R**.

### A3. Event types (`calendar/Setup.jsx` EventTypes)

- List with slug, duration, location, assignment, members, monthly count, on/off switch, copy link; team page + personal link. **R** (Calendly, Cal.com).
- Hidden event type shared by link only. **R** (Calendly secret events).
- Drawer tabs Details / Limits / Questions / Team / Reminders. **R**.
- Limits: buffers, minimum notice, booking window, max per day per host, slot interval, cancellation policy, availability schedule. **R** (Calendly, Cal.com).
- Assignment: round-robin, priority, skill, account owner, collective. **R** (Calendly round robin with priority and Salesforce owner lookup; Cal.com attribute/skill routing with weights). "Routing form" and "Group" listed as assignment methods: **U** (a routing form is an entry point and group is a capacity setting, already a separate switch in Details).
- Per-member priority. **R** (Calendly, Cal.com).
- Reminders: confirmation, 24h email, 1h SMS, host notification, follow-up with AI summary. **R** (Calendly workflows; Zoom AI Companion / Fathom send summaries). Chat-thread note: **?**.
- "Google Meet: AI notes are added when the recording syncs". **?** (third-party notetakers normally join as a bot or use Meet's own Gemini notes; "recording sync" from Drive is plausible but I found no product doing exactly this).
- Meeting polls (list, New poll, votes, best time, Booked). **R** (Calendly Meeting polls). In the prototype New poll creates a canned poll with no dialog and rows only toast.

### A4. Availability

- Named schedules (Working hours / Weekend support), weekly ranges with multiple ranges per day, timezone, date overrides. **R** (Calendly, Cal.com).
- Connected calendars: check for conflicts, "add new bookings to", sync task blocks to external calendar, show external events on My calendar. **R** (Calendly/Cal.com; task sync like Motion/Reclaim).
- From Team & Shifts checkboxes. **?** (as above).

### A5. Routing forms

- Questions, ordered routes "first match wins", fallback "Otherwise", route to event type + assignment, live test panel. **R** (Calendly routing forms, Cal.com routing forms).
- Route on CRM field ("Existing customer → account owner from CRM", "Contact status = VIP"). **R** (Calendly Salesforce lookup; HubSpot ownership lookup in Calendly not confirmed by my search).
- Submissions count. **R**. No submissions list.

### A6. Recordings and notes

- Recording list with search and source filter; player; AI summary, decisions, action items with owner/due, transcript with speakers and timestamps. **R** (Fathom, Fireflies, Otter, Zoom AI Companion).
- "Create task" from an action item; "Task in My work". **R** in concept (Fathom → HubSpot tasks). In the prototype no task is created. **U** detail: action item a3 is owned by the customer (Priya Mehta) and offers "Create task" for her; real tools only assign tasks to workspace users.
- Synced to CRM timeline, chat thread note, tasks. **R** (Fathom/Fireflies CRM sync).
- AI suggests a deal stage move with one-click Move. **R** (HubSpot deal progression / Smart Deal Progression; Read.ai CRM recommendations).
- Download mp4 + txt; workspace-only share link; show in client portal; send summary in follow-up email. **R**.
- Data contradictions (**U**): m4 "Consultation · Ana Lopez, 15 Nov 11:00" is a Sunday, host Tanvir whose shift is 14:00–22:00, although slots "only open on shift" and weekends are off; m2 summary says "charged twice" while docs call request #1042 "November invoice $40 too high after plan change".

### A7. Customer booking page (`booking/index.jsx`)

- Event type list (portal entry), month grid + slot list, timezone select, 12h/24h toggle, form, add guests, confirmation with add-to-calendar, reschedule, cancel with reason, "Book a new time". **R** (Calendly, Cal.com).
- Prefilled name/email for portal client. **R**. Prefilled "Priya Mehta" for an anonymous website visitor: **R** only if passed in the link (Calendly prefill); otherwise **?**.
- Host changes with the "Which product?" answer (Acme Pay → Arif) AFTER the time was picked. **U**: the slot shown belonged to another host's availability; Calendly/Cal.com route before showing times. The admin routing form "Book a demo" (3 questions first) is not what this page does.
- Slots: same 9 UTC times every weekday for every event type, 45 min apart. **U** against the product's own rules: demo slots at 11:45/12:30 UTC are 17:45/18:30 Dhaka, after Sara's 09:00–17:00 shift; 06:00/06:45 UTC fall in the 12:30–13:30 lunch gap of the Working hours schedule; Friday afternoon is offered though Friday ends 13:00; Rafi's approved leave on Fri 27 Nov is bookable for his event types; dates run to 31 Dec though the limit is "Next 30 days"; interval ignores "Every 30 min".
- Catalogue mismatch (**U**): page offers Product demo 45, Onboarding call 30, Support call 20; admin has Support call 30, Onboarding 60, plus Consultation and Onboarding workshop that are switched on but absent. Four different URLs for the same page: book.acme.com (footer), acme.ezydesk.com/book, acme.ezydesk.com/demo, acme.ezydesk.com/book/demo.
- Reminder copy "email 1 hour before" vs event type reminders (email 24h, SMS 1h, chat 1h). **U** (contradiction). No phone field though SMS reminders are claimed.
- "The link opens 10 minutes before the start" next to an always-live Join button. **U** (contradiction). The setting itself is **R** (Zoom lets participants join N minutes early; official doc not found in my search).
- "Team size" asked for support and onboarding calls too. **?** (harmless, odd).
- Reschedule skips confirmation (picking a time goes straight to "Meeting rescheduled"). **?** (Calendly asks to confirm).

### A8. Meeting room (`meeting/index.jsx`)

- Lobby with camera preview, mic/cam toggles, device pickers, who is in the call, recording notice. **R** (Google Meet green room, Zoom).
- Room: tiles, active speaker ring, mute, camera, screen share, captions, raise hand, record toggle (team only), leave, timer, people count. **R**.
- Side panel: chat, live AI notes + action items, live transcript, team-only CRM context with deal stage picker. Chat/transcript/AI notes **R** (Zoom AI Companion, Meet "Take notes for me", Otter live transcript). CRM in call **R** (HubSpot App for Zoom Meetings shows participants' contact records in the meeting). Changing deal stage from inside the call **?** (HubSpot app documents contact records and notes; deal editing not confirmed).
- Guest view (`?as=guest`): no CRM, no notes, no record control, sees transcript. **R**.
- Team end screen: summary, decisions, action items, "saved to CRM timeline, chat thread note, N tasks", update deal, recording processing, shared with guest. **R** in concept (Zoom AI Companion summary, HubSpot recommended next steps).
- Guest end screen: thumbs call-quality rating, book another call / back to portal. **R** (Zoom, Meet end-of-call feedback).
- Contradictions (**U**): meeting "Tue 17 Nov 11:00–11:45" is already 18:42 in with chat stamped 11:12 while the app's "now" is 10:40; no such event exists on the calendar (Sara's Tuesday demo is Northwind at 15:00; Priya's demo is Thu 19); deal shown as "currently Demo" while `crm/data.js` d1 and Recordings say Proposal since 12 Nov; lobby says "Priya and Sara are in the call" for every viewer. Recording/notes "Shared with Priya Mehta" automatically, including internal notes like lead score context and "Interested in Business plan", while Recordings says share links are workspace-only and "Show in client portal" is off by default.
- Stop recording hides the chip but the transcript, AI notes and "Recording: Processing…" continue. **U**.
- Manual notes typed by the agent are appended under "AI notes · updating live". **U** (mislabelled).

### A9. Team docs (`docs/index.jsx`)

- Spaces, nested page tree with search, breadcrumbs, owner, last edited. **R** (Confluence, Notion, Slite).
- Block editor: headings, lists, callout, code, table, slash menu, table of contents. **R** (Notion, Slite).
- Verified badge with review date / "Review due". **R** (Notion page verification, Slite verification).
- Page visibility Private / Team / Department / Org. **R** (Confluence restrictions, Notion teamspaces).
- Presence "editing" avatars. **R**. Shown identically on every page, including brand-new and private ones: **U**.
- Comments rail with quoted text, assignee, replies, resolve. **R** (Confluence inline comments, Notion). No way to create a quoted/inline comment or reply.
- Ask AI: summarize, find action items, question across all docs with source tags. **R** (Slite Ask, Notion AI). Every free question returns the same refund answer.
- Version history with restore. **R** (Confluence, Notion). Same four versions for every page.
- Embedded live card list from a board. **R** (Confluence Jira Issues macro, Notion linked database). Labelled "live" but it is a static copy.
- Linked request / contact / incident / card chips. **R** (Confluence smart links).
- Action items block → "Create task" / "Turn all into tasks". **R** (Confluence tasks, ClickUp Docs). Toast only.
- Create cards from selected text. **R** (Confluence "Create Jira issue" from highlighted text). Toast only.
- Publish a copy to the knowledge base. **R** in concept (Confluence space as Jira Service Management knowledge base; not verified by my search). No article is created.
- Duplicate, Export as PDF. **R**.
- Templates gallery, preview, Use template, New template. **R** (Notion, Confluence). Nothing is created from the Templates space.

## B. Improvements (each tied to a shipping product)

### Scheduling

1. "Requires confirmation" switch on the event type (Limits tab), so the Unconfirmed tab has a source; show "Requires confirmation" on the booking page. Cal.com. <https://cal.com/help/event-types/how-to-requires>, <https://cal.com/features/requires-confirmation>
2. Run the routing form before the slot picker on `/booking/demo` and route to host/event type first; fall back to round-robin when no owner matches. Calendly routing + Salesforce lookup. <https://help.calendly.com/hc/en-us/articles/16481867519767>
3. Undo for "Mark as no-show", and stop post-meeting messages for no-shows. Calendly. <https://help.calendly.com/hc/en-us/articles/4402509436823>
4. Reconfirmation reminder ("confirm you are still attending") in the Reminders tab. Calendly workflows. <https://calendly.com/help/workflows-overview>, <https://calendly.com/blog/guide-calendly-reminders>
5. Out-of-office with redirect to a teammate, in Availability (today leave only blocks slots). Cal.com. <https://cal.com/blog/v-3-9>
6. Round-robin weights, with no-shows not counted against a member, and "pick a different host when rescheduling" / reassign host on a booking. Cal.com release notes. <https://cal.com/blog/v-4-4>, <https://website.cal.com/blog/v-5> (I did not pin which of the two posts carries each item.)
7. Let the invitee overlay their own calendar on the slot picker; let the host rank preferred times. SavvyCal. <https://savvycal.com/meeting-scheduler>
8. Booking card rendered inside the chat widget from a booking link (availability appears in the chat window). Calendly for Intercom. <https://help.calendly.com/hc/en-us/articles/360015832974>, <https://calendly.com/blog/calendly-for-intercom> (EzyDesk already has a slots card in the inbox; the gap is that the picked slot never reaches Bookings or the calendar, see C.)
9. SMS consent text and optional phone field on the booking form when SMS reminders are on. Calendly (Twilio, opt-in, phone cannot be required). <https://calendly.com/help/workflows-overview>

### Meeting room

10. Waiting room / admit guests one by one, and host "admit all". Zoom. <https://carleton.ca/zoom/using-zoom-and-its-features-2/> (third-party guide; Zoom's own article not retrieved)
11. In-call AI questions with presets "Catch me up", "What are the action items?", usable after the call too; host controls who can ask. Zoom AI Companion. <https://news.zoom.com/ai-companion-2-0-launch/>, <https://help.unlv.edu/TDClient/33/IT-Support-Portal/KB/Article/1760/Zoom-AI-Companion-Questions>
12. "Send notes to" choice (host only / internal / all invitees) set when notes start, instead of always sharing with the guest. Google Meet "Take notes for me". <https://workspaceupdates.googleblog.com/2024/08/take-notes-for-me-google-meet-gemini.html>
13. CRM panel for every meeting whose guest matches a contact (not only the demo), with notes written to the contact record at the end. HubSpot App for Zoom Meetings. <https://knowledge.hubspot.com/integrations/use-the-hubspot-app-for-zoom-meetings>

### Recordings and notes

14. Review / edit / approve / reject suggested CRM updates after the call (stage, close date), instead of a single Move button and an end-screen select. HubSpot. <https://knowledge.hubspot.com/meetings-tool/review-recommended-next-steps-for-deals>, <https://www.hubspot.com/products/sales/smart-deal-progression>; Read.ai does the same: <https://support.read.ai/hc/en-us/articles/41658728249107>
15. Clips / highlights cut from the transcript and shareable; notes that jump to the moment in the recording. Fathom, tl;dv. <https://www.fathom.ai/product>, <https://tldv.io/blog/tldv-vs-otter/>
16. "Ask" across all recordings with answers linking to the moment. Fathom (Ask Fathom). <https://www.fathom.ai/product>
17. Speaker talk time and talk-to-listen ratio per recording; topic trackers across meetings (feeds Reports › Meetings). Fireflies. <https://guide.fireflies.ai/articles/2608597716-understand-fireflies-analytics-and-conversation-intelligence>
18. Push action items as CRM tasks on the contact/deal, not only My work. Fathom HubSpot app. <https://ecosystem.hubspot.com/marketplace/apps/ai-notetaker-by-fathom>

### Docs

19. "Verify" action with an expiry (until date or indefinitely), owner notified on expiry, check mark in search and mentions. Notion. <https://www.notion.com/help/wikis-and-verified-pages>
20. Ask AI filtered to verified docs; verified docs ranked first; statuses verified / needs verifying / expired. Slite. <https://slite.com/ask>, <https://slite.com/blog/the-trust-engine>
21. Create-card popover on text selection (prefills title, choose board/type, inserts the card link back into the page; from a table, one card per row). Confluence. <https://confluence.atlassian.com/confcloud/use-jira-applications-and-confluence-together-724765436.html>, <https://community.atlassian.com/t5/Confluence-articles/Creating-Jira-tasks-in-Confluence-is-now-new-and-improved/ba-p/2843224>
22. Embedded card list with single / list / count modes that reads the board. Confluence Jira Issues macro. Same URL as 21.
23. Backlinks list and suggested edits (propose, diff, accept/reject). Notion (seen only via its developer changelog, not the end-user help page). <https://developers.notion.com/page/changelog>

## C. Connections

### Inbound to this area

| From | Link | Status |
|---|---|---|
| Inbox › Schedule meeting (`Conversation.jsx` scheduleMeeting) | pushes into `EVENTS`, card links `/calendar/week?event=<id>` | Works: `Week.jsx` reads `?event`, opens month view + drawer. But the event is not added to Bookings, and Home › My calendar builds `DAY_EVENTS` once at module load (`home/calData.js`), so it does not appear there if that module was already loaded. Any time/date is accepted; times outside 08:00–20:00 render off the week grid. |
| Inbox › Send booking slots (sendBooking) | customer "books" after 6 s | Broken: only adds to the contact's linked meetings; nothing is written to `EVENTS` or `BOOKINGS`, though Bookings lists "Chat · /book-call" as a source. |
| Inbox › Start meeting now (MeetingCard) | `/meeting/room` in new tab | Broken context: opens the fixed Kite HQ demo, no m/host/guest params. |
| Inbox ContactPanel linked meetings | `/calendar/week?event=`, else `/calendar/recordings` or `/calendar/week` | Works with event id; without one it lands on the default recording (m1) or the plain week. |
| CRM contact › "Schedule with Google Meet" | `/calendar/week?new=1&with=&where=meet` | Works (prefills New meeting). The saved meeting lives only in Week's local state: gone after navigating away, never reaches the CRM timeline it promises. |
| CRM contact › "Start EzyDesk meeting now" | `/meeting/room` | Broken context (always the Kite demo). |
| CRM contact › Next meeting | `/calendar/week?event=` | Works. |
| CRM contact timeline / Records › Recording, Transcript | `/calendar/recordings?id=&tab=transcript` | Works (Recordings reads id and tab). |
| CRM contact › send booking link | toast + timeline row with acme.ezydesk.com/book/demo | Toast only. |
| Home › My work / My calendar "Join" | `/meeting/room` | Broken context. |
| Home › My calendar event | `/calendar/week?event=`; "Manage calendar connections" → `/calendar/availability` | Works. |
| Home task w5 "Action item · Export walkthrough, 16 Nov" | `/calendar/recordings` | Broken: no id and no such recording; opens m1 Kite HQ. calData "Open meeting notes" same. |
| Home task w11 | `/calendar/week` | Works loosely (no event id). |
| Topbar Create › Meeting (`layout/parts.jsx`) | success dialog → `/calendar/week` | Broken: nothing is added to the calendar. |
| Requests detail, board card drawer, incidents "Start meeting" | `/meeting/room` | Broken context; nothing is logged back on the request/card/incident. |
| Chat widget booking card | `#/meeting/room?as=guest&when=`; Reschedule → `#/booking/demo` | Works (room reads as/when). Reschedule opens a fresh booking, not the existing one. |
| Client portal | `/booking/demo?from=portal`; `/meeting/room?as=guest&m=checkin\|training` | Works (both read their params; rossi org inferred from m). |
| Integrations (google/outlook) | `/calendar/availability` | Works. |
| Event types / Bookings › preview | `/booking/demo` | Works, but the booking page has no way back to the dashboard. |
| Search record "Refund policy", Announcements "Open Refund runbook", home/links "Doc…" | `/docs/support` | Works by accident: the space opens on Refund runbook by default. |
| Team › Goals doc link "Shift handover guide" | `/docs/support` | Broken: docs has no page parameter, opens Refund runbook. |
| Board card drawer "Doc · x" | `/docs/engineering` | Broken: always opens Queue backlog. |
| Incidents › Runbook · Queue backlog | `/docs/engineering` | Works by accident (default page). |
| Incidents history › Start review from template | `/docs/templates` | Works (gallery); no template preselected and creating from there makes nothing. |
| Team chat messages mentioning "the doc", "Refund runbook" (`messages/data.js`) | plain text | Missing: no doc link/unfurl, no "share doc to channel". |

### Outbound from this area

| From | Link | Status |
|---|---|---|
| Calendar drawer › Open contact; Bookings invitee name; Recordings CRM timeline | contactHref → `/crm/contacts?id=` (or `?q=`) | Works. |
| Calendar drawer › View notes; Bookings › Open notes | `/calendar/recordings?id=` | Works; unrecorded → toast. |
| Bookings › Book follow-up | `/calendar/week?new=1&with=&where=` | Works (local only, as above). |
| Calendar/Bookings › Join (native) | `/meeting/room` (`?m=checkin` only for e13) | Broken context for all other events. |
| Task block drawer | linked item href; `/home/calendar` | Works. |
| Availability › Manage in Integrations | `/integrations/connected` | Works. |
| Recordings › chat thread note | threadHref → `/inbox/<view>?thread=` | Works (`inbox/index.jsx` reads thread). |
| Recordings › deal name; Move stage | dealHref → `/crm/deals?id=`; mutates `DEALS` in place | Works in-session (`Records.jsx` reads id). |
| Recordings › "Task in My work", "Create task", "N tasks created" | none | Broken: no task is written to the task store (no saveTask import anywhere in calendar/meeting/docs) and there is no link to My work. |
| Recordings › Show in client portal / follow-up email switches | none | Broken: no handler; the portal lists its own PAST data. |
| Meeting room › Open contact in CRM | `/crm/contacts` (no id) | Broken: lands on the list, and leaves the live call in the same tab. |
| Meeting room › deal stage (panel and end screen) | local state | Broken: never reaches `DEALS`; contradicts Recordings. |
| Meeting end › "Saved to CRM timeline, chat thread note, 3 tasks in My work" | text | Broken: nothing written. |
| Meeting end › Open in Recordings and notes | `/calendar/recordings` | Broken: the meeting just held is not in `RECORDINGS`; opens m1. |
| Meeting end › Return to home screen | `/home/my-work` | Works. |
| Guest end › Book another call / portal | `#/booking/demo`, `portal.html#/meetings` | Works. |
| Booking page › Join meeting | `#/meeting/room?as=guest&m=&host=&when=(&org)` | Works (all four params are read). |
| Booking page › Confirm / reschedule / cancel | local | Broken as a connection: nothing appears in Bookings, the calendar or the contact. |
| Docs › embedded card rows, Card chips | cardHref → `/projects/<space>?card=` | Works (`Space.jsx` reads card). |
| Docs › Request chips | `/tickets/all-open?id=` | Works (RequestList reads id; note `crm/links.js` uses `?request=`, also read). |
| Docs › Contact chip | `/crm/contacts?q=` | Works. |
| Docs › Incident chip | `/incidents/active` or `/history` | Works loosely (no incident id). |
| Docs › Create task / Turn all into tasks | toast | Broken: no task created. |
| Docs › Create cards from selected text | toast + `/projects/triage` | Broken: no card created. |
| Docs › Publish copy to knowledge base | toast + `/kb/articles` | Broken: no article created. |

### Missing connections a real product would have

- Bookings ↔ Calendar: `BOOKINGS` and `EVENTS` are separate lists with no shared id. Cancelling/rescheduling in one does not change the other; a booking row cannot open its calendar event and vice versa.
- Booking row → source conversation or routing-form answers; routing form → its submissions/bookings.
- Recording → its calendar event/booking; request numbers in summaries (#1042, #1030) are plain text.
- Calendar leave / shift chips → `/team/leave`, `/team/schedule`; Availability "From Team & Shifts" → shift schedule.
- Meeting room for a request/card/incident: no context passed, no result logged back.
- Docs: no link to a specific page from anywhere (no `?doc=` parameter); no meeting-notes doc generated from a recording; docs "Meeting notes" pages are unrelated to Recordings and notes.
- Event types "Follow-up template" (Demo recap, Booking link) is not linked to CRM › Templates.
- Reports › Meetings (`reports/Work.jsx`) has no drill-through to Bookings or Recordings (grep found no navigation there; file not read in depth).

## D. UX issues

### State that is lost or fake

- `Week.jsx` keeps events in local useState: new meetings, reschedules and cancellations vanish on leaving the page; meetings scheduled from the inbox persist. Two behaviours for the same action.
- Event type drawer: edits apply live through set(); "Close" does not revert, so "Save" does nothing. Limits, Type, Assignment and Reminders are uncontrolled and reset when you switch tabs. Assignment never updates the row. The Questions list is one state shared by all event types (deleting a question on one deletes it everywhere). Members can be added but not removed. New types all get slug "new-event". No delete or duplicate.
- Availability: time inputs are uncontrolled free text (no validation, not in state); removing the first of two ranges leaves the wrong times on screen (index keys + defaultValue); "Add range" always inserts 18:00–19:00; "Add" override always inserts "Thu 24 Dec" with no date picker; Weekend support switches toggle visually but are ignored; no way to add or rename a schedule; Save is a toast.
- Routing: New form, Add question add canned content; questions and routes cannot be edited, deleted or reordered; the test panel is hard-coded for the two seeded forms (the VIP route can never be hit; new forms ignore their own rules).
- Recordings: action checkboxes, sharing switches and stage are not persisted; play button has no handler of its own (the whole player div toggles), icon never changes to pause, no seek, transcript lines do not seek; "Edit before sharing" has no edit control.
- Docs: contentEditable edits and inserted blocks are dropped when you switch page; title edits do not update the tree or breadcrumb; new pages are always root-level; blocks cannot be deleted or moved; the slash command is a separate input at the bottom, not in the text; todo "check" is a non-interactive span.
- Meeting room: device selects, action-item checkboxes and deal stage are throwaway; Rejoin keeps a timer that ran from 18:42.

### Dead or toast-only controls

- Meeting polls rows; New poll (no dialog). Recordings Download. Docs Export PDF, version Restore, Create task, Create cards, Publish to KB, Use template/New template in the Templates space (the "Open Support" notice leads to a space where the page does not exist). Bookings "Open notes" on unrecorded meetings. Availability calendar switches (two have no handler). Docs AI source tags not clickable. Verified chip has no verify action. Calendar: no edit of title/guests on any event; external and focus events have no actions at all.
- Calendar double-click on a day opens New meeting but ignores the day and hour clicked. No drag to create, move or resize, although Home › My calendar has it.
- Team availability view: prev/next/Today and mini-month clicks do nothing visible (always "Tuesday, 17 November"), yet they change the hidden week offset.

### Inconsistent patterns

- Cancel: one-click in the calendar drawer vs confirm dialog with reason in Bookings. Reschedule: date/time picker in the calendar vs "send request" in Bookings. Secondary button says "Close" in Bookings reschedule and event type drawer, "Cancel" elsewhere.
- Three feedback mechanisms: useFlash (calendar), useToast (docs), custom `.docs-notice` bar (docs templates). DESIGN specifies one toast, with Undo where possible; none of the destructive actions here (cancel meeting, decline booking, mark no-show, resolve comment) offers Undo.
- "My Work" (docs toasts, `nav.js` label) vs "My work" (recordings, `menu.js`): sentence-case rule.
- Booking page calls the room "Acme video meeting"; the dashboard calls it "EzyDesk meeting"; inbox card says "native meeting".
- Recordings and Bookings are sibling pages but one is a master-detail layout with no page tabs and the other a tabbed list; Bookings rows are not clickable and have no detail view.
- CRM context panel exists only for the demo meeting, though event type copy promises it for every native meeting.

### DESIGN.md breaches

- Click handlers on divs (Accessibility rule): `.cal-et` rows (`Setup.jsx`), `.cal-player` (`Recordings.jsx`), `.docs-node` tree rows and `.docs-embed-row` (`docs/index.jsx`), `.cal-day` onDoubleClick.
- Rule 3 (don't repeat): event type rows show a "Hidden" chip next to the off switch; Week drawer shows "Completed · notes ready" chip plus a "View notes" button; meeting room shows the timer twice (top bar and controls).
- Rule 2 (one primary per area): Recordings has a primary "Move" in the deal panel plus the docs/kit primary patterns are fine; Bookings' only primary is "View booking page", which is not the main action of the page; Docs comments and Ask AI each use a primary inside the same rail while the bar may hold "Use template" primary.
- Dialog rule (title + one-sentence description + named action): cancel meeting has no dialog; "Save" on the event type drawer and Availability is not specific.
- Empty states: Recordings list has none when search/filter returns nothing (and the detail pane still shows the hidden selection); docs tree search has none; Routing has none for a form with no routes; week view empty text is a muted line, not `.ez-empty`.
- Icons: many lucide icons in `meeting/` and `booking/` lack aria-hidden; sizes 10 and 12 with strokeWidth 2/2.2 in Week/Month task chips (rule: always 1.8).

### Phone / narrow screens (from CSS reading, not tested)

- Calendar: under 1100px the whole side column (mini month and calendar toggles) is display:none with no replacement; the week grid stays 7 columns with a 52px gutter (no day view); month cells have a 112px minimum row and three chips per cell; the header holds a four-option switcher plus a primary button.
- Team availability rows are 150px + min 480px: horizontal scroll inside the card.
- Bookings rows wrap, but the fixed 130px time column and three action buttons stack awkwardly; event type rows put switch, copy and avatars on separate wrapped lines.
- Recordings: list stacks above the player under 1100px, so the selected recording is below a full list.
- Docs: under 700px the tree takes up to 40% height above the page; the top bar carries permission button + four icon buttons + breadcrumb; the rail becomes a full-width overlay; wide tables depend on `.docs-table` overflow (not verified).
- Meeting room: side panel drops under the stage at a fixed 360px; up to nine round controls wrap onto two rows at 640px.
- Booking page is the best adapted (single column under 700px).

## Not checked / limits of this audit

- Nothing was run in a browser; all behaviour is from reading code. Mobile findings come from media queries only.
- `calendar.css`, `booking.css`, `meeting.css` and `docs.css` were grepped, not read line by line; hard-coded colour/gradient grep found none.
- Portal recordings/meetings data source and Reports › Meetings were only skimmed.
- Web checks that came back without a first-party source: shift-roster-driven booking availability (no product found), Zoom waiting room / join-before-host minutes (third-party guide only), Notion backlinks and suggested edits (developer changelog only; synced blocks not confirmed), Confluence inline comments / version compare / space-as-knowledge-base (not returned by search), Calendly HubSpot owner routing (sources disagree), click-transcript-to-seek in Otter/Fathom/Fireflies (not confirmed; tl;dv timestamps confirmed), Cal.com weights/reassign (confirmed in release notes, exact post not pinned).

## Sources

- [Calendly: Routing with Salesforce lookup](https://help.calendly.com/hc/en-us/articles/16481867519767)
- [Calendly: How to mark no-shows for meetings](https://help.calendly.com/hc/en-us/articles/4402509436823)
- [Calendly: Workflows / automations overview](https://calendly.com/help/workflows-overview)
- [Calendly: Reduce no-shows with meeting reminders](https://calendly.com/blog/guide-calendly-reminders)
- [Calendly + Intercom (help)](https://help.calendly.com/hc/en-us/articles/360015832974)
- [Calendly for Intercom (blog)](https://calendly.com/blog/calendly-for-intercom)
- [Cal.com: How to set up requires confirmation](https://cal.com/help/event-types/how-to-requires)
- [Cal.com: Requires confirmation feature](https://cal.com/features/requires-confirmation)
- [Cal.com v3.9](https://cal.com/blog/v-3-9)
- [Cal.com v4.4](https://cal.com/blog/v-4-4)
- [Cal.com v5.1](https://website.cal.com/blog/v-5)
- [SavvyCal meeting scheduler](https://savvycal.com/meeting-scheduler)
- [Microsoft Bookings external staff availability (Anser)](https://www.anser.com/resources/microsoft-bookings-external-staff-availability)
- [Microsoft Shifts availability (Tech Community)](https://techcommunity.microsoft.com/blog/microsoftteamsblog/microsoft-shifts-availability--import-schedule-from-excel/4104192)
- [Fathom product](https://www.fathom.ai/product)
- [Fathom AI Notetaker on HubSpot marketplace](https://ecosystem.hubspot.com/marketplace/apps/ai-notetaker-by-fathom)
- [Fireflies analytics and conversation intelligence](https://guide.fireflies.ai/articles/2608597716-understand-fireflies-analytics-and-conversation-intelligence)
- [tl;dv vs Otter](https://tldv.io/blog/tldv-vs-otter/)
- [HubSpot: Review recommended next steps for deals](https://knowledge.hubspot.com/meetings-tool/review-recommended-next-steps-for-deals)
- [HubSpot Smart Deal Progression](https://www.hubspot.com/products/sales/smart-deal-progression)
- [Read.ai CRM recommendations for HubSpot](https://support.read.ai/hc/en-us/articles/41658728249107)
- [HubSpot App for Zoom Meetings](https://knowledge.hubspot.com/integrations/use-the-hubspot-app-for-zoom-meetings)
- [Zoom AI Companion 2.0 launch](https://news.zoom.com/ai-companion-2-0-launch/)
- [UNLV: Zoom AI Companion Questions](https://help.unlv.edu/TDClient/33/IT-Support-Portal/KB/Article/1760/Zoom-AI-Companion-Questions)
- [Carleton: The Zoom Waiting Room](https://carleton.ca/zoom/using-zoom-and-its-features-2/)
- [Google Workspace Updates: "Take notes for me" in Google Meet](https://workspaceupdates.googleblog.com/2024/08/take-notes-for-me-google-meet-gemini.html)
- [Notion: Wikis and verified pages](https://www.notion.com/help/wikis-and-verified-pages)
- [Notion developer changelog](https://developers.notion.com/page/changelog)
- [Confluence: Use Jira and Confluence together](https://confluence.atlassian.com/confcloud/use-jira-applications-and-confluence-together-724765436.html)
- [Atlassian Community: Creating Jira tasks in Confluence](https://community.atlassian.com/t5/Confluence-articles/Creating-Jira-tasks-in-Confluence-is-now-new-and-improved/ba-p/2843224)
- [Slite Ask](https://slite.com/ask)
- [Slite: The trust engine](https://slite.com/blog/the-trust-engine)
