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
    const defaultMax = Math.max(min + 1000, 1000)
    const max = schema.maximum ?? defaultMax
    return faker.number.int({ min, max: Math.max(min, max) })
  }

  function generateNumber(schema: SchemaObject): number {
    const min = schema.minimum ?? 0
    const defaultMax = Math.max(min + 10000, 10000)
    const max = schema.maximum ?? defaultMax
    return faker.number.float({ min, max: Math.max(min, max), fractionDigits: 2 })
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
