import { getSitemapPartition, PARTITIONS, uniqueSitemapEntries } from "../lib/sitemapPartitions";

export const dynamic = "force-dynamic";

/**
 * Aggregate /sitemap.xml.
 *
 * Built from exactly the same partition functions that serve /sitemap-index.xml and
 * /sitemaps/<segment>.xml, so the aggregate and partitioned inventories are always
 * identical (they previously used separate hard-coded lists).
 *
 * Membership rules (lib/sitemapPartitions.js): only canonical, indexable, public URLs.
 * Products come from /api/sitemap-data, which applies the same indexability policy as
 * the product page's robots meta. lastmod is the record's own updatedAt — never "now".
 *
 * If the backend is unavailable the request fails (5xx) instead of silently publishing a
 * partial sitemap; search engines retry sitemap fetch errors.
 */
export default async function sitemap() {
  const parts = await Promise.all(PARTITIONS.map((segment) => getSitemapPartition(segment)));
  return uniqueSitemapEntries(parts.flat().filter(Boolean)).map((entry) => ({
    url: entry.url,
    ...(entry.lastModified && !Number.isNaN(entry.lastModified.getTime()) ? { lastModified: entry.lastModified } : {}),
  }));
}
