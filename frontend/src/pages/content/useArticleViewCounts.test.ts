import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useArticleViewCounts } from "./useArticleViewCounts";

const auth = vi.hoisted(() => ({
  getToken: vi.fn(),
  makeRequest: vi.fn(),
  browserCookieValue: vi.fn(),
}));

vi.mock("@/lib/auth_new", () => ({ newAuth: auth }));
vi.mock("@/lib/browserSessionFetch", () => ({ browserCookieValue: auth.browserCookieValue }));

describe("article view counts", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("does not request or display analytics for a guest", () => {
    const { result } = renderHook(() => useArticleViewCounts("ru"));
    expect(result.current("example")).toBeUndefined();
    expect(auth.makeRequest).not.toHaveBeenCalled();
  });

  it("keeps counts hidden when the server denies access", async () => {
    auth.getToken.mockReturnValue("test-token");
    auth.makeRequest.mockResolvedValue({ success: false });
    const { result } = renderHook(() => useArticleViewCounts("ru"));
    await waitFor(() => expect(auth.makeRequest).toHaveBeenCalledOnce());
    expect(result.current("example")).toBeUndefined();
  });

  it("displays tracked counts and zero for articles with no views after authorization", async () => {
    auth.browserCookieValue.mockReturnValue("test-cookie");
    auth.makeRequest.mockResolvedValue({ success: true, views: { "/articles/example": 7 } });
    const { result } = renderHook(() => useArticleViewCounts("ru"));
    await waitFor(() => expect(result.current("example")).toBe("Просмотры за 30 дней · 7"));
    expect(result.current("another")).toBe("Просмотры за 30 дней · 0");
  });

  it("uses Armenian digit grouping when the browser lacks the Armenian locale", async () => {
    const localeSupport = vi.spyOn(Intl.NumberFormat, "supportedLocalesOf").mockReturnValue([]);
    try {
      auth.browserCookieValue.mockReturnValue("test-cookie");
      auth.makeRequest.mockResolvedValue({ success: true, views: { "/articles/example": 12500 } });
      const { result } = renderHook(() => useArticleViewCounts("hy"));
      await waitFor(() => expect(result.current("example")).toBe("Դիտումներ 30 օրում · 12\u00a0500"));
    } finally {
      localeSupport.mockRestore();
    }
  });
});
