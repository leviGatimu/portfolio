import type { MetadataRoute } from "next";
import { site } from "@/data/site";
import { projectWall } from "@/data/wall";
import { PROFILE_IMAGE } from "@/lib/seo";

/* The site is one page; sections are #anchors, which don't belong in a sitemap. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: site.url,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
      images: [PROFILE_IMAGE, ...projectWall.map((project) => project.image)].map((path) =>
        new URL(path, site.url).toString(),
      ),
    },
  ];
}
