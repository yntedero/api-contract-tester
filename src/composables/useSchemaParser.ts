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
