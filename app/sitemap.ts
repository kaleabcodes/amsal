import type { MetadataRoute } from 'next';
import { SITE } from './shared';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: SITE, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/docs`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE}/studio`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
  ];
}
