import { describe, expect, it } from "vitest";
import headerSource from "./Header.tsx?raw";

describe("Header demo calls to action", () => {
  it("keeps desktop and mobile demo calls on the published demo route", () => {
    expect(headerSource.split('href={`/demo${publicSearch}`}').slice(1)).toHaveLength(2);
  });
});
