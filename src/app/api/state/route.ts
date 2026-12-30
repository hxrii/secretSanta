import { route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { loadState } from "@/lib/state";

export const GET = route(async () => loadState(await requireUser()));
