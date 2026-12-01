import { expect, it } from "vitest";
import { formatContentDate } from "./contentSeo";

it("renders Kazakh publication dates with a month name even when ICU has no Kazakh month data", () => {
  expect(formatContentDate("2026-08-13", "kk")).toBe("2026 жылғы 13 тамыз");
  expect(formatContentDate("2026-12-01", "kk")).toBe("2026 жылғы 1 желтоқсан");
});
