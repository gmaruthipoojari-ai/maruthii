import { photo } from "../../../../lib/store.mjs";
export async function GET(request, { params }) {
  const data = photo((await params).id);
  if (!data) return new Response(null, { status: 404 });
  return new Response(Buffer.from(data.split(",")[1], "base64"), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=86400",
    },
  });
}
