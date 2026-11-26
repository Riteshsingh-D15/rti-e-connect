import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import {
  addAuditLog,
  addNotification,
  getAnalyticsSummary,
  getApplicationById,
  readStore,
  updateApplication,
} from "@/lib/data-store";
import { analyzeAdminIntelligence } from "@/services/ai/admin-intelligence";
import { transferApplicationToDepartment } from "@/services/applications";
import { departmentsMatch } from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireApiAuth(["ADMINISTRATOR"]);
  if (errorResponse) return errorResponse;

  try {
    const [store, summary] = await Promise.all([readStore(), getAnalyticsSummary()]);
    const insights = analyzeAdminIntelligence({ store, summary });
    return NextResponse.json(insights, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to compute admin AI intelligence." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { userRecord, errorResponse } = await requireApiAuth(["ADMINISTRATOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const adminUser = userRecord;

    if (body.action === "apply_rebalance") {
      const reassignments = Array.isArray(body.reassignments)
        ? body.reassignments
        : [];
      if (reassignments.length === 0) {
        return NextResponse.json(
          { error: "No workload reassignments provided." },
          { status: 400 }
        );
      }

      const store = await readStore();
      const applied = [];
      for (const item of reassignments) {
        if (!item.appId || !item.toOfficerId) continue;
        const app = await getApplicationById(item.appId);
        const targetOfficer = (store.users || []).find(
          (u) =>
            u.id === item.toOfficerId &&
            u.role === "GOVERNMENT OFFICER" &&
            u.isActive !== false
        );
        if (!app || !targetOfficer) continue;

        // Strict same-department protection
        if (
          !departmentsMatch(
            targetOfficer.department,
            app.department,
            store.departments
          )
        ) {
          continue;
        }

        const updated = await updateApplication(item.appId, {
          assignedOfficerId: targetOfficer.id,
          assignedOfficerName: targetOfficer.name,
          status: app.status === "Submitted" ? "Officer Assigned" : app.status,
          statusHistory: [
            ...(app.statusHistory || []),
            {
              id: `sh-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              status: app.status === "Submitted" ? "Officer Assigned" : app.status,
              remarks: `Department Alignment by Admin (${adminUser.name}): Assigned exclusively to ${targetOfficer.name} (${app.department}).`,
              updatedBy: adminUser.name,
              createdAt: new Date().toISOString(),
            },
          ],
        });

        await addAuditLog({
          userId: adminUser.id,
          userName: adminUser.name,
          action: "AI_WORKLOAD_REBALANCE",
          entityType: "RTIApplication",
          entityId: item.appId,
          details: `Aligned ${app.referenceNumber} -> ${targetOfficer.name} (${app.department}).`,
        });

        applied.push(updated);
      }

      return NextResponse.json({
        success: true,
        appliedCount: applied.length,
        applications: applied,
      });
    }

    if (body.action === "apply_transfer") {
      const { appId, department } = body;
      if (!appId || !department) {
        return NextResponse.json(
          { error: "Missing appId or target department." },
          { status: 400 }
        );
      }

      const app = await getApplicationById(appId);
      if (!app) {
        return NextResponse.json(
          { error: "Application not found." },
          { status: 404 }
        );
      }

      const { updated, targetDepartment, targetOfficer } =
        await transferApplicationToDepartment(
          app,
          department,
          adminUser,
          `Keyword Misrouting Correction (Sec 6(3)): Transferred from ${app.department} to ${department} -> Assigned to ${
            targetDepartment ? "designated PIO" : "department"
          }.`
        );

      await addAuditLog({
        userId: adminUser.id,
        userName: adminUser.name,
        action: "AI_TRANSFER_SECTION_6_3",
        entityType: "RTIApplication",
        entityId: appId,
        details: `Section 6(3) transfer of ${app.referenceNumber} from "${app.department}" to "${targetDepartment}" -> PIO: ${
          targetOfficer?.name || "Department Desk"
        }.`,
      });

      if (app.citizenId) {
        await addNotification({
          userId: app.citizenId,
          title: "Department Corrected Under Section 6(3)",
          message: `Your RTI ${app.referenceNumber} was routed to ${targetDepartment} (${
            targetOfficer?.name || "Designated PIO"
          }).`,
          type: "info",
          link: `/citizen/track?ref=${encodeURIComponent(app.referenceNumber)}`,
        });
      }

      return NextResponse.json({ success: true, application: updated });
    }

    return NextResponse.json(
      { error: "Unsupported AI action." },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Admin AI action failed." },
      { status: 500 }
    );
  }
}
