import { HttpResponse } from 'msw/http';
import { api } from '../api';
import { failure, type Answer } from '../failure';
import { failsNow, mockScenario } from '../mockScenario';

export const usageHandlers = [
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
