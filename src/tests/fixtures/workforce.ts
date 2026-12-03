export const point = (local: string, offset = '+01:00') => ({ local, offset });
export const workforceFixture = (count = 1) => ({
  name: 'Grafik syntetyczny', zone: 'Europe/Warsaw',
  workers: Array.from({ length: count }, (_, index) => ({
    id: `worker-${index + 1}`, label: `Osoba ${index + 1}`, role: 'piekarz', engagement: index === 0 ? 'owner' as const : 'employment' as const,
    skills: [], availability: { known: true, intervals: [{ id: `availability-${index + 1}`, start: point('2026-11-17T06:00:00'), end: point('2026-11-17T14:00:00') }] },
  })),
  shifts: Array.from({ length: count }, (_, index) => ({ id: `shift-${index + 1}`, workerId: `worker-${index + 1}`, start: point('2026-11-17T06:00:00'), end: point('2026-11-17T14:00:00'), breaks: [], positionLabel: '' })),
});
