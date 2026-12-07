import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LandingPage } from './LandingPage.jsx';
import { HorizontalProjects } from './components/HorizontalProjects.jsx';

function wrap(ui) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('LandingPage', () => {
  it('renders hero, parallax statement, marquee, AI teaser, and CTA with static fallback in jsdom', () => {
    wrap(<LandingPage />);

    expect(screen.getByRole('heading', { name: /M\. DWI CAHYA WINANTIO/i })).toBeInTheDocument();
    expect(screen.getByText(/Design that thinks\./i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Ask my AI\./i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Let's build something sharp\./i })).toBeInTheDocument();
  });

  it('populates AI teaser input when clicking a suggested prompt pill', () => {
    wrap(<LandingPage />);

    const pill = screen.getByRole('button', { name: /stack & architecture/i });
    fireEvent.click(pill);

    const input = screen.getByLabelText(/ask a question/i);
    expect(input.value).toMatch(/tech stack/i);
  });

  it('renders horizontal project cards with links when projects are provided', () => {
    wrap(
      <HorizontalProjects
        projects={[
          {
            _id: '1',
            title: 'Editorial Web Platform',
            slug: 'editorial-web-platform',
            category: 'web-app',
            year: 2026,
            stack: ['React', 'Node.js'],
          },
        ]}
      />
    );

    expect(screen.getByText('Editorial Web Platform')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Editorial Web Platform/i })).toHaveAttribute(
      'href',
      '/works/editorial-web-platform'
    );
  });
});
