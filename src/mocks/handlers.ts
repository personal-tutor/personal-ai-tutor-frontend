import { HttpResponse } from 'msw/http';
import { api } from './api';
import { exerciseHandlers } from './exercises/exerciseHandlers';
import { chatHandlers } from './topics/chatHandlers';
import { subtopicHandlers } from './topics/subtopicHandlers';
import { topicHandlers } from './topics/topicHandlers';

export { api };

export const handlers = [
  api.query('Health', () => HttpResponse.json({ data: { health: { status: 'ok' } } })),
  ...topicHandlers,
  ...subtopicHandlers,
  ...chatHandlers,
  ...exerciseHandlers,
];
