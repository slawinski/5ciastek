import type { Snapshot } from '../recipes/schema';
import type { FrozenPlan } from './schema';

export const afterRetarder = [
  { name: 'Pieczenie', classification: 'active', countHere: false },
  { name: 'Schładzanie', classification: 'passive', countHere: false },
] as const;

/** Use named publication instructions in order; the afternoon shift ends before cold storage or baking instructions. */
export function guidedStagesFor(snapshot: Snapshot): NonNullable<FrozenPlan['guidedStages']> {
  const stages: NonNullable<FrozenPlan['guidedStages']> = [];
  for (const { instruction } of snapshot.process) {
    const text = instruction.trim();
    if (!text) continue;
    const normalized = text.toLocaleLowerCase('pl');
    if (/^(?:retard|chłodzeni|odpiek|wypiek|pieczenie|piec\b|piecz\b)|(?:schowaj|wstaw|przenieś|włoż|włóż|odłożenie) .*?(?:retard|lodów|chłodni)/.test(normalized)) break;
    const passive = /autoliz|ferment|garowani|rozrost|odstaw/.test(normalized);
    stages.push({ name: text.slice(0, 200).trimEnd(), classification: passive ? 'passive' : 'active',
      countHere: /(?:^|\s)(?:podziel|dziel|waż|zważ|porcjuj|formuj|formowani)/.test(normalized) });
  }
  if (!stages.length) stages.push({ name: 'Mieszanie', classification: 'active', countHere: false });
  if (!stages.some(stage => stage.countHere)) stages.push({ name: 'Dzielenie / ważenie', classification: 'active', countHere: true });
  return stages;
}
