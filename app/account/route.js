import { signIn, signOut } from "../../lib/store.mjs";
import { body, handle, setToken, token } from "../../lib/session";
export const POST = handle(async (request) => {
  const next = signIn(await body(request));
  signOut(await token());
  await setToken(next);
  return Response.json({ ok: true });
});
export const DELETE = handle(async () => {
  signOut(await token());
  await setToken("");
  return Response.json({ ok: true });
});
