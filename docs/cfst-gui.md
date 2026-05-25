# CFST 跨平台桌面 GUI

桌面端基于 Electron + React + TypeScript，用于把本机 CloudflareSpeedTest 结果上传到 cloudflare-subtools 服务端 IP 分组。

## 启动

安装依赖后运行：

```powershell
npm run desktop:start
```

构建但不启动：

```powershell
npm run desktop:build
```

生成未安装打包目录：

```powershell
npm run desktop:pack
```

## 服务端接口

GUI 使用同一个 `API_TOKEN`：

- `GET /api/config`：读取完整 `AppConfig`，包括节点模板、IP 分组和更新时间。
- `PUT /api/groups/:groupId/ips`：上传 CFST TOP 结果到选中的 IP 分组。

请求头：

```text
Authorization: Bearer <API_TOKEN>
```

`API_TOKEN` 对应 Cloudflare Worker 控制台里的文本变量，不是 Cloudflare 账号 API Token。

## 本地配置

GUI 会把配置保存到 Electron 的用户数据目录：

- 明文保存：回连域名、当前分组、CFST 工具目录、输出目录、筛选参数。
- 加密保存：API Token。Token 使用主密码经 PBKDF2-SHA256 派生密钥，再用 AES-256-GCM 加密。
- 不保存：主密码。

如果忘记主密码，重新输入 API Token 并设置新的主密码即可覆盖旧加密内容。

## CFST 工具目录

GUI 不内置 CFST 二进制，三平台都由用户自行放置工具文件。工具目录是一个本机运行目录，不建议提交到 GitHub。目录建议结构：

```text
cfst-tools/
  cfst 或 cfst.exe
  ip.txt
  ipv6.txt
  output/
```

在 GUI 中选择：

- 工具目录：包含 `ip.txt` 和 `ipv6.txt`。
- 可执行文件：可留空，Windows 默认使用工具目录下的 `cfst.exe`，其他平台默认使用工具目录下的 `cfst`。
- 输出目录：可留空，默认使用工具目录下的 `output`。

默认命令参数：

```text
-f <ip.txt|ipv6.txt> -o <output/result.csv> -p <top> -dn <top> -tp <port> -n <threads> -tl <latencyLimit> -httping
```

“高级参数”会追加到默认参数之后。

## 运行流程

1. 输入回连域名、API Token 和主密码。
2. 保存 Token 或使用主密码解锁已保存 Token。
3. 点击“拉取配置”，选择已有 IP 分组。
4. 配置 CFST 工具目录、地址族、TOP 数量、端口、线程和延迟上限。
5. 点击“启动”，等待 GUI 解析 `result.csv` 中的 TOP IP。
6. 检查 TOP 结果后点击“上传”，或开启“自动上传”让筛选完成后直接上传。

## 验证命令

```powershell
npm run check
npm run test
npm run desktop:build
```
