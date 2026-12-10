import { expect, type Page } from '@playwright/test'

export type Role = 'student' | 'instructor' | 'company' | 'admin'
const IDS: Record<Role, string> = { student: 's01', instructor: 'i01', company: 'c01', admin: 'a01' }

/** Collect console errors and uncaught exceptions; assert with expect(errors).toEqual([]) */
export function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('console', m => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(`${m.text()} ${m.location().url}`) })
  page.on('pageerror', e => errors.push(e.message))
  return errors
}

export async function readDb(page: Page) {
  await page.waitForTimeout(100)
  // pagehide flushes the store's debounced write, so the read never depends on timer scheduling
  return page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('campuscloud.v1')!) })
}

/** Seed demo data on first visit, switch role/language, then open a route */
export async function open(page: Page, role: Role, route = '/app', session: Record<string, unknown> = {}, mutate?: string) {
  // seed on first visit, then edit storage from a static same-origin file so no running app can overwrite it
  await page.goto('/favicon.svg')
  if (!(await page.evaluate(() => !!localStorage.getItem('campuscloud.v1')))) {
    await page.goto('/')
    await page.waitForFunction(() => !!localStorage.getItem('campuscloud.v1'))
    await page.goto('/favicon.svg')
  }
  await page.evaluate(({ role, userId, session, mutate }) => {
    const db = JSON.parse(localStorage.getItem('campuscloud.v1')!)
    Object.assign(db.session, { role, userId, lang: 'en' }, session)
    if (mutate) new Function('db', mutate)(db)
    localStorage.setItem('campuscloud.v1', JSON.stringify(db))
  }, { role, userId: IDS[role], session, mutate })
  await page.goto('/#' + route)
  await expect(page.locator('#main h1').first()).toBeVisible()
}
