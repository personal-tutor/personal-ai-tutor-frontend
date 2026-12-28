import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Provider } from 'urql';
import { createClient } from '@/shared/api/client';
import { routes } from './routes';

const router = createBrowserRouter(routes);
const client = createClient();

export function App() {
  return (
    <Provider value={client}>
      <RouterProvider router={router} />
    </Provider>
  );
}
