import { test, expect, type Page } from '@playwright/test'

/**
 * End-to-end tests for the LIVE, Neon-backed HR console.
 *
 * These exercise the real server flow (no demo/seed data):
 *   Super Admin  →  creates an HR login
 *   HR           →  signs in, registers an employee (with credentials)
 *   Employee     →  signs in, sees their home, is blocked from HR routes
 *
 * Requirements to run:
 *   - `DATABASE_URL` must be set so the dev `/api` bridge can reach Neon.
 *   - The super admin must be seeded. Defaults below match the app defaults
 *     (override with SUPERADMIN_USERNAME / SUPERADMIN_PASSWORD).
 *
 * Every run uses unique, timestamped usernames, so the tests are safe to
 * re-run and never collide with existing rows. They do NOT call any reset /
 * wipe endpoint, so they will not destroy real data.
 *
 * NOTE: these cannot run inside the offline build sandbox — there is no
 * database reachable there. Run them locally against a dev server that has a
 * valid `.env` (`npm run test:e2e`).
 */

const SUPER_USER =
  process.env.SUPERADMIN_USERNAME ?? 'codeorigin@1234raghuaadvik'
const SUPER_PASS = process.env.SUPERADMIN_PASSWORD ?? 'raghuaadvik'

// Shared, unique identities built once for the whole suite.
const stamp = Date.now()
const HR = {
  username: `e2e.hr.${stamp}`,
  name: `E2E HR ${stamp}`,
  password: 'hrpass123',
}
const EMP = {
  first: 'Testy',
  last: `E2E${stamp}`,
  email: `testy.${stamp}@codeorigin.ai`,
  username: `e2e.emp.${stamp}`,
  password: 'emppass123',
}
const EMP_NAME = `${EMP.first} ${EMP.last}`

async function superLogin(page: Page) {
  await page.goto('/admin')
  await page.getByPlaceholder('admin username').fill(SUPER_USER)
  await page.getByPlaceholder('password').fill(SUPER_PASS)
  await page.getByRole('button', { name: /enter console/i }).click()
  await expect(page.getByRole('heading', { name: 'HR accounts' })).toBeVisible()
}

async function login(page: Page, username: string, password: string) {
  await page.goto('/login')
  await page.getByPlaceholder('username or email').fill(username)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: /^sign in$/i }).click()
}

// The identities created in the first tests are reused by later ones, so the
// suite must run in order.
test.describe.serial('HR console — live flow', () => {
  test('unauthenticated user is redirected to the login screen', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /welcome back/i }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: /^sign in$/i })).toBeVisible()
  })

  test('super admin can sign in and create an HR login', async ({ page }) => {
    await superLogin(page)

    await page.getByPlaceholder('hr.anita').fill(HR.username)
    await page.getByPlaceholder('Anita (HR)').fill(HR.name)
    await page.getByPlaceholder('min 4 characters').fill(HR.password)
    await page.getByRole('button', { name: /create hr login/i }).click()

    await expect(page.getByText('HR account created.')).toBeVisible()
    await expect(page.getByText(HR.username)).toBeVisible()
  })

  test('HR can sign in and the dashboard renders', async ({ page }) => {
    await login(page, HR.username, HR.password)

    await expect(
      page.getByText(/what's happening across codeorigin\.ai/i),
    ).toBeVisible()
    await expect(page.getByText('On leave today')).toBeVisible()
    await expect(page.getByText('Headcount by department')).toBeVisible()
    await expect(page.getByText('Workforce status')).toBeVisible()
  })

  test('HR can register a new employee with login credentials', async ({
    page,
  }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Employees' }).click()
    await expect(page.getByRole('heading', { name: 'Employees' })).toBeVisible()

    await page
      .getByRole('button', { name: /register employee/i })
      .first()
      .click()

    const dialog = page.getByRole('dialog')
    await dialog.getByPlaceholder('Aarav').fill(EMP.first)
    await dialog.getByPlaceholder('Sharma').fill(EMP.last)
    await dialog.getByPlaceholder('name@codeorigin.ai').fill(EMP.email)
    await dialog.getByPlaceholder('+91 .....').fill('+91 90000 00000')
    await dialog.getByPlaceholder('Backend Engineer').fill('QA Engineer')
    await dialog.getByPlaceholder('Bengaluru, IN').fill('Remote, IN')
    await dialog.getByPlaceholder('defaults to work email').fill(EMP.username)
    await dialog.getByPlaceholder('min 6 characters').fill(EMP.password)

    await dialog.getByRole('button', { name: /^register employee$/i }).click()

    // the new card appears in the directory
    await expect(page.getByText(EMP_NAME)).toBeVisible()
  })

  test('HR can mark leave and it shows in the records', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Leaves' }).click()
    await expect(
      page.getByRole('heading', { name: 'Leave management' }),
    ).toBeVisible()

    // the leave calendar is present on the page
    await expect(page.getByText('Leave calendar')).toBeVisible()

    await page.getByRole('button', { name: 'Mark leave' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Mark leave' }).click()
    await expect(page.getByText(/leave marked for/i)).toBeVisible()
  })

  test('HR can post an announcement', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Announcements' }).click()

    const title = `E2E notice ${stamp}`
    await page.getByPlaceholder('e.g. Office closed on Monday').fill(title)
    await page
      .getByPlaceholder('Write the details…')
      .fill('Posted by the e2e suite.')
    await page.getByRole('button', { name: /post announcement/i }).click()

    await expect(page.getByText(title)).toBeVisible()
  })

  test('HR can sign out', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByTitle('Sign out').click()
    await expect(
      page.getByRole('heading', { name: /welcome back/i }),
    ).toBeVisible()
  })

  test('the registered employee can sign in and lands on their home', async ({
    page,
  }) => {
    await login(page, EMP.username, EMP.password)

    // employee home shows the who's-out panel + announcements
    await expect(page.getByText('Out of office today')).toBeVisible()

    // employees have no access to the HR directory nav
    await expect(page.getByRole('link', { name: 'Employees' })).toHaveCount(0)
  })

  test('employees are blocked from HR-only routes', async ({ page }) => {
    await login(page, EMP.username, EMP.password)

    await page.goto('/employees')
    await expect(page).toHaveURL(/\/home$/)

    await page.goto('/leaves')
    await expect(page).toHaveURL(/\/home$/)
  })

  test('the employee can reach their own time-off page', async ({ page }) => {
    await login(page, EMP.username, EMP.password)

    await page.getByRole('link', { name: 'Time off' }).click()
    await expect(page.getByRole('heading', { name: 'Time off' })).toBeVisible()
    await expect(page.getByText('Out of office today')).toBeVisible()
    // the monthly leave calendar is present for employees too
    await expect(page.getByText('Leave calendar')).toBeVisible()
  })

  test('wrong credentials show an inline error', async ({ page }) => {
    await login(page, HR.username, 'definitely-wrong')
    await expect(
      page.getByText(/invalid|incorrect|failed|wrong/i),
    ).toBeVisible()
    // still on the login screen
    await expect(
      page.getByRole('heading', { name: /welcome back/i }),
    ).toBeVisible()
  })
})

// AI HR Intelligence — reuses the HR + employee created in the serial block
// above. The daily summary and search work from the live DB even if no AI key
// is configured (search falls back to a deterministic parser; the AI narrative
// simply shows an "unavailable" note). Needs DATABASE_URL to run.
test.describe.serial('AI HR Intelligence', () => {
  test('HR can open the Intelligence page and see the daily summary', async ({
    page,
  }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'AI Intelligence' }).click()
    await expect(
      page.getByRole('heading', { name: 'AI HR Intelligence' }),
    ).toBeVisible()
    await expect(page.getByText('Daily HR summary')).toBeVisible()
    await expect(page.getByText('Active employees')).toBeVisible()
  })

  test('HR can run a natural-language employee search', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'AI Intelligence' }).click()

    await page
      .getByPlaceholder(/show all employees in AI Research/i)
      .fill('Show all employees in Engineering')
    await page.getByRole('button', { name: /^search$/i }).click()

    // the employee registered earlier defaults to the Engineering department
    await expect(page.getByText(/result/i)).toBeVisible()
    await expect(page.getByText(EMP_NAME)).toBeVisible()
    // the applied filter is surfaced as a chip
    await expect(page.getByText(/department: Engineering/i)).toBeVisible()
  })

  test('HR sees the pending-leave insights and monthly report sections', async ({
    page,
  }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'AI Intelligence' }).click()
    await expect(page.getByText('Pending leave insights')).toBeVisible()
    await expect(page.getByText('Monthly HR report')).toBeVisible()
    // the report distinguishes calculated stats from the AI summary
    await expect(
      page.getByText(/calculated directly from the database/i),
    ).toBeVisible()
  })

  test('employees cannot reach the HR Intelligence page', async ({ page }) => {
    await login(page, EMP.username, EMP.password)
    // no nav entry for employees
    await expect(
      page.getByRole('link', { name: 'AI Intelligence' }),
    ).toHaveCount(0)
    // and the route is not available to them
    await page.goto('/intelligence')
    await expect(page).toHaveURL(/\/home$/)
  })
})

// Engagement features — reuses the HR + employee created in the first serial
// block. These need DATABASE_URL (no AI key required). Recognition and feedback
// write real rows (timestamped), so they are safe to re-run.
test.describe.serial('Engagement & employee self-service', () => {
  test('HR can open Engagement and see all sections', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Engagement' }).click()
    await expect(
      page.getByRole('heading', { name: 'Employee Engagement' }),
    ).toBeVisible()
    await expect(page.getByText('Upcoming celebrations')).toBeVisible()
    await expect(
      page.getByText('Probation & internship tracking'),
    ).toBeVisible()
    await expect(page.getByText('Recognition & appreciation')).toBeVisible()
    await expect(page.getByText('HR tasks & reminders')).toBeVisible()
    await expect(page.getByText('Feedback & suggestions')).toBeVisible()
  })

  test('HR can create a reminder task', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Engagement' }).click()
    await page.getByRole('button', { name: /new task/i }).click()
    const title = `Verify documents ${stamp}`
    await page.getByPlaceholder(/Task title/i).fill(title)
    await page.getByRole('button', { name: /add task/i }).click()
    await expect(page.getByText(title)).toBeVisible()
  })

  test('HR can recognize the registered employee', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Engagement' }).click()
    await page.getByRole('combobox').first().selectOption({ label: EMP_NAME })
    await page
      .getByPlaceholder(/Why are you recognizing/i)
      .fill('Great work on the QA suite')
    await page.getByRole('button', { name: /recognize/i }).click()
    await expect(page.getByText('Great work on the QA suite')).toBeVisible()
  })

  test('employee can submit feedback and update their birthday', async ({
    page,
  }) => {
    await login(page, EMP.username, EMP.password)

    // employee home shows the new widgets
    await expect(page.getByText('Your celebrations')).toBeVisible()
    await expect(page.getByText('My recognition')).toBeVisible()

    // submit feedback
    await page
      .getByPlaceholder(/What would you like to share/i)
      .fill('Can we have standing desks?')
    await page.getByRole('button', { name: /send feedback/i }).click()
    await expect(page.getByText(/your feedback was sent/i)).toBeVisible()

    // update birthday on the profile
    await page.getByRole('link', { name: 'My Profile' }).click()
    await page.getByRole('button', { name: /edit my info/i }).click()
    await page.locator('input[type="date"]').fill('1998-05-20')
    await page.getByRole('button', { name: /save changes/i }).click()
    await expect(page.getByText(/profile updated/i)).toBeVisible()
  })

  test('the recognized employee sees it on their home', async ({ page }) => {
    await login(page, EMP.username, EMP.password)
    await expect(page.getByText('Great work on the QA suite')).toBeVisible()
  })

  test('employees cannot reach the Engagement dashboard', async ({ page }) => {
    await login(page, EMP.username, EMP.password)
    await expect(page.getByRole('link', { name: 'Engagement' })).toHaveCount(0)
    await page.goto('/engagement')
    await expect(page).toHaveURL(/\/home$/)
  })
})

// Login visual: the sunset office background is served and applied. Needs only
// the dev server (no DB) since /login renders without a backend call.
test.describe('Login appearance', () => {
  test('the login page uses the sunset background image', async ({ page }) => {
    await page.goto('/login')
    // the asset is served
    const resp = await page.request.get('/login-bg.png')
    expect(resp.ok()).toBeTruthy()
    // and it is applied as a background somewhere on the page
    const applied = await page.evaluate(() =>
      [...document.querySelectorAll('*')].some((el) =>
        getComputedStyle(el).backgroundImage.includes('login-bg.png'),
      ),
    )
    expect(applied).toBe(true)
  })
})

// Module 1 — Leave balance & holidays. Reuses the HR + employee created in the
// first serial block. Needs DATABASE_URL (no AI key required).
test.describe.serial('Leave balance & holidays', () => {
  const holidayName = `E2E Holiday ${stamp}`

  test('HR can add a company holiday on the Leaves page', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Leaves' }).click()
    await expect(page.getByText('Holiday calendar')).toBeVisible()
    await page.locator('input[type="date"]').first().fill('2027-01-15')
    await page.getByPlaceholder(/Holiday name/i).fill(holidayName)
    await page.getByRole('button', { name: /^add$/i }).click()
    await expect(page.getByText(holidayName)).toBeVisible()
  })

  test("HR can view an employee's monthly leave balance", async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Employees' }).click()
    await page.getByText(EMP_NAME).click()
    await expect(page.getByText('Leave balance')).toBeVisible()
    // monthly, role-based card shows Remaining / Used / Absent
    await expect(page.getByText('Remaining')).toBeVisible()
    await expect(page.getByText('Absent')).toBeVisible()
    await expect(page.getByText(/2 paid leave days/i)).toBeVisible() // employee = 2/mo
  })

  test('employee sees their monthly balance and upcoming holidays', async ({
    page,
  }) => {
    await login(page, EMP.username, EMP.password)
    await page.getByRole('link', { name: 'Time off' }).click()
    await expect(page.getByText('My leave balance')).toBeVisible()
    await expect(page.getByText(/no carry-forward/i)).toBeVisible()
    await expect(page.getByText('Holiday calendar')).toBeVisible()
    await expect(page.getByText(holidayName)).toBeVisible()
  })

  test('employee can file a half-day leave', async ({ page }) => {
    await login(page, EMP.username, EMP.password)
    await page.getByRole('link', { name: 'Time off' }).click()
    await page.getByRole('button', { name: 'Request leave' }).first().click()
    const dialog = page.getByRole('dialog')
    // single-day (default) exposes the Duration selector
    await dialog.getByRole('combobox').last().selectOption('first_half')
    await dialog.getByRole('button', { name: 'Request leave' }).click()
    await expect(page.getByText(/request submitted/i)).toBeVisible()
    // the record shows a half day
    await expect(page.getByText(/0\.5 day/i).first()).toBeVisible()
  })
})

// Module — Photos & Documents. These cover rendering + access control, which
// work from the DB without live Blob. The actual file upload/download must be
// verified on a Vercel deployment (Blob can't run in CI/local without a token).
test.describe.serial('Photos & documents', () => {
  test('employee sees their own Documents panel on My Profile', async ({
    page,
  }) => {
    await login(page, EMP.username, EMP.password)
    await page.getByRole('link', { name: 'My Profile' }).click()
    await expect(page.getByRole('heading', { name: 'Documents' })).toBeVisible()
    // employees have no upload control (HR-managed)
    await expect(page.getByRole('button', { name: /upload/i })).toHaveCount(0)
  })

  test('HR can manage documents on an employee page', async ({ page }) => {
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Employees' }).click()
    await page.getByText(EMP_NAME).click()
    await expect(page.getByRole('heading', { name: 'Documents' })).toBeVisible()
    await expect(page.getByRole('button', { name: /upload/i })).toBeVisible()
  })

  test('employees cannot read HR-only document lists via the API', async ({
    request,
    page,
  }) => {
    // sign in as employee to get a token from localStorage
    await login(page, EMP.username, EMP.password)
    const token = await page.evaluate(() =>
      localStorage.getItem('co.hr.token.v1'),
    )
    // asking for ANOTHER person's documents must not reveal them: the API
    // ignores personId for employees and only ever returns their own.
    const res = await request.get(
      '/api/hrms?resource=documents&personId=E-0000',
      { headers: { Authorization: `Bearer ${token}` } },
    )
    expect(res.ok()).toBeTruthy()
    const body = await res.json()
    expect(Array.isArray(body)).toBe(true)
    // none of the returned docs belong to someone else
    for (const d of body) expect(d.personId).not.toBe('E-0000')
  })
})

// Module — Notifications. Generated by real events; reuses the HR + employee
// from the first serial block. Needs DATABASE_URL.
test.describe.serial('Notifications', () => {
  test('HR is notified of a new leave request and employee of the decision', async ({
    page,
  }) => {
    // Employee files a leave request (generates an HR notification)
    await login(page, EMP.username, EMP.password)
    await page.getByRole('link', { name: 'Time off' }).click()
    await page.getByRole('button', { name: 'Request leave' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Request leave' }).click()
    await expect(page.getByText(/request submitted/i)).toBeVisible()

    // HR sees the "New leave request" notification and approves it
    await login(page, HR.username, HR.password)
    await page.getByRole('button', { name: 'Notifications' }).click()
    await expect(page.getByText('New leave request')).toBeVisible()
    // close the panel, approve the pending request
    await page.keyboard.press('Escape')
    await page.getByRole('link', { name: 'Leaves' }).click()
    await page
      .getByRole('button', { name: /approve/i })
      .first()
      .click()

    // Employee now has a "Leave approved" notification
    await login(page, EMP.username, EMP.password)
    await page.getByRole('button', { name: 'Notifications' }).click()
    await expect(page.getByText('Leave approved')).toBeVisible()
  })

  test('posting an announcement notifies employees', async ({ page }) => {
    const title = `Notif announce ${stamp}`
    await login(page, HR.username, HR.password)
    await page.getByRole('link', { name: 'Announcements' }).click()
    await page.getByPlaceholder('e.g. Office closed on Monday').fill(title)
    await page
      .getByPlaceholder('Write the details…')
      .fill('Body for notif test.')
    await page.getByRole('button', { name: /post announcement/i }).click()
    await expect(page.getByText(title)).toBeVisible()

    await login(page, EMP.username, EMP.password)
    await page.getByRole('button', { name: 'Notifications' }).click()
    await expect(page.getByText('New announcement')).toBeVisible()
  })
})
