import { expect, test, type Page, type TestInfo } from '@playwright/test';

// The data comes from the mock API (src/mocks), which starts fresh with every page load.

// Saved on a passing run too, so the author can look at the screen.
async function screenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

test('progress with the chart and the topics', async ({ page }, testInfo) => {
  await page.goto('/progress');

  await expect(page.getByRole('heading', { name: 'За 7 днів повторено 42 вправи' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Прогалина' })).toBeVisible();
  await screenshot(page, testInfo, 'progress');

  await page.getByRole('link', { name: 'LangGraph' }).click();
  await expect(page).toHaveURL('/topics/langgraph');
});

test('progress without data', async ({ page }, testInfo) => {
  await page.goto('/progress?mock=empty');

  await expect(page.getByText('За останні 7 днів повторень немає')).toBeVisible();
  await screenshot(page, testInfo, 'progress-empty');
});

test('progress that failed to load', async ({ page }, testInfo) => {
  await page.goto('/progress?mock=failure');

  await expect(page.getByRole('alert')).toContainText('Не вдалося завантажити прогрес');
  await screenshot(page, testInfo, 'progress-failure');

  await page.getByRole('button', { name: 'Спробувати ще раз' }).click();
  await expect(page.getByRole('link', { name: 'LangGraph' })).toBeVisible();
});

for (const [name, address, amount] of [
  ['spend', '/settings', '$1.20 із $5'],
  ['spend-limit', '/settings?mock=limit', '$5.00 із $5'],
] as const) {
  test(`settings with the ${name}`, async ({ page }, testInfo) => {
    await page.goto(address);

    await expect(page.getByText(amount)).toBeVisible();
    await screenshot(page, testInfo, name);
  });
}

test('spend that failed to load', async ({ page }, testInfo) => {
  await page.goto('/settings?mock=failure');

  await expect(page.getByRole('alert')).toContainText('Не вдалося завантажити витрати');
  await screenshot(page, testInfo, 'spend-failure');
});
