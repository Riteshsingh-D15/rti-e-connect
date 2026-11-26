import { NextResponse } from "next/server";
import {
  addAuditLog,
  addNotification,
  getApplicationById,
  readStore,
  updateApplication,
} from "@/lib/data-store";
import { requireApiAuth } from "@/lib/api-auth";
import { isApplicationAssignedToOfficer } from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { userRecord, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const appId = searchParams.get("applicationId");

    if (!appId) {
      return NextResponse.json(
        { error: "Provide applicationId to query response" },
        { status: 400 }
      );
    }

    const store = await readStore();
    const app = await getApplicationById(appId);
    if (!app) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    if (
      userRecord.role === "CITIZEN" &&
      app.citizenId !== userRecord.id
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    if (
      userRecord.role === "GOVERNMENT OFFICER" &&
      !isApplicationAssignedToOfficer(app, userRecord, store.departments)
    ) {
      return NextResponse.json(
        { error: "Access denied: RTI belongs to another department/officer." },
        { status: 403 }
      );
    }

    return NextResponse.json(app.officialResponse || null, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { userRecord, errorResponse } = await requireApiAuth([
    "GOVERNMENT OFFICER",
    "ADMINISTRATOR",
  ]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const {
      applicationId,
      subject,
      responseText,
      pointWiseResponse,
      legalProvisions,
      signatureName,
      signatureImage,
      status = "Draft",
    } = body;

    if (!applicationId) {
      return NextResponse.json(
        { error: "applicationId is mandatory" },
        { status: 400 }
      );
    }

    if (!["Draft", "Approved", "Sent"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid response status" },
        { status: 400 }
      );
    }

    const store = await readStore();
    const app = await getApplicationById(applicationId);
    if (!app) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    if (
      userRecord.role === "GOVERNMENT OFFICER" &&
      !isApplicationAssignedToOfficer(app, userRecord, store.departments)
    ) {
      return NextResponse.json(
        {
          error:
            "Access denied: only the designated department PIO assigned to this RTI may respond.",
        },
        { status: 403 }
      );
    }

    const isApproved = status === "Approved" || status === "Sent";
    const isSent = status === "Sent";
    const nowIso = new Date().toISOString();
    const cleanSignerName =
      String(signatureName || "").trim() || userRecord.name || "PIO Officer";
    const safeSigImage =
      typeof signatureImage === "string" &&
      signatureImage.startsWith("data:image/png;base64,") &&
      signatureImage.length < 250000
        ? signatureImage
        : app.officialResponse?.signatureImage || null;
    const signatureId =
      app.officialResponse?.signatureId ||
      `ESIGN-${String(app.referenceNumber || "RTI")
        .replace(/[^A-Z0-9]/gi, "")
        .slice(-8)}-${Date.now().toString(36).toUpperCase()}`;

    const officialResponse = {
      id: app.officialResponse?.id || `resp-${Date.now()}`,
      subject: subject || app.subject,
      responseText: responseText || "",
      pointWiseResponse: pointWiseResponse || "",
      legalProvisions: legalProvisions || "RTI Act 2005 - Section 7(1)",
      status,
      approvedBy: isApproved ? cleanSignerName : null,
      signerDesignation:
        userRecord.designation || "Public Information Officer (PIO)",
      signatureName: cleanSignerName,
      signatureImage: safeSigImage,
      signatureId: isApproved ? signatureId : null,
      signedAt: isApproved ? nowIso : null,
      missingInfoFlag: Boolean(body.missingInfoFlag),
      approvedAt: isApproved
        ? app.officialResponse?.approvedAt || nowIso
        : null,
      sentAt: isSent ? nowIso : null,
      updatedAt: nowIso,
    };

    const newAppStatus = isSent
      ? "Response Sent"
      : isApproved
      ? "Awaiting Approval"
      : "Draft Prepared";

    const newHistoryEntry = {
      id: `sh-${Date.now()}`,
      status: newAppStatus,
      remarks: isSent
        ? "Official response approved and dispatched to applicant."
        : isApproved
        ? "Response reviewed and marked as approved by PIO."
        : "Draft response saved for officer review.",
      updatedBy: userRecord.name,
      createdAt: new Date().toISOString(),
    };

    const updated = await updateApplication(applicationId, {
      status: newAppStatus,
      officialResponse,
      statusHistory: [...(app.statusHistory || []), newHistoryEntry],
    });

    await addAuditLog({
      userId: userRecord.id,
      userName: userRecord.name,
      action: isSent
        ? "DISPATCH_RESPONSE"
        : isApproved
        ? "APPROVE_RESPONSE"
        : "SAVE_DRAFT_RESPONSE",
      entityType: "OfficialResponse",
      entityId: officialResponse.id,
      details: `Official response ${status} for application ${app.referenceNumber}.`,
    });

    if (isApproved) {
      await addNotification({
        userId: app.citizenId,
        title: isSent ? "Official Response Issued" : "RTI Response Approved",
        message: isSent
          ? `The Public Information Officer has issued a formal response for your RTI application ${app.referenceNumber}. You may now view and download the official letter.`
          : `The response for your RTI application ${app.referenceNumber} has been approved and queued for dispatch.`,
        type: "success",
        link: `/citizen/track?ref=${app.referenceNumber}`,
      });
    }

    return NextResponse.json({
      success: true,
      officialResponse,
      application: updated,
    });
  } catch (error) {
    console.error("Save response error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
