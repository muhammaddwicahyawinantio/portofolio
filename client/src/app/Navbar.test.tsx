import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Navbar } from './Navbar.jsx';
import { MobileHomeButton } from './MobileHomeButton.jsx';

afterEach(() => {
  document.getElementById('macbook-hero')?.remove();
});

describe('Navbar (Pill <-> Circle Floating)', () => {
  it('renders expanded initially with expected links and destinations', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <Navbar visible />
      </MemoryRouter>
    );

    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(nav).not.toHaveClass('is-collapsed');
    expect(nav).toHaveAttribute('aria-hidden', 'false');

    expect(screen.getByRole('link', { name: /^home$/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /^works$/i })).toHaveAttribute('href', '/works');
    expect(screen.getByRole('link', { name: /^about$/i })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('link', { name: /^creative/i })).toHaveAttribute('href', '/3d');
    expect(screen.getByRole('link', { name: /book a call/i })).toHaveAttribute(
      'href',
      '/contact?tab=booking'
    );
    expect(screen.getByRole('link', { name: /\/game/i })).toHaveAttribute('href', '/game');
    expect(screen.getByRole('link', { name: /\/3d/i })).toHaveAttribute('href', '/3d');
  });

  it('stays hidden and non-focusable when #macbook-hero is active', () => {
    const hero = document.createElement('section');
    hero.id = 'macbook-hero';
    document.body.appendChild(hero);

    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <Navbar visible={false} />
      </MemoryRouter>
    );

    const nav = container.querySelector('#nv');
    expect(nav).toHaveAttribute('aria-hidden', 'true');
    expect(nav).toHaveClass('is-hidden-chrome');
    expect(nav).toHaveAttribute('tabindex', '-1');
  });

  it('toggles Creative dropdown with /game and /3d links on click', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <Navbar visible />
      </MemoryRouter>
    );

    const trigger = screen.getByRole('link', { name: /^creative/i });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('hides inline language switcher when showLanguageSwitch is false', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <Navbar visible showLanguageSwitch={false} />
      </MemoryRouter>
    );

    expect(screen.queryByTestId('language-switch-inline')).not.toBeInTheDocument();
  });
});

describe('MobileHomeButton', () => {
  it('renders Home link on subpages and stays hidden on /admin', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/works']}>
        <MobileHomeButton />
      </MemoryRouter>
    );

    const homeLink = screen.getByRole('link', { name: /back to home/i });
    expect(homeLink).toHaveAttribute('href', '/');
    unmount();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <MobileHomeButton />
      </MemoryRouter>
    );
    expect(screen.queryByRole('link', { name: /back to home/i })).not.toBeInTheDocument();
  });
});
