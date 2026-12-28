# Frontend design

The product and the architecture are described in the [main design](https://github.com/personal-tutor/claude-kit/blob/main/docs/product/ai-tutor-design.md). What the app does in v1.0 step A is in the [user flows](https://github.com/personal-tutor/claude-kit/blob/main/docs/product/learning-core-design.md). This file holds what concerns only the frontend.

## Stack

- React SPA built with Vite and TypeScript.
- PWA, so it can be installed on an Android phone.
- Talks to the Nest.js backend with GraphQL.

## Where it runs

The built SPA is served by the same Cloud Run service as Nest.js. Access is controlled by IAP (see the [infrastructure design](https://github.com/personal-tutor/personal-ai-tutor-infrastructure/blob/main/docs/design.md)).

## Rules

- Works on a computer and a phone, for short (5 minute) and long sessions.
- Exercise code runs in the browser. When a server is needed, it runs in a server sandbox.
- Diagrams are drawn with Mermaid.
- The topic map starts as a list with colours.

## To check early

- PWA together with IAP: installing on Android, and what happens when the session ends.
- Mermaid needs real colour values for its theme: how to pass it the CSS variables.

# UI and UX

**Status:** draft. The screens of step A are generated in Stitch (project "Personal AI Tutor: learning core") and reviewed; the theme is chosen. Step B, desktop and the exercise sketches of stage 2 are generated and reviewed too. Nothing is tried in code yet.

## Principles

1. **One main action per screen.** A 5 minute session starts with one tap.
2. **Calm reading, fast answering.** Summaries look like a good book page; exercises react at once.
3. **Show how well it is remembered.** The memory state (learned, fading, gap) looks the same everywhere. It is the one strong visual idea of the app.
4. **No guilt.** The app shows what to do now, not a large number of missed reviews.
5. **Nothing is lost silently.** Errors say what happened and what to do.

## Design tokens

The theme is "Папір": warm paper with an ink blue accent, like an e-reader.

All colours are CSS variables in one theme file. Components use the variables only, never a hex value, so a theme can be changed or added in one place.

```css
:root {
  color-scheme: light dark;

  --color-bg: light-dark(#f7f2e8, #1a1714);
  --color-surface: light-dark(#fffcf5, #24201b);
  --color-border: light-dark(#e5ddcb, #38322b);
  --color-text: light-dark(#2b2620, #ede6da);
  --color-text-muted: light-dark(#665c4e, #b5aa99);
  --color-primary: light-dark(#2f4a7a, #9db8ec);
  --color-on-primary: light-dark(#ffffff, #1a1714);
  --color-primary-soft: color-mix(in srgb, var(--color-primary) 12%, var(--color-surface));

  --color-learned: light-dark(#1f7a4d, #6fcf97);
  --color-fading: light-dark(#8a5a00, #e8b04b);
  --color-gap: light-dark(#b3382c, #ff8a7a);
}

/* A manual choice, if a switch is added later. Without it the system setting wins. */
:root[data-theme='light'] {
  color-scheme: light;
}
:root[data-theme='dark'] {
  color-scheme: dark;
}
```

A new theme is one more block that overrides these variables, for example `:root[data-palette='graphite']`.

Text and state colours have a contrast of at least 4.5:1 on background and surface.

- **Fonts** (all support Cyrillic): IBM Plex Sans for the interface, Literata for summaries, JetBrains Mono for code only.
- **Type scale:** 14, 16, 18, 22, 28 px. Body text is at least 16 px; summaries 18 px with line height 1.6 and at most 70 characters in a line.
- **Spacing:** steps of 4 px. **Corners:** 8 px for controls, 12 px for panels.
- **Memory state:** colour, icon and word together, never colour alone.

## Layout and navigation

| Width          | Navigation | Content                                     |
| -------------- | ---------- | ------------------------------------------- |
| Below 600 px   | bottom bar | one column                                  |
| 600 to 1023 px | side rail  | one column, centred                         |
| From 1024 px   | side menu  | two columns where useful (summary and chat) |

Four sections: **Сьогодні** (start), **Теми**, **Бібліотека**, **Прогрес**. Settings open from an icon at the top. The bar is hidden during an exercise, so that the screen has one task.

## App map

The map shows where later features go, so that the navigation does not change. Step A and step B are designed.

| Place      | Step A                                     | Later                                                                                 |
| ---------- | ------------------------------------------ | ------------------------------------------------------------------------------------- |
| Сьогодні   | repetition, next subtopic                  | weekly summary card (stage 2)                                                         |
| Теми       | list, plan, subtopic, chat                 | sessions and study notes of a topic (step B), branches (v1.1)                         |
| Бібліотека | mistakes, saved exercises                  | all sessions with search (step B), summaries to download (step B), podcasts (stage 3) |
| Прогрес    | repeated this week, topics by memory state | topic map (step B), weekly summaries (stage 2)                                        |
| Settings   | spend and limit                            | agent memory (step B), Telegram, language, career module switch (stage 4)             |

A session belongs to a topic, so there is no separate section for chats. The career module gets its own section only when it is on.

New exercise types (code, diagram, open answer, case) use the same frame as a quiz: the top bar, the question, an answer area that depends on the type, then the result with the explanation. Only the answer area is new for each type.

## Screens

### Сьогодні

- Main button "Повторити (N)", N is at most 10. Under it the expected time.
- "Далі вивчати": the next subtopic.
- After a session: "Ще 10" if something is due, and what was answered well or badly.
- Missed reviews are spread over days; the screen shows only today's part.

### Exercise

- Top: close, progress "3 з 10", save. A thin progress bar under it.
- A menu holds edit, delete and regenerate. Delete asks to confirm.
- **Quiz:** options are large buttons. The first wrong choice is marked and the hint appears. After the second wrong choice the correct answer, the explanation and the documentation link appear. "Далі" moves on; the screen never moves on by itself.
- **Card:** the question stays at the top, the answer appears under it. "Показати відповідь", then "Не знаю", "Важко", "Знаю" at the bottom, under the thumb.
- **Open answer and case (stage 2):** the agent gives feedback: what is right, what is missing and a documentation link. It suggests "Не знаю", "Важко" or "Знаю"; that button is already selected, and the user confirms or changes it with one tap.
- **Keyboard:** 1 to 4 choose, Space shows the answer, Enter continues, Esc closes.
- Closing in the middle keeps finished exercises; the current one is not saved.

### Теми

A list of topics: name, progress (passed subtopics of all), memory state, status. Button "Нова тема".

### New topic

1. Name, optional links and pasted text.
2. Search in progress: the current step is shown; the user can leave and come back.
3. Sources (tick or untick) and the plan by sections: remove, add, reorder. Reordering works with "up" and "down" buttons, always visible; dragging is added on a wide screen only.
4. "Затвердити план". Nothing is generated before this.

### Topic

The plan by sections, each subtopic with its state: not started, generating, ready, passed, fading. The next subtopic is highlighted and marked "Далі". A main button at the bottom, "Вчити: <subtopic>", opens it. Menu: "Редагувати план" (the approval screen with a "Зберегти" button; removing a passed subtopic warns first; if the sources of the topic do not cover a new subtopic, the agent looks for more official documentation and the user confirms it before generation), archive, delete (with a warning).

### Subtopic

- Summary with diagrams, examples and source links. A wide diagram or code block scrolls inside itself, not the page.
- Button "Пройти квіз".
- **Not generated yet** (the user opened a subtopic ahead of the queue): opening it generates nothing. The screen says so and has the button "Згенерувати зараз", so a wrong tap costs nothing. The usual queue (current and next) does not change. When the monthly limit is reached, the button is off and the screen says why.
- **Chat:** opens from an icon in the top bar, so nothing covers the text. It is a bottom sheet on a phone, a right column on a wide screen. An answer shows its source and has "Додати в конспект" and "Зробити вправу". An answer from the model's own knowledge is marked.

### Бібліотека

Two tabs.

- **Помилки:** open mistakes first, then closed ones. Each shows the question, the subtopic and what is left to close it. One main button, "Повторити помилки (N)", N is at most 10. A tap on a mistake opens that one exercise; each has "Обговорити".
- **Збережене:** saved exercises with a filter by topic. Actions: open, "Обговорити", remove from saved.

### Прогрес

Exercises repeated in the last 7 days, and topics grouped by memory state. The chart uses one colour and marks today. No AI is needed.

### Settings

The spend of this month against the limit, for example "$1.20 із $5".

## Step B: sessions, memory, topic map

The data and the behaviour are in [topics and sessions](https://github.com/personal-tutor/claude-kit/blob/main/docs/product/topics-sessions-design.md).

- **Topic page** gets three tabs: "План" (default, with the "Вчити" button), "Сесії", "Нотатки".
- **Session list:** a card for each session with title, subtopics, weak spots and date. Search field on top, "Нова сесія" at the bottom.
- **Session chat:** full screen. The top bar has a menu, on a phone and on a computer: the answer mode, "Редагувати картку" (a bottom sheet) and "Видалити сесію".
- **Answer mode:** "З перевірочним запитанням" (default), "Лише відповідь", "Поясни мені".
- **Sources in answers:** a topic source, official documentation (marked, with "Додати в джерела") or the model's own knowledge (marked).
- **Offers in the chat** use one card with two buttons, for example "Додати підтему в план". After "no" it is not asked again. Version 1.1 uses the same card for a branch, a new topic and a topic link. A branch is a new session, not a new subtopic, so its card says "Це вже про Store. Обговорити в окремій сесії?" with "Нова сесія" and "Ні, тут".
- **Delete a session:** asks to confirm and says that notes and cards made from it stay.
- **Study notes:** "Читати" opens the topic document as a reading page, like a summary.
- **Desktop session:** three columns: menu, session list, chat.
- **Search across sessions:** a third tab "Сесії" in Бібліотека.
- **Memory:** notes about a topic are in the "Нотатки" tab, notes about the user are in Settings. Each note can be edited and deleted.
- **Topic map:** a list of topics and subtopics with their memory state, opened from Прогрес. No graph drawing.

## Desktop

- From 1024 px: side menu. A summary and its chat are two columns, and the chat column can be closed.
- An exercise is one narrow centred column without the menu, with key hints (1 to 4, Space, Enter, Esc).

## States

Every data view has loading, empty and error states.

| Case                  | What the user sees                                     |
| --------------------- | ------------------------------------------------------ |
| Loading               | a placeholder in the shape of the content              |
| No topics             | "Додайте першу тему" and the button                    |
| Nothing to repeat     | "На сьогодні все" and the next subtopic                |
| Generating            | the step and that it is safe to leave                  |
| Generation failed     | the reason and "Спробувати ще раз"                     |
| Monthly limit reached | what is paused (generation, chat) and what still works |
| Sign-in session ended | "Увійти знову", keeping the current screen             |
| No network            | a clear message; step A does not work offline          |

## Accessibility

- Semantic HTML, full keyboard use, visible focus, labels on inputs.
- Touch targets at least 48 px.
- The result of an answer is announced to screen readers.
- Motion only answers an action of the user, and is off when the system asks to reduce motion.
- Each diagram has a text description.

## Words in the interface

Ukrainian with English technical terms. Buttons say what happens ("Затвердити план", not "Ок"). An action keeps one name everywhere. Messages do not apologise and do not blame.

## Screen generation (Stitch)

Stitch screens show how a screen should look. They are not the source of truth: colours come from the tokens above, and the top bar and navigation are shared components, the same on every screen. The top bar has the title on the left and no logo; the active navigation item has a `--color-primary-soft` background.
