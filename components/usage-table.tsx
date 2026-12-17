import type { Translate } from "@/lib/i18n/types";
import type { UsageRow } from "@/lib/usage";

/** The usage page's table (app/admin/uso). Times in Spain's time zone. */
export function UsageTable({ rows, locale, t }: { rows: UsageRow[]; locale: string; t: Translate }) {
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" });
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const when = (iso?: string) => iso ? dateTime.format(new Date(iso)) : "—";
  const published = rows.filter(row => row.publishes > 0).length;
  return <>
    <p className="usage-summary">{t("usage.summary", { competitions: rows.length, published })}</p>
    <div className="usage-table-wrap">
      <table className="print-table usage-table">
        <thead><tr><th>{t("usage.competition")}</th><th>{t("usage.starts")}</th><th className="number">{t("usage.opens")}</th><th className="number">{t("usage.publishes")}</th><th>{t("usage.first")}</th><th>{t("usage.last")}</th><th>{t("usage.lastPublish")}</th></tr></thead>
        <tbody>{rows.map(row => (
          <tr key={row.id}>
            <td><a href={`https://www.worldcubeassociation.org/competitions/${encodeURIComponent(row.id)}`} target="_blank" rel="noreferrer"><strong>{row.name ?? row.id}</strong></a><small>{row.id}</small></td>
            <td>{row.startDate ? day.format(new Date(`${row.startDate}T00:00:00Z`)) : "—"}</td>
            <td className="number">{row.opens}</td>
            <td className="number">{row.publishes}</td>
            <td>{when(row.first)}</td>
            <td>{when(row.last)}</td>
            <td>{when(row.lastPublish)}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  </>;
}
