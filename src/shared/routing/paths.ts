// Addresses of the pages. In shared/, because features link to each other's pages.
export const paths = {
  today: '/',
  topics: '/topics',
  newTopic: '/topics/new',
  topicArchive: '/topics/archive',
  topicPattern: '/topics/:topicId',
  topic: (topicId: string) => `/topics/${topicId}`,
  planEditPattern: '/topics/:topicId/plan',
  planEdit: (topicId: string) => `/topics/${topicId}/plan`,
  subtopicPattern: '/topics/:topicId/subtopics/:subtopicId',
  subtopic: (topicId: string, subtopicId: string) => `/topics/${topicId}/subtopics/${subtopicId}`,
  quizPattern: '/topics/:topicId/subtopics/:subtopicId/quiz',
  quiz: (topicId: string, subtopicId: string) => `/topics/${topicId}/subtopics/${subtopicId}/quiz`,
  repeat: '/repeat',
  library: '/library',
  progress: '/progress',
  settings: '/settings',
} as const;
