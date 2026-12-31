import type { MemoryState, SubtopicState, TopicStatus } from '@/gql/graphql';

export interface MockSubtopic {
  id: string;
  title: string;
  state: SubtopicState;
}

export interface MockSection {
  id: string;
  title: string;
  subtopics: MockSubtopic[];
}

export interface MockTopic {
  id: string;
  name: string;
  status: TopicStatus;
  memoryState: MemoryState | null;
  sections: MockSection[];
}

/** A topic with one section. The subtopic IDs are made from the topic ID. */
export function mockTopic(
  id: string,
  name: string,
  subtopics: [title: string, state: SubtopicState][] = [['Вступ', 'NOT_STARTED']],
  { status = 'APPROVED', memoryState = null }: Partial<MockTopic> = {},
): MockTopic {
  return {
    id,
    name,
    status,
    memoryState,
    sections: [
      {
        id: `${id}-section`,
        title: 'Основи',
        subtopics: subtopics.map(([title, state], index) => ({
          id: `${id}-${String(index + 1)}`,
          title,
          state,
        })),
      },
    ],
  };
}
