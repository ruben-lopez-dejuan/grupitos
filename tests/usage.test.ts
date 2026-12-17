import { afterEach, describe, expect, it, vi } from "vitest";
import { isUsageAdmin, openCommands, publishCommands, readUsage, recordOpen, usageRows } from "@/lib/usage";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("usage", () => {
  it("records only the competition and when, never who", () => {
    const commands = openCommands("TestOpen2026", { name: "Test Open 2026", startDate: "2026-12-05" }, "2026-12-01T10:00:00.000Z");
    expect(commands).toEqual([
      ["HINCRBY", "grupitos:usage:opens", "TestOpen2026", "1"],
      ["HSETNX", "grupitos:usage:first", "TestOpen2026", "2026-12-01T10:00:00.000Z"],
      ["HSET", "grupitos:usage:last", "TestOpen2026", "2026-12-01T10:00:00.000Z"],
      ["HSET", "grupitos:usage:info", "TestOpen2026", "{\"name\":\"Test Open 2026\",\"startDate\":\"2026-12-05\"}"],
    ]);
    expect(publishCommands("TestOpen2026", "2026-12-02T10:00:00.000Z")[0]).toEqual(["HINCRBY", "grupitos:usage:publishes", "TestOpen2026", "1"]);
  });

  it("does nothing without a store, and sends one pipeline with one", async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify([{ result: 1 }]), { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    vi.stubEnv("KV_REST_API_URL", "");
    vi.stubEnv("KV_REST_API_TOKEN", "");
    await recordOpen("A", { name: "A" });
    expect(fetch).not.toHaveBeenCalled();
    vi.stubEnv("KV_REST_API_URL", "https://redis.example/");
    vi.stubEnv("KV_REST_API_TOKEN", "token");
    await recordOpen("A", { name: "A", schedule: { startDate: "2026-01-01", numberOfDays: 2 } });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://redis.example/pipeline");
    expect(JSON.parse(String(init.body))[3][3]).toBe("{\"name\":\"A\",\"startDate\":\"2026-01-01\",\"numberOfDays\":2}");
  });

  it("never fails when the store does not answer", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://redis.example");
    vi.stubEnv("KV_REST_API_TOKEN", "token");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    await expect(recordOpen("A", {})).resolves.toBeUndefined();
    await expect(readUsage()).resolves.toEqual({ error: "down" });
  });

  it("reads values pasted with quotes and reports why the store did not answer", async () => {
    vi.stubEnv("KV_REST_API_URL", "");
    vi.stubEnv("KV_REST_API_TOKEN", "");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", " \"https://redis.example\" ");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "'token'");
    const fetch = vi.fn(async () => new Response("{\"error\":\"WRONGPASS\"}", { status: 401 }));
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(readUsage()).resolves.toEqual({ error: "HTTP 401: {\"error\":\"WRONGPASS\"}" });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://redis.example/pipeline");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer token");
  });

  it("lists competitions, the most recently used first", () => {
    const rows = usageRows([
      ["A", "3", "B", "1"],
      ["B", "2"],
      ["A", "2026-11-01T09:00:00Z", "B", "2026-11-02T09:00:00Z"],
      ["A", "2026-12-01T09:00:00Z", "B", "2026-11-02T09:00:00Z"],
      ["B", "2026-12-03T09:00:00Z"],
      ["A", "{\"name\":\"A Open\"}", "B", "not json"],
    ]);
    expect(rows.map(row => [row.id, row.name, row.opens, row.publishes])).toEqual([["B", undefined, 1, 2], ["A", "A Open", 3, 0]]);
  });

  it("lets only the app's author see the page", () => {
    expect([isUsageAdmin("2016LOPE37"), isUsageAdmin("2016lope37"), isUsageAdmin("2020OTHE01"), isUsageAdmin(""), isUsageAdmin(null), isUsageAdmin(undefined)]).toEqual([true, true, false, false, false, false]);
  });
});
