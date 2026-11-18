// U42 FieldWidth (BR425.1; PD-4; LC-1): the wrapper is one block with the field width class and
// its test id, draws its child as given, and is reached through the visual-kit door.
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FieldWidth } from '../../../src/web/app-shell/visual/index.ts';

describe('U42 FieldWidth (BR425.1)', () => {
  it('wraps its one child in the field width block', () => {
    render(
      <FieldWidth>
        <input aria-label="name" />
      </FieldWidth>,
    );
    const block = screen.getByTestId('field-width');
    expect(block.tagName).toBe('DIV');
    expect(block.className).toBe('atlas-field-width');
    expect(block.getAttribute('style')).toBeNull();
    expect(within(block).getByLabelText('name')).toBeTruthy();
    expect(block.children).toHaveLength(1);
  });
});
