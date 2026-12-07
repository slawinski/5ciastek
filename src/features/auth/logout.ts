/** Ends the current session and replaces the document; rejects if sign-out is unconfirmed. */
export async function logout() {
  const response = await fetch('/api/users/logout', { method: 'POST', redirect: 'error' });
  // Payload returns 400 for an absent user on this endpoint.
  if (!response.ok && response.status !== 400) throw new Error('Sign-out failed');
  window.location.replace('/');
}
