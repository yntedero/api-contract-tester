import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useContractStore } from '@/stores/contractStore'
import { exampleSchemaYaml } from '@/data/exampleSchema'

describe('Test Runner Integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('runs all tests and produces results', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    await store.runAllTests()

    expect(store.allResults.length).toBeGreaterThan(0)
    expect(store.isRunning).toBe(false)
    expect(store.coverage).not.toBeNull()
  }, 30000)

  it('reports progress during test run', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)

    const progressValues: number[] = []

    // Watch progress changes
    const unwatch = store.$subscribe(() => {
      if (store.progress.current > 0) {
        progressValues.push(store.progress.current)
      }
    })

    await store.runAllTests()
    unwatch()

    expect(progressValues.length).toBeGreaterThan(0)
  }, 30000)

  it('filters results by status', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    await store.runAllTests()

    store.setFilterStatus('pass')
    const passResults = store.filteredResults
    expect(passResults.every((r) => r.status === 'pass')).toBe(true)

    store.setFilterStatus('fail')
    const failResults = store.filteredResults
    expect(failResults.every((r) => r.status === 'fail')).toBe(true)
  }, 30000)

  it('filters results by endpoint', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    await store.runAllTests()

    store.selectEndpoint('post-/users')
    expect(
      store.filteredResults.every((r) => r.endpointId === 'post-/users'),
    ).toBe(true)
  }, 30000)

  it('coverage data is computed correctly', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    await store.runAllTests()

    const cov = store.coverage!
    expect(cov.overall.totalTests).toBe(store.allResults.length)
    expect(cov.overall.passed + cov.overall.failed + cov.overall.warnings).toBe(
      cov.overall.totalTests,
    )
    expect(cov.perEndpoint.length).toBe(store.endpoints.length)
  }, 30000)
})
