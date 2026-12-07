import { expect, it } from 'vitest';
import { rankCitations, type AvailableCitation } from './analysis';

const citation = (id: number, title: string, claim: string): AvailableCitation => ({
  id, status: 'available', content: { kind: 'note', title, claim, text: 'Notatka', locator: 's. 2', coverage: 'Jeden wsad', limits: 'Tylko ten model', rightsAttested: true },
});

it('matches normalized Polish title and claim tokens without changing the displayed text', () => {
  const row = citation(1, 'Ładowność', 'Próba wypieku');
  expect(rankCitations('  Czy LADOWNOSC?  ', [row])).toEqual([row]);
  expect(rankCitations('PRO\u0301BA', [row])).toEqual([row]);
  expect(rankCitations('Czy to wsad?', [row])).toEqual([]);
});

it('ranks all candidates before limiting results and sorts ties by ID', () => {
  const ties = Array.from({ length: 22 }, (_, i) => citation(22 - i, 'Piec', 'Jeden wsad'));
  const strongest = citation(23, 'Piec', 'Większa blacha');
  expect(rankCitations('Piec piec blacha', [...ties, strongest]).map(({ id }) => id))
    .toEqual([23, ...Array.from({ length: 19 }, (_, i) => i + 1)]);
});
