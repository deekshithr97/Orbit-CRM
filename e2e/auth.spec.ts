import { expect, test } from '@playwright/test';

const ADMIN = { email: 'admin@orbitcrm.dev', password: process.env.SEED_ADMIN_PASSWORD ?? '' };

test.describe('Authentication and access', () => {
  test('protected pages redirect to the login screen', async ({ page }) => {
    await page.goto('/contacts');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('rejects invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Work email').fill(ADMIN.email);
    await page.getByLabel('Password').fill('definitely-wrong');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  });

  test('signs in and shows live dashboard metrics', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Work email').fill(ADMIN.email);
    await page.getByLabel('Password').fill(ADMIN.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: /good (morning|afternoon|evening)/i })).toBeVisible();
    await expect(page.getByText('Total customers')).toBeVisible();
    await expect(page.getByText('Pipeline value')).toBeVisible();
  });

  test('signs out and returns to login', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Work email').fill(ADMIN.email);
    await page.getByLabel('Password').fill(ADMIN.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL('/');

    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
