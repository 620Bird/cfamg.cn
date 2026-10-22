// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://cfamg.cn',
  vite: {
    css: {
      postcss: './postcss.config.cjs',
    },
  },
});
