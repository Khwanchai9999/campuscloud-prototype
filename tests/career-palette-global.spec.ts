import { expect, test } from '@playwright/test'
import { open, readDb, watchErrors } from './helpers'

const scores = async (page: any) => page.locator('article').evaluateAll((a: Element[]) => a.map(x => (x.querySelector('h3')?.textContent ?? '') + '=' + (x.querySelector('[role="img"]')?.getAttribute('aria-label') ?? '')))

test('career comparison and skill gap', async ({ page }) => {
  const errors = watchErrors(page)
  await open(page, 'student', '/app/career')
  const buttons = page.getByRole('button', { name: 'Compare', exact: true })
  await buttons.nth(0).click()
  await page.getByRole('button', { name: 'Compare', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'Career comparison' })).toBeVisible()
  await expect(page.locator('table')).toContainText('Missing')
  await page.getByRole('button', { name: 'Skill gap' }).first().click()
  await expect(page).toHaveURL(/tab=gap/)
  await expect(page.locator('#main')).toContainText(/Skill|skill/)
  expect(errors).toEqual([])
})

test('roadmap progress is saved', async ({ page }) => {
  await open(page, 'student', '/app/career?tab=roadmap', {}, 'db.users.find(u => u.id === "s01").roadmapDone = []')
  await page.getByRole('checkbox').nth(0).check()
  await page.getByRole('checkbox').nth(1).check()
  await expect.poll(async () => (await readDb(page)).users.find((u: any) => u.id === 's01').roadmapDone.length).toBe(2)
  await page.reload()
  await expect(page.getByRole('checkbox').nth(0)).toBeChecked()
})

test('saving an opportunity shows it under Saved', async ({ page }) => {
  await open(page, 'student', '/app/career?tab=internships', {}, 'db.saved.opps = []')
  await page.locator('article').first().getByRole('button', { name: /save/i }).click()
  await expect.poll(async () => (await readDb(page)).saved.opps.length).toBe(1)
  const db = await readDb(page)
  const title = db.opps.find((o: any) => o.id === db.saved.opps[0].oppId).title
  await page.goto('/#/app/career?tab=saved')
  await expect(page.locator('#main')).toContainText(title)
})

test('recommendations recalculate from interests and from evidence', async ({ page }) => {
  await open(page, 'student', '/app/career', {}, 'db.users.find(u => u.id === "s01").interests = []; db.users.find(u => u.id === "s01").preferredCareers = []')
  await expect(page.locator('article h3').first()).toBeVisible()
  const none = await scores(page)
  await open(page, 'student', '/app/career', {}, 'db.users.find(u => u.id === "s01").interests = Array.from(new Set(db.careers.map(c => c.cat)))')
  await expect(page.locator('article h3').first()).toBeVisible()
  const interested = await scores(page)
  expect(interested).not.toEqual(none)
  await open(page, 'student', '/app/career', {}, 'db.studentSkills = db.studentSkills.filter(s => s.studentId !== "s01")')
  await expect(page.locator('article h3').first()).toBeVisible()
  expect(await scores(page)).not.toEqual(interested)
})

const palette = (page: any) => page.getByRole('dialog', { name: 'Command palette' })
const selected = (page: any) => palette(page).locator('[role="option"][aria-selected="true"]')

test('command palette: arrows, enter, escape, recent commands, quick actions', async ({ page }) => {
  const errors = watchErrors(page)
  await open(page, 'student', '/app', {}, 'localStorage.removeItem("campuscloud.recent")')
  await page.keyboard.press('Control+k')
  await expect(palette(page)).toBeVisible()
  const first = await selected(page).innerText()
  await page.keyboard.press('ArrowDown')
  await expect(selected(page)).not.toHaveText(first)
  await page.keyboard.press('ArrowUp')
  await expect(selected(page)).toHaveText(first)
  await page.keyboard.press('Escape')
  await expect(palette(page)).toHaveCount(0)

  await page.keyboard.press('Control+k')
  await palette(page).getByRole('combobox').fill('Portfolio')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/app\/portfolio/)

  await page.keyboard.press('Control+k')
  await expect(palette(page)).toContainText('Recent')
  await expect(selected(page)).toContainText('Portfolio')
  await palette(page).getByRole('combobox').fill('theme')
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveClass(/dark/)
  expect(errors).toEqual([])
})

for (const [role, allowed, forbidden] of [
  ['student', 'New deployment', 'User'], ['instructor', 'Courses', 'New deployment'],
  ['company', 'Talent Explorer', 'New deployment'], ['admin', 'Users', 'New deployment'],
] as const) {
  test(`command palette is scoped to the ${role} role`, async ({ page }) => {
    await open(page, role)
    await page.keyboard.press('Control+k')
    const titles = await palette(page).getByRole('option').allInnerTexts()
    expect(titles.join('\n')).toContain(allowed)
    expect(titles.some(t => t.trim() === forbidden || (forbidden === 'New deployment' && t.includes(forbidden)))).toBe(false)
  })
}

test('empty, error and not-found states', async ({ page }) => {
  await open(page, 'student')
  await page.goto('/#/app/deployments/does-not-exist')
  await expect(page.getByRole('alert')).toContainText('Deployment not found')
  await open(page, 'student', '/app/deployments', {}, 'db.deployments = db.deployments.filter(d => d.studentId !== "s01")')
  await expect(page.locator('#main')).toContainText('No deployments yet')
  await open(page, 'company', '/app/talent/nobody')
  await expect(page.locator('#main')).toContainText('not discoverable')
})

test('loading state shows while a page chunk is in flight, and a failed chunk is recoverable', async ({ page }) => {
  await open(page, 'student')
  let release!: () => void
  const gate = new Promise<void>(r => (release = r))
  await page.route(/Skills-.*\.js$/, async route => { await gate; await route.continue() })
  await page.goto('/#/app/skills')
  await expect(page.getByRole('status', { name: 'loading' })).toBeVisible()
  release()
  await expect(page.locator('#main h1')).toBeVisible()
  await page.route(/Career-.*\.js$/, route => route.abort())
  await page.goto('/#/app/career')
  await expect(page.locator('#main').getByRole('alert')).toBeVisible()
  await page.goto('/#/app/portfolio') // navigating away clears the error
  await expect(page.locator('#main h1')).toBeVisible()
})

test('invalid form submissions are rejected with messages', async ({ page }) => {
  await open(page, 'instructor', '/app/courses?new=1')
  const n = (await readDb(page)).courses.length
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog').getByRole('alert').first()).toBeVisible()
  expect((await readDb(page)).courses.length).toBe(n)
  await open(page, 'company', '/app?tab=opps')
  await page.getByRole('button', { name: 'Add opening' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog').getByRole('alert').first()).toBeVisible()
})

test('destructive actions need confirmation', async ({ page }) => {
  await open(page, 'company', '/app?tab=opps')
  const n = (await readDb(page)).opps.length
  await page.getByRole('button', { name: 'delete' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  expect((await readDb(page)).opps.length).toBe(n)
  await page.getByRole('button', { name: 'delete' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
  await expect.poll(async () => (await readDb(page)).opps.length).toBe(n - 1)
})

test('notifications: unread count and mark all read', async ({ page }) => {
  await open(page, 'student', '/app', {}, 'db.notifications.forEach(n => { if (n.userId === "s01") n.read = false })')
  const bell = page.getByRole('button', { name: /^Notifications \(\d+\)/ })
  await bell.click()
  await page.getByRole('button', { name: 'Mark all read' }).click()
  await expect(page.getByRole('button', { name: 'Notifications', exact: true })).toBeVisible()
  expect((await readDb(page)).notifications.filter((n: any) => n.userId === 's01' && !n.read)).toHaveLength(0)
})

test('theme and language persist across refresh', async ({ page }) => {
  await open(page, 'student')
  await page.getByRole('button', { name: 'Toggle theme' }).click()
  await page.getByRole('button', { name: 'Language' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  await expect(page.getByRole('link', { name: 'หน้าหลัก' })).toBeVisible()
})

test('reduced motion stops animations (app setting and OS preference)', async ({ page }) => {
  const running = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && (a.effect!.getTiming().duration as number) > 50).length)
  await open(page, 'student', '/app', { motion: 'reduced' })
  await page.waitForTimeout(500)
  expect(await running()).toBe(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'student', '/app', { motion: 'full' })
  await page.waitForTimeout(500)
  expect(await running()).toBe(0)
})

test('older stored data is migrated and unreadable data is backed up, never lost', async ({ page }) => {
  const errors = watchErrors(page)
  // a database written by an earlier release: no motion setting, flags, quota or saved lists
  await open(page, 'student', '/app/portfolio', {}, 'delete db.session.motion; delete db.flags; delete db.quota; delete db.saved; db.projects[0].title = "Legacy project"; db.projects[0].studentId = "s01"')
  await expect(page.locator('#main')).toContainText('Legacy project')
  const db = await readDb(page)
  expect(db.quota).toBeTruthy()
  expect(db.saved).toBeTruthy()
  expect(errors).toEqual([])
  await page.goto('/favicon.svg')
  await page.evaluate(() => localStorage.setItem('campuscloud.v1', '{broken'))
  await page.goto('/')
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => localStorage.getItem('campuscloud.v1.backup'))).toBe('{broken')
})

test('skip link moves focus to the content without leaving the page', async ({ page }) => {
  await open(page, 'student', '/app/portfolio')
  await page.getByRole('link', { name: 'Skip to content' }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/app\/portfolio/)
  await expect(page.locator('#main')).toBeFocused()
})
