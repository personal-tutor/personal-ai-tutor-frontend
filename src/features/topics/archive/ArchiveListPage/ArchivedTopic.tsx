import { ErrorMessage } from '@/shared/ui/ErrorMessage/ErrorMessage';
import { paths } from '@/shared/routing/paths';
import { Link } from 'react-router';
import { useMutation } from 'urql';
import button from '@/shared/ui/Button.module.css';
import { TOPIC_CONTEXT } from '@/features/topics/common/topicCache';
import { RestoreTopicMutation } from '@/features/topics/common/topicOperations';
import styles from '@/features/topics/common/TopicList.module.css';

export function ArchivedTopic({ id, name }: { id: string; name: string }) {
  const [{ fetching, error }, restoreTopic] = useMutation(RestoreTopicMutation);

  return (
    <li className={styles.card}>
      <h2 className={styles.name}>
        <Link className={styles.archivedLink} to={paths.topic(id)}>
          {name}
        </Link>
      </h2>
      {error && !fetching && (
        <ErrorMessage>Не вдалося повернути тему. Спробуйте ще раз.</ErrorMessage>
      )}
      <button
        className={button.secondary}
        type="button"
        // Not `disabled`, which would drop the focus of a keyboard user.
        aria-disabled={fetching}
        onClick={() => {
          if (!fetching) {
            void restoreTopic({ id }, TOPIC_CONTEXT);
          }
        }}
      >
        Повернути з архіву
      </button>
    </li>
  );
}
