import { getSchedulerFixture, schedulerFixtureIds } from '../src/features/optimization/fixtures';
import { reportSchedulerFixture } from '../src/features/optimization/report';

const args = process.argv.slice(2);
const fixture = args.length === 1 ? getSchedulerFixture(args[0]) : undefined;

if (!fixture) {
  console.error(`Wybierz jeden wbudowany przypadek: ${schedulerFixtureIds.join(', ')}.\nUżycie: npm run demo:constraint-scheduler -- <przypadek>`);
  process.exitCode = 2;
} else {
  const report = reportSchedulerFixture(fixture);
  console.log(JSON.stringify(report, null, 2));
  if (report.status === 'invalid' || report.status === 'engine_error') process.exitCode = 1;
}
