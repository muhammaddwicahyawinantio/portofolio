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
  it('opens on button click, streams reply with KB badge, and closes on Escape', async () => {
    (chatApi.streamChatMessage as unknown as Mock).mockImplementationOnce(
      async ({
        onMeta,
        onToken,
        onDone,
      }: {
        onMeta?: (m: any) => void;
        onToken: (t: string) => void;
        onDone: (d: any) => void;
      }) => {
        onMeta?.({
          sessionId: 'sess-1',
          usedKnowledge: true,
          sources: [{ id: 'kb-1', title: 'Core Tech Stack & Architecture', category: 'Tech' }],
        });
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

    expect(screen.queryByRole('button', { name: /what tech stack does dwi use/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ceritakan pengalaman kerja dwi/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /how can i book a meeting/i })).not.toBeInTheDocument();

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'What stack does Dwi use?' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(
      await screen.findByText(/Dwi works with React, Node\.js, and Laravel\./i)
    ).toBeInTheDocument();

    const badge = await screen.findByTestId('knowledge-badge');
    expect(badge).toHaveTextContent(/Core Tech Stack & Architecture/i);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('hides knowledge badge when usedKnowledge is false', async () => {
    (chatApi.streamChatMessage as unknown as Mock).mockImplementationOnce(
      async ({
        onMeta,
        onToken,
        onDone,
      }: {
        onMeta?: (m: any) => void;
        onToken: (t: string) => void;
        onDone: (d: any) => void;
      }) => {
        onMeta?.({
          sessionId: 'sess-2',
          usedKnowledge: false,
          sources: [],
        });
        onToken('Hello! Ask me anything about Dwi.');
        onDone({ latencyMs: 25, flaggedGuardrail: false });
      }
    );

    render(
      <MemoryRouter>
        <ChatWidget />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /open ai chat assistant/i }));
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/Hello! Ask me anything about Dwi\./i)).toBeInTheDocument();
    expect(screen.queryByTestId('knowledge-badge')).not.toBeInTheDocument();
  });

  it('renders quick action buttons for routes, social URLs, emails, and WhatsApp numbers in reply', async () => {
    (chatApi.streamChatMessage as unknown as Mock).mockImplementationOnce(
      async ({
        onToken,
        onDone,
      }: {
        onToken: (t: string) => void;
        onDone: (d: any) => void;
      }) => {
        onToken(
          'Silakan kunjungi **/contact**, lihat https://github.com/dwi, atau hubungi +6281234567890 / hello@dwiscript.my.id.'
        );
        onDone?.({ latencyMs: 30, flaggedGuardrail: false });
      }
    );

    render(
      <MemoryRouter>
        <ChatWidget />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /open ai chat assistant/i }));
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Kontak Dwi?' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    const linksBox = await screen.findByTestId('chat-action-links');
    expect(linksBox).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /contact \/ book call/i })).toHaveAttribute('href', '/contact');
    expect(screen.getByRole('link', { name: /github/i })).toHaveAttribute('href', 'https://github.com/dwi');
    expect(screen.getByRole('link', { name: /whatsapp/i })).toHaveAttribute('href', 'https://wa.me/6281234567890');
    expect(screen.getByRole('link', { name: /hello@dwiscript\.my\.id/i })).toHaveAttribute(
      'href',
      'mailto:hello@dwiscript.my.id'
    );
  });
});
