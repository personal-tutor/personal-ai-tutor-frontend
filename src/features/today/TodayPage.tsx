import type { ReactNode } from 'react';
import { Placeholder } from '@/shared/ui/Placeholder/Placeholder';

// `status` comes from app/, because a feature does not import another feature.
export function TodayPage({ status }: { status: ReactNode }) {
  return (
    <>
      {status}
      <Placeholder text="Тут буде повторення і наступна підтема." />
    </>
  );
}
