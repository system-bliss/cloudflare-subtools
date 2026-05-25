# Windows CFST TOP10 自动优选与上传

本文说明如何使用 `scripts/update-cfst-top10.ps1` 调用本机 CloudflareSpeedTest，自动判断 IPv6 可用性，优选 TOP10 IP，并上传到本项目的 IP 分组。

## 工作流程

脚本运行时必须显式传入 CFST 工具目录：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\update-cfst-top10.ps1" -CfstDir "C:\Tools\cfst_windows_amd64"
```

`-CfstDir` 应指向包含 `cfst.exe`、`ip.txt` 和 `ipv6.txt` 的目录。

执行时会依次完成：

1. 检查 `cfst.exe` 是否存在。
2. 自动判断本机是否具备 IPv6 公网连通性。
3. IPv6 可用时使用 `ipv6.txt`；否则使用 `ip.txt`。
4. 调用 CFST 生成 `result.csv`。
5. 读取 CSV 前 10 行 IP，写入 `top10.txt`。
6. 通过 `PUT /api/groups/:groupId/ips` 上传 TOP10 到项目。

脚本会给 CFST 自动发送一次回车，避免 CFST 在 Windows 控制台里停在“按下 回车键 或 Ctrl+C 退出”。

IPv6 判断包含三层检查：本机全局 IPv6 地址、IPv6 默认路由、对 `2606:4700:4700::1111` 的多次 IPv6 ping。默认 3 次探测至少成功 2 次才会自动选择 IPv6，避免网络抖动时一次运行选 IPv6、下一次又回落 IPv4。

CFST 默认会带上这些优选参数：

```powershell
-n 100 -httping -tl 150
```

含义：

- `-n 100`：延迟测速线程数限制为 100。
- `-httping`：使用 HTTPing 模式测速。
- `-tl 150`：只输出平均延迟低于 150 ms 的结果。

## 查询 IP 分组 ID

后台登录后，展开对应 IP 分组卡片，在订阅链接里可以看到分组 ID。订阅链接格式类似：

```text
https://<your-worker-domain>/sub/<groupId>/<subscriptionToken>?format=clash
```

其中 `/sub/` 后面的第一段就是 `groupId`。例如：

```text
https://<your-worker-domain>/sub/cf-preferred/abc123?format=clash
```

这里的分组 ID 就是：

```text
cf-preferred
```

## 首次配置

先配置三个用户级环境变量。`SUBTOOLS_API_TOKEN` 对应 Cloudflare Worker 文本变量里的 `API_TOKEN`，不要提交到仓库。

```powershell
setx SUBTOOLS_BASE_URL "https://<your-worker-domain>"
setx SUBTOOLS_GROUP_ID "<后台 IP 分组 id>"
setx SUBTOOLS_API_TOKEN "<API_TOKEN>"
```

脚本会优先读取当前进程环境变量；如果当前窗口还没有拿到 `setx` 写入的新值，会继续读取 Windows 用户级和系统级环境变量。因此执行完上面的 `setx` 后，可以直接在当前 PowerShell 窗口运行脚本。重新打开 PowerShell 仍然可以让其他命令也看到这些新变量。

手动运行一次：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\update-cfst-top10.ps1" -CfstDir "C:\Tools\cfst_windows_amd64"
```

只测速、不上传：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\update-cfst-top10.ps1" -CfstDir "C:\Tools\cfst_windows_amd64" -SkipUpload
```

强制 IPv4 或 IPv6：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\update-cfst-top10.ps1" -CfstDir "C:\Tools\cfst_windows_amd64" -AddressFamily IPv4
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\update-cfst-top10.ps1" -CfstDir "C:\Tools\cfst_windows_amd64" -AddressFamily IPv6
```

常用参数：

- `-CfstDir`：CFST 工具目录，必填，应包含 `cfst.exe`、`ip.txt` 和 `ipv6.txt`。
- `-AddressFamily Auto|IPv4|IPv6`：自动判断或强制地址族。
- `-Top 10`：上传前多少个结果。
- `-Port 443`：CFST 测速端口。
- `-ThreadCount 100`：CFST `-n` 延迟测速线程数。
- `-LatencyLimit 150`：CFST `-tl` 平均延迟上限，单位 ms。
- `-IPv6ProbeAttempts 3`：自动模式下 IPv6 ping 探测次数。
- `-IPv6ProbeMinSuccesses 2`：自动模式下选择 IPv6 所需的最少成功次数。
- `-IPv6ProbeTimeoutMs 1500`：每次 IPv6 ping 探测超时时间，单位 ms。
- `-UploadClient Auto|Curl|PowerShell`：上传客户端，默认优先使用 `curl.exe`，没有 curl 时回退到 PowerShell。
- `-CurlPath`：指定 `curl.exe` 路径，通常不需要设置。
- `-Tcping`：关闭默认 HTTPing，改用 CFST 默认 TCPing 模式。
- `-SkipUpload`：只生成 TOP10，不调用项目 API。

## 创建每日定时任务

在 PowerShell 中执行：

```powershell
$script = "C:\Path\To\cloudflare-subtools\scripts\update-cfst-top10.ps1"
$cfstDir = "C:\Tools\cfst_windows_amd64"
$action = New-ScheduledTaskAction `
  -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$script`" -CfstDir `"$cfstDir`""
$trigger = New-ScheduledTaskTrigger -Daily -At 04:10
$settings = New-ScheduledTaskSettingsSet `
  -StartWhenAvailable `
  -MultipleInstances IgnoreNew `
  -ExecutionTimeLimit (New-TimeSpan -Hours 2)

Register-ScheduledTask `
  -TaskName "Cloudflare CFST TOP10 Upload" `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Description "Run CFST and upload TOP10 preferred Cloudflare IPs to cloudflare-subtools."
```

立即试跑：

```powershell
Start-ScheduledTask -TaskName "Cloudflare CFST TOP10 Upload"
Get-ScheduledTaskInfo -TaskName "Cloudflare CFST TOP10 Upload"
```

删除任务：

```powershell
Unregister-ScheduledTask -TaskName "Cloudflare CFST TOP10 Upload" -Confirm:$false
```

## 创建开机或登录任务

如果希望开机后自动运行，建议给系统和网络留一点初始化时间。最稳妥的方式是创建“登录后运行”任务：

```powershell
$script = "C:\Path\To\cloudflare-subtools\scripts\update-cfst-top10.ps1"
$cfstDir = "C:\Tools\cfst_windows_amd64"
$action = New-ScheduledTaskAction `
  -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$script`" -CfstDir `"$cfstDir`""
$trigger = New-ScheduledTaskTrigger -AtLogOn
$settings = New-ScheduledTaskSettingsSet `
  -StartWhenAvailable `
  -MultipleInstances IgnoreNew `
  -ExecutionTimeLimit (New-TimeSpan -Hours 2)

Register-ScheduledTask `
  -TaskName "Cloudflare CFST TOP10 Upload At Logon" `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Description "Run CFST after user logon and upload TOP10 preferred Cloudflare IPs."
```

如果一定要“系统启动时”运行，需要用管理员权限打开 PowerShell，并把触发器换成：

```powershell
$trigger = New-ScheduledTaskTrigger -AtStartup
```

CFST 官方说明里也提到开机后第一次测速延迟可能偏高，因此开机任务更建议使用“登录后运行”，或在任务计划程序 GUI 中给触发器增加 2 到 5 分钟延迟。

## 任务计划程序 GUI 配置

也可以用 Windows 图形界面配置：

1. 打开“任务计划程序”。
2. 点击“创建任务”，名称填写 `Cloudflare CFST TOP10 Upload`。
3. “常规”页选择当前用户；如需开机任务，勾选“使用最高权限运行”。
4. “触发器”页新增“每天 04:10”或“登录时”。开机任务建议增加几分钟延迟。
5. “操作”页新增操作：
   - 程序：`powershell.exe`
   - 参数：`-NoProfile -ExecutionPolicy Bypass -File "C:\Path\To\cloudflare-subtools\scripts\update-cfst-top10.ps1" -CfstDir "C:\Tools\cfst_windows_amd64"`
6. 保存后右键任务，选择“运行”测试。

## 排错

- 如果任务执行后没有上传，先手动运行脚本，确认环境变量和 API Token 正确。
- 如果健康检查能访问但上传失败，先用 `curl.exe` 测试上传接口连通性：`curl.exe -X PUT -H "Content-Type: text/plain" --data-binary "1.1.1.1" "https://<your-worker-domain>/api/groups/<groupId>/ips"`。没有 Token 时应该返回 `{"error":"Unauthorized"}`，这说明接口可达。
- 如果自动选择 IPv4，但你确认本机有 IPv6，可以运行 `ping -6 2606:4700:4700::1111` 检查公网 IPv6。
- 如果代理软件正在运行，CFST 延迟可能会异常偏低。测速前建议关闭代理或把 CFST 排除。
- `result.csv` 和 `top10.txt` 默认写在 `-CfstDir` 目录中，可以用来确认实际上传的 IP。
- 上传成功后，后台对应 IP 分组的更新时间和订阅内容会变化。
