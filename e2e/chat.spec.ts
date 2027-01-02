import { expect, test, type Page, type TestInfo } from '@playwright/test';

// The data comes from the mock API (src/mocks). A question with «помилка» fails the first time,
// and one with «ліміт» reaches the monthly limit.

const SUBTOPIC = '/topics/langgraph/subtopics/checkpointer';

async function screenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone';

/** The Markdown of the page and of the answers is loaded after the data. */
async function textsAreShown(page: Page) {
  await expect(page.getByRole('link', { name: 'Пройти квіз' })).toBeAttached();
  await expect(page.getByText('Завантажую відповідь…')).toHaveCount(0);
}

async function openChat(page: Page, testInfo: TestInfo) {
  await page.goto(SUBTOPIC);
  await expect(page.getByRole('link', { name: 'Пройти квіз' })).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'Запитати' }).click();
  return isPhone(testInfo)
    ? page.getByRole('dialog', { name: 'Запитати' })
    : page.getByRole('complementary', { name: 'Запитати' });
}

const pageIsWiderThanWindow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

for (const scheme of ['light', 'dark'] as const) {
  test(`the saved messages are there after a reload, ${scheme}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: scheme });
    const chat = await openChat(page, testInfo);
    await expect(chat.getByText('Зі знань моделі, не з джерел теми')).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: 'Запитати' }).click();

    await expect(chat.getByText('Чим interrupt відрізняється від breakpoint?')).toBeAttached();
    await expect(chat.getByText(/Джерело теми/)).toBeAttached();
    await textsAreShown(page);
    // The newest message is in sight, and the field is at the bottom of the window.
    await expect(chat.getByRole('button', { name: 'Зробити вправу' }).last()).toBeInViewport();
    await expect(chat.getByRole('textbox', { name: 'Ваше запитання' })).toBeInViewport();
    expect(await pageIsWiderThanWindow(page)).toBe(false);
    await screenshot(page, testInfo, `chat-${scheme}`);
  });
}

test('an answer is added to the summary and made into an exercise', async ({ page }, testInfo) => {
  const chat = await openChat(page, testInfo);

  await chat.getByRole('button', { name: 'Додати в конспект' }).last().click();
  await expect(chat.getByRole('button', { name: 'Додано в конспект' })).toBeVisible();
  await chat.getByRole('button', { name: 'Зробити вправу' }).last().click();
  await expect(chat.getByRole('button', { name: 'Вправу створено' })).toBeVisible();

  await screenshot(page, testInfo, 'chat-actions-done');
});

test('a failed question stays and can be sent again', async ({ page }, testInfo) => {
  const chat = await openChat(page, testInfo);
  const field = chat.getByRole('textbox', { name: 'Ваше запитання' });
  await field.fill('Тут буде помилка');

  await chat.getByRole('button', { name: 'Надіслати' }).click();

  await expect(chat.getByRole('alert')).toContainText('Не вдалося отримати відповідь');
  await expect(field).toHaveValue('Тут буде помилка');
  await screenshot(page, testInfo, 'chat-failed');
  await chat.getByRole('button', { name: 'Надіслати' }).click();
  await expect(chat.getByText('Відповідь на запитання «Тут буде помилка».')).toBeInViewport();
  await expect(field).toHaveValue('');
});

test('the monthly limit pauses the chat', async ({ page }, testInfo) => {
  const chat = await openChat(page, testInfo);
  await chat.getByRole('textbox', { name: 'Ваше запитання' }).fill('Питання про ліміт');

  await chat.getByRole('button', { name: 'Надіслати' }).click();

  await expect(chat.getByText('Чат призупинено')).toBeVisible();
  await expect(chat.getByRole('button', { name: 'Надіслати' })).toBeDisabled();
  await screenshot(page, testInfo, 'chat-limit');
});

test('an empty chat, and closing it returns the focus', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph/subtopics/state');
  await textsAreShown(page);
  const open = page.getByRole('button', { name: 'Запитати' });
  await open.click();
  await expect(page.getByText('Запитань ще немає')).toBeVisible();
  await screenshot(page, testInfo, 'chat-empty');

  await page.getByRole('button', { name: 'Закрити чат' }).click();

  await expect(page.getByRole('textbox', { name: 'Ваше запитання' })).toHaveCount(0);
  await expect(open).toBeFocused();
});
