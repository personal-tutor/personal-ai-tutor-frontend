import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it, vi } from 'vitest';
import { ErrorPage } from './ErrorPage';

function Broken(): never {
  throw new Error('broken on purpose');
}

describe('ErrorPage', () => {
  it('shows a message instead of a blank screen when a page fails to render', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const router = createMemoryRouter([
      { path: '/', element: <Broken />, errorElement: <ErrorPage /> },
    ]);

    render(<RouterProvider router={router} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Щось пішло не так');
  });
});
