# 下载入口对接（后端下载统计）

本站下载不再直连对象存储 CDN，改为走自己域名下的后端下载路径。每开始一次下载由后端计入本站下载统计，前端不做任何埋点。

- 接口契约：仓库根目录《软件网站对接文档.md》，第 2.2 节「下载按钮」。
- 本页只说明本站实际改了什么、服务端要配合什么、怎么验证。

## 1. 前端改动

| 位置 | 改动 |
| --- | --- |
| `src/config/site.ts` | 新增 `SOFTWARE_CODE`、`DOWNLOAD_PATH`，`DOWNLOAD_URL` 改为同源相对地址 |
| `src/pages/download.astro` | 下载按钮指向 `DOWNLOAD_URL`；去掉 `download="CrossFireAMG.zip"` 与 `rel`；卡片增加版本号、停用提示节点与 `pub/software` 增强脚本 |
| `astro.config.mjs` | 开发服务器把 `/v1` 和下载路径代理到 `BACKEND_ORIGIN`（默认 `http://localhost:8787`） |

生成的链接形态：

```html
<a href="/get?software_code=CFAMG" class="btn-primary ...">Windows 下载 (.zip)</a>
```

刻意保持的约束（都来自接口文档，破坏任一条统计就会不准或下载失效）：

- 同源相对路径，不加 `target="_blank"`、不加跨域 CDN 地址。
- 不加 `download` 属性——浏览器会把它当附件处理，但文档要求普通同源跳转即可。
- 不加跳转页、不加 `utm_*` 等额外参数、不加前端计数请求。后端按「同一 IP + 同一软件，10 分钟窗口」去重，前端重复上报只会污染数据。
- 下载路径单独用 `/get`，不占用 `/download`：`/download` 是本站的下载介绍页（Astro 静态页），把它交给 Worker 路由接管会让页面依赖后端可用性。

### 版本号与停用状态（可选增强）

页面加载时 `POST /v1/pub/software`：

- 成功：用 `data.latest_version` 覆盖卡片上的兜底版本号（`FALLBACK_VERSION`），`data.active === 0` 时收起下载按钮并提示联系客服。
- 业务 403 / 404（软件停用 / 不存在）：同上收起按钮。
- 非 JSON 或网络失败（`*.pages.dev` 预览、本地没起后端）：静默保留静态下载入口，不影响可用性。

前台**不展示下载次数**：文档没有下载统计的公开查询接口，后端计数在后台查看，不在页面上编造数字。

## 2. 上线前服务端要做的四件事

按这个顺序做，避免上线后按钮 404：

1. **上传当前版本文件**：后台软件详情上传 ZIP，文件名由后台上传时决定（前端不再写死 `CrossFireAMG.zip`）。没有文件时 `/get` 返回 404「暂无可下载的文件」。
2. **登记站点与下载路径**：「站点管理」登记 `cfamg.cn` 和 `www.cfamg.cn`（两个域名分别登记），关联本站软件，下载路径填 `/get`。
3. **加 Worker 路由**：后端 Worker 添加 `cfamg.cn/get*` 与 `www.cfamg.cn/get*`（每个域名一条）。这一步没做的话，`/get` 会落到 Pages 返回 404 页面。
4. **启用站点与软件**：站点停用时 `/v1` 与 `/get` 都返回 403「站点已停用」。

> 如果更想沿用文档默认路径，把 `DOWNLOAD_PATH` 改成 `/download`、在后台把下载路径登记为 `/download`、路由加 `cfamg.cn/download*` 即可。代价是下载介绍页从此也要经过 Worker，后端故障时页面一起挂，所以默认没这么选。

## 3. 配置项

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PUBLIC_SOFTWARE_CODE` | `CFAMG` | 服务方给的公开软件编号；换号只改环境变量或 `src/config/site.ts` |
| `PUBLIC_DOWNLOAD_PATH` | `/get` | 后端登记的下载路径；改这里要同步改后台登记与 Worker 路由 |
| `BACKEND_ORIGIN` | `http://localhost:8787` | 仅本地开发代理用（`wrangler dev` 默认端口），生产不参与 |

Cloudflare Pages 的构建设置里加 `PUBLIC_SOFTWARE_CODE` 即可，静态构建时会被内联进 HTML。

`FALLBACK_VERSION` 是后端资料拉不到时的兜底文案，正式环境会被 `latest_version` 覆盖；发版时可顺手同步。

## 4. 本地联调

```bash
# 终端 1：后端本地实例
cd ../toririsoft && npx wrangler dev          # 监听 8787

# 终端 2：前端
cd cfamg && npm run dev                       # 4321，/v1 与 /get 自动代理到 8787
```

代理保留开发服务器 Origin，需要后端 `.dev.vars` 的 `ALLOWED_ORIGINS` 包含 `http://localhost:4321`。

没有后端实例时，用一个假服务也能验证前端行为：

```bash
# 任意返回 {"code":200,...,"data":{"latest_version":"9.9.9","active":1}} 的小服务监听 8787
curl -s -X POST http://localhost:4321/v1/pub/software \
  -H 'Content-Type: application/json' -d '{"software_code":"CFAMG"}'
```

页面应显示 `v9.9.9`；把响应改成 `{"code":403,...}` 刷新后按钮应消失、出现停用提示。

## 5. 上线验证清单

```bash
# 1) 下载头：应是文件而不是 HTML，且带 Content-Disposition
curl -sI 'https://cfamg.cn/get?software_code=CFAMG' | head -8

# 2) 断点续传：应返回 206
curl -sI -H 'Range: bytes=0-1023' 'https://cfamg.cn/get?software_code=CFAMG' | head -3

# 3) 错误路径：应为纯文本「软件不存在」/「暂无可下载的文件」
curl -s 'https://cfamg.cn/get?software_code=nope'

# 4) 介绍页仍由 Pages 提供：应是 HTML
curl -sI 'https://cfamg.cn/download/' | head -3
```

- 用真实浏览器点一次按钮，后台下载统计应 +1；10 分钟内同一 IP 再点不重复计。
- 用 `curl`（空 UA / 脚本 UA）请求不应计入统计。
- `*.pages.dev` 预览地址上 `/v1` 与 `/get` 都不可用，属预期，只能在正式域名验证。
- 页面版本号应与后台 `latest_version` 一致；控制台不应出现 `/v1` 的 404 报错。

## 6. 回滚

把 `src/config/site.ts` 的 `DOWNLOAD_URL` 换回对象存储直链、删掉卡片上的 `data-download-*` 与 `pub/software` 脚本即可；本地代理项可留可删。
