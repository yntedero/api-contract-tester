# API Contract Tester — Design Spec

## Overview

A client-side web app where users paste an OpenAPI 3.0/Swagger schema (JSON or YAML), and it automatically generates test cases, validates API contracts, and shows a detailed report with coverage analytics. No real API calls — everything simulated internally.

## Design Decisions

- **Visual style:** Modern SaaS dashboard (Linear/Vercel aesthetic)
- **Color palette:** Blue/Cyan accent on dark background, semantic colors for status (green/red/amber)
- **Architecture:** Composable-centric — business logic in composables, thin Pinia store, thin components

## Stack

**Runtime:**
- Vue 3.5 + Pinia 3 + Vue Router 5 (existing)
- `js-yaml` — YAML parsing
- `ajv` + `ajv-formats` — JSON Schema validation
- `@apidevtools/swagger-parser` — OpenAPI parsing, $ref resolution, circular ref detection
- `@faker-js/faker` — realistic mock data generation
- `codemirror` 6 + `@codemirror/lang-json` + `@codemirror/lang-yaml` + `vue-codemirror` — code editor

**Dev/Build:**
- `tailwindcss` 4 + `@tailwindcss/vite`
- `vitest` + `@vue/test-utils`
- `playwright`

**Not adding:** chart library — severity chart and heatmap rendered with pure HTML/CSS.

## Layout

### Desktop (>1024px) — Three-Panel

- **Top bar:** Logo, Load Example, Run All Tests, Edit Schema, theme toggle
- **Left sidebar (240px):** Search, status filters (All/Pass/Fail), endpoint tree grouped by tag with pass/fail badges
- **Center (flex):** Test results list grouped by category (Happy/Negative/Composition), each card shows method, name, status, summary
- **Right panel (300px):** Tab toggle between Dashboard (stats, coverage) and Detail view (payload, diff, errors)
- **Bottom bar:** Schema info, Copy Report button, execution time

### Mobile (<768px)

Panels collapse into tabs: Endpoints | Tests | Dashboard

### Tablet (768-1024px)

Sidebar collapses with toggle button, center + right remain.

## Component Tree

```
AppShell.vue
├── TopBar.vue
├── LeftSidebar/
│   ├── EndpointSearch.vue
│   ├── StatusFilters.vue
│   └── EndpointTree.vue
├── CenterPanel/
│   ├── TestResultsHeader.vue
│   └── TestResultList.vue
│       └── TestResultCard.vue
├── RightPanel/
│   ├── PanelTabs.vue
│   ├── DashboardView/
│   │   ├── StatsGrid.vue
│   │   ├── CoverageBar.vue
│   │   ├── EndpointCoverage.vue
│   │   └── FieldHeatmap.vue
│   └── DetailView/
│       ├── TestDetail.vue
│       └── JsonViewer.vue
├── SchemaEditor/
│   ├── CodeEditor.vue
│   └── SchemaActions.vue
└── BottomBar.vue
```

## Data Flow

```
User pastes schema
  → useSchemaParser (js-yaml + SwaggerParser.dereference)
    → contractStore.setSchema(parsed)
      → useTestGenerator (per endpoint, uses useMockData/faker)
        → contractStore.setTestCases(cases)
          → useTestRunner (50ms stagger, calls useContractValidator per case)
            → contractStore.setResults(results)
              → useCoverage (computed from results)
```

## State Management

Single Pinia store `contractStore`:

```typescript
interface ContractState {
  rawSchema: string
  parsedSchema: OpenAPIDocument | null
  endpoints: ParsedEndpoint[]
  parseError: string | null
  testCases: Map<string, TestCase[]>   // endpointId → cases
  results: Map<string, TestResult[]>   // endpointId → results
  isRunning: boolean
  progress: { current: number; total: number }
  selectedEndpoint: string | null
  selectedTest: string | null
  filters: { status: 'all' | 'pass' | 'fail'; category: 'all' | 'happy' | 'negative' | 'composition' }
  sortBy: 'endpoint' | 'severity' | 'category'
}
```

Composables are pure functions/reactive objects. Store only holds state and coordinates composable calls. Components read via `storeToRefs()`.

## Schema Editor UX

- **Initial state:** Full-screen editor view (before schema loaded). CodeMirror with JSON/YAML auto-detect.
- **After load:** Editor accessible via "Edit Schema" button in top bar, opens as slide-over panel from left.
- **Auto-detect:** First significant char `{` = JSON, else YAML. CodeMirror language mode switches automatically.
- **Validation feedback:** Inline error banner below editor showing line/position of parse errors.
- **Example schema:** Built-in demo with 6+ endpoints (users, products, orders), nested $ref, oneOf (payment: card | bank_transfer), allOf (base + extended), anyOf (search filters), enums, required/optional, arrays of objects, path/query/header params, multiple response codes (200, 201, 400, 404, 422).

## Test Generation

### Happy Path (3 per endpoint)
- `valid_all_required` — all required fields with realistic mock data
- `valid_required_only` — only required, optional omitted
- `valid_all_fields` — required + optional

### Negative (N per endpoint, depends on schema)
- `missing_{fieldName}` — one per required field
- `wrong_type_{fieldName}` — one per field
- `boundary_empty_string`, `boundary_null`, `boundary_zero`, `boundary_negative`, `boundary_long_string`, `boundary_empty_array`
- `enum_violation_{fieldName}` — one per enum field
- `extra_unexpected_fields`
- `invalid_path_param`, `invalid_query_param`

### Schema Composition (depends on schema)
- `oneOf_variant_{N}` — each valid variant + `oneOf_invalid_hybrid`
- `allOf_partial_{N}` — missing one sub-schema
- `anyOf_variant_{N}` + `anyOf_combined`

### Mock Data Generation (useMockData)
Faker.js generates data based on field name + type + format:
- `email` → `faker.internet.email()`
- `id`/`uuid` → `faker.string.uuid()`
- `name` → `faker.person.fullName()`
- `date`/`createdAt` → `faker.date.recent().toISOString()`
- `price`/`amount` → `faker.number.float()`
- Fallback: type-based generation

## Contract Validation

- **Request validation:** `ajv.validate(requestBodySchema, testPayload)` — collect all errors with paths
- **Response simulation:** Generate mock response matching 200/201 response schema. For fail cases also generate broken response and validate.
- **Status code mapping:**
  - Happy path → 200/201
  - Missing required → 400
  - Wrong type → 422
  - Enum violation → 422
  - Invalid params → 400
  - Extra fields → 200 (warn if `additionalProperties: false`)

### TestResult Shape

```typescript
interface TestResult {
  id: string
  endpointId: string
  category: 'happy' | 'negative' | 'composition'
  name: string
  input: unknown
  expectedStatus: number
  actualStatus: number
  validationErrors: ValidationError[]
  status: 'pass' | 'fail' | 'warn'
  duration: number
}
```

Pass = validation behavior matches expectation. Fail = schema didn't catch what it should, or caught a false positive.

## Coverage Dashboard

- **Stats Grid:** 4 cards — Passed, Failed, Warnings, Coverage %
- **Overall Coverage Bar:** Stacked horizontal bar (pass/fail/warn segments)
- **Per-Endpoint Coverage:** Mini progress bars with color coding (green 100%, blue >50%, red <50%, gray 0%)
- **Severity Chart:** Stacked horizontal bar per category (Happy/Negative/Composition)
- **Field Heatmap:** CSS Grid — rows=endpoints, columns=field names, cells colored green/red/gray with hover tooltip

All charts rendered with pure CSS (flex proportional widths, grid cells).

## Report Export

"Copy Report" button generates structured Markdown and copies to clipboard via `navigator.clipboard.writeText()`. Report includes: summary stats, per-endpoint results table, all failures with details, coverage metrics.

## Keyboard Navigation

- `↑`/`↓` — navigate test list
- `Enter` — expand test detail
- `Escape` — close detail, return to dashboard
- `Ctrl+Enter` — Run All Tests
- `Ctrl+E` — toggle Schema Editor

Implemented via `useKeyboardNavigation` composable with `onKeydown` on `document`.

## Theme System

- CSS variables on `:root` (dark) and `[data-theme="light"]` (light)
- Tailwind 4 `@theme` integration mapping CSS variables to tokens
- Toggle persists to `localStorage`
- Variables: `--bg-primary`, `--bg-secondary`, `--bg-surface`, `--text-primary`, `--text-secondary`, `--accent`, `--border`, `--status-pass`, `--status-fail`, `--status-warn`

## Animations

- Panel transitions: `transition: width 200ms ease`
- Test result fade-in during run
- Progress bar: `transition: width 100ms linear`
- Endpoint tree expand/collapse: `max-height` transition
- Mobile tab switch: slide transition
- All CSS transitions, no JS animation libraries

## Testing

### Unit Tests (Vitest)

**useSchemaParser:** valid JSON, valid YAML, invalid YAML, invalid JSON, nested $ref, circular $ref, missing $ref, endpoint extraction.

**useTestGenerator:** happy path count, missing-field cases per required field, wrong-type cases, boundary cases, composition cases, correct total count for known schema.

**useContractValidator:** catches missing required, type mismatch, enum violation, pattern mismatch; passes valid payload; correct mock response generation; correct status code mapping.

**useMockData:** email fields, UUID fields, date fields, type-based fallback.

**useCoverage:** correct coverage %, correct field heatmap matrix.

### Integration Tests (Vitest + Vue Test Utils)

- Load example schema → parse → endpoint tree renders
- Run all tests → progress updates → results appear
- Filter by status → list updates
- Click endpoint → tests filtered

### E2E (Playwright)

- Full flow: open → load example → run tests → verify dashboard
- Schema editor: paste custom schema → parse → verify endpoints
- Export: run tests → copy report → verify clipboard
- Theme toggle: switch → verify CSS variables
- Responsive: resize to mobile → verify tab navigation
