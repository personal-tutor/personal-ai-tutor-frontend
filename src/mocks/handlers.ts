import { api } from './api';
import { exerciseHandlers } from './exercises/exerciseHandlers';
import { todayHandlers } from './today/todayHandlers';
import { subtopicHandlers } from './topics/subtopicHandlers';
import { topicHandlers } from './topics/topicHandlers';

export { api };

export const handlers = [
  ...todayHandlers,
  ...topicHandlers,
  ...subtopicHandlers,
  ...exerciseHandlers,
];
