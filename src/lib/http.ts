import { NextResponse } from "next/server";
import { ConfigError } from "./db";

/** An error whose message is meant for the person using the app. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Wraps an API handler: returns its result as JSON and turns errors into clean responses. */
export function route<A extends unknown[]>(handler: (req: Request, ...args: A) => Promise<unknown>) {
  return async (req: Request, ...args: A) => {
    try {
      const data = (await handler(req, ...args)) ?? { ok: true };
      return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      if (err instanceof HttpError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      if (err instanceof ConfigError) {
        return NextResponse.json({ error: err.message }, { status: 503 });
      }
      console.error(err);
      return NextResponse.json({ error: "Something broke in Secret Santa. Try again." }, { status: 500 });
    }
  };
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  // Requiring JSON also blocks form posts from other sites.
  if (!req.headers.get("content-type")?.includes("application/json")) {
    throw new HttpError(415, "Send JSON.");
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Send a JSON object.");
  return body;
}
