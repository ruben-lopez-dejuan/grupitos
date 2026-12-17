"use client";

import { useState } from "react";
import { Hint } from "@/components/hint";
import { useEventName, useI18n } from "@/components/i18n";
import type { StoredCompetition } from "@/lib/competition-store";
import { keyOf } from "@/lib/i18n";
import { finishableRounds, finishedRounds, nextMoments, restarted, resultOrigin, withClock, withFinishedRound } from "@/lib/simulation";

/**
 * Moves a simulation forward: the competition clock (rounds over by then show their results) or
 * one round finished by hand. `onChange` stores the new state and opens the rounds now known.
 */
export function SimulationBar({ competition, onChange, onRestart }: {
  competition: StoredCompetition;
  onChange: (next: StoredCompetition, revealed: string[]) => Promise<void>;
  onRestart: (next: StoredCompetition) => Promise<void>;
}) {
  const { t, locale } = useI18n();
  const eventName = useEventName();
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState("");
  const state = competition.simulation;
  if (!state) return null;
  const timeZone = competition.schedule?.venues?.[0]?.timezone;
  const when = (iso: string) => {
    try { return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", ...(timeZone ? { timeZone } : {}) }).format(new Date(iso)); } catch { return iso; }
  };
  const roundLabel = (id: string) => `${eventName(id.split("-")[0])} R${id.split("-r")[1] ?? ""}`;
  const moments = nextMoments(competition);
  const finishable = finishableRounds(competition);
  const done = finishedRounds(competition).size;
  const origin = resultOrigin(competition);

  async function move(next: StoredCompetition) {
    if (next === competition) return;
    const before = finishedRounds(competition);
    const revealed = [...finishedRounds(next)].filter(id => !before.has(id));
    setBusy(true);
    try { await onChange(next, revealed); } finally { setBusy(false); }
  }

  async function restart() {
    if (!window.confirm(t("simulation.restartConfirm"))) return;
    setBusy(true);
    try { await onRestart(restarted(competition)); } finally { setBusy(false); }
  }

  return <section className="simulation-bar" aria-label={t("simulation.title")}>
    <div className="simulation-clock">
      <span className="simulation-tag">{t("simulation.tag")}</span>
      <strong>{state.clock ? when(state.clock) : t("simulation.beforeStart")}</strong>
      <small>{t("simulation.over", { count: done })} · {t(keyOf("simulation.origin", origin))} <Hint align="start" text={t("simulation.hint")} /></small>
    </div>
    <div className="simulation-actions">
      {moments.length > 0 && <button type="button" className="button secondary" disabled={busy} onClick={() => move(withClock(competition, moments[0].end))} title={moments[0].rounds.map(roundLabel).join(", ")}>
        {t("simulation.next", { time: when(moments[0].end) })}
      </button>}
      {moments.length > 1 && <select aria-label={t("simulation.until")} value="" disabled={busy} onChange={event => event.target.value && move(withClock(competition, event.target.value))}>
        <option value="">{t("simulation.until")}</option>
        {moments.map(moment => <option key={moment.end} value={moment.end}>{when(moment.end)} · {moment.rounds.map(roundLabel).join(", ")}</option>)}
      </select>}
      {finishable.length > 0 && <span className="simulation-finish">
        <select aria-label={t("simulation.finishRound")} value={round} disabled={busy} onChange={event => setRound(event.target.value)}>
          <option value="">{t("simulation.finishRound")}</option>
          {finishable.map(id => <option key={id} value={id}>{roundLabel(id)}</option>)}
        </select>
        <button type="button" className="button secondary" disabled={busy || !round || !finishable.includes(round)} onClick={() => move(withFinishedRound(competition, round)).then(() => setRound(""))}>{t("simulation.finish")}</button>
      </span>}
      {!moments.length && !finishable.length && <small>{t("simulation.allOver")}</small>}
      <button type="button" className="change-competition restart" disabled={busy} onClick={restart}>{t("simulation.restart")}</button>
    </div>
  </section>;
}
