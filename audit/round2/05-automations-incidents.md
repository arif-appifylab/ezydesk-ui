Automations and incidents, round 2. I built B items 1–6 and 15–23 and did the AI work in automations. `npx vite build` passes. I clicked the main flows in the dev server on :5180 and saw no console errors. Other agents were driving the same browser pane, so most of those checks ran as in-page scripts, not by watching the screen. Phone widths and dark mode were not checked.

Files changed: `src/pages/automations/{data.js,store.js,index.jsx,Builder.jsx,automations.css}`, `src/pages/incidents/{Active.jsx,index.jsx,status.jsx,incidents.css}`, `src/data/incidents.js`, and one new file, `src/pages/incidents/settings.jsx`.

**1. Built from section B**
- **1, version history:** in the builder's "…" menu. Each save adds a version. "Restore this version" loads it into the editor, and saving makes it live with the note "Restored from vN". Rules r5, r17 and r8 come with older versions.
- **2, replay:** Failures and the run drawer now offer "Replay failed step", which runs only that step and the ones after it. "Replay whole run" sits in the "…" menu and asks to confirm first. Replay is blocked, with a reason shown, once steps were added, removed or reordered since the run.
- **3, auto-pause:** a rule setting, "Pause after N failed runs in a row". It counts failed replays, pauses the rule, and shows an "Auto-paused" chip on All rules and Failures. Turning the rule back on clears it.
- **4, error path:** a rule setting, "When a run fails": only list it, notify the owner, create a task for the owner (this really adds a My work task), or post in #support on Slack.
- **5, order and categories:** All rules is grouped by category. A ghost "Reorder rules" button opens a drawer with up/down per category. The category is set in the builder's "Rule settings" panel, which also holds the country setting now.
- **6, approval step:** a new "Approval" step in the add-step menu, with approver, question and a timeout that either stops or continues. New rule r18 "Refund over $200 → lead approval" and template t22 use it. Seed run run-9195 is waiting, and its run drawer has Approve and Decline, each with Undo.
- **15, subscribers:** the Components page is now "Status page" with tabs Components and Subscribers (`?tab=subscribers`). Subscribers has search, a component filter, CSV import (read in the browser), CSV export, add, unsubscribe with Undo, and a "Let subscribers pick components" switch. The public preview has a "Subscribe to updates" form. The 1,284 count now comes from the store.
- **16, update templates:** a "Use template" menu in the status update composer fills the text and the stage. Templates are managed in Incident settings, and the Resolved template is used when an incident is resolved.
- **17, maintenance stages:** windows move Scheduled → In progress → Completed with the demo clock when set to, or by hand ("Start now", "Complete now"). Subscribers can be emailed at four points: now, 1 hour before, at start, at completion. An in-progress window shows its components as Under maintenance.
- **18, escalation and acknowledge:** "Edit policy" on On-call opens an editor with ordered rules, a target per rule, contact methods per rule and a repeat count. The incident Details panel shows the acknowledgement or an Acknowledge button with an escalation hint. INC-263 shows acknowledged by Kai at 09:04. Paging now also offers "Call by phone".
- **19, roles and fields:** configurable roles (Lead required, Comms, Scribe) and custom fields (Cause, Detected by), both editable in Incident settings and set per incident in Details.
- **20, action items:** in the History drawer you can add an action item and "Create card" makes a real card on Web App or the Billing board. Its status syncs back from the card.
- **21, monitor chain:** Incident settings › Alerts sets what happens when a monitor reports down: declare (with severity), page with a voice call fallback, set Major outage, post the first update. "Send test alert" lists what would happen and changes nothing.
- **22, reopen requests:** reopening from History confirms first, with a checkbox to also reopen the requests that were resolved with the incident. Resolve now records which requests it closed.
- **23, spike detection:** settings for the threshold (N conversations in M minutes) and products.

**2. AI changes**
- Automations has a new AI action section: "Draft reply for review", "Summarize for the assignee", "Detect topic and sentiment". There is also an "AI sentiment" condition field.
- Steps that use AI (AI topic or sentiment conditions, "Customer asks about order", auto-answer, the AI actions) show a sparkle on the canvas. Their settings show "Built-in AI · 1 credit per run" plus `aiSourceLine`, linked to /ai/connections.
- `spendCredits` runs in three places:
  - **Test run:** charges one credit per AI step. Out of credits marks the step "Out of AI credits" with an "Add credits" link.
  - **Replay:** a replay with AI steps charges for them. Out of credits stops it and shows a toast with "Add credits".
  - **Incident composer:** "Draft from the timeline" costs 1 credit.
- Spike detection shows its AI credits line.
- Nothing claims to run on the user's connected Claude.

**3. Skipped**
- Items 7–14 (AI agent's area).
- The combined trigger "Request created or conversation tagged" is kept; the audit only marks it "Unclear".
- A topbar notification for failed rules and "by rule X" back-links on records are in other agents' files (listed below).
- Moving incident management out of Self-service is a `menu.js` change, so not mine.
- I did not seed a maintenance window in progress today, so the canonical status page stays Webhooks-only.

**4. Decisions nobody specified**
- Categories: Routing, Notifications, Customer messages, Boards and tasks, Ecommerce, Moderation. Run order is the order within a category.
- Replay counts as blocked only for structural changes (steps added, removed or reordered). Changing the failed step's own settings, or swapping its action, is treated as the fix and still allowed.
- Seed settings: r5 and r8 pause after 3 failed runs and are at 1 of 3. r5 notifies its owner on failure; r8 creates a task for its owner.
- Admins (the viewer, Rafi) can approve on behalf of the named approver.
- Subscribers lists the 8 most recent of the total, with a footer saying so.
- Incident settings opens from a gear icon button in the Active incidents header, to keep one primary button there.
- Running the AI draft or AI steps in a test really uses credits.

**5. Needs from others**
- `src/pages/home/data.js` (or `src/data/tasks.js`): seed a My work task for Arif Sarkar, "Approve refund over $200 for Carlos Mendes", href `/automations/runs`. That makes the waiting approval reachable from My work.
- `src/menu.js` / notifications: add a notification for failed or auto-paused rules, linking to `/automations/failures`.
- `src/nav.js`: the incidents page label "Components" could become "Status page" to match the new page title. Optional.

**6. Build:** `npx vite build` passed at the end ("built in 884ms"). An earlier run failed on missing exports in `src/pages/ai/*`, which was another agent's work in progress, not my files.
