import { NextResponse } from "next/server";
import {
  listApplications,
  getApplicationByReference,
  readStore,
} from "@/lib/data-store";
import { submitRTIApplication } from "@/services/applications";
import {
  rtiSubmissionSchema,
  quickRtiSubmissionSchema,
} from "@/validations/application";
import { requireApiAuth } from "@/lib/api-auth";
import {
  filterApplicationsForUser,
  isApplicationAssignedToOfficer,
} from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { userRecord, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const ref = searchParams.get("ref");
    const isCitizen = userRecord.role === "CITIZEN";
    const isOfficer = userRecord.role === "GOVERNMENT OFFICER";
    const store = await readStore();

    if (ref) {
      const app = await getApplicationByReference(ref);
      if (!app) {
        return NextResponse.json(
          { error: "Application not found with that reference number" },
          { status: 404, headers: { "Cache-Control": "no-store, max-age=0" } }
        );
      }
      if (isCitizen && app.citizenId !== userRecord.id) {
        return NextResponse.json(
          { error: "You are only authorized to inspect your own RTI filings." },
          { status: 403, headers: { "Cache-Control": "no-store, max-age=0" } }
        );
      }
      if (
        isOfficer &&
        !isApplicationAssignedToOfficer(app, userRecord, store.departments)
      ) {
        return NextResponse.json(
          {
            error:
              "Access denied: this RTI application belongs strictly to another department/PIO.",
          },
          { status: 403, headers: { "Cache-Control": "no-store, max-age=0" } }
        );
      }
      if (isCitizen) {
        const { internalNotes, ...citizenView } = app;
        return NextResponse.json(citizenView, {
          headers: { "Cache-Control": "no-store, max-age=0" },
        });
      }
      return NextResponse.json(app, {
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    const citizenId = isCitizen
      ? userRecord.id
      : searchParams.get("citizenId") || undefined;
    const department = searchParams.get("department") || undefined;
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search") || undefined;

    const rawApplications = await listApplications({
      citizenId,
      department,
      status,
      search,
    });

    const scopedApplications = filterApplicationsForUser(
      rawApplications,
      userRecord,
      store.departments
    );

    if (isCitizen) {
      return NextResponse.json(
        scopedApplications.map(({ internalNotes, ...rest }) => rest),
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    return NextResponse.json(scopedApplications, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to retrieve applications" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { userRecord, errorResponse } = await requireApiAuth([
    "CITIZEN",
    "ADMINISTRATOR",
  ]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();

    const fullValidation = rtiSubmissionSchema.safeParse(body);
    const quickValidation = fullValidation.success
      ? fullValidation
      : quickRtiSubmissionSchema.safeParse(body);

    if (!quickValidation.success) {
      const issues =
        quickValidation.error.issues || quickValidation.error.errors || [];
      const errorMsg =
        issues.map((e) => e.message).join(", ") || "Validation failed";
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const enrichedBody = {
      ...body,
      fullName: (body.fullName || "").trim() || userRecord.name || "Citizen Applicant",
      fatherName: (body.fatherName || "").trim(),
      email: (body.email || "").trim() || userRecord.email || "",
      mobileNumber: (body.mobileNumber || "").trim() || "9876543210",
      address: (body.address || "").trim() || "India",
      state: (body.state || "").trim() || "Delhi",
      district: (body.district || "").trim() || "New Delhi",
      pinCode: (body.pinCode || "").trim(),
      publicAuthority: (body.publicAuthority || "").trim(),
      shortDetails: (body.shortDetails || "").trim(),
      applicationDate:
        (body.applicationDate || "").trim() || new Date().toISOString().slice(0, 10),
      preferredLanguage: body.preferredLanguage || "English",
    };

    const newApp = await submitRTIApplication(enrichedBody, {
      id: userRecord.id,
      name: enrichedBody.fullName,
      email: enrichedBody.email,
    });

    return NextResponse.json(
      {
        success: true,
        referenceNumber: newApp.referenceNumber,
        application: newApp,
        message: `RTI submitted and strictly routed to ${newApp.department} (${newApp.assignedOfficerName}).`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Submit application error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
