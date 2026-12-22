import type { MetadataRoute } from "next";
import { getAuctions, getEvents, getJobs } from "@/lib/api";

export const dynamic = "force-dynamic";

const STATIC_ROUTES = [
  "",
  "/about/introduce",
  "/about/manager-note",
  "/about/routing-basis",
  "/about/certificate",
  "/about/honors",
  "/phases",
  "/social",
  "/events",
  "/multi-media",
  "/auction",
  "/jobs",
  "/invite-companies",
  "/e-service",
  "/survey",
  "/contact-us",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://kpr-co.com").replace(/\/$/, "");
  const now = new Date();

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/events" || route === "/auction" ? "daily" : "monthly",
    priority: route === "" ? 1 : route === "/events" || route === "/auction" ? 0.85 : 0.7,
  }));

  try {
    const [events, jobs, auctions] = await Promise.all([
      getEvents(),
      getJobs(),
      getAuctions(),
    ]);

    for (const ev of events) {
      entries.push({
        url: `${baseUrl}/events/${ev.id}`,
        lastModified: ev.updatedAt ? new Date(ev.updatedAt) : now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
    for (const job of jobs) {
      entries.push({
        url: `${baseUrl}/jobs/${job.id}`,
        lastModified: job.createdAt ? new Date(job.createdAt) : now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const auc of auctions) {
      entries.push({
        url: `${baseUrl}/auction/${auc.id}`,
        lastModified: auc.createdAt ? new Date(auc.createdAt) : now,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  } catch {
    // Return static routes cleanly if DB is unavailable during build-time checks
  }

  return entries;
}
