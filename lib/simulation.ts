/*
 * Simulations: a copy of a competition, kept only in this browser and never published, to try the
 * app on it as if it were happening. The copy keeps the original WCIF untouched (`source`) and
 * shows the app a version of it where only the rounds already over have results, the way WCA Live
 * fills the WCIF during a competition: when a round is over, its results appear and the people who
 * advanced appear in the next round, still without results. Rounds are over when the competition
 * clock reaches the end of their schedule, or when they are finished by hand.
 *
 * Results come from the original WCIF when it has them (a past competition); otherwise they are
 * made up from each person's personal bests, with some noise and some DNFs, repeatable by seed.
 */
import type { StoredCompetition, WcifPerson, WcifResult, WcifRound } from "@/lib/competition-store";
import { acceptedPeople, entersFromRegistrations, findRound, parseRoundNumber, personalBestValue, previousRoundResults, sourceOf } from "@/lib/rounds";
import { DRAFT_EXTENSION_ID } from "@/lib/wcif-session";

export type SimulationState = {
  version: 1;
  /** The WCIF the simulation started from, untouched: the results to reveal and the real assignments. */
  source: StoredCompetition;
  createdAt: string;
  /** Made-up results depend only on it. */
  seed: number;
  /** Competition time reached (ISO): rounds over by then show their results. None: before it starts. */
  clock?: string;
  /** Rounds finished by hand, before the clock reaches their end. */
  finished: string[];
};

export const isSimulationId = (id: string) => id.startsWith("sim-");

/** A new simulation of `source`: no results, no groups or tasks, nothing finished. */
export function createSimulation(source: StoredCompetition, now = new Date(), seed = Math.floor(Math.random() * 2 ** 31)): StoredCompetition {
  const { simulation: _ignored, importedAt: _imported, ...original } = source;
  void _ignored; void _imported;
  const state: SimulationState = { version: 1, source: original, createdAt: now.toISOString(), seed, finished: [] };
  const id = `sim-${now.getTime().toString(36)}${seed.toString(36).slice(0, 3)}`;
  const base: StoredCompetition = {
    ...original,
    id,
    persons: (original.persons ?? []).map(({ assignments: _assignments, ...person }) => { void _assignments; return person; }),
    // The app's draft in an exported file holds groups of the real competition.
    extensions: (original.extensions ?? []).filter(item => item.id !== DRAFT_EXTENSION_ID),
    simulation: state,
  };
  return simulated(base);
}

/** All rounds, event by event, in order. */
function allRounds(competition: StoredCompetition) {
  return (competition.events ?? []).flatMap(event => event.rounds ?? []);
}

/** When each round ends in the schedule: the latest end of its activities in any room. */
export function roundEnds(competition: StoredCompetition) {
  const ends = new Map<string, string>();
  const rounds = new Set(allRounds(competition).map(round => round.id));
  for (const venue of competition.schedule?.venues ?? []) for (const room of venue.rooms ?? []) for (const activity of room.activities ?? []) {
    const roundId = rounds.has(activity.activityCode) ? activity.activityCode : activity.activityCode.split("-").slice(0, 2).join("-");
    if (!rounds.has(roundId)) continue;
    const end = new Date(activity.endTime).toISOString();
    if (end > (ends.get(roundId) ?? "")) ends.set(roundId, end);
  }
  return ends;
}

/** Rounds over: those the clock has passed and those finished by hand. */
export function finishedRounds(competition: StoredCompetition) {
  const state = competition.simulation;
  const finished = new Set(state?.finished ?? []);
  if (state?.clock) for (const [roundId, end] of roundEnds(competition)) if (end <= state.clock) finished.add(roundId);
  return finished;
}

/** The source has real results for the round (a time, DNF or DNS). */
function hasRealResults(round: WcifRound | undefined) {
  return (round?.results ?? []).some(result => (result.best ?? 0) !== 0);
}

/** The simulation with its state applied: results of the rounds over, people of the rounds now open. */
export function simulated(competition: StoredCompetition): StoredCompetition {
  const state = competition.simulation;
  if (!state) return competition;
  const finished = finishedRounds(competition);
  // Rounds are filled in order, so later rounds see the results of the ones before.
  const view: StoredCompetition = { ...competition, events: (competition.events ?? []).map(event => ({ ...event, rounds: (event.rounds ?? []).map(round => ({ ...round, results: [] })) })) };
  for (const event of view.events ?? []) {
    for (const round of event.rounds ?? []) {
      const known = entersFromRegistrations(round) || sourcesOver(view, round, finished);
      if (!known) continue;
      const real = findRound(state.source, round.id);
      // Later rounds: the people who really competed in it, or those who advance in the simulation.
      const people = entersFromRegistrations(round) ? undefined : hasRealResults(real) ? real!.results!.map(result => result.personId) : advancing(view, round);
      if (finished.has(round.id)) round.results = hasRealResults(real) ? real!.results!.map(result => ({ ...result })) : madeUpResults(view, round, state.seed, people);
      else if (people) round.results = people.map(personId => ({ personId, ranking: null, best: 0, average: 0, attempts: [] }));
    }
  }
  return view;
}

/** Rounds a later round takes people from. */
function sourceRounds(round: WcifRound) {
  const eventId = round.id.split("-")[0];
  const number = parseRoundNumber(round.id);
  const source = sourceOf(round, number > 1 ? `${eventId}-r${number - 1}` : undefined);
  return source.type === "round" ? [source.roundId] : source.type === "linkedRounds" ? source.roundIds : [];
}

function sourcesOver(view: StoredCompetition, round: WcifRound, finished: Set<string>) {
  const sources = sourceRounds(round);
  return sources.length > 0 && sources.every(id => finished.has(id) && hasRealResults(findRound(view, id)));
}

/** Who advances to a later round from the results before it, by its condition (or the previous round's). */
export function advancing(view: StoredCompetition, round: WcifRound): number[] {
  const previous = previousRoundResults(view, round.id);
  const ranked = [...previous].filter(([, item]) => item.value !== undefined).sort(([, a], [, b]) => a.ranking - b.ranking);
  const eventId = round.id.split("-")[0];
  const number = parseRoundNumber(round.id);
  const source = sourceOf(round, `${eventId}-r${number - 1}`);
  const before = findRound(view, `${eventId}-r${number - 1}`);
  const condition = source.type !== "registrations" && source.resultCondition
    ? source.resultCondition
    : before?.advancementCondition
      ? { type: before.advancementCondition.type === "attemptResult" ? "resultAchieved" as const : before.advancementCondition.type, value: before.advancementCondition.level }
      : undefined;
  // Regulation 9p1: at least 25% of the competitors are eliminated.
  const cap = Math.floor(previous.size * 0.75);
  let limit = cap;
  if (condition?.type === "ranking") limit = Math.min(cap, condition.value ?? cap);
  else if (condition?.type === "percent") limit = Math.min(cap, Math.floor(previous.size * (condition.value ?? 75) / 100));
  const chosen = condition?.type === "resultAchieved" ? ranked.filter(([, item]) => condition.value === null || (item.value ?? Infinity) < condition.value) : ranked;
  // Ties on the last place advance together, within the cap.
  const last = chosen[Math.min(limit, chosen.length) - 1]?.[1].ranking;
  return chosen.filter(([, item], index) => index < limit || (last !== undefined && item.ranking === last && index < cap)).map(([personId]) => personId);
}

/* ---------- Made-up results ---------- */

/** A small, seedable random generator (mulberry32). */
function random(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index++) value = Math.imul(value ^ text.charCodeAt(index), 16777619);
  return value >>> 0;
}

const BLIND = new Set(["333bf", "444bf", "555bf", "333mbf"]);
/** Typical result (centiseconds; moves for FMC) for someone with no personal best. */
const TYPICAL: Record<string, number> = { "333": 2500, "222": 900, "444": 7000, "555": 12000, "666": 22000, "777": 32000, "333bf": 15000, "333oh": 4000, clock: 1500, minx: 9000, pyram: 900, skewb: 1000, sq1: 3000, "444bf": 60000, "555bf": 120000, "333fm": 35 };

export function attemptCount(format: string | undefined) {
  if (format === "a") return 5;
  if (format === "m") return 3;
  const number = Number(format);
  return Number.isInteger(number) && number > 0 ? number : 3;
}

/** What a person usually gets: their average, or their single a bit slower; FMC in moves. */
function usual(person: WcifPerson, eventId: string) {
  const average = personalBestValue(person, eventId, "average");
  const single = personalBestValue(person, eventId, "single");
  if (eventId === "333fm") return Number.isFinite(average) ? average / 100 : Number.isFinite(single) ? single * 1.1 : undefined;
  if (Number.isFinite(average)) return average;
  return Number.isFinite(single) ? single * (BLIND.has(eventId) ? 1.25 : 1.12) : undefined;
}

/** Best and average of some attempts as the WCA computes them (DNF is -1). */
export function summarize(attempts: number[], format: string | undefined, eventId: string) {
  const solved = attempts.filter(value => value > 0);
  const best = solved.length ? Math.min(...solved) : -1;
  let average = 0;
  if (format === "a" || format === "m") {
    const failed = attempts.length - solved.length;
    const counted = format === "a" ? [...attempts].map(value => value > 0 ? value : Infinity).sort((a, b) => a - b).slice(1, -1) : attempts;
    const dnf = format === "a" ? failed > 1 : failed > 0;
    if (dnf || counted.length === 0) average = -1;
    else {
      const mean = counted.reduce((sum, value) => sum + value, 0) / counted.length;
      average = eventId === "333fm" ? Math.round(mean * 100) : Math.round(mean);
    }
  }
  return { best, average };
}

/** Results for everyone in the round, ranked; the same seed gives the same results. */
export function madeUpResults(view: StoredCompetition, round: WcifRound, seed: number, personIds?: number[]): WcifResult[] {
  const eventId = round.id.split("-")[0];
  const accepted = acceptedPeople(view);
  const chosen = personIds && new Set(personIds);
  const people = accepted.filter(person => chosen ? chosen.has(person.registrantId ?? -1) : person.registration?.eventIds?.includes(eventId));
  const known = people.map(person => usual(person, eventId)).filter((value): value is number => value !== undefined);
  const fallback = known.length ? Math.max(...known) * 1.15 : TYPICAL[eventId] ?? 3000;
  const count = attemptCount(round.format);
  const dnfChance = BLIND.has(eventId) ? 0.3 : 0.03;
  const spread = BLIND.has(eventId) ? 0.15 : 0.08;
  const results = people.flatMap(person => {
    if (person.registrantId === null || person.registrantId === undefined) return [];
    const next = random(seed ^ hash(`${round.id}:${person.registrantId}`));
    const base = usual(person, eventId) ?? fallback;
    const attempts = Array.from({ length: count }, () => {
      if (eventId === "333mbf") {
        const single = personalBestValue(person, eventId, "single");
        return Number.isFinite(single) && next() > dnfChance ? single : -1;
      }
      if (next() < dnfChance) return -1;
      // A normal spread around the usual result (Box-Muller).
      const noise = Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
      return Math.max(1, Math.round(base * Math.exp(noise * spread)));
    });
    return [{ personId: person.registrantId, ...summarize(attempts, round.format, eventId), attempts: attempts.map(result => ({ result })) }];
  });
  return rank(results, round.format);
}

/** Places by average (average formats) then best; DNFs last; ties share a place. */
function rank(results: WcifResult[], format: string | undefined): WcifResult[] {
  const score = (value: number | undefined) => value !== undefined && value > 0 ? value : Infinity;
  const order = (a: number, b: number) => a === b ? 0 : a < b ? -1 : 1;
  const byAverage = format === "a" || format === "m";
  const compare = (a: WcifResult, b: WcifResult) => (byAverage ? order(score(a.average), score(b.average)) : 0) || order(score(a.best), score(b.best));
  const sorted = [...results].sort(compare);
  let place = 0;
  return sorted.map((result, index) => {
    if (index === 0 || compare(sorted[index - 1], result) !== 0) place = index + 1;
    return { ...result, ranking: place };
  });
}

/* ---------- Moving the simulation ---------- */

/** The simulation with its clock moved to `clock` (only forward). */
export function withClock(competition: StoredCompetition, clock: string): StoredCompetition {
  const state = competition.simulation;
  if (!state || (state.clock && clock <= state.clock)) return competition;
  return simulated({ ...competition, simulation: { ...state, clock } });
}

/** The simulation with a round finished by hand. */
export function withFinishedRound(competition: StoredCompetition, roundId: string): StoredCompetition {
  const state = competition.simulation;
  if (!state || state.finished.includes(roundId)) return competition;
  return simulated({ ...competition, simulation: { ...state, finished: [...state.finished, roundId] } });
}

/** Back to the start: no results and the clock before the competition. */
export function restarted(competition: StoredCompetition): StoredCompetition {
  const state = competition.simulation;
  if (!state) return competition;
  return simulated({ ...competition, simulation: { ...state, clock: undefined, finished: [] } });
}

/** Rounds that can be finished now: their people are known and they are not over. */
export function finishableRounds(competition: StoredCompetition) {
  const finished = finishedRounds(competition);
  return allRounds(competition).filter(round => !finished.has(round.id) && (entersFromRegistrations(round) || (round.results ?? []).length > 0)).map(round => round.id);
}

/** Next moments worth moving the clock to: the ends of rounds not over yet, in time order. */
export function nextMoments(competition: StoredCompetition) {
  const finished = finishedRounds(competition);
  const byEnd = new Map<string, string[]>();
  for (const [roundId, end] of roundEnds(competition)) {
    if (finished.has(roundId)) continue;
    byEnd.set(end, [...(byEnd.get(end) ?? []), roundId]);
  }
  return [...byEnd].sort(([a], [b]) => a.localeCompare(b)).map(([end, rounds]) => ({ end, rounds }));
}

/** Where the results come from: the real ones, made-up ones, or both. */
export function resultOrigin(competition: StoredCompetition): "real" | "madeUp" | "mixed" {
  const rounds = allRounds(competition.simulation?.source ?? competition);
  const real = rounds.filter(round => hasRealResults(round)).length;
  return real === 0 ? "madeUp" : real === rounds.length ? "real" : "mixed";
}
