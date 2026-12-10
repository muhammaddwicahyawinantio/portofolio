import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import HelixRibbonHero from '@/components/ui/helix-ribbon-hero';
import HelixRibbonHeroDemo from '@/components/ui/helix-ribbon-hero.demo';

describe('HelixRibbonHero', () => {
  it('renders monochrome defaults with brand, navigation links, and CTA once ready', async () => {
    render(<HelixRibbonHero />);

    expect(
      screen.getByRole('region', { name: /Hey, I'm Dwi Cahya/i })
    ).toBeInTheDocument();

    const brandLink = await screen.findByRole('link', { name: 'dc.' });
    expect(brandLink).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /Book a call/i })).toHaveAttribute(
      'href',
      '/contact?tab=booking'
    );
  });

  it('renders HelixRibbonHeroDemo via @/components/ui path alias', () => {
    render(<HelixRibbonHeroDemo />);
    expect(screen.getByText('( Selected Works )')).toBeInTheDocument();
  });
});
