import type { MetadataRoute } from "next";

import { siteConfig } from "../config/site";

const routes = ["", "/calendar", "/profs", "/stats"];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    changeFrequency: "monthly",
    priority: route ? 0.8 : 1,
  }));
}
