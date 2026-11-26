import { NextResponse } from "next/server";
import { getAnalyticsSummary, readStore } from "@/lib/data-store";
import { requireApiAuth } from "@/lib/api-auth";
import { filterApplicationsForUser } from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const { userRecord, errorResponse } = await requireApiAuth([
    "GOVERNMENT OFFICER",
    "ADMINISTRATOR",
  ]);
  if (errorResponse) return errorResponse;

  try {
    const store = await readStore();
    if (userRecord.role === "GOVERNMENT OFFICER") {
      const scopedApps = filterApplicationsForUser(
        store.applications || [],
        userRecord,
        store.departments
      );
      const allowedAppIds = new Set(scopedApps.map((a) => a.id));
      const scopedAppeals = (store.appeals || []).filter((ap) =>
        allowedAppIds.has(ap.applicationId)
      );
      const summary = await getAnalyticsSummary(scopedApps, scopedAppeals);
      return NextResponse.json(summary, {
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    const summary = await getAnalyticsSummary();
    return NextResponse.json(summary, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
