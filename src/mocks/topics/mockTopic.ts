import type {
  MemoryState,
  SourceKind,
  SubtopicGenerationError,
  SubtopicGenerationStep,
  SubtopicState,
  TopicGenerationError,
  TopicGenerationStep,
  TopicStatus,
} from '@/gql/graphql';

export interface MockSubtopic {
  id: string;
  title: string;
  state: SubtopicState;
  /** Without one, a subtopic with content gets the summary of the mock. */
  summary?: string | null;
  generation?: {
    step: SubtopicGenerationStep | null;
    errorCode: SubtopicGenerationError | null;
  } | null;
  /** How many times the client has asked for the subtopic since its run started. */
  polls?: number;
}

export interface MockSection {
  id: string;
  title: string;
  subtopics: MockSubtopic[];
}

export interface MockSource {
  id: string;
  kind: SourceKind;
  url: string | null;
  approved: boolean;
}

export interface MockGeneration {
  step: TopicGenerationStep | null;
  errorCode: TopicGenerationError | null;
}

export interface MockTopic {
  id: string;
  name: string;
  status: TopicStatus;
  memoryState: MemoryState | null;
  sections: MockSection[];
  planVersion: number;
  sources: MockSource[];
  generation: MockGeneration | null;
}

/** A topic with one section. The subtopic IDs are made from the topic ID. */
export function mockTopic(
  id: string,
  name: string,
  subtopics: [title: string, state: SubtopicState][] = [['Вступ', 'NOT_STARTED']],
  {
    status = 'APPROVED',
    memoryState = null,
    sources = [],
    generation = null,
  }: Partial<MockTopic> = {},
): MockTopic {
  return {
    id,
    name,
    status,
    memoryState,
    planVersion: 1,
    sources,
    generation,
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
