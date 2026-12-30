import { createMember } from "@/lib/accounts";
import { readBody, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const POST = route(async (req) => {
  await requireUser("santa");
  const { username, password } = await readBody(req);
  await createMember(username, password);
});
