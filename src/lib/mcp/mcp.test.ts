import { describe, expect, it } from "vitest";

import { negotiateVersion } from "./protocol";
import { createLimiter } from "./rate-limit";

describe("mcp protocol", () => {
  it("negotiates protocol versions", () => {
    expect(negotiateVersion("2025-03-26")).toBe("2025-03-26");
    expect(negotiateVersion("1999-01-01")).toBe("2025-06-18");
    expect(negotiateVersion(undefined)).toBe("2025-06-18");
  });
});

describe("rate limiter", () => {
  it("allows bursts then throttles and refills", () => {
    let t = 0;
    const l = createLimiter({ capacity: 3, refillPerSecond: 1, now: () => t });
    expect([1, 2, 3].map(() => l.take("a").allowed)).toEqual([true, true, true]);
    const blocked = l.take("a");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);
    t += 2000;
    expect(l.take("a").allowed).toBe(true);
    expect(l.take("b").allowed).toBe(true); // separate key
  });

  it("bounds memory", () => {
    const l = createLimiter({ capacity: 1, refillPerSecond: 1, maxKeys: 2 });
    for (const k of ["a", "b", "c"]) l.take(k);
    expect(l.take("a").allowed).toBe(true); // "a" was evicted, so it starts fresh
  });
});
