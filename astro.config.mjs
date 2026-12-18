// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://cmitsakopoulos.github.io',
  integrations: [preact()],
  vite: { plugins: [tailwindcss()] },
  build: { format: 'directory' },
});
