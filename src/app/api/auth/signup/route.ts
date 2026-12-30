import { createMember } from "@/lib/accounts";
import { readBody, route } from "@/lib/http";
import { startSession } from "@/lib/session";

export const POST = route(async (req) => {
  const { username, password } = await readBody(req);
  await startSession(await createMember(username, password));
});
