// @vitest-environment jsdom
import { StrictMode, type PropsWithChildren } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Catalog from './Catalog';
import { freezeRecipe } from '../publication';

vi.mock('@/components/PageLayout', () => ({ PageLayout: ({ children }: PropsWithChildren) => <main>{children}</main> }));

interface PendingRequest {
  url: string;
  signal?: AbortSignal | null;
  resolve: (response: Response) => void;
  reject: (reason: Error) => void;
}
function requests() {
  const pending: PendingRequest[] = [];
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, options?: RequestInit) => new Promise<Response>((resolve, reject) => {
    // Deliberately ignore abort: generation checks must also guard queued completions.
    pending.push({ url: String(input), signal: options?.signal, resolve, reject });
  })));
  return pending;
}
const publication = (id: number, name: string) => ({ id, recipe: id, version: 1, snapshot: freezeRecipe({ name, standalone: true, yield: 1, description: name, process: [{ instruction: 'Test' }], ingredients: [{ mass: '1', ingredient: { id: 1, name: 'Mąka', kind: 'flour', flourType: 'A' } }] }) });
const json = (data: object, status = 200) => new Response(JSON.stringify(data), { status });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('denies a forbidden catalog read without offering credentials or showing publications', async () => {
  const pending = requests();
  render(<Catalog />);
  await act(async () => pending[0].resolve(json({ docs: [publication(1, 'Private bread')] }, 403)));
  expect(screen.getByRole('alert').textContent).toContain('Brak dostępu do katalogu receptur');
  expect(screen.queryByLabelText('Hasło')).toBeNull();
  expect(screen.queryByRole('link', { name: /zaloguj/i })).toBeNull();
  expect(screen.queryByRole('region', { name: 'Katalog publikacji' })).toBeNull();
  expect(screen.queryByText(/Private bread/)).toBeNull();
});

it('offers shared sign-in with a return to Recipes when the session expires', async () => {
  const pending = requests();
  const view = render(<Catalog />);
  await act(async () => pending[0].resolve(json({}, 401)));
  expect(screen.getByRole('alert').textContent).toContain('Sesja wygasła');
  expect(screen.getByRole('link', { name: 'Zaloguj się ponownie' }).getAttribute('href')).toBe('/login?returnTo=%2Frecipes');
  expect(screen.queryByLabelText('Hasło')).toBeNull();
  expect(screen.queryByRole('region', { name: 'Katalog publikacji' })).toBeNull();

  // Shared sign-in replaces the document; the returned catalog reads with the new session.
  view.unmount();
  render(<Catalog />);
  await act(async () => pending[1].resolve(json({ docs: [] })));
  expect(screen.getByRole('status').textContent).toBe('Brak pasujących opublikowanych receptur.');
  expect(screen.queryByRole('alert')).toBeNull();
});

it.each(['401', '403', 'network rejection', 'malformed JSON', 'stale success'])('ignores an old %s completion after a transport retry and catalog selection', async completion => {
  const pending = requests();
  render(<StrictMode><Catalog /></StrictMode>);
  expect(pending).toHaveLength(2);
  await act(async () => pending[1].reject(new Error('Connection lost')));
  expect(screen.getByRole('alert').textContent).toContain('Nie udało się pobrać receptur');
  fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
  expect(pending).toHaveLength(3);
  expect(pending[2].url).toBe(pending[1].url);
  await act(async () => pending[2].resolve(json({ docs: [publication(2, 'Fresh bread')] })));
  fireEvent.click(screen.getByRole('button', { name: 'Fresh bread · v1' }));
  expect(screen.getByRole('article', { name: 'Szczegóły receptury' })).toBeTruthy();
  await act(async () => {
    if (completion === 'network rejection') pending[0].reject(new Error('delayed failure'));
    else if (completion === 'malformed JSON') pending[0].resolve(new Response('invalid json'));
    else if (completion === 'stale success') pending[0].resolve(json({ docs: [publication(1, 'Old bread')] }));
    else pending[0].resolve(json({}, Number(completion)));
  });
  expect(screen.getByRole('region', { name: 'Katalog publikacji' })).toBeTruthy();
  expect(screen.getByRole('article', { name: 'Szczegóły receptury' }).textContent).toContain('Fresh bread');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByRole('link', { name: /zaloguj/i })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Old bread · v1' })).toBeNull();
  expect(pending[0].signal?.aborted).toBe(true);
});

it('aborts and invalidates pending body parsing on effect cleanup', async () => {
  const pending = requests();
  const mounted = render(<Catalog />);
  let finishBody!: (body: object) => void;
  const body = new Promise<object>(resolve => { finishBody = resolve; });
  const response = json({});
  vi.spyOn(response, 'json').mockReturnValue(body);
  await act(async () => pending[0].resolve(response));
  expect(response.json).toHaveBeenCalledOnce();
  mounted.unmount();
  expect(pending[0].signal?.aborted).toBe(true);
  await act(async () => finishBody({ docs: [publication(1, 'Obsolete')] }));
  expect(screen.queryByRole('main')).toBeNull();
});

it('ignores body parsing from a previous catalog visit after a new visit loads', async () => {
  const pending = requests();
  const view = render(<Catalog />);
  let finishBody!: (body: object) => void;
  const body = new Promise<object>(resolve => { finishBody = resolve; });
  const response = json({});
  vi.spyOn(response, 'json').mockReturnValue(body);
  await act(async () => pending[0].resolve(response));
  expect(response.json).toHaveBeenCalledOnce();
  view.unmount();
  render(<Catalog />);
  await act(async () => pending[1].resolve(json({ docs: [publication(2, 'Fresh bread')] })));
  fireEvent.click(screen.getByRole('button', { name: 'Fresh bread · v1' }));
  await act(async () => finishBody({ docs: [publication(1, 'Obsolete body')] }));
  expect(screen.getByRole('article', { name: 'Szczegóły receptury' }).textContent).toContain('Fresh bread');
  expect(screen.queryByRole('button', { name: 'Obsolete body · v1' })).toBeNull();
  expect(pending[0].signal?.aborted).toBe(true);
});
