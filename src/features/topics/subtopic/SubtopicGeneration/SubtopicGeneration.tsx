import { useId, useState } from 'react';
import { useMutation } from 'urql';
import type { SubtopicGenerationStep, SubtopicQuery } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Steps } from '@/features/topics/common/Steps/Steps';
import { SUBTOPIC_CONTEXT } from '@/features/topics/common/topicCache';
import { GenerateSubtopicMutation } from '@/features/topics/common/topicOperations';
import { isGenerating } from '../isGenerating';
import styles from './SubtopicGeneration.module.css';

const STEPS: [step: SubtopicGenerationStep, label: string][] = [
  ['GENERATING_CONTENT', 'Пишу конспект і вправи'],
  ['CHECKING_CONTENT', 'Перевіряю зміст'],
];

type Subtopic = SubtopicQuery['subtopic'];

interface SubtopicGenerationProps {
  /** A new object after each load of the subtopic. */
  subtopic: Subtopic;
}

/** The way to the content of a subtopic: not generated, being generated, or why it stopped. */
export function SubtopicGeneration({ subtopic }: SubtopicGenerationProps) {
  const [{ fetching, error }, generate] = useMutation(GenerateSubtopicMutation);
  const [askedFor, setAskedFor] = useState<Subtopic>();
  const limitId = useId();
  const errorCode = subtopic.generation?.errorCode;
  const isLimitReached = errorCode === 'MONTHLY_LIMIT_REACHED';
  // A run costs money: after a request, no second one until the subtopic is loaded again.
  const busy = fetching || (askedFor === subtopic && !error);

  function start() {
    setAskedFor(subtopic);
    void generate({ id: subtopic.id }, SUBTOPIC_CONTEXT);
  }

  const startError = error && !fetching && (
    <p role="alert" className={styles.note}>
      Не вдалося запустити генерацію. Спробуйте пізніше.
    </p>
  );

  if (errorCode === 'GENERATION_FAILED') {
    return (
      <>
        <LoadError message="Не вдалося згенерувати підтему." busy={busy} onRetry={start} />
        {startError}
      </>
    );
  }
  if (isGenerating(subtopic)) {
    return (
      <>
        <Steps label="Кроки генерації" steps={STEPS} current={subtopic.generation?.step} />
        <p className={styles.note}>Генерація триває. Можна вийти й повернутися пізніше.</p>
      </>
    );
  }
  if (!isLimitReached && subtopic.summary) {
    return null;
  }
  return (
    <div className={styles.panel}>
      <p id={limitId} className={styles.text}>
        {isLimitReached
          ? 'Генерацію призупинено: досягнуто місячний ліміт. Повторення вправ працює.'
          : 'Цю підтему ще не згенеровано.'}
      </p>
      <button
        className={[button.primary, isLimitReached && styles.off].filter(Boolean).join(' ')}
        type="button"
        // Not `disabled`, which would drop the focus and hide the reason from a keyboard user.
        aria-disabled={isLimitReached || busy}
        aria-describedby={isLimitReached ? limitId : undefined}
        onClick={() => {
          if (!isLimitReached && !busy) {
            start();
          }
        }}
      >
        Згенерувати зараз
      </button>
      {startError}
    </div>
  );
}
