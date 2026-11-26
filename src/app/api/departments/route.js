import { NextResponse } from "next/server";
import {
  addAuditLog,
  addDepartment,
  deleteDepartment,
  readStore,
  updateDepartment,
} from "@/lib/data-store";
import { requireApiAuth } from "@/lib/api-auth";
import { departmentsMatch } from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

function parseKeywordsInput(rawKeywords) {
  if (Array.isArray(rawKeywords)) {
    return Array.from(
      new Set(rawKeywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean))
    );
  }
  if (typeof rawKeywords === "string") {
    return Array.from(
      new Set(
        rawKeywords
          .split(",")
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean)
      )
    );
  }
  return [];
}

export async function GET() {
  try {
    const store = await readStore();
    const departments = store.departments || [];
    const applications = store.applications || [];
    const officers = (store.users || []).filter(
      (u) => u.role === "GOVERNMENT OFFICER" && u.isActive !== false
    );

    const deptsWithStats = departments.map((dept) => {
      const deptApps = applications.filter((a) =>
        departmentsMatch(a.department, dept.name, departments)
      );
      const deptOfficers = officers
        .filter((o) => departmentsMatch(o.department, dept.name, departments))
        .map((o) => ({
          id: o.id,
          name: o.name,
          email: o.email,
          designation: o.designation || "Public Information Officer",
          employeeId: o.employeeId || "",
        }));

      return {
        ...dept,
        keywords: Array.isArray(dept.keywords) ? dept.keywords : [],
        assignedOfficers: deptOfficers,
        primaryOfficer: deptOfficers[0] || null,
        totalApplications: deptApps.length,
        pending: deptApps.filter(
          (a) => !["Response Sent", "Completed", "Withdrawn"].includes(a.status)
        ).length,
        resolved: deptApps.filter((a) =>
          ["Response Sent", "Completed"].includes(a.status)
        ).length,
      };
    });

    return NextResponse.json(deptsWithStats, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { userRecord, errorResponse } = await requireApiAuth(["ADMINISTRATOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { name, code, contactEmail, keywords, isStateLevel = true } = body;

    if (!name?.trim() || !code?.trim()) {
      return NextResponse.json(
        { error: "Department name and code are required." },
        { status: 400 }
      );
    }

    const store = await readStore();
    const existing = store.departments || [];
    if (
      existing.some(
        (d) =>
          d.name.toLowerCase() === name.trim().toLowerCase() ||
          d.code.toLowerCase() === code.trim().toLowerCase()
      )
    ) {
      return NextResponse.json(
        { error: "A department with this name or code already exists." },
        { status: 409 }
      );
    }

    const cleanCode = code.trim().toUpperCase();
    const parsedKeywords = parseKeywordsInput(keywords);
    const dept = {
      id: `dept-${Date.now()}`,
      name: name.trim(),
      code: cleanCode,
      isStateLevel: Boolean(isStateLevel),
      contactEmail:
        contactEmail?.trim() || `pio.${cleanCode.toLowerCase()}@gov.in`,
      keywords:
        parsedKeywords.length > 0
          ? parsedKeywords
          : [name.trim().toLowerCase(), cleanCode.toLowerCase()],
    };

    await addDepartment(dept);

    await addAuditLog({
      userId: userRecord.id,
      userName: userRecord.name,
      action: "CREATE_DEPARTMENT",
      entityType: "Department",
      entityId: dept.id,
      details: `Registered department ${dept.name} (${dept.code}) with routing keywords [${dept.keywords.join(", ")}].`,
    });

    return NextResponse.json(
      {
        success: true,
        department: {
          ...dept,
          assignedOfficers: [],
          primaryOfficer: null,
          totalApplications: 0,
          pending: 0,
          resolved: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { userRecord, errorResponse } = await requireApiAuth(["ADMINISTRATOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { id, keywords, contactEmail, description } = body;
    if (!id) {
      return NextResponse.json(
        { error: "Department id is required" },
        { status: 400 }
      );
    }

    const updates = {};
    if (keywords !== undefined) {
      updates.keywords = parseKeywordsInput(keywords);
    }
    if (contactEmail !== undefined) {
      updates.contactEmail = String(contactEmail).trim();
    }
    if (description !== undefined) {
      updates.description = String(description).trim();
    }

    const updated = await updateDepartment(id, updates);
    if (!updated) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    await addAuditLog({
      userId: userRecord.id,
      userName: userRecord.name,
      action: "UPDATE_DEPARTMENT_ROUTING",
      entityType: "Department",
      entityId: id,
      details: `Updated keyword triggers for ${updated.name}.`,
    });

    return NextResponse.json({ success: true, department: updated });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  const { userRecord, errorResponse } = await requireApiAuth(["ADMINISTRATOR"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Department id is required" },
        { status: 400 }
      );
    }

    const removed = await deleteDepartment(id);
    if (!removed) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    await addAuditLog({
      userId: userRecord.id,
      userName: userRecord.name,
      action: "DELETE_DEPARTMENT",
      entityType: "Department",
      entityId: id,
      details: `Removed department ${id} from registry.`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
