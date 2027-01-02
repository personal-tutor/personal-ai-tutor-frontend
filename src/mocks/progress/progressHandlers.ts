import { HttpResponse } from 'msw/http';
import type { MemoryState } from '@/gql/graphql';
import { api } from '../api';
import { failure, type Answer } from '../failure';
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
];
