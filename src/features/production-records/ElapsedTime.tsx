'use client';

import { useEffect, useState } from 'react';

export function formatDuration(value: number) {
  const whole = Math.floor(value);
  if (!whole) return value > 0 ? '< 1 min' : '0 min';
  const hours = Math.floor(whole / 60);
  return hours ? `${hours} godz.${whole % 60 ? ` ${whole % 60} min` : ''}` : `${whole} min`;
}

export default function ElapsedTime({ startedAt, asOf, minimum = 0, frozen = false }: {
  startedAt: string; asOf: number; minimum?: number; frozen?: boolean;
}) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (frozen) return;
    const mountedAt = Date.now();
    const interval = setInterval(() => setOffset(Math.max(0, Date.now() - mountedAt)), 1_000);
    return () => clearInterval(interval);
  }, [frozen]);
  const seconds = Math.max(0, Math.floor((Math.max(asOf + (frozen ? 0 : offset), minimum) - Date.parse(startedAt)) / 1_000));
  return <span>{seconds >= 3_600 ? formatDuration(seconds / 60) : `${Math.floor(seconds / 60)} min ${seconds % 60} s`}</span>;
}
