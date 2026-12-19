import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, existsSync } from 'node:fs';
import { site } from './src/data/site';

// El blog entra en el sitemap solo cuando hay artículos publicados.
const blogDir = './src/content/blog';
const hasPosts =
  existsSync(blogDir) && readdirSync(blogDir).some((f) => /\.(md|mdx)$/.test(f) && !f.startsWith('_'));

export default defineConfig({
  site: site.url,
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes('/aviso-legal') &&
        !page.includes('/privacidad') &&
        (hasPosts || !page.includes('/blog')),
    }),
  ],
});
