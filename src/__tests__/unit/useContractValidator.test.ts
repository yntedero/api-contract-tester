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
