import { expect, test, type Page, type TestInfo } from '@playwright/test';

// The mock API moves a new topic one step on with each request, and a word in the name of the
// topic picks a failure (src/mocks/topics/mockGeneration.ts).

async function screenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

// The plan is ready after a few polls, which take longer than the default time of `expect`.
const PLAN_TIMEOUT = 20_000;

async function createTopic(page: Page, name: string) {
  await page.goto('/topics');
  await page.getByRole('link', { name: 'Нова тема' }).click();
  await page.getByRole('textbox', { name: 'Назва' }).fill(name);
  await page.getByRole('button', { name: 'Знайти джерела' }).click();
}

/** The titles of all subtopics of the plan, in order. */
const planTitles = (page: Page) => page.locator('section li').allTextContents();

test('a new topic, from its name to the approved plan', async ({ page }, testInfo) => {
  await page.goto('/topics');
  await page.getByRole('link', { name: 'Нова тема' }).click();
  await page.getByRole('button', { name: 'Знайти джерела' }).click();
  await expect(page.getByText('Напишіть назву теми')).toBeVisible();
  await screenshot(page, testInfo, 'new-topic-empty-name');

  await page.getByRole('textbox', { name: 'Назва' }).fill('Rust');
  await page.getByRole('textbox', { name: 'Посилання 1' }).fill('https://doc.rust-lang.org/book/');
  await page.getByRole('textbox', { name: 'Вставити текст' }).fill('Мої нотатки');
  await screenshot(page, testInfo, 'new-topic-form');
  await page.getByRole('button', { name: 'Знайти джерела' }).click();

  // Leaving and coming back, without a reload.
  await expect(page.getByRole('list', { name: 'Кроки пошуку' })).toBeVisible();
  await screenshot(page, testInfo, 'new-topic-searching');
  await page.getByRole('link', { name: 'До списку тем' }).click();
  await page.getByRole('link', { name: 'Rust', exact: true }).click();
  await expect(page.locator('[aria-current="step"]')).toBeVisible();

  const approve = page.getByRole('button', { name: 'Затвердити план' });
  await expect(approve).toBeVisible({ timeout: PLAN_TIMEOUT });
  await screenshot(page, testInfo, 'plan-proposed');

  await page.getByRole('checkbox', { name: 'Вставлений текст' }).uncheck();
  await page.getByRole('button', { name: 'Прибрати: Типові помилки' }).click();
  await page.getByRole('button', { name: 'Додати підтему' }).click();
  const dialog = page.getByRole('dialog', { name: 'Нова підтема' });
  await dialog.getByRole('textbox', { name: 'Назва підтеми' }).fill('Lifetimes');
  await screenshot(page, testInfo, 'plan-add-subtopic');
  await dialog.getByRole('button', { name: 'Додати' }).click();

  // With the keyboard only.
  const up = page.getByRole('button', { name: 'Вище: Lifetimes' });
  await up.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(up).toBeFocused();
  expect(await planTitles(page)).toEqual([
    'Вступ',
    'Ключові поняття',
    'Lifetimes',
    'Перший приклад',
  ]);
  await screenshot(page, testInfo, 'plan-changed');

  await approve.click();

  await expect(page.getByRole('link', { name: 'Вчити: Вступ' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Lifetimes/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Типові помилки/ })).toBeHidden();
  await screenshot(page, testInfo, 'plan-approved');
});

test('dragging on a wide screen only', async ({ page }, testInfo) => {
  await page.goto('/topics/kubernetes');
  await page.getByRole('button', { name: 'Додати підтему' }).click();
  const dialog = page.getByRole('dialog', { name: 'Нова підтема' });
  await dialog.getByRole('textbox', { name: 'Назва підтеми' }).fill('Services');
  await dialog.getByRole('button', { name: 'Додати' }).click();
  const handle = page.locator('section li', { hasText: 'Services' }).locator('[draggable]');

  if (testInfo.project.name === 'phone') {
    await expect(handle).toBeHidden();
    await screenshot(page, testInfo, 'plan-without-dragging');
    return;
  }
  await handle.dragTo(page.locator('section li', { hasText: 'Pods' }));
  expect(await planTitles(page)).toEqual(['Services', 'Pods']);
  await screenshot(page, testInfo, 'plan-dragged');
});

for (const [name, reason] of [
  ['Go, збій пошуку', 'Не вдалося знайти джерела.'],
  ['Go, збій плану', 'Не вдалося скласти план.'],
] as const) {
  test(`a failed run can be started again: ${reason}`, async ({ page }, testInfo) => {
    await createTopic(page, name);

    await expect(page.getByRole('alert')).toContainText(reason, { timeout: PLAN_TIMEOUT });
    await screenshot(page, testInfo, 'generation-failed');
    await page.getByRole('button', { name: 'Спробувати ще раз' }).click();

    await expect(page.getByRole('button', { name: 'Затвердити план' })).toBeVisible({
      timeout: PLAN_TIMEOUT,
    });
    await expect(page.getByRole('heading', { name })).toBeVisible();
  });
}

test('the monthly limit pauses generation', async ({ page }, testInfo) => {
  await createTopic(page, 'Go, ліміт');

  await expect(page.getByRole('alert')).toContainText('Генерацію призупинено');
  await screenshot(page, testInfo, 'generation-limit');
});
