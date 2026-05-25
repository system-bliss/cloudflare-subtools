import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, posix, win32 } from "node:path";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createConnection } from "node:net";
import { parse } from "csv-parse/sync";
import type { AddressFamily } from "../shared/types.js";

export interface CfstCommandOptions {
  toolDir: string;
  executablePath?: string;
  outputDir?: string;
  addressFamily: AddressFamily;
  top: number;
  port: number;
  threadCount: number;
  latencyLimit: number;
  httping: boolean;
  extraArgs?: string;
}

export interface ResolvedCfstPaths {
  executablePath: string;
  inputFilePath: string;
  outputDir: string;
  resultPath: string;
  family: Exclude<AddressFamily, "Auto">;
}

export interface CfstRunResult {
  exitCode: number;
  resultPath: string;
  topIps: string[];
}

export type IPv6Probe = (timeoutMs: number) => Promise<boolean>;

function pathApiFor(basePath: string, platform = process.platform): typeof win32 | typeof posix {
  if (basePath.includes("\\") || (platform === "win32" && !basePath.includes("/"))) {
    return win32;
  }
  return posix;
}

function joinPath(basePath: string, child: string, platform = process.platform): string {
  return pathApiFor(basePath, platform).join(basePath, child);
}

export function platformExecutableName(platform = process.platform): string {
  return platform === "win32" ? "cfst.exe" : "cfst";
}

export function selectInputFile(
  toolDir: string,
  addressFamily: AddressFamily,
  ipv6Available = false
): { family: Exclude<AddressFamily, "Auto">; path: string } {
  const family = addressFamily === "Auto" ? (ipv6Available ? "IPv6" : "IPv4") : addressFamily;
  return {
    family,
    path: joinPath(toolDir, family === "IPv6" ? "ipv6.txt" : "ip.txt")
  };
}

export function resolveCfstPaths(
  options: CfstCommandOptions,
  platform = process.platform,
  ipv6Available = false
): ResolvedCfstPaths {
  const input = selectInputFile(options.toolDir, options.addressFamily, ipv6Available);
  const outputDir = options.outputDir?.trim() || joinPath(options.toolDir, "output", platform);
  return {
    executablePath: options.executablePath?.trim() || joinPath(options.toolDir, platformExecutableName(platform), platform),
    inputFilePath: input.path,
    outputDir,
    resultPath: joinPath(outputDir, "result.csv", platform),
    family: input.family
  };
}

async function defaultIPv6Probe(timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({
      host: "2606:4700:4700::1111",
      port: 443,
      family: 6,
      timeout: timeoutMs
    });

    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

export async function detectIPv6Internet(timeoutMs = 1500, probe: IPv6Probe = defaultIPv6Probe): Promise<boolean> {
  return probe(timeoutMs);
}

export function parseExtraArgs(value = ""): string[] {
  const args: string[] = [];
  let current = "";
  let quote: '"' | "'" | undefined;
  let escaping = false;

  for (const character of value) {
    if (escaping) {
      current += character;
      escaping = false;
      continue;
    }
    if (character === "\\") {
      escaping = true;
      continue;
    }
    if (quote) {
      if (character === quote) {
        quote = undefined;
      } else {
        current += character;
      }
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }
    if (/\s/.test(character)) {
      if (current) {
        args.push(current);
        current = "";
      }
      continue;
    }
    current += character;
  }

  if (escaping) {
    current += "\\";
  }
  if (quote) {
    throw new Error("Extra CFST arguments contain an unterminated quote");
  }
  if (current) {
    args.push(current);
  }

  return args;
}

export function buildCfstArguments(
  paths: Pick<ResolvedCfstPaths, "inputFilePath" | "resultPath">,
  options: Pick<CfstCommandOptions, "top" | "port" | "threadCount" | "latencyLimit" | "httping" | "extraArgs">
): string[] {
  const args = [
    "-f",
    paths.inputFilePath,
    "-o",
    paths.resultPath,
    "-p",
    String(options.top),
    "-dn",
    String(options.top),
    "-tp",
    String(options.port),
    "-n",
    String(options.threadCount),
    "-tl",
    String(options.latencyLimit)
  ];

  if (options.httping) {
    args.push("-httping");
  }
  args.push(...parseExtraArgs(options.extraArgs));
  return args;
}

function getIpColumn(headers: string[]): string {
  const matched = headers.find((header) => /(^|\s)ip(\s|$|地址|address)/i.test(header) || header.includes("地址"));
  if (!matched) {
    throw new Error("CFST result is missing an IP column");
  }
  return matched;
}

export function parseCfstResultTopIps(resultPath: string, top: number): string[] {
  const content = readFileSync(resultPath, "utf8");
  const records = parse(content, {
    bom: true,
    columns: true,
    skip_empty_lines: true,
    trim: true
  }) as Record<string, string>[];

  if (records.length === 0) {
    throw new Error("CFST result did not contain any IP rows");
  }

  const ipColumn = getIpColumn(Object.keys(records[0]));
  const topIps = records
    .slice(0, top)
    .map((record) => record[ipColumn]?.trim())
    .filter((value): value is string => Boolean(value));

  if (topIps.length === 0) {
    throw new Error("CFST result did not contain any IP rows");
  }

  return topIps;
}

export function ensureCfstFiles(paths: ResolvedCfstPaths): void {
  if (!existsSync(paths.executablePath)) {
    throw new Error(`CFST executable not found: ${paths.executablePath}`);
  }
  if (!existsSync(paths.inputFilePath)) {
    throw new Error(`CFST IP data file not found: ${paths.inputFilePath}`);
  }
  mkdirSync(paths.outputDir, { recursive: true });
}

export function runCfstProcess(
  paths: ResolvedCfstPaths,
  options: CfstCommandOptions,
  onOutput: (line: string) => void
): ChildProcessWithoutNullStreams {
  ensureCfstFiles(paths);
  const child = spawn(paths.executablePath, buildCfstArguments(paths, options), {
    cwd: options.toolDir || dirname(paths.executablePath)
  });

  child.stdout.on("data", (chunk: Buffer) => onOutput(chunk.toString("utf8")));
  child.stderr.on("data", (chunk: Buffer) => onOutput(chunk.toString("utf8")));
  child.stdin.on("error", () => undefined);
  child.stdin.end("\n");
  return child;
}
