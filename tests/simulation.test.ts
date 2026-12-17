import { describe, expect, it } from "vitest";
import type { StoredCompetition, WcifResult } from "@/lib/competition-store";
import { demoCompetition } from "@/lib/demo-competition";
import { roundCompetitors, roundHasResults } from "@/lib/rounds";
import { createSimulation, finishableRounds, madeUpResults, nextMoments, restarted, resultOrigin, roundEnds, summarize, withClock, withFinishedRound } from "@/lib/simulation";

const round = (competition: StoredCompetition, id: string) => competition.events!.flatMap(event => event.rounds ?? []).find(item => item.id === id)!;
const solved = (results: WcifResult[] | undefined) => (results ?? []).filter(result => (result.best ?? 0) !== 0);

/** The demo as a past competition: real results for every 3x3 round, someone with a group. */
function heldDemo() {
  const demo = demoCompetition("small");
  const registered = demo.persons!.filter(person => person.registration?.eventIds?.includes("333")).map(person => person.registrantId!);
  const results = (ids: number[]) => ids.map((personId, index) => ({ personId, ranking: index + 1, best: 1000 + index, average: 1200 + index, attempts: [1000 + index, 1100, 1200, 1300, 1400].map(result => ({ result })) }));
  demo.persons![0].assignments = [{ activityId: 1, assignmentCode: "competitor" }];
  round(demo, "333-r1").results = results(registered);
  // In reality someone who advanced did not compete in round 2.
  round(demo, "333-r2").results = results(registered.slice(1, 6));
  return demo;
}

describe("simulations", () => {
  it("start with no results, groups or tasks, and keep the original untouched", () => {
    const source = heldDemo();
    const simulation = createSimulation(source, new Date("2026-12-17T10:00:00Z"), 7);
    expect(simulation.id.startsWith("sim-")).toBe(true);
    expect(simulation.persons!.some(person => person.assignments)).toBe(false);
    expect(simulation.events!.every(event => (event.rounds ?? []).every(item => !(item.results ?? []).length))).toBe(true);
    expect(simulation.simulation!.source.id).toBe(source.id);
    expect(round(simulation.simulation!.source, "333-r1").results!.length).toBeGreaterThan(0);
    expect(resultOrigin(simulation)).toBe("mixed");
    // First rounds can be generated from the start; later ones wait for results.
    expect(roundCompetitors(simulation, "333-r1").known).toBe(true);
    expect(roundCompetitors(simulation, "333-r2").known).toBe(false);
  });

  it("reveal real results round by round, as WCA Live does", () => {
    const simulation = withFinishedRound(createSimulation(heldDemo(), undefined, 7), "333-r1");
    expect(roundHasResults(simulation, "333-r1")).toBe(true);
    // Round 2 is open with the people who really competed in it, still without results.
    expect(round(simulation, "333-r2").results!.map(result => result.personId)).toEqual(round(heldDemo(), "333-r2").results!.map(result => result.personId));
    expect(roundHasResults(simulation, "333-r2")).toBe(false);
    expect(roundCompetitors(simulation, "333-r2").people).toHaveLength(5);
    expect(finishableRounds(simulation)).toContain("333-r2");
    expect(finishableRounds(simulation)).not.toContain("333-r1");
  });

  it("make up results from personal bests, the same for the same seed", () => {
    const start = createSimulation(demoCompetition("small"), undefined, 11);
    const first = withFinishedRound(start, "222-r1");
    const again = withFinishedRound(createSimulation(demoCompetition("small"), undefined, 11), "222-r1");
    const registered = start.persons!.filter(person => person.registration?.eventIds?.includes("222")).length;
    expect(round(first, "222-r1").results).toHaveLength(registered);
    expect(round(first, "222-r1").results).toEqual(round(again, "222-r1").results);
    const rankings = round(first, "222-r1").results!.map(result => result.ranking!);
    expect(rankings[0]).toBe(1);
    expect([...rankings].sort((a, b) => a - b)).toEqual(rankings);
    // 75% advance (and nobody with a DNF).
    const advanced = round(first, "222-r2").results!;
    const withResult = solved(round(first, "222-r1").results).filter(result => (result.average ?? 0) > 0).length;
    expect(advanced.length).toBeLessThanOrEqual(Math.floor(registered * 0.75));
    expect(advanced.length).toBeLessThanOrEqual(withResult);
    expect(advanced.length).toBeGreaterThan(0);
    // A different seed gives other results.
    expect(madeUpResults(start, round(start, "222-r1"), 12)).not.toEqual(round(first, "222-r1").results);
  });

  it("move the clock forward and reveal the rounds that are over", () => {
    const start = createSimulation(demoCompetition("small"), undefined, 3);
    const [firstMoment] = nextMoments(start);
    expect(firstMoment.rounds.length).toBeGreaterThan(0);
    const later = withClock(start, firstMoment.end);
    for (const roundId of firstMoment.rounds) expect(roundHasResults(later, roundId)).toBe(true);
    expect(nextMoments(later)[0].end > firstMoment.end).toBe(true);
    // Only forward.
    expect(withClock(later, "2000-01-01T00:00:00.000Z")).toBe(later);
    expect(roundEnds(start).get(firstMoment.rounds[0])).toBe(firstMoment.end);
    const reset = restarted(later);
    expect(reset.simulation!.clock).toBeUndefined();
    expect(roundHasResults(reset, firstMoment.rounds[0])).toBe(false);
  });

  it("compute bests and averages as the WCA does", () => {
    expect(summarize([1000, 1200, 1100, -1, 900], "a", "333")).toEqual({ best: 900, average: 1100 });
    expect(summarize([1000, -1, 1100, -1, 900], "a", "333")).toEqual({ best: 900, average: -1 });
    expect(summarize([30, 32, 31], "m", "333fm")).toEqual({ best: 30, average: 3100 });
    expect(summarize([-1, -1, 5000], "3", "333bf")).toEqual({ best: 5000, average: 0 });
  });
});
