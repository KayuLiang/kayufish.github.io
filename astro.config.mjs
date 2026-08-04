import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://kayufish.link',
  output: 'static',
  integrations: [mdx()],
});
