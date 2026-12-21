import { cookies } from "next/headers";
import { Problem, userFor } from "./store.mjs";

const name = "foundry-session";
export async function token() {
  return (await cookies()).get(name)?.value;
}
export async function setToken(value) {
  (await cookies()).set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: value ? 31536000 : 0,
    secure: process.env.COOKIE_SECURE === "true",
  });
}
export async function currentUser() {
  return userFor(await token());
}
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new Problem("Sign in first.", 401);
  return user;
}
export async function body(request) {
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > 600000
  )
    throw new Problem("That request could not be read.");
  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object")
    throw new Problem("That request could not be read.");
  return input;
}
// Turns a Problem into a JSON error the interface can show.
export function handle(route) {
  return async (...args) => {
    try {
      return await route(...args);
    } catch (error) {
      if (!(error instanceof Problem)) throw error;
      return Response.json({ error: error.message }, { status: error.status });
    }
  };
}
