# cloudflare-subtools

这是一个部署在 Cloudflare Workers 上的订阅集合与优选 IP 更换工具。它支持在后台维护代理节点模板和 IP 分组，并为 Clash Verge/Mihomo、v2rayN 生成可直接订阅的链接。

## 功能

- 单管理员登录，使用 `ADMIN_PASSWORD` 保护后台。
- 支持维护 VLESS、VMess、Trojan 节点模板。
- 支持 IPv4、`IPv4:端口`、IPv6、`[IPv6]:端口` 格式的 IP 分组。
- 每个 IP 分组都会生成随机订阅 Token，订阅链接无需登录即可由客户端拉取。
- 支持 Clash Verge/Mihomo YAML 订阅和 v2rayN Base64 订阅。
- 支持通过 Bearer Token API 自动更新 IP 分组内容，方便配合 CF 优选工具和系统定时任务使用。

## 环境准备

安装依赖：

```powershell
npm install
```

创建 KV 命名空间：

```powershell
npx wrangler kv namespace create SUBTOOLS_KV
```

将命令返回的 `id` 填入 `wrangler.jsonc` 的 `kv_namespaces[0].id`。

本地开发时，可以复制示例环境变量文件：

```powershell
Copy-Item .dev.vars.example .dev.vars
```

然后把 `.dev.vars` 里的值改成强密码或随机密钥。

线上部署前，需要在 Cloudflare 控制台设置三个 Worker 文本变量：

```text
Cloudflare Dashboard -> Workers -> cloudflare-subtools -> Settings -> Variables:
ADMIN_PASSWORD = <your-admin-password>
API_TOKEN = <your-api-token>
SESSION_SECRET = <your-long-random-session-secret>
```

线上访问域名请使用你自己的 Worker 域名或自定义域名。密码、Token 和域名等部署配置应保存在 Cloudflare Worker 文本变量或本地 `.dev.vars` 中，不要提交到仓库。`npm run deploy` 会使用 `--keep-vars` 保留控制台变量。

修改 Wrangler 绑定或文本变量类型声明后，重新生成类型：

```powershell
npm run typegen
```

## 常用命令

- `npm run dev`：启动本地 Worker。
- `npm run test`：运行 Vitest 测试。
- `npm run check`：运行 Worker 与桌面端 TypeScript 类型检查。
- `npm run desktop:build`：构建 Electron 桌面 GUI。
- `npm run desktop:start`：构建并启动 Electron 桌面 GUI。
- `npm run desktop:pack`：构建桌面 GUI 并生成未安装打包目录。
- `npm run typegen`：生成 Worker 绑定类型。
- `npm run deploy`：部署到 Cloudflare Workers。

## 页面与接口

- `GET /`：返回项目元信息。
- `GET /health`：健康检查。
- `GET /login`、`POST /login`：管理员登录。
- `GET /admin`：节点模板和 IP 分组管理后台。
- `GET /api/config`：通过 Bearer Token 返回完整配置，供 CFST GUI 拉取分组和模板。
- `GET /sub/:groupId/:token?format=clash`：返回 Clash Verge/Mihomo YAML 订阅。
- `GET /sub/:groupId/:token?format=v2rayn`：返回 v2rayN Base64 订阅。
- `PUT /api/groups/:groupId/ips`：通过 API 更新 IP 分组。

## CFST 跨平台桌面 GUI

项目提供 Electron + React 桌面 GUI，用于拉取服务端配置、选择已有 IP 分组、启动本机 CFST、预览 TOP 结果并上传到 `PUT /api/groups/:groupId/ips`。

```powershell
npm run desktop:start
```

GUI 不内置 CFST 二进制。请在 GUI 中选择本机 CFST 工具目录，目录内应包含当前平台可执行文件以及 `ip.txt`、`ipv6.txt`；输出默认写到工具目录下的 `output/result.csv`。本机 CFST 工具目录和生成结果不建议提交到仓库。API Token 会使用主密码加密后保存到 Electron 用户数据目录。详细说明见 [docs/cfst-gui.md](docs/cfst-gui.md)。

## API 更新示例

```powershell
$body = @{
  ips = @(
    "1.1.1.1",
    "1.0.0.1:8443",
    "2606:4700:4700::1111",
    "[2606:4700:4700::1001]:2053"
  )
} | ConvertTo-Json

Invoke-RestMethod `
  -Method Put `
  -Uri "https://<your-worker-domain>/api/groups/<groupId>/ips" `
  -Headers @{ Authorization = "Bearer <API_TOKEN>" } `
  -ContentType "application/json" `
  -Body $body
```

也可以直接提交纯文本：

```powershell
Invoke-RestMethod `
  -Method Put `
  -Uri "https://<your-worker-domain>/api/groups/<groupId>/ips" `
  -Headers @{
    Authorization = "Bearer <API_TOKEN>"
    "Content-Type" = "text/plain"
  } `
  -Body "1.1.1.1`n1.0.0.1:8443"
```

成功响应示例：

```json
{
  "ok": true,
  "groupId": "group-id",
  "count": 2,
  "updatedAt": "2026-05-06T03:00:00.000Z"
}
```

## Windows CFST 自动优选上传

项目提供 `scripts/update-cfst-top10.ps1`，配合 [CloudflareSpeedTest](https://github.com/XIU2/CloudflareSpeedTest) 生成优选 IP。脚本要求运行时显式传入 CFST 工具目录：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\update-cfst-top10.ps1" -CfstDir "C:\Tools\cfst_windows_amd64"
```

`-CfstDir` 应指向包含 `cfst.exe`、`ip.txt` 和 `ipv6.txt` 的目录。脚本会自动判断本机 IPv6 公网连通性；默认 3 次 IPv6 探测至少成功 2 次才使用 `ipv6.txt`，否则使用 `ip.txt`，默认带 `-n 100 -httping -tl 150` 优选参数，取 TOP10 并通过 `PUT /api/groups/:groupId/ips` 上传到项目。分组 ID 查询、手动运行、环境变量配置、定时任务和开机任务配置见 [docs/cfst-windows-automation.md](docs/cfst-windows-automation.md)。

## 订阅说明

在后台创建 IP 分组后，每个分组会显示两条订阅链接：

- Clash Verge/Mihomo：`https://<your-worker-domain>/sub/:groupId/:token?format=clash`
- v2rayN：`https://<your-worker-domain>/sub/:groupId/:token?format=v2rayn`

Clash Verge/Mihomo 订阅会生成完整配置骨架：DNS、HTTP/SOCKS 端口、外部控制器、节点列表、`🚀 节点选择`、按节点模板拆分的 `♻️ 自动选择 <模板名称>`、`🔯 故障转移`、`🔮 负载均衡`、`🎯 全球直连`、`🛑 全球拦截`、`🐟 漏网之鱼`、`☁️ CloudFlareCDN` 分组，以及广告拦截、常用代理、国内直连、Cloudflare CDN、`GEOIP,CN` 和 `MATCH` 兜底规则。TLS 节点默认保留证书校验，并输出 `client-fingerprint: chrome`、WebSocket Host/Path 和 ECH 选项。

订阅链接不需要登录，但必须携带正确的随机 Token。如果链接泄露，可以在后台刷新该分组的订阅 Token。

## 部署说明

部署流程：

```powershell
npm run check
npm run test
npm run deploy
```

如果尚未登录 Cloudflare，先执行：

```powershell
npx wrangler login
```

KV 使用最终一致性模型。通过 API 更新 IP 后，不同 Cloudflare 边缘节点可能需要短暂时间才能都读到最新内容。
