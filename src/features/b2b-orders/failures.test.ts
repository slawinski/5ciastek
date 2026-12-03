import { expect, it } from 'vitest';
import { APIError } from 'payload';
import { saveOrderSchema, requiredAcknowledgments } from './commands';
import { IntakeIdentityConflict, QualificationConflict } from './service';
import { evaluateCapacity } from './capacity';
import { b2bFixture, b2bNow } from '@/tests/fixtures/b2b-orders';
import { orderFailure } from './failures';

it('sanitizes every failure category without reflecting private exception text', () => {
  for (const [status, category] of [[400, 'validation'], [403, 'denied'], [409, 'conflict'], [404, 'not-found'], [503, 'unconfirmed']] as const) {
    const failure = orderFailure(new APIError('private SQL/contact', status));
    expect(failure).toMatchObject({ ok: false, category });
    expect(JSON.stringify(failure)).not.toContain('private');
  }
  expect(orderFailure(new Error('private'))).toMatchObject({ category: 'unconfirmed' });
});
it('returns known no-append qualification preview AND exact new-decision tokens', () => {
  const capacity = evaluateCapacity(b2bFixture(), b2bNow);
  expect(orderFailure(new QualificationConflict(capacity))).toEqual({ ok: false, category: 'conflict', kind: 'qualification', message: 'Potwierdź aktualny zakres ograniczeń i braków nową świadomą decyzją.', appended: false, capacity, requiredAcknowledgments: requiredAcknowledgments(capacity) });
  expect(orderFailure(new IntakeIdentityConflict('K/123'))).toEqual({ ok: false, category: 'conflict', kind: 'intake-identity', message: 'Ten identyfikator przyjęcia ma już zapisane zamówienie.', appended: false, existingOrderHref: '/b2b-orders/K%2F123' });
});
it('maps structural errors to actual draft controls with Polish messages', () => {
  const input = b2bFixture(); input.customer.name = 'x'.repeat(201);
  const parsed = saveOrderSchema.safeParse({ orderKey: 'K', requestKey: 'R', expectedRevisionId: null, expectedVerificationId: null, expectedConfirmationId: null, input });
  expect(parsed.success).toBe(false);
  if (!parsed.success) expect(orderFailure(parsed.error)).toMatchObject({ category: 'validation', issues: [{ path: ['customer', 'name'], message: 'Sprawdź wartość pola i dozwolony zakres.' }] });
});
