import { pathToFileURL } from "node:url";
import path from "node:path";
const root = process.cwd();
export async function resolve(specifier, context, next) {
  if (specifier === "next/server") return next("next/server.js", context);
  if (specifier.startsWith("@/")) {
    const base = path.join(root, "src", specifier.slice(2));
    for (const cand of [base + ".ts", path.join(base, "index.ts")]) {
      try { return await next(pathToFileURL(cand).href, context); } catch {}
    }
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.(ts|js|mjs|json)$/.test(specifier)) {
    for (const cand of [specifier + ".ts", specifier + "/index.ts"]) {
      try { return await next(cand, context); } catch {}
    }
  }
  return next(specifier, context);
}
