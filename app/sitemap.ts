import type { MetadataRoute } from 'next'
const BASE = 'https://app.heshanofc.site'
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/music', '/movies', '/images', '/ai', '/chat'].map((p) => ({
    url: BASE + p, lastModified: new Date(), changeFrequency: 'daily', priority: p === '' ? 1 : 0.7,
  }))
}
