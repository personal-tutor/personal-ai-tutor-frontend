import { useQuery } from 'urql';
import { HealthQuery } from './healthQuery';
import styles from './HealthStatus.module.css';

const TEXT = {
  loading: 'Перевіряю зв’язок…',
  ok: 'Сервер працює',
  error: 'Немає зв’язку із сервером',
  retry: 'Спробувати ще раз',
};

export function HealthStatus() {
  const [{ data, fetching, error }, reexecute] = useQuery({ query: HealthQuery });
  if (fetching) {
    return (
      <p role="status" className={styles.panel}>
        {TEXT.loading}
      </p>
    );
  }
  if (error || data?.health.status !== 'ok') {
    return (
      <div role="alert" className={styles.panel}>
        <p className={styles.error}>{TEXT.error}</p>
        <button
          className={styles.retry}
          type="button"
          onClick={() => {
            reexecute({ requestPolicy: 'network-only' });
          }}
        >
          {TEXT.retry}
        </button>
      </div>
    );
  }

  return <p className={styles.panel}>{TEXT.ok}</p>;
}
