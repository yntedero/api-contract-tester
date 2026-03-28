import { useContractValidator } from '@/composables/useContractValidator'
import type {
  ParsedEndpoint,
  TestCase,
  TestResult,
} from '@/types'

interface ProgressInfo {
  current: number
  total: number
}

export function useTestRunner() {
  const validator = useContractValidator()

  function runSingle(
    testCase: TestCase,
    endpoint: ParsedEndpoint,
  ): TestResult {
    const start = performance.now()
    const schema = endpoint.requestBody

    let actualStatus: number
    const validationErrors = validator.validateRequest(
      schema ?? { type: 'object' },
      testCase.input ?? {},
    )

    if (testCase.category === 'happy') {
      // Happy path: payload should be valid
      actualStatus = validationErrors.valid
        ? testCase.expectedStatus
        : 422
    } else if (testCase.category === 'negative') {
      if (testCase.subcategory === 'extra_unexpected_fields') {
        // Extra fields are generally OK unless additionalProperties: false
        actualStatus = validationErrors.valid ? 200 : 422
      } else {
        // Negative: payload should be invalid — validator should catch the error
        actualStatus = validationErrors.valid
          ? 200 // schema didn't catch the bad input
          : testCase.expectedStatus
      }
    } else {
      // Composition
      actualStatus = validationErrors.valid
        ? testCase.expectedStatus
        : 422
    }

    const duration = performance.now() - start

    // Determine pass/fail/warn
    let status: 'pass' | 'fail' | 'warn'
    if (testCase.category === 'negative') {
      if (testCase.subcategory === 'extra_unexpected_fields') {
        // Extra fields: warn if schema doesn't reject them
        status = validationErrors.valid ? 'warn' : 'pass'
      } else {
        // For negative tests: PASS if the validator correctly rejected the input
        status = !validationErrors.valid ? 'pass' : 'fail'
      }
    } else if (testCase.category === 'happy') {
      // For happy tests: PASS if the validator accepted the input
      status = validationErrors.valid ? 'pass' : 'fail'
    } else {
      // Composition: depends on the specific test
      if (testCase.subcategory.includes('invalid') || testCase.subcategory.includes('partial')) {
        status = !validationErrors.valid ? 'pass' : 'fail'
      } else {
        status = validationErrors.valid ? 'pass' : 'fail'
      }
    }

    return {
      id: testCase.id,
      endpointId: testCase.endpointId,
      category: testCase.category,
      name: testCase.name,
      input: testCase.input,
      expectedStatus: testCase.expectedStatus,
      actualStatus,
      validationErrors: validationErrors.errors,
      status,
      duration: Math.round(duration * 100) / 100,
    }
  }

  async function runAll(
    cases: TestCase[],
    endpointMap: Map<string, ParsedEndpoint>,
    onProgress?: (progress: ProgressInfo) => void,
  ): Promise<TestResult[]> {
    const results: TestResult[] = []
    const total = cases.length

    for (let i = 0; i < cases.length; i++) {
      const testCase = cases[i]!
      const endpoint = endpointMap.get(testCase.endpointId)
      if (!endpoint) continue

      const result = runSingle(testCase, endpoint)
      results.push(result)

      onProgress?.({ current: i + 1, total })

      // 50ms stagger for UI visibility
      await new Promise((resolve) => setTimeout(resolve, 50))
    }

    return results
  }

  return { runSingle, runAll }
}
