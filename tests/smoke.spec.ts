import { expect, test } from '@playwright/test'
import { open, watchErrors, type Role } from './helpers'
import { ROUTES } from './routes'

for (const [role, routes] of Object.entries(ROUTES) as [Role, string[]][]) {
  test(`${role}: every route renders without console errors, including after refresh`, async ({ page }) => {
    const errors = watchErrors(page)
    await open(page, role)
    for (const r of routes) {
      await page.goto('/#' + r)
      await expect(page.locator('#main h1').first(), r).toBeVisible()
      await expect(page.getByText('This page failed to load'), r).toHaveCount(0)
    }
    await page.reload()
    await expect(page.locator('#main h1').first()).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('public pages and role guard', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  await page.goto('/#/login')
  await expect(page.locator('h1, h2').first()).toBeVisible()
  await open(page, 'student')
  await page.goto('/#/app/users')
  await expect(page.getByRole('heading', { name: /No access/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('deep-linked tabs follow the URL while the page stays open', async ({ page }) => {
  await open(page, 'admin', '/app/data')
  await page.goto('/#/app/data?tab=quality')
  await expect(page.getByRole('tab', { selected: true })).toContainText('Data quality')
  await page.goBack()
  await expect(page.getByRole('tab', { selected: true })).toContainText('Skills')
  await open(page, 'instructor', '/app/assessment')
  await page.goto('/#/app/assessment?tab=portfolio')
  await expect(page.getByRole('tab', { selected: true })).toContainText('Portfolio review')
})
