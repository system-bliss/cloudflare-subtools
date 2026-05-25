import type { CfstGuiApi } from "../shared/ipc";

declare global {
  interface Window {
    cfstGui: CfstGuiApi;
  }
}

export {};
