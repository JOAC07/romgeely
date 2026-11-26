// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Dominio PENDIENTE. Cuando esté confirmado, definir la variable de entorno
// SITE_URL (ej.: https://dominio.com.ar) en Cloudflare Pages.
// Sin SITE_URL no se generan el sitemap ni las URLs canónicas.
const site = process.env.SITE_URL;

export default defineConfig({
  site,
  output: 'static',
  integrations: [react(), ...(site ? [sitemap()] : [])],
  vite: {
    plugins: [tailwindcss()],
  },
});
