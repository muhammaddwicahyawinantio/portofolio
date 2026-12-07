import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App.jsx';

describe('App scaffold', () => {
  it('renders owner display heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /M\. DWI CAHYA WINANTIO/i })).toBeInTheDocument();
  });
});
