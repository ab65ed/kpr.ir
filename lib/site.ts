/**
 * Canonical site origin for metadataBase, robots and sitemap.
 * The official company website is kpr-co.com (CMS images are served from
 * s3-new.kpr-co.com); kpr.ir is only the repository name. Override per
 * environment with NEXT_PUBLIC_SITE_URL if the domain ever changes.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://kpr-co.com"
).replace(/\/+$/, "");
