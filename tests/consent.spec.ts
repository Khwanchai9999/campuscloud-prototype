/* Privacy consent, driven only through the UI: no LocalStorage edits after the initial demo seed. */
import { expect, test, type Page } from '@playwright/test'
import { open, watchErrors } from './helpers'

const EMAIL = '@student.example.edu'
const main = (page: Page) => page.locator('#main')

async function switchRole(page: Page, name: 'Student' | 'Company') {
  await page.getByRole('button', { name: 'Switch role (Demo)' }).click()
  await page.getByRole('menu').getByRole('button', { name }).or(page.getByRole('menuitem', { name })).click()
  await expect(main(page).locator('h1').first()).toBeVisible()
}
async function setDiscovery(page: Page, on: boolean) {
  await page.goto('/#/app/settings')
  const sw = page.getByRole('switch', { name: /Allow companies to discover my profile/ })
  if ((await sw.getAttribute('aria-checked')) !== String(on)) await sw.click()
  await expect(sw).toHaveAttribute('aria-checked', String(on))
}
async function sendRequest(page: Page, position: string) {
  await page.goto('/#/app/talent/s01')
  await page.getByRole('button', { name: 'Request contact' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Position').fill(position)
  await dialog.getByLabel('Message').fill('We would like to talk about an internship.')
  await dialog.getByRole('button', { name: 'Send' }).click()
  await expect(dialog).toBeHidden()
}

for (const answer of ['accept and share', 'accept without sharing', 'decline'] as const) {
  test(`consent: student chooses to ${answer}`, async ({ page }) => {
    const errors = watchErrors(page)
    await open(page, 'student', '/app/settings')
    await setDiscovery(page, true)
    await switchRole(page, 'Company')
    await sendRequest(page, `Intern (${answer})`)
    await expect(main(page)).not.toContainText(EMAIL)

    await switchRole(page, 'Student')
    await page.goto('/#/app/notifications')
    const card = page.getByRole('listitem').filter({ hasText: `Intern (${answer})` })
    if (answer === 'accept and share') await card.getByRole('switch', { name: /consent to share my email/ }).click()
    await card.getByRole('button', { name: answer === 'decline' ? 'Decline' : 'Accept', exact: true }).click()
    await page.reload() // the decision must persist

    await switchRole(page, 'Company')
    await page.goto('/#/app/talent/s01')
    if (answer === 'accept and share') await expect(main(page)).toContainText(EMAIL)
    else await expect(main(page)).not.toContainText(EMAIL)
    await page.goto('/#/app?tab=requests')
    const row = main(page).getByRole('listitem').filter({ hasText: `Intern (${answer})` })
    if (answer === 'accept and share') await expect(row).toContainText(EMAIL)
    else await expect(row).toContainText('Contact details hidden')
    expect(errors).toEqual([])
  })
}

test('consent: turning discovery off removes the student from company screens', async ({ page }) => {
  await open(page, 'student', '/app/settings')
  await setDiscovery(page, true)
  const name = await page.getByLabel('Name', { exact: false }).first().inputValue()
  await switchRole(page, 'Company')
  await page.goto('/#/app/talent/s01')
  await expect(main(page)).toContainText(name)
  await switchRole(page, 'Student')
  await setDiscovery(page, false)
  await switchRole(page, 'Company')
  await page.goto('/#/app/talent/s01')
  await expect(main(page)).toContainText('not discoverable')
  await expect(main(page)).not.toContainText(name)
  await page.goto('/#/app/talent')
  await page.getByRole('searchbox').or(page.getByPlaceholder(/Search name/)).first().fill(name)
  await expect(main(page)).not.toContainText(name)
})
