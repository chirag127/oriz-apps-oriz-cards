import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, type Request, test } from '@playwright/test';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const BASE = '/cards';

const TOOL_SLUGS = [
  'finder',
  'compare',
  'pick',
  'lounge',
  'rewards',
  'fee-waiver',
  'forex',
  'interest',
  'statement',
] as const;

const ROUTES = [
  `${BASE}/`,
  ...TOOL_SLUGS.map((s) => `${BASE}/${s}/`),
  `${BASE}/issuers/`,
  `${BASE}/issuers/hdfc-bank/`,
  `${BASE}/privacy/`,
] as const;

const TOOL_ROUTES = new Set<string>(TOOL_SLUGS.map((s) => `${BASE}/${s}/`));

async function expectNoSeriousViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const severe = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(severe.map((v) => `${v.impact} ${v.id}: ${v.nodes.length}`)).toEqual([]);
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

async function jsonLdTypes(page: Page): Promise<string[]> {
  return page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => {
    const out: string[] = [];
    for (const node of nodes) {
      const data = JSON.parse(node.textContent ?? '{}') as {
        '@type'?: string;
        '@graph'?: { '@type'?: string }[];
      };
      if (Array.isArray(data['@graph'])) for (const g of data['@graph']) if (g['@type']) out.push(g['@type']);
      if (data['@type']) out.push(data['@type']);
    }
    return out;
  });
}

for (const route of ROUTES) {
  test(`smoke: ${route} loads cleanly and passes axe`, async ({ page }) => {
    const errors = trackErrors(page);
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://oriz.in${route}`);
    if (TOOL_ROUTES.has(route)) {
      expect(await jsonLdTypes(page)).toEqual(
        expect.arrayContaining(['WebApplication', 'HowTo', 'FAQPage', 'BreadcrumbList']),
      );
    }
    await page.waitForLoadState('networkidle');
    await expectNoSeriousViolations(page);
    expect(errors).toEqual([]);
  });
}

test('smoke: a checked card page renders the explainer', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${BASE}/finder/`);
  await page.getByLabel('Checked cards only').check();
  const first = page.getByRole('list', { name: 'Matching cards' }).getByRole('link').first();
  await first.click();
  await expect(page).toHaveURL(/\/cards\/c\//);
  await expect(page.getByRole('heading', { name: 'Fees and rewards in plain words' })).toBeVisible();
  await expectNoSeriousViolations(page);
  expect(errors).toEqual([]);
});

test('smoke: client card page loads an unchecked card', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${BASE}/finder/`);
  await page.getByLabel('Card type').selectOption('debit');
  await page.getByRole('list', { name: 'Matching cards' }).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/cards\/card\/\?id=/);
  await expect(page.getByRole('heading', { name: 'Fees and rewards in plain words' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('smoke: unknown route renders the 404 page', async ({ page }) => {
  const response = await page.goto(`${BASE}/does-not-exist/`);
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
});

test('finder: filters lifetime-free credit cards', async ({ page }) => {
  await page.goto(`${BASE}/finder/`);
  const count = page.getByTestId('finder-count');
  await expect(count).toContainText('cards match');
  const before = await count.textContent();
  await page.getByLabel('Card type').selectOption('credit');
  await page.getByLabel('Annual fee').selectOption('free');
  await expect(count).not.toHaveText(before ?? '');
});

test('pick: ranks cards for the default spend with a why sentence', async ({ page }) => {
  await page.goto(`${BASE}/pick/`);
  const list = page.getByTestId('pick-list');
  await expect(list.locator('li').first()).toContainText('Net value');
  await page.goto(`${BASE}/pick/#fuel=20000`);
  await expect(page.locator('#spend-fuel')).toHaveValue('20000');
});

test('compare: two cards from the URL show a table and summary', async ({ page }) => {
  await page.goto(`${BASE}/compare/`);
  await page.getByRole('list').filter({ hasText: ' vs ' }).getByRole('link').first().click();
  await expect(page.getByTestId('compare-table')).toBeVisible();
  await expect(page.getByTestId('compare-summary')).toContainText('is ahead on');
});

test('calculators: forex, fee waiver and interest compute numbers', async ({ page }) => {
  await page.goto(`${BASE}/forex/`);
  await expect(page.getByTestId('fx-total-out')).toHaveText('₹88,511');
  await page.goto(`${BASE}/fee-waiver/`);
  await expect(page.getByTestId('fw-monthly')).toHaveText('₹36,000');
  await page.goto(`${BASE}/rewards/`);
  await expect(page.getByTestId('rw-value-out')).toHaveText('₹250');
  await page.goto(`${BASE}/interest/`);
  await expect(page.getByTestId('in-saved')).not.toHaveText('₹0');
});

test('statement: monthly totals reach the picker without entering request URLs or referrers', async ({ page }) => {
  const requests: Request[] = [];
  const recordRequest = (request: Request) => requests.push(request);
  page.on('request', recordRequest);
  await page.goto(`${BASE}/statement/`);
  await page.getByRole('button', { name: 'Load sample statement' }).click();
  await expect(page.getByTestId('statement-total')).toHaveText('₹31,710');
  await expect(page.getByTestId('statement-meta')).toContainText('1 credit');
  const link = page.getByRole('link', { name: 'Find best cards for this spend' });
  await expect(link).toHaveAttribute('href', /\/pick\/#.*fuel=3200/);
  await link.click();
  await expect(page.locator('#spend-fuel')).toHaveValue('3200');
  await expect(page.locator('#spend-online')).toHaveValue('11700');
  await page.reload();
  await expect(page.locator('#spend-fuel')).toHaveValue('3200');
  await expect(page.locator('#spend-online')).toHaveValue('11700');
  await page.goBack();
  await page.goForward();
  await expect(page.locator('#spend-fuel')).toHaveValue('3200');
  await expect(page.locator('#spend-online')).toHaveValue('11700');
  page.off('request', recordRequest);
  for (const request of requests) {
    expect(new URL(request.url()).origin).toBe('http://127.0.0.1:4325');
    expect(request.url()).not.toMatch(/[?&#](?:online|dining|groceries|travel|fuel|utilities|entertainment|other)=/);
    expect((await request.allHeaders()).referer ?? '').not.toMatch(/[?&#](?:online|dining|groceries|travel|fuel|utilities|entertainment|other)=/);
  }
});

for (const opener of ['pointer', 'Control+k', 'Meta+k'] as const) {
  test(`search: cold ${opener} intent survives lazy loading and navigates`, async ({ page, request }) => {
    const response = await request.get(`${BASE}/`);
    const html = await response.text();
    const initialScripts = new Set(
      [...html.matchAll(/(?:src|href)="([^"]+\.js(?:\?[^"]*)?)"/g)].map((match) => match[1]),
    );
    let releaseChunks = () => {};
    const chunksReleased = new Promise<void>((resolve) => { releaseChunks = resolve; });
    await page.route('**/_next/static/chunks/**', async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('.js') && !initialScripts.has(url.pathname + url.search)) {
        await chunksReleased;
      }
      await route.continue();
    });
    try {
      await page.goto(`${BASE}/`);
      // The shared header is hydrated; the palette's noninitial chunks remain blocked.
      await expect(page.locator('[data-theme-choice="light"]')).toHaveAttribute('aria-pressed', 'true');
      const search = page.getByRole('button', { name: /Search/ });
      if (opener === 'pointer') await search.click();
      else {
        await search.focus();
        await page.keyboard.press(opener);
      }
      releaseChunks();
      const dialog = page.getByRole('dialog', { name: 'Search' });
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
      await expect(search).toBeFocused();
      await search.click();
      await expect(dialog).toBeVisible();
      await dialog.getByPlaceholder('Search cards and tools…').fill('Card screener');
      await dialog.getByRole('option', { name: /Card screener/ }).first().click();
      await expect(page).toHaveURL(/\/cards\/finder\/$/);
    } finally {
      releaseChunks();
    }
  });
}

test('rewards: optional AI requires consent and retains its privacy notice', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1')) external.push(request.url());
  });
  await page.goto(`${BASE}/rewards/`);
  const panel = page.getByTestId('ai-panel');
  await expect(panel.getByTestId('ai-privacy')).toContainText('Private mode');
  await panel.getByRole('button', { name: 'Explain' }).click();
  const dialog = page.getByRole('dialog', { name: 'Use AI features?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'No thanks' }).click();
  await expect(dialog).not.toBeVisible();
  expect(external).toEqual([]);
});
