'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/Button';
import { saveProductionRecordAction } from './record.actions';
import type { RecorderCommand } from './schema';
import type { BatchStart } from './start-handoff';

type Start = Extract<RecorderCommand, { kind: 'start_guided_batch' }>;
type Attempt = { siteId: string; command: Start };

export function RefreshProductionBoard() {
  const router = useRouter();
  return <Button type="button" onClick={() => router.refresh()}>Odśwież potwierdzoną historię</Button>;
}

export default function GuidedStart({ siteId, payload, className, fallback, startLabel = 'Utwórz i rozpocznij partię' }: {
  siteId?: string; payload?: BatchStart; className?: string; fallback?: ReactNode; startLabel?: string;
}) {
  const busy = useRef(false);
  const [working, setWorking] = useState(false);
  const [retry, setRetry] = useState<Attempt>();
  const [message, setMessage] = useState('');

  async function start() {
    if (busy.current) return;
    const attempt: Attempt | undefined = retry ?? (siteId && payload ? { siteId, command: {
      kind: 'start_guided_batch', batchId: crypto.randomUUID(), requestKey: crypto.randomUUID(),
      expectedRevision: 0, occurredAt: new Date().toISOString(), payload,
    } } : undefined);
    if (!attempt) return;
    busy.current = true;
    setWorking(true);
    setMessage('');
    try {
      const result = await saveProductionRecordAction(attempt.siteId, attempt.command);
      if (result.ok) {
        window.location.assign(`/production-records/${encodeURIComponent(result.receipt.siteId)}/${encodeURIComponent(result.receipt.batchId)}`);
        return;
      }
      setRetry(result.code === 'unconfirmed' ? attempt : undefined);
      setMessage(result.message);
    } catch {
      setRetry(attempt);
      setMessage('Nie potwierdzono startu partii. Ponów ten sam start.');
    }
    busy.current = false;
    setWorking(false);
  }

  return <div>
    {!siteId && !working && !retry && fallback !== undefined ? fallback :
      <button className={className} type="button" disabled={working || ((!siteId || !payload) && !retry)} onClick={() => void start()}>
        {working ? 'Uruchamianie…' : retry ? 'Ponów ten sam start' : startLabel} <span aria-hidden="true">→</span>
      </button>}
    {message && <p role="alert">{message}</p>}
    {retry && <p>Ponowienie użyje pierwotnego zakładu, wersji receptury i ilości, niezależnie od zmian w kalkulatorze.</p>}
  </div>;
}
