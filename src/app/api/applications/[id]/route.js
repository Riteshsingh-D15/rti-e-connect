import { NextResponse } from "next/server";
import {
  addAuditLog,
  addNotification,
  getApplicationById,
  readStore,
  updateApplication,
} from "@/lib/data-store";
import {
  transferApplicationToDepartment,
  updateApplicationStatus,
} from "@/services/applications";
import { requireApiAuth } from "@/lib/api-auth";
import {
  departmentsMatch,
  findOfficerForDepartment,
  isApplicationAssignedToOfficer,
  normalizeDepartmentName,
} from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { userRecord, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const store = await readStore();
    const application = await getApplicationById(id);
    if (!application) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    if (
      userRecord.role === "CITIZEN" &&
      application.citizenId !== userRecord.id
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    if (
      userRecord.role === "GOVERNMENT OFFICER" &&
      !isApplicationAssignedToOfficer(
        application,
        userRecord,
        store.departments
      )
    ) {
      return NextResponse.json(
        { error: "Access denied: RTI belongs to another department/PIO." },
        { status: 403 }
      );
    }

    if (userRecord.role === "CITIZEN") {
      const { internalNotes, ...citizenSafe } = application;
      return NextResponse.json(citizenSafe, {
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    return NextResponse.json(application, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { userRecord, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const store = await readStore();
    const app = await getApplicationById(id);

    if (!app) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    // Citizen self-service actions: clarification reply or withdrawal only
    if (userRecord.role === "CITIZEN") {
      if (app.citizenId !== userRecord.id) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

      if (body.clarificationReply && app.status === "Awaiting Clarification") {
        const replyText = String(body.clarificationReply).trim();
        if (replyText.length < 10) {
          return NextResponse.json(
            { error: "Clarification text must be at least 10 characters." },
            { status: 400 }
          );
        }

        const updated = await updateApplication(id, {
          status: "Under Review",
          clarificationResponse: replyText,
          statusHistory: [
            ...(app.statusHistory || []),
            {
              id: `sh-${Date.now()}`,
              status: "Under Review",
              remarks: `Citizen submitted clarification: ${replyText}`,
              updatedBy: userRecord.name,
              createdAt: new Date().toISOString(),
            },
          ],
        });

        if (app.assignedOfficerId) {
          await addNotification({
            userId: app.assignedOfficerId,
            title: "Citizen Clarification Received",
            message: `Applicant responded to clarification request for ${app.referenceNumber}.`,
            type: "info",
            link: `/officer/applications?id=${app.id}`,
          });
        }

        await addAuditLog({
          userId: userRecord.id,
          userName: userRecord.name,
          action: "SUBMIT_CLARIFICATION",
          entityType: "RTIApplication",
          entityId: id,
          details: `Citizen provided clarification on ${app.referenceNumber}.`,
        });

        const { internalNotes: _ignoredNotes, ...citizenSafe } = updated;
        void _ignoredNotes;
        return NextResponse.json({ success: true, application: citizenSafe });
      }

      if (body.action === "withdraw") {
        if (["Response Sent", "Completed", "Withdrawn"].includes(app.status)) {
          return NextResponse.json(
            { error: "Closed or dispatched applications cannot be withdrawn." },
            { status: 400 }
          );
        }
        const updated = await updateApplicationStatus(
          id,
          "Withdrawn",
          body.remarks || "Application voluntarily withdrawn by citizen applicant.",
          userRecord
        );
        const { internalNotes: _ignoredNotes2, ...citizenSafe } = updated;
        void _ignoredNotes2;
        return NextResponse.json({ success: true, application: citizenSafe });
      }

      return NextResponse.json(
        { error: "Citizens cannot alter official processing fields." },
        { status: 403 }
      );
    }

    // Strict Officer jurisdiction check: officer cannot mutate another officer/dept case
    if (
      userRecord.role === "GOVERNMENT OFFICER" &&
      !isApplicationAssignedToOfficer(app, userRecord, store.departments)
    ) {
      return NextResponse.json(
        {
          error:
            "Access denied: this RTI application is assigned to another department/officer.",
        },
        { status: 403 }
      );
    }

    // AI Verification / Override
    if (body.aiOverride) {
      const { category, department, note } = body.aiOverride;
      const canonicalDept = department
        ? normalizeDepartmentName(department, store.departments) || department
        : app.department;

      const deptChanged = !departmentsMatch(
        canonicalDept,
        app.department,
        store.departments
      );

      let nextOfficerId = app.assignedOfficerId;
      let nextOfficerName = app.assignedOfficerName;
      if (deptChanged) {
        const targetOfficer = findOfficerForDepartment(
          canonicalDept,
          store.users,
          store.applications,
          null,
          store.departments
        );
        nextOfficerId = targetOfficer?.id || null;
        nextOfficerName =
          targetOfficer?.name || `Unassigned (${canonicalDept} PIO)`;
      }

      const updated = await updateApplication(id, {
        category: category || app.category,
        department: canonicalDept,
        assignedOfficerId: nextOfficerId,
        assignedOfficerName: nextOfficerName,
        aiAnalysis: {
          ...(app.aiAnalysis || {}),
          predictedCategory: category || app.aiAnalysis?.predictedCategory,
          recommendedDepartment:
            canonicalDept || app.aiAnalysis?.recommendedDepartment,
          isOverridden: true,
          verifiedBy: userRecord.name,
          verifiedAt: new Date().toISOString(),
        },
        statusHistory: [
          ...(app.statusHistory || []),
          {
            id: `sh-${Date.now()}`,
            status: app.status,
            remarks:
              note ||
              `Verified/updated routing (${category || app.category} / ${canonicalDept} -> PIO: ${nextOfficerName}).`,
            updatedBy: userRecord.name,
            createdAt: new Date().toISOString(),
          },
        ],
      });

      if (deptChanged && nextOfficerId && nextOfficerId !== userRecord.id) {
        await addNotification({
          userId: nextOfficerId,
          title: "RTI Re-Routed to Your Department",
          message: `${app.referenceNumber} was routed to ${canonicalDept} and assigned to your desk.`,
          type: "info",
          link: `/officer/applications?id=${app.id}`,
        });
      }

      await addAuditLog({
        userId: userRecord.id,
        userName: userRecord.name,
        action: "VERIFY_AI_CLASSIFICATION",
        entityType: "RTIApplication",
        entityId: id,
        details: `Verified/updated routing for ${app.referenceNumber} -> ${canonicalDept} (${nextOfficerName}).`,
      });

      return NextResponse.json({
        success: true,
        application: updated,
        transferredOut:
          userRecord.role === "GOVERNMENT OFFICER" &&
          !isApplicationAssignedToOfficer(
            updated,
            userRecord,
            store.departments
          ),
      });
    }

    if (body.status) {
      const updated = await updateApplicationStatus(
        id,
        body.status,
        body.remarks,
        userRecord
      );
      return NextResponse.json({ success: true, application: updated });
    }

    if (body.internalNotes !== undefined) {
      const updated = await updateApplication(id, {
        internalNotes: body.internalNotes,
      });
      await addAuditLog({
        userId: userRecord.id,
        userName: userRecord.name,
        action: "UPDATE_INTERNAL_NOTES",
        entityType: "RTIApplication",
        entityId: id,
        details: `Updated confidential officer notes on ${app.referenceNumber}.`,
      });
      return NextResponse.json({ success: true, application: updated });
    }

    // Section 6(3) transfer MUST reassign officer strictly within target department
    if (body.department) {
      const { updated, targetDepartment, targetOfficer } =
        await transferApplicationToDepartment(app, body.department, userRecord);

      await addAuditLog({
        userId: userRecord.id,
        userName: userRecord.name,
        action: "TRANSFER_SECTION_6_3",
        entityType: "RTIApplication",
        entityId: id,
        details: `Transferred ${app.referenceNumber} to ${targetDepartment} -> Reassigned to ${
          targetOfficer?.name || "Department PIO"
        }.`,
      });

      await addNotification({
        userId: app.citizenId,
        title: "RTI Transferred Under Section 6(3)",
        message: `Your application ${app.referenceNumber} has been transferred to ${targetDepartment} (${
          targetOfficer?.name || "Designated PIO"
        }).`,
        type: "info",
        link: `/citizen/track?ref=${app.referenceNumber}`,
      });

      return NextResponse.json({
        success: true,
        application: updated,
        transferredOut:
          userRecord.role === "GOVERNMENT OFFICER" &&
          !isApplicationAssignedToOfficer(
            updated,
            userRecord,
            store.departments
          ),
      });
    }

    // Admin officer assignment must match the application's department!
    if (body.assignedOfficerId && userRecord.role === "ADMINISTRATOR") {
      const candidateOfficer = (store.users || []).find(
        (u) =>
          u.id === body.assignedOfficerId &&
          u.role === "GOVERNMENT OFFICER" &&
          u.isActive !== false
      );

      if (!candidateOfficer) {
        return NextResponse.json(
          { error: "Selected PIO officer not found or inactive." },
          { status: 404 }
        );
      }

      if (
        !departmentsMatch(
          candidateOfficer.department,
          app.department,
          store.departments
        )
      ) {
        return NextResponse.json(
          {
            error: `Cross-department assignment blocked: ${candidateOfficer.name} belongs to "${candidateOfficer.department}", whereas this RTI belongs strictly to "${app.department}".`,
          },
          { status: 400 }
        );
      }

      const updated = await updateApplication(id, {
        assignedOfficerId: candidateOfficer.id,
        assignedOfficerName: candidateOfficer.name,
        status: app.status === "Submitted" ? "Officer Assigned" : app.status,
      });

      await addAuditLog({
        userId: userRecord.id,
        userName: userRecord.name,
        action: "REASSIGN_OFFICER",
        entityType: "RTIApplication",
        entityId: id,
        details: `Reassigned ${app.referenceNumber} within ${app.department} to ${candidateOfficer.name}.`,
      });

      return NextResponse.json({ success: true, application: updated });
    }

    return NextResponse.json(
      { error: "No supported update fields supplied." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Update application error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
