Final report: Requests, Help center, Client portal, Chat widget (round 2)

Status: all section B items are built, except #2, which round 1 had already done. All AI items in my folders now use credits. The full `npx vite build` passed at the end (output went to my scratchpad so I did not overwrite anyone's dist). I clicked through each flow below in the browser. The console showed no errors.

**1. Built from section B** (paths under src/pages/tickets unless noted)
- **#1 Agent collision:** the request sheet header shows who else has the request open, as an avatar with "Lena is viewing" or "Kai is replying". When someone is replying, a warning line appears above the composer. The data is `COLLISION` in `data.js`.
- **#3 SLA timers:** the policy now has "Measure resolution as" (requester wait time, agent work time or total time) and "Periodic update". "Next reply" only runs while a customer message is unanswered. The SLA block in the request sheet shows the policy's metric, schedule and update target.
- **#4 Schedules and holidays:** the new `sla.js` holds the policies and schedules (moved out of `Setup.jsx`). The SLA page has a Schedules drawer with hours per day, time zone, and holidays you can add or remove. Each policy picks a schedule, or 24/7.
- **#5 and #6 Side conversations, child requests, trackers:** the request sheet's "More" menu now holds:
  - Merge (now a dialog) and Split
  - Link to tracker
  - Email side conversation (the reply is simulated and shows in the sheet)
  - Create child request (internal; links parent and child both ways)
  - Open Slack thread

  A tracker lists its linked requests and has "Update all customers", which posts the reply on every linked request. Tracker rows show a "Tracker" chip in the list.
- **#7 and #8 Forms in the portal, with approval:**
  - The new `forms.js` is a shared store, so Forms edits reach the portal.
  - Each form has a portal group, a client description, a category and a "Needs approval" setting with an approver.
  - Portal "New request" asks "What do you need help with?" with forms grouped by type, then shows the form's fields with their conditions.
  - The answers go into the request's facts.
  - An Access request shows "Waiting for approval" in the portal. Approve or Decline in the desk reaches the portal tab.
  - I made Access request live so this can be demoed.
- **#9 Portal request tabs:** "My requests / Requests I'm CC'd on / Organization requests", plus a status dropdown and a Requester column. I added seed request #1046 from Giulia Bianchi with Marco copied in, so the CC tab has content.
- **#10 Satisfaction rating in the portal:** resolved requests have a Good/Bad card with an optional comment. It can be changed until the request is Closed, and the desk shows the comment.
- **#11 Request participants:** the portal request page has "People on this request", where the client adds or removes teammates. The desk shows them as "CC …".
- **#12 Suggested articles:** typing a subject in portal "New request" lists matching articles.
- **#13 Reasons on "No" votes:**
  - In the portal article page and the widget article view, "No" asks for a reason and an optional comment.
  - Votes are stored by `rateArticle`, and comments go to a shared `feedbackStore` in `src/data/articles.js`.
  - Help center Articles has a "Reader feedback" drawer (To do / Done) where each item has a status and an assignee. It opens with `?feedback=open`.
  - The editor's Ratings tab shows that article's feedback.
- **#14 Review reminders:** in the editor, choose "Review every" and give a reason. Articles move to "Needs review" or "Stale" (Stale stays live for customers), with a banner in the editor. "Mark as reviewed" sets the next review date. The "Needs review" tab shows both states.
- **#15 Scheduled publish and unpublish:** a draft with a publish date shows as "Scheduled". When a changed article that has translations is updated or published, a dialog asks which translations to flag as outdated.
- **#16 Manual translation flag:** on a non-English tab in the editor there are "Flag as outdated", "Mark as up to date" and "Update with AI" buttons.
- **#17 Gap reasons and weekly digest:** each gap has a reason (missing, unclear, duplicated or contradictory content) with a one-line explanation, and there is a reason filter. Gaps with missing content offer "Draft with AI"; the others offer "Add to article". A "Weekly digest" dialog sets on/off, day and recipients.
- **#18 Help first (self-service mode):** contact options show only after the visitor opens an article or a search finds nothing.
- **#19 Requests space in the widget:** the messenger has a "Requests" tab listing the visitor's requests with their status. Each one opens to show its public conversation and lets the visitor add a comment.
- **#20 Out of office:** the widget shows an away state with "Back tomorrow at 08:30 your time".
- **#21 Pre-chat and offline forms:** an anonymous visitor is asked for an email before chatting. While away, an offline form creates a request in the desk with source "Chat widget · offline".
- **#20, #18 and #21 together** are switches in one "Messenger settings" menu in the widget preview bar, rather than more buttons.
- **#22 Cancel order and report a problem** (store widget):
  - Seed order #4851 is not yet packed, so it can be cancelled. Cancelling logs a resolved request.
  - "Report a problem" (damaged, missing, wrong or late items, with a photo) creates a request.
  - There is also a "Cancel or report a problem" row on Home, and matching bot quick replies.
- **#23 WhatsApp offer:** "Prefer WhatsApp? Continue there" appears at the start of a new conversation. On desktop it shows a decorative QR code; on touch devices it shows an "Open WhatsApp" button.

**2. AI changes**
- Every AI action in my area calls `spendCredits`: request "Draft with AI", Help center "Draft with AI", "Update with AI" for translations (editor and Languages page), and Gaps "Draft with AI".
  - The request draft passes the 'Reply drafts and rewrites' label; the Help center drafts and translation updates use the default label.
  - When it returns false, the action does not run. The toast says `OUT_OF_CREDITS` with "Add credits" linking to `ADD_CREDITS_HREF`.
- `aiSourceLine` (linked to `/ai/connections`) shows under: the request draft, the article draft, translation updates, the Gaps draft dialog, the Forms "Ask AI to set category" switch, and the widget settings menu.
- The request "Draft with AI" now writes a reply from the request itself (amount, card, status) and can be undone. It is hidden when the 'drafts' feature is off.
- Help center "Draft with AI" can be undone when it replaces existing text.
- The gap-writer agent is now a link to `/ai/agents`.
- Widget answers are labelled "Acme AI agent". Each answer takes one 'Customer AI agent' credit through `withAi()` in `widget/shared.jsx`. With no credits left, or with `aiFeatureOn('customer')` off, the chat goes to a person; when credits run out, the preview bar shows "Out of AI credits · Add credits". The SaaS AI agent now answers from help articles.
- The `useAi()` tuple bug you flagged was already fixed in all six files before your message (`const [ai] = useAi()`). I checked it live: the line read "1,858 left".

**3. Skipped**
- **#2 Macros that apply their actions, and bulk apply:** round 1 already built this (`macroEffect`, single and bulk apply with Undo).

**4. Decisions nobody specified**
- Merge and Split moved into the sheet's "More" menu with the new actions, so the header keeps one primary button.
- Child requests and trackers are internal: the contact is Rafi, and they never show in the portal or widget.
- The approver for Access request is Rafi Hasan, so the demo works for the viewer.
- Portal forms do not ask for the Email field (the client is signed in).
- If a form has no long answer, the first message lists the answers, so no text is invented.
- The bug form's "Category" field is renamed "Area", so it is not confused with the request category.
- Review dates are fixed strings around 17 Nov.
  - Seeds: #2 is due Tue 10 Nov (Needs review); #7 is Stale since Thu 17 Sep; #8 is scheduled for Thu 19 Nov 09:00.
- The out-of-office reference time is Support hours opening at 09:00 GMT+6, shown as 08:30 in the visitor's time.
- The portal-admin store has two new client-facing switches under Requests: "Clients can add teammates to a request" and "Clients can rate resolved requests".

**5. Needs from others**
- `src/data/aiCredits.js` (AI agent): `aiStore` is a plain `createStore`, so credits reset in each new tab and are not shared between the dashboard and the portal or booking tabs. If credits should match across tabs, it would need `sharedStore`. Nothing in my area depends on this.
- `src/pages/settings` (Messaging, Products), settings agent, optional: link "Show off-hours message" and the widget settings to `/widget/chat`. The out-of-office, sign-in and help-first switches currently live only in the preview bar.

**6. Build**
- `npx vite build` passed at the end ("✓ built in 663ms"). Earlier runs failed only on other agents' half-written files (`ai/data.js`, `admin/orgs`); those were later fixed.

Main new files are in `src/pages/tickets/`: `forms.js` and `sla.js`. Edited: `src/data/articles.js`, `src/pages/tickets/*`, `src/pages/kb/*`, `src/pages/portal-admin/store.js`, `src/apps/portal/{Portal.jsx,data.js,portal.css}`, `src/pages/widget/*`.
