import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const describeWindows = process.platform === "win32" ? describe : describe.skip;
const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));

describeWindows("CFST Windows updater script", () => {
  function writeFakeCfst(
    fakeCfst: string,
    resultPath: string | undefined,
    extraLines: string[] = []
  ): void {
    const lines = [
      '$outputIndex = [Array]::IndexOf($args, "-o")',
      'if ($outputIndex -lt 0) { throw "missing -o" }',
      "$out = $args[$outputIndex + 1]"
    ];
    if (resultPath) {
      lines.push(`$args | Set-Content -Path "${resultPath.replace(/\\/g, "\\\\")}" -Encoding UTF8`);
    }
    lines.push(
      '$rows = @("IP 地址,已发送,已接收,丢包率,平均延迟,下载速度 (MB/s)")',
      '1..12 | ForEach-Object { $rows += "198.51.100.$_,4,4,0.00,10.$_,20.$_" }',
      "Set-Content -Path $out -Value $rows -Encoding UTF8",
      ...extraLines,
      "exit 0"
    );
    writeFileSync(fakeCfst, lines.join("\n"), "utf8");
  }

  it("writes the TOP10 addresses from CFST CSV when upload is skipped", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "cfst-script-"));
    const fakeCfst = join(tempDir, "fake-cfst.ps1");
    const resultPath = join(tempDir, "result.csv");
    const topOutputPath = join(tempDir, "top10.txt");
    const argsPath = join(tempDir, "args.txt");

    writeFileSync(join(tempDir, "ip.txt"), "198.51.100.0/24\n", "utf8");
    writeFakeCfst(fakeCfst, argsPath);

    try {
      const result = spawnSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          join(repoRoot, "scripts", "update-cfst-top10.ps1"),
          "-CfstDir",
          tempDir,
          "-CfstPath",
          fakeCfst,
          "-AddressFamily",
          "IPv4",
          "-SkipUpload",
          "-Top",
          "10",
          "-ResultPath",
          resultPath,
          "-TopOutputPath",
          topOutputPath
        ],
        { encoding: "utf8" }
      );

      expect(`${result.stdout}\n${result.stderr}`).toContain("TOP10");
      expect(result.status).toBe(0);
      expect(readFileSync(topOutputPath, "utf8").trim().split(/\r?\n/)).toEqual([
        "198.51.100.1",
        "198.51.100.2",
        "198.51.100.3",
        "198.51.100.4",
        "198.51.100.5",
        "198.51.100.6",
        "198.51.100.7",
        "198.51.100.8",
        "198.51.100.9",
        "198.51.100.10"
      ]);
      expect(readFileSync(argsPath, "utf8").trim().split(/\r?\n/)).toEqual(
        expect.arrayContaining(["-n", "100", "-httping", "-tl", "150"])
      );
    } finally {
      rmSync(tempDir, { force: true, recursive: true });
    }
  });

  it("sends a newline to CFST so the Windows prompt can exit automatically", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "cfst-stdin-"));
    const fakeCfst = join(tempDir, "fake-cfst.ps1");
    const resultPath = join(tempDir, "result.csv");
    const topOutputPath = join(tempDir, "top10.txt");

    writeFileSync(join(tempDir, "ip.txt"), "198.51.100.0/24\n", "utf8");
    writeFakeCfst(fakeCfst, undefined, [
      "$receivedInput = @($input)",
      'if ($receivedInput.Count -eq 0) { Write-Error "missing stdin newline"; exit 9 }'
    ]);

    try {
      const result = spawnSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          join(repoRoot, "scripts", "update-cfst-top10.ps1"),
          "-CfstDir",
          tempDir,
          "-CfstPath",
          fakeCfst,
          "-AddressFamily",
          "IPv4",
          "-SkipUpload",
          "-ResultPath",
          resultPath,
          "-TopOutputPath",
          topOutputPath
        ],
        { encoding: "utf8", timeout: 5000 }
      );

      expect(`${result.stdout}\n${result.stderr}`).toContain("TOP10");
      expect(result.status).toBe(0);
    } finally {
      rmSync(tempDir, { force: true, recursive: true });
    }
  });

  it("can upload TOP10 with curl", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "cfst-curl-"));
    const fakeCfst = join(tempDir, "fake-cfst.ps1");
    const fakeCurl = join(tempDir, "fake-curl.ps1");
    const resultPath = join(tempDir, "result.csv");
    const topOutputPath = join(tempDir, "top10.txt");
    const curlArgsPath = join(tempDir, "curl-args.txt");

    writeFileSync(join(tempDir, "ip.txt"), "198.51.100.0/24\n", "utf8");
    writeFakeCfst(fakeCfst, undefined);
    writeFileSync(
      fakeCurl,
      [
        `$args | Set-Content -Path "${curlArgsPath.replace(/\\/g, "\\\\")}" -Encoding UTF8`,
        'Write-Output "{""ok"":true,""count"":10}"',
        "exit 0"
      ].join("\n"),
      "utf8"
    );

    try {
      const result = spawnSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          join(repoRoot, "scripts", "update-cfst-top10.ps1"),
          "-CfstDir",
          tempDir,
          "-CfstPath",
          fakeCfst,
          "-AddressFamily",
          "IPv4",
          "-BaseUrl",
          "https://example.test",
          "-GroupId",
          "group-1",
          "-ApiToken",
          "token-1",
          "-UploadClient",
          "Curl",
          "-CurlPath",
          fakeCurl,
          "-ResultPath",
          resultPath,
          "-TopOutputPath",
          topOutputPath
        ],
        { encoding: "utf8", timeout: 5000 }
      );

      expect(`${result.stdout}\n${result.stderr}`).toContain("Upload client: curl");
      expect(result.status).toBe(0);
      const curlArgs = readFileSync(curlArgsPath, "utf8").trim().split(/\r?\n/);
      expect(curlArgs).toEqual(
        expect.arrayContaining([
          "--ipv4",
          "--connect-timeout",
          "60",
          "--retry",
          "4",
          "--retry-delay",
          "5",
          "-X",
          "PUT",
          "--data-binary"
        ])
      );
      expect(curlArgs).toContain("Authorization: Bearer token-1");
      expect(curlArgs).toContain("https://example.test/api/groups/group-1/ips");
      const bodyArgIndex = curlArgs.indexOf("--data-binary") + 1;
      expect(readFileSync(curlArgs[bodyArgIndex].replace(/^@/, ""), "utf8")).toContain("198.51.100.1");
    } finally {
      rmSync(tempDir, { force: true, recursive: true });
    }
  });

  it("reads SUBTOOLS settings from the user environment when process env is stale", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "cfst-user-env-"));
    const fakeCfst = join(tempDir, "fake-cfst.ps1");
    const fakeCurl = join(tempDir, "fake-curl.ps1");
    const wrapper = join(tempDir, "run-with-user-env.ps1");
    const resultPath = join(tempDir, "result.csv");
    const topOutputPath = join(tempDir, "top10.txt");
    const curlArgsPath = join(tempDir, "curl-args.txt");

    writeFileSync(join(tempDir, "ip.txt"), "198.51.100.0/24\n", "utf8");
    writeFakeCfst(fakeCfst, undefined);
    writeFileSync(
      fakeCurl,
      [
        `$args | Set-Content -Path "${curlArgsPath.replace(/\\/g, "\\\\")}" -Encoding UTF8`,
        'Write-Output "{""ok"":true,""count"":10}"',
        "exit 0"
      ].join("\n"),
      "utf8"
    );
    writeFileSync(
      wrapper,
      [
        "param(",
        "  [string]$ScriptPath,",
        "  [string]$CfstDir,",
        "  [string]$CfstPath,",
        "  [string]$CurlPath,",
        "  [string]$ResultPath,",
        "  [string]$TopOutputPath",
        ")",
        "$ErrorActionPreference = 'Stop'",
        "$names = @('SUBTOOLS_BASE_URL', 'SUBTOOLS_GROUP_ID', 'SUBTOOLS_API_TOKEN')",
        "$oldUser = @{}",
        "foreach ($name in $names) {",
        "  $oldUser[$name] = [Environment]::GetEnvironmentVariable($name, 'User')",
        "  Remove-Item -LiteralPath \"Env:$name\" -ErrorAction SilentlyContinue",
        "}",
        "try {",
        "  [Environment]::SetEnvironmentVariable('SUBTOOLS_BASE_URL', 'https://example.test', 'User')",
        "  [Environment]::SetEnvironmentVariable('SUBTOOLS_GROUP_ID', 'group-from-user-env', 'User')",
        "  [Environment]::SetEnvironmentVariable('SUBTOOLS_API_TOKEN', 'token-from-user-env', 'User')",
        "  & $ScriptPath -CfstDir $CfstDir -CfstPath $CfstPath -AddressFamily IPv4 -UploadClient Curl -CurlPath $CurlPath -ResultPath $ResultPath -TopOutputPath $TopOutputPath",
        "} finally {",
        "  foreach ($name in $names) {",
        "    [Environment]::SetEnvironmentVariable($name, $oldUser[$name], 'User')",
        "  }",
        "}"
      ].join("\n"),
      "utf8"
    );

    try {
      const result = spawnSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          wrapper,
          "-ScriptPath",
          join(repoRoot, "scripts", "update-cfst-top10.ps1"),
          "-CfstDir",
          tempDir,
          "-CfstPath",
          fakeCfst,
          "-CurlPath",
          fakeCurl,
          "-ResultPath",
          resultPath,
          "-TopOutputPath",
          topOutputPath
        ],
        { encoding: "utf8", timeout: 5000 }
      );

      expect(`${result.stdout}\n${result.stderr}`).toContain("Upload client: curl");
      expect(result.status).toBe(0);
      const curlArgs = readFileSync(curlArgsPath, "utf8").trim().split(/\r?\n/);
      expect(curlArgs).toContain("Authorization: Bearer token-from-user-env");
      expect(curlArgs).toContain("https://example.test/api/groups/group-from-user-env/ips");
    } finally {
      rmSync(tempDir, { force: true, recursive: true });
    }
  });

  it("reports curl failures after collecting stderr and exit code", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "cfst-curl-fail-"));
    const fakeCfst = join(tempDir, "fake-cfst.ps1");
    const fakeCurl = join(tempDir, "fake-curl.ps1");
    const resultPath = join(tempDir, "result.csv");
    const topOutputPath = join(tempDir, "top10.txt");

    writeFileSync(join(tempDir, "ip.txt"), "198.51.100.0/24\n", "utf8");
    writeFakeCfst(fakeCfst, undefined);
    writeFileSync(
      fakeCurl,
      [
        '[Console]::Error.WriteLine("curl: (28) Connection timed out")',
        "exit 28"
      ].join("\n"),
      "utf8"
    );

    try {
      const result = spawnSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          join(repoRoot, "scripts", "update-cfst-top10.ps1"),
          "-CfstDir",
          tempDir,
          "-CfstPath",
          fakeCfst,
          "-AddressFamily",
          "IPv4",
          "-BaseUrl",
          "https://example.test",
          "-GroupId",
          "group-1",
          "-ApiToken",
          "token-1",
          "-UploadClient",
          "Curl",
          "-CurlPath",
          fakeCurl,
          "-ResultPath",
          resultPath,
          "-TopOutputPath",
          topOutputPath
        ],
        { encoding: "utf8", timeout: 5000 }
      );

      expect(result.status).not.toBe(0);
      expect(`${result.stdout}\n${result.stderr}`).toContain("curl upload failed with exit code 28");
      expect(`${result.stdout}\n${result.stderr}`).toContain("Connection timed out");
    } finally {
      rmSync(tempDir, { force: true, recursive: true });
    }
  });
});
