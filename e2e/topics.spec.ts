import { expect, test, type Page, type TestInfo } from '@playwright/test';

// The data comes from the mock API (src/mocks), which starts fresh with every page load.

// Saved on a passing run too, so the author can look at the screen.
async function screenshot(page: Page, testInfo: TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

// The outline is on the element, or on its ::after when a link covers a whole card.
function focusOutlineIsShown(page: Page) {
  return page.evaluate(() => {
    const focused = document.activeElement;
    return (
      focused !== null &&
      [null, '::after'].some((pseudo) => getComputedStyle(focused, pseudo).outlineStyle !== 'none')
    );
  });
}

test('topic list', async ({ page }, testInfo) => {
  await page.goto('/topics');

  await expect(page.getByRole('link', { name: 'LangGraph' })).toBeVisible();
  // The number comes from a second query.
  await expect(page.getByRole('link', { name: 'Архів тем (2)' })).toBeVisible();
  await screenshot(page, testInfo, 'topic-list');
});

test('topic archive', async ({ page }, testInfo) => {
  await page.goto('/topics/archive');

  await expect(page.getByRole('link', { name: 'Docker' })).toBeVisible();
  await screenshot(page, testInfo, 'topic-archive');
});

test('topic screen with the plan', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph');

  await expect(page.getByRole('heading', { name: 'Агенти' })).toBeVisible();
  await screenshot(page, testInfo, 'topic');
});

test('the plan has a gap above the study button that stays on the screen', async ({
  page,
}, testInfo) => {
  // A window a little lower than the plan, so the button sticks over its end.
  await page.setViewportSize({ width: page.viewportSize()?.width ?? 0, height: 700 });
  await page.goto('/topics/langgraph');
  const study = page.getByRole('link', { name: 'Вчити: Checkpointer' });
  await expect(study).toBeVisible();
  await screenshot(page, testInfo, 'topic-low-window');

  // The button is stuck: it stands at its offset from the bottom of the window.
  const belowStuckPlace = await study.evaluate(
    (button) =>
      innerHeight -
      parseFloat(getComputedStyle(button).bottom) -
      button.getBoundingClientRect().bottom,
  );
  expect(Math.abs(belowStuckPlace)).toBeLessThan(1);

  // Just above the button there is no card: the point belongs to the button's own gap.
  const buttonOwnsGap = await study.evaluate((button) => {
    const box = button.getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y - 6) === button;
  });
  expect(buttonOwnsGap).toBe(true);
});

test('a subtopic row focused with Tab is not under the study button', async ({
  page,
}, testInfo) => {
  // A low window, so the plan scrolls under the button.
  await page.setViewportSize({ width: page.viewportSize()?.width ?? 0, height: 500 });
  await page.goto('/topics/langgraph');
  const study = page.getByRole('link', { name: 'Вчити: Checkpointer' });
  const last = page.getByRole('link', { name: /^Subgraphs/ });
  await expect(last).toBeVisible();

  for (let press = 0; press < 20; press++) {
    await page.keyboard.press('Tab');
    const covered = await study.evaluate((button) => {
      const row = document.activeElement;
      if (!row?.closest('section li')) {
        return false;
      }
      const box = row.getBoundingClientRect();
      // Just under the row is its focus outline, which the button and its gap must leave free.
      const under = document.elementFromPoint(box.x + box.width / 2, box.bottom + 4);
      return box.bottom > button.getBoundingClientRect().top || under === button;
    });
    expect(covered).toBe(false);
    if (await last.evaluate((link) => link === document.activeElement)) {
      break;
    }
  }
  await expect(last).toBeFocused();
  await screenshot(page, testInfo, 'topic-row-focus');

  // The focus outline of the button shows on all its sides.
  await page.keyboard.press('Tab');
  await expect(study).toBeFocused();
  await screenshot(page, testInfo, 'topic-button-focus');
});

test('a topic opens with the keyboard only', async ({ page }, testInfo) => {
  await page.goto('/topics');
  const topic = page.getByRole('link', { name: 'LangGraph' });
  await expect(topic).toBeVisible();

  // The skip link and the navigation come before the first card.
  for (let press = 0; press < 20; press++) {
    await page.keyboard.press('Tab');
    expect(await focusOutlineIsShown(page)).toBe(true);
    if (await topic.evaluate((link) => link === document.activeElement)) {
      break;
    }
  }
  await expect(topic).toBeFocused();
  await expect(topic).toBeInViewport();
  await screenshot(page, testInfo, 'topic-list-focus');

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/topics/langgraph');
  await expect(page.getByRole('heading', { name: 'LangGraph' })).toBeVisible();
});

test('Esc closes the delete dialog and removes nothing', async ({ page }, testInfo) => {
  await page.goto('/topics/langgraph');
  const menu = page.getByRole('button', { name: 'Меню теми' });
  await menu.click();
  await page.getByRole('button', { name: 'Видалити тему' }).click();
  const dialog = page.getByRole('dialog', { name: 'Видалити тему LangGraph?' });
  await expect(dialog).toBeVisible();
  await screenshot(page, testInfo, 'topic-delete-dialog');

  await page.keyboard.press('Escape');

  await expect(dialog).toBeHidden();
  await expect(menu).toBeFocused();
  // Without a reload, which would bring a removed topic back.
  await page.getByRole('link', { name: 'Усі теми' }).click();
  await expect(page.getByRole('link', { name: 'LangGraph' })).toBeVisible();
});

test('nothing covers the navigation over a long list', async ({ page }, testInfo) => {
  await page.goto('/topics');
  await expect(page.getByRole('link', { name: 'LangGraph' })).toBeVisible();

  // A trial click fails when another element gets the click, and does not follow the link.
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Бібліотека' })
    .click({ trial: true, timeout: 3000 });

  // The skip link comes over the navigation on a wide screen.
  const skipLink = page.getByRole('link', { name: 'До змісту' });
  await skipLink.focus();
  await skipLink.click({ trial: true, timeout: 3000 });
  await screenshot(page, testInfo, 'topic-list-skip-link');
});

test('a card focused with Tab is not under the bottom bar', async ({ page }, testInfo) => {
  await page.goto('/topics');
  const last = page.getByRole('link', { name: 'Давня тема 16' });
  await expect(last).toBeVisible();

  for (let press = 0; press < 40; press++) {
    await page.keyboard.press('Tab');
    // The name of the card, which is where the browser scrolls to.
    const covered = await page.evaluate(() => {
      const link = document.activeElement;
      if (!link?.closest('li:has(h2)')) {
        return false;
      }
      const box = link.getBoundingClientRect();
      return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) !== link;
    });
    expect(covered).toBe(false);
    if (await last.evaluate((link) => link === document.activeElement)) {
      break;
    }
  }
  await expect(last).toBeFocused();
  await screenshot(page, testInfo, 'topic-list-last-focus');
});
