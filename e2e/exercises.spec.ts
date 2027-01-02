import { expect, test, type Page, type TestInfo } from '@playwright/test';

// The data comes from the mock API (src/mocks), which starts fresh with every page load.

const QUIZ = '/topics/langgraph/subtopics/checkpointer/quiz';
const RIGHT = /Зберігає state графа/;

// Saved on a passing run too, so the author can look at the screen.
async function screenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

test('quiz: a wrong choice, the hint, the explanation, then a card', async ({ page }, testInfo) => {
  await page.goto(QUIZ);
  await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await screenshot(page, testInfo, 'quiz-question');

  await page.getByRole('button', { name: /Перекладає промпти/ }).click();
  await expect(page.getByRole('heading', { name: 'Підказка' })).toBeVisible();
  await screenshot(page, testInfo, 'quiz-hint');

  await page.getByRole('button', { name: /Візуалізує граф/ }).click();
  await expect(page.getByRole('heading', { name: 'Пояснення' })).toBeVisible();
  const next = page.getByRole('button', { name: 'Далі' });
  await expect(next).toHaveAttribute('aria-disabled', 'false');
  await screenshot(page, testInfo, 'quiz-explanation');

  await next.click();
  await expect(page.getByText('2 з 2')).toBeVisible();
  await screenshot(page, testInfo, 'card-question');

  await page.getByRole('button', { name: 'Показати відповідь' }).click();
  await expect(page.getByRole('button', { name: 'Знаю', exact: true })).toBeVisible();
  await screenshot(page, testInfo, 'card-answer');

  await page.getByRole('button', { name: 'Знаю', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Вправи закінчилися' })).toBeVisible();
  await screenshot(page, testInfo, 'quiz-end');
});

test('an exercise is answered with the keyboard only', async ({ page }, testInfo) => {
  await page.goto(QUIZ);
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused();

  await page.keyboard.press('1');
  await expect(page.getByRole('button', { name: RIGHT })).toContainText('Правильно');
  const next = page.getByRole('button', { name: 'Далі' });
  await expect(next).toBeFocused();
  await expect(next).toHaveAttribute('aria-disabled', 'false');
  await screenshot(page, testInfo, 'quiz-keyboard');
  await page.keyboard.press('Enter');

  // The focus starts on the question of the card, where Space does not scroll.
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'Пояснення' })).toBeVisible();
  await page.keyboard.press('3');
  await expect(page.getByRole('link', { name: 'Готово' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/topics/langgraph/subtopics/checkpointer');
});

test('a failed save is told and retried', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph/subtopics/edges/quiz');
  await page.getByRole('button', { name: 'Показати відповідь' }).click();

  await page.getByRole('button', { name: 'Знаю', exact: true }).click();

  await expect(page.getByRole('alert')).toContainText('Не вдалося зберегти відповідь');
  await screenshot(page, testInfo, 'card-save-failed');
  await page.getByRole('button', { name: 'Спробувати ще раз' }).click();
  await expect(page.getByRole('heading', { name: 'Вправи закінчилися' })).toBeVisible();
});

test('an old version shows the current exercise', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph/subtopics/state/quiz');

  await page.getByRole('button', { name: /Часткове оновлення/ }).click();

  await expect(page.getByRole('alert')).toContainText('Вправа змінилася');
  await expect(page.getByRole('heading', { level: 2 })).toContainText('оновлене запитання');
  await screenshot(page, testInfo, 'quiz-old-version');
});

test('the repetition of today opens', async ({ page }, testInfo) => {
  await page.goto('/repeat');

  await expect(page.getByText('1 з 4')).toBeVisible();
  await screenshot(page, testInfo, 'repeat');
});

test('the actions of a long exercise stay on the screen', async ({ page }, testInfo) => {
  // A window so low that the exercise scrolls.
  await page.setViewportSize({ width: page.viewportSize()?.width ?? 0, height: 420 });
  await page.goto(QUIZ);
  await page.getByRole('button', { name: RIGHT }).click();

  await expect(page.getByRole('button', { name: 'Далі' })).toBeInViewport({ ratio: 1 });
  await screenshot(page, testInfo, 'quiz-low-window');
});

test('a subtopic that does not exist is told', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph/subtopics/unknown/quiz');

  await expect(page.getByRole('alert')).toHaveText('Підтему не знайдено');
  await screenshot(page, testInfo, 'quiz-not-found');
});
