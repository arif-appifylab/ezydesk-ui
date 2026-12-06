# Round 2: improvements and AI — shared brief for every area agent

You are one of eight agents working at the same time in the same folder. Nobody is available to answer questions: make sensible decisions and list them in your final report.

**Read first, in this order:**
1. `audit/FIX-BRIEF.md` — the round 1 brief. Its **file ownership rules, shared building blocks, deep-link conventions and canonical demo facts still apply in full.** Its "What NOT to touch" section is replaced by the one below (AI and section B are now in scope).
2. `DESIGN.md` (binding).
3. `audit/FIX-REPORT.md` — what round 1 already fixed. Do not redo or undo it.
4. Your audit file(s) in `audit/`.
5. `CONVERSATIONS_PLAN.md` and `BOARDS_CHAT_PLAN.md` — owner decisions; do not undo anything in them.

## What to build in this round

1. **Section B (improvements) of your audit file: build every item.** Each one was checked against a named product; build it the way that product does it, in the place the audit names. Keep it realistic and small enough to be clear.
   - Skip an item only if: it duplicates something that already exists (round 1 may have built part of it), it contradicts an owner decision in the plan files, or it is an AI item that belongs to the AI agent. Say which and why in your report.
   - If two items overlap, build one control that covers both.
2. **AI, in your own folders.** The owner's product decision:
   - EzyDesk has **built-in AI that runs on AI credits.** Every workspace gets **AI credits included** in its plan each month, can **add more credits**, or can switch to **its own API key** (Anthropic or OpenAI).
   - A person's own Claude or Codex app connected through the EzyDesk MCP server is a **separate, optional** way to work from their own app. It does **not** power anything inside EzyDesk's own screens. Never claim that an EzyDesk screen runs on the user's Claude subscription or "your connected Claude".
   - The shared store is `src/data/aiCredits.js` (`useAi`, `getAi`, `creditsLeft`, `aiSourceLine`, `spendCredits`, `AI_SETTINGS_HREF`). Under any AI feature in your area, show the short source line `aiSourceLine(ai)` (e.g. "Uses your workspace AI credits · 1,860 left") with a link to `/ai/connections` where it fits. Call `spendCredits()` when an AI action runs; if it returns false, show "Out of AI credits" with a link to add credits, and do not run the action.
   - Also fix the AI findings in sections A, C and D of your audit file that round 1 skipped (AI drafts, summaries, "Plan my day", "Plan with AI", handover summaries, AI triggers, the AI topics report…), in your own folders only.
3. **Standing instruction from the owner: the UI must be clean and the UX easier.** New features must not clutter existing screens: prefer a menu item, a tab, a drawer or a setting over another always-visible button. One primary button per area. Sentence case, verbs on buttons, no counts on tabs, one toast, one confirm.

## What NOT to touch

- Files outside your owned folders (see your task). List needs under "Needs from others" in your report.
- Conversations (`src/pages/inbox/`), Boards (`src/pages/projects/`), Team chat (`src/pages/messages/`), Social comments and the Slack and Discord drawers (`src/pages/integrations/chatApps.jsx`) were rebuilt recently: no changes there unless your task says so.
- Do not rename "Conversations". Do not re-add sprints, story points, the Reminders page, two-way Slack sync of chat rooms, or a Discord channel per incident.
- No new npm packages, no real network calls, no git commands that change state. Do not edit `audit/0*.md`, `audit/FIX-*.md` or this file.

`npx vite build` may fail because of another agent's half-written file: if the error is not in your files, wait and retry; never touch their files. Your own files must build before you finish.

## Final report (your last message)

Plain text, short bullets:
1. Built from section B (item number → what and where).
2. AI changes (credits wording, `spendCredits`, AI findings fixed).
3. Skipped, with the reason.
4. Decisions you made that nobody specified.
5. Needs from others: exact file, change and reason.
6. Whether `npx vite build` passed at the end.
