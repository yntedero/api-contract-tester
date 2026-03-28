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
