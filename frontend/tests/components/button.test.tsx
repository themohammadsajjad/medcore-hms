import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('renders an accessible button', () => {
    render(<Button>Book appointment</Button>);

    expect(
      screen.getByRole('button', { name: 'Book appointment' }),
    ).toBeInTheDocument();
  });

  it('handles click events', async () => {
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Continue</Button>);

    await userEvent.click(
      screen.getByRole('button', { name: 'Continue' }),
    );

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports disabled state', () => {
    render(<Button disabled>Submit</Button>);

    expect(
      screen.getByRole('button', { name: 'Submit' }),
    ).toBeDisabled();
  });
});
