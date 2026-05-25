import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildCfstArguments,
  detectIPv6Internet,
  parseCfstResultTopIps,
  parseExtraArgs,
  resolveCfstPaths,
  selectInputFile
} from "./cfst";

describe("CFST desktop core", () => {
  it("resolves platform executable, input file, output directory, and default arguments", () => {
    const paths = resolveCfstPaths(
      {
        toolDir: "C:\\Tools\\cfst",
        addressFamily: "IPv4",
        top: 10,
        port: 443,
        threadCount: 100,
        latencyLimit: 150,
        httping: true,
        extraArgs: ""
      },
      "win32"
    );

    expect(paths.executablePath).toBe("C:\\Tools\\cfst\\cfst.exe");
    expect(paths.inputFilePath).toBe("C:\\Tools\\cfst\\ip.txt");
    expect(paths.outputDir).toBe("C:\\Tools\\cfst\\output");
    expect(paths.resultPath).toBe("C:\\Tools\\cfst\\output\\result.csv");
    expect(buildCfstArguments(paths, { top: 10, port: 443, threadCount: 100, latencyLimit: 150, httping: true })).toEqual([
      "-f",
      "C:\\Tools\\cfst\\ip.txt",
      "-o",
      "C:\\Tools\\cfst\\output\\result.csv",
      "-p",
      "10",
      "-dn",
      "10",
      "-tp",
      "443",
      "-n",
      "100",
      "-tl",
      "150",
      "-httping"
    ]);
  });

  it("selects IPv6 input in Auto mode only when IPv6 is available", () => {
    expect(selectInputFile("/tools/cfst", "Auto", false)).toEqual({
      family: "IPv4",
      path: "/tools/cfst/ip.txt"
    });
    expect(selectInputFile("/tools/cfst", "Auto", true)).toEqual({
      family: "IPv6",
      path: "/tools/cfst/ipv6.txt"
    });
  });

  it("detects IPv6 availability through an injectable probe", async () => {
    await expect(detectIPv6Internet(1500, async () => true)).resolves.toBe(true);
    await expect(detectIPv6Internet(1500, async () => false)).resolves.toBe(false);
  });

  it("parses quoted extra CFST arguments", () => {
    expect(parseExtraArgs('-url "https://speed.example.com/100 MB.test" -sl 5')).toEqual([
      "-url",
      "https://speed.example.com/100 MB.test",
      "-sl",
      "5"
    ]);
  });

  it("reads TOP N IPs from CFST CSV output", () => {
    const dir = mkdtempSync(join(tmpdir(), "cfst-result-"));
    const resultPath = join(dir, "result.csv");
    writeFileSync(
      resultPath,
      [
        "IP 地址,已发送,已接收,平均延迟,下载速度 (MB/s)",
        "198.51.100.1,4,4,12.3,50.1",
        "198.51.100.2,4,4,13.5,49.0",
        "198.51.100.3,4,4,14.1,48.5"
      ].join("\n"),
      "utf8"
    );

    try {
      expect(parseCfstResultTopIps(resultPath, 2)).toEqual(["198.51.100.1", "198.51.100.2"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects empty CFST result files and CSV without an IP column", () => {
    const dir = mkdtempSync(join(tmpdir(), "cfst-result-empty-"));
    const emptyPath = join(dir, "empty.csv");
    const missingColumnPath = join(dir, "missing.csv");
    writeFileSync(emptyPath, "IP 地址,平均延迟\n", "utf8");
    writeFileSync(missingColumnPath, "平均延迟,下载速度\n12,50\n", "utf8");

    try {
      expect(() => parseCfstResultTopIps(emptyPath, 10)).toThrow("CFST result did not contain any IP rows");
      expect(() => parseCfstResultTopIps(missingColumnPath, 10)).toThrow("CFST result is missing an IP column");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
