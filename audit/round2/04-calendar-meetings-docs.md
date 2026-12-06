Round 2 report: Calendar, bookings, event types, availability, routing forms, recordings, booking page, meeting room and Docs (audit/04)

Build status: my files build. The last full `npx vite build` fails, but only because another agent's half-written file has an unresolved import: `src/apps/admin/pages/orgs/index.jsx` imports `../billing/kit`. A full build passed midway through my work. After my last edits, a build limited to my four page entries (calendar, booking, meeting, docs) passed. I clicked through every feature below in the browser (tab on port 5181) and the console showed no errors.

**1. Built from section B**
- **B1 Requires confirmation:** the switch and the Unconfirmed tab were already there from round 1. I only added a "Requires confirmation" pill on the booking page's type list and in its info panel.
- **B2 Routing before the slot picker:** `/booking/demo` now opens with the "Book a demo" routing form's questions, then shows times. The matching route picks the event type and the host:
  - Account owner comes from the CRM contact's owner.
  - Skill sends Acme Pay to Arif.
  - Priority picks the "High" member.
  - Anything else falls back to round-robin.
  - Each answer counts as a form submission. The booking is saved with source "Routing form" and its answers, which also show on the Bookings row.
  - The old in-page "Which product?" and "Team size" fields are removed.
- **B3 No-shows:** Mark and Remove no-show both have Undo now. Marking a no-show stops the follow-up email (status text and Reminders hint say so).
- **B4 Reconfirmation:** new Reminders option "Ask the invitee to confirm they are still coming, 24 hours before", with a hint. The booking confirmation page mentions it when it is on.
- **B5 Out of office:** new panel in Availability with an "Add out of office" dialog (dates, which teammate gets the bookings, note). On those days the booking page gives Rafi's slots to that teammate and says so. With no teammate, the days are closed.
- **B6 Weights and host changes:**
  - Round-robin weight per member and a "Don't count no-shows against a member" switch, in the event type's Team tab.
  - Weight 0 pauses a member on the booking page.
  - "Reassign host" in the Bookings row menu (only free members can be picked).
  - Host picker in the shared Reschedule dialog (`dialogs.jsx`).
- **B7 Calendar overlay and preferred times:**
  - "Show my calendar" on the booking page overlays a demo Google or Outlook calendar; clashing slots say "Busy for you".
  - "Preferred hours" in Availability; those slots show "Preferred".
- **B9 SMS:** when an event type has SMS reminders on, the booking form gets an optional phone field plus an opt-in checkbox with consent text. The booking stores the phone, and the reminder line reflects it.
- **B10 Waiting room:**
  - The host sees "X is in the waiting room" with Admit (Admit all when more than one).
  - The guest sees a waiting screen and is let in after 3 seconds (demo).
  - It is skipped when the call is already running. Event types have a "Waiting room" switch.
- **B11 In-call AI questions:**
  - "Ask AI about this call" in the Notes panel, with "Catch me up" and "What are the action items?" plus free text.
  - The host sets "Who can ask AI in this call". When set to everyone, guests get an Ask AI panel that answers only from what was said, never from team notes.
  - After the call, the same questions work in Recordings › "Ask about meetings" (scope: This meeting).
- **B12 Send notes to:** "Send the notes to" (host / Acme team / everyone invited) in the Notes panel. It is shared with the guest's tab, drives the recording's follow-up email, and sets the guest end-screen copy.
- **B13 CRM:** the CRM panel already worked for every contact. New: the meeting summary is written to the contact's CRM timeline (`logActivity`) when the call ends.
- **B14 Suggested CRM updates:** new `calendar/CrmSuggestions.jsx`. Stage, close date and next step can each be edited, approved or dismissed, with Approve all and Undo; approvals are logged on the deal. It replaces the single "Move deal" button in Recordings and the "Update deal" select on the meeting end screen. Seeded on Ana Lopez's consultation recording (m4); the meeting room generates them when a call ends.
- **B15 Clips:**
  - A Clip button on each transcript line, collected under "Highlights" with play, copy link and remove.
  - Action items carry a timestamp that jumps to that moment.
  - `?t=mm:ss` opens a recording at that moment.
- **B16 Ask across recordings:** an "Ask about meetings" drawer (all meetings or this one, presets plus free text). Each answer links to the exact recording and moment. Engine is in `calendar/askMeetings.js`.
- **B17 Talk time:** a Talk time panel with each speaker's share, the team's talk-to-listen ratio and topic chips. `topicCounts(recs)` is exported for Reports.
- **B18 Tasks on the CRM record:** tasks made from action items now also carry `contactId` / `dealId` (in `recStore.js`), so they show on the contact.
- **B19 Verify pages:**
  - "Verify page" / "Re-verify page" (1 week, 30 days, 90 days or indefinitely) and "Remove verification" in the page menu.
  - Three statuses: verified, needs verifying (3 days before expiry) and expired. Escalation SOP is seeded as expired.
  - Status icons show in the page tree and in Ask AI sources.
- **B20 Ask AI on verified pages:** an "Only verified pages" switch, and verified pages rank first.
- **B21 Create cards from text:** selecting text shows a small toolbar (Comment / Suggest edit / Create card). The card dialog now has a Type field. A table block can make one card per row.
- **B22 Card list modes:** embedded card lists read the board live using the block's filter, with a "Show as" choice of List, Single card or Count.
- **B23 Backlinks and suggested edits:**
  - "Linked from" (backlinks) at the bottom of Contents.
  - Suggested edits shown in Comments with old and new text; the page owner accepts or rejects, with Undo.
  - "Suggest an edit" from a text selection or the menu. Seeded: Arif's $500 → $1,000 edit on Refund runbook.

**2. AI changes**
- New `src/pages/calendar/ai.jsx`:
  - `runAi()` calls `spendCredits()`; when it returns false it shows the "Out of AI credits" toast with an Add credits link and does not run the action.
  - `AiSource` shows `aiSourceLine(ai)` plus a link to `/ai/connections` (opens in a new tab from the meeting room).
- Credits are spent on:
  - Docs Summarize, Action items and each Ask.
  - Each question in Recordings' Ask drawer and in the meeting room.
  - One credit when live AI notes start in the room. With no credits, the notes are off with an "Out of AI credits" note and the call goes on.
  - One credit for the end-of-call summary and CRM suggestions. With no credits, only the transcript is saved and the summary says why.
- Source line now appears under: Recordings' AI summary, CRM suggestions, the Ask drawer, the event type meeting type, the room's Notes and Ask panels, the meeting end summary, and Docs Ask AI.
- AI findings fixed:
  - Docs Ask AI used to give the same refund answer to every question. It now answers from real page text (`docs/ask.js`) with clickable sources.
  - The Google Meet copy now reads: "The EzyDesk notetaker joins the call to record it, then adds the transcript, summary and action items."
  - Nothing claims the user's connected Claude powers these screens.

**3. Skipped**
- **B8** (booking card inside the chat widget): it belongs to the widget and inbox owners, and round 1 already makes the chat booking card write to Bookings and the calendar.
- **B1** was mostly done in round 1; I only added the pill.
- Drag to create or move events (a non-AI D finding) is not part of this round's AI scope.

**4. Decisions nobody specified**
- Live AI notes cost 1 credit per call and the end summary 1 more; every question costs 1.
- The waiting room is on by default for native meetings with a guest; the guest is admitted automatically after 3 seconds in the demo.
- Out of office and preferred hours sit in Rafi's Availability and apply to every host on the booking page (the same simplification round 1 used for weekly hours). Out-of-office redirects go to any teammate, as Cal.com does, even if they are not a member of that event type.
- Room settings (who gets the notes, who can ask AI) are kept per room in `sharedStore('meeting-room-settings')`.
- Meeting room: a different link now always starts a fresh room (it is keyed by the link). Before, notes and the end screen leaked from one meeting into the next.
- Verification expiry: Docs shows "Review due" 3 days before; no real notification is sent.
- Topic trackers are keyword rules (Pricing, SSO, Refunds, Exports, Security, Onboarding).

**5. Needs from others**
- `src/data/aiCredits.js` (AI agent): `aiStore` is a plain `createStore`, so credits spent in the meeting room or booking page tab do not reach the dashboard tab. Making it a `sharedStore` would fix that.
- Notifications owner (`layout/parts.jsx` or the notifications store): add a "Page verification expires" notification for doc owners. Data is available via `verifyStatus(doc)` and `statusText(doc)` in `src/pages/docs/store.js`.
- Reports owner, `src/pages/reports/Work.jsx` (Meetings): read `topicCounts(getRecordings())` from `pages/calendar/askMeetings.js` and `pages/calendar/recStore.js` for a topic tracker, and drill through to `/calendar/recordings?id=`.
- CRM owner: contact records could list tasks with `dealId` on the deal too (tasks now carry `contactId` and `dealId`).
- Admin agent: `src/apps/admin/pages/orgs/index.jsx` imports a missing `../billing/kit`, which currently breaks the full build.

**6. Build:** a full build passed midway through. A build of only my pages passed after my last edits. The final full build fails only on the admin file above.

**Files changed or added:**
- `src/data/calendarStore.js`
- `src/pages/calendar/{Setup.jsx, Bookings.jsx, dialogs.jsx, Recordings.jsx, data.js, setupStore.js, recStore.js, calendar.css}` and new `src/pages/calendar/{ai.jsx, askMeetings.js, CrmSuggestions.jsx, crm-suggest.css}`
- `src/pages/booking/{index.jsx, booking.css}`
- `src/pages/meeting/{index.jsx, meeting.css}`
- `src/pages/docs/{index.jsx, data.js, store.js, docs.css}` and new `src/pages/docs/ask.js`

All paths are under /Users/appifylab/Library/Application Support/Claude/scratch-workspaces/654e0d3a-bb9d-470c-8e15-1fc228cb40fa/982702e5-d210-4392-b9a2-e3071480dd5c/scratch-2026-11-18-4af307/ezydesk-ui/
