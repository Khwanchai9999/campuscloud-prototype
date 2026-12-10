import { expect, test } from '@playwright/test'
import { open, type Role } from './helpers'
import { ROUTES } from './routes'

for (const role of Object.keys(ROUTES) as Role[]) {
  test(`${role}: no horizontal page overflow at 390, 768 and 1280px`, async ({ page }) => {
    test.setTimeout(90_000)
    await open(page, role, '/app', { lang: 'th', motion: 'reduced' })
    const bad: string[] = []
    for (const route of [...ROUTES[role], ...(role === 'student' ? ['/', '/login', '/app/notifications'] : [])]) {
      await page.goto('/#' + route)
      for (const width of [390, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 })
        await page.waitForTimeout(250)
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        if (extra > 1) bad.push(`${route} @${width}: +${extra}px`)
      }
    }
    expect(bad).toEqual([])
  })
}
