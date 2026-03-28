import Ajv from 'ajv'
import addFormats from 'ajv-formats'
import type { SchemaObject, ValidationError } from '@/types'

interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
}

export function useContractValidator() {
  const ajv = new Ajv({ allErrors: true, strict: false })
  addFormats(ajv)

  function schemaToAjvSchema(schema: SchemaObject): Record<string, unknown> {
    const clone = JSON.parse(JSON.stringify(schema)) as Record<string, unknown>
    return clone
  }

  function extractErrors(
    errors: typeof ajv.errors,
  ): ValidationError[] {
    if (!errors) return []
    return errors.map((err) => ({
      path: err.instancePath || err.schemaPath,
      message:
        err.keyword === 'required'
          ? `Missing required field: ${(err.params as Record<string, string>)['missingProperty'] ?? 'unknown'}`
          : err.message ?? 'Validation error',
      keyword: err.keyword,
    }))
  }

  function validateRequest(
    schema: SchemaObject,
    payload: unknown,
  ): ValidationResult {
    const ajvSchema = schemaToAjvSchema(schema)
    const validate = ajv.compile(ajvSchema)
    const valid = validate(payload)
    return {
      valid: valid as boolean,
      errors: extractErrors(validate.errors),
    }
  }

  function validateResponse(
    schema: SchemaObject,
    response: unknown,
  ): ValidationResult {
    return validateRequest(schema, response)
  }

  function mapStatusCode(
    category: string,
    isValid: boolean,
    subcategory?: string,
  ): number {
    if (category === 'happy' && isValid) return 200
    if (category === 'happy') return 200

    if (!subcategory) return isValid ? 200 : 400

    if (
      subcategory.startsWith('missing') ||
      subcategory.startsWith('invalid_path') ||
      subcategory.startsWith('invalid_query')
    ) {
      return 400
    }

    if (
      subcategory.startsWith('wrong_type') ||
      subcategory.startsWith('enum_violation') ||
      subcategory.startsWith('boundary')
    ) {
      return 422
    }

    if (subcategory === 'extra_unexpected_fields') {
      return 200
    }

    return isValid ? 200 : 400
  }

  return { validateRequest, validateResponse, mapStatusCode }
}
