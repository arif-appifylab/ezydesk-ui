# EzyDesk — round 3 brief (read fully before you start)

EzyDesk is a Vite + React clickable dummy UI (mock data, local state only, no backend) for an all-in-one platform for SaaS and ecommerce teams: omnichannel inbox (website chat, email, Messenger, Instagram, WhatsApp, Telegram, SMS), live visitors, social comments, requests/tickets, contacts/deals/campaigns, projects, calendar & meetings, docs, team chat, shifts, help center, client portal, status page, automations, AI agents via MCP, integrations, reports, settings.

Feature sources: `../EzyDesk-Feature-List.md` (Part B sections, Part D connections, Part E flows) and `ADDITIONS.md` in this folder. Build/verify only what those describe. No emoji, no lorem ipsum, sentence case, calm realistic density.

## The project now has THREE separate apps (Vite multi-page)
| App | Entry | Code | Who |
|---|---|---|---|
| Main dashboard | `index.html` → `src/main.jsx` → `src/App.jsx` | shell `src/designs/d4/Shell.jsx`, pages `src/pages/<section>/` | the org's team |
| Super admin | `admin.html` → `src/apps/admin/main.jsx` | `src/apps/admin/` (nav.js, App.jsx, Shell.jsx, data.js, pages/<id>/) | the EzyDesk team (platform owner) |
| Client portal | `portal.html` → `src/apps/portal/main.jsx` | `src/apps/portal/Portal.jsx` | an org's logged-in customers (branded "Acme") |

Dev URLs (server already running on 5173 — never start another): `http://localhost:5173/#/inbox/mine`, `http://localhost:5173/admin.html#/dashboard/home`, `http://localhost:5173/portal.html`. Theme can be toggled in each app; light is the default.

All three use the **Bento** design (`src/designs/d4/`: floating rounded panels, labelled icon rail, side panel, top bar) with the **EzyCourse 2.0 colour system**: white surfaces on a light grey page (#f2f4f7), primary blue-violet #524ef0 (hover #3a34df, soft #f4f4ff/#e8e7ff), neutral text #101828 / #344054 / #667085, borders #eaecf0, Inter font, radii 6–12px, soft small shadows. Dark mode stays available.

## Shared code (do NOT edit unless your task says so)
`src/components/ui.jsx` (UI kit: PageHeader, Button, Chip, Count, Dot, Avatar, AvatarStack, Panel, KpiRow, Tabs, Segmented, Table, ListItem, Field, Input, Textarea, Select, Switch, Checkbox, Progress, Empty, Modal, Drawer, Menu/MenuItem/MenuLabel), `src/styles/*.css`, `src/designs/d4/*`, `src/designs/frame.css`, `src/layout/parts.jsx`, `src/nav.js`, `src/menu.js`, `src/data/mock.js`, `src/apps/admin/nav.js`, `src/apps/admin/data.js`. Colours only via CSS variables from `src/styles/tokens.css` (`--bg --panel --panel-2 --pill --line --line-2 --fg --muted --faint --accent --accent-strong --accent-soft --on-accent --ok/--warn/--bad/--info and -soft, --note, --r`). Page CSS classes are prefixed with the folder/section id.

If you need a change in a file you don't own, put it in your final report instead of making it.

## Verifying
- Build: `npx vite build --outDir .build-<you> --emptyOutDir`, then delete that folder. If it fails only because of a file another agent is editing right now, re-try after a minute, then note it.
- Browser: open your **own new tab** in the browser pane, work only in it, close it at the end. Screenshots may time out if the pane is hidden — then verify with page scripts and say so. Check at ~1440 and ~1024 wide, light theme first, dark spot-check.
- Final report: short — what you built/fixed, what you verified, what you couldn't, cross-area issues for others.
