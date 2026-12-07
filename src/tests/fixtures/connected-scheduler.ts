import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import type { Payload } from 'payload';
import { approvePlan, savePlan } from '@/features/production-plans/service';
import { publishWorkforce, saveWorkforce } from '@/features/workforce/service';
import type { ScheduleInput, ShiftInput, WorkerInput } from '@/features/workforce/schema';

const zone = 'Europe/Warsaw';
const point = (at: string) => ({ local: `2026-12-${at}:00`, offset: '+01:00' });
const interval = (id: string, start: string, end: string) => ({ id, start: point(start), end: point(end) });
const pause = (id: string, start: string, end: string, payment: 'paid' | 'unpaid') => ({
  ...interval(id, start, end), payment, kind: 'Syntetyczna przerwa',
});

function schedule(version: 1 | 2): ScheduleInput {
  const a: WorkerInput = { id: 'baker-a', label: 'Syntetyczna osoba A', role: 'piekarz', engagement: 'owner',
    skills: [{ id: 'baker', name: 'Wypiek', state: 'confirmed' }], availability: { known: true, intervals: [
      interval('fold', '07T20:30', '07T20:35'), interval('morning', '08T06:00', '08T08:00'),
      interval('later', '08T08:30', '08T09:00'),
    ] } };
  const shift = (id: string, start: string, end: string, workerId = a.id): ShiftInput => ({
    ...interval(id, start, end), workerId, breaks: [], positionLabel: '',
  });
  const shifts = [shift('fold-shift', '07T20:30', '07T20:35'), { ...shift('morning', '08T05:30', '08T07:30'), breaks: [
    ...(version === 2 ? [pause('shaping-pause', '08T06:20', '08T06:40', 'paid')] : []),
    pause('paid-pause', '08T07:00', '08T07:05', 'paid'), pause('unpaid-pause', '08T07:10', '08T07:15', 'unpaid'),
  ] }];
  const workers = [a];
  if (version === 2) {
    workers.push({ ...a, id: 'baker-b', label: 'Syntetyczna osoba B', engagement: 'employment',
      availability: { known: true, intervals: [interval('shaping', '08T06:20', '08T06:40')] } });
    shifts.push(shift('second-baker', '08T06:20', '08T06:40', 'baker-b'));
  }
  return { name: 'Syntetyczny grafik', zone, workers, shifts };
}

export async function seedConnectedScheduler(payload: Payload) {
  const account = async (role: 'administrator' | 'baker') => {
    const email = `${role}@example.invalid`, password = randomBytes(32).toString('hex');
    const actor = await payload.create({ collection: 'users', data: { email, password, role } });
    return { actor, login: async () => {
      const { token } = await payload.login({ collection: 'users', data: { email, password } });
      assert.ok(token);
      return new Headers({ cookie: `payload-token=${token}` });
    } };
  };
  const admin = await account('administrator'), baker = await account('baker');
  const access = { user: admin.actor, overrideAccess: false as const, depth: 0 };
  const flour = await payload.create({ collection: 'ingredients', ...access, data: { name: 'Syntetyczna mąka', kind: 'flour', flourType: 'pszenna' } });
  const publication = async (name: string) => {
    const recipe = await payload.create({ collection: 'recipes', ...access, data: {
      name, audience: 'bakers', yield: 12, standalone: true, description: 'Syntetyczna receptura',
      process: [{ instruction: 'Syntetyczny wypiek' }], ingredients: [{ ingredient: flour.id, mass: '500' }], publishNow: true,
    } });
    const { docs: [row] } = await payload.find({ collection: 'publications', ...access, where: { recipe: { equals: recipe.id } } });
    assert.ok(row);
    return { id: row.id, versionKey: row.versionKey };
  };
  const bread = await publication('Syntetyczny chleb'), rolls = await publication('Syntetyczne bułki');
  const items = (rollsDue: string) => [
    { id: 'bread', quantity: 24, publicationId: bread.id, deadline: { ...point('08T07:00'), zone } },
    { id: 'rolls', quantity: 12, publicationId: rolls.id, deadline: { ...point(rollsDue), zone } },
  ];
  const planKey = 'synthetic-plan', scheduleKey = 'synthetic-workforce';
  const plan1 = await savePlan(payload, baker.actor, { planKey, requestKey: randomUUID(), expectedVersion: 0, items: items('08T07:00') });
  const approval = await approvePlan(payload, admin.actor, { planKey, requestKey: randomUUID(), expectedApprovalId: null, revisionId: plan1.id });
  const plan2 = await savePlan(payload, baker.actor, { planKey, requestKey: randomUUID(), expectedVersion: 1, items: items('08T06:55') });
  const work1 = await saveWorkforce(payload, admin.actor, { scheduleKey, expectedVersion: 0, expectedReceiptId: null, requestKey: randomUUID(), input: schedule(1) });
  const published = await publishWorkforce(payload, admin.actor, { scheduleKey, expectedVersion: 1, expectedReceiptId: null, requestKey: randomUUID(), revisionId: work1.id, kind: 'publish', reason: '' });
  const work2 = await saveWorkforce(payload, admin.actor, { scheduleKey, expectedVersion: 1, expectedReceiptId: published.id, requestKey: randomUUID(), input: schedule(2) });
  const planPin = ({ id, version }: typeof plan1) => ({ planKey, id, version });
  const workPin = ({ id, version }: typeof work1) => ({ scheduleKey, id, version });
  return { plan: [planPin(plan1), planPin(plan2)] as const, workforce: [workPin(work1), workPin(work2)] as const,
    contacts: [{ itemId: 'bread', ...bread }, { itemId: 'rolls', ...rolls }], approvalId: approval.id, publicationReceiptId: published.id,
    loginAdmin: admin.login, loginBaker: baker.login };
}
