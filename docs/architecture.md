# 维护说明

## 源码与构建

安装入口是根目录 `Steam Store Enhancer.user.js`。它由 `scripts/build.mjs` 按固定顺序拼接 `src/metadata.txt` 和功能模块；修改源码后运行 `npm run build`，将源码、相关测试与生成产物一起提交。不要直接修改生成产物。`scripts/extract.mjs` 是已停用的一次性历史迁移工具，执行只会报错退出，不再按旧行号覆写源码。

- `shared.js` / `items.js` / `pages.js`：会话读取、商品身份与响应校验、页面适配选择器。
- `i18n/messages.js` / `i18n/index.js`：集中维护中文原文、英文和日文词条，使用 `t(message, values)` 和同名占位符；按 `sse_language` 或浏览器语言偏好解析界面语言，无匹配时使用英语。必须在界面模块之前构建；日期、地区名称按界面语言格式化，Steam 内容及诊断日志不翻译。语言偏好属于设置，清除缓存时保留；修改后与其他设置一起刷新生效。
- `runtime.js`：功能作用域、取消与清理、共享观察器、DOM 扫描器。
- `network.js`：读请求队列、超时与取消；写请求不自动重试。
- `logging/`：独立日志等级、脱敏、有限内存记录；通过 `diagnostics.scope(name)` 获取日志器，`begin(step)` 关联一次操作。不要记录令牌、Cookie 或完整带凭据 URL。
- `conversion/`：设置容错、汇率缓存和冷却、价格文本处理。
- `regional-prices.js` / `bundle-prices.js`：地区报价、账号补齐估算和已确认小计。应用无报价时补查 StoreBrowse，以 `unvailable_for_country_restriction` 明确标记判断锁区，优先于免费标记；套餐和捆绑包共用该状态判断。锁区显示红字并单独计数，免费按零元计入，普通无报价和请求失败分别处理。
- `cart-tools.js`：快速加购与购物车读写；批量结果逐项保留，不确定写入先核对服务端。
- `family-library.js` / `friend-tools.js`：账号隔离的家庭缓存、好友页工具和可停止留言。
- `restrictions/`：数据库与 Steam 补查；补查有效期、串行间隔和持久冷却。
- `settings.js` / `main.js`：设置窗口与 SPA 调度。设置保存后刷新整个页面。

家庭缓存使用 `sse_family_cache_v2` 中的账号映射；旧 v1 只在账号核验匹配后迁移。新增持久缓存键时同步 `src/cache.js`。用户设置和分组、清单不属于可清理缓存。

## 验证

使用 Node.js 20 以上版本，推荐与 CI 一致的 Node.js 22：

```sh
npm ci
npm run build
npm run check
npm test
npm --prefix site ci
npm --prefix site run build
```

`npm run check` 同时核对源码拼接产物与 JavaScript 语法。Node 行为测试覆盖损坏设置、取消、虚拟节点身份、账号缓存、部分写入和失败恢复。

## 展示站与发布

展示站使用 `site/package-lock.json` 锁定依赖。网站版本取自 `src/metadata.txt`，变更该文件也会触发 Pages 部署。功能版本同时核对根 `package.json`，不要让展示文案领先于安装脚本的实际行为。

六个 HTML 页面共用 `site/main.js` 和 `site/i18n/`。词条每行为中文原文、英文、日文；静态文本按原始文本节点和可访问属性翻译，不重建内联标记。动态文案使用 `setSiteText`，演示复原使用 `restoreSiteContent`，使切换语言后仍使用当前语言。`sse_site_language` 独立于脚本设置，支持即时切换、浏览器自动检测、英语回退及跨标签页同步；新增页面文案需同步词条，`test/site-i18n.test.js` 检查六页覆盖。

`.github/workflows/ci.yml` 在推送和拉取请求中检查根项目、行为测试及站点生产构建。`pages.yml` 部署站点，包含手动触发入口。权限和联网范围以用户脚本元数据为准；新增模块须登记 `scripts/build.mjs`，新增联网来源须单独检查授权。
