import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { GroupWorkspace } from "@/components/group-workspace";
import { isSimulationId } from "@/lib/simulation";

/**
 * A simulation saved in this browser (lib/simulation.ts): the usual workspace, offline. It never
 * reads from or writes to the WCA, so, like the demo, it needs no session.
 */
export default async function SimulationPage({ params }: PageProps<"/simulation/[simulationId]">) {
  const session = await getServerSession(authOptions);
  const { simulationId } = await params;
  if (!isSimulationId(simulationId)) notFound();
  return <GroupWorkspace competitionId={simulationId} userName={session?.user?.name ?? "Grupitos"} offline simulation />;
}
