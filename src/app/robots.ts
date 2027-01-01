import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms", "/contact"],
        disallow: ["/api/", "/dashboard", "/login", "/signup", "/judge-demo", "/agent-flow", "/preview", "/app"],
      },
    ],
    sitemap: "https://vyapaarsetu-ai.vercel.app/sitemap.xml",
  }
}
