import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import type { MessageRole } from '@/gql/graphql';
import { api } from '../api';
import { seedMessages } from './seedMessages';
import { findMockSubtopic } from './topicHandlers';

export interface MockMessage {
  id: string;
  role: MessageRole;
  content: string;
  /** A source of the topic. Empty for a question and for model knowledge. */
  sourceId?: string;
  isFromModelKnowledge?: boolean;
}

const PAGE_SIZE = 20;

// The changes live in memory, so a reload of the page brings the seed chats back.
let chats = structuredClone(seedMessages);
let created = 0;
let isLimitReached = false;
const failed = new Set<string>();

export function setMockChat(
  messages: Record<string, MockMessage[]>,
  { limitReached = false } = {},
) {
  chats = structuredClone(messages);
  created = 0;
  isLimitReached = limitReached;
  failed.clear();
}

export function resetMockChat() {
  setMockChat(seedMessages);
}

// One response type for both outcomes, which the types of the MSW handlers need.
function answer(field: string, value: unknown) {
  return HttpResponse.json<{ data?: Record<string, unknown>; errors?: { message: string }[] }>(
    value ? { data: { [field]: value } } : { errors: [{ message: 'Refused' }] },
  );
}

function asMessage(subtopicId: string, message: MockMessage) {
  const source = findMockSubtopic(subtopicId)?.topic.sources.find(
    (item) => item.id === message.sourceId,
  );
  return {
    __typename: 'Message',
    id: message.id,
    role: message.role,
    content: message.content,
    isFromModelKnowledge: message.isFromModelKnowledge ?? false,
    source: source ? { __typename: 'Source', ...source } : null,
  };
}

/** Newest first, as the backend gives them. The cursor is the ID of the message. */
function messagesPage(id: string, after: unknown) {
  const newest = [...(chats[id] ?? [])].reverse();
  const start = after ? newest.findIndex((message) => message.id === after) + 1 : 0;
  const page = newest.slice(start, start + PAGE_SIZE);
  return {
    __typename: 'MessageConnection',
    edges: page.map((message) => ({
      __typename: 'MessageEdge',
      node: asMessage(id, message),
    })),
    pageInfo: {
      __typename: 'PageInfo',
      hasNextPage: start + PAGE_SIZE < newest.length,
      endCursor: page.at(-1)?.id ?? null,
    },
  };
}

/**
 * For checks by hand and in the browser: a question with «помилка» fails the first time, and one
 * with «ліміт» reaches the monthly limit. One with «власн» is answered from the model's knowledge.
 */
function ask(subtopicId: string, text: string) {
  const found = findMockSubtopic(subtopicId);
  isLimitReached ||= text.includes('ліміт');
  if (!found || isLimitReached) {
    return undefined;
  }
  if (text.includes('помилка') && !failed.has(text)) {
    failed.add(text);
    return undefined;
  }
  created += 1;
  const source = found.topic.sources.find((item) => item.approved);
  const isFromModelKnowledge = text.includes('власн') || !source;
  const reply: MockMessage = {
    id: `answer-${String(created)}`,
    role: 'ASSISTANT',
    content: `Відповідь на запитання «${text}».`,
    ...(isFromModelKnowledge ? { isFromModelKnowledge } : { sourceId: source.id }),
  };
  (chats[subtopicId] ??= []).push(
    { id: `question-${String(created)}`, role: 'USER', content: text },
    reply,
  );
  return asMessage(subtopicId, reply);
}

function findAnswer(messageId: unknown) {
  for (const [subtopicId, messages] of Object.entries(chats)) {
    const message = messages.find((item) => item.id === messageId && item.role === 'ASSISTANT');
    if (message) {
      return { subtopicId, message };
    }
  }
  return undefined;
}

function saveToSummary(messageId: unknown) {
  const found = findAnswer(messageId);
  const subtopic = found && findMockSubtopic(found.subtopicId)?.subtopic;
  if (!subtopic) {
    return undefined;
  }
  const summary = subtopic.summary ?? `## ${subtopic.title}`;
  subtopic.summary = `${summary}\n\n${found.message.content}`;
  return { __typename: 'Subtopic', id: subtopic.id, summary: subtopic.summary };
}

export const chatHandlers = [
  api.query('SubtopicMessages', ({ variables }) => {
    const id = String(variables.id);
    return answer(
      'subtopic',
      findMockSubtopic(id) && {
        __typename: 'Subtopic',
        id,
        messages: messagesPage(id, variables.after),
      },
    );
  }),
  api.query('Usage', () => answer('usage', { __typename: 'Usage', isLimitReached })),
  api.mutation('AskQuestion', async ({ variables }) => {
    // The backend waits for the model.
    await delay();
    return answer('askQuestion', ask(String(variables.subtopicId), String(variables.text)));
  }),
  api.mutation('SaveAnswerToSummary', ({ variables }) =>
    answer('saveAnswerToSummary', saveToSummary(variables.messageId)),
  ),
  api.mutation('CreateExerciseFromAnswer', ({ variables }) => {
    const isAllowed = !isLimitReached && findAnswer(variables.messageId);
    return answer(
      'createExerciseFromAnswer',
      isAllowed && { __typename: 'Exercise', id: `from-${String(variables.messageId)}` },
    );
  }),
];
