import { useState } from 'react';
import { useQuery } from 'urql';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import { Answer } from './Answer';
import { MESSAGES_CONTEXT } from './chatContext';
import { SubtopicMessagesQuery } from './chatOperations';
import type { AnswerActions } from './useAnswerActions';
import styles from './SubtopicChat.module.css';

interface MessagePageProps {
  subtopicId: string;
  after: string | null;
  actions: AnswerActions;
  /** A question is on its way, and shown under the messages. */
  isAsking: boolean;
  /** The note about the monthly limit, when it is reached. */
  limitNoteId: string | undefined;
}

/**
 * One page of the chat, and after "Показати раніші" the older one above it. The API gives the
 * newest first. Each page takes its cursor from the newer one, so no message falls between.
 */
export function MessagePage({ after, ...page }: MessagePageProps) {
  const [{ data, fetching, error, stale }, reexecute] = useQuery({
    query: SubtopicMessagesQuery,
    variables: { id: page.subtopicId, after },
    context: MESSAGES_CONTEXT,
  });
  const [isOlderShown, setOlderShown] = useState(false);
  const messages = data?.subtopic.messages;
  const nodes = messages?.edges.map(({ node }) => node).reverse() ?? [];
  const failed = Boolean(error) && !stale;

  return (
    <>
      {messages?.pageInfo.hasNextPage &&
        messages.pageInfo.endCursor &&
        (isOlderShown ? (
          <MessagePage {...page} after={messages.pageInfo.endCursor} />
        ) : (
          <button
            className={button.secondary}
            type="button"
            onClick={(event) => {
              // The button goes away, and the focus of a keyboard user must not go with it.
              event.currentTarget.closest<HTMLElement>('[role="region"]')?.focus();
              setOlderShown(true);
            }}
          >
            Показати раніші
          </button>
        ))}
      {failed && !fetching && (
        <LoadError
          message="Не вдалося завантажити чат"
          onRetry={() => {
            reexecute({ requestPolicy: 'network-only' });
          }}
        />
      )}
      {!data && fetching && <Skeleton label="Завантажую чат…" rows={2} />}
      {after === null && nodes.length === 0 && data && !page.isAsking && (
        <p className={styles.note}>Запитань ще немає. Запитайте про цю підтему.</p>
      )}
      {nodes.length > 0 && (
        <ul className={styles.messages}>
          {nodes.map((message) => (
            <li key={message.id}>
              {message.role === 'USER' ? (
                <p className={styles.question}>
                  <span className={styles.hidden}>Ви: </span>
                  {message.content}
                </p>
              ) : (
                <Answer message={message} actions={page.actions} limitNoteId={page.limitNoteId} />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
