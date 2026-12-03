// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import SalesAdmissionReceipt from './SalesAdmissionReceipt';
afterEach(cleanup);
it('distinguishes partial zero-accepted saved receipts from a source or persistence failure', () => {
  render(<SalesAdmissionReceipt receipt={{ id: 4, actor: 2, createdAt: '2026-11-30T10:00:00.000Z', body: { schemaVersion: 1, sourceKind: 'kopiec-gross-v1', zone: 'Europe/Warsaw', rows: [], groups: [], summary: { accepted: 0, duplicate: 2, conflict: 1, error: 1, total: { quantity: '0', cents: '0' } } } }} />);
  expect(screen.getByRole('heading', { name: 'Zapisane rozliczenie #4' })).toBeTruthy();
  expect(screen.getByText(/Rozliczenie częściowe/)).toBeTruthy();
  expect(screen.getByText(/Nie dodano żadnej nowej pozycji/)).toBeTruthy();
  expect(screen.getByRole('link', { name: /Otwórz niezmienną historię/ }).getAttribute('href')).toBe('/operational-balances/4');
});
