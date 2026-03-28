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
