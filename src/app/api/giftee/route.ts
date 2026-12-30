import { gifteePicks, openGift } from "@/lib/draw";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/session";

/** Peek at the giftee's interests. */
export const GET = route(async () => gifteePicks((await requireUser("member")).id));

/** Open the gift to reveal the giftee. */
export const POST = route(async () => openGift((await requireUser("member")).id));
