export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Landing film (36s, built from real judge-demo UI captures). The MP4 is
// stored as static chunks under /film-chunks because the deployment upload
// argument limit cannot inline the whole film; this route reassembles it
// with HTTP Range support so the exact-UI player is unchanged.
const CHUNKS = 14;
let cached: Buffer | null = null;

async function loadFilm(origin: string): Promise<Buffer> {
  if (cached) return cached;
  const parts = await Promise.all(
    Array.from({ length: CHUNKS }, async (_, i) => {
      const name = String(i).padStart(2, "0");
      const res = await fetch(`${origin}/film-chunks/${name}.bin`, {
        cache: "force-cache",
      });
      if (!res.ok) throw new Error(`film chunk ${name} ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    })
  );
  cached = Buffer.concat(parts);
  return cached;
}

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  let film: Buffer;
  try {
    film = await loadFilm(origin);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const headers = new Headers({
    "content-type": "video/mp4",
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=86400",
  });
  const range = request.headers.get("range");
  const match = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (match) {
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Math.min(Number(match[2]), film.length - 1) : film.length - 1;
    if (start > end || start >= film.length) {
      headers.set("content-range", `bytes */${film.length}`);
      return new Response(null, { status: 416, headers });
    }
    const slice = film.subarray(start, end + 1);
    headers.set("content-range", `bytes ${start}-${end}/${film.length}`);
    headers.set("content-length", String(slice.length));
    return new Response(new Uint8Array(slice), { status: 206, headers });
  }
  headers.set("content-length", String(film.length));
  return new Response(new Uint8Array(film), { status: 200, headers });
}
