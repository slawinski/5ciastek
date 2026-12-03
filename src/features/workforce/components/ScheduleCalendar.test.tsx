// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import ScheduleCalendar from './ScheduleCalendar';
import { freezeSchedule } from '../snapshot';
import { point, workforceFixture } from '@/tests/fixtures/workforce';
afterEach(cleanup);
it('filters cross-midnight dates exclusively while keeping whole-schedule totals', () => {
  const fixture = workforceFixture(); const body = freezeSchedule({ ...fixture, shifts: [{ ...fixture.shifts[0], start: point('2026-11-17T22:00:00'), end: point('2026-11-18T00:00:00'), positionLabel: 'Pozycja nocna' }] });
  render(<ScheduleCalendar body={body} label="Wersja 1" />); fireEvent.change(screen.getByLabelText('Widok kalendarza'), { target: { value: 'day' } });
  fireEvent.change(screen.getByLabelText('Data kalendarza'), { target: { value: '2026-11-18' } }); expect(screen.queryByText(/Pozycja nocna/)).toBeNull();
  expect(screen.getByText(/Cały grafik/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Strefa wyświetlania/), { target: { value: 'invalid' } }); expect(screen.getByRole('alert')).toBeTruthy();
});
