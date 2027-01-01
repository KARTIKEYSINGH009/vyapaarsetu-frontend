export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Exact UI references /team.webp. The team image exceeds the Vercel
// connector upload argument limit, so stream the identical file from the
// public frontend repo. UI file remains byte-for-byte from the zip.
export async function GET(request: Request) {
  const range = request.headers.get("range");
  const upstream = await fetch(
    "https://raw.githubusercontent.com/KARTIKEYSINGH009/vyapaarsetu-frontend/main/public/team.webp",
    { headers: range ? { range } : {}, cache: "no-store" }
  );
  if (!upstream.ok && upstream.status !== 206)
    return new Response("Not found", { status: 404 });
  const headers = new Headers();
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges"])
    { const v = upstream.headers.get(h); if (v) headers.set(h, v); }
  if (!headers.has("content-type")) headers.set("content-type", "image/webp");
  headers.set("cache-control", "public, max-age=86400");
  return new Response(upstream.body, { status: upstream.status, headers });
}
