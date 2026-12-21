import { add, list } from "../../lib/store.mjs";
import { body, currentUser, handle, requireUser } from "../../lib/session";
export const GET = handle(async () => {
  const user = await currentUser();
  return Response.json(
    { user, items: list(user?.id) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
});
export const POST = handle(async (request) => {
  const user = await requireUser();
  const id = add(user.id, await body(request));
  return Response.json({ id }, { status: 201 });
});
