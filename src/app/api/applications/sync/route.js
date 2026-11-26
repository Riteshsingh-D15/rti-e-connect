import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import {
  addApplication,
  getApplicationById,
  getApplicationByReference,
  readStore,
} from "@/lib/data-store";
import {
  analyzeKeywordRouting,
  filterApplicationsForUser,
  findOfficerForDepartment,
  normalizeDepartmentName,
} from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { userRecord, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const list = Array.isArray(body?.applications) ? body.applications : [];
    const store = await readStore();
    const synced = [];

    for (const item of list.slice(0, 20)) {
      if (!item?.id || !item?.referenceNumber || !item?.subject) continue;
      const byId = await getApplicationById(item.id);
      const byRef = await getApplicationByReference(item.referenceNumber);
      if (byId || byRef) continue;

      // Enforce canonical keyword routing & strict single-department officer assignment on rehydration
      const routing = analyzeKeywordRouting({
        subject: item.subject,
        question: item.question || "",
        requestedDepartment: item.department,
        dynamicDepartments: store.departments,
      });

      const targetDept =
        routing.matchedBy === "keyword"
          ? routing.department
          : normalizeDepartmentName(item.department, store.departments) ||
            routing.department;

      const officer = findOfficerForDepartment(
        targetDept,
        store.users,
        store.applications,
        item.assignedOfficerId,
        store.departments
      );

      const added = await addApplication({
        ...item,
        department: targetDept,
        assignedOfficerId: officer?.id || null,
        assignedOfficerName:
          officer?.name || "Unassigned (Pending Dept PIO)",
        syncedAt: new Date().toISOString(),
      });
      synced.push(added);
    }

    const visibleSynced = filterApplicationsForUser(
      synced,
      userRecord,
      store.departments
    );

    return NextResponse.json(
      {
        success: true,
        syncedCount: visibleSynced.length,
        applications: visibleSynced,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to sync applications" },
      { status: 500 }
    );
  }
}
