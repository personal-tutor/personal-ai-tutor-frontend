import { paths } from '@/shared/routing/paths';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Provider } from 'urql';
import { createClient } from '@/shared/api/client';
import { ArchivePage } from '../archive/ArchivePage';
import { TopicPage } from '../topic/TopicPage';
import { TopicsPage } from '../list/TopicsPage';

// For tests only: the pages of this feature at their addresses.
export function openTopicsAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: paths.topics, element: <TopicsPage /> },
      { path: paths.topicArchive, element: <ArchivePage /> },
      { path: paths.topicPattern, element: <TopicPage /> },
    ],
    { initialEntries: [path] },
  );
  render(
    <Provider value={createClient()}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { user: userEvent.setup(), router };
}
