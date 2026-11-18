# EzyDesk UI — brief for page builders

EzyDesk is one white-label dashboard for a tech organization: live chat, tickets ("Requests"), projects, CRM + email, calendar & meetings, team & shifts, team docs, messages, knowledge base, automations, AI via MCP, integrations, reports, incidents, settings. This is a **clickable dummy UI** (mock data, local state only, no backend) built with Vite + React. The look is fixed: a dark-by-default dashboard with an EzyCourse-style sidebar. The shell, routing, tokens and UI kit are done. You build section pages.

## Sources of truth (read these first)
- Feature list: `../EzyDesk-Feature-List.md` (relative to this folder). Read the Part B section(s) for your pages, plus any Part D connections and Part E flows that mention them. **Build only what the list describes. Do not invent features.** If the list mentions something, show it in a realistic place; if it doesn't, leave it out.
- Older single-file prototype with content ideas: `../ezydesk-dashboard.html` (search for `V.<section>`). Use it for tone and sample content, not as a layout to copy.
- Shared mock data: `src/data/mock.js` (org Acme Inc., products Acme CRM / Acme Pay, identity tags, shifts, team, customers). Reuse these names so the whole app tells one story. Today is Tue 17 Nov 2026; the viewer is Rafi Hasan, Support lead, Morning shift.

## Realism rules (the user was explicit)
- **Don't overdo it.** Calm, realistic density. One clear primary action per page. No decorative gradients, no emoji, no lorem ipsum, no marketing copy.
- **Model each screen on how real products do it** (the platforms named in your task). Same kind of layout, controls and labels a real user would expect — but in EzyDesk's own style, not a copy.
- Every page slug listed for your section in `src/nav.js` must render a distinct, believable screen (header, real-looking data, working tabs/filters/toggles/drawers with local state).
- Keep copy short and plain.

## Technical contract
- Your section lives in `src/pages/<sectionId>/`. `index.jsx` must `export default function Page({ page, section })` and switch on `page` (the slug from `src/nav.js`). Split into more files in that folder as you like.
- **Only create/edit files inside your own `src/pages/<sectionId>/` folders.** Do not edit `src/components`, `src/layout`, `src/styles`, `src/nav.js`, `src/data/mock.js`, `App.jsx`, or other sections. If you truly need a shared change, describe it in your final report instead.
- Use the UI kit in `src/components/ui.jsx` (PageHeader, Button, Chip, Count, Dot, Avatar, AvatarStack, Panel, KpiRow, Tabs, Segmented, Table, ListItem, Field, Input, Textarea, Select, Switch, Checkbox, Progress, Empty, Modal, Drawer, Menu/MenuItem/MenuLabel) and the utility classes in `src/styles/base.css` (`row`, `stack`, `grid g2 g3 g4 g21`, `muted`, `faint`, `small`, `xs`, `truncate`, `divider`, chip tones `ok warn bad info acc`). Icons: `lucide-react` (v1 names, e.g. `House`, `ChartColumn`).
- Page-specific CSS goes in `src/pages/<sectionId>/<sectionId>.css`, imported by your index. **Prefix every class with your section id** (e.g. `.crm-board`) to avoid collisions.
- **Colors: only CSS variables from `src/styles/tokens.css`** (`--bg --panel --panel-2 --pill --line --line-2 --fg --muted --faint --accent --accent-soft --ok/--warn/--bad/--info and their -soft`, `--note`, `--r`). The app is dark by default and has a light theme; both must look right. Product colors from mock data are the only allowed literal colors.
- Normal pages render inside a padded scroll area; start with `<PageHeader>`. Sections marked `flush: true` in nav.js (inbox, docs, messages) get an edge-to-edge card that fills the height: build a full-height split layout (no PageHeader at the top; use internal headers), with columns that scroll independently.
- Customer-facing sections (widget, portal, booking, meeting) render full-screen with no dashboard shell, under a thin "Back to dashboard" bar. Show them as the customer would see them, branded "Acme".
- Must work down to ~900px wide without horizontal page scroll (the app's own sidebar hides below 900px).

## Verify before you finish
From this folder run: `npx vite build --outDir .build-<yourSection> --emptyOutDir` and fix every error; then delete that `.build-*` folder. Do **not** start a dev server (one is already running on port 5173 and hot-reloads your files). Also check there are no React key warnings or undefined imports in your code by reading it over once.

## Final report (keep it short)
Pages built (slug → one line each), which real platforms you modelled, and any shared change you'd need (or "none").
