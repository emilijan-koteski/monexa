# Changelog

All notable changes to the Monexa MCP server are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html): a major version removes or renames a tool or breaks a tool's schema, a minor version adds a tool or an optional parameter, and a patch version fixes bugs.

## [Unreleased]

### Changed

- `list_recurring_expenses` says that `nextRunDate` only applies while a recurring expense is active.
- `list_categories` and `list_payment_methods` return the order the user arranged in the app.

## [2.1.0] - 2026-12-26

### Added

- Budgets: `list_budgets`, `get_budget`, `suggest_budget_amount`, `create_budget`, `update_budget` and `delete_budget`.
- Challenges, which limit how many expenses a category may get per week or month: `list_challenges`, `get_challenge`, `create_challenge`, `update_challenge` and `delete_challenge`.
- `create_trend_report`, `update_trend_report` and `delete_trend_report`. Trend reports were read-only before.
- Currencies `HUF` and `RSD` in every currency parameter and result.
- `place` on records and recurring expenses: a shop, restaurant or other place the user typed. It can be set when creating and updating them, and `list_records` and `get_spending_summary` can filter by it.
- `get_place_summary`, which totals expenses, or the records of one category, by place.
- `groupId` and `groupExpenseShareId` on records, set when a record is the user's share of a shared-group expense.

### Changed

- Updated the MCP TypeScript SDK to 2.6. Request bodies sent with `Content-Encoding` are now refused with 415, and 405 responses carry an `Allow` header.
- Node 22.12 or newer is required.
- `delete_category` and `delete_payment_method` describe what blocks a deletion, `delete_category` says that it also deletes budgets for only that category and its challenges, and `update_category` says what blocks a change from expense to income.
- `search` in `list_records` and `get_spending_summary` finds the same records: by category name, by place, by description, or by an amount that starts with the number.
- `list_records` sorted by amount compares records in different currencies by their worth in the user's currency.

### Security

- Updated `zod`, `body-parser`, `qs`, `hono` and `@hono/node-server` to versions without known vulnerabilities.

## [2.0.0] - 2026-10-17

### Changed

- Rewritten as a hosted remote MCP server at `https://mcp.monexa.world/mcp`, using the Streamable HTTP transport with OAuth 2.1 and personal access tokens (`mnx_pat_…`) for authentication. Tokens are exchanged at the Monexa backend for short-lived delegated credentials.
- The stdio npm package `monexa-mcp-server@1.x` is deprecated. Connect to the hosted server instead; see [docs/MCP.md](../docs/MCP.md).

### Added

- 22 tools, each with a title, input and output schemas and `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint` annotations:
  - Profile and settings: `get_profile`, `update_settings`.
  - Records: `list_records`, `get_record`, `create_record`, `update_record`, `delete_record`.
  - Categories: `list_categories`, `create_category`, `update_category`, `delete_category`.
  - Payment methods: `list_payment_methods`, `create_payment_method`, `update_payment_method`, `delete_payment_method`.
  - Recurring expenses: `list_recurring_expenses`, `create_recurring_expense`, `update_recurring_expense`, `delete_recurring_expense`.
  - Reports: `get_spending_summary`, `list_trend_reports`, `get_trend_report_data`.
- Server icons (SVG and PNG), served from `/icon.svg` and `/icon.png` and advertised in the server metadata and the MCP Registry manifest.
- Server instructions describing Monexa's data model, currencies and date formats.
- `server.json` for the official MCP Registry, published as `io.github.emilijan-koteski/monexa`.
- `npm run check`, a drift guard that keeps the tools in step with the backend's API routes, and a generated [TOOLS.md](TOOLS.md).

### Removed

- The `login` and `register` tools, and sign-in with `MONEXA_EMAIL` and `MONEXA_PASSWORD`. Apps authenticate with OAuth or a personal access token instead.
- Local stdio operation and the configurable `MONEXA_API_BASE_URL`.

## [1.0.0] - 2026-02-17

- Initial release: a local stdio MCP server published to npm as `monexa-mcp-server`, signing in with a Monexa email and password.

[Unreleased]: https://github.com/emilijan-koteski/monexa/compare/mcp-v2.1.0...HEAD
[2.1.0]: https://github.com/emilijan-koteski/monexa/compare/mcp-v2.0.0...mcp-v2.1.0
[2.0.0]: https://github.com/emilijan-koteski/monexa/releases/tag/mcp-v2.0.0
[1.0.0]: https://github.com/emilijan-koteski/monexa/commit/25d2113
