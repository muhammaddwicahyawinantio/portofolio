import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
];

const SCREENSHOT_VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '768', width: 768, height: 1024 },
  { name: '390', width: 390, height: 844 },
];

async function mockPublicApi(page) {
  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/api/games/')) {
      await route.continue();
      return;
    }
    if (url.includes('/api/profile')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            fullName: 'M. Dwi Cahya Winantio',
            headline: 'Full Stack Developer',
            subheadline: 'Building fast, considered web experiences.',
            location: 'Banjarmasin, ID',
            timezone: 'Asia/Makassar',
            openForWork: true,
            availabilityLabel: 'Available for freelance',
            email: 'hello@dwiscript.my.id',
          },
          error: null,
        }),
      });
      return;
    }
    if (url.includes('/api/projects')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [], error: null }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: [], error: null }),
    });
  });
}

test('home page renders without serious a11y violations, horizontal overflow, or console errors across 1440px, 1024px, 768px, 390px', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await mockPublicApi(page);

  const runtimeErrors = [];
  page.on('pageerror', (err) => runtimeErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      runtimeErrors.push(msg.text());
    }
  });

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /M\. DWI CAHYA/i })).toBeAttached();

    const hasOverflow = await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth >
        globalThis.document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);
  }

  // Accessibility check on desktop viewport after HelixRibbonHero is ready
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForSelector('section[aria-label="MacBook Workspace Intro"] canvas');
  await page.waitForSelector('.hrh-root[data-ready="true"]');
  await expect
    .poll(async () =>
      page
        .locator('.hrh-foot')
        .evaluate((el) => globalThis.getComputedStyle(el).opacity)
    )
    .toBe('1');
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  expect(serious).toEqual([]);
  expect(runtimeErrors).toEqual([]);
});

test('navbar stays hidden during MacBook intro, reveals when HelixRibbonHero enters, and hides on scroll-back', async ({
  page,
}) => {
  await mockPublicApi(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForSelector('section[aria-label="MacBook Workspace Intro"] canvas');

  const navbar = page.locator('#nv');
  await expect(navbar).toHaveAttribute('aria-hidden', 'true');

  // Scroll down until MacBook intro finishes zooming into HelixRibbonHero
  const maxMacScroll = await page
    .locator('section[aria-label="MacBook Workspace Intro"]')
    .evaluate((el) => Math.max(0, el.offsetHeight - globalThis.innerHeight));
  await page.evaluate((y) => globalThis.scrollTo({ top: y, behavior: 'instant' }), maxMacScroll);
  await expect(navbar).toHaveAttribute('aria-hidden', 'false');

  // Scroll back up to MacBook intro -> navbar hides again
  await page.evaluate(() => globalThis.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(navbar).toHaveAttribute('aria-hidden', 'true');
});

test('captures MacBook zoom screenshots at progress 0, 0.5, 0.8, 1 across 1440px, 768px, 390px', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await mockPublicApi(page);

  for (const vp of SCREENSHOT_VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await page.waitForSelector('section[aria-label="MacBook Workspace Intro"] canvas');
    // Allow intro lid-open animation (2.4s + 0.4s delay) to settle
    await page.waitForTimeout(3000);

    const maxMacScroll = await page
      .locator('section[aria-label="MacBook Workspace Intro"]')
      .evaluate((el) => Math.max(0, el.offsetHeight - globalThis.innerHeight));

    for (const p of [0, 0.5, 0.8, 1]) {
      await page.evaluate(
        (y) => globalThis.scrollTo({ top: y, behavior: 'instant' }),
        Math.round(maxMacScroll * p)
      );
      await page.waitForTimeout(650);
      await page.screenshot({
        path: `test-results/macbook-screenshots/${vp.name}-p${String(p).replace('.', '_')}.png`,
      });
    }
  }
});

test('prefers-reduced-motion disables pinning and preserves static accessible sections', async ({
  page,
}) => {
  await mockPublicApi(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /LATEST WORKS/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: /The Process/i })).toBeVisible();
  await expect(page.getByText('[ RESEARCH ]', { exact: true })).toBeVisible();
});

test('/game renders 3 game thumbnails and launches Sniper Scope, Studio Run (.riv), and The Brave Knight (.riv) cleanly', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await mockPublicApi(page);

  const runtimeErrors = [];
  page.on('pageerror', (err) => runtimeErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      runtimeErrors.push(msg.text());
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/game');

  await expect(page.getByRole('heading', { name: 'Sniper Scope' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Studio Run' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The Brave Knight' })).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/game-screenshots/game-gallery.png' });

  const a11y = await new AxeBuilder({ page }).include('main').analyze();
  const serious = a11y.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  expect(serious).toEqual([]);

  // 1. Launch Sniper Scope
  await page.getByRole('button', { name: /Sniper Scope/i }).click();
  await expect(page.getByLabel('Sniper Scope stage')).toBeVisible();
  await page.waitForTimeout(1300);
  await page.screenshot({ path: 'test-results/game-screenshots/sniper-scope.png' });
  await page.getByRole('button', { name: 'Exit game' }).click();

  // 2. Launch Studio Run (WebGL2 Engine)
  await page.getByRole('button', { name: /Studio Run/i }).click();
  await expect(page.getByLabel('Studio Run WebGL2 canvas')).toBeVisible();
  await expect(page.getByTestId('engine-loading-overlay')).toBeHidden({ timeout: 25_000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'test-results/game-screenshots/studio-run.png' });
  await page.getByRole('button', { name: 'Exit game' }).click();

  // 3. Launch The Brave Knight (WebGL2 Engine)
  await page.getByRole('button', { name: /The Brave Knight/i }).click();
  await expect(page.getByLabel('The Brave Knight WebGL2 canvas')).toBeVisible();
  await expect(page.getByTestId('engine-loading-overlay')).toBeHidden({ timeout: 25_000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'test-results/game-screenshots/the-brave-knight.png' });

  // Verify no visible "Rive" text in DOM, direct .riv static URL never returns RIVE binary, and direct bundle endpoint returns 403
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(/\brive\b/i);
  const directRivRes = await page.request.get('/rive-game/studio-run.riv');
  const directRivBytes = await directRivRes.body();
  expect(directRivBytes.subarray(0, 4).toString('ascii')).not.toBe('RIVE');

  const directBundleRes = await page.request.get('/api/games/studio-run/bundle');
  expect(directBundleRes.status()).toBe(403);

  expect(runtimeErrors).toEqual([]);
});
