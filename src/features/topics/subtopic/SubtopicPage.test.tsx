import { act, fireEvent, screen, within } from '@testing-library/react';
import mermaid from 'mermaid';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubtopicGenerationError } from '@/gql/graphql';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { mockTopic, type MockSubtopic } from '@/mocks/topics/mockTopic';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { openTopicsAt } from '../common/testTopics';

// jsdom cannot draw a diagram. The real library runs in the browser tests.
vi.mock('mermaid', () => ({ default: { initialize: vi.fn(), render: vi.fn() } }));

const INTERVAL_MS = 2000;
const GENERATE = 'Згенерувати зараз';
const RETRY = 'Спробувати ще раз';
const QUIZ = 'Пройти квіз';
const DIAGRAM = '```mermaid\nflowchart LR\n  A --> B\n```';

// `restoreMocks` of the config empties the mocks of the module before each test.
beforeEach(() => {
  vi.mocked(mermaid.render).mockResolvedValue({ svg: '<svg><title>Схема</title></svg>' } as never);
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

const later = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function open(subtopic: Partial<MockSubtopic> = {}) {
  const topic = mockTopic('rust', 'Rust', [['Lifetimes', 'NOT_STARTED']], {
    sources: [
      { id: 'docs', kind: 'OFFICIAL_DOC', url: 'https://doc.rust-lang.org/book/', approved: true },
      { id: 'notes', kind: 'TEXT', url: null, approved: true },
      { id: 'blog', kind: 'LINK', url: 'https://example.com/blog', approved: false },
    ],
  });
  Object.assign(topic.sections[0]?.subtopics[0] ?? {}, subtopic);
  setMockTopics([topic]);
  return openTopicsAt('/topics/rust/subtopics/rust-1', {
    advanceTimers: async (ms) => {
      await vi.advanceTimersByTimeAsync(ms);
    },
  });
}

const ready = (summary: string) => open({ state: 'READY', summary });

const failed = (errorCode: SubtopicGenerationError) =>
  open({ generation: { step: null, errorCode } });

/** Counts the requests for the subtopic and leaves the answer to the mock API. */
function countRequests() {
  const requests = { count: 0 };
  server.use(
    api.query('Subtopic', () => {
      requests.count += 1;
    }),
  );
  return requests;
}

/** Counts the requests to generate and leaves the answer to the mock API. */
function countGenerations() {
  const sent = { count: 0 };
  server.use(
    api.mutation('GenerateSubtopic', () => {
      sent.count += 1;
    }),
  );
  return sent;
}

describe('a generated subtopic', () => {
  it('shows the title, the summary, the sources and the quiz button', async () => {
    ready('## Приклади\n\nТекст **конспекту**.\n\n| a | b |\n|---|---|\n| 1 | 2 |');

    expect(await screen.findByRole('heading', { name: 'Lifetimes', level: 2 })).toBeVisible();
    expect(await screen.findByRole('heading', { name: 'Приклади', level: 3 })).toBeVisible();
    expect(screen.getByText('конспекту').tagName).toBe('STRONG');
    expect(screen.getByRole('table')).toBeVisible();
    const sources = within(screen.getByRole('list', { name: 'Джерела' }));
    expect(
      sources.getByRole('link', { name: 'doc.rust-lang.org/book, офіційна документація' }),
    ).toHaveAttribute('href', 'https://doc.rust-lang.org/book/');
    expect(sources.getByText('Вставлений текст')).toBeVisible();
    expect(sources.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('link', { name: QUIZ })).toHaveAttribute(
      'href',
      '/topics/rust/subtopics/rust-1/quiz',
    );
    expect(screen.getByRole('link', { name: 'Rust' })).toHaveAttribute('href', '/topics/rust');
  });

  it('does not show raw HTML of the AI text as HTML', async () => {
    ready('До <img src="x" onerror="alert(1)"> після\n\n<script>alert(2)</script>');

    await screen.findByRole('link', { name: QUIZ });

    expect(document.querySelector('img, script')).toBeNull();
    expect(screen.getByText(/<script>alert\(2\)<\/script>/)).toBeVisible();
  });

  it('does not run a script link, and loads no picture from another site', async () => {
    ready('[натисни](javascript:alert(1))\n\n![лічильник](https://tracker.example.com/p.png)');

    await screen.findByRole('link', { name: QUIZ });

    // Only the text stays: a link without an address would open the app again.
    expect(screen.getByText('натисни')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'натисни' })).not.toBeInTheDocument();
    expect(screen.queryByText('натисни', { selector: 'a' })).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'лічильник' })).toHaveAttribute(
      'href',
      'https://tracker.example.com/p.png',
    );
  });

  it('shows a linked picture as one link, to the target of the link', async () => {
    ready('[![збірка](https://example.com/badge.png)](https://example.com/build)');

    const link = await screen.findByRole('link', { name: 'збірка' });

    expect(link).toHaveAttribute('href', 'https://example.com/build');
    expect(screen.queryAllByRole('link', { name: 'збірка' })).toHaveLength(1);
  });

  it('opens a link of the summary in a new tab', async () => {
    ready('[документація](https://doc.rust-lang.org/)');

    const link = await screen.findByRole('link', { name: 'документація' });

    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });

  it('names the footnotes in Ukrainian', async () => {
    ready('Текст[^1].\n\n[^1]: Пояснення.');

    expect(await screen.findByRole('heading', { name: 'Примітки' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Назад до тексту 1' })).toBeVisible();
  });

  it('shows code as code, which the keyboard can scroll', async () => {
    ready('```rust\nfn main() {}\n```');

    const code = await screen.findByText('fn main() {}');

    expect(code.closest('pre')).toHaveAttribute('tabindex', '0');
  });

  it('draws a Mermaid block in strict mode, with its source as the description', async () => {
    ready(DIAGRAM);

    const diagram = await screen.findByRole('region', { name: 'Діаграма' });

    expect(within(diagram).getByRole('img').getAttribute('src')).toBe(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg><title>Схема</title></svg>')}`,
    );
    expect(mermaid.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ securityLevel: 'stricter', startOnLoad: false }),
    );
    expect(mermaid.render).toHaveBeenCalledWith(expect.any(String), 'flowchart LR\n  A --> B');
    expect(screen.getByText('Код діаграми')).toBeVisible();
  });

  it('shows the source when the browser cannot read the picture', async () => {
    ready(DIAGRAM);
    const diagram = await screen.findByRole('region', { name: 'Діаграма' });

    fireEvent.error(within(diagram).getByRole('img'));

    expect(screen.getByText('Не вдалося показати діаграму. Ось її код:')).toBeVisible();
    expect(screen.getByText(/A --> B/)).toBeVisible();
  });

  it('shows the source when the SVG cannot be made into an address', async () => {
    // Half of a surrogate pair, which `encodeURIComponent` refuses.
    vi.mocked(mermaid.render).mockResolvedValue({ svg: '<svg>\uD800</svg>' } as never);
    ready(DIAGRAM);

    expect(await screen.findByText('Не вдалося показати діаграму. Ось її код:')).toBeVisible();
  });

  it('puts nothing of the SVG into the page, so nothing in it can run', async () => {
    vi.mocked(mermaid.render).mockResolvedValue({
      svg: '<svg onload="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">x</a></svg>',
    } as never);
    ready(DIAGRAM);

    await screen.findByRole('region', { name: 'Діаграма' });

    expect(document.querySelector('script, [onload], a[href^="javascript:"]')).toBeNull();
  });

  it('keeps the own width of a diagram, so a wide one scrolls instead of shrinking', async () => {
    vi.mocked(mermaid.render).mockResolvedValue({
      svg: '<svg viewBox="0 0 1540 206" width="100%"></svg>',
    } as never);
    ready(DIAGRAM);

    const diagram = await screen.findByRole('region', { name: 'Діаграма' });

    expect(diagram.style.getPropertyValue('--diagram-width')).toBe('1540px');
  });

  it('still opens with an invalid diagram and shows its source', async () => {
    vi.mocked(mermaid.render).mockRejectedValue(new Error('Parse error'));
    ready(`Текст перед.\n\n${DIAGRAM}`);

    expect(await screen.findByText('Не вдалося показати діаграму. Ось її код:')).toBeVisible();

    expect(screen.getByText(/A --> B/)).toBeVisible();
    expect(screen.getByText('Текст перед.')).toBeVisible();
    expect(screen.getByRole('link', { name: QUIZ })).toBeVisible();
  });
});

describe('a subtopic that is not generated', () => {
  it('offers to generate it, and opening the page generates nothing', async () => {
    const sent = countGenerations();

    open();

    expect(await screen.findByRole('button', { name: GENERATE })).toBeVisible();
    expect(screen.getByText('Цю підтему ще не згенеровано.')).toBeVisible();
    await later(3 * INTERVAL_MS);
    expect(sent.count).toBe(0);
    expect(screen.queryByRole('link', { name: QUIZ })).not.toBeInTheDocument();
  });

  it('is generated after the button, polled until it ends, and then not asked again', async () => {
    const requests = countRequests();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: GENERATE }));

    expect(await screen.findByRole('list', { name: 'Кроки генерації' })).toBeVisible();
    await vi.waitFor(
      async () => {
        await later(INTERVAL_MS);
        expect(screen.getByRole('link', { name: QUIZ })).toBeVisible();
      },
      { timeout: 4000 },
    );
    const done = requests.count;
    await later(3 * INTERVAL_MS);
    expect(requests.count).toBe(done);
  });

  it('does not send a second request while the subtopic is loaded again', async () => {
    const sent = countGenerations();
    const { user } = open();
    const button = await screen.findByRole('button', { name: GENERATE });
    server.use(
      api.query('Subtopic', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    await user.click(button);
    await later(INTERVAL_MS);
    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(sent.count).toBe(1);
  });

  it('says when the generation could not be started', async () => {
    server.use(
      api.mutation('GenerateSubtopic', () =>
        HttpResponse.json({ errors: [{ message: 'Refused' }] }),
      ),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: GENERATE }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося запустити генерацію. Спробуйте пізніше.',
    );
    expect(screen.getByRole('button', { name: GENERATE })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });
});

describe('the monthly limit', () => {
  it('turns the button off and says why', async () => {
    const sent = countGenerations();
    const { user } = failed('MONTHLY_LIMIT_REACHED');

    const button = await screen.findByRole('button', { name: GENERATE });
    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAccessibleDescription(
      'Генерацію призупинено: досягнуто місячний ліміт. Повторення вправ працює.',
    );
    expect(sent.count).toBe(0);
  });
});

describe('a failed generation', () => {
  it('shows the reason, stops polling and can be started again', async () => {
    const requests = countRequests();
    const { user } = failed('GENERATION_FAILED');

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося згенерувати підтему.');
    await later(3 * INTERVAL_MS);
    expect(requests.count).toBe(1);

    await user.click(screen.getByRole('button', { name: RETRY }));

    expect(await screen.findByRole('list', { name: 'Кроки генерації' })).toBeVisible();
  });

  it('keeps the summary that the subtopic already has', async () => {
    open({
      state: 'READY',
      summary: 'Старий конспект.',
      generation: { step: null, errorCode: 'GENERATION_FAILED' },
    });

    expect(await screen.findByRole('alert')).toBeVisible();
    expect(screen.getByText('Старий конспект.')).toBeVisible();
  });
});

describe('loading the subtopic', () => {
  it('shows a placeholder while it loads', () => {
    open();

    expect(screen.getByRole('status')).toHaveTextContent('Завантажую підтему…');
  });

  it('says when it fails, and loads again on request', async () => {
    server.use(api.query('Subtopic', () => HttpResponse.error(), { once: true }));
    const { user } = open();

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити підтему');
    await user.click(screen.getByRole('button', { name: RETRY }));

    expect(await screen.findByRole('button', { name: GENERATE })).toBeVisible();
  });
});
