import { Circle, CircleCheck, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation } from 'urql';
import type { TopicGenerationError, TopicGenerationStep, TopicQuery } from '@/gql/graphql';
import { paths } from '@/shared/routing/paths';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError';
import { TOPIC_CONTEXT } from '../common/topicCache';
import { RetryTopicGenerationMutation } from '../common/topicOperations';
import styles from './GenerationStatus.module.css';

const STEPS: [step: TopicGenerationStep, label: string][] = [
  ['SEARCHING_SOURCES', 'Шукаю офіційну документацію'],
  ['DRAFTING_PLAN', 'Складаю план'],
];

const REASONS: Record<TopicGenerationError, string> = {
  SEARCH_FAILED: 'Не вдалося знайти джерела.',
  GENERATION_FAILED: 'Не вдалося скласти план.',
  MONTHLY_LIMIT_REACHED:
    'Генерацію призупинено: досягнуто місячний ліміт. Повторення вправ працює.',
};

interface GenerationStatusProps {
  topicId: string;
  /** A new object after each load of the topic. */
  generation: TopicQuery['topic']['generation'];
}

/** What a topic shows until its plan is ready: the current step, or why it stopped. */
export function GenerationStatus({ topicId, generation }: GenerationStatusProps) {
  const [{ fetching, error }, retry] = useMutation(RetryTopicGenerationMutation);
  const [retried, setRetried] = useState<GenerationStatusProps['generation']>();
  const { step, errorCode } = generation ?? {};
  // A run costs money: after a retry, no second one until the topic is loaded again.
  const busy = fetching || (retried === generation && !error);

  if (errorCode) {
    return (
      <>
        <LoadError
          message={REASONS[errorCode]}
          busy={busy}
          onRetry={() => {
            setRetried(generation);
            void retry({ id: topicId }, TOPIC_CONTEXT);
          }}
        />
        {error && !fetching && (
          <p role="alert" className={styles.note}>
            Не вдалося запустити ще раз. Спробуйте пізніше.
          </p>
        )}
      </>
    );
  }

  const current = Math.max(
    0,
    STEPS.findIndex(([name]) => name === step),
  );
  return (
    <>
      <ol className={styles.steps} aria-label="Кроки пошуку" aria-live="polite">
        {STEPS.map(([name, label], index) => {
          const isDone = index < current;
          const isCurrent = index === current;
          const Icon = isDone ? CircleCheck : isCurrent ? LoaderCircle : Circle;
          return (
            <li
              key={name}
              className={isDone ? styles.done : isCurrent ? styles.current : styles.pending}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <Icon aria-hidden="true" />
              <span>
                {label}
                <span className={styles.hidden}>
                  {isDone ? ' (готово)' : isCurrent ? ' (триває)' : ' (попереду)'}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className={styles.note}>Пошук триває. Можна вийти й повернутися пізніше.</p>
      <Link className={button.secondary} to={paths.topics}>
        До списку тем
      </Link>
    </>
  );
}
