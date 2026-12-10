import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ChatWidget } from './ChatWidget.jsx';
import * as chatApi from './chatApi.js';

vi.mock('./chatApi.js', () => ({
  streamChatMessage: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ChatWidget', () => {
  it('opens on button click, streams reply, and closes on Escape', async () => {
    (chatApi.streamChatMessage as unknown as Mock).mockImplementationOnce(
      async ({ onToken, onDone }: { onToken: (t: string) => void; onDone: (d: any) => void }) => {
        onToken('Dwi works with React, Node.js, and Laravel.');
        onDone({ latencyMs: 42, flaggedGuardrail: false });
      }
    );

    render(
      <MemoryRouter>
        <ChatWidget />
      </MemoryRouter>
    );

    const openBtn = screen.getByRole('button', { name: /open ai chat assistant/i });
    fireEvent.click(openBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const quickBtn = screen.getByRole('button', { name: /what tech stack does dwi use/i });
    fireEvent.click(quickBtn);

    expect(
      await screen.findByText(/Dwi works with React, Node\.js, and Laravel\./i)
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
