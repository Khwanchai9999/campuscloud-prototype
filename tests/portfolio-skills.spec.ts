import { expect, test } from '@playwright/test'
import { open, readDb, watchErrors } from './helpers'

const featured = (db: any) => db.projects.filter((p: any) => p.studentId === 's01' && !p.archived && p.showcase).sort((a: any, b: any) => (a.showcaseOrder ?? 999) - (b.showcaseOrder ?? 999))
// three featured projects with distinct visibility, plus one private project
const SETUP = `const ps = db.projects.filter(p => p.studentId === 's01'); ps.forEach(p => { p.archived = false; p.showcase = false; p.visibility = 'private' });
[['public'], ['companies'], ['instructor']].forEach(([v], i) => Object.assign(ps[i], { visibility: v, showcase: true, showcaseOrder: i, title: 'Vis ' + v }));
Object.assign(ps[3], { visibility: 'private', title: 'Vis secret' })`
const openStudio = async (page: any, setup: string) => { await open(page, 'student', '/app/portfolio', {}, setup); await page.getByRole('tab', { name: 'Studio' }).click() }
const card = (page: any, title: string) => page.locator('ol > li[draggable="true"]').filter({ hasText: title })

test('featured projects: drag and drop reorder persists after refresh', async ({ page }) => {
  await openStudio(page, SETUP)
  await card(page, 'Vis instructor').dragTo(card(page, 'Vis public'))
  expect(featured(await readDb(page)).map((p: any) => p.title)).toEqual(['Vis instructor', 'Vis public', 'Vis companies'])
  await page.reload()
  await page.getByRole('tab', { name: 'Studio' }).click()
  await expect(page.locator('ol > li[draggable="true"]').first()).toContainText('Vis instructor')
  await card(page, 'Vis instructor').getByRole('button', { name: 'down' }).click()
  await expect.poll(async () => featured(await readDb(page))[0].title).toBe('Vis public')
})

test('preview as public / instructor / company hides private work', async ({ page }) => {
  await openStudio(page, SETUP)
  const preview = page.locator('section').filter({ has: page.getByRole('group', { name: 'preview-as' }) }).last()
  const shows = async (yes: string[], no: string[]) => {
    for (const t of yes) await expect(preview.getByText(t, { exact: true })).toBeVisible()
    for (const t of no) await expect(preview.getByText(t, { exact: true })).toHaveCount(0)
  }
  await shows(['Vis public'], ['Vis companies', 'Vis instructor', 'Vis secret'])
  await preview.getByRole('button', { name: 'Instructor' }).click()
  await shows(['Vis public', 'Vis companies', 'Vis instructor'], ['Vis secret'])
  await preview.getByRole('button', { name: 'Company' }).click()
  await shows(['Vis public', 'Vis companies'], ['Vis instructor', 'Vis secret'])
})

test('private projects never reach instructor or company screens', async ({ page }) => {
  await open(page, 'instructor', '/app/assessment?tab=portfolio', {}, SETUP)
  await page.getByPlaceholder('Search students…').fill('Napat')
  await page.getByRole('button', { name: /นภัสสร|Napat/ }).first().click()
  await expect(page.locator('#main')).toContainText('Vis instructor')
  await expect(page.locator('#main')).not.toContainText('Vis secret')
  await open(page, 'company', '/app/talent/s01', {}, 'db.users.find(u => u.id === "s01").companyDiscovery = true')
  await expect(page.locator('#main')).toContainText('Vis companies')
  await expect(page.locator('#main')).not.toContainText('Vis instructor')
  await expect(page.locator('#main')).not.toContainText('Vis secret')
})

test('completeness recalculates when project metadata changes', async ({ page }) => {
  const base = SETUP + `; ps.forEach(p => Object.assign(p, { title: p.title, desc: '', categories: [], tech: [], role: '', contribution: '', screenshot: '', github: '', website: '', deploymentId: '', confirmedSkillIds: [] }))`
  await openStudio(page, base)
  const ring = page.getByRole('img', { name: /completeness/ })
  const before = await ring.getAttribute('aria-label')
  await openStudio(page, `db.projects.filter(p => p.studentId === 's01').forEach(p => Object.assign(p, { desc: 'x'.repeat(40), tech: ['React'], categories: ['Web'] }))`)
  await expect(ring).not.toHaveAttribute('aria-label', before!)
})

test('skill galaxy search, category filter, node selection, drawer, timeline and project link', async ({ page }) => {
  const errors = watchErrors(page)
  await open(page, 'student', '/app/skills')
  const map = page.getByRole('img', { name: 'Skill Galaxy map' })
  const nodes = map.getByRole('button')
  const total = await nodes.count()
  expect(total).toBeGreaterThan(3)
  const name = (await nodes.first().getAttribute('aria-label'))!.split(':')[0]
  await page.getByPlaceholder('Search the map…').fill(name)
  await expect.poll(() => nodes.count()).toBeLessThan(total)
  await page.getByPlaceholder('Search the map…').fill('')
  await page.getByRole('group', { name: 'category filter' }).getByRole('button').nth(1).click()
  await expect.poll(() => nodes.count()).toBeLessThan(total)
  await page.getByRole('group', { name: 'category filter' }).getByRole('button', { name: 'All' }).click()

  // pick a skill with two or more pieces of project evidence so the timeline and links exist
  const db = await readDb(page)
  const rich = db.studentSkills.find((s: any) => s.studentId === 's01' && s.evidences.filter((e: any) => e.confirmed).length > 1 && s.evidences.some((e: any) => e.projectId))
  const skill = db.skills.find((k: any) => k.id === rich.skillId)
  await map.getByRole('button', { name: new RegExp('^' + skill.name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + ':') }).press('Enter')
  const drawer = page.getByRole('dialog')
  await expect(drawer).toContainText('Evidence')
  await expect(drawer).toContainText('Evidence timeline')
  await drawer.getByRole('heading', { name: 'Related projects' }).locator('xpath=following-sibling::div[1]').getByRole('link').first().click()
  await expect(page).toHaveURL(/#\/app\/portfolio\?q=/)
  expect(errors).toEqual([])
})

test('instructor verification updates the student skill passport', async ({ page }) => {
  await open(page, 'instructor', '/app/assessment?tab=verify')
  const before = await readDb(page)
  const req = before.verifyRequests.find((v: any) => v.status === 'pending' && v.instructorId === 'i01')
  const count = (db: any) => db.studentSkills.find((s: any) => s.studentId === req.studentId && s.skillId === req.skillId).evidences.filter((e: any) => e.type === 'verified').length
  await page.getByLabel('note').fill('Checked in e2e')
  await page.getByRole('button', { name: 'Verify', exact: true }).click()
  const after = await readDb(page)
  expect(after.verifyRequests.find((v: any) => v.id === req.id).status).toBe('verified')
  expect(count(after)).toBe(count(before) + 1)
  const skill = after.skills.find((k: any) => k.id === req.skillId)
  await open(page, 'student', '/app/skills?q=' + encodeURIComponent(skill.name))
  await page.getByRole('img', { name: 'Skill Galaxy map' }).getByRole('button', { name: new RegExp('^' + skill.name + ':') }).press('Enter')
  await expect(page.getByRole('dialog')).toContainText('Checked in e2e')
})
