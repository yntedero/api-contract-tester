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
