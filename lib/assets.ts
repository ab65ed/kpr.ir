/**
 * The CMS stores absolute S3 URLs. All of those files were downloaded with
 * their original basename into /public/images, so pointing at the local copy
 * keeps the rebuild identical and fully offline-capable.
 */
export function asset(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("/")) return url;
  const clean = url.split("?")[0];
  const base = clean.substring(clean.lastIndexOf("/") + 1);
  return base ? `/images/${base}` : url;
}
