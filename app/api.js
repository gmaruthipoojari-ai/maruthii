export async function send(url, method, data) {
  let result;
  try {
    result = await fetch(url, {
      method,
      headers: data ? { "Content-Type": "application/json" } : undefined,
      body: data && JSON.stringify(data),
    });
  } catch {
    throw Error("Could not reach the server. Try again.");
  }
  const reply = await result.json().catch(() => ({}));
  if (!result.ok)
    throw Error(reply.error || "Something went wrong. Try again.");
  return reply;
}
