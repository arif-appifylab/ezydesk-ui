AI area round 2: final report. All work is in src/pages/ai/** and src/data/aiCredits.js. The full `npx vite build` passed at the end. Before that it failed for a while on another agent's file (src/apps/admin/pages/limits/index.jsx imports `saveDefaultLimits`, which src/apps/admin/store.js did not export yet); a retry loop then built it cleanly.

I checked it in the browser (the localhost:5181 dev server), and these flows worked:
- Connect Codex: the check and approve steps, after which its access row appears.
- Add credits from `?credits=add`: the balance went up.
- Running the Customer AI agent's tests used 4 credits.
- Approving the owner changes for PAY-262 and PAY-264 updated the cards, added log rows and showed an Undo toast.
- Approving the Priya Mehta draft added the reply to inbox thread t1.
- The QA review tab loads.
- On a phone (375px), none of the four AI pages scrolls sideways.

Files (all under ezydesk-ui/):
- New: src/pages/ai/Connections.jsx, ActionLog.jsx, store.js, records.js
- Rewritten: Agents.jsx, Approvals.jsx, data.js, shared.jsx, index.jsx (now only routes), ai.css (extended)
- Extended: src/data/aiCredits.js

1. Built from section B
- **7 (test before turning on):** new Test tab in the agent drawer.
  - "Try a message" simulates a run; saved tests can be added and removed; "Run all tests" gives pass/fail.
  - Results follow the agent's current settings, so turning off a handoff rule or a tool makes that test fail.
  - Running tests uses credits. Turning on an agent with no passing run asks "Turn on without testing?" first.
- **8 (three-state tool permissions):** every tool is Always allow / Needs approval / Blocked, split into read and write/delete.
  - Used in the agent Tools tab (this replaces the old Approvals tab) and in the New/edit MCP access drawer.
  - `threads.send_reply` is locked to Needs approval for internal agents.
- **9 (why did it do this):** a collapsible "Why did it do this" (trigger, instruction, sources) on each approval and in each log entry's drawer.
  - For people's own apps (Claude, Codex) it says EzyDesk sees only the tool call, not the prompt.
- **10 (content gaps):** Customer AI agent › Knowledge tab › Content suggestions, read from Help center's `gapsStore`.
  - Accept drafts a Help center article (marked for AI agent answers) and uses 1 credit; Edit opens /kb/gaps; Dismiss has Undo; a link goes to Gaps from chat.
- **11 (QA review):** Action log › "QA review" tab.
  - Criteria list, an on/off switch, conversations that need a look (only failed criteria show as badges), links to the conversation and the content gap, and Mark reviewed with Undo.
- **12 (versions):** saving creates a new version listing what changed; saving a live agent says "vN is live" with Undo.
  - Versions tab lists them with Restore, plus recent activity linked to /ai/log?entry=.
- **13 (human owner):** every agent has an Owner field and an Owner column in the list.
  - The "Can be delegated cards and requests" switch states that the person who delegates stays the owner.
- **14 (scopes and re-consent):** scopes are worked out from the tools granted and shown at connect and in the access drawer.
  - New Meetings and Incidents tool groups (added 16 Nov) need approval again: "Review new tools" on your own access, "Waiting for {name}" on other people's.

2. AI changes
- **Connections rebuilt:**
  - Subtitle: "EzyDesk's AI runs on your workspace's AI credits, or on your own API key if you add one."
  - AI credits panel: included, added, used, left, reset date, a usage bar, where the credits went, and the monthly cap in credits (switch plus amount, cannot be set below credits already used, Undo).
  - Add credits: primary button and a dialog with 500 / $10, 1,000 / $18 and 5,000 / $80. Owner or admin only (from settings accessStore; Rafi is Admin). Warns if the cap would block the new credits; one toast on purchase.
  - AI features: the switches now save to the store (`aiFeatureOn`).
  - How AI is paid for: radio "EzyDesk AI credits (included)" or "Our own API key", which sets `aiStore.source`. The key dialog picks Anthropic or OpenAI and checks the key format; the key shows masked, with Replace and Remove (confirm). Removing it switches back to credits.
  - Your AI apps section: says it connects a person's own Claude or Codex app, on their own subscription, does not power EzyDesk's screens and uses no credits.
- **Round 1 Connections findings fixed:**
  - "I've added it" is now "Check connection": the first check says no sign-in yet, the next one shows a consent screen, and Approve access creates the access row.
  - Disconnect has a confirm and also revokes that access row; Revoke has a confirm.
  - New MCP access now uses its tool grid and expiry, and shows a one-time token with Copy.
  - Rows can be edited.
- **aiCredits.js extended**, old exports unchanged. New exports:
  - Constants: `CREDIT_PACKS`, `AI_FEATURES`, `OUT_OF_CREDITS`, `ADD_CREDITS_HREF`.
  - Readers: `creditsTotal`, `creditsUsable`, `aiFeatureOn`.
  - Setters: `addCredits`, `setAiSource`, `setOwnKey`, `removeOwnKey`, `setCreditCap`, `setAiFeature`.
  - `spendCredits(n, feature)` now also adds to `byFeature`, so "Where credits went" always adds up to Used.
  - `ownKey` can be null; `aiSourceLine` handles that.
- **Credits shown everywhere in my area:** under agents, approvals, tests, the Knowledge tab, QA and log entries. Runs go through `runAi()` (checks the feature switch and calls `spendCredits`; if credits run out it shows "Out of AI credits" with an Add credits link and does not run). Log rows from people's own apps say they used no credits.
- **Approvals now change the real record:**
  - Cards via `patchCard`, contacts via `patchContact`, deal notes via `patchDeal`, and replies are added to the inbox thread.
  - Each change can be ticked or unticked; the draft is editable.
  - Each approval adds action-log rows and updates the "Waiting" row; the toast Undo reverts everything.
  - Reject opens a dialog with reasons plus a note; the reason is stored on the log row.
  - Fixed: the filter now uses page tabs; the detail pane follows the filtered list; on a phone it scrolls to the detail; change rows wrap.
- **Customer AI agent added as agent g0:** channels, knowledge sources, handoff rules, a payment-link approval limit, tone, length, sign-off and Test.
- **Contradictions and stale data fixed:**
  - Approval p1 is now triggered by an event with tool `cards.assign`. It was "asked by Arif in Claude", which clashed with own-permissions.
  - p2 is now a lead score 64→72 plus a deal note, consistent with Sam Patel's conversation t6.
  - p3 now matches t1 (SAML SSO; the draft follows Lena's note and the SSO article).
  - Log row l11 no longer says "Sprint 24"; it is now In progress → QA.
  - Section and filter names match the sidebar (Conversations, Boards, Customers, Docs & help center…); "Cmd+K" became "Ctrl K".
  - Agent/tool mismatches fixed: new tools `cards.assign`, `contacts.add_note`, `threads.send_reply`, meetings.* and incidents.*.
  - Templates now come with their tools; Incident responder has incident tools.
  - Agent runs this month add up to the "Internal agents" figure in "Where credits went" (640), and the Customer AI agent matches its own figure (980).
- **Links:**
  - The "N waiting" chip opens /ai/approvals?agent=Name; each approval change has an Open button for its record.
  - Deep links: /ai/agents?agent=<id|name>&tab=, /ai/approvals?item=&agent=, /ai/log?entry=&tab=qa, /ai/connections?credits=add.
- **Action log:**
  - Shared store; filters by who, every section and day; real CSV export.
  - Undo only where the record can really be put back (approval changes, request #1028, deal d8). It runs right away with an Undo toast; bulk rows cannot be undone.
- **Agent drawer:** every field is saved; name and handle are required and must be unique; Delete (confirm, Undo) and Duplicate. Five tabs instead of six, so they no longer scroll sideways.
- `.ai-bubble` uses radius tokens instead of hard-coded values.

3. Skipped
- **Payment-link approval item:** no existing conversation has a payment over $200 to attach it to, so adding one would mean inventing inbox content. The handoff tab still has the limit setting.
- **Agents in card and request assignee pickers, AI draft linked to the composer, approval notifications:** these are in other agents' folders (see "Needs from others").

4. Decisions nobody specified
- Credit pack sizes and prices; added credits are charged to the plan's card.
- The seeded cap (3,800) is below the 4,000 total, so the page openly warns about it.
- The "Org" MCP access type (EzyDesk agents) is removed: EzyDesk's own agents run on credits or the workspace key, not through MCP access.
- The connect flow takes two checks before the consent screen.
- Viewer rights: an Owner or Admin role can manage AI settings; who can approve comes from the role's AI rights in Settings.
- Contact p2 uses a lead score instead of an identity tag, because CRM shows "Visitor" as "Lead".
- Customer replies from internal agents are always locked to approval; the Customer AI agent answers on its own within its handoff rules.

5. Needs from others
- **src/pages/projects/pickers.jsx and the requests assignee picker:** add agents that can be delegated work as delegates while keeping the human owner. Item 13 and audit C list agents as assignable.
- **src/pages/settings/data.jsx line 387:** link to `/ai/log?entry=<id>` instead of `/ai/log`, and change "AI & MCP → Action log" to "AI agents › Action log".
- **src/nav.js:** the AI section label "AI & MCP" should be "AI agents", like the sidebar. The fixed "3" count on Approval queue should come from `queueStore` in src/pages/ai/store.js (it starts at 3).
- **Inbox composer, the Ask AI panel in src/layout/parts.jsx, and other AI features:** call `spendCredits(n, '<byFeature label>')` and check `aiFeatureOn('drafts' | 'ask' | 'summaries')`.
- **src/pages/integrations/index.jsx:** "Open AI & MCP" should read "Open AI settings".
- **src/apps/admin/pages/limits/index.jsx:** it broke the build earlier; it builds now, but the admin agent should confirm `saveDefaultLimits` stays exported.

6. Build: `npx vite build` passed at the end.
