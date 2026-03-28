import { test, expect } from '@playwright/test'

test.describe('API Contract Tester', () => {
  test('full flow: load example → run tests → verify dashboard', async ({
    page,
  }) => {
    await page.goto('/')

    // Should see schema editor view
    await expect(page.getByText('API Contract Tester')).toBeVisible()
    await expect(page.getByText('Load Example Schema')).toBeVisible()

    // Load example schema
    await page.getByText('Load Example Schema').click()

    // Click Parse & Analyze
    await page.getByText('Parse & Analyze').click()

    // Should transition to three-panel layout
    await expect(page.getByText('Endpoint Tree')).toBeVisible({ timeout: 5000 })
    await expect(page.getByText('Test Results')).toBeVisible()

    // Should see endpoint groups in sidebar (tag buttons)
    await expect(page.getByRole('button', { name: /Users.*endpoints/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Products.*endpoints/ })).toBeVisible()

    // Run all tests
    await page.getByText('Run All Tests').click()

    // Wait for tests to complete (button should go back to "Run All Tests" from "Running...")
    await expect(page.getByText('Run All Tests')).toBeVisible({ timeout: 30000 })
    await expect(page.getByText('Run All Tests')).not.toHaveText('Running...')

    // Dashboard should show stats (lowercase labels in the stats grid)
    await expect(page.getByText('passed', { exact: true })).toBeVisible()
    await expect(page.getByText('failed', { exact: true })).toBeVisible()
    await expect(page.getByText('coverage', { exact: true })).toBeVisible()

    // Bottom bar should show execution info
    await expect(page.getByText('Copy Report')).toBeVisible()
  })

  test('theme toggle works', async ({ page }) => {
    await page.goto('/')

    // Default is dark
    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-theme', 'dark')

    // Load schema first to get to the main UI
    await page.getByText('Load Example Schema').click()
    await page.getByText('Parse & Analyze').click()
    await expect(page.getByText('Endpoint Tree')).toBeVisible({ timeout: 5000 })

    // Toggle theme
    await page.getByTitle('Switch to light theme').click()
    await expect(html).toHaveAttribute('data-theme', 'light')

    // Toggle back
    await page.getByTitle('Switch to dark theme').click()
    await expect(html).toHaveAttribute('data-theme', 'dark')
  })

  test('filter by endpoint', async ({ page }) => {
    await page.goto('/')

    // Load and parse
    await page.getByText('Load Example Schema').click()
    await page.getByText('Parse & Analyze').click()
    await expect(page.getByText('Endpoint Tree')).toBeVisible({ timeout: 5000 })

    // Run tests
    await page.getByText('Run All Tests').click()
    await expect(page.getByText('Run All Tests')).not.toHaveText('Running...', { timeout: 30000 })

    // Click on the GET /users endpoint button to filter
    await page.getByRole('button', { name: /^GET \/users/ }).first().click()

    // Results should be filtered — header shows "N tests" in the TestResultsHeader
    await expect(page.getByText(/\d+ tests/).first()).toBeVisible()
  })
})
