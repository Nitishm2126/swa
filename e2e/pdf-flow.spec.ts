import { expect, test } from '@playwright/test';

const TEST_PASSWORD = 'TestPassword123!';

/** Minimal valid PDF-1.4 bytes for upload testing */
const MINIMAL_PDF = Buffer.from(
  `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >> endobj
4 0 obj << /Length 44 >> stream
BT /F1 24 Tf 72 720 Td (E2E Test PDF) Tj ET
endstream endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000202 00000 n 
trailer << /Size 5 /Root 1 0 R >>
startxref
295
%%EOF`,
  'utf8',
);

test('Admin creates material, uploads PDF, grants access to Student, and checks Library', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const uniqueSlug = `e2e-pdf-test-${Date.now()}`;
  const title = `E2E PDF Test ${Date.now()}`;

  // 1. Login as ADMIN
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.locator('#login-username').fill('e2e.admin');
  await page.locator('#login-password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/admin$/);

  // 2. Navigate to /admin/materials
  await page.goto('/admin/materials', { waitUntil: 'networkidle' });

  // 3. Create material via UI form
  await page.getByPlaceholder(/Title \(e\.g\./i).fill(title);
  await page.getByPlaceholder('slug-name').fill(uniqueSlug);
  await page.getByRole('button', { name: 'Publish Material' }).click();
  await expect(page.getByText(`Published material "${title}".`)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('cell', { name: title })).toBeVisible();

  // 4. Upload real minimal PDF via UI file input on the newly created row
  const row = page.locator('tr', { hasText: title });
  const uploadResponsePromise = page.waitForResponse(
    (res) => res.url().includes('/upload') && res.request().method() === 'POST',
  );
  await row.locator('input[type="file"][accept="application/pdf"]').setInputFiles({
    name: 'sample.pdf',
    mimeType: 'application/pdf',
    buffer: MINIMAL_PDF,
  });
  const uploadRes = await uploadResponsePromise;
  const uploadStatus = uploadRes.status();
  const uploadBody = (await uploadRes.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    storageObjectKey?: string;
  };
  console.log('PDF Upload response:', uploadStatus, uploadBody);

  if (uploadStatus === 200) {
    await expect(page.getByText(/Uploaded PDF securely/i)).toBeVisible();
  } else {
    // Expect graceful 503 storage-not-configured message in UI (never a crash/white screen)
    expect(uploadStatus).toBe(503);
    await expect(page.getByText(/storage is not configured/i)).toBeVisible();
  }

  // 5. Grant time-limited access to e2e.student
  await page.getByPlaceholder(/Account username/i).fill('e2e.student');
  const materialSelect = page.locator('form', { hasText: 'Grant Access' }).locator('select');
  await materialSelect.selectOption({ label: `${title} (₹149)` });
  await page.getByRole('button', { name: 'Grant Time-Limited Access' }).click();
  await expect(page.getByText(/Granted \d+-day access to @e2e\.student\./i)).toBeVisible({
    timeout: 10_000,
  });

  // 6. Test +30d button on the entitlement row
  const entRow = page.locator('tr', { hasText: title }).filter({ hasText: '@e2e.student' });
  await expect(entRow).toBeVisible();
  await entRow.getByRole('button', { name: '+30d' }).click();
  await expect(page.getByText(/Extended access by 30 days\./i)).toBeVisible();

  // 7. Sign out and sign in as STUDENT
  await page.getByRole('button', { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.waitForLoadState('networkidle');

  await page.locator('#login-username').fill('e2e.student');
  await expect(page.locator('#login-username')).toHaveValue('e2e.student');
  await page.locator('#login-password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/student$/);

  // 8. Check /library shows the entitled material
  await page.goto('/library', { waitUntil: 'networkidle' });
  const card = page.locator('article', { hasText: title });
  await expect(card).toBeVisible();

  if (uploadStatus === 200) {
    // Open watermarked PDF reader modal and verify PDF streams inline with no-store
    const viewPromise = page.waitForResponse(
      (res) => res.url().includes('/api/materials/') && res.url().includes('/view'),
    );
    await card.getByRole('button', { name: 'Open Reader' }).click();
    await expect(page.locator('iframe')).toBeVisible();
    const viewRes = await viewPromise;
    expect(viewRes.status()).toBe(200);
    expect(viewRes.headers()['content-type']).toContain('application/pdf');
    expect(viewRes.headers()['cache-control']).toContain('no-store');
    expect(viewRes.headers()['content-disposition']).toBe('inline');
    await page.getByRole('button', { name: 'Close reader' }).click();
  } else {
    await expect(card.getByText('PDF pending upload')).toBeVisible();
  }

  // 9. Check /student/materials renders cleanly
  await page.goto('/student/materials', { waitUntil: 'networkidle' });
  expect(pageErrors).toEqual([]);
});
