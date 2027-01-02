// The summaries of the mock API. Each kind of content can be seen by hand with `pnpm dev:mock`.

const summary = (title: string) => `## Навіщо потрібен ${title}

**Checkpointer** зберігає стан графа після кожного кроку. Тому розмову можна зупинити
й продовжити пізніше з того самого місця.

\`\`\`mermaid
flowchart LR
  start([Старт]) --> plan[Скласти план] --> search[Знайти джерела] --> draft[Написати конспект]
  draft --> check{Перевірка пройдена?}
  check -- так --> save[(Зберегти стан)] --> finish([Кінець])
  check -- ні --> draft
\`\`\`

### Приклад

\`\`\`python
graph = builder.compile(checkpointer=InMemorySaver(), interrupt_before=["human_review"])
graph.invoke({"messages": [("user", "Привіт")]}, {"configurable": {"thread_id": "1"}})
\`\`\`

| Checkpointer | Де зберігає стан | Коли брати |
| --- | --- | --- |
| \`InMemorySaver\` | у пам'яті процесу | тести та приклади |
| \`PostgresSaver\` | у PostgreSQL | застосунок, який працює постійно |

Більше в [документації](https://docs.example.com/guide).
`;

const broken = (title: string) => `## ${title}

Ця діаграма записана з помилкою, тому видно її код:

\`\`\`mermaid
flowchart LR
  A -->
\`\`\`

HTML у тексті не виконується: <img src="x" onerror="alert(1)">
`;

// Diagrams that ask for a picture from outside, which the app must not load.
const pictures = (title: string) => `## ${title}

\`\`\`mermaid
flowchart LR
  A@{ img: "https://tracker.example.com/node.png", label: "Вузол" } --> B["![x](https://tracker.example.com/label.png)"]
\`\`\`

\`\`\`mermaid
---
config:
  imageLabels: true
---
flowchart LR
  C["<img src='https://tracker.example.com/html.png'>"] --> D
\`\`\`

\`\`\`mermaid
---
config:
  themeCSS: "svg { background: url(https://tracker.example.com/css.png) }"
---
flowchart LR
  E["a&nbsp;b<br/>c &amp; d"] --> F
\`\`\`

\`\`\`mermaid
sequenceDiagram
  Alice->>Bob: два<br/>рядки & знаки
\`\`\`
`;

/** The subtopics "Edges" and "State і nodes" of the seed data have the special summaries. */
export function mockSummary(id: string, title: string) {
  if (id === 'edges') {
    return broken(title);
  }
  return id === 'state' ? pictures(title) : summary(title);
}
