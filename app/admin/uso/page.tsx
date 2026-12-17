import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppMark } from "@/components/app-mark";
import { authOptions } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { UsageTable } from "@/components/usage-table";
import { isUsageAdmin, readUsage, usageEnabled } from "@/lib/usage";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Which competitions have used Grupitos. Only for the app's author (USAGE_ADMIN_WCA_ID); a 404 for anyone else. */
export default async function UsagePage() {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) redirect("/");
  if (!isUsageAdmin(session.user?.wcaId)) notFound();
  const { t, locale } = await getI18n();
  const usage = usageEnabled() ? await readUsage() : undefined;
  const rows = usage && "rows" in usage ? usage.rows : undefined;
  return (
    <main className="dashboard">
      <nav className="dash-nav"><div className="container nav-inner"><Link className="brand" href="/dashboard"><AppMark /> Grupitos</Link></div></nav>
      <section className="container dash-main usage-page">
        <div className="list-head"><div><p className="kicker">{t("usage.kicker")}</p><h1>{t("usage.title")}</h1><p>{t("usage.privacy")}</p></div></div>
        {!usageEnabled() ? <div className="empty"><p>{t("usage.notConfigured")}</p></div>
          : !rows ? <div className="empty"><p>{t("usage.unreachable")}</p>{usage && "error" in usage && <p><code>{usage.error}</code></p>}</div>
          : !rows.length ? <div className="empty"><p>{t("usage.none")}</p></div>
          : <>
            <UsageTable rows={rows} locale={locale} t={t} />
          </>}
      </section>
    </main>
  );
}
