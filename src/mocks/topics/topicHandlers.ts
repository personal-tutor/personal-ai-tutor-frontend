import { HttpResponse } from 'msw/http';
import { api } from '../api';
import type { MockSubtopic, MockTopic } from './mockTopic';
import { seedTopics } from './seedTopics';

// The changes live in memory, so a reload of the page brings the seed topics back.
let topics = structuredClone(seedTopics);

export function setMockTopics(next: MockTopic[]) {
  topics = structuredClone(next);
}

export function resetMockTopics() {
  setMockTopics(seedTopics);
}

const STUDY_STATES = new Set(['NOT_STARTED', 'GENERATING', 'READY']);
const PASSED_STATES = new Set(['PASSED', 'FADING']);

const asSubtopic = (subtopic: MockSubtopic) => ({ __typename: 'Subtopic', ...subtopic });

function asTopic(topic: MockTopic) {
  const subtopics = topic.sections.flatMap((section) => section.subtopics);
  const next =
    topic.status === 'APPROVED'
      ? subtopics.find((subtopic) => STUDY_STATES.has(subtopic.state))
      : undefined;
  return {
    __typename: 'Topic',
    id: topic.id,
    name: topic.name,
    status: topic.status,
    memoryState: topic.memoryState,
    subtopicCount: subtopics.length,
    passedSubtopicCount: subtopics.filter((subtopic) => PASSED_STATES.has(subtopic.state)).length,
    nextSubtopic: next ? asSubtopic(next) : null,
    sections: topic.sections.map((section) => ({
      __typename: 'Section',
      ...section,
      subtopics: section.subtopics.map(asSubtopic),
    })),
  };
}

// The cursor of a topic is its ID.
function page(list: MockTopic[], { first, after }: Record<string, unknown>) {
  const start = typeof after === 'string' ? list.findIndex((topic) => topic.id === after) + 1 : 0;
  const size = typeof first === 'number' ? first : 20;
  const shown = list.slice(start, start + size);
  return {
    __typename: 'TopicConnection',
    totalCount: list.length,
    edges: shown.map((topic) => ({
      __typename: 'TopicEdge',
      cursor: topic.id,
      node: asTopic(topic),
    })),
    pageInfo: {
      __typename: 'PageInfo',
      endCursor: shown.at(-1)?.id ?? null,
      hasNextPage: start + size < list.length,
    },
  };
}

// One response type for both outcomes, which the types of the MSW handlers need.
function answer(field: string, value: unknown) {
  return HttpResponse.json<{ data?: Record<string, unknown>; errors?: { message: string }[] }>(
    value ? { data: { [field]: value } } : { errors: [{ message: 'Topic not found' }] },
  );
}

const isArchived = (topic: MockTopic) => topic.status === 'ARCHIVED';

/** Gives the changed topic, or nothing when there is no such topic. */
function changeStatus(id: unknown, status: MockTopic['status']) {
  const topic = topics.find((item) => item.id === id);
  if (!topic) {
    return undefined;
  }
  topic.status = status;
  return asTopic(topic);
}

export const topicHandlers = [
  api.query('Topics', ({ variables }) => {
    const active = topics.filter((topic) => !isArchived(topic));
    return HttpResponse.json({ data: { topics: page(active, variables) } });
  }),
  api.query('ArchivedTopics', ({ variables }) => {
    const archived = topics.filter(isArchived);
    return HttpResponse.json({ data: { archivedTopics: page(archived, variables) } });
  }),
  api.query('Topic', ({ variables }) => {
    const topic = topics.find((item) => item.id === variables.id);
    return answer('topic', topic && asTopic(topic));
  }),
  api.mutation('ArchiveTopic', ({ variables }) =>
    answer('archiveTopic', changeStatus(variables.id, 'ARCHIVED')),
  ),
  api.mutation('RestoreTopic', ({ variables }) =>
    answer('restoreTopic', changeStatus(variables.id, 'APPROVED')),
  ),
  api.mutation('DeleteTopic', ({ variables }) => {
    const deleted = topics.find((topic) => topic.id === variables.id);
    topics = topics.filter((topic) => topic !== deleted);
    return answer('deleteTopic', deleted?.id);
  }),
];
