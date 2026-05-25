import type { CfstGuiApi } from "../shared/ipc";
import type { DesktopSettings } from "../shared/types";

type TokenSettingsApi = Pick<CfstGuiApi, "saveSettings" | "saveToken">;

function collapseCfstProgress(output: string): string {
  return output
    .split("\n")
    .map((line) => {
      const progressStarts = [...line.matchAll(/\d+\s*\/\s*\d+\s*\[/g)];
      if (progressStarts.length <= 1) {
        return line;
      }

      const firstProgressStart = progressStarts[0].index ?? 0;
      const lastProgressStart = progressStarts[progressStarts.length - 1].index ?? firstProgressStart;
      return line.slice(0, firstProgressStart) + line.slice(lastProgressStart).trimStart();
    })
    .join("\n");
}

export function applyTerminalOutput(current: string[], chunk: string): string[] {
  let output = current.join("");

  for (let index = 0; index < chunk.length; index += 1) {
    const character = chunk[index];
    const nextCharacter = chunk[index + 1];

    if (character === "\r" && nextCharacter === "\n") {
      output += "\n";
      index += 1;
      continue;
    }

    if (character === "\r") {
      const lineStart = output.lastIndexOf("\n") + 1;
      output = output.slice(0, lineStart);
      continue;
    }

    output += character;
  }

  return [collapseCfstProgress(output)];
}

export async function saveTokenWithCurrentSettings(
  api: TokenSettingsApi,
  settings: DesktopSettings,
  token: string,
  masterPassword: string
): Promise<DesktopSettings> {
  await api.saveSettings(settings);
  return api.saveToken(token, masterPassword);
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
