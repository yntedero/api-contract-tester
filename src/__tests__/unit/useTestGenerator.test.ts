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
