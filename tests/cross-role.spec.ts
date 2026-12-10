import { expect, test } from '@playwright/test'
import { open, readDb } from './helpers'

test('company contact request → student consent → company sees the email', async ({ page }) => {
  await open(page, 'company', '/app/talent/s01', {}, 'db.contacts = []; db.users.find(u => u.id === "s01").companyDiscovery = true')
  await expect(page.locator('#main')).not.toContainText('@student.example.edu')
  await page.getByRole('button', { name: 'Request contact' }).click()
  await page.getByRole('dialog').getByLabel('Message').fill('We would like to talk about an internship.')
  await page.getByRole('dialog').getByRole('button', { name: 'Send' }).click()
  await expect.poll(async () => (await readDb(page)).contacts.length).toBe(1)
  await page.goto('/#/app?tab=requests')
  await expect(page.locator('#main')).toContainText('Contact details hidden')
  // the student accepts and consents
  await open(page, 'student', '/app/notifications', {}, 'Object.assign(db.contacts[0], { status: "accepted", shareContact: true })')
  await open(page, 'company', '/app?tab=requests')
  await expect(page.locator('#main')).toContainText('@student.example.edu')
})

test('instructor publishes an assignment and the student is notified', async ({ page }) => {
  await open(page, 'instructor', '/app/manage-assignments?new=1')
  await page.getByRole('dialog').getByLabel('Title').fill('E2E release assignment')
  await page.getByRole('dialog').getByRole('button', { name: 'Save & publish' }).click()
  await expect.poll(async () => (await readDb(page)).assignments.some((a: any) => a.title === 'E2E release assignment' && a.status === 'published')).toBe(true)
  const db = await readDb(page)
  const a = db.assignments.find((x: any) => x.title === 'E2E release assignment')
  const course = db.courses.find((c: any) => c.id === a.courseId)
  expect(db.notifications.filter((n: any) => n.body === a.title)).toHaveLength(course.studentIds.length)
})

test('saved candidates and student records views reflect stored data', async ({ page }) => {
  await open(page, 'company', '/app/talent', {}, 'db.saved.candidates = []')
  await page.getByRole('button', { name: 'Save candidate' }).first().click()
  await page.getByRole('tab', { name: /Saved candidates/ }).click()
  await expect(page.getByRole('button', { name: 'Remove from shortlist' })).toHaveCount(1)
  await open(page, 'admin', '/app/users')
  await page.getByRole('tab', { name: 'Student records' }).click()
  await page.locator('ul button').first().click()
  await expect(page.getByRole('dialog')).toContainText('Student ID')
})
