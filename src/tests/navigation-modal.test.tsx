// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Header from '@/components/Header';
import Modal from '@/components/Modal';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('opens and closes help repeatedly without changing its hook sequence', () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  const onClose = vi.fn();
  const view = (isOpen: boolean) => <Modal isOpen={isOpen} onClose={onClose}>Help</Modal>;
  const rendered = render(view(false));
  for (let i = 0; i < 2; i++) {
    rendered.rerender(view(true));
    expect(screen.getByText('Help')).toBeTruthy();
    rendered.rerender(view(false));
  }
  expect(errors.mock.calls).toEqual([]);
});

it('moves focus into open navigation and returns it to the trigger on Escape', () => {
  render(<Header showUnfinished />);
  const trigger = screen.getByRole('button', { name: 'Open menu' });
  fireEvent.click(trigger);
  expect(screen.getByRole('link', { name: 'Mapa procesu — demo' }).getAttribute('href')).toBe('/flow-map');
  expect(screen.getByRole('link', { name: 'Plany produkcji' }).getAttribute('href')).toBe('/production-plans');
  expect(screen.getByRole('link', { name: 'Sprzedaż CSV' }).getAttribute('href')).toBe('/operational-balances');
  expect(screen.getByRole('link', { name: 'Historia sprzedaży i dostępności' }).getAttribute('href')).toBe('/demand-history');
  expect(screen.getByRole('link', { name: 'Grafiki pracy' }).getAttribute('href')).toBe('/workforce');
  expect(screen.getByRole('link', { name: 'Zamówienia B2B' }).getAttribute('href')).toBe('/b2b-orders');
  expect(screen.getByRole('link', { name: 'Panel właściciela' }).getAttribute('href')).toBe('/owner-dashboard');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close menu' }));
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(trigger);
});

it('shows only the four core features in focused navigation', () => {
  render(<Header />);
  const nav = within(screen.getByRole('navigation'));
  expect(nav.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual([
    '/recipes', '/production-records', '/', '/hydration',
  ]);
});
