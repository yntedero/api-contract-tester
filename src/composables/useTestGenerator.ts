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
        propSchema.oneOf.forEach((variant: SchemaObject, i: number) => {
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
        propSchema.allOf.forEach((subSchema: SchemaObject, i: number) => {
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
        propSchema.anyOf.forEach((variant: SchemaObject, i: number) => {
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
