import { NextResponse } from "next/server";
import { recommendDepartment } from "@/services/ai/department";
import { requireApiAuth } from "@/lib/api-auth";
import { readStore } from "@/lib/data-store";
import { findOfficerForDepartment } from "@/lib/routing-rules";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const payload = await request.json();
    const { text = "", subject = "", category = "" } = payload;
    const store = await readStore();

    const result = recommendDepartment(
      text,
      category,
      store.departments,
      subject
    );

    const assignedOfficer = findOfficerForDepartment(
      result.department,
      store.users,
      store.applications,
      null,
      store.departments
    );

    return NextResponse.json(
      {
        ...result,
        assignedOfficer: assignedOfficer
          ? {
              id: assignedOfficer.id,
              name: assignedOfficer.name,
              designation: assignedOfficer.designation,
              department: assignedOfficer.department,
            }
          : result.defaultOfficer || null,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Department recommendation failed" },
      { status: 500 }
    );
  }
}
