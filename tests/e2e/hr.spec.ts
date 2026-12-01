import { test, expect, type Page } from '@playwright/test'

// Each test runs in a fresh browser context, so localStorage starts clean
// and the seeded demo data loads every time.

async function loginAsHR(page: Page) {
  await page.goto('/login')
  // HR tab is selected by default with prefilled demo credentials
  await page.getByRole('button', { name: /sign in as hr/i }).click()
  await expect(
    page.getByText(/what's happening across codeorigin\.ai/i),
  ).toBeVisible()
}

test('unauthenticated user is redirected to login', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /sign in as hr/i })).toBeVisible()
})

test('HR can log in and the dashboard renders with stats', async ({ page }) => {
  await loginAsHR(page)
  await expect(page.getByText('Headcount by department')).toBeVisible()
  await expect(page.getByText('Workforce status')).toBeVisible()
  await expect(page.getByText('Recent registrations')).toBeVisible()
})

test('HR sees employee cards in the directory', async ({ page }) => {
  await loginAsHR(page)
  await page.getByRole('link', { name: 'Employees' }).click()
  await expect(page.getByRole('heading', { name: 'Employees' })).toBeVisible()
  await expect(page.getByText('Aarav Sharma')).toBeVisible()
  await expect(page.getByText('Meera Iyer')).toBeVisible()
})

test('HR can register a new employee with login credentials', async ({ page }) => {
  await loginAsHR(page)
  await page.getByRole('link', { name: 'Employees' }).click()
  await page.getByRole('button', { name: /register employee/i }).first().click()

  await page.getByPlaceholder('Aarav').fill('Testy')
  await page.getByPlaceholder('Sharma').fill('McTest')
  await page.getByPlaceholder('name@codeorigin.ai').fill('testy@codeorigin.ai')
  await page.getByPlaceholder('+91 .....').fill('+91 90000 00000')
  await page.getByPlaceholder('Backend Engineer').fill('QA Engineer')
  await page.getByPlaceholder('Bengaluru, IN').fill('Remote, IN')
  await page.getByPlaceholder('min 6 characters').fill('secret123')

  await page.getByRole('button', { name: /^register employee$/i }).click()

  await expect(page.getByText(/registered as E-/i)).toBeVisible()
  await expect(page.getByText('Testy McTest')).toBeVisible()
})

test('HR can view and reset a person login access', async ({ page }) => {
  await loginAsHR(page)
  await page.getByRole('link', { name: 'Employees' }).click()
  await page.getByText('Aarav Sharma').click()

  await expect(page.getByText('Login access')).toBeVisible()
  await page.getByRole('button', { name: /reset \/ edit/i }).click()
  await page.getByRole('button', { name: /save credentials/i }).click()
  // back to read-only view
  await expect(page.getByRole('button', { name: /reset \/ edit/i })).toBeVisible()
})

test('employee lands on their home and is blocked from HR routes', async ({
  page,
}) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Employee' }).click()
  await page.getByRole('button', { name: /sign in as employee/i }).click()

  // employee home shows the who's-out panel
  await expect(page.getByText('Out of office today')).toBeVisible()

  // employees have no access to the HR directory
  await expect(page.getByRole('link', { name: 'Employees' })).toHaveCount(0)
  await page.goto('/employees')
  await expect(page).toHaveURL(/\/home$/)

  // their own profile is reachable from the nav
  await page.getByRole('link', { name: 'My Profile' }).click()
  await expect(page.getByText('Aarav Sharma')).toBeVisible()
})

test('HR can sign out', async ({ page }) => {
  await loginAsHR(page)
  await page.getByTitle('Sign out').click()
  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible()
})

test('HR dashboard surfaces the on-leave-today stat', async ({ page }) => {
  await loginAsHR(page)
  await expect(page.getByText('On leave today')).toBeVisible()
})

test('HR can mark leave for an employee', async ({ page }) => {
  await loginAsHR(page)
  await page.getByRole('link', { name: 'Leaves' }).click()
  await expect(page.getByRole('heading', { name: 'Leave management' })).toBeVisible()

  // open the modal and submit (person + dates are prefilled)
  await page.getByRole('button', { name: 'Mark leave' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Mark leave' }).click()

  await expect(page.getByText(/leave marked for/i)).toBeVisible()
})

test('employee sees who is out today and can request leave', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Employee' }).click()
  await page.getByRole('button', { name: /sign in as employee/i }).click()

  await page.getByRole('link', { name: 'Time off' }).click()
  await expect(page.getByRole('heading', { name: 'Time off' })).toBeVisible()
  await expect(page.getByText('Out of office today')).toBeVisible()
  // seeded people on leave today
  await expect(page.getByText('Kabir Singh')).toBeVisible()

  await page.getByRole('button', { name: 'Request leave' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Request leave' }).click()

  await expect(page.getByText(/request submitted/i)).toBeVisible()
  await expect(page.getByText('pending')).toBeVisible()
})

test('employees cannot open the HR leaves page', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Employee' }).click()
  await page.getByRole('button', { name: /sign in as employee/i }).click()
  await page.goto('/leaves')
  await expect(page).toHaveURL(/\/home$/)
})

test('HR can post an announcement that employees see', async ({ page }) => {
  await loginAsHR(page)
  await page.getByRole('link', { name: 'Announcements' }).click()
  await page.getByPlaceholder('e.g. Office closed on Monday').fill('Diwali holiday')
  await page.getByPlaceholder('Write the details…').fill('Office closed for Diwali.')
  await page.getByRole('button', { name: /post announcement/i }).click()
  await expect(page.getByText('Diwali holiday')).toBeVisible()
})

test('employee home shows announcements', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Employee' }).click()
  await page.getByRole('button', { name: /sign in as employee/i }).click()
  await expect(page.getByText('Announcements')).toBeVisible()
  // seeded announcement
  await expect(page.getByText('Quarterly all-hands on Friday')).toBeVisible()
})

test('notification bell toggles a dropdown with alerts', async ({ page }) => {
  await loginAsHR(page)
  await page.getByRole('button', { name: 'Notifications' }).click()
  await expect(page.getByText('Notifications')).toBeVisible()
  // seeded pending leave request shows up for HR
  await expect(page.getByText('Leave request').first()).toBeVisible()
  // toggle closed
  await page.getByRole('button', { name: 'Notifications' }).click()
  await expect(page.getByText('Notifications')).toHaveCount(0)
})

test('Ask AI opens the assistant (prompts for a key when none set)', async ({
  page,
}) => {
  await loginAsHR(page)
  await page.getByRole('button', { name: /ask ai/i }).click()
  await expect(page.getByText('Connect AI')).toBeVisible()
})
