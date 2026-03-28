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
