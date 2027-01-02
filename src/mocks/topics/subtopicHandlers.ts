import { HttpResponse } from 'msw/http';
import { api } from '../api';
import { mockSummary } from './mockSummary';
import type { MockSubtopic, MockTopic } from './mockTopic';
import { findMockSubtopic } from './topicHandlers';

const CONTENT_STATES = new Set(['READY', 'PASSED', 'FADING']);

/** Moves a run one step on, when the client asks for the subtopic. */
function advance(subtopic: MockSubtopic) {
  if (subtopic.state !== 'GENERATING' || subtopic.generation?.errorCode) {
    return;
  }
  subtopic.polls = (subtopic.polls ?? 0) + 1;
  if (subtopic.polls < 3) {
    subtopic.generation = { step: 'GENERATING_CONTENT', errorCode: null };
  } else if (subtopic.polls < 5) {
    subtopic.generation = { step: 'CHECKING_CONTENT', errorCode: null };
  } else {
    subtopic.generation = null;
    subtopic.state = 'READY';
  }
}

function asSubtopic(topic: MockTopic, subtopic: MockSubtopic) {
  const { id, title, state, generation, summary } = subtopic;
  return {
    __typename: 'Subtopic',
    id,
    title,
    state,
    summary: summary ?? (CONTENT_STATES.has(state) ? mockSummary(id, title) : null),
    generation: generation ? { __typename: 'SubtopicGeneration', ...generation } : null,
    sources: topic.sources
      .filter((source) => source.approved)
      .map((source) => ({ __typename: 'Source', ...source })),
    topic: { __typename: 'Topic', id: topic.id, name: topic.name },
  };
}

// One response type for both outcomes, which the types of the MSW handlers need.
function answer(field: string, value: unknown) {
  return HttpResponse.json<{ data?: Record<string, unknown>; errors?: { message: string }[] }>(
    value ? { data: { [field]: value } } : { errors: [{ message: 'Refused' }] },
  );
}

/** Refused for the monthly limit and while a run goes on. */
function generate(id: unknown) {
  const found = findMockSubtopic(id);
  if (!found) {
    return undefined;
  }
  const { topic, subtopic } = found;
  const isRunning = subtopic.state === 'GENERATING' && !subtopic.generation?.errorCode;
  if (isRunning || subtopic.generation?.errorCode === 'MONTHLY_LIMIT_REACHED') {
    return undefined;
  }
  subtopic.state = 'GENERATING';
  subtopic.generation = { step: 'GENERATING_CONTENT', errorCode: null };
  subtopic.polls = 0;
  return asSubtopic(topic, subtopic);
}

export const subtopicHandlers = [
  api.query('Subtopic', ({ variables }) => {
    const found = findMockSubtopic(variables.id);
    if (found) {
      advance(found.subtopic);
    }
    return answer('subtopic', found && asSubtopic(found.topic, found.subtopic));
  }),
  api.mutation('GenerateSubtopic', ({ variables }) =>
    answer('generateSubtopic', generate(variables.id)),
  ),
];
