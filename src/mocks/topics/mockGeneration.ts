// How a new topic of the mock API is searched and planned. A word in its name picks a failure,
// so that each state can be seen by hand with `pnpm dev:mock`.
import type { TopicGenerationError } from '@/gql/graphql';
import type { MockSection, MockSource, MockTopic } from './mockTopic';

const FAILING_NAMES: [word: string, error: TopicGenerationError][] = [
  ['збій пошуку', 'SEARCH_FAILED'],
  ['збій плану', 'GENERATION_FAILED'],
  ['ліміт', 'MONTHLY_LIMIT_REACHED'],
];

export interface NewTopicInput {
  name: string;
  links: string[];
  text?: string | null;
}

export interface MockRun {
  /** How many times the client has asked for the topic since the run started. */
  polls: number;
  failure: TopicGenerationError | null;
  input: NewTopicInput;
}

export function failureOf(name: string): TopicGenerationError | null {
  const lower = name.toLowerCase();
  return FAILING_NAMES.find(([word]) => lower.includes(word))?.[1] ?? null;
}

function foundSources(id: string, { links, text }: NewTopicInput): MockSource[] {
  const found: Omit<MockSource, 'id' | 'approved'>[] = [
    { kind: 'OFFICIAL_DOC', url: 'https://docs.example.com/guide' },
    ...links.map((url) => ({ kind: 'LINK' as const, url })),
    ...(text ? [{ kind: 'TEXT' as const, url: null }] : []),
  ];
  return found.map((source, index) => ({
    ...source,
    id: `${id}-source-${String(index + 1)}`,
    approved: true,
  }));
}

function draftedSections(id: string): MockSection[] {
  const section = (number: number, title: string, subtopics: string[]) => ({
    id: `${id}-section-${String(number)}`,
    title,
    subtopics: subtopics.map((name, index) => ({
      id: `${id}-${String(number)}-${String(index + 1)}`,
      title: name,
      state: 'NOT_STARTED' as const,
    })),
  });
  return [
    section(1, 'Основи', ['Вступ', 'Ключові поняття']),
    section(2, 'Практика', ['Перший приклад', 'Типові помилки']),
  ];
}

/** Moves a run one step on, when the client asks for the topic. */
export function advance(topic: MockTopic, run: MockRun) {
  if (topic.status !== 'GENERATING' || topic.generation?.errorCode) {
    return;
  }
  run.polls += 1;
  const fail = (errorCode: TopicGenerationError) => {
    topic.generation = { step: null, errorCode };
  };
  if (run.failure === 'MONTHLY_LIMIT_REACHED') {
    fail(run.failure);
  } else if (run.polls === 3) {
    if (run.failure === 'SEARCH_FAILED') {
      fail(run.failure);
    } else {
      topic.generation = { step: 'DRAFTING_PLAN', errorCode: null };
    }
  } else if (run.polls === 5) {
    if (run.failure) {
      fail(run.failure);
      return;
    }
    topic.status = 'DRAFT';
    topic.generation = null;
    topic.sources = foundSources(topic.id, run.input);
    topic.sections = draftedSections(topic.id);
    topic.planVersion += 1;
  }
}
