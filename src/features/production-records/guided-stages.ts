import type { Snapshot } from '../recipes/schema';
import type { FrozenPlan } from './schema';

export const afterRetarder = [
  { name: 'Pieczenie', classification: 'active', countHere: false },
  { name: 'Schładzanie', classification: 'passive', countHere: false },
] as const;

export const isBulkFermentation = (name: string) => /^fermentacja\s+w\s+masie(?:$|[\s:.,;(–—-])/i.test(name.trim());

/** Use named publication instructions in order; the afternoon shift ends before cold storage or baking instructions. */
export function guidedStagesFor(snapshot: Snapshot): NonNullable<FrozenPlan['guidedStages']> {
  const stages: NonNullable<FrozenPlan['guidedStages']> = [];
  const instructions = snapshot.process.map(({ instruction }) => instruction.trim()).filter(Boolean);
  for (const [index, text] of instructions.entries()) {
    const normalized = text.toLocaleLowerCase('pl');
    if (/^(?:retard|chłodzeni|odpiek|wypiek|pieczenie|piec\b|piecz\b)|(?:schowaj|wstaw|przenieś|włoż|włóż|odłożenie) .*?(?:retard|lodów|chłodni)/.test(normalized)) break;
    const previous = stages.at(-1);
    if (previous && /^autoliza\.?$/i.test(previous.name) && /^mieszanie\.?$/.test(normalized)
      && isBulkFermentation(instructions[index + 1] ?? '')) continue;
    if (previous && isBulkFermentation(previous.name) && /^składanie ciasta\.?$/.test(normalized)) continue;
    const passive = /autoliz|ferment|garowani|rozrost|odstaw/.test(normalized);
    stages.push({ name: text.slice(0, 200).trimEnd(), classification: passive ? 'passive' : 'active',
      countHere: /(?:^|\s)(?:podziel|dziel|waż|zważ|porcjuj|formuj|formowani)/.test(normalized) });
  }
  if (!stages.length) stages.push({ name: 'Mieszanie', classification: 'active', countHere: false });
  if (!stages.some(stage => stage.countHere)) stages.push({ name: 'Dzielenie / ważenie', classification: 'active', countHere: true });
  return stages;
}
