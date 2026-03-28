# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server**: `pnpm dev`
- **Build (type-check + compile)**: `pnpm build`
- **Type-check only**: `pnpm type-check` (runs `vue-tsc --build`)
- **Lint**: `pnpm lint` (runs oxlint then eslint sequentially via `run-s lint:*`)
- **Format**: `pnpm format` (runs `oxfmt src/`)

No test runner is configured yet.

## Architecture

Vue 3 + TypeScript + Vite application for API contract testing. Early-stage project.

- **State management**: Pinia 3 (composition API / setup stores in `src/stores/`)
- **Routing**: Vue Router 5 with HTML5 history mode (`src/router/index.ts`)
- **Path alias**: `@` maps to `./src` (configured in both vite.config.ts and tsconfig.app.json)

## Code Style

- **Formatter**: oxfmt — no semicolons, single quotes
- **Linting**: Two-stage pipeline: oxlint (with eslint/typescript/unicorn/oxc/vue plugins) runs first, then eslint (with eslint-plugin-oxlint to disable overlapping rules)
- **Indentation**: 2 spaces, LF line endings, max line length 100
- **TypeScript**: `noUncheckedIndexedAccess` is enabled — handle potentially-undefined indexed access
- **Node**: requires ^20.19.0 || >=22.12.0
