import { expect, test } from '@playwright/test';

const PROTECTED_PAGES = [
  '/library',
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
  '/staff',
  '/staff/announcements',
  '/staff/attendance',
  '/staff/check-in',
  '/staff/marks',
  '/staff/progress',
  '/staff/quizzes',
  '/staff/verify',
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

const PROTECTED_APIS = [
  '/api/admin/students',
  '/api/admin/staff',
  '/api/admin/batches',
  '/api/admin/fees',
  '/api/admin/enquiries',
  '/api/admin/audit-logs',
  '/api/admin/settings',
  '/api/staff/sessions',
  '/api/staff/exams',
  '/api/staff/quizzes',
  '/api/student/quizzes',
  '/api/student/school-marks',
];

test.describe('Protected route guards & API security', () => {
  for (const route of PROTECTED_PAGES) {
    test(`redirects unauthenticated visitor on ${route} to /login without 500`, async ({
      page,
    }) => {
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status() ?? 0, `Status for ${route}`).toBeLessThan(500);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  for (const apiPath of PROTECTED_APIS) {
    test(`blocks unauthenticated GET ${apiPath} cleanly (401/403, not 500)`, async ({
      request,
    }) => {
      const res = await request.get(apiPath);
      expect([401, 403], `Expected 401/403 for ${apiPath}, got ${res.status()}`).toContain(
        res.status(),
      );
    });
  }

  test('health endpoint responds cleanly', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.status(), 'GET /api/health status').toBeLessThan(500);
  });

  test('unknown route returns 404 (not 500)', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist-swa-check');
    expect(res?.status()).toBe(404);
  });

  test('/change-password validates input and API rejects unauthenticated POST with 401', async ({
    page,
    request,
  }) => {
    const res = await request.post('/api/auth/change-password', {
      data: { newPassword: 'NewPassword123!', confirmPassword: 'NewPassword123!' },
    });
    expect(res.status()).toBe(401);

    await page.goto('/change-password', { waitUntil: 'networkidle' });
    await page.locator('#new-password').fill('short');
    await page.locator('#confirm-password').fill('different');
    await page.getByRole('button', { name: 'Save & Continue' }).click();
    await expect(page.locator('form [role="alert"]')).toBeVisible();
  });
});
