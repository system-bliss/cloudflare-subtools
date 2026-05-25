import { describe, expect, it } from "vitest";
import config from "./vite.config";

describe("desktop vite config", () => {
  it("uses relative asset URLs so Electron loadFile can render the app", () => {
    expect(config).toMatchObject({
      base: "./"
    });
  });
});
