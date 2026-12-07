import assert from 'node:assert/strict';

export function assertAppSignIn(response: Response, body: string, origin: string, path: string) {
  let destination: string | null | undefined;
  if (response.status === 307) {
    destination = response.headers.get('location');
  } else {
    // A redirect after streaming starts is carried in the HTML or Flight response.
    assert.equal(response.status, 200, 'Expected application sign-in redirect');
    destination = /<meta\b[^>]*http-equiv="refresh"[^>]*content="\d+;url=([^"]+)"/i.exec(body)?.[1]?.replaceAll('&amp;', '&')
      ?? /NEXT_REDIRECT;(?:replace|push);([^"\\]+);307;/.exec(body)?.[1];
  }
  assert.ok(destination, 'Missing application sign-in redirect');
  assert.equal(new URL(destination, origin).href, `${origin}/login?${new URLSearchParams({ returnTo: path })}`);
}
