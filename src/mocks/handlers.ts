import { HttpResponse } from 'msw/http';
import { api } from './api';
import { progressHandlers } from './progress/progressHandlers';
import { usageHandlers } from './settings/usageHandlers';
import { exerciseHandlers } from './exercises/exerciseHandlers';
import { subtopicHandlers } from './topics/subtopicHandlers';
import { topicHandlers } from './topics/topicHandlers';

export { api };

export const handlers = [
  api.query('Health', () => HttpResponse.json({ data: { health: { status: 'ok' } } })),
  ...topicHandlers,
  ...subtopicHandlers,
  ...exerciseHandlers,
  ...progressHandlers,
  ...usageHandlers,
];
