import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SniperScope } from './sniper-scope.jsx';

describe('SniperScope component', () => {
  it('renders accessible rifle scope HUD, bottle counter, and home link without canvas crash', () => {
    const onHome = vi.fn();
    const { unmount } = render(<SniperScope homeHref="/" onHome={onHome} />);

    expect(screen.getByLabelText(/rifle scope\. move to aim/i)).toBeInTheDocument();
    expect(screen.getByText(/bottles 8/i)).toBeInTheDocument();
    expect(screen.getByText(/shoot home to go home/i)).toBeInTheDocument();

    const homeLink = screen.getByRole('link', { name: /go to home page/i });
    expect(homeLink).toHaveAttribute('href', '/');

    fireEvent.click(homeLink);
    expect(onHome).toHaveBeenCalledTimes(1);

    unmount();
  });
});
