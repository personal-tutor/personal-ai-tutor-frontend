import { expect, test, type Page, type TestInfo } from '@playwright/test';

// The data comes from the mock API (src/mocks). The diagrams are drawn by the real Mermaid.

async function screenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

// The generation takes a few polls, which is longer than the default time of `expect`.
const GENERATION_TIMEOUT = 20_000;

/** The addresses of all requests of the page from now on. */
function requestsOf(page: Page) {
  const urls: string[] = [];
  page.on('request', (request) => urls.push(request.url()));
  return urls;
}

const isMermaid = (url: string) => /\/mermaid[^/]*\.js/.test(url);

const pageIsWiderThanWindow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

const scrollsInside = (box: Element) => box.scrollWidth > box.clientWidth;

for (const scheme of ['light', 'dark'] as const) {
  test(`a summary with a diagram and code, ${scheme}`, async ({ page }, testInfo) => {
    const requests = requestsOf(page);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/topics/langgraph/subtopics/checkpointer');

    const diagram = page.getByRole('region', { name: 'Діаграма' });
    const picture = diagram.getByRole('img');
    await expect(picture).toBeVisible();
    // An SVG that the browser cannot read as an image has no size of its own.
    expect(await picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(
      0,
    );
    await expect(page.getByRole('link', { name: 'Пройти квіз' })).toBeVisible();
    await screenshot(page, testInfo, `subtopic-${scheme}`);
    expect(requests.some(isMermaid)).toBe(true);

    // A wide diagram and a wide code block scroll inside themselves, not the page.
    expect(await pageIsWiderThanWindow(page)).toBe(false);
    if (testInfo.project.name === 'phone') {
      expect(await diagram.evaluate(scrollsInside)).toBe(true);
      expect(await page.locator('pre', { hasText: 'graph.invoke' }).evaluate(scrollsInside)).toBe(
        true,
      );
    }
  });
}

test('the diagram is drawn again when the colour scheme changes', async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/topics/langgraph/subtopics/checkpointer');
  const picture = page.getByRole('region', { name: 'Діаграма' }).getByRole('img');
  await expect(picture).toBeVisible();
  // The colours of the theme are in the SVG of the image.
  const source = async () => decodeURIComponent((await picture.getAttribute('src')) ?? '');
  expect(await source()).toContain('rgb(220, 230, 250)');

  await page.emulateMedia({ colorScheme: 'dark' });

  await expect.poll(source).toContain('rgb(42, 53, 80)');
  await screenshot(page, testInfo, 'subtopic-scheme-changed');
});

test('an invalid diagram shows its source, and raw HTML stays text', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph/subtopics/edges');

  await expect(page.getByText('Не вдалося показати діаграму. Ось її код:')).toBeVisible();
  await expect(page.getByText('<img src="x" onerror="alert(1)">')).toBeVisible();
  await expect(page.getByRole('main').locator('img')).toHaveCount(0);
  // Mermaid adds no error picture of its own to the page.
  await expect(page.locator('body > [id*="diagram"]')).toHaveCount(0);
  await screenshot(page, testInfo, 'subtopic-invalid-diagram');
});

test('Mermaid is not loaded for a page without a diagram', async ({ page }, testInfo) => {
  const requests = requestsOf(page);
  await page.goto('/topics/langgraph/subtopics/tools');

  await expect(page.getByRole('button', { name: 'Згенерувати зараз' })).toBeVisible();
  await page.waitForLoadState('networkidle');

  expect(requests.filter(isMermaid)).toEqual([]);
  await screenshot(page, testInfo, 'subtopic-without-diagram');
});

test('a subtopic is generated on demand, from the topic', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph');
  await page.getByRole('link', { name: /^Tools/ }).click();
  const generate = page.getByRole('button', { name: 'Згенерувати зараз' });
  await expect(generate).toBeVisible();
  await screenshot(page, testInfo, 'subtopic-not-generated');

  await generate.click();

  await expect(page.getByRole('list', { name: 'Кроки генерації' })).toBeVisible();
  await screenshot(page, testInfo, 'subtopic-generating');
  const quiz = page.getByRole('link', { name: 'Пройти квіз' });
  await expect(quiz).toBeVisible({ timeout: GENERATION_TIMEOUT });
  await quiz.click();
  // The mock has no exercises for this subtopic.
  await expect(page.getByText('У цій підтемі ще немає вправ')).toBeVisible();
  await screenshot(page, testInfo, 'subtopic-quiz-empty');
  await page.getByRole('link', { name: 'Закрити' }).click();
  await expect(quiz).toBeVisible();
  // Closing went back, so one more step back leaves the subtopic.
  await page.goBack();
  await expect(page).toHaveURL(/\/topics\/langgraph$/);
});

test('a failed generation can be started again', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph/subtopics/subgraphs');
  await expect(page.getByRole('alert')).toContainText('Не вдалося згенерувати підтему.');
  await screenshot(page, testInfo, 'subtopic-failed');

  await page.getByRole('button', { name: 'Спробувати ще раз' }).click();

  await expect(page.getByRole('link', { name: 'Пройти квіз' })).toBeVisible({
    timeout: GENERATION_TIMEOUT,
  });
});

test('the monthly limit turns the button off', async ({ page }, testInfo) => {
  await page.goto('/topics/terraform/subtopics/terraform-2');

  const generate = page.getByRole('button', { name: 'Згенерувати зараз' });
  await expect(generate).toBeDisabled();
  await expect(page.getByText('досягнуто місячний ліміт')).toBeVisible();
  await screenshot(page, testInfo, 'subtopic-limit');
});

test('a diagram loads no picture from another site', async ({ page }, testInfo) => {
  const requests = requestsOf(page);
  await page.goto('/topics/langgraph/subtopics/state');
  // All must be drawn: `networkidle` does not wait for the drawing.
  const pictures = page.getByRole('region', { name: 'Діаграма' }).getByRole('img');
  await expect(pictures).toHaveCount(4);
  // Also a label with a line break or an entity gives a picture that the browser can read.
  for (const picture of await pictures.all()) {
    await expect
      .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
  }
  await page.waitForLoadState('networkidle');

  expect(requests.filter((url) => url.includes('tracker.example.com'))).toEqual([]);
  await screenshot(page, testInfo, 'subtopic-outside-pictures');
});
