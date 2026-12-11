import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const ADMIN = { email: 'admin@orbitcrm.dev', password: process.env.SEED_ADMIN_PASSWORD ?? '' };

async function signIn(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Work email').fill(ADMIN.email);
  await page.getByLabel('Password').fill(ADMIN.password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL('/');
}

// Each test deletes only the records it created itself, via the API.
async function cleanupViaApi(page: Page, kind: 'contacts' | 'tasks' | 'deals', match: (row: Record<string, unknown>) => boolean, search?: string) {
  const csrf = await page.evaluate(() => {
    const m = document.cookie.match(/(?:^|; )orbit_csrf=([^;]*)/);
    return m ? decodeURIComponent(m[1]) : '';
  });
  const list = await page.request.get(`/api/v1/${kind}?pageSize=100${search ? `&search=${encodeURIComponent(search)}` : ''}`);
  if (!list.ok()) return;
  const payload = await list.json();
  const rows: Array<Record<string, unknown>> = payload.data ?? [];
  for (const row of rows.filter(match)) {
    await page.request.delete(`/api/v1/${kind}/${row.id}`, { headers: { 'x-csrf-token': csrf } });
  }
}

test.describe('Core CRM workflows', () => {
  test('creates a contact that persists after reload', async ({ page }) => {
    await signIn(page);
    const email = `e2e.${Date.now()}@test.dev`;

    await page.goto('/contacts');
    await page.getByRole('button', { name: 'New contact' }).first().click();
    await page.getByLabel('First name').fill('E2E');
    await page.getByLabel('Last name').fill('Tester');
    await page.locator('#field-email').fill(email);
    await page.getByLabel('Job title').fill('QA Engineer');
    await page.getByRole('button', { name: 'Create contact' }).click();

    await expect(page.locator('[data-sonner-toast]', { hasText: 'Contact created' })).toBeVisible();
    await page.getByPlaceholder('Search name, email, company…').fill(email);
    await expect(page.getByText(email)).toBeVisible();

    await page.reload();
    await page.getByPlaceholder('Search name, email, company…').fill(email);
    await expect(page.getByText(email)).toBeVisible();

    await cleanupViaApi(page, 'contacts', (r) => r.email === email);
  });

  test('creates a lead and converts it into a contact', async ({ page }) => {
    await signIn(page);
    const stamp = Date.now();
    const email = `lead.${stamp}@test.dev`;

    await page.goto('/leads');
    await page.getByRole('button', { name: 'New lead' }).first().click();
    await page.getByLabel('First name').fill('Playwright');
    await page.getByLabel('Last name').fill(`Lead ${stamp}`);
    await page.locator('#field-email').fill(email);
    await page.getByLabel('Company').fill('E2E Conversion Co');
    await page.getByLabel('Estimated value').fill('250000');
    await page.getByRole('button', { name: 'Create lead' }).click();
    await expect(page.locator('[data-sonner-toast]', { hasText: 'Lead created' })).toBeVisible();

    await page.getByPlaceholder('Search leads…').fill(email);
    await page.getByText('E2E Conversion Co').first().click();
    await page.getByRole('button', { name: 'Convert lead' }).click();
    await page.getByRole('button', { name: 'Convert lead' }).last().click();

    // Toast lives in a status region; page may also show the same text elsewhere.
    await expect(page.locator('[data-sonner-toast]', { hasText: 'Lead converted' })).toBeVisible();
    await expect(page).toHaveURL(/\/contacts\//);
    await expect(page.getByText(email).first()).toBeVisible();

    await cleanupViaApi(page, 'contacts', (r) => r.email === email);
  });

  test('moves a deal through the pipeline and keeps it after reload', async ({ page }) => {
    await signIn(page);
    await page.goto('/pipeline');
    await expect(page.getByText('Open pipeline')).toBeVisible();

    const title = `E2E drag deal ${Date.now()}`;
    const qualification = page.locator('div.rounded-xl', { hasText: 'Qualification' }).first();
    await qualification.getByRole('button', { name: 'Add deal' }).click();
    await page.getByLabel('Deal title').fill(title);
    await page.getByLabel('Value').fill('175000');
    await page.getByRole('button', { name: 'Create deal' }).click();
    await expect(page.locator('[data-sonner-toast]', { hasText: 'Deal created' })).toBeVisible();

    const card = page.locator(`[data-deal-card][data-title="${title}"]`);
    await expect(card).toBeVisible();
    // Native HTML5 drag in the page: one shared DataTransfer carries the
    // deal id from dragstart on the card to drop on the target column.
    // React sets dragId on dragstart; drop() reads it first and falls back
    // to the transfer data. Same sequence a real browser fires.
    await card.evaluate((cardEl) => {
      const column = document.querySelector('[data-stage="PROPOSAL"]');
      if (!column) throw new Error('PROPOSAL column not found');
      const dataTransfer = new DataTransfer();
      cardEl.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer }));
      column.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer }));
      column.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
      cardEl.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer }));
    });
    await expect(page.locator('[data-sonner-toast]', { hasText: 'Deal stage updated' })).toBeVisible();
    await page.reload();

    await expect(page.locator('[data-stage="PROPOSAL"]').getByText(title)).toBeVisible();
    await cleanupViaApi(page, 'deals', (r) => r.title === title, title);
  });

  test('completes a task created by this test', async ({ page }) => {
    await signIn(page);
    const title = `E2E task ${Date.now()}`;
    await page.goto('/tasks');
    await page.getByRole('button', { name: 'New task' }).first().click();
    await page.getByLabel('Title').fill(title);
    await page.getByRole('button', { name: 'Create task' }).click();
    await expect(page.locator('[data-sonner-toast]', { hasText: 'Task created' })).toBeVisible();

    await page.getByPlaceholder('Search tasks…').fill(title);
    const box = page.getByRole('checkbox', { name: `Mark ${title} complete` });
    await expect(box).toBeVisible();
    await box.click();
    await expect(page.locator('[data-sonner-toast]', { hasText: /Task completed|Task updated/ })).toBeVisible();

    await cleanupViaApi(page, 'tasks', (r) => r.title === title);
  });

  test('shows report data and exports CSV', async ({ page }) => {
    await signIn(page);
    await page.goto('/reports');
    await expect(page.getByRole('heading', { name: 'Sales performance', exact: true })).toBeVisible();
    await expect(page.getByText('Won revenue').first()).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /export csv/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('orbit-');
  });
});
