import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';

const TEST_PASSWORD = 'TestPassword123!';

const ADMIN_ROUTES = [
  '/admin',
  '/admin/academics',
  '/admin/announcements',
  '/admin/audit-logs',
  '/admin/batches',
  '/admin/enquiries',
  '/admin/fees',
  '/admin/materials',
  '/admin/progress',
  '/admin/sessions',
  '/admin/settings',
  '/admin/staff',
  '/admin/staff-qr',
  '/admin/students',
  '/admin/students/e2e-student-id',
];

const STAFF_ROUTES = [
  '/staff',
  '/staff/announcements',
  '/staff/attendance',
  '/staff/check-in',
  '/staff/marks',
  '/staff/progress',
  '/staff/quizzes',
  '/staff/verify',
];

const STUDENT_ROUTES = [
  '/student',
  '/student/announcements',
  '/student/attendance',
  '/student/fees',
  '/student/materials',
  '/student/quizzes',
  '/student/results',
  '/student/school-marks',
  '/student/timetable',
];

const BUYER_ROUTES = ['/library'];

function attachCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];

  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    const url = res.url();
    if (
      (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) &&
      res.status() >= 500
    ) {
      serverErrors.push(`${res.status()} ${url}`);
    }
  });

  return { consoleErrors, pageErrors, serverErrors };
}

async function loginAs(page: Page, username: string, expectedHome: string) {
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.locator('#login-username').fill(username);
  await page.locator('#login-password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(new RegExp(`${expectedHome}$`), { timeout: 15_000 });
}

/**
 * Clicks safe non-destructive, non-navigation, non-submit buttons inside main content
 * (e.g., tabs, filter pills, "New", "Add", "Cancel", "Close", "Refresh", "Show", "Toggle")
 * to verify no button throws an uncaught runtime error or triggers a 500 response.
 */
async function clickSafeButtons(page: Page, route: string) {
  const skipped =
    /sign out|delete|remove|void|refund|archive|logout|save|submit|create|update|import|upload|record|start camera|scan/i;
  const buttons = page.locator('main button:visible:not([disabled]):not([type="submit"])');
  const count = await buttons.count();

  for (let i = 0; i < count; i += 1) {
    const btn = buttons.nth(i);
    if (!(await btn.isVisible().catch(() => false))) continue;
    const label = (
      (await btn.innerText().catch(() => '')) ||
      (await btn.getAttribute('aria-label')) ||
      ''
    ).trim();
    if (!label || skipped.test(label)) continue;

    await btn.click({ timeout: 5_000 }).catch(() => {
      // Ignore if clicking an earlier button closed/replaced this element in DOM
    });
    await page.waitForTimeout(150);

    // If a modal opened with a Cancel/Close button, close it so subsequent buttons are clickable
    const closeBtn = page.getByRole('button', { name: /^(close|cancel)$/i }).first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click().catch(() => {});
      await page.waitForTimeout(100);
    }

    // Never leave the route unexpectedly
    if (!page.url().includes(route.split('?')[0] ?? route)) {
      await page.goto(route, { waitUntil: 'networkidle' });
    }
  }
}

async function auditRoleRoutes(
  page: Page,
  username: string,
  home: string,
  routes: string[],
  forbiddenRoutes: string[],
) {
  const { consoleErrors, pageErrors, serverErrors } = attachCollectors(page);
  await loginAs(page, username, home);

  // Theme toggle inside portal header
  const themeBtn = page.getByRole('button', { name: /switch to (dark|light) mode/i });
  await expect(themeBtn).toBeVisible();
  await themeBtn.click();
  await themeBtn.click();

  // Visit every single route and click every safe button
  for (const route of routes) {
    const res = await page.goto(route, { waitUntil: 'networkidle' });
    expect(res?.status() ?? 0, `Status for ${username} on ${route}`).toBeLessThan(400);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText.trim().length, `Non-empty body for ${username} on ${route}`).toBeGreaterThan(
      20,
    );

    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img'))
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.getAttribute('src') || '<no src>'),
    );
    expect(brokenImages, `Broken images for ${username} on ${route}`).toEqual([]);

    await clickSafeButtons(page, route);
  }

  // Verify role isolation (forbidden routes redirect back to role home)
  for (const forbidden of forbiddenRoutes) {
    const res = await page.goto(forbidden, { waitUntil: 'networkidle' });
    expect(res?.status() ?? 0, `No 500 on forbidden ${forbidden} for ${username}`).toBeLessThan(
      500,
    );
    await expect(page).toHaveURL(new RegExp(`${home}$`));
  }

  // Click Sign Out button and confirm redirect to /login
  await page.goto(home, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/login/);

  expect(serverErrors, `Server 5xx errors for ${username}`).toEqual([]);
  expect(pageErrors, `Uncaught page errors for ${username}`).toEqual([]);
  // Filter out headless-browser expected camera/permissions console errors if any
  const unexpectedConsole = consoleErrors.filter(
    (msg) => !/NotAllowedError|NotFoundError|camera|getUserMedia/i.test(msg),
  );
  expect(unexpectedConsole, `Console errors for ${username}`).toEqual([]);
}

test.describe('Authenticated Portal E2E — All Roles & Buttons', () => {
  test('ADMIN: logs in, visits all 15 pages, clicks safe buttons, and signs out', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await auditRoleRoutes(page, 'e2e.admin', '/admin', ADMIN_ROUTES, []);
  });

  test('STAFF: logs in, visits all 8 pages, clicks safe buttons, checks isolation, and signs out', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await auditRoleRoutes(page, 'e2e.staff', '/staff', STAFF_ROUTES, ['/admin', '/admin/settings']);
  });

  test('STUDENT: logs in, visits all 9 pages, clicks safe buttons, checks isolation, and signs out', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await auditRoleRoutes(page, 'e2e.student', '/student', STUDENT_ROUTES, ['/admin', '/staff']);
  });

  test('BUYER: logs in, visits /library, checks isolation, and signs out', async ({ page }) => {
    test.setTimeout(60_000);
    await auditRoleRoutes(page, 'e2e.buyer', '/library', BUYER_ROUTES, ['/admin', '/staff']);
  });

  test('Home & Materials remaining CTAs work cleanly', async ({ page }) => {
    const { consoleErrors, pageErrors, serverErrors } = attachCollectors(page);

    await page.goto('/', { waitUntil: 'networkidle' });
    // Verify all WhatsApp links on home page are valid wa.me links
    const homeWaLinks = await page
      .locator('a[href*="wa.me"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('href') || ''));
    expect(homeWaLinks.length).toBeGreaterThan(0);
    for (const h of homeWaLinks) {
      expect(h).toMatch(/^https:\/\/wa\.me\/\d+/);
    }

    // Click "Explore Programs" hero button
    await page.getByRole('link', { name: /explore programs/i }).click();
    await expect(page).toHaveURL(/\/courses$/);

    // Visit /materials and verify all WhatsApp buy buttons have valid hrefs
    await page.goto('/materials', { waitUntil: 'networkidle' });
    const matWaLinks = await page
      .locator('a[href*="wa.me"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('href') || ''));
    expect(matWaLinks.length).toBeGreaterThan(0);
    for (const h of matWaLinks) {
      expect(h).toMatch(/^https:\/\/wa\.me\/\d+/);
    }

    expect(serverErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
