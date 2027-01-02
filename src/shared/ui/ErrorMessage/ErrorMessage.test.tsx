import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ErrorMessage } from './ErrorMessage';

describe('ErrorMessage', () => {
  it('is announced as an alert', () => {
    render(<ErrorMessage>Не вдалося</ErrorMessage>);

    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося');
  });
});
