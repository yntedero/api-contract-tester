# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server**: `pnpm dev`
- **Build (type-check + compile)**: `pnpm build`
- **Type-check only**: `pnpm type-check` (runs `vue-tsc --build`)
- **Lint**: `pnpm lint` (runs oxlint then eslint sequentially via `run-s lint:*`)
- **Format**: `pnpm format` (runs `oxfmt src/`)
- **Unit + integration tests**: `pnpm vitest run`
- **E2E tests**: `pnpm exec playwright test` (requires dev server; handled by playwright.config.ts)
- **Watch mode**: `pnpm vitest` (interactive)

## Architecture

Vue 3 + TypeScript + Vite application for API contract testing. Three-panel layout: left sidebar (endpoint tree + filters), center panel (test results), right panel (dashboard / detail tabs).

### State & Logic

- **Composables** (`src/composables/`) contain all business logic — this is a composable-centric design:
  - `useSchemaParser` — parses OpenAPI schemas via @apidevtools/json-schema-ref-parser
  - `useMockData` — generates mock request/response data from JSON Schema
  - `useContractValidator` — validates responses against schema contracts
  - `useTestGenerator` — generates test cases from endpoints
  - `useTestRunner` — executes tests and collects results
  - `useCoverage` — computes endpoint/field coverage metrics
  - `useTheme` — dark/light theme toggle (persisted to localStorage, sets `data-theme` on `<html>`)
  - `useKeyboardNavigation` — keyboard shortcuts
  - `useReportExport` — exports test results

- **Store** (`src/stores/contractStore.ts`) — single Pinia setup store; orchestrates composables and holds shared reactive state. Composables are instantiated once inside the store.

- **Routing**: Vue Router 5 with HTML5 history mode (`src/router/index.ts`)

### Components (`src/components/`)

Organised by panel: `layout/` (AppShell, TopBar, BottomBar), `sidebar/` (LeftSidebar, EndpointTree, StatusFilters, EndpointSearch), `center/` (CenterPanel, TestResultList, TestResultCard, TestResultsHeader), `right/` (RightPanel, DashboardView, DetailView, PanelTabs, StatsGrid, CoverageBar, EndpointCoverage, FieldHeatmap, SeverityChart, JsonViewer, TestDetail), `schema/` (SchemaEditorView, SchemaSlideOver, CodeEditor).

### Tests (`src/__tests__/`, `e2e/`)

- **Unit**: `src/__tests__/unit/` — one file per composable (vitest + @vue/test-utils)
- **Integration**: `src/__tests__/integration/` — SchemaLoad.test.ts, TestRunner.test.ts
- **E2E**: `e2e/full-flow.spec.ts` — Playwright, tests full user flow including theme toggle and filtering

## Code Style

- **Formatter**: oxfmt — no semicolons, single quotes
- **Linting**: Two-stage pipeline: oxlint (with eslint/typescript/unicorn/oxc/vue plugins) runs first, then eslint (with eslint-plugin-oxlint to disable overlapping rules)
- **Indentation**: 2 spaces, LF line endings, max line length 100
- **TypeScript**: `noUncheckedIndexedAccess` is enabled — handle potentially-undefined indexed access
- **Node**: requires ^20.19.0 || >=22.12.0

## Theming Pattern (Tailwind 4 + CSS variables)

`src/assets/main.css` uses Tailwind 4's `@theme` block to expose CSS custom properties as Tailwind color utilities (e.g. `bg-bg-primary`, `text-text-secondary`, `border-border`). The underlying values are defined as CSS variables on `:root` / `[data-theme='dark']` and `[data-theme='light']`. Dark mode uses a `@custom-variant dark` that targets `[data-theme="dark"]` on the `<html>` element rather than the `prefers-color-scheme` media query.

- **Path alias**: `@` maps to `./src` (configured in both vite.config.ts and tsconfig.app.json)
