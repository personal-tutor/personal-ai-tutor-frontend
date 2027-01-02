import { HttpResponse } from 'msw/http';
import { api } from './api';
import { exerciseHandlers } from './exercises/exerciseHandlers';
import { topicHandlers } from './topics/topicHandlers';

export { api };

export const handlers = [
  api.query('Health', () => HttpResponse.json({ data: { health: { status: 'ok' } } })),
  ...topicHandlers,
  ...exerciseHandlers,
];
