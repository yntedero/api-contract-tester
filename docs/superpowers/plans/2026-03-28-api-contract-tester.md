# API Contract Tester Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a client-side Vue 3 app that parses OpenAPI 3.0 schemas, auto-generates test cases, validates API contracts, and shows coverage analytics.

**Architecture:** Composable-centric — all business logic in composables (`src/composables/`), single Pinia store as state hub, thin UI components. Three-panel SaaS-style layout with Blue/Cyan dark theme.

**Tech Stack:** Vue 3.5, Pinia 3, TypeScript strict, Tailwind CSS 4, CodeMirror 6, ajv, js-yaml, @apidevtools/swagger-parser, @faker-js/faker, Vitest, Playwright

**Design Spec:** `docs/superpowers/specs/2026-03-28-api-contract-tester-design.md`

---

## File Structure

```
src/
  assets/
    main.css                          — Tailwind imports + CSS theme variables
  types/
    index.ts                          — All TypeScript interfaces
  data/
    exampleSchema.ts                  — Built-in demo OpenAPI schema
  composables/
    useSchemaParser.ts                — Parse YAML/JSON, $ref resolution, extract endpoints
    useMockData.ts                    — Generate realistic mock data via faker
    useTestGenerator.ts               — Generate test cases per endpoint
    useContractValidator.ts           — Validate payloads against schemas via ajv
    useTestRunner.ts                  — Orchestrate test execution with progress
    useCoverage.ts                    — Compute coverage analytics from results
    useTheme.ts                       — Dark/light theme toggle with localStorage
    useKeyboardNavigation.ts          — Keyboard shortcuts
    useReportExport.ts                — Generate Markdown report, copy to clipboard
  stores/
    contractStore.ts                  — Central Pinia store
  components/
    layout/
      AppShell.vue                    — Three-panel responsive shell
      TopBar.vue                      — Logo, actions, theme toggle
      BottomBar.vue                   — Schema info, copy report, execution time
    schema/
      SchemaEditorView.vue            — Full-screen initial editor view
      SchemaSlideOver.vue             — Slide-over editor after schema loaded
      CodeEditor.vue                  — CodeMirror wrapper
    sidebar/
      LeftSidebar.vue                 — Container for sidebar content
      EndpointSearch.vue              — Search input
      StatusFilters.vue               — All/Pass/Fail filter pills
      EndpointTree.vue                — Grouped endpoint tree with badges
    center/
      CenterPanel.vue                 — Container for test results
      TestResultsHeader.vue           — Sort controls, count
      TestResultList.vue              — Grouped list of test cards
      TestResultCard.vue              — Single test result row
    right/
      RightPanel.vue                  — Container with tab toggle
      PanelTabs.vue                   — Dashboard/Detail tab switch
      DashboardView.vue               — Stats, charts, heatmap
      StatsGrid.vue                   — 4 stat cards
      CoverageBar.vue                 — Overall stacked bar
      EndpointCoverage.vue            — Per-endpoint progress bars
      FieldHeatmap.vue                — Field coverage grid
      SeverityChart.vue               — Stacked bar per category
      DetailView.vue                  — Selected test detail
      TestDetail.vue                  — Payload, errors, status
      JsonViewer.vue                  — Syntax-highlighted JSON display
  App.vue                             — Root component, schema-loaded routing
  main.ts                             — App bootstrap
  router/index.ts                     — Router config

src/__tests__/
  unit/
    useSchemaParser.test.ts
    useMockData.test.ts
    useTestGenerator.test.ts
    useContractValidator.test.ts
    useTestRunner.test.ts
    useCoverage.test.ts
  integration/
    SchemaLoad.test.ts
    TestRunner.test.ts

e2e/
  full-flow.spec.ts
  schema-editor.spec.ts
  theme.spec.ts
  responsive.spec.ts
```

## Dependency Graph

Tasks 1-2 are sequential (setup). Tasks 3-8 can run in parallel (core composables). Task 9 depends on 3-8. Tasks 10-15 can run in parallel (UI components, depend on 9). Task 16 wires everything. Tasks 17-18 are final testing.

---

## Task 1: Project Setup — Dependencies & Configuration

**Files:**
- Modify: `package.json`
- Create: `src/assets/main.css`
- Modify: `vite.config.ts`
- Modify: `src/main.ts`
- Create: `vitest.config.ts`
- Modify: `tsconfig.app.json`
- Modify: `index.html`

- [ ] **Step 1: Install all runtime dependencies**

```bash
pnpm add js-yaml ajv ajv-formats @apidevtools/swagger-parser @faker-js/faker codemirror @codemirror/lang-json @codemirror/lang-yaml @codemirror/view @codemirror/state @codemirror/language vue-codemirror
```

- [ ] **Step 2: Install dev dependencies**

```bash
pnpm add -D tailwindcss @tailwindcss/vite vitest @vue/test-utils jsdom @types/js-yaml
```

- [ ] **Step 3: Create `src/assets/main.css` with Tailwind + theme variables**

```css
@import 'tailwindcss';

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

@theme {
  --color-bg-primary: var(--bg-primary);
  --color-bg-secondary: var(--bg-secondary);
  --color-bg-surface: var(--bg-surface);
  --color-text-primary: var(--text-primary);
  --color-text-secondary: var(--text-secondary);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-muted: var(--accent-muted);
  --color-border: var(--border);
  --color-status-pass: var(--status-pass);
  --color-status-fail: var(--status-fail);
  --color-status-warn: var(--status-warn);
}

:root,
[data-theme='dark'] {
  --bg-primary: #0a0f1a;
  --bg-secondary: #0d1321;
  --bg-surface: #0f1729;
  --text-primary: #e2e8f0;
  --text-secondary: #94a3b8;
  --accent: #2563eb;
  --accent-hover: #3b82f6;
  --accent-muted: rgba(37, 99, 235, 0.15);
  --border: #1e293b;
  --status-pass: #4ade80;
  --status-fail: #ef4444;
  --status-warn: #f59e0b;
}

[data-theme='light'] {
  --bg-primary: #ffffff;
  --bg-secondary: #f8fafc;
  --bg-surface: #f1f5f9;
  --text-primary: #0f172a;
  --text-secondary: #64748b;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-muted: rgba(37, 99, 235, 0.1);
  --border: #e2e8f0;
  --status-pass: #16a34a;
  --status-fail: #dc2626;
  --status-warn: #d97706;
}

body {
  background-color: var(--bg-primary);
  color: var(--text-primary);
  font-family: system-ui, -apple-system, sans-serif;
}
```

- [ ] **Step 4: Update `vite.config.ts` to add Tailwind plugin**

```typescript
import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
```

- [ ] **Step 5: Create `vitest.config.ts`**

```typescript
import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig } from 'vitest/config'
import viteConfig from './vite.config'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      root: fileURLToPath(new URL('./', import.meta.url)),
      include: ['src/__tests__/**/*.test.ts'],
    },
  }),
)
```

- [ ] **Step 6: Update `src/main.ts` to import CSS**

```typescript
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import './assets/main.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
```

- [ ] **Step 7: Update `index.html` to set dark theme default**

```html
<!DOCTYPE html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="UTF-8">
    <link rel="icon" href="/favicon.ico">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>API Contract Tester</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 8: Verify setup compiles**

Run: `pnpm build`
Expected: Build succeeds with no errors.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: install dependencies, configure tailwind 4 + vitest + dark theme"
```

---

## Task 2: TypeScript Types

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: Create all shared type definitions**

```typescript
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'

export interface ParsedEndpoint {
  id: string
  method: HttpMethod
  path: string
  tag: string
  summary: string
  parameters: ParsedParameter[]
  requestBody: SchemaObject | null
  responses: Record<string, SchemaObject | null>
}

export interface ParsedParameter {
  name: string
  in: 'path' | 'query' | 'header'
  required: boolean
  schema: SchemaObject
}

export interface SchemaObject {
  type?: string
  format?: string
  properties?: Record<string, SchemaObject>
  required?: string[]
  items?: SchemaObject
  enum?: unknown[]
  oneOf?: SchemaObject[]
  allOf?: SchemaObject[]
  anyOf?: SchemaObject[]
  additionalProperties?: boolean | SchemaObject
  minimum?: number
  maximum?: number
  minLength?: number
  maxLength?: number
  pattern?: string
  nullable?: boolean
  description?: string
  default?: unknown
}

export type TestCategory = 'happy' | 'negative' | 'composition'

export interface TestCase {
  id: string
  endpointId: string
  category: TestCategory
  subcategory: string
  name: string
  input: unknown
  expectedStatus: number
}

export interface ValidationError {
  path: string
  message: string
  keyword: string
}

export interface TestResult {
  id: string
  endpointId: string
  category: TestCategory
  name: string
  input: unknown
  expectedStatus: number
  actualStatus: number
  validationErrors: ValidationError[]
  status: 'pass' | 'fail' | 'warn'
  duration: number
}

export interface CoverageData {
  overall: {
    totalTests: number
    passed: number
    failed: number
    warnings: number
    coverage: number
    executionTime: number
  }
  perEndpoint: EndpointCoverage[]
  severityChart: CategoryBreakdown[]
  fieldHeatmap: FieldHeatmapData
}

export interface EndpointCoverage {
  endpointId: string
  method: HttpMethod
  path: string
  passed: number
  total: number
  percentage: number
}

export interface CategoryBreakdown {
  category: TestCategory
  passed: number
  failed: number
  warnings: number
}

export interface FieldHeatmapData {
  endpoints: string[]
  fields: string[]
  cells: FieldStatus[][]
}

export type FieldStatus = 'pass' | 'fail' | 'untested'

export type EndpointStatus = 'untested' | 'pass' | 'fail' | 'partial'

export type FilterStatus = 'all' | 'pass' | 'fail'
export type FilterCategory = 'all' | 'happy' | 'negative' | 'composition'
export type SortBy = 'endpoint' | 'severity' | 'category'

export interface TestFilters {
  status: FilterStatus
  category: FilterCategory
  endpointId: string | null
  search: string
}
```

- [ ] **Step 2: Verify types compile**

Run: `pnpm type-check`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/types/index.ts
git commit -m "feat: add all shared TypeScript interfaces"
```

---

## Task 3: Example Schema Data

**Files:**
- Create: `src/data/exampleSchema.ts`

- [ ] **Step 1: Create built-in demo OpenAPI schema**

The schema must exercise: nested $ref, oneOf, allOf, anyOf, enums, required/optional, arrays of objects, path/query/header params, multiple response codes. At least 6 endpoints.

```typescript
export const exampleSchemaYaml = `openapi: '3.0.3'
info:
  title: Demo Store API
  version: 1.0.0
tags:
  - name: Users
    description: User management
  - name: Products
    description: Product catalog
  - name: Orders
    description: Order management
paths:
  /users:
    get:
      tags: [Users]
      summary: List all users
      operationId: listUsers
      parameters:
        - name: page
          in: query
          required: false
          schema:
            type: integer
            minimum: 1
            default: 1
        - name: limit
          in: query
          required: false
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 20
        - name: X-Request-ID
          in: header
          required: false
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: A list of users
          content:
            application/json:
              schema:
                type: object
                required: [data, total]
                properties:
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/User'
                  total:
                    type: integer
    post:
      tags: [Users]
      summary: Create a new user
      operationId: createUser
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateUserRequest'
      responses:
        '201':
          description: User created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'
        '400':
          description: Validation error
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
        '422':
          description: Unprocessable entity
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
  /users/{userId}:
    get:
      tags: [Users]
      summary: Get user by ID
      operationId: getUser
      parameters:
        - name: userId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: User details
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'
        '404':
          description: User not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
    put:
      tags: [Users]
      summary: Update a user
      operationId: updateUser
      parameters:
        - name: userId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateUserRequest'
      responses:
        '200':
          description: User updated
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'
        '400':
          description: Validation error
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
        '404':
          description: User not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
    delete:
      tags: [Users]
      summary: Delete a user
      operationId: deleteUser
      parameters:
        - name: userId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '204':
          description: User deleted
        '404':
          description: User not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
  /products:
    get:
      tags: [Products]
      summary: Search products
      operationId: searchProducts
      parameters:
        - name: q
          in: query
          required: false
          schema:
            type: string
        - name: category
          in: query
          required: false
          schema:
            type: string
            enum: [electronics, clothing, food, books, toys]
        - name: minPrice
          in: query
          required: false
          schema:
            type: number
            minimum: 0
        - name: maxPrice
          in: query
          required: false
          schema:
            type: number
            minimum: 0
      responses:
        '200':
          description: Product list
          content:
            application/json:
              schema:
                type: object
                required: [data]
                properties:
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/Product'
    post:
      tags: [Products]
      summary: Create a product
      operationId: createProduct
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateProductRequest'
      responses:
        '201':
          description: Product created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Product'
        '400':
          description: Validation error
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
  /orders:
    post:
      tags: [Orders]
      summary: Place an order
      operationId: createOrder
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateOrderRequest'
      responses:
        '201':
          description: Order placed
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
        '400':
          description: Validation error
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
components:
  schemas:
    User:
      type: object
      required: [id, email, name, role, createdAt]
      properties:
        id:
          type: string
          format: uuid
        email:
          type: string
          format: email
        name:
          type: string
          minLength: 1
          maxLength: 100
        role:
          type: string
          enum: [admin, user, moderator]
        bio:
          type: string
          maxLength: 500
        age:
          type: integer
          minimum: 0
          maximum: 150
        createdAt:
          type: string
          format: date-time
    CreateUserRequest:
      type: object
      required: [email, name, role]
      properties:
        email:
          type: string
          format: email
        name:
          type: string
          minLength: 1
          maxLength: 100
        role:
          type: string
          enum: [admin, user, moderator]
        bio:
          type: string
          maxLength: 500
        age:
          type: integer
          minimum: 0
          maximum: 150
    UpdateUserRequest:
      type: object
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 100
        role:
          type: string
          enum: [admin, user, moderator]
        bio:
          type: string
          maxLength: 500
        age:
          type: integer
          minimum: 0
          maximum: 150
    Product:
      allOf:
        - $ref: '#/components/schemas/BaseEntity'
        - type: object
          required: [name, price, category]
          properties:
            name:
              type: string
              minLength: 1
            price:
              type: number
              minimum: 0.01
            category:
              type: string
              enum: [electronics, clothing, food, books, toys]
            tags:
              type: array
              items:
                type: string
            inStock:
              type: boolean
    CreateProductRequest:
      type: object
      required: [name, price, category]
      properties:
        name:
          type: string
          minLength: 1
        price:
          type: number
          minimum: 0.01
        category:
          type: string
          enum: [electronics, clothing, food, books, toys]
        tags:
          type: array
          items:
            type: string
        inStock:
          type: boolean
          default: true
    BaseEntity:
      type: object
      required: [id, createdAt]
      properties:
        id:
          type: string
          format: uuid
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
    Order:
      type: object
      required: [id, userId, items, payment, status, createdAt]
      properties:
        id:
          type: string
          format: uuid
        userId:
          type: string
          format: uuid
        items:
          type: array
          items:
            $ref: '#/components/schemas/OrderItem'
        payment:
          $ref: '#/components/schemas/PaymentMethod'
        status:
          type: string
          enum: [pending, confirmed, shipped, delivered, cancelled]
        totalAmount:
          type: number
          minimum: 0
        createdAt:
          type: string
          format: date-time
    OrderItem:
      type: object
      required: [productId, quantity]
      properties:
        productId:
          type: string
          format: uuid
        quantity:
          type: integer
          minimum: 1
        priceAtOrder:
          type: number
          minimum: 0
    CreateOrderRequest:
      type: object
      required: [userId, items, payment]
      properties:
        userId:
          type: string
          format: uuid
        items:
          type: array
          items:
            $ref: '#/components/schemas/OrderItem'
          minItems: 1
        payment:
          $ref: '#/components/schemas/PaymentMethod'
        notes:
          type: string
          maxLength: 1000
    PaymentMethod:
      oneOf:
        - $ref: '#/components/schemas/CreditCardPayment'
        - $ref: '#/components/schemas/BankTransferPayment'
    CreditCardPayment:
      type: object
      required: [type, cardNumber, expiryMonth, expiryYear]
      properties:
        type:
          type: string
          enum: [credit_card]
        cardNumber:
          type: string
          pattern: '^[0-9]{16}$'
        expiryMonth:
          type: integer
          minimum: 1
          maximum: 12
        expiryYear:
          type: integer
          minimum: 2024
        cvv:
          type: string
          pattern: '^[0-9]{3,4}$'
    BankTransferPayment:
      type: object
      required: [type, iban]
      properties:
        type:
          type: string
          enum: [bank_transfer]
        iban:
          type: string
          pattern: '^[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}$'
        bic:
          type: string
    SearchFilter:
      anyOf:
        - $ref: '#/components/schemas/TextSearchFilter'
        - $ref: '#/components/schemas/RangeSearchFilter'
        - $ref: '#/components/schemas/CategorySearchFilter'
    TextSearchFilter:
      type: object
      required: [type, field, value]
      properties:
        type:
          type: string
          enum: [text]
        field:
          type: string
        value:
          type: string
    RangeSearchFilter:
      type: object
      required: [type, field, min, max]
      properties:
        type:
          type: string
          enum: [range]
        field:
          type: string
        min:
          type: number
        max:
          type: number
    CategorySearchFilter:
      type: object
      required: [type, field, values]
      properties:
        type:
          type: string
          enum: [category]
        field:
          type: string
        values:
          type: array
          items:
            type: string
    ErrorResponse:
      type: object
      required: [error, message]
      properties:
        error:
          type: string
        message:
          type: string
        details:
          type: array
          items:
            type: object
            properties:
              field:
                type: string
              message:
                type: string
`
```

- [ ] **Step 2: Verify TypeScript compiles with the schema constant**

Run: `pnpm type-check`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/data/exampleSchema.ts
git commit -m "feat: add built-in example OpenAPI schema with refs, oneOf, allOf, anyOf"
```

---

## Task 4: useSchemaParser Composable

**Files:**
- Create: `src/composables/useSchemaParser.ts`
- Create: `src/__tests__/unit/useSchemaParser.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, it, expect } from 'vitest'
import { useSchemaParser } from '@/composables/useSchemaParser'
import { exampleSchemaYaml } from '@/data/exampleSchema'

const minimalJsonSchema = JSON.stringify({
  openapi: '3.0.3',
  info: { title: 'Test', version: '1.0.0' },
  paths: {
    '/items': {
      get: {
        tags: ['Items'],
        summary: 'List items',
        responses: {
          '200': {
            description: 'OK',
            content: {
              'application/json': {
                schema: { type: 'object', properties: { id: { type: 'string' } } },
              },
            },
          },
        },
      },
    },
  },
})

const minimalYamlSchema = `
openapi: '3.0.3'
info:
  title: Test
  version: '1.0.0'
paths:
  /items:
    get:
      tags: [Items]
      summary: List items
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                type: object
                properties:
                  id:
                    type: string
`

describe('useSchemaParser', () => {
  const parser = useSchemaParser()

  it('parses valid JSON schema', async () => {
    const result = await parser.parse(minimalJsonSchema)
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.endpoints).toHaveLength(1)
    expect(result.endpoints[0]?.method).toBe('GET')
    expect(result.endpoints[0]?.path).toBe('/items')
  })

  it('parses valid YAML schema', async () => {
    const result = await parser.parse(minimalYamlSchema)
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.endpoints).toHaveLength(1)
    expect(result.endpoints[0]?.method).toBe('GET')
  })

  it('returns error for invalid YAML', async () => {
    const result = await parser.parse('{{invalid yaml::')
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error).toBeTruthy()
  })

  it('returns error for invalid JSON', async () => {
    const result = await parser.parse('{not json}')
    expect(result.success).toBe(false)
  })

  it('returns error for non-OpenAPI document', async () => {
    const result = await parser.parse(JSON.stringify({ foo: 'bar' }))
    expect(result.success).toBe(false)
  })

  it('resolves $ref references', async () => {
    const result = await parser.parse(exampleSchemaYaml)
    expect(result.success).toBe(true)
    if (!result.success) return
    const createUser = result.endpoints.find(
      (e) => e.method === 'POST' && e.path === '/users',
    )
    expect(createUser).toBeDefined()
    expect(createUser?.requestBody).toBeDefined()
    expect(createUser?.requestBody?.properties).toBeDefined()
    // $ref should be resolved — no $ref keys remain
    expect(createUser?.requestBody).not.toHaveProperty('$ref')
  })

  it('extracts all endpoints from example schema', async () => {
    const result = await parser.parse(exampleSchemaYaml)
    expect(result.success).toBe(true)
    if (!result.success) return
    // 7 endpoints: GET /users, POST /users, GET /users/{userId},
    // PUT /users/{userId}, DELETE /users/{userId}, GET /products, POST /products,
    // POST /orders
    expect(result.endpoints.length).toBeGreaterThanOrEqual(7)
  })

  it('groups endpoints by tag', async () => {
    const result = await parser.parse(exampleSchemaYaml)
    expect(result.success).toBe(true)
    if (!result.success) return
    const tags = [...new Set(result.endpoints.map((e) => e.tag))]
    expect(tags).toContain('Users')
    expect(tags).toContain('Products')
    expect(tags).toContain('Orders')
  })

  it('extracts parameters', async () => {
    const result = await parser.parse(exampleSchemaYaml)
    expect(result.success).toBe(true)
    if (!result.success) return
    const getUsers = result.endpoints.find(
      (e) => e.method === 'GET' && e.path === '/users',
    )
    expect(getUsers?.parameters.length).toBeGreaterThanOrEqual(2)
    const pageParam = getUsers?.parameters.find((p) => p.name === 'page')
    expect(pageParam?.in).toBe('query')
  })

  it('detects JSON vs YAML format', () => {
    expect(parser.detectFormat('{"openapi":"3.0.0"}')).toBe('json')
    expect(parser.detectFormat('openapi: "3.0.0"')).toBe('yaml')
    expect(parser.detectFormat('  \n  {"openapi":"3.0.0"}')).toBe('json')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run src/__tests__/unit/useSchemaParser.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement useSchemaParser**

```typescript
import yaml from 'js-yaml'
import SwaggerParser from '@apidevtools/swagger-parser'
import type {
  ParsedEndpoint,
  ParsedParameter,
  SchemaObject,
  HttpMethod,
} from '@/types'

type ParseSuccess = {
  success: true
  endpoints: ParsedEndpoint[]
  document: Record<string, unknown>
}

type ParseFailure = {
  success: false
  error: string
}

type ParseResult = ParseSuccess | ParseFailure

const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
const METHOD_KEYS = ['get', 'post', 'put', 'delete', 'patch'] as const

export function useSchemaParser() {
  function detectFormat(input: string): 'json' | 'yaml' {
    const trimmed = input.trimStart()
    return trimmed.startsWith('{') || trimmed.startsWith('[') ? 'json' : 'yaml'
  }

  function parseRawInput(input: string): Record<string, unknown> {
    const format = detectFormat(input)
    if (format === 'json') {
      return JSON.parse(input) as Record<string, unknown>
    }
    return yaml.load(input) as Record<string, unknown>
  }

  function extractSchemaObject(
    schema: Record<string, unknown> | undefined,
  ): SchemaObject | null {
    if (!schema) return null
    return schema as unknown as SchemaObject
  }

  function extractParameters(
    params: Array<Record<string, unknown>> | undefined,
  ): ParsedParameter[] {
    if (!params) return []
    return params.map((p) => ({
      name: p['name'] as string,
      in: p['in'] as 'path' | 'query' | 'header',
      required: (p['required'] as boolean) ?? false,
      schema: extractSchemaObject(
        p['schema'] as Record<string, unknown>,
      ) ?? { type: 'string' },
    }))
  }

  function extractRequestBody(
    body: Record<string, unknown> | undefined,
  ): SchemaObject | null {
    if (!body) return null
    const content = body['content'] as
      | Record<string, Record<string, unknown>>
      | undefined
    if (!content) return null
    const jsonContent = content['application/json']
    if (!jsonContent) return null
    return extractSchemaObject(
      jsonContent['schema'] as Record<string, unknown>,
    )
  }

  function extractResponses(
    responses: Record<string, Record<string, unknown>> | undefined,
  ): Record<string, SchemaObject | null> {
    if (!responses) return {}
    const result: Record<string, SchemaObject | null> = {}
    for (const [code, response] of Object.entries(responses)) {
      const content = response['content'] as
        | Record<string, Record<string, unknown>>
        | undefined
      if (!content) {
        result[code] = null
        continue
      }
      const jsonContent = content['application/json']
      result[code] = jsonContent
        ? extractSchemaObject(
            jsonContent['schema'] as Record<string, unknown>,
          )
        : null
    }
    return result
  }

  function extractEndpoints(
    doc: Record<string, unknown>,
  ): ParsedEndpoint[] {
    const paths = doc['paths'] as Record<
      string,
      Record<string, unknown>
    > | undefined
    if (!paths) return []

    const endpoints: ParsedEndpoint[] = []

    for (const [path, pathItem] of Object.entries(paths)) {
      for (let i = 0; i < METHOD_KEYS.length; i++) {
        const key = METHOD_KEYS[i]!
        const method = HTTP_METHODS[i]!
        const operation = pathItem[key] as
          | Record<string, unknown>
          | undefined
        if (!operation) continue

        const tags = operation['tags'] as string[] | undefined
        const tag = tags?.[0] ?? 'default'

        endpoints.push({
          id: `${method.toLowerCase()}-${path}`,
          method,
          path,
          tag,
          summary: (operation['summary'] as string) ?? '',
          parameters: extractParameters(
            operation['parameters'] as
              | Array<Record<string, unknown>>
              | undefined,
          ),
          requestBody: extractRequestBody(
            operation['requestBody'] as
              | Record<string, unknown>
              | undefined,
          ),
          responses: extractResponses(
            operation['responses'] as
              | Record<string, Record<string, unknown>>
              | undefined,
          ),
        })
      }
    }

    return endpoints
  }

  async function parse(input: string): Promise<ParseResult> {
    try {
      const raw = parseRawInput(input)

      if (!raw['openapi'] && !raw['swagger']) {
        return { success: false, error: 'Not a valid OpenAPI document' }
      }

      const dereferenced = (await SwaggerParser.dereference(
        raw as never,
      )) as Record<string, unknown>
      const endpoints = extractEndpoints(dereferenced)

      return { success: true, endpoints, document: dereferenced }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unknown parse error'
      return { success: false, error: message }
    }
  }

  return { parse, detectFormat }
}
```

- [ ] **Step 4: Run tests**

Run: `pnpm vitest run src/__tests__/unit/useSchemaParser.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/composables/useSchemaParser.ts src/__tests__/unit/useSchemaParser.test.ts
git commit -m "feat: add useSchemaParser composable with $ref resolution + tests"
```

---

## Task 5: useMockData Composable

**Files:**
- Create: `src/composables/useMockData.ts`
- Create: `src/__tests__/unit/useMockData.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, it, expect } from 'vitest'
import { useMockData } from '@/composables/useMockData'
import type { SchemaObject } from '@/types'

describe('useMockData', () => {
  const mocker = useMockData()

  it('generates string for string type', () => {
    const schema: SchemaObject = { type: 'string' }
    const value = mocker.generateValue(schema, 'description')
    expect(typeof value).toBe('string')
    expect((value as string).length).toBeGreaterThan(0)
  })

  it('generates email for email format', () => {
    const schema: SchemaObject = { type: 'string', format: 'email' }
    const value = mocker.generateValue(schema, 'email')
    expect(typeof value).toBe('string')
    expect(value as string).toContain('@')
  })

  it('generates UUID for uuid format', () => {
    const schema: SchemaObject = { type: 'string', format: 'uuid' }
    const value = mocker.generateValue(schema, 'id')
    expect(typeof value).toBe('string')
    expect(value as string).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    )
  })

  it('generates ISO date for date-time format', () => {
    const schema: SchemaObject = { type: 'string', format: 'date-time' }
    const value = mocker.generateValue(schema, 'createdAt')
    expect(typeof value).toBe('string')
    expect(() => new Date(value as string)).not.toThrow()
  })

  it('generates integer for integer type', () => {
    const schema: SchemaObject = { type: 'integer' }
    const value = mocker.generateValue(schema, 'count')
    expect(typeof value).toBe('number')
    expect(Number.isInteger(value)).toBe(true)
  })

  it('generates number for number type', () => {
    const schema: SchemaObject = { type: 'number', minimum: 0.01 }
    const value = mocker.generateValue(schema, 'price')
    expect(typeof value).toBe('number')
    expect(value as number).toBeGreaterThanOrEqual(0.01)
  })

  it('generates boolean for boolean type', () => {
    const schema: SchemaObject = { type: 'boolean' }
    const value = mocker.generateValue(schema, 'active')
    expect(typeof value).toBe('boolean')
  })

  it('picks from enum values', () => {
    const schema: SchemaObject = {
      type: 'string',
      enum: ['admin', 'user', 'moderator'],
    }
    const value = mocker.generateValue(schema, 'role')
    expect(['admin', 'user', 'moderator']).toContain(value)
  })

  it('generates array for array type', () => {
    const schema: SchemaObject = {
      type: 'array',
      items: { type: 'string' },
    }
    const value = mocker.generateValue(schema, 'tags')
    expect(Array.isArray(value)).toBe(true)
    expect((value as unknown[]).length).toBeGreaterThan(0)
  })

  it('generates object with required + optional fields', () => {
    const schema: SchemaObject = {
      type: 'object',
      required: ['name', 'email'],
      properties: {
        name: { type: 'string' },
        email: { type: 'string', format: 'email' },
        bio: { type: 'string' },
      },
    }
    const value = mocker.generateObject(schema, 'all')
    expect(value).toHaveProperty('name')
    expect(value).toHaveProperty('email')
    expect(value).toHaveProperty('bio')
  })

  it('generates object with only required fields', () => {
    const schema: SchemaObject = {
      type: 'object',
      required: ['name', 'email'],
      properties: {
        name: { type: 'string' },
        email: { type: 'string', format: 'email' },
        bio: { type: 'string' },
      },
    }
    const value = mocker.generateObject(schema, 'required')
    expect(value).toHaveProperty('name')
    expect(value).toHaveProperty('email')
    expect(value).not.toHaveProperty('bio')
  })

  it('generates wrong type value', () => {
    const wrongString = mocker.generateWrongType('string')
    expect(typeof wrongString).not.toBe('string')
    const wrongNumber = mocker.generateWrongType('number')
    expect(typeof wrongNumber).not.toBe('number')
    const wrongBool = mocker.generateWrongType('boolean')
    expect(typeof wrongBool).not.toBe('boolean')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run src/__tests__/unit/useMockData.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement useMockData**

```typescript
import { faker } from '@faker-js/faker'
import type { SchemaObject } from '@/types'

type FieldMode = 'all' | 'required'

export function useMockData() {
  function generateValue(schema: SchemaObject, fieldName: string): unknown {
    if (schema.enum && schema.enum.length > 0) {
      return schema.enum[Math.floor(Math.random() * schema.enum.length)]
    }

    if (schema.format) {
      const formatted = generateByFormat(schema.format)
      if (formatted !== undefined) return formatted
    }

    const byName = generateByFieldName(fieldName, schema.type ?? 'string')
    if (byName !== undefined) return byName

    return generateByType(schema)
  }

  function generateByFormat(format: string): unknown {
    switch (format) {
      case 'email':
        return faker.internet.email()
      case 'uuid':
        return faker.string.uuid()
      case 'date-time':
        return faker.date.recent().toISOString()
      case 'date':
        return faker.date.recent().toISOString().split('T')[0]
      case 'uri':
      case 'url':
        return faker.internet.url()
      default:
        return undefined
    }
  }

  function generateByFieldName(
    name: string,
    type: string,
  ): unknown {
    const lower = name.toLowerCase()
    if (lower.includes('email')) return faker.internet.email()
    if (lower.includes('name') && type === 'string')
      return faker.person.fullName()
    if (lower.includes('price') || lower.includes('amount'))
      return faker.number.float({ min: 0.01, max: 9999.99, fractionDigits: 2 })
    if (lower === 'id' || lower.endsWith('id'))
      return faker.string.uuid()
    if (lower.includes('phone')) return faker.phone.number()
    if (lower.includes('address')) return faker.location.streetAddress()
    if (lower.includes('description') || lower === 'bio')
      return faker.lorem.sentence()
    return undefined
  }

  function generateByType(schema: SchemaObject): unknown {
    switch (schema.type) {
      case 'string':
        return generateString(schema)
      case 'integer':
        return generateInteger(schema)
      case 'number':
        return generateNumber(schema)
      case 'boolean':
        return faker.datatype.boolean()
      case 'array':
        return generateArray(schema)
      case 'object':
        return generateObject(schema, 'all')
      default:
        return faker.lorem.word()
    }
  }

  function generateString(schema: SchemaObject): string {
    if (schema.pattern) {
      return faker.lorem.word()
    }
    const min = schema.minLength ?? 1
    const max = Math.min(schema.maxLength ?? 50, 100)
    const word = faker.lorem.words(3)
    if (word.length < min) return word.padEnd(min, 'a')
    if (word.length > max) return word.slice(0, max)
    return word
  }

  function generateInteger(schema: SchemaObject): number {
    const min = schema.minimum ?? 0
    const max = schema.maximum ?? 1000
    return faker.number.int({ min, max })
  }

  function generateNumber(schema: SchemaObject): number {
    const min = schema.minimum ?? 0
    const max = schema.maximum ?? 10000
    return faker.number.float({ min, max, fractionDigits: 2 })
  }

  function generateArray(schema: SchemaObject): unknown[] {
    const itemSchema = schema.items ?? { type: 'string' }
    const count = faker.number.int({ min: 1, max: 3 })
    return Array.from({ length: count }, () =>
      generateValue(itemSchema, 'item'),
    )
  }

  function generateObject(
    schema: SchemaObject,
    mode: FieldMode,
  ): Record<string, unknown> {
    const result: Record<string, unknown> = {}
    const properties = schema.properties ?? {}
    const required = new Set(schema.required ?? [])

    for (const [key, propSchema] of Object.entries(properties)) {
      if (mode === 'required' && !required.has(key)) continue
      result[key] = generateValue(propSchema, key)
    }

    return result
  }

  function generateWrongType(correctType: string): unknown {
    switch (correctType) {
      case 'string':
        return faker.number.int({ min: 1, max: 999 })
      case 'number':
      case 'integer':
        return faker.lorem.word()
      case 'boolean':
        return faker.lorem.word()
      case 'array':
        return faker.lorem.word()
      case 'object':
        return faker.lorem.word()
      default:
        return faker.number.int()
    }
  }

  function generateBoundaryValue(
    type: string,
    boundary: string,
  ): unknown {
    switch (boundary) {
      case 'empty_string':
        return ''
      case 'null':
        return null
      case 'zero':
        return 0
      case 'negative':
        return -1
      case 'long_string':
        return 'x'.repeat(10000)
      case 'empty_array':
        return []
      default:
        return generateWrongType(type)
    }
  }

  function generateInvalidEnumValue(validValues: unknown[]): unknown {
    const invalidValue = '__INVALID_ENUM_VALUE__'
    if (validValues.every((v) => typeof v === 'string')) {
      return invalidValue
    }
    if (validValues.every((v) => typeof v === 'number')) {
      return -99999
    }
    return invalidValue
  }

  return {
    generateValue,
    generateObject,
    generateWrongType,
    generateBoundaryValue,
    generateInvalidEnumValue,
  }
}
```

- [ ] **Step 4: Run tests**

Run: `pnpm vitest run src/__tests__/unit/useMockData.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/composables/useMockData.ts src/__tests__/unit/useMockData.test.ts
git commit -m "feat: add useMockData composable with faker-based data generation + tests"
```

---

## Task 6: useContractValidator Composable

**Files:**
- Create: `src/composables/useContractValidator.ts`
- Create: `src/__tests__/unit/useContractValidator.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, it, expect } from 'vitest'
import { useContractValidator } from '@/composables/useContractValidator'
import type { SchemaObject } from '@/types'

const userSchema: SchemaObject = {
  type: 'object',
  required: ['email', 'name', 'role'],
  properties: {
    email: { type: 'string', format: 'email' },
    name: { type: 'string', minLength: 1, maxLength: 100 },
    role: { type: 'string', enum: ['admin', 'user', 'moderator'] },
    bio: { type: 'string', maxLength: 500 },
    age: { type: 'integer', minimum: 0, maximum: 150 },
  },
}

describe('useContractValidator', () => {
  const validator = useContractValidator()

  it('passes valid payload with all required fields', () => {
    const result = validator.validateRequest(userSchema, {
      email: 'test@example.com',
      name: 'John',
      role: 'admin',
    })
    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('catches missing required field', () => {
    const result = validator.validateRequest(userSchema, {
      email: 'test@example.com',
      name: 'John',
      // missing role
    })
    expect(result.valid).toBe(false)
    expect(result.errors.some((e) => e.message.includes('role'))).toBe(true)
  })

  it('catches type mismatch', () => {
    const result = validator.validateRequest(userSchema, {
      email: 'test@example.com',
      name: 'John',
      role: 'admin',
      age: 'not a number',
    })
    expect(result.valid).toBe(false)
    expect(result.errors.some((e) => e.keyword === 'type')).toBe(true)
  })

  it('catches enum violation', () => {
    const result = validator.validateRequest(userSchema, {
      email: 'test@example.com',
      name: 'John',
      role: 'superadmin',
    })
    expect(result.valid).toBe(false)
    expect(result.errors.some((e) => e.keyword === 'enum')).toBe(true)
  })

  it('catches minLength violation', () => {
    const result = validator.validateRequest(userSchema, {
      email: 'test@example.com',
      name: '',
      role: 'admin',
    })
    expect(result.valid).toBe(false)
  })

  it('passes valid payload with optional fields', () => {
    const result = validator.validateRequest(userSchema, {
      email: 'test@example.com',
      name: 'John',
      role: 'user',
      bio: 'Hello world',
      age: 30,
    })
    expect(result.valid).toBe(true)
  })

  it('maps happy path to 200/201', () => {
    expect(validator.mapStatusCode('happy', true)).toBe(200)
  })

  it('maps missing required to 400', () => {
    expect(validator.mapStatusCode('negative', false, 'missing_field')).toBe(400)
  })

  it('maps wrong type to 422', () => {
    expect(validator.mapStatusCode('negative', false, 'wrong_type')).toBe(422)
  })

  it('maps enum violation to 422', () => {
    expect(validator.mapStatusCode('negative', false, 'enum_violation')).toBe(422)
  })

  it('validates response schema', () => {
    const responseSchema: SchemaObject = {
      type: 'object',
      required: ['id', 'email'],
      properties: {
        id: { type: 'string' },
        email: { type: 'string' },
      },
    }
    const validResponse = { id: '123', email: 'test@test.com' }
    const result = validator.validateResponse(responseSchema, validResponse)
    expect(result.valid).toBe(true)

    const invalidResponse = { id: 123 }
    const result2 = validator.validateResponse(responseSchema, invalidResponse)
    expect(result2.valid).toBe(false)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run src/__tests__/unit/useContractValidator.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement useContractValidator**

```typescript
import Ajv from 'ajv'
import addFormats from 'ajv-formats'
import type { SchemaObject, ValidationError } from '@/types'

interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
}

export function useContractValidator() {
  const ajv = new Ajv({ allErrors: true, strict: false })
  addFormats(ajv)

  function schemaToAjvSchema(schema: SchemaObject): Record<string, unknown> {
    const clone = JSON.parse(JSON.stringify(schema)) as Record<string, unknown>
    return clone
  }

  function extractErrors(
    errors: typeof ajv.errors,
  ): ValidationError[] {
    if (!errors) return []
    return errors.map((err) => ({
      path: err.instancePath || err.schemaPath,
      message:
        err.keyword === 'required'
          ? `Missing required field: ${(err.params as Record<string, string>)['missingProperty'] ?? 'unknown'}`
          : err.message ?? 'Validation error',
      keyword: err.keyword,
    }))
  }

  function validateRequest(
    schema: SchemaObject,
    payload: unknown,
  ): ValidationResult {
    const ajvSchema = schemaToAjvSchema(schema)
    const validate = ajv.compile(ajvSchema)
    const valid = validate(payload)
    return {
      valid: valid as boolean,
      errors: extractErrors(validate.errors),
    }
  }

  function validateResponse(
    schema: SchemaObject,
    response: unknown,
  ): ValidationResult {
    return validateRequest(schema, response)
  }

  function mapStatusCode(
    category: string,
    isValid: boolean,
    subcategory?: string,
  ): number {
    if (category === 'happy' && isValid) return 200
    if (category === 'happy') return 200

    if (!subcategory) return isValid ? 200 : 400

    if (
      subcategory.startsWith('missing') ||
      subcategory.startsWith('invalid_path') ||
      subcategory.startsWith('invalid_query')
    ) {
      return 400
    }

    if (
      subcategory.startsWith('wrong_type') ||
      subcategory.startsWith('enum_violation') ||
      subcategory.startsWith('boundary')
    ) {
      return 422
    }

    if (subcategory === 'extra_unexpected_fields') {
      return 200
    }

    return isValid ? 200 : 400
  }

  return { validateRequest, validateResponse, mapStatusCode }
}
```

- [ ] **Step 4: Run tests**

Run: `pnpm vitest run src/__tests__/unit/useContractValidator.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/composables/useContractValidator.ts src/__tests__/unit/useContractValidator.test.ts
git commit -m "feat: add useContractValidator with ajv validation + status code mapping + tests"
```

---

## Task 7: useTestGenerator Composable

**Files:**
- Create: `src/composables/useTestGenerator.ts`
- Create: `src/__tests__/unit/useTestGenerator.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, it, expect } from 'vitest'
import { useTestGenerator } from '@/composables/useTestGenerator'
import type { ParsedEndpoint, SchemaObject } from '@/types'

const userRequestBody: SchemaObject = {
  type: 'object',
  required: ['email', 'name', 'role'],
  properties: {
    email: { type: 'string', format: 'email' },
    name: { type: 'string', minLength: 1 },
    role: { type: 'string', enum: ['admin', 'user', 'moderator'] },
    bio: { type: 'string' },
  },
}

const endpoint: ParsedEndpoint = {
  id: 'post-/users',
  method: 'POST',
  path: '/users',
  tag: 'Users',
  summary: 'Create user',
  parameters: [],
  requestBody: userRequestBody,
  responses: {
    '201': {
      type: 'object',
      required: ['id', 'email'],
      properties: {
        id: { type: 'string' },
        email: { type: 'string' },
      },
    },
  },
}

const getEndpoint: ParsedEndpoint = {
  id: 'get-/users',
  method: 'GET',
  path: '/users',
  tag: 'Users',
  summary: 'List users',
  parameters: [
    { name: 'page', in: 'query', required: false, schema: { type: 'integer' } },
  ],
  requestBody: null,
  responses: {
    '200': {
      type: 'object',
      properties: { data: { type: 'array', items: { type: 'object' } } },
    },
  },
}

describe('useTestGenerator', () => {
  const generator = useTestGenerator()

  it('generates 3 happy path cases for endpoint with request body', () => {
    const cases = generator.generate(endpoint)
    const happy = cases.filter((c) => c.category === 'happy')
    expect(happy).toHaveLength(3)
    expect(happy.map((c) => c.subcategory)).toContain('valid_all_required')
    expect(happy.map((c) => c.subcategory)).toContain('valid_required_only')
    expect(happy.map((c) => c.subcategory)).toContain('valid_all_fields')
  })

  it('generates missing_field cases for each required field', () => {
    const cases = generator.generate(endpoint)
    const missing = cases.filter((c) =>
      c.subcategory.startsWith('missing_'),
    )
    // 3 required fields: email, name, role
    expect(missing).toHaveLength(3)
    expect(missing.map((c) => c.subcategory)).toContain('missing_email')
    expect(missing.map((c) => c.subcategory)).toContain('missing_name')
    expect(missing.map((c) => c.subcategory)).toContain('missing_role')
  })

  it('generates wrong_type cases for fields', () => {
    const cases = generator.generate(endpoint)
    const wrongType = cases.filter((c) =>
      c.subcategory.startsWith('wrong_type_'),
    )
    expect(wrongType.length).toBeGreaterThanOrEqual(3)
  })

  it('generates boundary cases', () => {
    const cases = generator.generate(endpoint)
    const boundary = cases.filter((c) =>
      c.subcategory.startsWith('boundary_'),
    )
    expect(boundary.length).toBeGreaterThan(0)
  })

  it('generates enum violation for enum fields', () => {
    const cases = generator.generate(endpoint)
    const enumViolation = cases.filter((c) =>
      c.subcategory.startsWith('enum_violation_'),
    )
    // role has enum
    expect(enumViolation).toHaveLength(1)
    expect(enumViolation[0]?.subcategory).toBe('enum_violation_role')
  })

  it('generates extra_unexpected_fields case', () => {
    const cases = generator.generate(endpoint)
    const extra = cases.filter(
      (c) => c.subcategory === 'extra_unexpected_fields',
    )
    expect(extra).toHaveLength(1)
  })

  it('generates cases for GET endpoint without body', () => {
    const cases = generator.generate(getEndpoint)
    // Should still have at least happy path cases (for response validation)
    expect(cases.length).toBeGreaterThan(0)
    const happy = cases.filter((c) => c.category === 'happy')
    expect(happy.length).toBeGreaterThan(0)
  })

  it('generates oneOf cases for oneOf schema', () => {
    const oneOfEndpoint: ParsedEndpoint = {
      id: 'post-/orders',
      method: 'POST',
      path: '/orders',
      tag: 'Orders',
      summary: 'Create order',
      parameters: [],
      requestBody: {
        type: 'object',
        required: ['payment'],
        properties: {
          payment: {
            oneOf: [
              {
                type: 'object',
                required: ['type', 'cardNumber'],
                properties: {
                  type: { type: 'string', enum: ['credit_card'] },
                  cardNumber: { type: 'string' },
                },
              },
              {
                type: 'object',
                required: ['type', 'iban'],
                properties: {
                  type: { type: 'string', enum: ['bank_transfer'] },
                  iban: { type: 'string' },
                },
              },
            ],
          },
        },
      },
      responses: { '201': null },
    }
    const cases = generator.generate(oneOfEndpoint)
    const composition = cases.filter((c) => c.category === 'composition')
    expect(composition.length).toBeGreaterThan(0)
    expect(
      composition.some((c) => c.subcategory.startsWith('oneOf_variant_')),
    ).toBe(true)
    expect(
      composition.some((c) => c.subcategory === 'oneOf_invalid_hybrid'),
    ).toBe(true)
  })

  it('sets correct expectedStatus for each category', () => {
    const cases = generator.generate(endpoint)
    const happy = cases.filter((c) => c.category === 'happy')
    happy.forEach((c) => {
      expect([200, 201]).toContain(c.expectedStatus)
    })
    const missing = cases.filter((c) =>
      c.subcategory.startsWith('missing_'),
    )
    missing.forEach((c) => {
      expect(c.expectedStatus).toBe(400)
    })
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run src/__tests__/unit/useTestGenerator.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement useTestGenerator**

```typescript
import { useMockData } from '@/composables/useMockData'
import type {
  ParsedEndpoint,
  SchemaObject,
  TestCase,
  TestCategory,
} from '@/types'

export function useTestGenerator() {
  const mocker = useMockData()
  let caseCounter = 0

  function createCase(
    endpointId: string,
    category: TestCategory,
    subcategory: string,
    name: string,
    input: unknown,
    expectedStatus: number,
  ): TestCase {
    return {
      id: `${endpointId}-${subcategory}-${++caseCounter}`,
      endpointId,
      category,
      subcategory,
      name,
      input,
      expectedStatus,
    }
  }

  function generateHappyPath(
    endpoint: ParsedEndpoint,
  ): TestCase[] {
    const cases: TestCase[] = []
    const schema = endpoint.requestBody
    const successStatus =
      endpoint.method === 'POST' && endpoint.responses['201'] ? 201 : 200

    if (schema && schema.properties) {
      cases.push(
        createCase(
          endpoint.id,
          'happy',
          'valid_all_required',
          'Valid request with all required fields',
          mocker.generateObject(schema, 'required'),
          successStatus,
        ),
      )

      cases.push(
        createCase(
          endpoint.id,
          'happy',
          'valid_required_only',
          'Valid request with only required fields',
          mocker.generateObject(schema, 'required'),
          successStatus,
        ),
      )

      cases.push(
        createCase(
          endpoint.id,
          'happy',
          'valid_all_fields',
          'Valid request with all fields',
          mocker.generateObject(schema, 'all'),
          successStatus,
        ),
      )
    } else {
      // GET or no-body endpoint — just a happy path marker for response validation
      cases.push(
        createCase(
          endpoint.id,
          'happy',
          'valid_all_required',
          `Valid ${endpoint.method} request`,
          null,
          successStatus,
        ),
      )
    }

    return cases
  }

  function generateNegativeCases(
    endpoint: ParsedEndpoint,
  ): TestCase[] {
    const cases: TestCase[] = []
    const schema = endpoint.requestBody
    if (!schema?.properties) return cases

    const required = new Set(schema.required ?? [])

    // Missing each required field
    for (const field of required) {
      const fullObj = mocker.generateObject(schema, 'required')
      delete fullObj[field]
      cases.push(
        createCase(
          endpoint.id,
          'negative',
          `missing_${field}`,
          `Missing required field: ${field}`,
          fullObj,
          400,
        ),
      )
    }

    // Wrong type for each field
    for (const [field, propSchema] of Object.entries(schema.properties)) {
      if (!propSchema.type) continue
      const fullObj = mocker.generateObject(schema, 'required')
      fullObj[field] = mocker.generateWrongType(propSchema.type)
      cases.push(
        createCase(
          endpoint.id,
          'negative',
          `wrong_type_${field}`,
          `Wrong type for field: ${field}`,
          fullObj,
          422,
        ),
      )
    }

    // Boundary values
    const boundaryTypes: Array<[string, string]> = [
      ['empty_string', 'Empty string value'],
      ['null', 'Null value'],
      ['zero', 'Zero value'],
      ['negative', 'Negative number'],
      ['long_string', 'Extremely long string (10000 chars)'],
      ['empty_array', 'Empty array'],
    ]

    for (const [boundary, description] of boundaryTypes) {
      const fullObj = mocker.generateObject(schema, 'required')
      const firstRequired = [...required][0]
      if (firstRequired) {
        fullObj[firstRequired] = mocker.generateBoundaryValue(
          schema.properties[firstRequired]?.type ?? 'string',
          boundary,
        )
        cases.push(
          createCase(
            endpoint.id,
            'negative',
            `boundary_${boundary}`,
            `${description} for ${firstRequired}`,
            fullObj,
            422,
          ),
        )
      }
    }

    // Enum violations
    for (const [field, propSchema] of Object.entries(schema.properties)) {
      if (propSchema.enum && propSchema.enum.length > 0) {
        const fullObj = mocker.generateObject(schema, 'required')
        fullObj[field] = mocker.generateInvalidEnumValue(propSchema.enum)
        cases.push(
          createCase(
            endpoint.id,
            'negative',
            `enum_violation_${field}`,
            `Invalid enum value for: ${field}`,
            fullObj,
            422,
          ),
        )
      }
    }

    // Extra unexpected fields
    const fullObj = mocker.generateObject(schema, 'required')
    fullObj['__unexpected_field__'] = 'unexpected_value'
    fullObj['__another_extra__'] = 42
    cases.push(
      createCase(
        endpoint.id,
        'negative',
        'extra_unexpected_fields',
        'Extra unexpected fields in request body',
        fullObj,
        200,
      ),
    )

    // Invalid path/query params
    for (const param of endpoint.parameters) {
      if (param.in === 'path' || param.in === 'query') {
        cases.push(
          createCase(
            endpoint.id,
            'negative',
            `invalid_${param.in}_param_${param.name}`,
            `Invalid ${param.in} parameter: ${param.name}`,
            { [param.name]: mocker.generateWrongType(param.schema.type ?? 'string') },
            400,
          ),
        )
      }
    }

    return cases
  }

  function generateCompositionCases(
    endpoint: ParsedEndpoint,
  ): TestCase[] {
    const cases: TestCase[] = []
    const schema = endpoint.requestBody
    if (!schema?.properties) return cases

    for (const [field, propSchema] of Object.entries(schema.properties)) {
      // oneOf
      if (propSchema.oneOf && propSchema.oneOf.length > 0) {
        propSchema.oneOf.forEach((variant, i) => {
          const fullObj = mocker.generateObject(schema, 'required')
          fullObj[field] = variant.properties
            ? mocker.generateObject(variant, 'required')
            : mocker.generateValue(variant, field)
          cases.push(
            createCase(
              endpoint.id,
              'composition',
              `oneOf_variant_${i}`,
              `oneOf variant ${i} for ${field}`,
              fullObj,
              endpoint.method === 'POST' ? 201 : 200,
            ),
          )
        })
        // Invalid hybrid
        const fullObj = mocker.generateObject(schema, 'required')
        fullObj[field] = { type: 'invalid_hybrid', mixed: true }
        cases.push(
          createCase(
            endpoint.id,
            'composition',
            'oneOf_invalid_hybrid',
            `oneOf invalid hybrid for ${field}`,
            fullObj,
            422,
          ),
        )
      }

      // allOf
      if (propSchema.allOf && propSchema.allOf.length > 0) {
        propSchema.allOf.forEach((subSchema, i) => {
          const fullObj = mocker.generateObject(schema, 'required')
          // Partial — only use one sub-schema
          fullObj[field] = subSchema.properties
            ? mocker.generateObject(subSchema, 'required')
            : mocker.generateValue(subSchema, field)
          cases.push(
            createCase(
              endpoint.id,
              'composition',
              `allOf_partial_${i}`,
              `allOf partial (only sub-schema ${i}) for ${field}`,
              fullObj,
              422,
            ),
          )
        })
      }

      // anyOf
      if (propSchema.anyOf && propSchema.anyOf.length > 0) {
        propSchema.anyOf.forEach((variant, i) => {
          const fullObj = mocker.generateObject(schema, 'required')
          fullObj[field] = variant.properties
            ? mocker.generateObject(variant, 'required')
            : mocker.generateValue(variant, field)
          cases.push(
            createCase(
              endpoint.id,
              'composition',
              `anyOf_variant_${i}`,
              `anyOf variant ${i} for ${field}`,
              fullObj,
              endpoint.method === 'POST' ? 201 : 200,
            ),
          )
        })
      }
    }

    return cases
  }

  function generate(endpoint: ParsedEndpoint): TestCase[] {
    const cases: TestCase[] = [
      ...generateHappyPath(endpoint),
      ...generateNegativeCases(endpoint),
      ...generateCompositionCases(endpoint),
    ]
    return cases
  }

  function generateAll(endpoints: ParsedEndpoint[]): Map<string, TestCase[]> {
    const result = new Map<string, TestCase[]>()
    for (const endpoint of endpoints) {
      result.set(endpoint.id, generate(endpoint))
    }
    return result
  }

  return { generate, generateAll }
}
```

- [ ] **Step 4: Run tests**

Run: `pnpm vitest run src/__tests__/unit/useTestGenerator.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/composables/useTestGenerator.ts src/__tests__/unit/useTestGenerator.test.ts
git commit -m "feat: add useTestGenerator with happy/negative/composition test case generation + tests"
```

---

## Task 8: useTestRunner Composable

**Files:**
- Create: `src/composables/useTestRunner.ts`
- Create: `src/__tests__/unit/useTestRunner.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, it, expect } from 'vitest'
import { useTestRunner } from '@/composables/useTestRunner'
import type { ParsedEndpoint, TestCase } from '@/types'

const schema = {
  type: 'object' as const,
  required: ['email', 'name'],
  properties: {
    email: { type: 'string' as const, format: 'email' },
    name: { type: 'string' as const },
  },
}

const endpoint: ParsedEndpoint = {
  id: 'post-/users',
  method: 'POST',
  path: '/users',
  tag: 'Users',
  summary: 'Create user',
  parameters: [],
  requestBody: schema,
  responses: { '201': schema },
}

const validCase: TestCase = {
  id: 'test-1',
  endpointId: 'post-/users',
  category: 'happy',
  subcategory: 'valid_all_required',
  name: 'Valid request',
  input: { email: 'test@test.com', name: 'John' },
  expectedStatus: 201,
}

const invalidCase: TestCase = {
  id: 'test-2',
  endpointId: 'post-/users',
  category: 'negative',
  subcategory: 'missing_email',
  name: 'Missing email',
  input: { name: 'John' },
  expectedStatus: 400,
}

describe('useTestRunner', () => {
  const runner = useTestRunner()

  it('runs a single valid test case and returns pass', () => {
    const result = runner.runSingle(validCase, endpoint)
    expect(result.status).toBe('pass')
    expect(result.endpointId).toBe('post-/users')
    expect(result.duration).toBeGreaterThanOrEqual(0)
  })

  it('runs a negative case that correctly catches error and returns pass', () => {
    const result = runner.runSingle(invalidCase, endpoint)
    // Negative case: validator should find errors, which means the schema
    // correctly rejects bad input → test passes
    expect(result.status).toBe('pass')
  })

  it('runs multiple cases and reports progress', async () => {
    const cases: TestCase[] = [validCase, invalidCase]
    const progressUpdates: number[] = []
    const results = await runner.runAll(
      cases,
      new Map([['post-/users', endpoint]]),
      (progress) => progressUpdates.push(progress.current),
    )
    expect(results).toHaveLength(2)
    expect(progressUpdates.length).toBeGreaterThan(0)
  })

  it('each result has correct shape', () => {
    const result = runner.runSingle(validCase, endpoint)
    expect(result).toHaveProperty('id')
    expect(result).toHaveProperty('endpointId')
    expect(result).toHaveProperty('category')
    expect(result).toHaveProperty('name')
    expect(result).toHaveProperty('input')
    expect(result).toHaveProperty('expectedStatus')
    expect(result).toHaveProperty('actualStatus')
    expect(result).toHaveProperty('validationErrors')
    expect(result).toHaveProperty('status')
    expect(result).toHaveProperty('duration')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run src/__tests__/unit/useTestRunner.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement useTestRunner**

```typescript
import { useContractValidator } from '@/composables/useContractValidator'
import type {
  ParsedEndpoint,
  TestCase,
  TestResult,
} from '@/types'

interface ProgressInfo {
  current: number
  total: number
}

export function useTestRunner() {
  const validator = useContractValidator()

  function runSingle(
    testCase: TestCase,
    endpoint: ParsedEndpoint,
  ): TestResult {
    const start = performance.now()
    const schema = endpoint.requestBody

    let actualStatus: number
    let validationErrors = validator.validateRequest(
      schema ?? { type: 'object' },
      testCase.input ?? {},
    )

    if (testCase.category === 'happy') {
      // Happy path: payload should be valid
      actualStatus = validationErrors.valid
        ? testCase.expectedStatus
        : 422
    } else if (testCase.category === 'negative') {
      if (testCase.subcategory === 'extra_unexpected_fields') {
        // Extra fields are generally OK unless additionalProperties: false
        actualStatus = validationErrors.valid ? 200 : 422
      } else {
        // Negative: payload should be invalid — validator should catch the error
        actualStatus = validationErrors.valid
          ? 200 // schema didn't catch the bad input
          : testCase.expectedStatus
      }
    } else {
      // Composition
      actualStatus = validationErrors.valid
        ? testCase.expectedStatus
        : 422
    }

    const duration = performance.now() - start

    // Determine pass/fail/warn
    let status: 'pass' | 'fail' | 'warn'
    if (testCase.category === 'negative') {
      if (testCase.subcategory === 'extra_unexpected_fields') {
        // Extra fields: warn if schema doesn't reject them
        status = validationErrors.valid ? 'warn' : 'pass'
      } else {
        // For negative tests: PASS if the validator correctly rejected the input
        status = !validationErrors.valid ? 'pass' : 'fail'
      }
    } else if (testCase.category === 'happy') {
      // For happy tests: PASS if the validator accepted the input
      status = validationErrors.valid ? 'pass' : 'fail'
    } else {
      // Composition: depends on the specific test
      if (testCase.subcategory.includes('invalid') || testCase.subcategory.includes('partial')) {
        status = !validationErrors.valid ? 'pass' : 'fail'
      } else {
        status = validationErrors.valid ? 'pass' : 'fail'
      }
    }

    return {
      id: testCase.id,
      endpointId: testCase.endpointId,
      category: testCase.category,
      name: testCase.name,
      input: testCase.input,
      expectedStatus: testCase.expectedStatus,
      actualStatus,
      validationErrors: validationErrors.errors,
      status,
      duration: Math.round(duration * 100) / 100,
    }
  }

  async function runAll(
    cases: TestCase[],
    endpointMap: Map<string, ParsedEndpoint>,
    onProgress?: (progress: ProgressInfo) => void,
  ): Promise<TestResult[]> {
    const results: TestResult[] = []
    const total = cases.length

    for (let i = 0; i < cases.length; i++) {
      const testCase = cases[i]!
      const endpoint = endpointMap.get(testCase.endpointId)
      if (!endpoint) continue

      const result = runSingle(testCase, endpoint)
      results.push(result)

      onProgress?.({ current: i + 1, total })

      // 50ms stagger for UI visibility
      await new Promise((resolve) => setTimeout(resolve, 50))
    }

    return results
  }

  return { runSingle, runAll }
}
```

- [ ] **Step 4: Run tests**

Run: `pnpm vitest run src/__tests__/unit/useTestRunner.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/composables/useTestRunner.ts src/__tests__/unit/useTestRunner.test.ts
git commit -m "feat: add useTestRunner with staggered execution and progress reporting + tests"
```

---

## Task 9: useCoverage Composable

**Files:**
- Create: `src/composables/useCoverage.ts`
- Create: `src/__tests__/unit/useCoverage.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, it, expect } from 'vitest'
import { useCoverage } from '@/composables/useCoverage'
import type { ParsedEndpoint, TestResult } from '@/types'

const endpoints: ParsedEndpoint[] = [
  {
    id: 'get-/users',
    method: 'GET',
    path: '/users',
    tag: 'Users',
    summary: 'List users',
    parameters: [],
    requestBody: null,
    responses: { '200': null },
  },
  {
    id: 'post-/users',
    method: 'POST',
    path: '/users',
    tag: 'Users',
    summary: 'Create user',
    parameters: [],
    requestBody: {
      type: 'object',
      required: ['email', 'name'],
      properties: {
        email: { type: 'string' },
        name: { type: 'string' },
        bio: { type: 'string' },
      },
    },
    responses: { '201': null },
  },
]

const results: TestResult[] = [
  {
    id: '1',
    endpointId: 'get-/users',
    category: 'happy',
    name: 'Valid GET',
    input: null,
    expectedStatus: 200,
    actualStatus: 200,
    validationErrors: [],
    status: 'pass',
    duration: 1,
  },
  {
    id: '2',
    endpointId: 'post-/users',
    category: 'happy',
    name: 'Valid POST',
    input: { email: 'a@b.com', name: 'A' },
    expectedStatus: 201,
    actualStatus: 201,
    validationErrors: [],
    status: 'pass',
    duration: 2,
  },
  {
    id: '3',
    endpointId: 'post-/users',
    category: 'negative',
    name: 'Missing email',
    input: { name: 'A' },
    expectedStatus: 400,
    actualStatus: 400,
    validationErrors: [{ path: '', message: 'Missing email', keyword: 'required' }],
    status: 'fail',
    duration: 1,
  },
]

describe('useCoverage', () => {
  const coverage = useCoverage()

  it('computes overall stats correctly', () => {
    const data = coverage.compute(results, endpoints)
    expect(data.overall.totalTests).toBe(3)
    expect(data.overall.passed).toBe(2)
    expect(data.overall.failed).toBe(1)
    expect(data.overall.executionTime).toBe(4)
  })

  it('computes coverage percentage', () => {
    const data = coverage.compute(results, endpoints)
    // Both endpoints have at least 1 test → 100% endpoint coverage
    expect(data.overall.coverage).toBe(100)
  })

  it('computes per-endpoint breakdown', () => {
    const data = coverage.compute(results, endpoints)
    expect(data.perEndpoint).toHaveLength(2)
    const getUsers = data.perEndpoint.find(
      (e) => e.endpointId === 'get-/users',
    )
    expect(getUsers?.passed).toBe(1)
    expect(getUsers?.total).toBe(1)
    expect(getUsers?.percentage).toBe(100)
  })

  it('computes severity chart', () => {
    const data = coverage.compute(results, endpoints)
    expect(data.severityChart.length).toBeGreaterThan(0)
    const happy = data.severityChart.find((c) => c.category === 'happy')
    expect(happy?.passed).toBe(2)
  })

  it('computes field heatmap', () => {
    const data = coverage.compute(results, endpoints)
    expect(data.fieldHeatmap.endpoints.length).toBeGreaterThan(0)
    expect(data.fieldHeatmap.fields.length).toBeGreaterThan(0)
  })

  it('handles empty results', () => {
    const data = coverage.compute([], endpoints)
    expect(data.overall.totalTests).toBe(0)
    expect(data.overall.coverage).toBe(0)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run src/__tests__/unit/useCoverage.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement useCoverage**

```typescript
import type {
  ParsedEndpoint,
  TestResult,
  CoverageData,
  EndpointCoverage,
  CategoryBreakdown,
  FieldHeatmapData,
  FieldStatus,
  TestCategory,
} from '@/types'

export function useCoverage() {
  function compute(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
  ): CoverageData {
    return {
      overall: computeOverall(results, endpoints),
      perEndpoint: computePerEndpoint(results, endpoints),
      severityChart: computeSeverityChart(results),
      fieldHeatmap: computeFieldHeatmap(results, endpoints),
    }
  }

  function computeOverall(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
  ) {
    const passed = results.filter((r) => r.status === 'pass').length
    const failed = results.filter((r) => r.status === 'fail').length
    const warnings = results.filter((r) => r.status === 'warn').length
    const executionTime = results.reduce((sum, r) => sum + r.duration, 0)

    const testedEndpoints = new Set(results.map((r) => r.endpointId))
    const coverage =
      endpoints.length === 0
        ? 0
        : Math.round((testedEndpoints.size / endpoints.length) * 100)

    return {
      totalTests: results.length,
      passed,
      failed,
      warnings,
      coverage,
      executionTime: Math.round(executionTime * 100) / 100,
    }
  }

  function computePerEndpoint(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
  ): EndpointCoverage[] {
    return endpoints.map((ep) => {
      const epResults = results.filter((r) => r.endpointId === ep.id)
      const passed = epResults.filter((r) => r.status === 'pass').length
      const total = epResults.length
      return {
        endpointId: ep.id,
        method: ep.method,
        path: ep.path,
        passed,
        total,
        percentage: total === 0 ? 0 : Math.round((passed / total) * 100),
      }
    })
  }

  function computeSeverityChart(results: TestResult[]): CategoryBreakdown[] {
    const categories: TestCategory[] = ['happy', 'negative', 'composition']
    return categories
      .map((cat) => {
        const catResults = results.filter((r) => r.category === cat)
        if (catResults.length === 0) return null
        return {
          category: cat,
          passed: catResults.filter((r) => r.status === 'pass').length,
          failed: catResults.filter((r) => r.status === 'fail').length,
          warnings: catResults.filter((r) => r.status === 'warn').length,
        }
      })
      .filter((c): c is CategoryBreakdown => c !== null)
  }

  function computeFieldHeatmap(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
  ): FieldHeatmapData {
    const endpointIds: string[] = []
    const allFields = new Set<string>()

    for (const ep of endpoints) {
      if (!ep.requestBody?.properties) continue
      endpointIds.push(ep.id)
      for (const field of Object.keys(ep.requestBody.properties)) {
        allFields.add(field)
      }
    }

    const fields = [...allFields].sort()
    const cells: FieldStatus[][] = endpointIds.map((epId) => {
      const ep = endpoints.find((e) => e.id === epId)
      const epFields = new Set(
        Object.keys(ep?.requestBody?.properties ?? {}),
      )
      return fields.map((field) => {
        if (!epFields.has(field)) return 'untested'
        const fieldResults = results.filter(
          (r) =>
            r.endpointId === epId &&
            (r.name.toLowerCase().includes(field.toLowerCase()) ||
              (r.input !== null &&
                typeof r.input === 'object' &&
                field in (r.input as Record<string, unknown>))),
        )
        if (fieldResults.length === 0) return 'untested'
        return fieldResults.every((r) => r.status === 'pass')
          ? 'pass'
          : 'fail'
      })
    })

    return { endpoints: endpointIds, fields, cells }
  }

  return { compute }
}
```

- [ ] **Step 4: Run tests**

Run: `pnpm vitest run src/__tests__/unit/useCoverage.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/composables/useCoverage.ts src/__tests__/unit/useCoverage.test.ts
git commit -m "feat: add useCoverage composable with analytics computation + tests"
```

---

## Task 10: Pinia Store + Utility Composables

**Files:**
- Create: `src/stores/contractStore.ts`
- Create: `src/composables/useTheme.ts`
- Create: `src/composables/useKeyboardNavigation.ts`
- Create: `src/composables/useReportExport.ts`
- Delete: `src/stores/counter.ts`

- [ ] **Step 1: Create contractStore**

```typescript
import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useSchemaParser } from '@/composables/useSchemaParser'
import { useTestGenerator } from '@/composables/useTestGenerator'
import { useTestRunner } from '@/composables/useTestRunner'
import { useCoverage } from '@/composables/useCoverage'
import type {
  ParsedEndpoint,
  TestCase,
  TestResult,
  CoverageData,
  FilterStatus,
  FilterCategory,
  SortBy,
  EndpointStatus,
} from '@/types'

export const useContractStore = defineStore('contract', () => {
  // Schema state
  const rawSchema = ref('')
  const endpoints = ref<ParsedEndpoint[]>([])
  const parseError = ref<string | null>(null)
  const schemaLoaded = ref(false)

  // Test state
  const testCases = ref<Map<string, TestCase[]>>(new Map())
  const results = ref<Map<string, TestResult[]>>(new Map())

  // Runner state
  const isRunning = ref(false)
  const progress = ref({ current: 0, total: 0 })

  // UI state
  const selectedEndpointId = ref<string | null>(null)
  const selectedTestId = ref<string | null>(null)
  const filterStatus = ref<FilterStatus>('all')
  const filterCategory = ref<FilterCategory>('all')
  const searchQuery = ref('')
  const sortBy = ref<SortBy>('endpoint')
  const rightPanelTab = ref<'dashboard' | 'detail'>('dashboard')

  // Composables
  const parser = useSchemaParser()
  const generator = useTestGenerator()
  const runner = useTestRunner()
  const coverageCalc = useCoverage()

  // Computed
  const allTestCases = computed<TestCase[]>(() => {
    const all: TestCase[] = []
    for (const cases of testCases.value.values()) {
      all.push(...cases)
    }
    return all
  })

  const allResults = computed<TestResult[]>(() => {
    const all: TestResult[] = []
    for (const res of results.value.values()) {
      all.push(...res)
    }
    return all
  })

  const filteredResults = computed<TestResult[]>(() => {
    let filtered = allResults.value

    if (selectedEndpointId.value) {
      filtered = filtered.filter(
        (r) => r.endpointId === selectedEndpointId.value,
      )
    }

    if (filterStatus.value !== 'all') {
      filtered = filtered.filter((r) => r.status === filterStatus.value)
    }

    if (filterCategory.value !== 'all') {
      filtered = filtered.filter(
        (r) => r.category === filterCategory.value,
      )
    }

    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      filtered = filtered.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.endpointId.toLowerCase().includes(q),
      )
    }

    return filtered
  })

  const coverage = computed<CoverageData | null>(() => {
    if (allResults.value.length === 0) return null
    return coverageCalc.compute(allResults.value, endpoints.value)
  })

  const endpointStatusMap = computed<Map<string, EndpointStatus>>(() => {
    const map = new Map<string, EndpointStatus>()
    for (const ep of endpoints.value) {
      const epResults = results.value.get(ep.id)
      if (!epResults || epResults.length === 0) {
        map.set(ep.id, 'untested')
        continue
      }
      const allPass = epResults.every((r) => r.status === 'pass')
      const allFail = epResults.every((r) => r.status === 'fail')
      if (allPass) map.set(ep.id, 'pass')
      else if (allFail) map.set(ep.id, 'fail')
      else map.set(ep.id, 'partial')
    }
    return map
  })

  const selectedResult = computed<TestResult | null>(() => {
    if (!selectedTestId.value) return null
    return (
      allResults.value.find((r) => r.id === selectedTestId.value) ?? null
    )
  })

  const endpointMap = computed<Map<string, ParsedEndpoint>>(() => {
    const map = new Map<string, ParsedEndpoint>()
    for (const ep of endpoints.value) {
      map.set(ep.id, ep)
    }
    return map
  })

  // Actions
  async function loadSchema(input: string) {
    rawSchema.value = input
    parseError.value = null
    testCases.value = new Map()
    results.value = new Map()

    const result = await parser.parse(input)
    if (!result.success) {
      parseError.value = result.error
      schemaLoaded.value = false
      return false
    }

    endpoints.value = result.endpoints
    schemaLoaded.value = true

    // Auto-generate test cases
    testCases.value = generator.generateAll(result.endpoints)
    return true
  }

  async function runAllTests() {
    if (isRunning.value) return
    isRunning.value = true
    results.value = new Map()
    progress.value = { current: 0, total: allTestCases.value.length }

    const allResults = await runner.runAll(
      allTestCases.value,
      endpointMap.value,
      (p) => {
        progress.value = { ...p }
      },
    )

    // Group results by endpoint
    const grouped = new Map<string, TestResult[]>()
    for (const result of allResults) {
      const existing = grouped.get(result.endpointId) ?? []
      existing.push(result)
      grouped.set(result.endpointId, existing)
    }
    results.value = grouped

    isRunning.value = false
  }

  function selectEndpoint(id: string | null) {
    selectedEndpointId.value = id
  }

  function selectTest(id: string | null) {
    selectedTestId.value = id
    if (id) {
      rightPanelTab.value = 'detail'
    }
  }

  function setFilterStatus(status: FilterStatus) {
    filterStatus.value = status
  }

  function setFilterCategory(category: FilterCategory) {
    filterCategory.value = category
  }

  function setSearchQuery(query: string) {
    searchQuery.value = query
  }

  function setSortBy(sort: SortBy) {
    sortBy.value = sort
  }

  function setRightPanelTab(tab: 'dashboard' | 'detail') {
    rightPanelTab.value = tab
  }

  function reset() {
    rawSchema.value = ''
    endpoints.value = []
    parseError.value = null
    schemaLoaded.value = false
    testCases.value = new Map()
    results.value = new Map()
    isRunning.value = false
    progress.value = { current: 0, total: 0 }
    selectedEndpointId.value = null
    selectedTestId.value = null
  }

  return {
    // State
    rawSchema,
    endpoints,
    parseError,
    schemaLoaded,
    testCases,
    results,
    isRunning,
    progress,
    selectedEndpointId,
    selectedTestId,
    filterStatus,
    filterCategory,
    searchQuery,
    sortBy,
    rightPanelTab,
    // Computed
    allTestCases,
    allResults,
    filteredResults,
    coverage,
    endpointStatusMap,
    selectedResult,
    endpointMap,
    // Actions
    loadSchema,
    runAllTests,
    selectEndpoint,
    selectTest,
    setFilterStatus,
    setFilterCategory,
    setSearchQuery,
    setSortBy,
    setRightPanelTab,
    reset,
  }
})
```

- [ ] **Step 2: Create useTheme**

```typescript
import { ref, watchEffect } from 'vue'

type Theme = 'dark' | 'light'

export function useTheme() {
  const theme = ref<Theme>(
    (localStorage.getItem('theme') as Theme) ?? 'dark',
  )

  watchEffect(() => {
    document.documentElement.setAttribute('data-theme', theme.value)
    localStorage.setItem('theme', theme.value)
  })

  function toggle() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  return { theme, toggle }
}
```

- [ ] **Step 3: Create useKeyboardNavigation**

```typescript
import { onMounted, onUnmounted } from 'vue'
import { useContractStore } from '@/stores/contractStore'

export function useKeyboardNavigation() {
  const store = useContractStore()

  function handleKeydown(e: KeyboardEvent) {
    // Ctrl+Enter → Run All Tests
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      store.runAllTests()
      return
    }

    // Ctrl+E → toggle schema editor (handled by component via event bus)
    if (e.ctrlKey && e.key === 'e') {
      e.preventDefault()
      window.dispatchEvent(new CustomEvent('toggle-schema-editor'))
      return
    }

    // Escape → close detail view
    if (e.key === 'Escape') {
      store.selectTest(null)
      store.setRightPanelTab('dashboard')
      return
    }

    // Arrow keys → navigate test list
    const results = store.filteredResults
    if (results.length === 0) return
    const currentIndex = results.findIndex(
      (r) => r.id === store.selectedTestId,
    )

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = Math.min(currentIndex + 1, results.length - 1)
      const result = results[next]
      if (result) store.selectTest(result.id)
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const prev = Math.max(currentIndex - 1, 0)
      const result = results[prev]
      if (result) store.selectTest(result.id)
    }

    // Enter → expand detail
    if (e.key === 'Enter' && store.selectedTestId) {
      e.preventDefault()
      store.setRightPanelTab('detail')
    }
  }

  onMounted(() => document.addEventListener('keydown', handleKeydown))
  onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
}
```

- [ ] **Step 4: Create useReportExport**

```typescript
import type { CoverageData, TestResult, ParsedEndpoint } from '@/types'

export function useReportExport() {
  function generateMarkdown(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
    coverage: CoverageData,
  ): string {
    const lines: string[] = []

    lines.push('# API Contract Test Report')
    lines.push(`Generated: ${new Date().toISOString()}`)
    lines.push('')

    // Summary
    lines.push('## Summary')
    lines.push(
      `- **Endpoints:** ${coverage.perEndpoint.filter((e) => e.total > 0).length} tested / ${endpoints.length} total`,
    )
    lines.push(
      `- **Tests:** ${coverage.overall.totalTests} total — ${coverage.overall.passed} passed, ${coverage.overall.failed} failed, ${coverage.overall.warnings} warnings`,
    )
    lines.push(`- **Coverage:** ${coverage.overall.coverage}%`)
    lines.push(`- **Execution Time:** ${coverage.overall.executionTime}ms`)
    lines.push('')

    // Per endpoint
    lines.push('## Results by Endpoint')
    lines.push('')
    for (const ep of endpoints) {
      const epResults = results.filter((r) => r.endpointId === ep.id)
      if (epResults.length === 0) continue
      const passed = epResults.filter((r) => r.status === 'pass').length
      const icon = passed === epResults.length ? '✓' : '✗'
      lines.push(
        `### ${ep.method} ${ep.path} — ${passed}/${epResults.length} passed ${icon}`,
      )
      lines.push('')
      lines.push('| Test | Category | Status |')
      lines.push('|------|----------|--------|')
      for (const r of epResults) {
        const statusIcon =
          r.status === 'pass' ? '✓ Pass' : r.status === 'fail' ? '✗ Fail' : '⚠ Warn'
        lines.push(`| ${r.name} | ${r.category} | ${statusIcon} |`)
      }
      lines.push('')
    }

    // Failures
    const failures = results.filter((r) => r.status === 'fail')
    if (failures.length > 0) {
      lines.push('## Failures')
      lines.push('')
      for (const f of failures) {
        const ep = endpoints.find((e) => e.id === f.endpointId)
        lines.push(`### ${ep?.method ?? ''} ${ep?.path ?? ''} — ${f.name}`)
        lines.push(`- **Category:** ${f.category}`)
        lines.push(`- **Expected:** ${f.expectedStatus}`)
        lines.push(`- **Actual:** ${f.actualStatus}`)
        if (f.validationErrors.length > 0) {
          lines.push('- **Errors:**')
          for (const err of f.validationErrors) {
            lines.push(`  - ${err.path}: ${err.message}`)
          }
        }
        lines.push('')
      }
    }

    // Coverage
    lines.push('## Coverage Metrics')
    lines.push(`- Endpoints: ${coverage.perEndpoint.filter((e) => e.total > 0).length}/${endpoints.length}`)
    lines.push(`- Fields covered: ${coverage.fieldHeatmap.fields.length}`)
    lines.push('')

    return lines.join('\n')
  }

  async function copyToClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }

  return { generateMarkdown, copyToClipboard }
}
```

- [ ] **Step 5: Delete old counter store**

Delete `src/stores/counter.ts`.

- [ ] **Step 6: Verify types compile**

Run: `pnpm type-check`
Expected: No errors.

- [ ] **Step 7: Commit**

```bash
git add src/stores/contractStore.ts src/composables/useTheme.ts src/composables/useKeyboardNavigation.ts src/composables/useReportExport.ts
git rm src/stores/counter.ts
git commit -m "feat: add Pinia store, theme toggle, keyboard navigation, report export"
```

---

## Task 11: Layout Shell Components

**Files:**
- Create: `src/components/layout/AppShell.vue`
- Create: `src/components/layout/TopBar.vue`
- Create: `src/components/layout/BottomBar.vue`
- Modify: `src/App.vue`

- [ ] **Step 1: Create TopBar.vue**

```vue
<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'
import { useContractStore } from '@/stores/contractStore'

const emit = defineEmits<{
  loadExample: []
  editSchema: []
}>()

const store = useContractStore()
const { theme, toggle: toggleTheme } = useTheme()
</script>

<template>
  <header
    class="flex items-center justify-between px-4 py-2 border-b"
    :style="{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }"
  >
    <div class="flex items-center gap-3">
      <span class="font-bold text-sm" :style="{ color: 'var(--accent)' }">
        API Contract Tester
      </span>
    </div>
    <div class="flex items-center gap-2">
      <button
        v-if="store.schemaLoaded"
        class="px-3 py-1.5 text-xs rounded-md transition-colors"
        :style="{
          backgroundColor: 'var(--accent-muted)',
          color: 'var(--accent)',
        }"
        @click="emit('editSchema')"
      >
        Edit Schema
      </button>
      <button
        class="px-3 py-1.5 text-xs rounded-md transition-colors"
        :style="{
          backgroundColor: 'var(--accent-muted)',
          color: 'var(--accent)',
        }"
        @click="emit('loadExample')"
      >
        Load Example
      </button>
      <button
        v-if="store.schemaLoaded"
        class="px-3 py-1.5 text-xs rounded-md text-white transition-colors"
        :style="{ backgroundColor: 'var(--accent)' }"
        :disabled="store.isRunning"
        @click="store.runAllTests()"
      >
        {{ store.isRunning ? 'Running...' : 'Run All Tests' }}
      </button>
      <button
        class="w-8 h-8 flex items-center justify-center rounded-full transition-colors"
        :style="{ backgroundColor: 'var(--bg-secondary)' }"
        :title="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
        @click="toggleTheme"
      >
        <span :style="{ color: 'var(--text-secondary)' }">
          {{ theme === 'dark' ? '☀️' : '🌙' }}
        </span>
      </button>
    </div>
  </header>
</template>
```

- [ ] **Step 2: Create BottomBar.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import { useReportExport } from '@/composables/useReportExport'
import { ref } from 'vue'

const store = useContractStore()
const { generateMarkdown, copyToClipboard } = useReportExport()
const copied = ref(false)

async function handleCopyReport() {
  if (!store.coverage) return
  const md = generateMarkdown(
    store.allResults,
    store.endpoints,
    store.coverage,
  )
  const success = await copyToClipboard(md)
  if (success) {
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  }
}
</script>

<template>
  <footer
    class="flex items-center justify-between px-4 py-1.5 text-xs border-t"
    :style="{
      backgroundColor: 'var(--bg-surface)',
      borderColor: 'var(--border)',
      color: 'var(--text-secondary)',
    }"
  >
    <span v-if="store.schemaLoaded">
      Schema loaded · {{ store.endpoints.length }} endpoints ·
      {{ store.allTestCases.length }} tests generated
    </span>
    <span v-else>No schema loaded</span>
    <div class="flex items-center gap-3">
      <button
        v-if="store.allResults.length > 0"
        class="transition-colors"
        :style="{ color: copied ? 'var(--status-pass)' : 'var(--accent)' }"
        @click="handleCopyReport"
      >
        {{ copied ? 'Copied!' : 'Copy Report' }}
      </button>
      <span v-if="store.coverage">
        Execution: {{ store.coverage.overall.executionTime }}ms
      </span>
    </div>
  </footer>
</template>
```

- [ ] **Step 3: Create AppShell.vue**

```vue
<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import TopBar from './TopBar.vue'
import BottomBar from './BottomBar.vue'

defineEmits<{
  loadExample: []
  editSchema: []
}>()

const isMobile = ref(false)
const activeTab = ref<'endpoints' | 'tests' | 'dashboard'>('tests')
const sidebarCollapsed = ref(false)

function checkBreakpoint() {
  isMobile.value = window.innerWidth < 768
  if (window.innerWidth >= 768) {
    sidebarCollapsed.value = window.innerWidth < 1024
  }
}

onMounted(() => {
  checkBreakpoint()
  window.addEventListener('resize', checkBreakpoint)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkBreakpoint)
})
</script>

<template>
  <div class="h-screen flex flex-col" :style="{ backgroundColor: 'var(--bg-primary)' }">
    <TopBar
      @load-example="$emit('loadExample')"
      @edit-schema="$emit('editSchema')"
    />

    <!-- Progress bar -->
    <slot name="progress" />

    <!-- Mobile tabs -->
    <div
      v-if="isMobile"
      class="flex border-b"
      :style="{ borderColor: 'var(--border)' }"
    >
      <button
        v-for="tab in (['endpoints', 'tests', 'dashboard'] as const)"
        :key="tab"
        class="flex-1 py-2 text-xs text-center capitalize transition-colors"
        :style="{
          color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
          borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
        }"
        @click="activeTab = tab"
      >
        {{ tab }}
      </button>
    </div>

    <!-- Desktop layout -->
    <div v-if="!isMobile" class="flex flex-1 overflow-hidden">
      <aside
        class="border-r overflow-y-auto transition-all duration-200"
        :style="{
          width: sidebarCollapsed ? '0px' : '240px',
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border)',
        }"
      >
        <slot name="sidebar" />
      </aside>

      <main class="flex-1 overflow-y-auto min-w-0">
        <slot name="center" />
      </main>

      <aside
        class="border-l overflow-y-auto w-[300px]"
        :style="{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border)',
        }"
      >
        <slot name="right" />
      </aside>
    </div>

    <!-- Mobile layout -->
    <div v-else class="flex-1 overflow-y-auto">
      <slot v-if="activeTab === 'endpoints'" name="sidebar" />
      <slot v-if="activeTab === 'tests'" name="center" />
      <slot v-if="activeTab === 'dashboard'" name="right" />
    </div>

    <BottomBar />
  </div>
</template>
```

- [ ] **Step 4: Update App.vue with minimal wiring**

```vue
<script setup lang="ts">
import { useKeyboardNavigation } from '@/composables/useKeyboardNavigation'
import AppShell from '@/components/layout/AppShell.vue'

useKeyboardNavigation()
</script>

<template>
  <AppShell>
    <template #sidebar>
      <div class="p-4 text-xs" :style="{ color: 'var(--text-secondary)' }">
        Sidebar placeholder
      </div>
    </template>
    <template #center>
      <div class="p-4 text-xs" :style="{ color: 'var(--text-secondary)' }">
        Center placeholder
      </div>
    </template>
    <template #right>
      <div class="p-4 text-xs" :style="{ color: 'var(--text-secondary)' }">
        Right panel placeholder
      </div>
    </template>
  </AppShell>
</template>
```

- [ ] **Step 5: Verify it builds and runs**

Run: `pnpm build`
Expected: Build succeeds.

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/ src/App.vue
git commit -m "feat: add three-panel layout shell with responsive design + top/bottom bars"
```

---

## Task 12: Schema Editor Components

**Files:**
- Create: `src/components/schema/CodeEditor.vue`
- Create: `src/components/schema/SchemaEditorView.vue`
- Create: `src/components/schema/SchemaSlideOver.vue`

- [ ] **Step 1: Create CodeEditor.vue (CodeMirror wrapper)**

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'
import { Codemirror } from 'vue-codemirror'
import { json } from '@codemirror/lang-json'
import { yaml } from '@codemirror/lang-yaml'
import { oneDark } from '@codemirror/theme-one-dark'
import { useSchemaParser } from '@/composables/useSchemaParser'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const parser = useSchemaParser()
const extensions = ref([oneDark])

watch(
  () => props.modelValue,
  (val) => {
    const format = parser.detectFormat(val)
    extensions.value = [oneDark, format === 'json' ? json() : yaml()]
  },
  { immediate: true },
)

function handleUpdate(value: string) {
  emit('update:modelValue', value)
}
</script>

<template>
  <Codemirror
    :model-value="modelValue"
    :extensions="extensions"
    :style="{
      height: '100%',
      fontSize: '13px',
    }"
    @update:model-value="handleUpdate"
  />
</template>
```

- [ ] **Step 2: Create SchemaEditorView.vue (full-screen initial view)**

```vue
<script setup lang="ts">
import { ref } from 'vue'
import CodeEditor from './CodeEditor.vue'
import { useContractStore } from '@/stores/contractStore'
import { exampleSchemaYaml } from '@/data/exampleSchema'

const store = useContractStore()
const editorContent = ref('')
const isLoading = ref(false)

async function handleParse() {
  if (!editorContent.value.trim()) return
  isLoading.value = true
  await store.loadSchema(editorContent.value)
  isLoading.value = false
}

function loadExample() {
  editorContent.value = exampleSchemaYaml
}
</script>

<template>
  <div
    class="h-screen flex flex-col items-center justify-center p-8"
    :style="{ backgroundColor: 'var(--bg-primary)' }"
  >
    <div class="w-full max-w-4xl flex flex-col gap-4">
      <div class="text-center mb-4">
        <h1 class="text-2xl font-bold mb-2" :style="{ color: 'var(--accent)' }">
          API Contract Tester
        </h1>
        <p :style="{ color: 'var(--text-secondary)' }">
          Paste an OpenAPI 3.0 schema (JSON or YAML) to generate and run contract tests
        </p>
      </div>

      <div
        class="rounded-lg overflow-hidden border"
        :style="{ borderColor: 'var(--border)', height: '400px' }"
      >
        <CodeEditor v-model="editorContent" />
      </div>

      <div
        v-if="store.parseError"
        class="rounded-lg p-3 text-sm"
        :style="{
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          color: 'var(--status-fail)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
        }"
      >
        {{ store.parseError }}
      </div>

      <div class="flex gap-3 justify-center">
        <button
          class="px-4 py-2 text-sm rounded-lg transition-colors"
          :style="{
            backgroundColor: 'var(--accent-muted)',
            color: 'var(--accent)',
          }"
          @click="loadExample"
        >
          Load Example Schema
        </button>
        <button
          class="px-4 py-2 text-sm rounded-lg text-white transition-colors"
          :style="{ backgroundColor: 'var(--accent)' }"
          :disabled="isLoading || !editorContent.trim()"
          @click="handleParse"
        >
          {{ isLoading ? 'Parsing...' : 'Parse & Analyze' }}
        </button>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 3: Create SchemaSlideOver.vue**

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'
import CodeEditor from './CodeEditor.vue'
import { useContractStore } from '@/stores/contractStore'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useContractStore()
const editorContent = ref(store.rawSchema)
const isLoading = ref(false)

watch(
  () => props.open,
  (val) => {
    if (val) editorContent.value = store.rawSchema
  },
)

async function handleReparse() {
  isLoading.value = true
  await store.loadSchema(editorContent.value)
  isLoading.value = false
  if (!store.parseError) emit('close')
}
</script>

<template>
  <Transition name="slide">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex"
    >
      <div
        class="w-[600px] max-w-full h-full flex flex-col border-r"
        :style="{
          backgroundColor: 'var(--bg-primary)',
          borderColor: 'var(--border)',
        }"
      >
        <div
          class="flex items-center justify-between px-4 py-3 border-b"
          :style="{ borderColor: 'var(--border)' }"
        >
          <span class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
            Edit Schema
          </span>
          <button
            class="text-xs px-2 py-1 rounded"
            :style="{ color: 'var(--text-secondary)' }"
            @click="emit('close')"
          >
            ✕ Close
          </button>
        </div>

        <div class="flex-1 overflow-hidden">
          <CodeEditor v-model="editorContent" />
        </div>

        <div
          v-if="store.parseError"
          class="px-4 py-2 text-xs"
          :style="{ color: 'var(--status-fail)' }"
        >
          {{ store.parseError }}
        </div>

        <div class="px-4 py-3 border-t" :style="{ borderColor: 'var(--border)' }">
          <button
            class="w-full px-4 py-2 text-sm rounded-lg text-white"
            :style="{ backgroundColor: 'var(--accent)' }"
            :disabled="isLoading"
            @click="handleReparse"
          >
            {{ isLoading ? 'Parsing...' : 'Re-parse Schema' }}
          </button>
        </div>
      </div>

      <div class="flex-1 bg-black/50" @click="emit('close')" />
    </div>
  </Transition>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: all 200ms ease;
}
.slide-enter-from,
.slide-leave-to {
  opacity: 0;
}
.slide-enter-from > div:first-child,
.slide-leave-to > div:first-child {
  transform: translateX(-100%);
}
</style>
```

- [ ] **Step 4: Verify build**

Run: `pnpm build`
Expected: Build succeeds.

- [ ] **Step 5: Commit**

```bash
git add src/components/schema/
git commit -m "feat: add schema editor with CodeMirror, initial view + slide-over"
```

---

## Task 13: Left Sidebar Components

**Files:**
- Create: `src/components/sidebar/LeftSidebar.vue`
- Create: `src/components/sidebar/EndpointSearch.vue`
- Create: `src/components/sidebar/StatusFilters.vue`
- Create: `src/components/sidebar/EndpointTree.vue`

- [ ] **Step 1: Create EndpointSearch.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()
</script>

<template>
  <div class="px-3 py-2 border-b" :style="{ borderColor: 'var(--border)' }">
    <input
      class="w-full rounded-md px-3 py-1.5 text-xs outline-none"
      :style="{
        backgroundColor: 'var(--bg-surface)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
      }"
      placeholder="Search endpoints..."
      :value="store.searchQuery"
      @input="store.setSearchQuery(($event.target as HTMLInputElement).value)"
    />
  </div>
</template>
```

- [ ] **Step 2: Create StatusFilters.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import type { FilterStatus, FilterCategory } from '@/types'

const store = useContractStore()

const statusOptions: FilterStatus[] = ['all', 'pass', 'fail']
const categoryOptions: FilterCategory[] = ['all', 'happy', 'negative', 'composition']
</script>

<template>
  <div class="px-3 py-2">
    <div class="text-[9px] tracking-widest uppercase mb-2" :style="{ color: 'var(--text-secondary)' }">
      Status
    </div>
    <div class="flex gap-1 flex-wrap mb-3">
      <button
        v-for="opt in statusOptions"
        :key="opt"
        class="px-2.5 py-0.5 rounded-full text-[10px] capitalize transition-colors"
        :style="{
          backgroundColor: store.filterStatus === opt ? 'var(--accent)' : 'var(--bg-surface)',
          color: store.filterStatus === opt ? 'white' : 'var(--text-secondary)',
        }"
        @click="store.setFilterStatus(opt)"
      >
        {{ opt }}
      </button>
    </div>
    <div class="text-[9px] tracking-widest uppercase mb-2" :style="{ color: 'var(--text-secondary)' }">
      Category
    </div>
    <div class="flex gap-1 flex-wrap">
      <button
        v-for="opt in categoryOptions"
        :key="opt"
        class="px-2.5 py-0.5 rounded-full text-[10px] capitalize transition-colors"
        :style="{
          backgroundColor: store.filterCategory === opt ? 'var(--accent)' : 'var(--bg-surface)',
          color: store.filterCategory === opt ? 'white' : 'var(--text-secondary)',
        }"
        @click="store.setFilterCategory(opt)"
      >
        {{ opt }}
      </button>
    </div>
  </div>
</template>
```

- [ ] **Step 3: Create EndpointTree.vue**

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

const methodColors: Record<string, string> = {
  GET: '#4ade80',
  POST: '#60a5fa',
  PUT: '#f59e0b',
  DELETE: '#ef4444',
  PATCH: '#a78bfa',
}

const statusColors: Record<string, string> = {
  pass: 'var(--status-pass)',
  fail: 'var(--status-fail)',
  partial: 'var(--status-warn)',
  untested: 'var(--text-secondary)',
}

interface TagGroup {
  tag: string
  endpoints: Array<{
    id: string
    method: string
    path: string
    passed: number
    total: number
  }>
}

const expandedTags = ref<Set<string>>(new Set())

const grouped = computed<TagGroup[]>(() => {
  const map = new Map<string, TagGroup>()
  for (const ep of store.endpoints) {
    if (!map.has(ep.tag)) {
      map.set(ep.tag, { tag: ep.tag, endpoints: [] })
    }
    const epResults = store.results.get(ep.id) ?? []
    const passed = epResults.filter((r) => r.status === 'pass').length
    map.get(ep.tag)!.endpoints.push({
      id: ep.id,
      method: ep.method,
      path: ep.path,
      passed,
      total: epResults.length,
    })
  }
  // Auto-expand all tags
  for (const tag of map.keys()) {
    expandedTags.value.add(tag)
  }
  return [...map.values()]
})

function toggleTag(tag: string) {
  if (expandedTags.value.has(tag)) {
    expandedTags.value.delete(tag)
  } else {
    expandedTags.value.add(tag)
  }
}
</script>

<template>
  <div class="px-3 py-2">
    <div class="text-[9px] tracking-widest uppercase mb-2" :style="{ color: 'var(--text-secondary)' }">
      Endpoint Tree
    </div>
    <div v-for="group in grouped" :key="group.tag" class="mb-2">
      <button
        class="flex items-center gap-1 w-full text-left text-xs mb-1"
        :style="{ color: 'var(--text-secondary)' }"
        @click="toggleTag(group.tag)"
      >
        <span>{{ expandedTags.has(group.tag) ? '▾' : '▸' }}</span>
        <span :style="{ color: 'var(--text-primary)' }">{{ group.tag }}</span>
        <span class="text-[9px] ml-1">{{ group.endpoints.length }} endpoints</span>
      </button>
      <div v-if="expandedTags.has(group.tag)" class="pl-3.5">
        <button
          v-for="ep in group.endpoints"
          :key="ep.id"
          class="flex items-center gap-1.5 w-full text-left px-1.5 py-1 rounded text-[11px] mb-0.5 transition-colors"
          :style="{
            backgroundColor:
              store.selectedEndpointId === ep.id
                ? 'var(--accent-muted)'
                : 'transparent',
          }"
          @click="store.selectEndpoint(store.selectedEndpointId === ep.id ? null : ep.id)"
        >
          <span class="text-[9px] font-bold" :style="{ color: methodColors[ep.method] ?? 'var(--text-secondary)' }">
            {{ ep.method }}
          </span>
          <span
            class="flex-1 truncate"
            :style="{
              color: store.selectedEndpointId === ep.id
                ? 'var(--text-primary)'
                : 'var(--text-secondary)',
            }"
          >
            {{ ep.path }}
          </span>
          <span
            v-if="ep.total > 0"
            class="text-[8px] px-1.5 py-0.5 rounded"
            :style="{
              backgroundColor: ep.passed === ep.total
                ? 'var(--status-pass)'
                : ep.passed === 0
                  ? 'var(--status-fail)'
                  : 'var(--status-warn)',
              color: ep.passed === ep.total ? 'var(--bg-primary)' : 'white',
            }"
          >
            {{ ep.passed }}/{{ ep.total }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 4: Create LeftSidebar.vue**

```vue
<script setup lang="ts">
import EndpointSearch from './EndpointSearch.vue'
import StatusFilters from './StatusFilters.vue'
import EndpointTree from './EndpointTree.vue'
</script>

<template>
  <div class="h-full flex flex-col">
    <EndpointSearch />
    <StatusFilters />
    <div class="flex-1 overflow-y-auto border-t" :style="{ borderColor: 'var(--border)' }">
      <EndpointTree />
    </div>
  </div>
</template>
```

- [ ] **Step 5: Commit**

```bash
git add src/components/sidebar/
git commit -m "feat: add left sidebar with endpoint tree, search, status/category filters"
```

---

## Task 14: Center Panel Components

**Files:**
- Create: `src/components/center/TestResultCard.vue`
- Create: `src/components/center/TestResultsHeader.vue`
- Create: `src/components/center/TestResultList.vue`
- Create: `src/components/center/CenterPanel.vue`

- [ ] **Step 1: Create TestResultCard.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import type { TestResult } from '@/types'

const props = defineProps<{
  result: TestResult
}>()

const store = useContractStore()

const methodColors: Record<string, string> = {
  GET: '#4ade80',
  POST: '#60a5fa',
  PUT: '#f59e0b',
  DELETE: '#ef4444',
  PATCH: '#a78bfa',
}

const statusStyles: Record<string, { bg: string; color: string; label: string }> = {
  pass: { bg: 'rgba(74, 222, 128, 0.15)', color: 'var(--status-pass)', label: 'PASS' },
  fail: { bg: 'rgba(239, 68, 68, 0.15)', color: 'var(--status-fail)', label: 'FAIL' },
  warn: { bg: 'rgba(245, 158, 11, 0.15)', color: 'var(--status-warn)', label: 'WARN' },
}

function getMethod(): string {
  const parts = props.result.endpointId.split('-')
  return (parts[0] ?? '').toUpperCase()
}
</script>

<template>
  <button
    class="w-full text-left rounded-lg p-3 mb-1.5 border transition-all"
    :style="{
      backgroundColor: 'var(--bg-secondary)',
      borderColor:
        result.status === 'fail'
          ? 'rgba(239, 68, 68, 0.3)'
          : store.selectedTestId === result.id
            ? 'var(--accent)'
            : 'var(--border)',
    }"
    @click="store.selectTest(result.id)"
  >
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2 min-w-0">
        <span
          class="text-[9px] font-bold shrink-0"
          :style="{ color: methodColors[getMethod()] ?? 'var(--text-secondary)' }"
        >
          {{ getMethod() }}
        </span>
        <span class="text-xs truncate" :style="{ color: 'var(--text-primary)' }">
          {{ result.name }}
        </span>
      </div>
      <span
        class="text-[9px] px-2 py-0.5 rounded shrink-0 ml-2"
        :style="{
          backgroundColor: statusStyles[result.status]?.bg,
          color: statusStyles[result.status]?.color,
        }"
      >
        {{ statusStyles[result.status]?.label }}
      </span>
    </div>
    <div class="text-[10px] mt-1" :style="{ color: 'var(--text-secondary)' }">
      {{ result.expectedStatus === result.actualStatus ? `${result.actualStatus} OK` : `Expected ${result.expectedStatus} · Got ${result.actualStatus}` }}
      · {{ result.duration }}ms
    </div>
  </button>
</template>
```

- [ ] **Step 2: Create TestResultsHeader.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import type { SortBy } from '@/types'

const store = useContractStore()
const sortOptions: SortBy[] = ['endpoint', 'severity', 'category']
</script>

<template>
  <div
    class="flex items-center justify-between px-4 py-2.5 border-b"
    :style="{ borderColor: 'var(--border)' }"
  >
    <div>
      <span class="text-sm font-semibold" :style="{ color: 'var(--text-primary)' }">
        Test Results
      </span>
      <span class="text-xs ml-2" :style="{ color: 'var(--text-secondary)' }">
        {{ store.filteredResults.length }} tests
      </span>
    </div>
    <div class="flex items-center gap-1 text-[9px]">
      <span :style="{ color: 'var(--text-secondary)' }">Sort:</span>
      <button
        v-for="opt in sortOptions"
        :key="opt"
        class="px-1 capitalize"
        :style="{
          color: store.sortBy === opt ? 'var(--accent)' : 'var(--text-secondary)',
        }"
        @click="store.setSortBy(opt)"
      >
        {{ opt }}
      </button>
    </div>
  </div>
</template>
```

- [ ] **Step 3: Create TestResultList.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useContractStore } from '@/stores/contractStore'
import TestResultCard from './TestResultCard.vue'
import type { TestResult } from '@/types'

const store = useContractStore()

const groupedResults = computed<Array<{ label: string; results: TestResult[] }>>(() => {
  const results = store.filteredResults
  if (store.sortBy === 'category') {
    const groups = new Map<string, TestResult[]>()
    for (const r of results) {
      const existing = groups.get(r.category) ?? []
      existing.push(r)
      groups.set(r.category, existing)
    }
    return [...groups.entries()].map(([label, results]) => ({
      label: label.toUpperCase(),
      results,
    }))
  }
  if (store.sortBy === 'severity') {
    const fail = results.filter((r) => r.status === 'fail')
    const warn = results.filter((r) => r.status === 'warn')
    const pass = results.filter((r) => r.status === 'pass')
    const groups: Array<{ label: string; results: TestResult[] }> = []
    if (fail.length > 0) groups.push({ label: 'FAILURES', results: fail })
    if (warn.length > 0) groups.push({ label: 'WARNINGS', results: warn })
    if (pass.length > 0) groups.push({ label: 'PASSED', results: pass })
    return groups
  }
  // Default: group by endpoint
  const groups = new Map<string, TestResult[]>()
  for (const r of results) {
    const existing = groups.get(r.endpointId) ?? []
    existing.push(r)
    groups.set(r.endpointId, existing)
  }
  return [...groups.entries()].map(([label, results]) => ({
    label: label.toUpperCase(),
    results,
  }))
})
</script>

<template>
  <div class="px-4 py-2">
    <div v-if="store.filteredResults.length === 0" class="text-center py-8 text-xs" :style="{ color: 'var(--text-secondary)' }">
      <template v-if="store.allResults.length === 0">
        Run tests to see results here
      </template>
      <template v-else>
        No results match current filters
      </template>
    </div>
    <div v-for="group in groupedResults" :key="group.label" class="mb-4">
      <div
        class="text-[9px] tracking-widest uppercase mb-2"
        :style="{ color: 'var(--text-secondary)' }"
      >
        {{ group.label }}
      </div>
      <TestResultCard
        v-for="result in group.results"
        :key="result.id"
        :result="result"
      />
    </div>
  </div>
</template>
```

- [ ] **Step 4: Create CenterPanel.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import TestResultsHeader from './TestResultsHeader.vue'
import TestResultList from './TestResultList.vue'

const store = useContractStore()
</script>

<template>
  <div class="h-full flex flex-col">
    <TestResultsHeader />

    <!-- Progress bar during test run -->
    <div
      v-if="store.isRunning"
      class="h-1"
      :style="{ backgroundColor: 'var(--border)' }"
    >
      <div
        class="h-full transition-all duration-100"
        :style="{
          width: store.progress.total > 0
            ? `${(store.progress.current / store.progress.total) * 100}%`
            : '0%',
          background: 'linear-gradient(90deg, var(--accent), #06b6d4)',
        }"
      />
    </div>

    <div class="flex-1 overflow-y-auto">
      <TestResultList />
    </div>
  </div>
</template>
```

- [ ] **Step 5: Commit**

```bash
git add src/components/center/
git commit -m "feat: add center panel with test result list, cards, sorting, progress bar"
```

---

## Task 15: Right Panel — Dashboard + Detail

**Files:**
- Create: `src/components/right/PanelTabs.vue`
- Create: `src/components/right/StatsGrid.vue`
- Create: `src/components/right/CoverageBar.vue`
- Create: `src/components/right/EndpointCoverage.vue`
- Create: `src/components/right/FieldHeatmap.vue`
- Create: `src/components/right/SeverityChart.vue`
- Create: `src/components/right/DashboardView.vue`
- Create: `src/components/right/JsonViewer.vue`
- Create: `src/components/right/TestDetail.vue`
- Create: `src/components/right/DetailView.vue`
- Create: `src/components/right/RightPanel.vue`

- [ ] **Step 1: Create PanelTabs.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()
</script>

<template>
  <div class="flex gap-1 px-3 py-2 border-b" :style="{ borderColor: 'var(--border)' }">
    <button
      class="px-3 py-1 text-[10px] rounded transition-colors"
      :style="{
        backgroundColor: store.rightPanelTab === 'dashboard' ? 'var(--accent)' : 'var(--bg-surface)',
        color: store.rightPanelTab === 'dashboard' ? 'white' : 'var(--text-secondary)',
      }"
      @click="store.setRightPanelTab('dashboard')"
    >
      Dashboard
    </button>
    <button
      class="px-3 py-1 text-[10px] rounded transition-colors"
      :style="{
        backgroundColor: store.rightPanelTab === 'detail' ? 'var(--accent)' : 'var(--bg-surface)',
        color: store.rightPanelTab === 'detail' ? 'white' : 'var(--text-secondary)',
      }"
      @click="store.setRightPanelTab('detail')"
    >
      Detail
    </button>
  </div>
</template>
```

- [ ] **Step 2: Create StatsGrid.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

const stats = [
  { key: 'passed', color: 'var(--status-pass)' },
  { key: 'failed', color: 'var(--status-fail)' },
  { key: 'warnings', color: 'var(--status-warn)' },
  { key: 'coverage', color: 'var(--accent)', suffix: '%' },
] as const
</script>

<template>
  <div v-if="store.coverage" class="grid grid-cols-2 gap-2 mb-4">
    <div
      v-for="stat in stats"
      :key="stat.key"
      class="rounded-lg p-3 text-center"
      :style="{ backgroundColor: 'var(--bg-primary)' }"
    >
      <div class="text-xl font-bold" :style="{ color: stat.color }">
        {{ store.coverage.overall[stat.key] }}{{ 'suffix' in stat ? stat.suffix : '' }}
      </div>
      <div class="text-[9px] capitalize" :style="{ color: 'var(--text-secondary)' }">
        {{ stat.key }}
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 3: Create CoverageBar.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()
</script>

<template>
  <div v-if="store.coverage" class="mb-4">
    <div class="text-[10px] mb-1.5" :style="{ color: 'var(--text-secondary)' }">
      Overall Coverage
    </div>
    <div
      class="h-2 rounded-full overflow-hidden"
      :style="{ backgroundColor: 'var(--border)' }"
    >
      <div class="flex h-full">
        <div
          :style="{
            width: `${(store.coverage.overall.passed / Math.max(store.coverage.overall.totalTests, 1)) * 100}%`,
            background: 'linear-gradient(90deg, var(--accent), #06b6d4)',
          }"
        />
        <div
          :style="{
            width: `${(store.coverage.overall.failed / Math.max(store.coverage.overall.totalTests, 1)) * 100}%`,
            backgroundColor: 'var(--status-fail)',
          }"
        />
        <div
          :style="{
            width: `${(store.coverage.overall.warnings / Math.max(store.coverage.overall.totalTests, 1)) * 100}%`,
            backgroundColor: 'var(--status-warn)',
          }"
        />
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 4: Create EndpointCoverage.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

function barColor(percentage: number): string {
  if (percentage === 100) return 'var(--status-pass)'
  if (percentage > 50) return 'var(--accent)'
  if (percentage > 0) return 'var(--status-fail)'
  return 'var(--text-secondary)'
}
</script>

<template>
  <div v-if="store.coverage" class="mb-4">
    <div class="text-[10px] mb-1.5" :style="{ color: 'var(--text-secondary)' }">
      Per Endpoint
    </div>
    <div
      v-for="ep in store.coverage.perEndpoint"
      :key="ep.endpointId"
      class="mb-2"
    >
      <div class="flex justify-between text-[10px] mb-0.5">
        <span :style="{ color: 'var(--text-primary)' }">
          {{ ep.method }} {{ ep.path }}
        </span>
        <span :style="{ color: barColor(ep.percentage) }">
          {{ ep.percentage }}%
        </span>
      </div>
      <div
        class="h-1 rounded-full"
        :style="{ backgroundColor: 'var(--border)' }"
      >
        <div
          class="h-full rounded-full transition-all duration-300"
          :style="{
            width: `${ep.percentage}%`,
            backgroundColor: barColor(ep.percentage),
          }"
        />
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 5: Create FieldHeatmap.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

const cellColors: Record<string, string> = {
  pass: 'var(--status-pass)',
  fail: 'var(--status-fail)',
  untested: 'var(--border)',
}
</script>

<template>
  <div v-if="store.coverage && store.coverage.fieldHeatmap.fields.length > 0">
    <div class="text-[10px] mb-1.5" :style="{ color: 'var(--text-secondary)' }">
      Field Coverage
    </div>
    <div class="overflow-x-auto">
      <div class="inline-grid gap-0.5" :style="{ gridTemplateColumns: `auto repeat(${store.coverage.fieldHeatmap.fields.length}, 1fr)` }">
        <!-- Header row -->
        <div />
        <div
          v-for="field in store.coverage.fieldHeatmap.fields"
          :key="field"
          class="text-[8px] truncate px-1 -rotate-45 origin-bottom-left h-12 flex items-end"
          :style="{ color: 'var(--text-secondary)' }"
          :title="field"
        >
          {{ field }}
        </div>
        <!-- Data rows -->
        <template
          v-for="(epId, rowIdx) in store.coverage.fieldHeatmap.endpoints"
          :key="epId"
        >
          <div class="text-[8px] truncate pr-2 flex items-center" :style="{ color: 'var(--text-secondary)' }">
            {{ epId }}
          </div>
          <div
            v-for="(status, colIdx) in store.coverage.fieldHeatmap.cells[rowIdx]"
            :key="colIdx"
            class="w-5 h-5 rounded-sm"
            :style="{ backgroundColor: cellColors[status ?? 'untested'] }"
            :title="`${store.coverage.fieldHeatmap.fields[colIdx]}: ${status}`"
          />
        </template>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 6: Create SeverityChart.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

const categoryLabels: Record<string, string> = {
  happy: 'Happy Path',
  negative: 'Negative',
  composition: 'Composition',
}
</script>

<template>
  <div v-if="store.coverage && store.coverage.severityChart.length > 0" class="mb-4">
    <div class="text-[10px] mb-1.5" :style="{ color: 'var(--text-secondary)' }">
      Severity by Category
    </div>
    <div v-for="cat in store.coverage.severityChart" :key="cat.category" class="mb-2">
      <div class="flex justify-between text-[10px] mb-0.5">
        <span :style="{ color: 'var(--text-primary)' }">
          {{ categoryLabels[cat.category] ?? cat.category }}
        </span>
        <span :style="{ color: 'var(--text-secondary)' }">
          {{ cat.passed + cat.failed + cat.warnings }}
        </span>
      </div>
      <div
        class="flex h-1.5 rounded-full overflow-hidden"
        :style="{ backgroundColor: 'var(--border)' }"
      >
        <div
          v-if="cat.passed > 0"
          :style="{
            width: `${(cat.passed / (cat.passed + cat.failed + cat.warnings)) * 100}%`,
            backgroundColor: 'var(--status-pass)',
          }"
        />
        <div
          v-if="cat.failed > 0"
          :style="{
            width: `${(cat.failed / (cat.passed + cat.failed + cat.warnings)) * 100}%`,
            backgroundColor: 'var(--status-fail)',
          }"
        />
        <div
          v-if="cat.warnings > 0"
          :style="{
            width: `${(cat.warnings / (cat.passed + cat.failed + cat.warnings)) * 100}%`,
            backgroundColor: 'var(--status-warn)',
          }"
        />
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 7: Create DashboardView.vue**

```vue
<script setup lang="ts">
import StatsGrid from './StatsGrid.vue'
import CoverageBar from './CoverageBar.vue'
import EndpointCoverage from './EndpointCoverage.vue'
import SeverityChart from './SeverityChart.vue'
import FieldHeatmap from './FieldHeatmap.vue'
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()
</script>

<template>
  <div class="p-3">
    <template v-if="store.coverage">
      <StatsGrid />
      <CoverageBar />
      <SeverityChart />
      <EndpointCoverage />
      <FieldHeatmap />
    </template>
    <div
      v-else
      class="text-center py-8 text-xs"
      :style="{ color: 'var(--text-secondary)' }"
    >
      Run tests to see analytics
    </div>
  </div>
</template>
```

- [ ] **Step 8: Create JsonViewer.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  data: unknown
}>()

const formatted = computed(() => {
  try {
    return JSON.stringify(props.data, null, 2)
  } catch {
    return String(props.data)
  }
})
</script>

<template>
  <pre
    class="text-[11px] p-3 rounded-lg overflow-auto max-h-64"
    :style="{
      backgroundColor: 'var(--bg-primary)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border)',
    }"
  ><code>{{ formatted }}</code></pre>
</template>
```

- [ ] **Step 9: Create TestDetail.vue + DetailView.vue**

`TestDetail.vue`:

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import JsonViewer from './JsonViewer.vue'

const store = useContractStore()

const statusLabels: Record<string, string> = {
  pass: '✓ Pass',
  fail: '✗ Fail',
  warn: '⚠ Warning',
}
</script>

<template>
  <div v-if="store.selectedResult" class="p-3">
    <div class="text-sm font-semibold mb-2" :style="{ color: 'var(--text-primary)' }">
      {{ store.selectedResult.name }}
    </div>

    <div class="grid grid-cols-2 gap-2 mb-3 text-[10px]">
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Category:</span>
        <span class="ml-1 capitalize" :style="{ color: 'var(--text-primary)' }">
          {{ store.selectedResult.category }}
        </span>
      </div>
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Status:</span>
        <span class="ml-1">{{ statusLabels[store.selectedResult.status] }}</span>
      </div>
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Expected:</span>
        <span class="ml-1" :style="{ color: 'var(--text-primary)' }">
          {{ store.selectedResult.expectedStatus }}
        </span>
      </div>
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Actual:</span>
        <span class="ml-1" :style="{ color: 'var(--text-primary)' }">
          {{ store.selectedResult.actualStatus }}
        </span>
      </div>
      <div>
        <span :style="{ color: 'var(--text-secondary)' }">Duration:</span>
        <span class="ml-1" :style="{ color: 'var(--text-primary)' }">
          {{ store.selectedResult.duration }}ms
        </span>
      </div>
    </div>

    <div v-if="store.selectedResult.input !== null" class="mb-3">
      <div class="text-[10px] mb-1" :style="{ color: 'var(--text-secondary)' }">
        Input Payload
      </div>
      <JsonViewer :data="store.selectedResult.input" />
    </div>

    <div v-if="store.selectedResult.validationErrors.length > 0" class="mb-3">
      <div class="text-[10px] mb-1" :style="{ color: 'var(--text-secondary)' }">
        Validation Errors
      </div>
      <div
        v-for="(err, i) in store.selectedResult.validationErrors"
        :key="i"
        class="text-[11px] mb-1 p-2 rounded"
        :style="{
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          color: 'var(--status-fail)',
        }"
      >
        <strong>{{ err.path || '/' }}</strong>: {{ err.message }}
        <span class="opacity-60">({{ err.keyword }})</span>
      </div>
    </div>
  </div>
  <div
    v-else
    class="p-3 text-center text-xs py-8"
    :style="{ color: 'var(--text-secondary)' }"
  >
    Select a test to see details
  </div>
</template>
```

`DetailView.vue`:

```vue
<script setup lang="ts">
import TestDetail from './TestDetail.vue'
</script>

<template>
  <TestDetail />
</template>
```

- [ ] **Step 10: Create RightPanel.vue**

```vue
<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import PanelTabs from './PanelTabs.vue'
import DashboardView from './DashboardView.vue'
import DetailView from './DetailView.vue'

const store = useContractStore()
</script>

<template>
  <div class="h-full flex flex-col">
    <PanelTabs />
    <div class="flex-1 overflow-y-auto">
      <DashboardView v-if="store.rightPanelTab === 'dashboard'" />
      <DetailView v-else />
    </div>
  </div>
</template>
```

- [ ] **Step 11: Commit**

```bash
git add src/components/right/
git commit -m "feat: add right panel with dashboard (stats, coverage, heatmap, severity chart) + detail view"
```

---

## Task 16: Wire Everything in App.vue

**Files:**
- Modify: `src/App.vue`

- [ ] **Step 1: Update App.vue to integrate all components**

```vue
<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useKeyboardNavigation } from '@/composables/useKeyboardNavigation'
import { useContractStore } from '@/stores/contractStore'
import { exampleSchemaYaml } from '@/data/exampleSchema'
import AppShell from '@/components/layout/AppShell.vue'
import SchemaEditorView from '@/components/schema/SchemaEditorView.vue'
import SchemaSlideOver from '@/components/schema/SchemaSlideOver.vue'
import LeftSidebar from '@/components/sidebar/LeftSidebar.vue'
import CenterPanel from '@/components/center/CenterPanel.vue'
import RightPanel from '@/components/right/RightPanel.vue'

useKeyboardNavigation()

const store = useContractStore()
const editorOpen = ref(false)

async function handleLoadExample() {
  await store.loadSchema(exampleSchemaYaml)
}

function handleToggleEditor() {
  editorOpen.value = !editorOpen.value
}

onMounted(() => {
  window.addEventListener('toggle-schema-editor', handleToggleEditor)
})

onUnmounted(() => {
  window.removeEventListener('toggle-schema-editor', handleToggleEditor)
})
</script>

<template>
  <!-- Full-screen editor when no schema loaded -->
  <SchemaEditorView v-if="!store.schemaLoaded" />

  <!-- Three-panel layout when schema loaded -->
  <template v-else>
    <AppShell
      @load-example="handleLoadExample"
      @edit-schema="editorOpen = true"
    >
      <template #sidebar>
        <LeftSidebar />
      </template>
      <template #center>
        <CenterPanel />
      </template>
      <template #right>
        <RightPanel />
      </template>
    </AppShell>

    <SchemaSlideOver :open="editorOpen" @close="editorOpen = false" />
  </template>
</template>
```

- [ ] **Step 2: Verify the full app builds**

Run: `pnpm build`
Expected: Build succeeds with no errors.

- [ ] **Step 3: Verify the app runs in dev mode**

Run: `pnpm dev`
Open browser — should see the schema editor view. Load example → three-panel layout appears. Run tests → results appear.

- [ ] **Step 4: Run all unit tests**

Run: `pnpm vitest run`
Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/App.vue
git commit -m "feat: wire all components together — full app integration"
```

---

## Task 17: Integration Tests

**Files:**
- Create: `src/__tests__/integration/SchemaLoad.test.ts`
- Create: `src/__tests__/integration/TestRunner.test.ts`

- [ ] **Step 1: Create SchemaLoad integration test**

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useContractStore } from '@/stores/contractStore'
import { exampleSchemaYaml } from '@/data/exampleSchema'

describe('Schema Loading Integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('loads example schema and populates endpoints', async () => {
    const store = useContractStore()
    const success = await store.loadSchema(exampleSchemaYaml)
    expect(success).toBe(true)
    expect(store.schemaLoaded).toBe(true)
    expect(store.endpoints.length).toBeGreaterThanOrEqual(7)
    expect(store.parseError).toBeNull()
  })

  it('auto-generates test cases after loading schema', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    expect(store.allTestCases.length).toBeGreaterThan(0)

    // Each endpoint with a request body should have happy + negative cases
    const postUsersTests = store.testCases.get('post-/users')
    expect(postUsersTests).toBeDefined()
    expect(postUsersTests!.length).toBeGreaterThan(5)
  })

  it('handles invalid schema gracefully', async () => {
    const store = useContractStore()
    const success = await store.loadSchema('not valid yaml: {{{}}}')
    expect(success).toBe(false)
    expect(store.parseError).toBeTruthy()
    expect(store.schemaLoaded).toBe(false)
  })

  it('resets state on new schema load', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    expect(store.endpoints.length).toBeGreaterThan(0)

    await store.loadSchema('not valid')
    expect(store.endpoints.length).toBe(0)
  })
})
```

- [ ] **Step 2: Create TestRunner integration test**

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useContractStore } from '@/stores/contractStore'
import { exampleSchemaYaml } from '@/data/exampleSchema'

describe('Test Runner Integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('runs all tests and produces results', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    await store.runAllTests()

    expect(store.allResults.length).toBeGreaterThan(0)
    expect(store.isRunning).toBe(false)
    expect(store.coverage).not.toBeNull()
  })

  it('reports progress during test run', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)

    const progressValues: number[] = []
    const originalProgress = store.progress

    // Watch progress changes
    const unwatch = store.$subscribe(() => {
      if (store.progress.current > 0) {
        progressValues.push(store.progress.current)
      }
    })

    await store.runAllTests()
    unwatch()

    expect(progressValues.length).toBeGreaterThan(0)
  })

  it('filters results by status', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    await store.runAllTests()

    store.setFilterStatus('pass')
    const passResults = store.filteredResults
    expect(passResults.every((r) => r.status === 'pass')).toBe(true)

    store.setFilterStatus('fail')
    const failResults = store.filteredResults
    expect(failResults.every((r) => r.status === 'fail')).toBe(true)
  })

  it('filters results by endpoint', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    await store.runAllTests()

    store.selectEndpoint('post-/users')
    expect(
      store.filteredResults.every((r) => r.endpointId === 'post-/users'),
    ).toBe(true)
  })

  it('coverage data is computed correctly', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    await store.runAllTests()

    const cov = store.coverage!
    expect(cov.overall.totalTests).toBe(store.allResults.length)
    expect(cov.overall.passed + cov.overall.failed + cov.overall.warnings).toBe(
      cov.overall.totalTests,
    )
    expect(cov.perEndpoint.length).toBe(store.endpoints.length)
  })
}, { timeout: 30000 })
```

- [ ] **Step 3: Run integration tests**

Run: `pnpm vitest run src/__tests__/integration/`
Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/__tests__/integration/
git commit -m "test: add integration tests for schema loading and test runner"
```

---

## Task 18: E2E Playwright Tests

**Files:**
- Create: `e2e/full-flow.spec.ts`
- Create: `playwright.config.ts`

- [ ] **Step 1: Install Playwright**

```bash
pnpm add -D @playwright/test
pnpm exec playwright install chromium
```

- [ ] **Step 2: Create playwright.config.ts**

```typescript
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  webServer: {
    command: 'pnpm dev',
    port: 5173,
    reuseExistingServer: !process.env['CI'],
  },
  use: {
    baseURL: 'http://localhost:5173',
  },
})
```

- [ ] **Step 3: Create full-flow E2E test**

```typescript
import { test, expect } from '@playwright/test'

test.describe('API Contract Tester', () => {
  test('full flow: load example → run tests → verify dashboard', async ({
    page,
  }) => {
    await page.goto('/')

    // Should see schema editor view
    await expect(page.getByText('API Contract Tester')).toBeVisible()
    await expect(page.getByText('Load Example Schema')).toBeVisible()

    // Load example schema
    await page.getByText('Load Example Schema').click()

    // Click Parse & Analyze
    await page.getByText('Parse & Analyze').click()

    // Should transition to three-panel layout
    await expect(page.getByText('Endpoint Tree')).toBeVisible({ timeout: 5000 })
    await expect(page.getByText('Test Results')).toBeVisible()

    // Should see endpoints in sidebar
    await expect(page.getByText('Users')).toBeVisible()
    await expect(page.getByText('Products')).toBeVisible()

    // Run all tests
    await page.getByText('Run All Tests').click()

    // Wait for tests to complete (progress bar should appear then disappear)
    await expect(page.getByText('Run All Tests')).toBeVisible({ timeout: 30000 })
    await expect(page.getByText('Run All Tests')).not.toHaveText('Running...')

    // Dashboard should show stats
    await expect(page.getByText('Passed')).toBeVisible()
    await expect(page.getByText('Failed')).toBeVisible()
    await expect(page.getByText('Coverage')).toBeVisible()

    // Bottom bar should show execution info
    await expect(page.getByText('Copy Report')).toBeVisible()
  })

  test('theme toggle works', async ({ page }) => {
    await page.goto('/')

    // Default is dark
    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-theme', 'dark')

    // Load schema first to get to the main UI
    await page.getByText('Load Example Schema').click()
    await page.getByText('Parse & Analyze').click()
    await expect(page.getByText('Endpoint Tree')).toBeVisible({ timeout: 5000 })

    // Toggle theme
    await page.getByTitle('Switch to light theme').click()
    await expect(html).toHaveAttribute('data-theme', 'light')

    // Toggle back
    await page.getByTitle('Switch to dark theme').click()
    await expect(html).toHaveAttribute('data-theme', 'dark')
  })

  test('filter by endpoint', async ({ page }) => {
    await page.goto('/')

    // Load and parse
    await page.getByText('Load Example Schema').click()
    await page.getByText('Parse & Analyze').click()
    await expect(page.getByText('Endpoint Tree')).toBeVisible({ timeout: 5000 })

    // Run tests
    await page.getByText('Run All Tests').click()
    await expect(page.getByText('Run All Tests')).not.toHaveText('Running...', { timeout: 30000 })

    // Click on an endpoint to filter
    await page.getByText('/users').first().click()

    // Results should be filtered
    const testCount = page.getByText('tests')
    await expect(testCount).toBeVisible()
  })
})
```

- [ ] **Step 4: Run E2E tests**

Run: `pnpm exec playwright test`
Expected: All E2E tests pass.

- [ ] **Step 5: Commit**

```bash
git add e2e/ playwright.config.ts
git commit -m "test: add Playwright E2E tests for full flow, theme toggle, filtering"
```

---

## Task 19: Final Lint + Type Check + Fix

- [ ] **Step 1: Run type check**

Run: `pnpm type-check`
Fix any errors that appear.

- [ ] **Step 2: Run lint**

Run: `pnpm lint`
Fix any errors that appear.

- [ ] **Step 3: Run all unit + integration tests**

Run: `pnpm vitest run`
Expected: All pass.

- [ ] **Step 4: Run E2E tests**

Run: `pnpm exec playwright test`
Expected: All pass.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: fix all lint and type-check errors"
```

---

## Task 20: Update CLAUDE.md

- [ ] **Step 1: Update CLAUDE.md with new project info**

Add the new test commands, updated architecture, and key patterns to CLAUDE.md.

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md with full project architecture"
```
