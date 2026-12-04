/**
 * The public URL, used for absolute links in metadata (link previews need them).
 * Set NEXT_PUBLIC_SITE_URL for a custom domain; on Vercel the production URL is picked up automatically.
 */
export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
);
