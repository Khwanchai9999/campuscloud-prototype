import { expect, test, type Page } from '@playwright/test'
import { open, readDb, watchErrors } from './helpers'

const mine = (db: any) => db.deployments.filter((d: any) => d.studentId === 's01')
const byName = (db: any, n: string) => db.deployments.find((d: any) => d.name === n)
// keep the demo student well inside quota so creation is allowed
const ROOM = 'db.quota.maxProjects = 20; db.quota.maxActive = 20; db.quota.maxStorageMB = 100000'

async function wizard(page: Page, name: string, fail = false) {
  await page.goto('/#/app/deployments/new')
  const connect = page.getByRole('button', { name: 'Connect demo GitHub account' })
  const repo = page.getByRole('radio').first()
  await expect(connect.or(repo)).toBeVisible()
  if (await connect.isVisible()) await connect.click()
  await repo.click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('Project name').fill(name)
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('Subdomain name').fill(name)
  await page.getByRole('button', { name: 'Next' }).click()
  if (fail) await page.getByLabel(/Simulate a failed deployment/).check()
  await page.getByRole('button', { name: 'Deploy (simulated)' }).click()
}

test('create deployment: progress, logs, success', async ({ page }) => {
  const errors = watchErrors(page)
  await open(page, 'student', '/app/deployments', {}, ROOM)
  await wizard(page, 'e2e-ok')
  await expect(page.getByRole('progressbar', { name: 'build progress' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open local preview' })).toBeVisible({ timeout: 30_000 })
  const d = byName(await readDb(page), 'e2e-ok')
  expect(d.status).toBe('ready')
  expect(d.logs.length).toBeGreaterThan(3)
  await page.goto(`/#/app/deployments/${d.id}?tab=logs`)
  await expect(page.locator('#main')).toContainText(d.logs.at(-1).msg)
  await page.getByPlaceholder('Search logs…').fill('zzz-no-such-line')
  await expect(page.locator('#main')).not.toContainText(d.logs.at(-1).msg)
  expect(errors).toEqual([])
})

test('cancel a running build', async ({ page }) => {
  await open(page, 'student', '/app/deployments', {}, ROOM)
  await wizard(page, 'e2e-cancel')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  await page.waitForTimeout(2000) // no timer may revive the cancelled build
  expect(byName(await readDb(page), 'e2e-cancel').status).toBe('stopped')
})

test('failed build explains itself and retry succeeds', async ({ page }) => {
  await open(page, 'student', '/app/deployments', {}, ROOM)
  await wizard(page, 'e2e-fail', true)
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible({ timeout: 30_000 })
  expect(byName(await readDb(page), 'e2e-fail').status).toBe('failed')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('button', { name: 'Open local preview' })).toBeVisible({ timeout: 30_000 })
  expect(byName(await readDb(page), 'e2e-fail').status).toBe('ready')
})

test('celebration appears when a tracked build finishes', async ({ page }) => {
  await open(page, 'student', '/app/deployments', {}, ROOM)
  await page.getByRole('button', { name: 'Grid' }).click()
  await page.getByRole('button', { name: 'Redeploy' }).first().click()
  await expect(page.getByText('Deployed!')).toBeVisible({ timeout: 30_000 })
})

test('archive and restore recalculate the resource quota', async ({ page }) => {
  await open(page, 'student', '/app/deployments', {}, ROOM)
  const before = mine(await readDb(page))
  const target = before.find((d: any) => d.status === 'ready' && d.storageMB > 0)
  const storage = (list: any[]) => Math.round(list.filter(d => d.status !== 'archived').reduce((a, d) => a + d.storageMB, 0))
  const active = (list: any[]) => list.filter(d => ['ready', 'building', 'queued'].includes(d.status)).length
  const meter = (label: string) => page.getByRole('progressbar', { name: label }).locator('xpath=..')
  await expect(meter('Storage')).toContainText(`${storage(before)} MB`)

  await page.getByPlaceholder('Search name, repo, subdomain…').fill(target.name)
  await page.getByRole('button', { name: 'Actions' }).first().click()
  await page.getByRole('menuitem', { name: 'Archive' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
  await expect.poll(async () => mine(await readDb(page)).find((d: any) => d.id === target.id).status).toBe('archived')
  const archived = mine(await readDb(page))
  expect(storage(archived)).toBeLessThan(storage(before))
  expect(active(archived)).toBe(active(before) - 1)
  await expect(meter('Storage')).toContainText(`${storage(archived)} MB`)

  await page.getByRole('button', { name: 'Actions' }).first().click()
  await page.getByRole('menuitem', { name: 'Request redeploy' }).click()
  await expect.poll(async () => byName(await readDb(page), target.name).status, { timeout: 30_000 }).toBe('ready')
  await expect(meter('Storage')).toContainText(`${storage(before)} MB`)
})
