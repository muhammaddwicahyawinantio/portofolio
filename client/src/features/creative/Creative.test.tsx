import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CreativeGamePage from './CreativeGamePage.jsx';
import Creative3DPage from './Creative3DPage.jsx';

describe('Creative modules', () => {
  it('renders Vector Dodge HUD and starts/pauses via Space key', () => {
    render(
      <MemoryRouter>
        <CreativeGamePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/SCORE 00000/i)).toBeInTheDocument();
    expect(screen.getByText('READY')).toBeInTheDocument();

    fireEvent.keyDown(window, { code: 'Space' });
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();

    fireEvent.keyDown(window, { code: 'Space' });
    expect(screen.getByText('PAUSED')).toBeInTheDocument();
  });

  it('renders Sculpt Study WebGL fallback in jsdom and toggles quality/wireframe HUD', () => {
    render(
      <MemoryRouter>
        <Creative3DPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/WEBGL FALLBACK/i)).toBeInTheDocument();

    const lowBtn = screen.getByRole('button', { name: 'LOW' });
    const wireBtn = screen.getByRole('button', { name: 'WIRE' });
    fireEvent.click(lowBtn);
    fireEvent.click(wireBtn);

    expect(lowBtn).toHaveAttribute('aria-pressed', 'true');
    expect(wireBtn).toHaveAttribute('aria-pressed', 'true');
  });
});
