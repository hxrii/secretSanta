import { query } from "@/lib/db";
import { HttpError, readBody, route } from "@/lib/http";
import { RULES } from "@/lib/rules";
import { requireUser } from "@/lib/session";

export const PUT = route(async (req) => {
  await requireUser("santa");
  const { label, endsAt } = await readBody(req);
  const text = typeof label === "string" ? label.trim() : "";
  const date = new Date(typeof endsAt === "string" ? endsAt : NaN);
  if (!text || text.length > RULES.timerLabelMax) throw new HttpError(400, "Give the countdown a short name.");
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    throw new HttpError(400, "Pick a date and time in the future.");
  }
  await query(
    `INSERT INTO timer (id, label, started_at, ends_at) VALUES (1, $1, now(), $2)
     ON CONFLICT (id) DO UPDATE SET label = excluded.label, started_at = excluded.started_at, ends_at = excluded.ends_at`,
    [text, date.toISOString()],
  );
});

export const DELETE = route(async () => {
  await requireUser("santa");
  await query("DELETE FROM timer");
});
