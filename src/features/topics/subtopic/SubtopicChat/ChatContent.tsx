import { SendHorizontal } from 'lucide-react';
import { useId } from 'react';
import button from '@/shared/ui/Button.module.css';
import { ErrorMessage } from '@/shared/ui/ErrorMessage/ErrorMessage';
import { MessagePage } from './MessagePage';
import type { AnswerActions } from './useAnswerActions';
import { MAX_QUESTION, type Question } from './useQuestion';
import styles from './SubtopicChat.module.css';

interface ChatContentProps {
  subtopicId: string;
  question: Question;
  actions: AnswerActions;
  isLimitReached: boolean;
  /** With a keyboard at hand, Enter sends. On a phone it makes a new line. */
  sendsWithEnter: boolean;
}

/** The messages and the field for a question, in the sheet or in the column. */
export function ChatContent({
  subtopicId,
  question,
  actions,
  isLimitReached,
  sendsWithEnter,
}: ChatContentProps) {
  const fieldId = useId();
  const limitId = useId();
  const { field, pending, hasFailed, submit } = question;
  const isSendOff = isLimitReached || pending !== undefined;

  function send() {
    if (!isSendOff) {
      void submit();
    }
  }

  return (
    <>
      {/* Reversed by CSS, so it opens at the newest message and stays there. */}
      <div
        className={styles.scroll}
        role="region"
        aria-label="Повідомлення"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolls by keyboard
        tabIndex={0}
      >
        <div className={styles.thread}>
          <MessagePage
            subtopicId={subtopicId}
            after={null}
            actions={actions}
            isAsking={pending !== undefined}
            limitNoteId={isLimitReached ? limitId : undefined}
          />
          {pending !== undefined && <p className={styles.question}>{pending}</p>}
        </div>
      </div>
      <p role="status" className={styles.note}>
        {pending !== undefined && 'Чекаю на відповідь…'}
      </p>
      {isLimitReached && (
        <p id={limitId} className={styles.note}>
          Чат призупинено: досягнуто місячний ліміт. Повторення вправ працює.
        </p>
      )}
      {hasFailed && !isLimitReached && (
        <ErrorMessage>
          Не вдалося отримати відповідь. Текст залишився, надішліть ще раз.
        </ErrorMessage>
      )}
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <label htmlFor={fieldId} className={styles.hidden}>
          Ваше запитання
        </label>
        <textarea
          {...field}
          id={fieldId}
          className={styles.field}
          rows={1}
          maxLength={MAX_QUESTION}
          placeholder="Ваше запитання"
          // The sent text is emptied after the answer, so it must not change until then.
          readOnly={pending !== undefined}
          onKeyDown={(event) => {
            if (
              sendsWithEnter &&
              event.key === 'Enter' &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              send();
            }
          }}
        />
        <button
          className={[button.primary, styles.send, isLimitReached && styles.off]
            .filter(Boolean)
            .join(' ')}
          type="submit"
          aria-label="Надіслати"
          aria-disabled={isSendOff}
          aria-describedby={isLimitReached ? limitId : undefined}
        >
          <SendHorizontal aria-hidden="true" />
        </button>
      </form>
    </>
  );
}
