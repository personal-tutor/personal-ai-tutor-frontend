import { expect, test, type Page, type TestInfo } from '@playwright/test';

// The data comes from the mock API (src/mocks), which starts fresh with every page load.
// `?mock=` opens the screen in one of its other states.

// Saved on a passing run too, so the author can look at the screen.
async function screenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

test('today: one tap starts the repetition', async ({ page }, testInfo) => {
  await page.goto('/');
  const repeat = page.getByRole('link', { name: 'Повторити (4)' });
  await expect(repeat).toBeVisible();
  await expect(page.getByText('близько 2 хвилин')).toBeVisible();
  await expect(page.getByRole('link', { name: /Checkpointer/ })).toBeInViewport();
  await screenshot(page, testInfo, 'today');

  await repeat.click();

  await expect(page).toHaveURL('/repeat');
  await expect(page.getByText('1 з 4')).toBeVisible();
});

test('today: nothing is due', async ({ page }, testInfo) => {
  await page.goto('/?mock=nothing-due');

  await expect(page.getByRole('heading', { name: 'На сьогодні все' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Checkpointer/ })).toBeVisible();
  await screenshot(page, testInfo, 'today-nothing-due');
});

test('today: no topics', async ({ page }, testInfo) => {
  await page.goto('/?mock=no-topics');

  await expect(page.getByRole('heading', { name: 'Додайте першу тему' })).toBeVisible();
  await screenshot(page, testInfo, 'today-no-topics');

  await page.getByRole('link', { name: 'Нова тема' }).click();
  await expect(page).toHaveURL('/topics/new');
});

test('today: a failed request is told and retried', async ({ page }, testInfo) => {
  await page.goto('/?mock=failure');

  await expect(page.getByRole('alert')).toContainText('Не вдалося завантажити');
  await screenshot(page, testInfo, 'today-failure');
  await page.getByRole('button', { name: 'Спробувати ще раз' }).click();

  await expect(page.getByRole('link', { name: 'Повторити (4)' })).toBeVisible();
});
