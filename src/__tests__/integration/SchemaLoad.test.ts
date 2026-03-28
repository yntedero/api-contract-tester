import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useContractStore } from '@/stores/contractStore'
import { exampleSchemaYaml } from '@/data/exampleSchema'

describe('Schema Loading Integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('loads example schema and populates endpoints', async () => {
    const store = useContractStore()
    const success = await store.loadSchema(exampleSchemaYaml)
    expect(success).toBe(true)
    expect(store.schemaLoaded).toBe(true)
    expect(store.endpoints.length).toBeGreaterThanOrEqual(7)
    expect(store.parseError).toBeNull()
  })

  it('auto-generates test cases after loading schema', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    expect(store.allTestCases.length).toBeGreaterThan(0)

    // Each endpoint with a request body should have happy + negative cases
    const postUsersTests = store.testCases.get('post-/users')
    expect(postUsersTests).toBeDefined()
    expect(postUsersTests!.length).toBeGreaterThan(5)
  })

  it('handles invalid schema gracefully', async () => {
    const store = useContractStore()
    const success = await store.loadSchema('not valid yaml: {{{}}}')
    expect(success).toBe(false)
    expect(store.parseError).toBeTruthy()
    expect(store.schemaLoaded).toBe(false)
  })

  it('resets state on new schema load', async () => {
    const store = useContractStore()
    await store.loadSchema(exampleSchemaYaml)
    expect(store.endpoints.length).toBeGreaterThan(0)

    await store.loadSchema('not valid')
    expect(store.endpoints.length).toBe(0)
  })
})
