'use client';

import { useRef, useState } from 'react';
import { saveProductionRecordAction } from './record.actions';
import type { RecorderCommand } from './schema';

type Start = Extract<RecorderCommand, { kind: 'start_guided_batch' }>;

export default function GuidedStart({ siteId, publicationId, plannedPieces, className }: Start['payload'] & { siteId: string; className?: string }) {
  const request = useRef<Start | null>(null);
  const busy = useRef(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');

  async function start() {
    if (busy.current) return;
    busy.current = true;
    setWorking(true);
    setMessage('');
    const command: Start = request.current ?? { kind: 'start_guided_batch', batchId: crypto.randomUUID(), requestKey: crypto.randomUUID(),
      expectedRevision: 0, occurredAt: new Date().toISOString(), payload: { publicationId, plannedPieces } };
    request.current = command;
    try {
      const result = await saveProductionRecordAction(siteId, command);
      if (result.ok) {
        window.location.assign(`/production-records/${encodeURIComponent(result.receipt.siteId)}/${encodeURIComponent(result.receipt.batchId)}`);
        return;
      }
      if (result.code !== 'unconfirmed') request.current = null;
      setMessage(result.message);
    } catch { setMessage('Nie potwierdzono startu partii. Ponów ten sam start.'); }
    busy.current = false;
    setWorking(false);
  }

  return <div>
    <button className={className} type="button" disabled={working} onClick={() => void start()}>
      {working ? 'Uruchamianie…' : request.current ? 'Ponów ten sam start' : 'Utwórz i rozpocznij partię'} <span aria-hidden="true">→</span>
    </button>
    {message && <p role="alert">{message}</p>}
  </div>;
}
