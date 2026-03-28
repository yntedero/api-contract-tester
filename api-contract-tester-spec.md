# Benchmark Prompt: API Contract Tester (Vue + Vite)

You are working inside a freshly scaffolded Vite + Vue 3 project (TypeScript). The starter project has default boilerplate — nothing else. Your job is to turn it into a fully functional **"API Contract Tester"** application.

**Important:** You decide what packages, plugins, and tools to install. Don't ask — just install what you need via the package manager and proceed. Prefer well-maintained ecosystem packages over reinventing the wheel.

---

## What the app does

A web app where users paste an OpenAPI 3.0 / Swagger schema (JSON or YAML), and it automatically generates test cases, validates API contracts, and shows a detailed report with coverage analytics. Everything runs client-side — no real API calls. The app simulates request/response cycles internally.

---

## Core Requirements

### 1. Schema Input & Parsing
- Code editor textarea (with syntax highlighting) where the user pastes a full OpenAPI 3.0 JSON or YAML schema.
- Parse on submit: extract all paths, methods (GET/POST/PUT/DELETE/PATCH), parameters (path, query, header, body), request bodies, and response schemas (including `$ref` resolution).
- Show a parsed endpoint tree in a sidebar: grouped by tag, each node shows `METHOD /path` with a status badge (untested / pass / fail / partial).
- "Load Example Schema" button that populates the editor with a non-trivial demo schema (at least 6 endpoints, nested `$ref` objects, `oneOf`/`allOf`/`anyOf` usage, enums, required fields, array items, pagination params).

### 2. Test Case Generation Engine
For each endpoint, auto-generate test cases across these categories:

**Happy Path:**
- Valid request with all required fields populated with realistic mock data (proper emails, UUIDs, ISO dates, realistic strings based on field names).
- Valid request with only required fields (omit all optional).
- Valid request with all fields (required + optional).

**Negative / Edge Cases:**
- Missing each required field (one test per required field).
- Wrong type for each field (string where number expected, number where boolean expected, etc.).
- Boundary values: empty string `""`, `null`, `0`, negative numbers, extremely long strings (10,000 chars), empty arrays `[]`, nested nulls.
- Enum violations: send a value not in the enum list.
- Extra unexpected fields in the request body.
- Invalid path/query parameters (wrong type, empty, special characters).

**Schema Composition:**
- `oneOf`: test each valid variant + invalid hybrid matching none.
- `allOf`: test with partial schemas (missing one sub-schema).
- `anyOf`: test each variant + combined.

### 3. Contract Validation Engine
For each generated test case, simulate the expected behavior:
- **Request validation:** Check if the payload conforms to the request body schema. Report which fields fail and why (type mismatch, missing required, enum violation, pattern mismatch, min/max violation).
- **Response simulation:** Generate a mock response matching the declared `200` response schema. Also generate intentionally broken responses (missing fields, wrong types) and validate against the response schema.
- **Status code mapping:** Map test categories to expected HTTP status codes (happy path → 200/201, missing required → 400, wrong type → 422, etc.).

### 4. Test Runner UI
- "Run All Tests" button with a visible progress bar.
- Tests run with a small stagger/delay (50ms) so the user sees them ticking through.
- Each test shows: endpoint, test category, test name, input payload (collapsible JSON), expected result, actual result, pass/fail status, and a detailed diff if failed.
- Filtering: by endpoint, by category (happy/negative/composition), by status (pass/fail/all).
- Sorting: by endpoint, by severity, by category.

### 5. Coverage & Analytics Dashboard
After running tests, show a dashboard:
- **Overall coverage:** percentage of endpoints tested, fields covered, edge cases covered.
- **Per-endpoint breakdown:** mini progress bars per endpoint.
- **Severity chart:** horizontal stacked bar chart showing pass / fail / warning counts per category.
- **Field coverage heatmap:** grid where rows = endpoints, columns = field names, cells colored green (passed), red (failed), gray (not tested).
- **Summary stats:** total tests, passed, failed, warnings, execution time.

### 6. Report Export
- "Copy Report" button — copies a structured Markdown report to clipboard.
- Report includes: summary stats, per-endpoint results, all failures with details, coverage metrics.

---

## UI / UX Requirements

- **Layout:** Three-panel — left sidebar (endpoint tree + filters), center (test results list), right panel (detail view / dashboard toggle).
- **Dark theme** by default with a toggle for light. Use CSS variables for theming.
- **Responsive:** Panels collapse into tabs on narrow screens.
- **Keyboard navigation:** Arrow keys to navigate test list, Enter to expand, Escape to collapse.
- **Smooth animations:** Panel transitions, progress bar, test status updates.
- **JSON syntax highlighting** in all code displays.

---

## Technical Constraints

- TypeScript strict mode — all types, interfaces, and generics must be explicitly defined. No `any`.
- Vue 3 Composition API + `<script setup>` syntax everywhere.
- Proper Vue architecture: composables for logic (parsing, validation, test generation), components for UI, Pinia store(s) for state.
- `$ref` resolution must support `#/components/schemas/...` references, including nested/recursive refs with cycle detection.
- The built-in example schema must exercise all features: refs, oneOf/allOf/anyOf, enums, nested objects, arrays of objects, required vs optional, multiple response codes, path/query/header params.

---

## Testing

Write unit and integration tests covering:
- YAML parser: valid/invalid inputs, edge cases.
- `$ref` resolver: nested refs, circular refs, missing refs.
- Test case generator: verify it produces correct categories and counts for a known schema.
- Contract validator: verify it catches type mismatches, missing fields, enum violations.
- Key UI interactions: loading schema, running tests, filtering results.

---

## Claude Code Instructions

Use every tool at your disposal to maximize quality and speed:

- **Sub-agents:** Spin up parallel sub-agents for independent tasks (e.g., one for the parser logic, one for UI components, one for tests).
- **MCP servers:** Use any available MCP servers — Context7 for looking up library docs, filesystem for project scaffolding, etc.
- **Plugins:** Use all relevant Claude Code plugins for linting, security checks, code quality analysis.
- **Workflow:**
  1. First, audit the existing starter project structure.
  2. Install all needed dependencies in one go.
  3. Build the core logic layer (parser, validator, generator) as composables with full types.
  4. Build the UI component tree.
  5. Wire up the Pinia store.
  6. Add tests.
  7. Run all tests and fix any failures.
  8. Do a final lint + type-check pass, fix all errors.

---

## Evaluation Criteria

1. **Correctness:** Does the parser handle real OpenAPI schemas? Does the validator catch actual contract violations?
2. **Completeness:** Are all test categories implemented? Is the coverage dashboard meaningful?
3. **Code quality:** Clean composables, proper component decomposition, strict typing, no shortcuts.
4. **UI polish:** Does it look professional? Are interactions smooth? Is the information hierarchy clear?
5. **Edge case handling:** What happens with malformed schemas? Empty schemas? Circular refs? Huge schemas?
6. **Test coverage:** Are the unit tests meaningful? Do they cover critical paths?
