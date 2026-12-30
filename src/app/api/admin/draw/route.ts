import { runDraw } from "@/lib/draw";
import { readBody, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const POST = route(async (req) => {
  await requireUser("santa");
  await runDraw((await readBody(req)).memberIds);
});
