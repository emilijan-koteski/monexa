# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Monexa is a personal finance / expense tracker with multi-currency support. The repo is a monorepo with three independently-built parts that all speak the same REST API:

- **Backend** (`cmd/`, `internal/`) — Go 1.26, Echo HTTP framework, GORM + PostgreSQL.
- **Frontend** (`frontend/`) — React 19 + Vite + TypeScript, MUI v7, TanStack Query.
- **MCP server** (`mcp-server/`) — remote MCP service (Express, Streamable HTTP at `https://mcp.monexa.world/mcp`) that exposes the API to AI assistants; it is an API *client* of the backend, deployed as its own Dokploy service.

Tool versions come from `mise.toml` (Go 1.26, Node 22); run `mise install`. Supported currencies are `MKD, EUR, USD, AUD, CHF, GBP, HUF, RSD`; supported languages are `EN, MK` (English/Macedonian).

## Commands

Database (required for backend) runs in Docker; backend and frontend run on the host for hot reload.

```bash
# Database — Postgres on localhost:5433 (postgres/postgres, db "monexa")
docker compose up -d

# Backend — http://localhost:9000, runs migrations on startup
go run ./cmd/api
go vet ./...
go test ./...                              # all tests
go test -race ./...                        # what CI runs
go test -run TestName ./internal/server/   # a single test
go run ./cmd/routes -write                 # regenerate docs/api-routes.json after adding/removing routes (CI runs -check)

# Frontend — http://localhost:5173
cd frontend && npm ci && npm run dev
npm run lint                               # eslint — the only frontend gate (no unit tests)
npm run build                              # tsc -b && vite build

# MCP server — needs a backend with OAuth configured (mcp-server/README.md)
cd mcp-server && npm ci && npm run dev        # tsx watch src/index.ts
npm run typecheck                             # tsc --noEmit
npm run check                                 # drift guard vs docs/api-routes.json (CI runs it)
npm run docs                                  # regenerate TOOLS.md
npm run build                                 # tsc -p tsconfig.build.json

# Whole app in Docker (same images as production) — UI on :3000, API on :9000
docker compose --profile app up --build
```

Env setup: `cp .env.example .env` and `cp frontend/.env.example frontend/.env` (example values work locally). `RequiredEnv` in [internal/server/config.go](internal/server/config.go) lists the vars the backend refuses to start without.

## Backend architecture

Strict one-directional layering: **handler → service → GORM model**. Do not skip layers or put DB access in handlers.

- **Wiring is manual and centralized.** [cmd/api/main.go](cmd/api/main.go) constructs every client, service, and job by hand and threads dependencies in. There is no DI container — adding a service means wiring it here, and construction order matters (services depend on earlier ones). All route registration lives in `routes.Register` ([internal/routes/routes.go](internal/routes/routes.go), fed by a `Deps` struct), which `cmd/routes` reuses to build the route inventory — register new handlers there, not in `main`.
- **Handlers** (`internal/handlers/`) bind the request, pull `claims` via `middlewares.GetUserClaims`, enforce ownership (`service.IsOwner(...)` → `responses.Unauthorized`), then delegate to the service. Each handler file has a `RegisterXHandler(e, service, restrictedMiddlewares...)` that defines its route group.
- **Responses are a fixed envelope.** Always return via the helpers in [internal/handlers/responses/responses.go](internal/handlers/responses/responses.go) (`SuccessWithData`, `FailureWithError`, `NotFound`, `Unauthorized`, `LegalAcceptanceRequired`, …). The JSON shape is `{status, data}` / `{status, message}` / `{status, error}`. Frontend and MCP client both unwrap `result.data`.
- **Request/response shapes** live in `internal/requests/` and `internal/responses/`; enums are Go types in `internal/models/types/`.
- **Migrations** ([internal/database/migrations.go](internal/database/migrations.go)) are a gormigrate slice run automatically at startup. Order is defined by **slice position, not by the timestamp ID** (e.g. `add_test_user` deliberately sits after later-dated migrations because it depends on seeded tables). **Append new migrations to the end of the slice**, each with a `Migrate` and `Rollback`. Migrations are forward-only in production. The database connection keeps no prepared statements (`describeEveryQuery`), because those fail in the old container while a deploy adds a column.
- **Auth** uses `echo-jwt` with HMAC (`JWT_SECRET`). Access tokens (15 minutes) and refresh tokens (30 days) belong to a sign-in, the `token_family` of `sessions`. `UserClaims` carry `UserID`, `TokenType`, `LegalAcceptedAt` and `SessionID`. Every renewal gives the refresh token a new 30 days, so users stay signed in as long as they open the app once in that time. `ActiveSessionMiddleware` checks on every request that the family still has an active session, so logout, a password change and account deletion end access tokens at once; `routes.Register` puts it first in `restrictedMiddlewares`, and a route group without those must add it itself. Reusing a rotated refresh token revokes the family, except within 60 seconds, when two tabs may have refreshed together, or when the replacement was never used (`sessions.used_at`), because then a phone lost the reply. Revoked sessions are kept until they expire so that reuse is noticed.
- **Rate limits** on login, register, forgot-password (per IP) and change-password (per user) use `limitPerIP` / `limitPerUser`. They are kept in memory, so every backend instance counts separately. New password rules go in `internal/services/password_policy.go`.
- **OAuth for AI apps** is an authorization server inside the backend (`/oauth/*`, `/.well-known/oauth-authorization-server`, consent and connected-app routes, personal access tokens `mnx_pat_…`). It exists only when `OAUTH_ISSUER_URL`, `MCP_RESOURCE_URL`, `MCP_CLIENT_ID` and `MCP_CLIENT_SECRET` are all set; a partial set is a startup error (`internal/server/oauth_config.go`). The MCP service exchanges an OAuth access token or PAT for a 5-minute delegated JWT (RFC 8693) and calls the normal REST API with it. `delegatedAccessGuard` in [internal/middlewares/delegated_access.go](internal/middlewares/delegated_access.go) lets delegated tokens reach only an allowlist of routes (and `monexa.read` / `monexa.write` scopes) — **a new REST route is denied to AI agents until it is added to that allowlist.**
- **Legal compliance is feature-flagged** via `LEGAL_COMPLIANCE_ENABLED`. When enabled, `LegalComplianceMiddleware` returns HTTP **451** if the user hasn't accepted the latest effective documents, and the legal routes/handlers are only registered then. `restrictedMiddlewares` is the slice threaded into every protected handler so the flag toggles behavior app-wide.
- **Multi-currency**: `CurrencyService` + the `exchange_rates` table. A daily job fetches rates from exchangerate-api.com (`EXCHANGE_RATE_API_KEY`); `FALLBACK`-source rates seeded via migrations are used when the key/API is missing. The job retries the currencies that failed after 1, 5 and 30 minutes, then emails `ALERT_EMAIL` when it is set. To convert many records, call `ConvertRecords` once; `GetRate` runs a query per lookup.
- **Record search** is one rule in `record_search.go`, used by `GET /records`, its summary and `GET /categories/statistics`, so a list always holds what the statistics counted: category name, place or description contains the text, or the amount in its own currency starts with the number. Do not search in SQL beside it. Sorting by amount compares worth in the user's currency.
- **Places**: `place` on `records`, `recurring_expenses` and `group_expenses` is optional text that the user types, such as a shop. There is no table of places and nothing is derived from a location. `textKey` decides that two texts are the same whatever their case and spaces, so compare and filter with it (`atPlace`) and not in SQL. Save a place through `usualSpelling` or `changedPlace`, which write it the way the user wrote it last. `GET /places/statistics` takes the filters of `GET /records` and counts expenses only, unless a category is given. Routes that suggest texts (`/records/suggestions`, `/records/usual`) leave out records made by recurring expenses and records linked to a group.
- **Shared groups** (`group_*.go` in services/handlers): trip and household splitting with guests and linked accounts (invite codes), expenses split equally or by exact amounts in integer cents (`utils.Allocate`), balances computed on read, and tick-off payments. Writes lock the group row (`withLockedGroup`) and re-check membership; non-members get 404. A member who turns on sync gets their share as a personal `records` row in the expense's currency, linked by `group_expense_share_id`; `RecordService` refuses changes to such a record's amount, currency or date (409), and deleting it removes only the personal record until that share syncs again. Its description and place follow the expense until the member changes them; `records.synced_description` and `synced_place` hold what the group wrote last, to tell the two apart. Group routes are not in the delegated allowlist.
- **Budgets** (`budget_*.go` in services/handlers): an amount per calendar week, month or year for all expense categories or a chosen set. Only the settings of a budget are stored, with its amounts in `budget_limits` (one row per period in which the amount changed); spending, status and history are computed on read, with the arithmetic in `budget_period.go` and `budget_math.go` kept free of database code. Record dates are the user's clock time, so clients send their own `today`. Writes, and `CategoryService.Delete`, first lock the user row (`lockBudgetOwner`); deleting a category also deletes the budgets it leaves empty, because a budget without categories must never cover everything. Budget routes are not in the delegated allowlist.
- **Challenges** (`challenge_*.go` in services/handlers): how many expenses a category may get per calendar week or month, one challenge per category and period. They follow the budgets: only the settings are stored, with the limits in `challenge_limits`, and `challenge_math.go` counts on read. Unlike budgets, periods before the challenge started have no limit. `Create` locks the category against deletion instead of the user row; deleting a category deletes its challenges, and it cannot become income while it has one. Challenge routes are not in the delegated allowlist.
- **Wants**: `records.is_want` and `recurring_expenses.is_want` mark a single expense as a want; a recurring expense copies its mark to the records it creates. Unmarked means "not marked" and must never be counted or described as a need. Income is never marked: `staysWant` drops the mark on every write, and a category that becomes income clears the marks of its records. `GET /categories/statistics` adds `wantCount` and `wantAmount` for expense categories, and nothing else depends on the mark. The MCP tools do not return it.
- **Background jobs** (`internal/jobs/`) are ticker loops started in `main` (session cleanup, exchange-rate update, reset-token cleanup, account deletion, recurring-expense generation, OAuth cleanup, deleted-item cleanup). Each runs at startup and then every 24h, except recurring-expense generation, which runs daily at 00:05 UTC (`runDaily`) so records appear on the day they are due.
- **Deleting** a record, recurring expense, category, payment method or trend report only sets `deleted_at`. `DeletedItemService` erases the row after 30 days, which the privacy policy promises, so a new table that refers to one of these must be cleared there first. Closed accounts are anonymized instead (`FinalizeUserDeletion`). `records.recurring_expense_id` has no foreign key and may point to an erased expense; it only marks the record as recurring.
- **Request bodies** are limited to 1 MB (`server.BodyLimit`) and to 16 KB under `/oauth/`.
- **PPID** is a pseudonymous per-user ID derived as `HMAC(PPID_SECRET, userID)` at registration (`internal/utils/ppid.go`). Reuse the secret across environments to keep IDs stable.
- Client IPs come from `X-Forwarded-For`, trusting Traefik/Cloudflare ranges (`internal/server/ip.go`); the server drains in-flight requests on SIGTERM.

## Frontend architecture

- **API access** goes through [frontend/src/api/apiClient.ts](frontend/src/api/apiClient.ts), a `fetch` wrapper that refreshes the access token in its last minute, retries once on 401, shares one refresh between concurrent requests and, through the Web Locks API, between tabs, and redirects to `/legal-acceptance` on a 451. Auth endpoints bypass it.
- **Data layer** is TanStack Query. Each `src/services/*.ts` exports both raw API functions and the `useQuery`/`useMutation` hooks plus its query keys. Services import each other's query keys to invalidate across domains (e.g. `recordService` invalidates `trendReportQueryKeys`) — keep those cross-invalidations in mind when adding mutations.
- **Config** is `src/config/env.ts` reading `import.meta.env.VITE_*` (`VITE_API_BASE_URL`, `VITE_LEGAL_COMPLIANCE_ENABLED`, optional `VITE_MCP_URL`). These are baked in at build time.
- **Routing** ([frontend/src/routes/routes.tsx](frontend/src/routes/routes.tsx)) uses lazy-loaded pages with `ProtectedRoute` / `AuthRoute` wrappers; legal routes are conditional on the compliance flag. Declare pages with `lazyPage`, not `lazy`: it reloads the app once when a deploy has removed the page's chunk, and `RouteErrorBoundary` covers whatever still fails.
- **Record and recurring-expense dates** are the user's own clock time marked as UTC, not real instants. Write them with `toApiDateTime` and read them with `fromApiDateTime` ([frontend/src/utils/date.ts](frontend/src/utils/date.ts)); `new Date(record.date)` shifts them by the user's UTC offset.
- **Failed loads** must not look like empty lists. Pass the page's queries to `combineLoads` ([frontend/src/utils/queryLoads.ts](frontend/src/utils/queryLoads.ts)) and show `LoadError` when it reports `failed`.
- **Empty lists** use the shared `EmptyState` component with a title, a message or both. Do not style another box for it.
- **The current day** in a component comes from `useToday`, not from a `new Date()` that is only read once: the installed app stays open for days.
- **Content-Security-Policy** is set in [frontend/nginx.conf](frontend/nginx.conf) and is not active in `npm run dev`. Loading anything from another origin needs a change there.
- **Icon-only buttons** need an `aria-label` from the locale files.
- **Headings** are declared, not implied: a `Typography` variant only sets the size and renders a `<p>`. Give each page one `component="h1"` and its sections `component="h2"`; dialog titles are already `h2`.
- **Dialogs** use `AppDialog`, not MUI's `Dialog`. Phone keyboards cover the page instead of resizing it, so `followVisibleArea` ([frontend/src/components/app-dialog/visibleArea.ts](frontend/src/components/app-dialog/visibleArea.ts)) keeps an open dialog, with its buttons and the focused field, inside the part that stays visible. Do not size a dialog or its content with `vh` or `dvh`, which ignore the keyboard.
- **Forms with typed data** pass `hasUnsavedInput` to `AppDialog`, so a click beside the dialog does not discard them; Cancel, Escape and the back gesture still close it. The dialogs for records, recurring and group expenses, categories and payment methods do so; do the same in new forms.
- **Tap targets** are at least 44px on touch devices. The theme does this for MUI controls; for a small custom control use the `touch-area` mixin ([frontend/src/styles/_variables.scss](frontend/src/styles/_variables.scss)), which enlarges the tappable area without changing the look. Phone controls look smaller than that (buttons 36px, chips 32px) and get the rest from this area, so keep 44px between the centres of neighbours, for example `$phone-chip-row-gap` between rows of chips.
- **Landmarks** come from the layout: put a page's route under `AppLayout`, or under `StandaloneLayout` when it has no app header, so its content sits in `<main>`.
- **Shadows, borders and hover** follow one rule. Only what floats above the page has a shadow (dialogs, menus, pickers, popups, toasts, the add button), and it is always `$shadow-floating`. Cards and panels are flat with `$color-border`; controls use `$color-border-control`. On hover, a border goes to `$color-border-hover` when a click does something and stays as it is when not: use the `hover-border` mixin for cards and `hover-control` for chips, tiles and buttons ([frontend/src/styles/_variables.scss](frontend/src/styles/_variables.scss)); `theme.ts` does the same for MUI controls. Nothing moves or grows on hover.
- **Filters** that people tap to select use `FilterChip`, which sets the colour, the size and `aria-pressed`.
- **Text on phones** is smaller through the root font size in `src/theme/theme.ts` (13px below 600px), so write font sizes in `rem`, and no smaller than `0.7rem`, which is 9px there. Form fields are 14px there, except for typed text on iPhones, which stays at 16px because Safari zooms the page for anything smaller. Give gaps that keep tap targets apart in `px`.
- **Spacing on phones** comes from the `$phone-*` variables in [frontend/src/styles/_variables.scss](frontend/src/styles/_variables.scss): `$phone-gutter` (16px, page and dialog edges and the gap between sections), `$phone-card-padding`, `$phone-row-padding` for list rows and `$phone-field-gap` between fields. `theme.ts` sets the same for MUI cards, dialogs, 44px form fields, buttons, menus, small chips, line heights and letter spacing, so change sizes there first. Use the mixins `filter-chip-size`, `tag-size`, `toggle-size`, `dialog-button` and `page-title-row` instead of new heights. Pages set `padding-inline: 0` below 600px, because MUI's `Container` adds its own gutter.
- **Help texts** that explain a title, an option or a field go in a `HelpHint` beside it (`HelpDialogTitle` for a dialog title), not in a line below. Keep on screen what people need before they act: warnings, errors, results and what they consent to.
- **Amounts** come from `formatCurrencyAmount` / `formatRecordAmount`, which join the currency with a non-breaking space. People type them in `AmountField`, which reads a comma or a dot as the decimal separator; do not build another amount input. In a tight row, let what is beside the amount wrap to its own line (`flex-wrap: wrap` with `flex: 1 1 min-content` on the text).
- **Scroll positions** belong to `src/navigation/scrollMemory.ts`: a new screen starts at the top and Back returns to where it was left. Do not add `window.scrollTo` for navigation.
- **After signing in**, open the page with `openAfterSignIn` from `useAppNavigation`. It puts the screens above that page into the history, so Back does not leave the app.
- **Places** are typed in `PlaceField` and suggested with `SuggestionChips`, which narrow while the user types so that a tap never replaces their own text. Compare places with `textKey`, as the server does. Place queries have their keys under `recordQueryKeys.all`, so they reload with the records. A record without a description shows its place as the title, otherwise as a `PlaceTag`.
- **New records** start from `UsualRecords`, up to four things the user records often; it never fills in the amount. Choosing a category fills in the payment method used last in it, until the user chooses one.
- **Adding a category or payment method** from a form is the last option of `CategoryField` and `PaymentMethodField`. Render `QuickCreateDialogs` outside the form, because its submit event reaches a form around it.
- **Budgets** are computed by the server for the user's own day, so every budget request sends `today` from `useToday`. Any mutation that can change spending or a category must invalidate `budgetQueryKeys.all`; `budgetService` must not import the services that do so, or the imports become a cycle. `useBudgetAlerts`, mounted once in `AppLayout`, shows the toast when a budget falls to 50, 20, 5 or 0 percent; there are no other reminders.
- **Insights** (`/insights`) has the tabs Trends, Frequency, Places and Wants. Old `/trends` addresses redirect through `toCurrentPath`. Tabs that compare periods use `PeriodComparisonView`, which keeps the period in the address, with a `PeriodSource` that says which statistics to load.
- **Categories** (`/categories`) keeps every filter in the address, read and written only through `useCategoryFilters`, which drops values that are not valid. The server applies the period, payment methods, place and search; the type and the excluded categories are applied by `toSections` ([frontend/src/utils/categoryView.ts](frontend/src/utils/categoryView.ts)), which the rings, the summary and the list all draw from. The details page reads the same address; link to it from elsewhere with `categoryRecordsPath`. Arrows between periods are `PeriodStepper`.
- **Challenges** live in the Frequency tab of Insights (`/insights?tab=frequency`), beside a ranking built from `/categories/statistics`. A new one starts from `ChallengeSlot`, the open place after the last challenge. Invalidate `challengeQueryKeys.all` wherever `budgetQueryKeys.all` is invalidated. `useChallengeReminders`, mounted once in `AppLayout`, shows a toast when fresh data counts more times than before. Period arithmetic that budgets and challenges share is in `src/utils/periods.ts`.
- **Wants** are marked with `WantSwitch` in the record and recurring expense dialogs, or by tapping an expense in `WantsDialog`. Marking sends only `isWant` through `useToggleWant`, which saves the marks of one record in order. Keep the texts neutral: no scores, targets, advice or guesses, and never "need" for what is not marked.
- **Main sections** are listed in `src/config/navigation.ts` and shown as a bottom bar below 600px and as the drawer above. The bottom bar puts Home in the middle as a raised button, so the other sections must stay an even number; `$phone-bottom-nav-overhang` keeps page content clear of it. Open them with `openSection` from `useAppNavigation`, so history does not stack.
- **Landing page** (`src/pages/landing/`) is what signed-out visitors see at `/`; `AuthRoute` sends everyone else to Home. It is one example month: `usePassedCount` counts the lines scrolled past, `Balance` drains the liquid behind the page by their cost, and `LedgerLine` sets each line larger the more it cost. The purchases, prices and fixed exchange rates are in `sampleMonth.ts`, with their own amounts per language; the notes in the locale files (`LANDING_*`) quote some of them, such as the day the budget falls below 20 percent, the number of coffees and the five biggest expenses, so change both together. Call connected AI apps "chatbot" there, never MCP, and promise only what the delegated allowlist lets them do.
- **Chatbot guide** (`src/components/chatbot-guide/`) says how to connect Monexa to a chatbot. It is shown at `/connect-chatbot`, which anyone can open, and at `/settings/connected-apps/guide` inside the app. The steps of each chatbot are in `chatbots.ts` and `CHATBOT_GUIDE_*`; change them together with [docs/MCP.md](docs/MCP.md), and copy button names from the chatbot's own help pages. Monexa is in no chatbot's app directory, so every guide adds it by its URL.
- **Fonts** come from `--app-font`, set in `theme.ts`. Tilt Neon has no Cyrillic, so Nunito fills in Cyrillic letters in English and is the font for everything in Macedonian. Use the variable, not a font name.
- Conventions: one folder per component/page with a co-located `.scss`; forms use `react-hook-form` + `zod`; i18n via `i18next` with `src/locales/{en,mk}.json`; shared enums in `src/enums/`, types in `src/types/`.

## MCP server architecture

A stateless remote service (Express + MCP TypeScript SDK v2, Streamable HTTP) served at `https://mcp.monexa.world/mcp`. It is an API client of the backend, not part of it, and keeps no user data. See [mcp-server/README.md](mcp-server/README.md) for developers and [docs/MCP.md](docs/MCP.md) for users.

- **Auth.** Clients send an OAuth access token (`mnx_at_…`) or a personal access token (`mnx_pat_…`) as a bearer. The server exchanges it at the backend (RFC 8693, `POST /oauth/token`, authenticated as the MCP client with `MCP_CLIENT_ID`/`MCP_CLIENT_SECRET`) for a 5-minute delegated JWT, caches the result briefly in memory, and uses it for the REST calls. It publishes protected resource metadata that points clients at the backend as the authorization server.
- **Config** is validated at startup in [mcp-server/src/config.ts](mcp-server/src/config.ts). Its URLs and client credentials must match the backend's OAuth variables; the tables are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- **Tools** live in `mcp-server/src/tools/*`, one file per domain, registered through [mcp-server/src/tools/index.ts](mcp-server/src/tools/index.ts). Each tool lists the backend routes it calls in `covers`; routes that are deliberately not exposed are listed with a reason in `src/tools/excluded.ts`. `TOOLS.md` is generated from the registry.
- **Drift guard.** `npm run check` fails unless every route in `docs/api-routes.json` is covered by exactly one tool or excluded, tool metadata is complete, `TOOLS.md` is current and `server.json` matches `package.json`. After adding or removing a backend route: `go run ./cmd/routes -write`, add a tool or an `excluded.ts` entry, allow the route for delegated tokens if a tool needs it, `npm run docs`, and commit them together.
- **Versioning.** SemVer in `package.json` (mirrored in `server.json`), changes under `Unreleased` in `CHANGELOG.md`. Pushing the tag `mcp-vX.Y.Z` runs `mcp-release.yml`, which pushes the versioned image and publishes `server.json` to the MCP Registry; merging to `master` deploys independently.

## Comments

A PreToolUse hook (`.claude/hooks/comment_policy.py`) rejects new comments that break this rule, and a Stop hook re-checks uncommitted changes:

- Allowed: a doc comment of one or two short sentences, at most three lines, directly above a function, method or top-level type. Tool directives (`//go:`, `//nolint`, `eslint-disable`, `@ts-expect-error`) are fine.
- Not allowed: comments inside function bodies, between struct, interface, object or JSX members, at the end of a line, above test blocks, section banners, and ticket references.
- Express intent through names, small functions and named constants instead.
- Audit any path with `python3 .claude/hooks/comment_policy.py audit --lines <path>`. Use `/clean-comments <path>` to clean an area.

## No tests in this repo

This repo does not keep tests. No pull request may contain them, whatever they cover, and do not suggest keeping any.

Tests are a development tool only: write them freely to check your work and commit them locally while a feature spans several commits, but delete them before pushing. Test files the branch adds (`*_test.go`, `*.test.ts(x)`, `*.spec.ts(x)`, `__tests__/`, `testutil/`, `testdata/`) must not reach the remote; tests that already exist on `master` are fine, and tests committed then removed on the branch pass.

- [.claude/hooks/test_files_policy.py](.claude/hooks/test_files_policy.py) runs only for `git push` (via the hook's `if` filter), blocks it when the branch adds test files compared to `origin/master`, and rejects `--no-verify`. Commits are never blocked.
- The same script runs as a git `pre-push` hook from `.githooks/`. Enable it once per clone with `git config core.hooksPath .githooks`.
- Check manually with `python3 .claude/hooks/test_files_policy.py check`.

## CI & deployment

- CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) on PRs to `master`: `go vet` + `go run ./cmd/routes -check` + `go test -race`, MCP server `typecheck` + `check` + `build`, and frontend `eslint` + `vite build`.
- Deploys are image-based: pushing/merging to `master` builds backend/frontend/MCP images, pushes them to GHCR with a pinned `sha-<short>` tag, and calls the Dokploy API to roll the services (only the changed services rebuild). Dokploy never builds from source. Full details, env-var tables, MCP service and Cloudflare setup, and rollback steps are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
