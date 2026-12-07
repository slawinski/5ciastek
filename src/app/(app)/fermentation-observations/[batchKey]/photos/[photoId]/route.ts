import { getPayload } from 'payload';
import config from '@/payload.config';
import { readObservationPhoto } from '@/features/fermentation-observations/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export async function GET(request: Request, { params }: { params: Promise<{ batchKey: string; photoId: string }> }) {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: request.headers, canSetHeaders: false });
    const { batchKey, photoId } = await params;
    const bytes = await readObservationPhoto(payload, user, batchKey, photoId);
    return new Response(new Uint8Array(bytes), { headers: { ...privateHeaders, 'Content-Type': 'image/jpeg' } });
  } catch {
    return new Response(null, { status: 404, headers: privateHeaders });
  }
}
