"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Hint } from "@/components/hint";
import { useI18n } from "@/components/i18n";
import { deleteCompetition, getSimulations, saveCompetition, type StoredCompetition } from "@/lib/competition-store";
import { draftStorageKey } from "@/lib/draft";
import { createSimulation, finishedRounds } from "@/lib/simulation";
import { readSession } from "@/lib/wcif-session";

/**
 * Simulations saved in this browser, and new ones: from any competition's public WCIF at the WCA,
 * or from a WCIF file (a private one, or one exported by the app with its settings).
 */
export function SimulationList() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [simulations, setSimulations] = useState<StoredCompetition[]>([]);
  const [competitionId, setCompetitionId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { getSimulations().then(setSimulations).catch(() => undefined); }, []);

  async function start(source: StoredCompetition, settings?: unknown) {
    const simulation = createSimulation(source);
    await saveCompetition(simulation);
    // Settings exported with the file come along; its groups belong to the real competition.
    if (settings) try { localStorage.setItem(draftStorageKey(simulation.id), JSON.stringify({ version: 3, settings, assignments: [] })); } catch { /* storage blocked */ }
    router.push(`/simulation/${simulation.id}`);
  }

  async function fromWca() {
    const id = competitionId.trim();
    if (!/^[A-Za-z0-9]+$/.test(id)) return setMessage(t("simulations.invalidId"));
    setBusy(true);
    setMessage(undefined);
    try {
      const response = await fetch(`https://www.worldcubeassociation.org/api/v0/competitions/${id}/wcif/public`);
      if (!response.ok) return setMessage(response.status === 404 ? t("simulations.notFound") : t("simulations.failed"));
      await start(await response.json() as StoredCompetition);
    } catch {
      setMessage(t("simulations.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function fromFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMessage(undefined);
    try {
      const read = readSession(await file.text());
      if (!read.ok) return setMessage(t(read.reason === "not-json" ? "resume.notJson" : "resume.notWcif"));
      await start(read.competition, read.draft?.settings);
    } catch {
      setMessage(t("simulations.failed"));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove(simulation: StoredCompetition) {
    if (!window.confirm(t("simulations.deleteConfirm", { name: simulation.name }))) return;
    await deleteCompetition(simulation.id);
    try { localStorage.removeItem(draftStorageKey(simulation.id)); } catch { /* storage blocked */ }
    setSimulations(current => current.filter(item => item.id !== simulation.id));
  }

  const created = (iso: string) => { try { return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)); } catch { return iso; } };

  return <section className="simulations" aria-labelledby="simulations-title">
    <div className="simulations-head">
      <h2 id="simulations-title">{t("simulations.title")} <Hint align="start" text={t("simulations.hint")} /></h2>
      <div className="simulations-new">
        <input value={competitionId} onChange={event => setCompetitionId(event.target.value)} onKeyDown={event => { if (event.key === "Enter") fromWca(); }} placeholder={t("simulations.idPlaceholder")} aria-label={t("simulations.idLabel")} disabled={busy} />
        <button type="button" className="button secondary" disabled={busy || !competitionId.trim()} onClick={fromWca}>{busy ? t("simulations.creating") : t("simulations.fromWca")}</button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={event => fromFile(event.target.files?.[0])} />
        <button type="button" className="button secondary" disabled={busy} onClick={() => input.current?.click()}>{t("simulations.fromFile")}</button>
      </div>
    </div>
    {message && <p className="form-error" role="status">{message}</p>}
    {simulations.length > 0
      ? <div className="competition-table simulation-table">{simulations.map(simulation => <article className="competition-row" key={simulation.id}>
        <div><strong>{simulation.simulation?.source.name ?? simulation.name}</strong><small>{t("simulations.created", { date: created(simulation.simulation!.createdAt) })}</small></div>
        <span>{t("simulation.over", { count: finishedRounds(simulation).size })}</span>
        <button type="button" className="plain simulation-delete" onClick={() => remove(simulation)}>{t("simulations.delete")}</button>
        <button type="button" className="button row-button" onClick={() => router.push(`/simulation/${simulation.id}`)}>{t("competitions.open")}<span>→</span></button>
      </article>)}</div>
      : <p className="simulations-empty">{t("simulations.none")}</p>}
  </section>;
}
