import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/dashboard/", "/onboarding/"],
      },
    ],
    sitemap: "https://gehucommunity.vercel.app/sitemap.xml",
  };
}
