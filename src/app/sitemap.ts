import type { MetadataRoute } from "next";

import { siteUrl } from "@/config/site";
import { projects } from "@/content/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    { url: new URL("/", base).href, changeFrequency: "monthly", priority: 1 },
    ...projects.map((project) => ({
      url: new URL(`/work/${project.slug}`, base).href,
      changeFrequency: "monthly" as const,
      priority: project.kind === "work" ? 0.8 : 0.6,
    })),
  ];
}
