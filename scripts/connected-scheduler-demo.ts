import assert from 'node:assert/strict';

const cases = { baseline: [0, 0], 'plan-v2': [1, 0], 'workforce-v2': [0, 1], 'both-v2': [1, 1] } as const;

async function main() {
  const id = process.argv[2];
  const singleCase = (Object.keys(cases) as (keyof typeof cases)[]).find(name => name === id);
  if (process.argv.length !== 3 || (!singleCase && id !== 'evidence')) {
    process.stderr.write('Connected scheduler: invalid case.\n');
    process.exitCode = 1;
    return;
  }
  try {
    const { withConnectedTarget } = await import('../src/features/optimization/connected');
    const { reportConnectedScheduler } = await import('../src/features/optimization/report');
    const { seedConnectedScheduler } = await import('../src/tests/fixtures/connected-scheduler');
    const output = await withConnectedTarget(async ({ payload, read, businessRows }) => {
      const { plan, workforce, contacts, loginAdmin, loginBaker } = await seedConnectedScheduler(payload);
      const admin = await loginAdmin();
      const solve = async (choice: keyof typeof cases, headers = admin) => {
        const [p, w] = cases[choice];
        return reportConnectedScheduler(await read(headers, { plan: plan[p], workforce: workforce[w] }, contacts));
      };
      if (singleCase) {
        const result = await solve(singleCase);
        if (!result.ok) process.exitCode = 1;
        return result;
      }
      const baker = await loginBaker();
      const before = await businessRows();
      const baseline = await solve('baseline');
      const changedPlan = await solve('plan-v2');
      const changedWorkforce = await solve('workforce-v2');
      const replay = await solve('baseline');
      assert.ok(baseline.ok && changedPlan.ok && changedWorkforce.ok && replay.ok);
      const denials = { baker: await solve('baseline', baker), anonymous: await solve('baseline', new Headers()) };
      assert.ok(!denials.baker.ok && denials.baker.code === 'workforce_source' && !denials.anonymous.ok && denials.anonymous.code === 'authentication');
      assert.deepEqual(await businessRows(), before);
      return { schemaVersion: 1, receipts: { baseline: baseline.receipt, changedPlan: changedPlan.receipt,
        changedWorkforce: changedWorkforce.receipt, replay: replay.receipt }, denials, businessRowsUnchanged: true };
    });
    process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  } catch {
    process.stderr.write('Connected scheduler: execution failed.\n');
    process.exitCode = 1;
  }
}

void main();
