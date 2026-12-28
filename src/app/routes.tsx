import { paths } from '@/shared/routing/paths';
import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router';
import { HealthStatus } from '@/features/health/HealthStatus';
import { LibraryPage } from '@/features/library/LibraryPage';
import { ProgressPage } from '@/features/progress/ProgressPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { TodayPage } from '@/features/today/TodayPage';
import { TopicsPage } from '@/features/topics/TopicsPage';
import { AppShell } from './shell/AppShell';
import { ErrorPage } from './pages/ErrorPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { sections, type SectionPath } from './shell/sections';

const sectionPages: Record<SectionPath, ReactNode> = {
  [paths.today]: <TodayPage status={<HealthStatus />} />,
  [paths.topics]: <TopicsPage />,
  [paths.library]: <LibraryPage />,
  [paths.progress]: <ProgressPage />,
};

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      {
        // Errors of a page are caught here, so the navigation stays on the screen.
        errorElement: <ErrorPage />,
        children: [
          ...sections.map(({ path, label }) => ({
            path,
            element: sectionPages[path],
            handle: { title: label },
          })),
          { path: paths.settings, element: <SettingsPage />, handle: { title: 'Налаштування' } },
          { path: '*', element: <NotFoundPage />, handle: { title: 'Сторінку не знайдено' } },
        ],
      },
    ],
  },
];
