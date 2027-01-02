import { Circle, CircleCheck, LoaderCircle } from 'lucide-react';
import styles from './Steps.module.css';

interface StepsProps<Step extends string> {
  label: string;
  steps: [step: Step, label: string][];
  /** The step that runs. Without one the first step is shown as running. */
  current: Step | null | undefined;
}

/** The steps of something that runs on the server. */
export function Steps<Step extends string>({ label, steps, current }: StepsProps<Step>) {
  const at = Math.max(
    0,
    steps.findIndex(([step]) => step === current),
  );
  return (
    <ol className={styles.steps} aria-label={label} aria-live="polite">
      {steps.map(([step, name], index) => {
        const isDone = index < at;
        const isCurrent = index === at;
        const Icon = isDone ? CircleCheck : isCurrent ? LoaderCircle : Circle;
        return (
          <li
            key={step}
            className={isDone ? styles.done : isCurrent ? styles.current : styles.pending}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <Icon aria-hidden="true" />
            <span>
              {name}
              <span className={styles.hidden}>
                {isDone ? ' (готово)' : isCurrent ? ' (триває)' : ' (попереду)'}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
