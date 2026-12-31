import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';

const PUBLIC_ROUTES = [
  '/',
  '/about',
  '/courses',
  '/materials',
  '/contact',
  '/login',
  '/legal/privacy',
  '/legal/terms',
  '/legal/refunds',
  '/legal/delivery',
];

function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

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
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      if (
        res.status() >= 400 &&
        !url.includes('/api/auth/login') &&
        !url.includes('/api/enquiries')
      ) {
        failedRequests.push(`${res.status()} ${url}`);
      }
    }
  });

  return { consoleErrors, pageErrors, failedRequests };
}

test.describe('Public routes health, assets, headers & layout', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`loads ${route} cleanly without errors`, async ({ page }) => {
      const { consoleErrors, pageErrors, failedRequests } = attachErrorCollectors(page);

      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response, `Response for ${route}`).not.toBeNull();
      expect(response?.status(), `HTTP status for ${route}`).toBe(200);

      // Verify security headers from middleware
      const headers = response?.headers() ?? {};
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['x-frame-options']).toBe('SAMEORIGIN');
      expect(headers['referrer-policy']).toBeTruthy();

      // Verify page has meaningful content
      const bodyText = await page.locator('body').innerText();
      expect(bodyText.trim().length).toBeGreaterThan(20);

      // Verify all visible images loaded
      const brokenImages = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        return imgs
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => img.getAttribute('src') || '<no src>');
      });
      expect(brokenImages, `Broken images on ${route}`).toEqual([]);

      // Check for horizontal overflow on desktop
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(hasOverflow, `Horizontal overflow on desktop for ${route}`).toBe(false);

      expect(pageErrors, `Uncaught page errors on ${route}`).toEqual([]);
      expect(failedRequests, `Failed same-origin requests on ${route}`).toEqual([]);
      expect(consoleErrors, `Console errors on ${route}`).toEqual([]);
    });
  }
});

test.describe('Navigation, Theme Toggle & Mobile Menu', () => {
  test('desktop header links navigate properly and theme toggle works', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);
    await page.goto('/', { waitUntil: 'networkidle' });

    // Theme toggle light -> dark -> light
    const themeBtn = page.getByRole('button', { name: /switch to (dark|light) mode/i });
    await expect(themeBtn).toBeVisible();
    const initialDark = await page.evaluate(() =>
      document.documentElement.classList.contains('dark'),
    );
    await themeBtn.click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(!initialDark);
    await themeBtn.click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(initialDark);

    // Click main nav links
    const mainNav = page.getByRole('navigation', { name: 'Main navigation' });
    for (const [label, expectedPath] of [
      ['Programs', '/courses'],
      ['E-Materials', '/materials'],
      ['About', '/about'],
      ['Contact', '/contact'],
    ] as const) {
      await mainNav.getByRole('link', { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`${expectedPath}$`));
    }

    // Header CTA buttons
    await page.getByRole('banner').getByRole('link', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('banner').getByRole('link', { name: 'Enquire Now' }).click();
    await expect(page).toHaveURL(/\/contact$/);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('mobile menu opens, closes, and navigates at 390x844', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/', { waitUntil: 'networkidle' });

    // Check no horizontal overflow on mobile
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(hasOverflow, 'Horizontal overflow on mobile home').toBe(false);

    const openBtn = page.getByRole('button', { name: 'Open menu' });
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();

    await mobileNav.getByRole('link', { name: 'Programs' }).click();
    await expect(page).toHaveURL(/\/courses$/);
    await expect(mobileNav).toBeHidden();

    // Open and close menu button toggle
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(mobileNav).toBeVisible();
    await page.getByRole('button', { name: 'Close menu' }).click();
    await expect(mobileNav).toBeHidden();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('all footer internal links resolve and external links are valid', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const footer = page.locator('footer');
    const hrefs = await footer
      .locator('a[href]')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href') || ''));

    expect(hrefs.length).toBeGreaterThan(5);
    const internalPaths = Array.from(
      new Set(hrefs.filter((h) => h.startsWith('/') && !h.startsWith('//'))),
    );
    for (const p of internalPaths) {
      const res = await page.request.get(p);
      expect(res.status(), `Footer link ${p}`).toBe(200);
    }

    for (const h of hrefs) {
      expect(
        h.startsWith('/') ||
          h.startsWith('tel:') ||
          h.startsWith('mailto:') ||
          h.startsWith('https://wa.me/'),
        `Unexpected footer href: ${h}`,
      ).toBe(true);
    }
  });
});

test.describe('Courses Catalog interactive filters', () => {
  test('board buttons, grade dropdown, subject dropdown, and reset button work', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);
    await page.goto('/courses', { waitUntil: 'networkidle' });

    const countText = page.getByText(/Showing \d+ of \d+ programs/);
    await expect(countText).toBeVisible();
    const initialText = await countText.innerText();
    const totalMatch = initialText.match(/of (\d+) programs/);
    const total = Number(totalMatch?.[1] ?? '0');
    expect(total).toBeGreaterThan(0);

    // Click CBSE filter
    await page.getByRole('button', { name: 'CBSE', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();

    // Click MATRIC filter
    await page.getByRole('button', { name: 'MATRIC', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();

    // Filter by Standard
    await page.locator('#course-grade-filter').selectOption('10');
    await expect(countText).toBeVisible();

    // Reset button restores full catalog
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(countText).toHaveText(`Showing ${total} of ${total} programs`);
    await expect(page.getByRole('button', { name: 'Reset' })).toBeHidden();

    // Test subject dropdown
    const subjectSelect = page.locator('#course-subject-filter');
    const optionCount = await subjectSelect.locator('option').count();
    if (optionCount > 1) {
      const firstSubject = await subjectSelect.locator('option').nth(1).getAttribute('value');
      if (firstSubject) {
        await subjectSelect.selectOption(firstSubject);
        await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();
        await page.getByRole('button', { name: 'Reset' }).click();
      }
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});

test.describe('Contact Enquiry Form & Login Form validation', () => {
  test('enquiry form validates empty/invalid input and handles submission gracefully', async ({
    page,
  }) => {
    const { pageErrors } = attachErrorCollectors(page);
    await page.goto('/contact', { waitUntil: 'networkidle' });

    // Submit empty form -> should show role=alert summary
    await page.getByRole('button', { name: 'Submit Enquiry' }).click();
    const alert = page.locator('form [role="alert"]');
    await expect(alert).toBeVisible();

    // Fill valid values and submit
    await page.locator('#enquiry-name').fill('Playwright Test Student');
    await page.locator('#enquiry-phone').fill('+91 9876543210');
    await page.locator('#enquiry-grade').selectOption('10th');
    await page.locator('#enquiry-board').selectOption('CBSE');
    await page
      .locator('#enquiry-message')
      .fill('Testing enquiry submission via automated Playwright suite.');

    // Intercept API call so we do not pollute production D1 if connected
    await page.route('**/api/enquiries', async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    });

    await page.getByRole('button', { name: 'Submit Enquiry' }).click();
    await expect(page.getByText('Enquiry Received')).toBeVisible();

    // Reset via "Send another enquiry"
    await page.getByRole('button', { name: 'Send another enquiry' }).click();
    await expect(page.getByRole('button', { name: 'Submit Enquiry' })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('login form validates fields, toggles password visibility, and shows invalid login alert', async ({
    page,
  }) => {
    const { pageErrors } = attachErrorCollectors(page);
    await page.goto('/login', { waitUntil: 'networkidle' });

    // Empty submit shows validation alert
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.locator('form [role="alert"]')).toBeVisible();

    // Password show/hide toggle
    const pwdInput = page.locator('#login-password');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'password');

    // Invalid credentials show error banner cleanly
    await page.locator('#login-username').fill('nonexistent.user');
    await pwdInput.fill('wrong-password-123');

    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Invalid username or password.' }),
      });
    });

    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.locator('form [role="alert"]')).toContainText('Invalid username or password');

    // Forgot password WhatsApp link is present and valid
    const forgotLink = page.getByRole('link', { name: /forgot password/i });
    await expect(forgotLink).toHaveAttribute('href', /^https:\/\/wa\.me\//);

    expect(pageErrors).toEqual([]);
  });
});
