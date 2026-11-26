import { RoleShell } from "@/components/layout/role-shell";
import { OfficerDashboardLive } from "@/components/officer/officer-dashboard-live";
import { getAuthSession } from "@/lib/auth";
import { getAnalyticsSummary, readStore } from "@/lib/data-store";
import { filterApplicationsForUser } from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

export default async function OfficerDashboardPage() {
  const session = await getAuthSession();
  const store = await readStore();
  const storedUser = (store.users || []).find(
    (u) => u.id === session?.user?.id
  );
  const officerUser = {
    id: session?.user?.id || "",
    name: storedUser?.name || session?.user?.name || "PIO Officer",
    role: storedUser?.role || session?.user?.role || "GOVERNMENT OFFICER",
    department: storedUser?.department || session?.user?.department || "",
    designation:
      storedUser?.designation ||
      session?.user?.designation ||
      "Public Information Officer",
    employeeId: storedUser?.employeeId || "",
    isActive: storedUser ? storedUser.isActive !== false : true,
  };

  const applications = filterApplicationsForUser(
    store.applications || [],
    officerUser,
    store.departments
  );
  const allowedAppIds = new Set(applications.map((a) => a.id));
  const appeals = (store.appeals || []).filter((ap) =>
    allowedAppIds.has(ap.applicationId)
  );
  const summary = await getAnalyticsSummary(applications, appeals);

  return (
    <RoleShell
      title="Public Information Officer Workbench"
      subtitle={`Signed in as ${officerUser.name} · ${
        officerUser.department || "Unassigned Department"
      } · Exclusive Jurisdiction`}
      userRole="GOVERNMENT OFFICER"
    >
      <OfficerDashboardLive
        initialApplications={applications}
        initialAppeals={appeals}
        initialSummary={summary}
        officerProfile={officerUser}
      />
    </RoleShell>
  );
}
