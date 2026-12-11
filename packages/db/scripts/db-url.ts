/** Neon databases are reached over HTTPS with Neon's serverless driver. */
export const isNeon = (url: string) => new URL(url).hostname.endsWith(".neon.tech");
