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

const menu = (page: Page) => page.getByRole('button', { name: 'Меню вправи' });

async function choose(page: Page, action: string) {
  await menu(page).click();
  await page.getByRole('dialog').getByRole('button', { name: action }).click();
}

test('an exercise is saved, edited and deleted', async ({ page }, testInfo) => {
  await page.goto(QUIZ);
  const save = page.getByRole('button', { name: 'Зберегти вправу' });
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await screenshot(page, testInfo, 'exercise-saved');

  await page.getByRole('button', { name: RIGHT }).click();
  await expect(page.getByRole('button', { name: 'Далі' })).toHaveAttribute(
    'aria-disabled',
    'false',
  );
  await menu(page).click();
  await screenshot(page, testInfo, 'exercise-menu');
  await page.getByRole('button', { name: 'Редагувати' }).click();
  await expect(page.getByRole('heading', { name: 'Редагувати вправу' })).toBeVisible();
  await screenshot(page, testInfo, 'exercise-edit');

  await page.getByRole('textbox', { name: 'Пояснення' }).fill('Нове пояснення.');
  await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
  await expect(page.getByText('Нове пояснення.')).toBeVisible();
  // The options did not change, so the answer is kept.
  await expect(page.getByRole('button', { name: RIGHT })).toContainText('Правильно');
  await screenshot(page, testInfo, 'exercise-edited');

  await choose(page, 'Видалити');
  await expect(page.getByRole('dialog', { name: 'Видалити вправу?' })).toBeVisible();
  await screenshot(page, testInfo, 'exercise-delete');
  await page.getByRole('dialog').getByRole('button', { name: 'Видалити' }).click();
  await expect(page.getByText('1 з 1')).toBeVisible();
});

test('the form tells why it refuses the options', async ({ page }, testInfo) => {
  await page.goto(QUIZ);
  await choose(page, 'Редагувати');
  await page.getByRole('button', { name: 'Прибрати варіант 1' }).click();
  await page.getByRole('textbox', { name: 'Питання' }).fill('');

  await page.getByRole('button', { name: 'Зберегти', exact: true }).click();

  await expect(page.getByText('Позначте правильну відповідь')).toBeVisible();
  await screenshot(page, testInfo, 'exercise-edit-refused');
  // The removed button had the focus: Esc must still close only the form.
  await page.getByRole('button', { name: 'Прибрати варіант 1' }).click();
  await expect(page.getByRole('button', { name: 'Додати варіант' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(menu(page)).toBeFocused();
});

test('an exercise is regenerated, and a failure keeps the old one', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph/subtopics/edges/quiz');
  const question = page.getByRole('heading', { level: 2 });
  await expect(question).toHaveText('Що робить conditional edge?');

  await choose(page, 'Перегенерувати');
  await expect(page.getByRole('alert')).toContainText('Не вдалося перегенерувати');
  await expect(question).toHaveText('Що робить conditional edge?');
  await screenshot(page, testInfo, 'regenerate-failed');

  await choose(page, 'Перегенерувати');
  await expect(question).toContainText('(нове)');
  await screenshot(page, testInfo, 'regenerated');
});

test('a repetition ends with its result and goes on', async ({ page }, testInfo) => {
  await page.goto('/repeat');
  const next = page.getByRole('button', { name: 'Далі' });
  const know = page.getByRole('button', { name: 'Знаю', exact: true });
  const retry = page.getByRole('button', { name: 'Спробувати ще раз' });

  // Wrong first, so this one stays due.
  await page.getByRole('button', { name: /Перекладає промпти/ }).click();
  await page.getByRole('button', { name: RIGHT }).click();
  await next.click();
  await page.getByRole('button', { name: 'Показати відповідь' }).click();
  await know.click();
  // Changed elsewhere: the first answer is refused, the second is saved.
  await page.getByRole('button', { name: /Часткове оновлення/ }).click();
  await expect(page.getByRole('alert')).toContainText('Вправа змінилася');
  await page.getByRole('button', { name: /Часткове оновлення/ }).click();
  await next.click();
  // The save of the last one fails once, and then the check for more exercises.
  await page.getByRole('button', { name: 'Показати відповідь' }).click();
  await know.click();
  await retry.click();

  await expect(page.getByRole('heading', { name: 'Повторено 4 вправи' })).toBeFocused();
  await expect(page.getByRole('region', { name: 'Добре' })).toContainText('Edges');
  await expect(page.getByRole('region', { name: 'Варто ще раз' })).toContainText(
    'Checkpointer: 1 помилка',
  );
  await expect(page.getByRole('alert')).toContainText('Не вдалося перевірити');
  await screenshot(page, testInfo, 'result-check-failed');
  await retry.click();

  const more = page.getByRole('button', { name: 'Ще 10' });
  await expect(more).toBeFocused();
  await screenshot(page, testInfo, 'result-more-due');
  await more.click();
  await expect(page.getByText('1 з 1')).toBeVisible();
  await page.getByRole('button', { name: RIGHT }).click();
  await next.click();

  await expect(page.getByText('На сьогодні все')).toBeVisible();
  await screenshot(page, testInfo, 'result-nothing-due');
  await page.getByRole('link', { name: 'Готово' }).click();
  await expect(page).toHaveURL('/');
});
