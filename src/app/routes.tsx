import { paths } from '@/shared/routing/paths';
import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router';
import { HealthStatus } from '@/features/health/HealthStatus';
import { LibraryPage } from '@/features/library/LibraryPage';
import { ProgressPage } from '@/features/progress/ProgressPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { TodayPage } from '@/features/today/TodayPage';
import { ArchivePage } from '@/features/topics/archive/ArchivePage';
import { NewTopicPage } from '@/features/topics/new/NewTopicPage';
import { SubtopicPage } from '@/features/topics/subtopic/SubtopicPage';
import { TopicPage } from '@/features/topics/topic/TopicPage';
import { TopicsPage } from '@/features/topics/list/TopicsPage';
import { Placeholder } from '@/shared/ui/Placeholder';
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
          { path: paths.topicArchive, element: <ArchivePage />, handle: { title: 'Архів тем' } },
          { path: paths.topicPattern, element: <TopicPage />, handle: { title: 'Тема' } },
          {
            path: paths.newTopic,
            element: <NewTopicPage />,
            handle: { title: 'Нова тема' },
          },
          {
            path: paths.planEditPattern,
            element: <Placeholder text="Тут буде редагування плану." />,
            handle: { title: 'Редагування плану' },
          },
          {
            path: paths.subtopicPattern,
            element: <SubtopicPage />,
            handle: { title: 'Підтема' },
          },
          {
            path: paths.quizPattern,
            element: <Placeholder text="Тут буде квіз." />,
            handle: { title: 'Квіз' },
          },
          { path: paths.settings, element: <SettingsPage />, handle: { title: 'Налаштування' } },
          { path: '*', element: <NotFoundPage />, handle: { title: 'Сторінку не знайдено' } },
        ],
      },
    ],
  },
];
