import { HttpResponse } from 'msw/http';
import { api } from '../api';
import { dueMockExercises } from '../exercises/exerciseHandlers';
import { mockTopicCount, nextMockSubtopic } from '../topics/topicHandlers';

// For checks by hand and in the browser: `/?mock=<state>` opens the screen in that state.
type State = 'nothing-due' | 'no-topics' | 'failure';

let hasFailed = false;

export const todayHandlers = [
  api.query('Today', () => {
    const state = new URLSearchParams(location.search).get('mock') as State | null;
    // Only the first request fails, so the retry button can be checked too.
    if (state === 'failure' && !hasFailed) {
      hasFailed = true;
      return HttpResponse.error();
    }
    const isEmpty = state === 'no-topics';
    return HttpResponse.json({
      data: {
        today: {
          __typename: 'Today',
          exercises: isEmpty || state === 'nothing-due' ? [] : dueMockExercises(),
          nextSubtopic: isEmpty ? null : nextMockSubtopic(),
        },
        topics: { __typename: 'TopicConnection', totalCount: isEmpty ? 0 : mockTopicCount() },
      },
    });
  }),
];
