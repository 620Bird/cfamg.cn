// 站点与 ToririSoft 后端的对接配置。
// 接口契约见仓库根目录《软件网站对接文档.md》，网站统一用同源相对路径 /v1/...

// 公开软件编号（服务方后台“站点管理 → 关联本站的软件”里给出，不是数据库整数 ID）。
// 当前后台关联到本站的软件编号是 1002（软件名 CFAMG，verify_mode=card）。
// 构建时可用环境变量 PUBLIC_SOFTWARE_CODE 覆盖，避免每个环境改代码。
export const SOFTWARE_CODE = import.meta.env.PUBLIC_SOFTWARE_CODE ?? '1002';

// 下载路径。站内已有 /download 介绍页，所以文件下载单独走 /get，避免介绍页被 Worker 路由接管。
// 该路径必须在服务方后台登记（站点下载路径），并为后端 Worker 添加路由：<域名>/get*
// 若想改成文档默认的 /download，只需把这里换成 '/download'（介绍页仍由 Pages 兜底）。
export const DOWNLOAD_PATH = import.meta.env.PUBLIC_DOWNLOAD_PATH ?? '/get';

// 下载是普通同源链接，不调用接口、不加跳转页、不加额外参数。
// 后端每次开始下载按“同一 IP + 同一软件 10 分钟窗口”计入本站下载统计，前端无需埋点。
// 下载走 <路径>/latest：地址里不出现软件编号，Worker 按站点取当前版本。
export const DOWNLOAD_URL = `${DOWNLOAD_PATH}/latest`;

// 后端资料拉不到时（预览地址、本地未起后端）页面展示的兜底版本号，正式环境由 latest_version 覆盖。
export const FALLBACK_VERSION = 'v5.6.3';

export const PURCHASE_URL = 'https://www.570ka.cn/liebiao/2FFDDD522D3A1CAB';

export const PLAN_URLS = {
  day: 'https://www.570ka.cn/details/19E719A5',
  week: 'https://www.570ka.cn/details/7AC5934C',
  month: 'https://www.570ka.cn/details/DF2A255A',
  year: 'https://www.570ka.cn/details/CD4057BC',
} as const;

export const REFUND_URL = 'https://www.570ka.cn/complaint';
export const SUPPORT_EMAIL = 'support@cfamg.cn';
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;
