/** Calls the app's API from the browser. Failures throw an Error with a readable message. */
export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the North Pole. Check your connection.");
  }
  // A 401 means the session ended, except on the login form where it means a wrong password.
  if (res.status === 401 && path !== "auth/login") window.location.reload();
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}
