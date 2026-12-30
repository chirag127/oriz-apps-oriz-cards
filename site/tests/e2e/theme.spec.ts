import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    themeWrites: number;
    themeEvents: unknown[];
  }
}

test.describe('theme preferences', () => {
  test.use({ colorScheme: 'dark' });

  for (const initial of ['unset', 'invalid', 'blocked'] as const) {
    test(`${initial} preference starts light on a dark system without seeding storage`, async ({ page }) => {
      await page.addInitScript((scenario) => {
        const get = Storage.prototype.getItem;
        const set = Storage.prototype.setItem;
        if (scenario === 'invalid') set.call(localStorage, 'theme', 'invalid');
        window.themeWrites = 0;
        Storage.prototype.getItem = function (key) {
          if (key === 'theme' && scenario === 'blocked') throw new DOMException('Blocked', 'SecurityError');
          return get.call(this, key);
        };
        Storage.prototype.setItem = function (key, value) {
          if (key === 'theme') {
            window.themeWrites++;
            if (scenario === 'blocked') throw new DOMException('Blocked', 'SecurityError');
          }
          return set.call(this, key, value);
        };
      }, initial);
      await page.goto('/cards/');
      await expect(page.locator('[data-theme-choice="light"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
      expect(await page.evaluate(() => window.themeWrites)).toBe(0);
      if (initial !== 'blocked') {
        expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(initial === 'invalid' ? 'invalid' : null);
      }
    });
  }

  test('choices persist, notify and survive reload; system tracks OS changes', async ({ page }) => {
    await page.addInitScript(() => {
      window.themeEvents = [];
      document.addEventListener('oriz-theme-change', (event) => {
        window.themeEvents.push((event as CustomEvent).detail);
      });
    });
    await page.goto('/cards/');
    for (const choice of ['dark', 'light', 'system'] as const) {
      await page.getByLabel('Theme', { exact: true }).first().click();
      await page.locator(`[data-theme-choice="${choice}"]`).click();
      await expect.poll(() => page.evaluate(() => localStorage.getItem('theme'))).toBe(choice);
      expect(await page.evaluate(() => window.themeEvents.at(-1))).toBe(choice);
      await page.reload();
      await expect(page.locator(`[data-theme-choice="${choice}"]`)).toHaveAttribute('aria-pressed', 'true');
      if (choice === 'light') await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
      else await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    }
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('system');
  });
});
