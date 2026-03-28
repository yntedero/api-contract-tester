import type {
  ParsedEndpoint,
  TestResult,
  CoverageData,
  EndpointCoverage,
  CategoryBreakdown,
  FieldHeatmapData,
  FieldStatus,
  TestCategory,
} from '@/types'

export function useCoverage() {
  function compute(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
  ): CoverageData {
    return {
      overall: computeOverall(results, endpoints),
      perEndpoint: computePerEndpoint(results, endpoints),
      severityChart: computeSeverityChart(results),
      fieldHeatmap: computeFieldHeatmap(results, endpoints),
    }
  }

  function computeOverall(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
  ) {
    const passed = results.filter((r) => r.status === 'pass').length
    const failed = results.filter((r) => r.status === 'fail').length
    const warnings = results.filter((r) => r.status === 'warn').length
    const executionTime = results.reduce((sum, r) => sum + r.duration, 0)

    const testedEndpoints = new Set(results.map((r) => r.endpointId))
    const coverage =
      endpoints.length === 0
        ? 0
        : Math.round((testedEndpoints.size / endpoints.length) * 100)

    return {
      totalTests: results.length,
      passed,
      failed,
      warnings,
      coverage,
      executionTime: Math.round(executionTime * 100) / 100,
    }
  }

  function computePerEndpoint(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
  ): EndpointCoverage[] {
    return endpoints.map((ep) => {
      const epResults = results.filter((r) => r.endpointId === ep.id)
      const passed = epResults.filter((r) => r.status === 'pass').length
      const total = epResults.length
      return {
        endpointId: ep.id,
        method: ep.method,
        path: ep.path,
        passed,
        total,
        percentage: total === 0 ? 0 : Math.round((passed / total) * 100),
      }
    })
  }

  function computeSeverityChart(results: TestResult[]): CategoryBreakdown[] {
    const categories: TestCategory[] = ['happy', 'negative', 'composition']
    return categories
      .map((cat) => {
        const catResults = results.filter((r) => r.category === cat)
        if (catResults.length === 0) return null
        return {
          category: cat,
          passed: catResults.filter((r) => r.status === 'pass').length,
          failed: catResults.filter((r) => r.status === 'fail').length,
          warnings: catResults.filter((r) => r.status === 'warn').length,
        }
      })
      .filter((c): c is CategoryBreakdown => c !== null)
  }

  function computeFieldHeatmap(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
  ): FieldHeatmapData {
    const endpointIds: string[] = []
    const allFields = new Set<string>()

    for (const ep of endpoints) {
      if (!ep.requestBody?.properties) continue
      endpointIds.push(ep.id)
      for (const field of Object.keys(ep.requestBody.properties)) {
        allFields.add(field)
      }
    }

    const fields = [...allFields].sort()
    const cells: FieldStatus[][] = endpointIds.map((epId) => {
      const ep = endpoints.find((e) => e.id === epId)
      const epFields = new Set(
        Object.keys(ep?.requestBody?.properties ?? {}),
      )
      return fields.map((field) => {
        if (!epFields.has(field)) return 'untested'
        const fieldResults = results.filter(
          (r) =>
            r.endpointId === epId &&
            (r.name.toLowerCase().includes(field.toLowerCase()) ||
              (r.input !== null &&
                typeof r.input === 'object' &&
                field in (r.input as Record<string, unknown>))),
        )
        if (fieldResults.length === 0) return 'untested'
        return fieldResults.every((r) => r.status === 'pass')
          ? 'pass'
          : 'fail'
      })
    })

    return { endpoints: endpointIds, fields, cells }
  }

  return { compute }
}
