'use client';

import { useState, type FormEvent } from 'react';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import styles from './LoginForm.module.css';

export default function LoginForm({ destination }: { destination: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/users/login', {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      if (response.ok) {
        window.location.replace(destination);
        return;
      }
      if (response.status !== 401) throw new Error('Sign-in request failed');
      setError('Nieprawidłowy e-mail lub hasło. Sprawdź dane i spróbuj ponownie.');
    } catch {
      setError('Nie udało się połączyć z usługą logowania. Spróbuj ponownie.');
    }
    setPending(false);
  }

  return <form className={styles.form} method="post" onSubmit={signIn}>
    <InputField id="login-email" name="email" type="email" label="E-mail" required autoComplete="username" />
    <InputField id="login-password" name="password" type="password" label="Hasło" required autoComplete="current-password" />
    {error && <p role="alert">{error}</p>}
    <Button type="submit" disabled={pending}>{pending ? 'Logowanie…' : 'Zaloguj się'}</Button>
  </form>;
}
