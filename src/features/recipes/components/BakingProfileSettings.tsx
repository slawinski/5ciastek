import type { BakingProfile } from '../baking-profile';

export default function BakingProfileSettings({ profile }: { profile: BakingProfile }) {
  return <>
    <p><strong>{profile.name} · wersja {profile.revision}</strong></p>
    {profile.oven && <p>Piec: {profile.oven}</p>}
    {profile.program && <p>Program: {profile.program}</p>}
    <ol>{profile.steps.map((step, index) => <li key={index}>
      {step.temperatureC} °C{step.minutes != null && <> · {step.minutes} min</>}{step.instruction && <> · {step.instruction}</>}
    </li>)}</ol>
  </>;
}
