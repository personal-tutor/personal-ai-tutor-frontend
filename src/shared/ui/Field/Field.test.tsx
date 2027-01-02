import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SelectField } from './Field';

describe('SelectField', () => {
  it('is named by its label and says why the value is refused', () => {
    render(
      <SelectField label="Розділ" error="Виберіть інший">
        <option value="a">Основи</option>
      </SelectField>,
    );

    const select = screen.getByRole('combobox', { name: 'Розділ' });
    expect(select).toBeInvalid();
    expect(select).toHaveAccessibleDescription('Виберіть інший');
  });
});
