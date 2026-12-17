/*
 * Which competitions use Grupitos: per competition, how many times its WCIF was opened and
 * published, and when. Nothing about who: no names, ids or e-mails. Kept in Redis through the
 * Upstash REST API (the Vercel Marketplace integration sets KV_REST_API_URL and KV_REST_API_TOKEN);
 * without those variables nothing is recorded. Server only.
 */

const PREFIX = "grupitos:usage:";
const KEYS = { opens: `${PREFIX}opens`, publishes: `${PREFIX}publishes`, first: `${PREFIX}first`, last: `${PREFIX}last`, lastPublish: `${PREFIX}last-publish`, info: `${PREFIX}info` };

type RedisConfig = { url: string; token: string };

function redisConfig(): RedisConfig | undefined {
  // Values pasted from a .env file may keep their quotes or spaces.
  const clean = (value: string | undefined) => value?.trim().replace(/^(["'])(.*)\1$/, "$2").trim() || undefined;
  const url = clean(process.env.KV_REST_API_URL) ?? clean(process.env.UPSTASH_REDIS_REST_URL);
  const token = clean(process.env.KV_REST_API_TOKEN) ?? clean(process.env.UPSTASH_REDIS_REST_TOKEN);
  return url && token ? { url: url.replace(/\/$/, ""), token } : undefined;
}

export function usageEnabled() {
  return !!redisConfig();
}

type PipelineResult = { results: unknown[] } | { error: string };

/** Runs commands in one request. Never throws: failures come back as a short reason (no secrets). */
async function pipeline(commands: string[][]): Promise<PipelineResult> {
  const config = redisConfig();
  if (!config) return { error: "not-configured" };
  try {
    const response = await fetch(`${config.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      const error = `HTTP ${response.status}${detail ? `: ${detail.slice(0, 160)}` : ""}`;
      console.error(`[usage] ${error}`);
      return { error };
    }
    const results = await response.json() as Array<{ result?: unknown; error?: string }>;
    const failed = results.find(item => item.error);
    if (failed) console.error(`[usage] ${failed.error}`);
    return { results: results.map(item => item.result) };
  } catch (error) {
    const reason = error instanceof Error ? error.name === "TimeoutError" ? "timeout" : error.message : "unknown";
    console.error(`[usage] ${reason}`);
    return { error: reason };
  }
}

/** Public facts of the competition, to show its name and dates. */
export type UsageInfo = { name?: string; startDate?: string; numberOfDays?: number };

export function openCommands(competitionId: string, info: UsageInfo, now: string): string[][] {
  return [
    ["HINCRBY", KEYS.opens, competitionId, "1"],
    ["HSETNX", KEYS.first, competitionId, now],
    ["HSET", KEYS.last, competitionId, now],
    ["HSET", KEYS.info, competitionId, JSON.stringify(info)],
  ];
}

export function publishCommands(competitionId: string, now: string): string[][] {
  return [
    ["HINCRBY", KEYS.publishes, competitionId, "1"],
    ["HSETNX", KEYS.first, competitionId, now],
    ["HSET", KEYS.lastPublish, competitionId, now],
  ];
}

export async function recordOpen(competitionId: string, wcif: { name?: unknown; schedule?: { startDate?: unknown; numberOfDays?: unknown } }) {
  const info: UsageInfo = {
    ...(typeof wcif.name === "string" ? { name: wcif.name } : {}),
    ...(typeof wcif.schedule?.startDate === "string" ? { startDate: wcif.schedule.startDate } : {}),
    ...(typeof wcif.schedule?.numberOfDays === "number" ? { numberOfDays: wcif.schedule.numberOfDays } : {}),
  };
  await pipeline(openCommands(competitionId, info, new Date().toISOString()));
}

export async function recordPublish(competitionId: string) {
  await pipeline(publishCommands(competitionId, new Date().toISOString()));
}

export type UsageRow = UsageInfo & { id: string; opens: number; publishes: number; first?: string; last?: string; lastPublish?: string };

/** HGETALL replies come as [field, value, field, value…]. */
function asRecord(reply: unknown): Record<string, string> {
  if (!Array.isArray(reply)) return reply && typeof reply === "object" ? reply as Record<string, string> : {};
  const record: Record<string, string> = {};
  for (let index = 0; index + 1 < reply.length; index += 2) record[String(reply[index])] = String(reply[index + 1]);
  return record;
}

/** One row per competition, the most recently used first. */
export function usageRows(replies: unknown[]): UsageRow[] {
  const [opens, publishes, first, last, lastPublish, info] = replies.map(asRecord);
  const ids = new Set([...Object.keys(opens), ...Object.keys(publishes), ...Object.keys(first)]);
  const rows = [...ids].map((id): UsageRow => {
    let own: UsageInfo = {};
    try { own = JSON.parse(info[id] ?? "{}") as UsageInfo; } catch { /* keep it empty */ }
    return { id, ...own, opens: Number(opens[id] ?? 0), publishes: Number(publishes[id] ?? 0), first: first[id], last: last[id], lastPublish: lastPublish[id] };
  });
  const latest = (row: UsageRow) => [row.last ?? "", row.lastPublish ?? ""].sort().at(-1)!;
  return rows.sort((a, b) => latest(b).localeCompare(latest(a)) || a.id.localeCompare(b.id));
}

/** The rows, or why Redis could not be read. */
export async function readUsage(): Promise<{ rows: UsageRow[] } | { error: string }> {
  const reply = await pipeline([KEYS.opens, KEYS.publishes, KEYS.first, KEYS.last, KEYS.lastPublish, KEYS.info].map(key => ["HGETALL", key]));
  return "error" in reply ? reply : { rows: usageRows(reply.results) };
}

/** The only person who may see the usage page: the app's author. Fixed in the code on purpose. */
export const USAGE_ADMIN_WCA_ID = "2016LOPE37";

export function isUsageAdmin(wcaId: string | null | undefined) {
  return typeof wcaId === "string" && wcaId.trim().toUpperCase() === USAGE_ADMIN_WCA_ID;
}
