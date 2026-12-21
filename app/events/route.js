import { subscribe } from "../../lib/db.mjs";
export const dynamic = "force-dynamic";
// Server-sent events: tells every open page to reload its list after a change.
export async function GET(request) {
  const encoder = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (value) => {
        try {
          controller.enqueue(encoder.encode(value));
        } catch {
          stop();
        }
      };
      const unsubscribe = subscribe(() => send("data: change\n\n"));
      const heartbeat = setInterval(() => send(": still here\n\n"), 25000);
      stop = () => {
        unsubscribe();
        clearInterval(heartbeat);
      };
      request.signal.addEventListener("abort", () => stop());
      send("retry: 2000\n\n");
    },
    cancel() {
      stop();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
