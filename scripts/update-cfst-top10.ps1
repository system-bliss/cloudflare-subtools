param(
  [Parameter(Mandatory = $true)]
  [ValidateNotNullOrEmpty()]
  [string]$CfstDir,
  [string]$CfstPath = "",
  [ValidateSet("Auto", "IPv4", "IPv6")]
  [string]$AddressFamily = "Auto",
  [string]$BaseUrl = $env:SUBTOOLS_BASE_URL,
  [string]$GroupId = $env:SUBTOOLS_GROUP_ID,
  [string]$ApiToken = $env:SUBTOOLS_API_TOKEN,
  [int]$Top = 10,
  [int]$Port = 443,
  [int]$ThreadCount = 100,
  [int]$LatencyLimit = 150,
  [int]$IPv6ProbeAttempts = 3,
  [int]$IPv6ProbeMinSuccesses = 2,
  [int]$IPv6ProbeTimeoutMs = 1500,
  [string]$ResultPath = "",
  [string]$TopOutputPath = "",
  [ValidateSet("Auto", "Curl", "PowerShell")]
  [string]$UploadClient = "Auto",
  [string]$CurlPath = "",
  [switch]$Tcping,
  [switch]$SkipUpload
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Join-IfRelative([string]$BasePath, [string]$PathValue) {
  if ([System.IO.Path]::IsPathRooted($PathValue)) {
    return $PathValue
  }
  return Join-Path $BasePath $PathValue
}

function Resolve-ConfiguredValue([string]$ProvidedValue, [string]$EnvironmentName) {
  if (-not [string]::IsNullOrWhiteSpace($ProvidedValue)) {
    return $ProvidedValue
  }

  foreach ($target in @(
    [System.EnvironmentVariableTarget]::Process,
    [System.EnvironmentVariableTarget]::User,
    [System.EnvironmentVariableTarget]::Machine
  )) {
    $value = [System.Environment]::GetEnvironmentVariable($EnvironmentName, $target)
    if (-not [string]::IsNullOrWhiteSpace($value)) {
      return $value
    }
  }

  return ""
}

function Test-IPv6Internet([int]$ProbeAttempts, [int]$ProbeMinSuccesses, [int]$ProbeTimeoutMs) {
  $hasAddress = $true
  $hasRoute = $true

  try {
    $globalAddresses = @(
      Get-NetIPAddress -AddressFamily IPv6 -ErrorAction Stop |
        Where-Object {
          $_.IPAddress -and
          $_.IPAddress -notmatch "^(::1|fe80:|fc|fd)" -and
          $_.AddressState -ne "Deprecated"
        }
    )
    $hasAddress = $globalAddresses.Count -gt 0
  } catch {
    $hasAddress = $true
  }

  try {
    $defaultRoutes = @(
      Get-NetRoute -AddressFamily IPv6 -DestinationPrefix "::/0" -ErrorAction Stop
    )
    $hasRoute = $defaultRoutes.Count -gt 0
  } catch {
    $hasRoute = $true
  }

  if (-not $hasAddress -or -not $hasRoute) {
    return $false
  }

  $successes = 0
  for ($attempt = 1; $attempt -le $ProbeAttempts; $attempt++) {
    & ping.exe -6 -n 1 -w $ProbeTimeoutMs "2606:4700:4700::1111" *> $null
    if ($LASTEXITCODE -eq 0) {
      $successes += 1
    }
  }

  Write-Host "IPv6 probe successes: $successes/$ProbeAttempts (required: $ProbeMinSuccesses)"
  return $successes -ge $ProbeMinSuccesses
}

function Get-CsvIpColumn($Rows) {
  $columns = @($Rows[0].PSObject.Properties.Name)
  $matched = @($columns | Where-Object { $_ -match "IP" -or $_ -match "地址" } | Select-Object -First 1)
  if ($matched.Count -gt 0) {
    return $matched[0]
  }
  return $columns[0]
}

function Resolve-CurlPath([string]$PreferredPath) {
  if (-not [string]::IsNullOrWhiteSpace($PreferredPath)) {
    if (-not (Test-Path -LiteralPath $PreferredPath -PathType Leaf)) {
      throw "CurlPath not found: $PreferredPath"
    }
    return $PreferredPath
  }

  $curl = Get-Command "curl.exe" -ErrorAction SilentlyContinue
  if ($curl) {
    return $curl.Source
  }
  return ""
}

function Invoke-CurlUpload(
  [string]$CurlExecutable,
  [string]$Url,
  [string]$Token,
  [string]$BodyPath
) {
  $curlArguments = @(
    "--silent",
    "--show-error",
    "--fail-with-body",
    "--location",
    "--ipv4",
    "--retry", "4",
    "--retry-all-errors",
    "--retry-delay", "5",
    "--connect-timeout", "60",
    "--max-time", "180",
    "-X", "PUT",
    "-H", "Authorization: Bearer $Token",
    "-H", "Content-Type: text/plain; charset=utf-8",
    "--data-binary", "@$BodyPath",
    $Url
  )

  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $output = & $CurlExecutable @curlArguments 2>&1
    $exitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }

  if ($exitCode -ne 0) {
    throw "curl upload failed with exit code $exitCode.`n$output"
  }
  return ($output -join "`n")
}

function Invoke-PowerShellUpload(
  [string]$Url,
  [string]$Token,
  [string]$Body
) {
  [System.Net.ServicePointManager]::Expect100Continue = $false
  [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12

  try {
    return Invoke-RestMethod `
      -Method Put `
      -Uri $Url `
      -Headers @{ Authorization = "Bearer $Token" } `
      -ContentType "text/plain; charset=utf-8" `
      -Body $Body `
      -TimeoutSec 90
  } catch {
    $details = @($_.Exception.Message)
    if ($_.Exception.Response) {
      $details += "HTTP status: $([int]$_.Exception.Response.StatusCode)"
      try {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $details += "Response body: $($reader.ReadToEnd())"
      } catch {
        $details += "Response body could not be read."
      }
    }
    if ($_.Exception.InnerException) {
      $details += "Inner error: $($_.Exception.InnerException.GetType().FullName): $($_.Exception.InnerException.Message)"
    }
    throw "PowerShell upload failed.`n$($details -join "`n")"
  }
}

if ($Top -lt 1) {
  throw "Top must be greater than 0."
}
if ($ThreadCount -lt 1 -or $ThreadCount -gt 1000) {
  throw "ThreadCount must be between 1 and 1000."
}
if ($LatencyLimit -lt 1) {
  throw "LatencyLimit must be greater than 0."
}
if ($IPv6ProbeAttempts -lt 1) {
  throw "IPv6ProbeAttempts must be greater than 0."
}
if ($IPv6ProbeMinSuccesses -lt 1 -or $IPv6ProbeMinSuccesses -gt $IPv6ProbeAttempts) {
  throw "IPv6ProbeMinSuccesses must be between 1 and IPv6ProbeAttempts."
}
if ($IPv6ProbeTimeoutMs -lt 100) {
  throw "IPv6ProbeTimeoutMs must be at least 100."
}

$BaseUrl = Resolve-ConfiguredValue $BaseUrl "SUBTOOLS_BASE_URL"
$GroupId = Resolve-ConfiguredValue $GroupId "SUBTOOLS_GROUP_ID"
$ApiToken = Resolve-ConfiguredValue $ApiToken "SUBTOOLS_API_TOKEN"

$resolvedCfstDir = (Resolve-Path -LiteralPath $CfstDir).Path
if ([string]::IsNullOrWhiteSpace($CfstPath)) {
  $CfstPath = Join-Path $resolvedCfstDir "cfst.exe"
} else {
  $CfstPath = Join-IfRelative $resolvedCfstDir $CfstPath
}

if (-not (Test-Path -LiteralPath $CfstPath -PathType Leaf)) {
  throw "CFST executable not found: $CfstPath"
}

if ([string]::IsNullOrWhiteSpace($ResultPath)) {
  $ResultPath = Join-Path $resolvedCfstDir "result.csv"
} else {
  $ResultPath = Join-IfRelative $resolvedCfstDir $ResultPath
}

if ([string]::IsNullOrWhiteSpace($TopOutputPath)) {
  $TopOutputPath = Join-Path $resolvedCfstDir "top10.txt"
} else {
  $TopOutputPath = Join-IfRelative $resolvedCfstDir $TopOutputPath
}

$selectedFamily = $AddressFamily
if ($AddressFamily -eq "Auto") {
  $selectedFamily = if (Test-IPv6Internet $IPv6ProbeAttempts $IPv6ProbeMinSuccesses $IPv6ProbeTimeoutMs) { "IPv6" } else { "IPv4" }
}

$ipFileName = if ($selectedFamily -eq "IPv6") { "ipv6.txt" } else { "ip.txt" }
$ipFilePath = Join-Path $resolvedCfstDir $ipFileName
if (-not (Test-Path -LiteralPath $ipFilePath -PathType Leaf)) {
  throw "CFST IP data file not found: $ipFilePath"
}

if (Test-Path -LiteralPath $ResultPath -PathType Leaf) {
  Remove-Item -LiteralPath $ResultPath -Force
}

Write-Host "CFST directory: $resolvedCfstDir"
Write-Host "IPv6 internet available: $($selectedFamily -eq 'IPv6')"
Write-Host "Using $selectedFamily source file: $ipFilePath"
Write-Host "CFST mode: $(if ($Tcping) { 'TCPing' } else { 'HTTPing' })"
Write-Host "CFST thread count: $ThreadCount"
Write-Host "CFST latency limit: $LatencyLimit ms"

$arguments = @(
  "-f", $ipFilePath,
  "-o", $ResultPath,
  "-p", [string]$Top,
  "-dn", [string]$Top,
  "-tp", [string]$Port,
  "-n", [string]$ThreadCount,
  "-tl", [string]$LatencyLimit
)
if (-not $Tcping) {
  $arguments += "-httping"
}

[System.Environment]::NewLine | & $CfstPath @arguments
$cfstExitCode = $LASTEXITCODE
if ($cfstExitCode -ne 0) {
  throw "CFST exited with code $cfstExitCode."
}

if (-not (Test-Path -LiteralPath $ResultPath -PathType Leaf)) {
  throw "CFST did not create result file: $ResultPath"
}

$rows = @(Import-Csv -LiteralPath $ResultPath)
if ($rows.Count -eq 0) {
  throw "CFST result file has no rows: $ResultPath"
}

$ipColumn = Get-CsvIpColumn $rows
$topIps = @(
  $rows |
    Select-Object -First $Top |
    ForEach-Object {
      $value = [string]($_.$ipColumn)
      $value = $value.Trim()
      if ($value) {
        $value
      }
    }
)

if ($topIps.Count -eq 0) {
  throw "No IP addresses were found in CFST result file: $ResultPath"
}

Set-Content -LiteralPath $TopOutputPath -Value $topIps -Encoding UTF8
Write-Host "TOP10 output: $TopOutputPath"
Write-Host "TOP10:"
$topIps | ForEach-Object { Write-Host "  $_" }

if ($SkipUpload) {
  Write-Host "SkipUpload is set; upload was not sent."
  exit 0
}

if ([string]::IsNullOrWhiteSpace($BaseUrl)) {
  throw "BaseUrl is required. Pass -BaseUrl or set SUBTOOLS_BASE_URL."
}
if ([string]::IsNullOrWhiteSpace($GroupId)) {
  throw "GroupId is required. Pass -GroupId or set SUBTOOLS_GROUP_ID."
}
if ([string]::IsNullOrWhiteSpace($ApiToken)) {
  throw "ApiToken is required. Pass -ApiToken or set SUBTOOLS_API_TOKEN."
}

$uploadBody = $topIps -join "`n"
$escapedGroupId = [System.Uri]::EscapeDataString($GroupId)
$uploadUrl = "$($BaseUrl.TrimEnd('/'))/api/groups/$escapedGroupId/ips"
$uploadBodyPath = Join-Path ([System.IO.Path]::GetDirectoryName($TopOutputPath)) "top10-upload.txt"
Set-Content -LiteralPath $uploadBodyPath -Value $topIps -Encoding UTF8

Write-Host "Uploading TOP$($topIps.Count) to $uploadUrl"
$curlExecutable = Resolve-CurlPath $CurlPath

if ($UploadClient -eq "Curl" -or ($UploadClient -eq "Auto" -and $curlExecutable)) {
  Write-Host "Upload client: curl"
  $response = Invoke-CurlUpload $curlExecutable $uploadUrl $ApiToken $uploadBodyPath
} else {
  Write-Host "Upload client: PowerShell"
  $response = Invoke-PowerShellUpload $uploadUrl $ApiToken $uploadBody
}

Write-Host "Upload response:"
if ($response -is [string]) {
  Write-Host $response
} else {
  $response | ConvertTo-Json -Depth 8
}
