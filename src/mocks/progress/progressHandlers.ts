import { HttpResponse } from 'msw/http';
import type { MemoryState } from '@/gql/graphql';
import { api } from '../api';
import { failsNow, mockScenario } from '../mockScenario';
import { mockTopicsInState } from '../topics/topicHandlers';

// Oldest first, today last.
const COUNTS = [6, 9, 4, 10, 7, 0, 6];
const DAY_MS = 24 * 60 * 60 * 1000;

function mockDays() {
  const today = Date.now();
  return COUNTS.map((exerciseCount, index) => ({
    __typename: 'ProgressDay',
    date: new Date(today - (COUNTS.length - 1 - index) * DAY_MS).toISOString().slice(0, 10),
    exerciseCount,
  }));
}

// One response type for both outcomes, which the types of the MSW handlers need.
interface Answer {
  data?: Record<string, unknown>;
  errors?: { message: string }[];
}

const failure = () => HttpResponse.json<Answer>({ errors: [{ message: 'Something went wrong' }] });

export const progressHandlers = [
  api.query('Progress', () => {
    if (failsNow('Progress')) {
      return failure();
    }
    const isEmpty = mockScenario() === 'empty';
    const topics = (state: MemoryState) => (isEmpty ? [] : mockTopicsInState(state));
    return HttpResponse.json<Answer>({
      data: {
        progress: {
          __typename: 'Progress',
          days: isEmpty ? [] : mockDays(),
          learnedTopics: topics('LEARNED'),
          fadingTopics: topics('FADING'),
          gapTopics: topics('GAP'),
        },
      },
    });
  }),
  api.query('Usage', () => {
    if (failsNow('Usage')) {
      return failure();
    }
    const spentUsd = { data: 1.2, empty: 0, limit: 5, failure: 1.2 }[mockScenario()];
    return HttpResponse.json<Answer>({
      data: {
        usage: { __typename: 'Usage', spentUsd, limitUsd: 5, isLimitReached: spentUsd >= 5 },
      },
    });
  }),
];
