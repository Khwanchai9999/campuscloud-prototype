import { expect, test } from '@playwright/test'
import { open } from './helpers'

for (const width of [320, 390, 768, 1280]) {
  test(`career coach at ${width}px opens and never covers content below desktop`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await open(page, 'student', '/app', { lang: 'th' })
    const buttons = page.getByRole('button', { name: 'เปิดผู้ช่วยแนะแนว (จำลอง)' })
    const visible = buttons.filter({ visible: true })
    await expect(visible).toHaveCount(1)
    const box = (await visible.boundingBox())!
    if (width < 1024) expect(box.y + box.height).toBeLessThanOrEqual(64) // inside the top bar
    else expect(box.y).toBeGreaterThan(600)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
    await visible.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    expect((await dialog.boundingBox())!.height).toBeGreaterThan(600) // not trapped inside the top bar
  })
}
