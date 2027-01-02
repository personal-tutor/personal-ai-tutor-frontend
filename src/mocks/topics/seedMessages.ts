import type { MockMessage } from './chatHandlers';

/** The chats that the mock starts with, oldest message first. */
export const seedMessages: Record<string, MockMessage[]> = {
  checkpointer: [
    { id: 'seed-1', role: 'USER', content: 'Чим interrupt відрізняється від breakpoint?' },
    {
      id: 'seed-2',
      role: 'ASSISTANT',
      content:
        '`breakpoint` задається статично в конфігурації графа. `interrupt` викликається всередині node, коли потрібна відповідь людини.',
      sourceId: 'langgraph-docs',
    },
    { id: 'seed-3', role: 'USER', content: 'А коли це варто застосувати?' },
    {
      id: 'seed-4',
      role: 'ASSISTANT',
      content:
        'Наприклад, перед дією, яку **не можна скасувати**:\n\n- платіж;\n- видалення даних.',
      isFromModelKnowledge: true,
    },
  ],
};
