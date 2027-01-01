export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Exact cute-agent binary from Dhyey Patel's VyapaarSetu repo (snapshot
// pushes are text-only); stream it so git-source deploys keep the agents.
export async function GET() {
  const upstream = await fetch(
    "https://raw.githubusercontent.com/DhyeyPatel007/vyapaarsetu/main/public/body4.webp",
    { cache: "no-store" }
  );
  if (!upstream.ok) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  headers.set("content-type", "image/webp");
  headers.set("cache-control", "public, max-age=86400");
  return new Response(upstream.body, { status: 200, headers });
}
