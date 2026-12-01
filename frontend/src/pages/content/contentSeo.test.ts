import { expect, it } from "vitest";
import { formatContentDate, withContentContext } from "./contentSeo";

it("renders Kazakh publication dates with a month name even when ICU has no Kazakh month data", () => {
  expect(formatContentDate("2026-08-13", "kk")).toBe("2026 жылғы 13 тамыз");
  expect(formatContentDate("2026-12-01", "kk")).toBe("2026 жылғы 1 желтоқсан");
});

it("localizes internal links while preserving their own attribution, query and fragment", () => {
  expect(withContentContext("/pricing?utm_source=article&plan=starter#plans", "?lang=kk&utm_source=vk&utm_medium=social"))
    .toBe("/pricing?utm_source=article&plan=starter&lang=kk&utm_medium=social#plans");
  expect(withContentContext("https://example.com/post", "?lang=kk")).toBe("https://example.com/post");
});
