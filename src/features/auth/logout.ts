/** Ends the current session and replaces the document; rejects if sign-out is unconfirmed. */
export async function logout() {
  const response = await fetch('/api/users/logout', { method: 'POST', redirect: 'error' });
  if (!response.ok) throw new Error('Sign-out failed');
  window.location.replace('/');
}
