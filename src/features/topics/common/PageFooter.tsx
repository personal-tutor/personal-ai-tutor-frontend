import type { ReactNode } from 'react';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';

interface PageFooterProps {
  fetching: boolean;
  failed: boolean;
  hasData: boolean;
  hasNextPage: boolean;
  /** The next page, after "Показати ще". */
  nextPage: ReactNode;
  onRetry: () => void;
  onMore: () => void;
}

/** What stands under one page of a list: loading, the error, the next page or its button. */
export function PageFooter(props: PageFooterProps) {
  const { fetching, failed, hasData, hasNextPage, nextPage, onRetry, onMore } = props;
  if (fetching && !hasData) {
    return <Skeleton label="Завантажую теми…" rows={3} />;
  }
  return (
    <>
      {failed && !fetching && <LoadError message="Не вдалося завантажити теми" onRetry={onRetry} />}
      {nextPage ??
        (hasNextPage && !failed && (
          <button className={button.secondary} type="button" onClick={onMore}>
            Показати ще
          </button>
        ))}
    </>
  );
}
