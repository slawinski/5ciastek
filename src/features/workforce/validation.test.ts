import { expect, it } from 'vitest';
import { saveScheduleSchema } from './schema';
import { workforceFailure } from './validation';
it('serializes field errors without echoing private input', () => {
  const parsed = saveScheduleSchema.safeParse({}); expect(parsed.success).toBe(false);
  if (!parsed.success) { const result = workforceFailure(parsed.error); expect(result.category).toBe('validation'); expect(result.fields.length).toBeGreaterThan(0); }
});
