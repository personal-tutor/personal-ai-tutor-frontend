import { CircleAlert } from 'lucide-react';
import { useId } from 'react';
import type { UsageQuery } from '@/gql/graphql';
import styles from './MonthlySpend.module.css';

const spend = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
// A limit is mostly a round number: "$5", not "$5.00".
const limit = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  trailingZeroDisplay: 'stripIfInteger',
});

export function MonthlySpend({ usage }: { usage: UsageQuery['usage'] }) {
  const headingId = useId();
  const { spentUsd, limitUsd, isLimitReached } = usage;
  const limitText = limit.format(limitUsd);

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.heading}>
        Витрати за місяць
      </h2>
      <p className={styles.amount}>
        {spend.format(spentUsd)} із {limitText}
      </p>
      <progress
        className={isLimitReached ? styles.full : styles.progress}
        aria-label="Витрачено з місячного ліміту"
        value={spentUsd}
        max={limitUsd}
      />
      {isLimitReached ? (
        <p className={styles.reached}>
          <CircleAlert className={styles.icon} aria-hidden="true" />
          Ліміт досягнуто: генерацію та чат призупинено до кінця місяця. Повторення працює.
        </p>
      ) : (
        <p className={styles.note}>
          Після {limitText} генерація та чат зупиняться до кінця місяця. Повторення працюватиме.
        </p>
      )}
    </section>
  );
}
