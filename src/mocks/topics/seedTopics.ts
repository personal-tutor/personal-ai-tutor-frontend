import { mockTopic, type MockTopic } from './mockTopic';

const langGraph: MockTopic = {
  id: 'langgraph',
  name: 'LangGraph',
  status: 'APPROVED',
  memoryState: 'FADING',
  planVersion: 1,
  sources: [
    {
      id: 'langgraph-docs',
      kind: 'OFFICIAL_DOC',
      url: 'https://docs.example.com/guide',
      approved: true,
    },
    { id: 'langgraph-notes', kind: 'TEXT', url: null, approved: true },
  ],
  generation: null,
  sections: [
    {
      id: 'langgraph-basics',
      title: 'Основи',
      subtopics: [
        { id: 'state', title: 'State і nodes', state: 'PASSED' },
        { id: 'edges', title: 'Edges', state: 'FADING' },
      ],
    },
    {
      id: 'langgraph-control',
      title: 'Керування виконанням',
      subtopics: [
        { id: 'checkpointer', title: 'Checkpointer', state: 'READY' },
        { id: 'interrupts', title: 'Interrupts', state: 'GENERATING' },
      ],
    },
    {
      id: 'langgraph-agents',
      title: 'Агенти',
      subtopics: [
        { id: 'tools', title: 'Tools', state: 'NOT_STARTED' },
        {
          id: 'subgraphs',
          title: 'Subgraphs',
          state: 'NOT_STARTED',
          generation: { step: null, errorCode: 'GENERATION_FAILED' },
        },
      ],
    },
  ],
};

// The monthly limit stopped the generation of its second subtopic.
const terraform = mockTopic(
  'terraform',
  'Terraform',
  [
    ['State', 'PASSED'],
    ['Modules', 'NOT_STARTED'],
  ],
  { memoryState: 'GAP' },
);
Object.assign(terraform.sections[0]?.subtopics[1] ?? {}, {
  generation: { step: null, errorCode: 'MONTHLY_LIMIT_REACHED' },
});

// More than one page, to check "Показати ще" by hand.
const olderTopics = Array.from({ length: 21 }, (_, index) =>
  mockTopic(`older-${String(index + 1)}`, `Давня тема ${String(index + 1)}`),
);

export const seedTopics: MockTopic[] = [
  langGraph,
  mockTopic(
    'graphql',
    'GraphQL',
    [
      ['Schema', 'PASSED'],
      ['Resolvers', 'PASSED'],
      ['Subscriptions', 'NOT_STARTED'],
    ],
    { memoryState: 'LEARNED' },
  ),
  terraform,
  mockTopic('kubernetes', 'Kubernetes', [['Pods', 'NOT_STARTED']], {
    status: 'DRAFT',
    sources: [
      {
        id: 'kubernetes-docs',
        kind: 'OFFICIAL_DOC',
        url: 'https://kubernetes.io/docs/',
        approved: true,
      },
    ],
  }),
  ...olderTopics,
  mockTopic('docker', 'Docker', [['Images', 'PASSED']], { status: 'ARCHIVED' }),
  mockTopic('rest', 'REST API', [['Методи', 'PASSED']], { status: 'ARCHIVED' }),
];
