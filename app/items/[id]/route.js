import { act, remove } from "../../../lib/store.mjs";
import { body, handle, requireUser } from "../../../lib/session";
export const PATCH = handle(async (request, { params }) => {
  const user = await requireUser();
  act(user.id, (await params).id, await body(request));
  return Response.json({ ok: true });
});
export const DELETE = handle(async (request, { params }) => {
  const user = await requireUser();
  remove(user.id, (await params).id);
  return Response.json({ ok: true });
});
