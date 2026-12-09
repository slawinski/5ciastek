import type { NextRequest } from 'next/server';
import { isFocusedReleasePath, unfinishedFeaturesEnabled } from './features/release/scope';

export function proxy(request: NextRequest) {
  if (!unfinishedFeaturesEnabled() && !isFocusedReleasePath(request.nextUrl.pathname)) {
    return new Response('Nie znaleziono strony.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
}
