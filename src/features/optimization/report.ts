import { createHash } from 'node:crypto';
import { formatInstant } from '../workforce/time';
import { compileSchedulerModel, schedulerBounds, type SchedulerFixture } from './model';
import { solveScheduler, type SchedulerSolveResult } from './solve';
import type { ConnectedRead } from './connected';

const digest = (value: object) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
type Status = Extract<SchedulerSolveResult, { status: string }>['status'] |
  Extract<SchedulerSolveResult, { kind: string }>['kind'];

const labels: Record<Status, string> = {
  proven_optimum: 'Udowodnione optimum modelu',
  infeasible: 'Udowodniony brak wykonalności modelu',
  feasible: 'Sprawdzona propozycja bez dowodu optymalności',
  unresolved: 'Nie rozstrzygnięto wykonalności w limicie wyszukiwania',
  not_evaluated: 'Nie oceniono: brakuje danych potrzebnych do zbudowania modelu',
  invalid: 'Niepoprawne dane wejściowe',
  engine_error: 'Błąd silnika: niezależna kontrola odrzuciła propozycję',
};

/** Local receipt for bundled data; no identities from unselected revision bodies. */
export function reportSchedulerFixture(fixture: SchedulerFixture) {
  return reportScheduler(fixture, 'Wyłącznie syntetyczny przypadek offline i zadany podział na wsady. To nie jest zatwierdzenie planu ani dowód wykonalności rzeczywistej produkcji.');
}

export function reportConnectedScheduler(read: ConnectedRead) {
  if (!read.ok) return read;
  const { fixture, lifecycle } = read;
  return { ok: true as const, receipt: {
    ...reportScheduler(fixture, 'Wyłącznie syntetyczne dane SQLite i zadany podział na wsady. Propozycja nie zatwierdza planu, nie dowodzi rzeczywistej wykonalności ani nie rejestruje pracy lub zajęcia zasobów.'),
    connected: { schemaVersion: 1 as const, kind: 'synthetic_sqlite' as const, lifecycle,
      items: fixture.planHistory[0].body.items.map(({ id, publicationId, versionKey, quantity, deadline }) =>
        ({ id, publicationId, versionKey, quantity, deadline })),
    },
  } };
}

function reportScheduler(fixture: SchedulerFixture, qualification: string) {
  const compiled = compileSchedulerModel(fixture);
  const result = solveScheduler(compiled);
  const model = compiled.kind === 'ready' ? compiled.model : undefined;
  const context = model ?? (compiled.kind === 'not_evaluated' ? compiled : undefined);
  const missing = 'missing' in result ? result.missing : [];
  const status = 'status' in result ? result.status : result.kind;
  const notChecked = status === 'not_evaluated' || status === 'invalid' || status === 'engine_error';
  const coverage = { kind: notChecked ? 'not_checked' : missing.length ? 'known_subset' : 'complete', missing };
  const schemaVersion = 1;
  const selectedCase = context?.case ?? { id: fixture.id, version: fixture.version, schemaVersion: fixture.schemaVersion };
  const objective = { version: model?.objectiveVersion ?? 1, tiers: ['tardinessMinutes', 'extraPersonMinutes'],
    label: 'Minimalizuj sumę spóźnień, a przy remisie osobominuty pracy w jawnie dopuszczonym dodatkowym czasie.' };
  const inputId = digest(model ? { model, missing } : { case: selectedCase, sources: context?.sources, horizon: context?.horizon, missing });
  const search = 'search' in result ? result.search : undefined;
  const proposal = 'incumbent' in result ? result.incumbent : undefined;
  const conflicts = 'conflicts' in result ? result.conflicts : undefined;
  const diagnostic = 'issue' in result ? result.issue : undefined;
  const resultId = digest({ schemaVersion, inputId, status, stopReason: search?.stopReason, proposal, conflicts, diagnostic });

  const horizon = context?.horizon;
  const at = (minute: number) => {
    // Every timed solver result has a compiled horizon.
    const instant = new Date(Date.parse(horizon!.startInstant) + minute * 60_000).toISOString();
    return { instant, local: formatInstant(instant, horizon!.zone) };
  };
  const timed = <T extends { start: number; end: number }>(row: T) => ({ ...row, startAt: at(row.start), endAt: at(row.end) });
  const withLabor = <T extends { start: number; end: number; labor: { start: number; end: number }[] }>(row: T) => ({
    ...timed(row), labor: row.labor.map(timed),
  });

  return {
    schemaVersion, case: selectedCase, sources: context?.sources, inputId, resultId,
    modelVersion: model?.modelVersion ?? 1, objective, bounds: schedulerBounds, horizon,
    scope: model && { workers: model.workers.map(worker => worker.id), items: model.items,
      oven: { id: model.oven.id, capacity: model.oven.capacity, unit: model.oven.unit },
      cold: { id: model.cold.id, capacity: model.cold.capacity, unit: model.cold.unit },
      pinnedLoads: model.operations.flatMap(op => op.oven ? [{ operationId: op.id, itemId: op.itemId, ...op.oven }] : []),
    },
    status, label: `${labels[status]}${coverage.kind === 'known_subset' ? ' — tylko w zakresie znanych ograniczeń' : ''}.`,
    proof: status === 'proven_optimum' ? 'optimality' : status === 'infeasible' ? 'infeasibility' : 'none',
    coverage,
    qualification,
    ...(search && { search }),
    ...(proposal && { proposal: { ...proposal, operations: proposal.operations.map(withLabor), setups: proposal.setups.map(withLabor),
      reservations: proposal.reservations.map(timed) } }),
    ...(conflicts && { conflicts: conflicts.map(row => row.interval ? { ...row, startAt: at(row.interval[0]), endAt: at(row.interval[1]) } : row),
      ...(conflicts.length === 0 && { conflictNote: 'Wyczerpano wyszukiwanie w zadanym modelu; nie wyodrębniono pojedynczego konfliktu.' }) }),
    ...(diagnostic && { diagnostic }),
  };
}
