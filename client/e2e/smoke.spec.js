import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('home page renders without serious a11y violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /M\. DWI CAHYA WINANTIO/i })).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  expect(serious).toEqual([]);
});
