import { Link2, Sparkles } from 'lucide-react';
import { lazy, Suspense, useId } from 'react';
import type { SubtopicMessagesQuery } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import { ErrorMessage } from '@/shared/ui/ErrorMessage/ErrorMessage';
import { webAddress } from '@/shared/web/webAddress';
import { sourceName } from '@/features/topics/common/sources';
import type { AnswerAction, AnswerActions } from './useAnswerActions';
import styles from './SubtopicChat.module.css';

// The same component as for the summary, so the text of the AI is shown as safely.
const Markdown = lazy(() => import('../Summary/Summary'));

export type Message = NonNullable<
  SubtopicMessagesQuery['subtopic']['messages']['edges'][number]
>['node'];

const ACTIONS: [action: AnswerAction, label: string, done: string, failure: string][] = [
  [
    'summary',
    'Додати в конспект',
    'Додано в конспект',
    'Не вдалося додати в конспект. Спробуйте ще раз.',
  ],
  ['exercise', 'Зробити вправу', 'Вправу створено', 'Не вдалося зробити вправу. Спробуйте ще раз.'],
];

function Source({ source }: { source: NonNullable<Message['source']> }) {
  const address = webAddress(source.url);
  return (
    <p className={styles.origin}>
      <Link2 aria-hidden="true" />
      <span>
        Джерело теми:{' '}
        {address ? (
          <a href={address.href} target="_blank" rel="noreferrer">
            {sourceName(source)}
          </a>
        ) : (
          sourceName(source)
        )}
      </span>
    </p>
  );
}

interface AnswerProps {
  message: Message;
  actions: AnswerActions;
  limitNoteId: string | undefined;
}

export function Answer({ message, actions, limitNoteId }: AnswerProps) {
  const { id, content, source, isFromModelKnowledge } = message;
  const textId = useId();
  return (
    <div className={styles.answer}>
      <div id={textId}>
        <Suspense fallback={<p>Завантажую відповідь…</p>}>
          <Markdown markdown={content} className={styles.text} />
        </Suspense>
      </div>
      {source && <Source source={source} />}
      {isFromModelKnowledge && (
        <p className={styles.origin}>
          <Sparkles aria-hidden="true" />
          Зі знань моделі, не з джерел теми
        </p>
      )}
      <div className={styles.actions}>
        {ACTIONS.map(([action, label, done]) => {
          const state = actions.stateOf(id, action);
          // A new exercise is written by the model, which the limit stops.
          const isPaused = action === 'exercise' && limitNoteId !== undefined && state !== 'done';
          return (
            <button
              key={action}
              className={[
                button.secondary,
                state === 'done' && styles.done,
                isPaused && styles.paused,
              ]
                .filter(Boolean)
                .join(' ')}
              type="button"
              // Not `disabled`, which would drop the focus of a keyboard user.
              aria-disabled={state === 'running' || state === 'done' || isPaused}
              // Each answer has the same buttons: its text tells them apart.
              aria-describedby={isPaused ? `${textId} ${limitNoteId}` : textId}
              onClick={() => {
                if (!isPaused) {
                  void actions.run(id, action);
                }
              }}
            >
              {state === 'done' ? done : label}
            </button>
          );
        })}
      </div>
      {ACTIONS.map(([action, , , failure]) =>
        actions.stateOf(id, action) === 'failed' ? (
          <ErrorMessage key={action}>{failure}</ErrorMessage>
        ) : null,
      )}
    </div>
  );
}
