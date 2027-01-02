import { HttpResponse } from 'msw/http';
import type { MemoryState } from '@/gql/graphql';
import { api } from '../api';
import { failure, type Answer } from '../failure';
import { failsNow, mockScenario } from '../mockScenario';
import { mockTopicsInState } from '../topics/topicHandlers';

// Oldest first, today last.
const COUNTS = [6, 9, 4, 10, 7, 0, 6];

// The local date, not the one in UTC: after midnight they differ.
function localDate(daysAgo: number) {
  const day = new Date();
  day.setDate(day.getDate() - daysAgo);
  const twoDigits = (part: number) => String(part).padStart(2, '0');
  return `${String(day.getFullYear())}-${twoDigits(day.getMonth() + 1)}-${twoDigits(day.getDate())}`;
}

function mockDays() {
  return COUNTS.map((exerciseCount, index) => ({
    __typename: 'ProgressDay',
    date: localDate(COUNTS.length - 1 - index),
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
