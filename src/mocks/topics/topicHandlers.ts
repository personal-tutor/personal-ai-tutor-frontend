import { HttpResponse } from 'msw/http';
import { api } from '../api';
import type { CreateTopicInput, UpdatePlanInput } from '@/gql/graphql';
import { advance, failureOf, type MockRun } from './mockGeneration';
import type { MockSubtopic, MockTopic } from './mockTopic';
import { seedTopics } from './seedTopics';

// The changes live in memory, so a reload of the page brings the seed topics back.
let topics = structuredClone(seedTopics);
const runs = new Map<string, MockRun>();
let created = 0;

export function setMockTopics(next: MockTopic[]) {
  topics = structuredClone(next);
  runs.clear();
  created = 0;
}

export function resetMockTopics() {
  setMockTopics(seedTopics);
}

export function findMockSubtopic(id: unknown) {
  for (const topic of topics) {
    const subtopic = topic.sections
      .flatMap((section) => section.subtopics)
      .find((item) => item.id === id);
    if (subtopic) {
      return { topic, subtopic };
    }
  }
  return undefined;
}

const STUDY_STATES = new Set(['NOT_STARTED', 'GENERATING', 'READY']);
const PASSED_STATES = new Set(['PASSED', 'FADING']);

const asSubtopic = ({ id, title, state }: MockSubtopic) => ({
  __typename: 'Subtopic',
  id,
  title,
  state,
});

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
    planVersion: topic.planVersion,
    generation: topic.generation && { __typename: 'TopicGeneration', ...topic.generation },
    sources: topic.sources.map((source) => ({ __typename: 'Source', ...source })),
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

function createTopic(input: CreateTopicInput) {
  created += 1;
  const topic: MockTopic = {
    id: `new-${String(created)}`,
    name: input.name,
    status: 'GENERATING',
    memoryState: null,
    sections: [],
    planVersion: 1,
    sources: [],
    generation: { step: 'SEARCHING_SOURCES', errorCode: null },
  };
  topics.unshift(topic);
  runs.set(topic.id, { polls: 0, failure: failureOf(input.name), input });
  return asTopic(topic);
}

/** Starts a failed run again, which then succeeds. The monthly limit refuses it. */
function retry(id: unknown) {
  const topic = topics.find((item) => item.id === id);
  const errorCode = topic?.generation?.errorCode;
  if (!topic || !errorCode || errorCode === 'MONTHLY_LIMIT_REACHED') {
    return undefined;
  }
  const input = runs.get(topic.id)?.input ?? { name: topic.name, links: [] };
  runs.set(topic.id, { polls: 0, failure: null, input });
  topic.generation = { step: 'SEARCHING_SOURCES', errorCode: null };
  return asTopic(topic);
}

/** Refused when the client has read an older plan. */
function updatePlan(id: unknown, input: UpdatePlanInput) {
  const topic = topics.find((item) => item.id === id);
  if (topic?.planVersion !== input.planVersion) {
    return undefined;
  }
  topic.planVersion += 1;
  const newId = (place: string) => `${topic.id}-${String(topic.planVersion)}-${place}`;
  topic.sections = input.sections.map((section, at) => ({
    id: String(section.id ?? newId(String(at))),
    title: section.title,
    subtopics: section.subtopics.map((subtopic, index) => ({
      id: String(subtopic.id ?? newId(`${String(at)}-${String(index)}`)),
      title: subtopic.title,
      state: 'NOT_STARTED',
    })),
  }));
  for (const source of topic.sources) {
    source.approved = input.approvedSourceIds.map(String).includes(source.id);
  }
  return asTopic(topic);
}

function approvePlan(id: unknown, planVersion: unknown) {
  const topic = topics.find((item) => item.id === id);
  return topic?.planVersion === planVersion ? changeStatus(id, 'APPROVED') : undefined;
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

export function mockTopicCount() {
  return topics.filter((topic) => !isArchived(topic)).length;
}

/** The next subtopic of the newest topic that still has one to study. */
export function nextMockSubtopic() {
  for (const topic of topics) {
    const { nextSubtopic } = asTopic(topic);
    if (nextSubtopic) {
      return { ...nextSubtopic, topic: { __typename: 'Topic', id: topic.id, name: topic.name } };
    }
  }
  return null;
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
    const run = topic && runs.get(topic.id);
    if (topic && run) {
      advance(topic, run);
    }
    return answer('topic', topic && asTopic(topic));
  }),
  api.mutation('CreateTopic', ({ variables }) =>
    answer('createTopic', createTopic(variables.input as CreateTopicInput)),
  ),
  api.mutation('RetryTopicGeneration', ({ variables }) =>
    answer('retryTopicGeneration', retry(variables.id)),
  ),
  api.mutation('UpdatePlan', ({ variables }) =>
    answer('updatePlan', updatePlan(variables.id, variables.input as UpdatePlanInput)),
  ),
  api.mutation('ApprovePlan', ({ variables }) =>
    answer('approvePlan', approvePlan(variables.id, variables.planVersion)),
  ),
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
