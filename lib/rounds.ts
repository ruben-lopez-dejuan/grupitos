import type { StoredCompetition, WcifPerson, WcifRound } from "@/lib/competition-store";


/** fixed: numbered stations · waiting: waiting room · mixed: waiting room in first rounds, stations afterwards. */
export type ZoneMode = "fixed" | "waiting" | "mixed";

/**
 * How competitors are split into groups in first rounds (later rounds always follow the previous ranking).
 * The first four mirror Groupifier; scrambler-safe is symmetric plus strict scrambler selection.
 */
export type SortingRule = "scrambler-safe" | "symmetric" | "ranks";
export const SORTING_RULES: SortingRule[] = ["scrambler-safe", "symmetric", "ranks"];

/**
 * Rules of older drafts: "balanced" spread like symmetric in most events and "name-optimised" was
 * ranking with repeated first names apart (now the "separate names" option).
 */
export function normalizeSortingRule(value: unknown): { rule: SortingRule; separateNames?: true } {
  if (value === "balanced") return { rule: "symmetric" };
  if (value === "name-optimised") return { rule: "ranks", separateNames: true };
  return { rule: SORTING_RULES.includes(value as SortingRule) ? value as SortingRule : "scrambler-safe" };
}

export type GenerationRound = {
  id: string;
  eventId: string;
  roundNumber: number;
  groups: number;
  scramblers: number;
  runners: number;
  enabled: boolean;
  /** The event's last round (stamped from the WCIF where rounds are used; absent in stored drafts). */
  final?: boolean;
  /**
   * A later round people enter from their registration, like a first round: the second of two dual
   * rounds (Regulation 9v). Stamped from the WCIF, like `final`.
   */
  fromRegistrations?: boolean;
  /** The second of two dual rounds, generated as an exact copy of round 1 (same groups and tasks). */
  sameAsFirst?: boolean;
};

/** Ids of the last round of each event. */
export function finalRoundIds(competition: StoredCompetition) {
  return new Set((competition.events ?? []).flatMap(event => event.rounds?.length ? [event.rounds[event.rounds.length - 1].id] : []));
}

/** Ids of the rounds after round 1 that people enter from their registration (dual rounds). */
export function registrationRoundIds(competition: StoredCompetition) {
  return new Set((competition.events ?? []).flatMap(event => (event.rounds ?? []).filter(round => parseRoundNumber(round.id) > 1 && entersFromRegistrations(round)).map(round => round.id)));
}

/** First rounds and the second of two dual rounds: competitors are the registered people. */
export function isFirstRound(round: { roundNumber: number; fromRegistrations?: boolean }) {
  return round.roundNumber === 1 || !!round.fromRegistrations;
}

/**
 * Dual rounds (Regulation 9v): the WCA links rounds 1 and 2 (`linkedRounds`), and both take
 * their competitors from the registrations; the next round advances people from both.
 */
export function entersFromRegistrations(round: WcifRound) {
  const eventId = round.id.split("-")[0];
  return parseRoundNumber(round.id) === 1 || round.participationRuleset?.participationSource?.type === "registrations" || !!round.linkedRounds?.includes(`${eventId}-r1`);
}

export type RoundConfig = GenerationRound & {
  label: string;
  /** PRO: scramblers or runners changed in the Groups tab, which then win over the stages' defaults. */
  staffSetByHand?: boolean;
  /** Registered people for first rounds, results for later ones, otherwise an estimate from the advancement condition. */
  competitors: number;
  competitorsKnown: boolean;
};

export function personKey(person: WcifPerson) {
  return person.appKey ?? String(person.registrantId ?? person.wcaId ?? person.name);
}

export function acceptedPeople(competition: StoredCompetition) {
  return (competition.persons ?? []).filter(person => person.registration?.status === "accepted" && person.registration.isCompeting !== false);
}

export function parseRoundNumber(roundId: string) {
  return Number(roundId.match(/-r(\d+)/)?.[1] ?? 1);
}

export function usesFixedStations(firstRound: boolean, competitors: number, stations: number, mode: ZoneMode) {
  if (competitors > 0 && competitors <= stations) return true;
  return mode === "fixed" || (mode === "mixed" && !firstRound);
}

/** Groupifier's suggestion for waiting rooms (≈1.7 people per station), and a full station set per group otherwise. */
export function suggestGroups(competitors: number, stations: number, fixedStations: boolean, firstRound: boolean) {
  if (stations <= 0 || competitors <= 0) return 1;
  const groups = fixedStations ? Math.ceil(competitors / stations) : Math.round(competitors / (stations * 1.7) + 0.4);
  // At least two groups in first rounds, so there are people to scramble.
  return Math.max(groups, firstRound && competitors > 1 ? 2 : 1);
}

/** One scrambler per five stations in use (Groupifier). */
export function suggestScramblers(competitors: number, groups: number, stations: number) {
  const inUse = Math.min(Math.ceil(competitors / Math.max(groups, 1)), stations);
  return Math.max(1, Math.floor(1 + (inUse - 1) / 5));
}

/** One runner per eight stations in use (Groupifier). */
export function suggestRunners(competitors: number, groups: number, stations: number) {
  const inUse = Math.min(Math.ceil(competitors / Math.max(groups, 1)), stations);
  return Math.max(1, Math.floor(1 + (inUse - 1) / 8));
}

/** One judge per occupied station. */
/** One judge per station in use, plus the spare judges when a stage sets more judges than stations. */
export function judgesNeeded(groupSize: number, stations: number, judges = stations) {
  return Math.min(groupSize, stations) + Math.max(0, judges - stations);
}

const BLIND_EVENTS = ["333bf", "444bf", "555bf", "333mbf"];

/** Reads a personal best from both WCIF 1.x (`best`) and WCIF 2.x (`value`). */
export function personalBestValue(person: WcifPerson, eventId: string, type: "single" | "average") {
  const personalBest = person.personalBests?.find(best => best.eventId === eventId && best.type === type);
  return personalBest?.value ?? personalBest?.best ?? Number.POSITIVE_INFINITY;
}

/** Average then single, except blind events, where single comes first (Groupifier). */
export function bestAverageAndSingle(person: WcifPerson, eventId: string) {
  const average = personalBestValue(person, eventId, "average");
  const single = personalBestValue(person, eventId, "single");
  return BLIND_EVENTS.includes(eventId) ? [single, average] : [average, single];
}

/** The event whose results tell who can scramble another one (blindfolded and one-handed use the cube). */
export const SCRAMBLE_EVENT: Record<string, string> = { "333bf": "333", "333oh": "333", "333ft": "333", "333mbf": "333", "444bf": "444", "555bf": "555" };

export function seedResult(person: WcifPerson, eventId: string) {
  const [first, second] = bestAverageAndSingle(person, eventId);
  const value = Number.isFinite(first) ? first : second;
  return Number.isFinite(value) ? value : undefined;
}

export function compareBySeed(eventId: string) {
  return (a: WcifPerson, b: WcifPerson) => {
    const [a1, a2] = bestAverageAndSingle(a, eventId);
    const [b1, b2] = bestAverageAndSingle(b, eventId);
    return (a1 - b1) || (a2 - b2) || a.name.localeCompare(b.name);
  };
}

export function findRound(competition: StoredCompetition, roundId: string) {
  for (const event of competition.events ?? []) for (const round of event.rounds ?? []) if (round.id === roundId) return round;
  return undefined;
}

export function sourceOf(round: WcifRound, previousRoundId: string | undefined) {
  if (round.participationRuleset?.participationSource) return round.participationRuleset.participationSource;
  return previousRoundId ? { type: "round" as const, roundId: previousRoundId, resultCondition: undefined } : { type: "registrations" as const };
}

/**
 * People in a round, best first. First rounds (and the second of two dual rounds) use
 * registrations; later rounds use the results already present in the WCIF (people who
 * advanced), or nothing when unknown.
 */
export function roundCompetitors(competition: StoredCompetition, roundId: string): { people: WcifPerson[]; known: boolean } {
  const eventId = roundId.split("-")[0];
  const round = findRound(competition, roundId);
  const accepted = acceptedPeople(competition);
  if (parseRoundNumber(roundId) === 1 || (round && entersFromRegistrations(round))) {
    return { people: accepted.filter(person => person.registration?.eventIds?.includes(eventId)).sort(compareBySeed(eventId)), known: true };
  }
  const results = round?.results ?? [];
  if (!results.length) return { people: [], known: false };
  const byRegistrant = new Map(accepted.map(person => [person.registrantId, person]));
  const previousRanking = new Map([...previousRoundResults(competition, roundId)].map(([personId, item]) => [personId, item.ranking]));
  const people = results.map(result => byRegistrant.get(result.personId)).filter((person): person is WcifPerson => !!person);
  return {
    people: people.sort((a, b) => (previousRanking.get(a.registrantId ?? -1) ?? Number.MAX_SAFE_INTEGER) - (previousRanking.get(b.registrantId ?? -1) ?? Number.MAX_SAFE_INTEGER) || compareBySeed(eventId)(a, b)),
    known: true,
  };
}

/**
 * Later rounds: each person's place and result in the round they advanced from (by registrant id),
 * the order Groupifier uses. The result is the average in average formats, else the single.
 * After dual rounds, people rank by the better of their two results (Regulation 9v).
 */
export function previousRoundResults(competition: StoredCompetition, roundId: string) {
  const result = new Map<number, { ranking: number; value?: number }>();
  const roundNumber = parseRoundNumber(roundId);
  const round = findRound(competition, roundId);
  if (roundNumber <= 1 || !round) return result;
  const eventId = roundId.split("-")[0];
  const source = sourceOf(round, `${eventId}-r${roundNumber - 1}`);
  const sources = source.type === "round" ? [source.roundId] : source.type === "linkedRounds" ? source.roundIds : [];
  const score = (value: number | undefined) => value !== undefined && value > 0 ? value : Number.POSITIVE_INFINITY;
  const best = new Map<number, { ranking: number; average: number; single: number; value?: number }>();
  for (const sourceId of sources) {
    const previous = findRound(competition, sourceId);
    const byAverage = previous?.format === "a" || previous?.format === "m";
    for (const item of previous?.results ?? []) {
      if (!item.ranking) continue;
      const value = byAverage && (item.average ?? 0) > 0 ? item.average : (item.best ?? 0) > 0 ? item.best : undefined;
      const entry = { ranking: item.ranking, average: byAverage ? score(item.average) : Number.POSITIVE_INFINITY, single: score(item.best), ...(value !== undefined ? { value } : {}) };
      const kept = best.get(item.personId);
      if (!kept || entry.average < kept.average || (entry.average === kept.average && entry.single < kept.single)) best.set(item.personId, entry);
    }
  }
  if (sources.length <= 1) {
    for (const [personId, { ranking, value }] of best) result.set(personId, { ranking, ...(value !== undefined ? { value } : {}) });
    return result;
  }
  // Linked rounds: one ranking over everyone's better result; ties share a place.
  const beats = (a: { average: number; single: number }, b: { average: number; single: number }) => a.average < b.average || (a.average === b.average && a.single < b.single);
  const order = [...best].sort(([, a], [, b]) => beats(a, b) ? -1 : beats(b, a) ? 1 : a.ranking - b.ranking);
  order.forEach(([personId, entry], index) => {
    const before = order[index - 1];
    const tied = before && !beats(before[1], entry) && Number.isFinite(entry.single);
    const ranking = tied ? result.get(before[0])!.ranking : index + 1;
    result.set(personId, { ranking, ...(entry.value !== undefined ? { value: entry.value } : {}) });
  });
  return result;
}

/** The round has already been held: the WCIF has results (a time, DNF or DNS) for it. */
export function roundHasResults(competition: StoredCompetition, roundId: string) {
  return (findRound(competition, roundId)?.results ?? []).some(result => (result.best ?? 0) !== 0);
}

/** `roundRank` and `roundResult` of a person in a later round, from `previousRoundResults`. */
export function roundStanding(previous: ReturnType<typeof previousRoundResults>, registrantId: number | null | undefined) {
  const own = registrantId === null || registrantId === undefined ? undefined : previous.get(registrantId);
  return own ? { roundRank: own.ranking, ...(own.value !== undefined ? { roundResult: own.value } : {}) } : {};
}

/** Expected people per round, following Groupifier: advancement conditions applied to the seed order. */
export function expectedCompetitorsByRound(competition: StoredCompetition) {
  const expected = new Map<string, WcifPerson[]>();
  const accepted = acceptedPeople(competition);
  for (const event of competition.events ?? []) {
    (event.rounds ?? []).forEach((round, index) => {
      const known = roundCompetitors(competition, round.id);
      if (index === 0 || known.people.length) {
        expected.set(round.id, known.people);
        return;
      }
      const previous = event.rounds![index - 1];
      const source = sourceOf(round, previous.id);
      const pool = source.type === "linkedRounds"
        ? [...new Set(source.roundIds.flatMap(id => expected.get(id) ?? []))].sort(compareBySeed(event.id))
        : expected.get(source.type === "round" ? source.roundId : previous.id) ?? accepted.filter(person => person.registration?.eventIds?.includes(event.id));
      const condition = source.type !== "registrations" && source.resultCondition
        ? source.resultCondition
        : previous.advancementCondition
          ? { type: previous.advancementCondition.type === "attemptResult" ? "resultAchieved" as const : previous.advancementCondition.type, value: previous.advancementCondition.level, scope: "average" as const }
          : undefined;
      if (!condition) { expected.set(round.id, pool); return; }
      if (condition.type === "ranking") expected.set(round.id, pool.slice(0, condition.value ?? pool.length));
      else if (condition.type === "percent") expected.set(round.id, pool.slice(0, Math.floor(pool.length * (condition.value ?? 100) * 0.01)));
      else expected.set(round.id, pool.filter(person => {
        const best = personalBestValue(person, event.id, condition.scope ?? "average");
        return condition.value === null ? Number.isFinite(best) : best < (condition.value ?? 0);
      }));
    });
  }
  return expected;
}

export function initialRounds(competition: StoredCompetition, stations: number, mode: ZoneMode): RoundConfig[] {
  const expected = expectedCompetitorsByRound(competition);
  return (competition.events ?? []).flatMap(event => (event.rounds ?? []).map((round, index) => {
    const roundNumber = index + 1;
    const competitors = expected.get(round.id)?.length ?? 0;
    const competitorsKnown = roundCompetitors(competition, round.id).known;
    return shapeRound({
      id: round.id,
      eventId: event.id,
      label: round.id,
      roundNumber,
      competitors,
      competitorsKnown,
      groups: 1,
      scramblers: 1,
      runners: 1,
      enabled: roundNumber === 1 || competitorsKnown,
      ...(roundNumber > 1 && entersFromRegistrations(round) ? { fromRegistrations: true } : {}),
    }, stations, mode);
  }));
}

export function shapeRound(round: RoundConfig, stations: number, mode: ZoneMode): RoundConfig {
  const fixed = usesFixedStations(isFirstRound(round), round.competitors, stations, mode);
  const groups = suggestGroups(round.competitors, stations, fixed, isFirstRound(round));
  return { ...round, groups, scramblers: suggestScramblers(round.competitors, groups, stations), runners: suggestRunners(round.competitors, groups, stations) };
}

/** Recomputes the suggested shape of every round, keeping which rounds are enabled. */
export function resuggestRounds(rounds: RoundConfig[], stations: number, mode: ZoneMode): RoundConfig[] {
  return rounds.map(round => shapeRound(round, stations, mode));
}

/**
 * Rounds saved before the WCIF linked them as dual rounds (or after it unlinked them): a second
 * dual round opens like a first round, with the registered people, and gets a suggested shape
 * again unless its staff was set by hand.
 */
export function withRegistrationRounds(rounds: RoundConfig[], competition: StoredCompetition, stations: number, mode: ZoneMode): RoundConfig[] {
  const linked = registrationRoundIds(competition);
  if (!linked.size && !rounds.some(round => round.fromRegistrations)) return rounds;
  const fresh = initialRounds(competition, stations, mode);
  return rounds.map(round => {
    const now = fresh.find(item => item.id === round.id);
    if (!now || linked.has(round.id) === !!round.fromRegistrations) return round;
    const changed: RoundConfig = { ...round, competitors: now.competitors, competitorsKnown: now.competitorsKnown, ...(now.fromRegistrations ? { fromRegistrations: true, enabled: true } : {}) };
    if (!now.fromRegistrations) delete changed.fromRegistrations;
    return round.staffSetByHand ? changed : { ...shapeRound(changed, stations, mode), enabled: changed.enabled };
  });
}
