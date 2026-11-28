// @ts-check
import { defineConfig } from 'astro/config';

// 本地联调：/v1 与下载路径由开发服务器代理到后端本地实例（wrangler dev 默认 8787）。
// 生产环境不需要代理——同源的 /v1、/get 由 Cloudflare Worker 路由处理。
const backendOrigin = process.env.BACKEND_ORIGIN ?? 'http://localhost:8787';
const downloadPath = process.env.PUBLIC_DOWNLOAD_PATH ?? '/get';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.cfamg.cn',
  vite: {
    css: {
      postcss: './postcss.config.cjs',
    },
    server: {
      proxy: {
        // 保留开发服务器 Origin，便于后端把它加入 .dev.vars 的 ALLOWED_ORIGINS。
        '/v1': { target: backendOrigin, changeOrigin: false },
        [downloadPath]: { target: backendOrigin, changeOrigin: false },
      },
    },
  },
});
