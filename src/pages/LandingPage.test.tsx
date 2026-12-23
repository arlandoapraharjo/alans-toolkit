import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LandingPage from './LandingPage';

function Destination() {
  const location = useLocation();
  return <div data-testid="destination">{location.pathname}</div>;
}

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={<Destination />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 0));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('LandingPage', () => {
  it('renders GlassFolder cards without hero eyebrow and opens files with client-side navigation', () => {
    renderLanding();

    expect(screen.queryByText('Local-first toolbox')).toBeNull();
    const tasks = screen.getByRole('button', { name: 'Open Tasks, 1 item' });
    const pdf = screen.getByRole('button', { name: 'Open PDF, 3 items' });
    expect(tasks.getAttribute('aria-expanded')).toBe('false');
    expect(pdf.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(pdf);
    expect(pdf.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(screen.getByRole('link', { name: /Merge PDF/ }));
    expect(screen.getByTestId('destination').textContent).toBe('/tools/pdf/merge');
  });

  it('navigates from the folder menu', () => {
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: 'More options for Tasks' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Open Task workspace' }));

    expect(screen.getByTestId('destination').textContent).toBe('/tasks');
  });
});
