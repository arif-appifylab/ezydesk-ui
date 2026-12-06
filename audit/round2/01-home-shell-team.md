All section B items for Home, Team and the app shell are built (B3 was already done in round 1). The AI features in my area now run on workspace AI credits. `npx vite build` passed at the end.

I split the work: a fork built B12–B23 and the Team AI, editing only `src/pages/team/**`. I did Home, the shell and B1–B11. I checked most flows in the preview browser with no console errors. The out-of-credits path in Ask AI was not checked in the browser, because the console import got a second copy of the credits store; I checked that code by reading it.

**1. Built from section B**
- **B1 Repeating tasks:** a Repeat field in the task form and the task panel (every day, weekday, week, 2 weeks, month). Completing one creates the next, with Undo, and rows show a repeat icon. w8 and d3 are seeded as every weekday.
- **B2 Natural-language capture:** "Call Yuki fri 3pm p1 every week @Lena" fills date, time, priority, repeat and assignee. A "Will add" line under the field shows what it understood. The shortcut stays "T".
- **B4 Lists follow the due date:** Today / Upcoming / Later / Overdue are worked out from the due date, in My work and in My calendar's "To schedule".
- **B5 Team queue:** a "Team queue" view in the My work filter menu (`?view=queue`). It lists unclaimed team tasks with Claim, and claimed ones with "Claimed by …".
- **B6 Plan my day:**
  - The planner in `home/plan.js` orders tasks by SLA or due time, then overdue, then priority. It fits them into free shift time around meetings.
  - When a task cannot finish before its deadline, it says "first free time you have".
  - If a meeting moves while suggestions are showing, the plan is redone. A warning offers "Move to free time" for blocks that now overlap a meeting.
  - With the Google or Outlook sync switches on, accepted blocks say they were also sent there (toast and task panel).
- **B7 Search (Ctrl/Cmd+K):** finds people (opens the profile) and my open tasks (`/home/my-work?task=` opens the task). Commands: set status, pause notifications for 1 hour, switch theme, mark all read, notification preferences, keyboard shortcuts, "Message X", and "Assign a task to X" (opens Create › Task with the person filled in).
- **B8 and B9 Notifications:**
  - Each item has a "⋯" menu: mark read or unread, save, snooze (in 1 hour, later today, tomorrow, next week), archive.
  - A Show menu switches between Inbox, Assigned by me, Saved, Snoozed and Archived. The header menu has Mark all as read, Archive all (with Undo) and Notification preferences.
  - Snoozed items come back on time, or early on new activity. Two seeds show it: n7 returns at 10:42, n8 returns early after about 90 seconds of new activity.
  - Read and snooze state now lives in a store, so it survives page changes.
- **B10 Status:**
  - New "Set your status" dialog: reason, "clear after", and "pause notifications until then".
  - A status with "clear after" clears itself, and automatic away switches back to Online when the person is active again.
  - The bell shows a paused icon, and the panel offers Resume.
- **B11 Status and routing:**
  - Store `src/designs/d4/status.js` (`setMyStatus`, `isAssignable`, `statusOf`, `routingStore`).
  - Away needs a reason when the rule is on.
  - New "Status rules" dialog on Team › Who's on now (`?rules=1`): Away stops new assignments, reassign open conversations, require a reason, automatic away after N minutes.
  - Task round robin now picks the next teammate on shift who is Online. It skips Away, In a meeting and Do not disturb, and goes to people starting later today next. If nobody qualifies, the task goes to the team to claim.
- **B12 Offer shift and open shifts:** in Shift swaps (new "Open shifts" tab) and on the Schedule grid.
- **B13 Swap approval:** a "Require manager approval" setting on Shift swaps.
- **B14 Schedule:** drag a shift to another cell; templates really apply; "Save this week as a template".
- **B15 Plan with AI:** the prompt and the four options really drive a whole-week plan. It shows the changes, then "Add to draft" with Undo.
- **B16–B18 Attendance:**
  - Clock out, hours worked, and late and left-early chips with reasons.
  - Adherence, plus each person's live status.
  - A Timesheets view with approval and "Use scheduled times" for missed clock-ins.
  - The late reason also shows on Who's on now.
- **B19 Leave:** half days; company holidays count as zero; weekends and holidays are shaded on the calendar.
- **B20 Onboarding:** due dates relative to the start date, and a reminder for each assignee.
- **B21 Announcements:** posts waiting for my acknowledgement come first; a setting limits who can require acknowledgement.
- **B22 Goals:** progress from key results, sub-goals or linked work; update reminders become My work tasks; `?goal=` opens a goal.
- **B23 Handover:** a per-thread AI summary as an internal note when a thread changes owner (Team side only; the switch is on the Handover page).

**2. AI changes**
- My calendar: "Suggested by your connected Claude via EzyDesk MCP" is replaced by the credits line with an "AI settings" link.
- "Plan my day", Regenerate plan (Focus on these 3) and the automatic re-plan each spend 1 credit, counted as "Internal agents". When credits run out they show "Out of AI credits · Add credits" and do not run. Both features hide when Internal agents are turned off.
- Ask AI:
  - Each answer spends 1 credit ("Ask AI"); with no credits left the question shows an "Out of AI credits · Add credits" alert instead of an answer.
  - "Claude via EzyDesk MCP" is now "EzyDesk AI".
  - The #1042 title in the answer is fixed.
  - New: an "AI settings" link, a "New conversation" button, and a notice when Ask AI is turned off.
- Team (`src/pages/team/ai.jsx`): Plan with AI, Handover Regenerate and the per-thread notes spend credits and show the source line and the out-of-credits state. "Reads open cards and tickets per person" is now "People with fewer open tasks go first".
- `aiCredits.js` changed during the run: `useAi()` now returns `[value, set]` and `spendCredits` takes a feature label. My code uses the new form.

**3. Skipped**
- **B3** (edit due date and reassign in the task panel): round 1 already built it.
- **B2 shortcut:** I kept "T". The audit asked for a single key, and round 1 already changed Ctrl+T to T.

**4. Decisions nobody specified**
- The status rules live in `designs/d4/status.js` and are edited on Team › Who's on now, because Settings is not mine. The status value itself stays in `presenceStore`, so its existing readers keep working.
- "Clear after" times count from 10:40 on the demo clock. Automatic away defaults to 10 minutes. Away reasons: Lunch, Break, Training, Coaching, Admin work.
- Task assignment toasts no longer say "they've been notified", since nothing is sent.
- The "Focus on these 3" plan starts as the old 09:00 plan; Regenerate replaces it.
- The seeded repeat on w8 and d3 is set at runtime from `home/taskLogic.js`, because `data/tasks.js` is not mine.
- Notification and palette menus use the existing `ez-menu` and `vela-input` classes; the few new layout rules are in `shell.css` and `home.css`.
- Team-side decisions (from the fork): six new stores in `team/store.js`; Plan with AI skips pending leave too; new timesheet seeds; the holiday list is copied from Settings.

**5. Needs from others**
- **Inbox (`src/pages/inbox/*`, round-robin routing):**
  - Skip agents where `isAssignable(name)` from `designs/d4/status.js` is false.
  - When `routingStore.get().reassignAtShiftEnd` is on, return an agent's open conversations to the team when they go Away or their shift ends.
  - Show `statusStore` `reason` in the operators popup.
  - Reason: B11, so status really affects assignment.
- **Inbox, handover notes:** when a thread changes owner, or after a handover is sent with `handoverStore.get().threadNotes` on, add the AI summary as an internal note. The text is `THREAD_NOTES` in `team/Handover.jsx`. Reason: B23; today the notes appear only on the Handover page.
- **`src/data/tasks.js`:**
  - Add `repeat` to the documented task shape and seed it on w8 and d3, so the runtime patch can go.
  - Delete or rewrite `nextInRotation`, which no longer has a caller in Home; it still picks by online status only. Use `pickRoundRobin` in `home/taskLogic.js` instead.
- **`src/pages/settings/workspace.jsx`:** export the holiday list (for example `getHolidays()`), so Team › Leave stops using its copy (`HOLIDAYS` in `team/store.js`).
- **Settings › Members or Routing (optional):** link to or show the status rules (`routingStore`), which today are only on Team › Who's on now.

**6. Build:** `npx vite build` passed at the end. One earlier run failed on a missing export in another agent's file; the final run is clean.

New files:
- `/Users/appifylab/Library/Application Support/Claude/scratch-workspaces/654e0d3a-bb9d-470c-8e15-1fc228cb40fa/982702e5-d210-4392-b9a2-e3071480dd5c/scratch-2026-11-18-4af307/ezydesk-ui/src/designs/d4/status.js`
- `/Users/appifylab/Library/Application Support/Claude/scratch-workspaces/654e0d3a-bb9d-470c-8e15-1fc228cb40fa/982702e5-d210-4392-b9a2-e3071480dd5c/scratch-2026-11-18-4af307/ezydesk-ui/src/pages/home/taskLogic.js`
- `/Users/appifylab/Library/Application Support/Claude/scratch-workspaces/654e0d3a-bb9d-470c-8e15-1fc228cb40fa/982702e5-d210-4392-b9a2-e3071480dd5c/scratch-2026-11-18-4af307/ezydesk-ui/src/pages/home/plan.js`
- `/Users/appifylab/Library/Application Support/Claude/scratch-workspaces/654e0d3a-bb9d-470c-8e15-1fc228cb40fa/982702e5-d210-4392-b9a2-e3071480dd5c/scratch-2026-11-18-4af307/ezydesk-ui/src/pages/home/ai.jsx`
- `/Users/appifylab/Library/Application Support/Claude/scratch-workspaces/654e0d3a-bb9d-470c-8e15-1fc228cb40fa/982702e5-d210-4392-b9a2-e3071480dd5c/scratch-2026-11-18-4af307/ezydesk-ui/src/pages/team/ai.jsx`

Main files changed: `src/layout/parts.jsx`, `src/designs/d4/Shell.jsx` and `shell.css`; in `src/pages/home/`: `MyWork.jsx`, `Calendar.jsx`, `TaskForm.jsx`, `TaskPanel.jsx`, `calData.js`, `home.css`; and every Team page plus `team/store.js`, `team/data.js`, `team.css`.
