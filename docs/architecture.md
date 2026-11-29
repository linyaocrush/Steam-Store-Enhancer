# 维护说明

## 源码与构建

安装入口是根目录 `Steam Store Enhancer.user.js`。它由 `scripts/build.mjs` 按固定顺序拼接 `src/metadata.txt` 和功能模块；修改源码后运行 `npm run build`，将源码、相关测试与生成产物一起提交。不要直接修改生成产物。`scripts/extract.mjs` 是已停用的一次性历史迁移工具，执行只会报错退出，不再按旧行号覆写源码。

- `shared.js` / `items.js` / `pages.js`：会话读取、商品身份与响应校验、页面适配选择器。
- `runtime.js`：功能作用域、取消与清理、共享观察器、DOM 扫描器。
- `network.js`：读请求队列、超时与取消；写请求不自动重试。
- `logging/`：独立日志等级、脱敏、有限内存记录；通过 `diagnostics.scope(name)` 获取日志器，`begin(step)` 关联一次操作。不要记录令牌、Cookie 或完整带凭据 URL。
- `conversion/`：设置容错、汇率缓存和冷却、价格文本处理。
- `regional-prices.js` / `bundle-prices.js`：地区报价、账号补齐估算和已确认小计。业务空结果不代表锁区。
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
npx playwright install chromium
npm run test:browser
npm --prefix site ci
npm --prefix site run build
```

`npm run check` 同时核对源码拼接产物与 JavaScript 语法。Node 行为测试覆盖损坏设置、取消、虚拟节点身份、账号缓存、部分写入和失败恢复。Playwright 使用真实 Chromium 渲染 `browser/fixtures/` 中的精简页面样本，所有请求被拦截，覆盖 hydration、虚拟节点复用、SPA 跳转、键盘进入和 Escape、价格布局及多版本/多批次部分失败。样本根据适配选择器构造，不是完整 Steam 页面，也不代表脚本管理器或线上账号接口已经实测。

新增回归样本时，保留复现所需结构和样式，删除账号、凭据和无关个人信息。浏览器测试不得访问真实账号写接口；上线前按 [浏览器验证说明](browser-validation.md) 补充授权账号验证。不要把模拟接口通过当成 Steam 实测通过。

## 展示站与发布

展示站使用 `site/package-lock.json` 锁定依赖。网站版本取自 `src/metadata.txt`，变更该文件也会触发 Pages 部署。功能版本同时核对根 `package.json`，不要让展示文案领先于安装脚本的实际行为。

`.github/workflows/ci.yml` 在推送和拉取请求中检查根项目、行为测试、Chromium 回归及站点生产构建。`pages.yml` 部署站点，包含手动触发入口。权限和联网范围以用户脚本元数据为准；新增模块须登记 `scripts/build.mjs`，新增联网来源须单独检查授权。
