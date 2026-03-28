import type { CoverageData, TestResult, ParsedEndpoint } from '@/types'

export function useReportExport() {
  function generateMarkdown(
    results: TestResult[],
    endpoints: ParsedEndpoint[],
    coverage: CoverageData,
  ): string {
    const lines: string[] = []

    lines.push('# API Contract Test Report')
    lines.push(`Generated: ${new Date().toISOString()}`)
    lines.push('')

    // Summary
    lines.push('## Summary')
    lines.push(
      `- **Endpoints:** ${coverage.perEndpoint.filter((e) => e.total > 0).length} tested / ${endpoints.length} total`,
    )
    lines.push(
      `- **Tests:** ${coverage.overall.totalTests} total — ${coverage.overall.passed} passed, ${coverage.overall.failed} failed, ${coverage.overall.warnings} warnings`,
    )
    lines.push(`- **Coverage:** ${coverage.overall.coverage}%`)
    lines.push(`- **Execution Time:** ${coverage.overall.executionTime}ms`)
    lines.push('')

    // Per endpoint
    lines.push('## Results by Endpoint')
    lines.push('')
    for (const ep of endpoints) {
      const epResults = results.filter((r) => r.endpointId === ep.id)
      if (epResults.length === 0) continue
      const passed = epResults.filter((r) => r.status === 'pass').length
      const icon = passed === epResults.length ? '✓' : '✗'
      lines.push(
        `### ${ep.method} ${ep.path} — ${passed}/${epResults.length} passed ${icon}`,
      )
      lines.push('')
      lines.push('| Test | Category | Status |')
      lines.push('|------|----------|--------|')
      for (const r of epResults) {
        const statusIcon =
          r.status === 'pass' ? '✓ Pass' : r.status === 'fail' ? '✗ Fail' : '⚠ Warn'
        lines.push(`| ${r.name} | ${r.category} | ${statusIcon} |`)
      }
      lines.push('')
    }

    // Failures
    const failures = results.filter((r) => r.status === 'fail')
    if (failures.length > 0) {
      lines.push('## Failures')
      lines.push('')
      for (const f of failures) {
        const ep = endpoints.find((e) => e.id === f.endpointId)
        lines.push(`### ${ep?.method ?? ''} ${ep?.path ?? ''} — ${f.name}`)
        lines.push(`- **Category:** ${f.category}`)
        lines.push(`- **Expected:** ${f.expectedStatus}`)
        lines.push(`- **Actual:** ${f.actualStatus}`)
        if (f.validationErrors.length > 0) {
          lines.push('- **Errors:**')
          for (const err of f.validationErrors) {
            lines.push(`  - ${err.path}: ${err.message}`)
          }
        }
        lines.push('')
      }
    }

    // Coverage
    lines.push('## Coverage Metrics')
    lines.push(`- Endpoints: ${coverage.perEndpoint.filter((e) => e.total > 0).length}/${endpoints.length}`)
    lines.push(`- Fields covered: ${coverage.fieldHeatmap.fields.length}`)
    lines.push('')

    return lines.join('\n')
  }

  async function copyToClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }

  return { generateMarkdown, copyToClipboard }
}
