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
