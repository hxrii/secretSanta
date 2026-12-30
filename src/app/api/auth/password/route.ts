import { changePassword } from "@/lib/accounts";
import { readBody, route } from "@/lib/http";
import { endOtherSessions, requireUser } from "@/lib/session";

export const POST = route(async (req) => {
  const user = await requireUser();
  const { current, next } = await readBody(req);
  await changePassword(user.id, current, next);
  await endOtherSessions(user.id);
});
