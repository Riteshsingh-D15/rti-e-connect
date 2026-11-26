import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { getUserById } from "@/lib/data-store";

export async function requireApiAuth(allowedRoles = null) {
  const session = await getAuthSession();

  if (!session?.user) {
    return {
      session: null,
      userRecord: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  // Always resolve fresh stored user record so department transfers/suspensions apply immediately
  const storedUser = await getUserById(session.user.id).catch(() => null);
  if (storedUser && storedUser.isActive === false) {
    return {
      session: null,
      userRecord: null,
      errorResponse: NextResponse.json(
        { error: "Account access has been suspended by Administrator." },
        { status: 403 }
      ),
    };
  }

  const effectiveRole = storedUser?.role || session.user.role;
  const effectiveUser = {
    ...session.user,
    role: effectiveRole,
    department: storedUser?.department ?? session.user.department ?? "",
    designation: storedUser?.designation ?? session.user.designation ?? "",
    isActive: storedUser ? storedUser.isActive !== false : true,
  };

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(effectiveRole)
  ) {
    return {
      session: null,
      userRecord: null,
      errorResponse: NextResponse.json(
        {
          error: `Access denied. Required role: ${allowedRoles.join(" or ")}.`,
        },
        { status: 403 }
      ),
    };
  }

  return {
    session: { ...session, user: effectiveUser },
    userRecord: effectiveUser,
    errorResponse: null,
  };
}
