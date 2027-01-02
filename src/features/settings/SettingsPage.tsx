import { useQuery } from 'urql';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import { MonthlySpend } from './MonthlySpend/MonthlySpend';
import styles from './SettingsPage.module.css';
import { UsageQuery } from './usageQuery';

// The spend grows on the server, so each visit asks again.
const USAGE_CONTEXT = { requestPolicy: 'cache-and-network' as const };

export function SettingsPage() {
  const [{ data, fetching, error, stale }, reexecute] = useQuery({
    query: UsageQuery,
    context: USAGE_CONTEXT,
  });
  const loadError =
    error && !fetching && !stale ? (
      <LoadError
        message="Не вдалося завантажити витрати"
        onRetry={() => {
          reexecute({ requestPolicy: 'network-only' });
        }}
      />
    ) : null;

  if (!data) {
    return loadError ?? <Skeleton label="Завантажую витрати…" rows={1} />;
  }

  return (
    <div className={styles.page}>
      {loadError}
      <MonthlySpend usage={data.usage} />
    </div>
  );
}
