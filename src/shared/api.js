// The connection to the server. Every answer is data; a refusal arrives as an error with the
// message that is shown to the person.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

/** What the server already knew when it sent the page: who is signed in, and the website's address. */
export const boot = JSON.parse(document.getElementById('boot').textContent);

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      // A form with a file names its own type
      headers: body === undefined || body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'No connection. Please check your internet and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  // The session has ended: load the page again, which then shows the sign-in
  if (response.status === 401 && boot.user) window.location.reload();
  throw new ApiError(response.status, data.error || 'Something went wrong. Please try again.');
}

export const get = (path) => request('GET', path);
export const post = (path, body = {}) => request('POST', path, body);
export const remove = (path) => request('DELETE', path);
/** Sends a file with some fields: upload('/documents', file, { kind: 'bill' }). */
export function upload(path, file, fields = {}) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  form.set('file', file);
  return request('POST', path, form);
}

/** Data of an address, kept while moving between pages. every: refresh in seconds while the page is open. keep: how many seconds it counts as fresh, for what is read from QuickBooks each time. */
export const useApi = (path, { every = 0, enabled = true, keep } = {}) =>
  useQuery({ queryKey: [path], queryFn: () => get(path), refetchInterval: every ? every * 1000 : false, enabled, ...(keep && { staleTime: keep * 1000, gcTime: keep * 1000 }) });

/**
 * A change on the server. run() carries it out and refreshes everything on screen, or only the addresses in refresh.
 * note says what worked, error what did not.
 */
export function useAction(action, { done = '', onDone, refresh } = {}) {
  const client = useQueryClient();
  const [state, setState] = useState({ busy: false, error: '', note: '' });
  async function run(...args) {
    setState({ busy: true, error: '', note: '' });
    try {
      const result = await action(...args);
      await (refresh ? Promise.all(refresh.map((path) => client.invalidateQueries({ queryKey: [path] }))) : client.invalidateQueries());
      setState({ busy: false, error: '', note: typeof done === 'function' ? done(result, ...args) : done });
      onDone?.(result, ...args);
      return result;
    } catch (error) {
      setState({ busy: false, error: error.message, note: '' });
      return undefined;
    }
  }
  return { ...state, run };
}

/** The fields of a form as plain text. Use as onSubmit={onSubmit(send)}. */
export const onSubmit = (send) => (event) => {
  event.preventDefault();
  send(Object.fromEntries(new FormData(event.currentTarget)), event.currentTarget);
};
