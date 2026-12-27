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

# UI and UX

**Status:** draft. Screens are not generated or tried yet.

## Principles

1. **One main action per screen.** A 5 minute session starts with one tap.
2. **Calm reading, fast answering.** Summaries look like a good book page; exercises react at once.
3. **Show how well it is remembered.** The memory state (learned, fading, gap) looks the same everywhere. It is the one strong visual idea of the app.
4. **No guilt.** The app shows what to do now, not a large number of missed reviews.
5. **Nothing is lost silently.** Errors say what happened and what to do.

## Design tokens

| Token | Light | Dark |
|---|---|---|
| background | `#F6F7F9` | `#121722` |
| surface | `#FFFFFF` | `#1B2231` |
| text | `#1A2130` | `#E7EAF0` |
| muted text | `#5A6478` | `#A3ADC2` |
| primary | `#2B4C9B` | `#8FB0FF` |
| on primary | `#FFFFFF` | `#121722` |
| learned | `#1F7A4D` | `#6FCF97` |
| fading | `#8A5A00` | `#E8B04B` |
| gap, error | `#B3382C` | `#FF8A7A` |

All text colours have a contrast of at least 4.5:1 on background and surface. The theme follows the system setting.

- **Fonts** (all support Cyrillic): IBM Plex Sans for the interface, Literata for summaries, JetBrains Mono for code only.
- **Type scale:** 14, 16, 18, 22, 28 px. Body text is at least 16 px; summaries 18 px with line height 1.6 and at most 70 characters in a line.
- **Spacing:** steps of 4 px. **Corners:** 8 px for controls, 12 px for panels.
- **Memory state:** colour, icon and word together, never colour alone.

## Layout and navigation

| Width | Navigation | Content |
|---|---|---|
| Below 600 px | bottom bar | one column |
| 600 to 1023 px | side rail | one column, centred |
| From 1024 px | side menu | two columns where useful (summary and chat) |

Four sections: **Сьогодні** (start), **Теми**, **Помилки**, **Збережене**. The bar is hidden during an exercise, so that the screen has one task.

## Screens

### Сьогодні

- Main button "Повторити (N)", N is at most 10. Under it the expected time.
- "Далі вивчати": the next subtopic.
- After a session: "Ще 10" if something is due, and what was answered well or badly.
- Missed reviews are spread over days; the screen shows only today's part.

### Exercise

- Top: close, progress "3 з 10", save.
- A menu holds edit, delete and regenerate. Delete asks to confirm.
- **Quiz:** options are large buttons. The first wrong choice is marked and the hint appears. After the second wrong choice the correct answer, the explanation and the documentation link appear. "Далі" moves on; the screen never moves on by itself.
- **Card:** "Показати відповідь", then "Не знаю", "Важко", "Знаю" at the bottom, under the thumb.
- **Keyboard:** 1 to 4 choose, Space shows the answer, Enter continues, Esc closes.
- Closing in the middle keeps finished exercises; the current one is not saved.

### Теми

A list of topics: name, progress (passed subtopics of all), memory state, status. Button "Нова тема".

### New topic

1. Name, optional links and pasted text.
2. Search in progress: the current step is shown; the user can leave and come back.
3. Sources (tick or untick) and the plan by sections: remove, add, reorder. Reordering works by dragging and with "up" and "down" buttons.
4. "Затвердити план". Nothing is generated before this.

### Topic

The plan by sections, each subtopic with its state: not started, generating, ready, passed, fading. The next subtopic is highlighted. Menu: archive, delete (with a warning).

### Subtopic

- Summary with diagrams, examples and source links. A wide diagram or code block scrolls inside itself, not the page.
- Button "Пройти квіз".
- **Chat:** a bottom sheet on a phone, a right column on a wide screen. An answer shows its source and has "Додати в конспект" and "Зробити вправу". An answer from the model's own knowledge is marked.

### Помилки

Open mistakes first, then closed ones. Each shows the question, the subtopic and what is left to close it. Actions: "Повторити", "Обговорити".

### Збережене

Saved exercises with a filter by topic. Actions: open, "Обговорити", remove from saved.

## States

Every data view has loading, empty and error states.

| Case | What the user sees |
|---|---|
| Loading | a placeholder in the shape of the content |
| No topics | "Додайте першу тему" and the button |
| Nothing to repeat | "На сьогодні все" and the next subtopic |
| Generating | the step and that it is safe to leave |
| Generation failed | the reason and "Спробувати ще раз" |
| Monthly limit reached | what is paused (generation, chat) and what still works |
| Sign-in session ended | "Увійти знову", keeping the current screen |
| No network | a clear message; step A does not work offline |

## Accessibility

- Semantic HTML, full keyboard use, visible focus, labels on inputs.
- Touch targets at least 48 px.
- The result of an answer is announced to screen readers.
- Motion only answers an action of the user, and is off when the system asks to reduce motion.
- Each diagram has a text description.

## Words in the interface

Ukrainian with English technical terms. Buttons say what happens ("Затвердити план", not "Ок"). An action keeps one name everywhere. Messages do not apologise and do not blame.

## Screen generation (Stitch)

Four mobile screens in the light theme, with the tokens above: "Сьогодні", quiz after a wrong choice, plan approval, subtopic. The dark theme and wide screens follow after the style is chosen.
