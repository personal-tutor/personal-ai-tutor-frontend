import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton';

interface PageFooterProps {
  fetching: boolean;
  failed: boolean;
  hasData: boolean;
  hasNextPage: boolean;
  onRetry: () => void;
  onMore: () => void;
}

/** What stands under one page of a list: loading, the error, or "Показати ще". */
export function PageFooter(props: PageFooterProps) {
  const { fetching, failed, hasData, hasNextPage, onRetry, onMore } = props;
  if (fetching && !hasData) {
    return <Skeleton label="Завантажую теми…" rows={3} />;
  }
  if (failed && !fetching) {
    return <LoadError message="Не вдалося завантажити теми" onRetry={onRetry} />;
  }
  if (hasNextPage) {
    return (
      <button className={button.secondary} type="button" onClick={onMore}>
        Показати ще
      </button>
    );
  }
  return null;
}
