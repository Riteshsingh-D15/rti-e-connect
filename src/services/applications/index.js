import {
  addApplication as storeAddApp,
  updateApplication as storeUpdateApp,
  getApplicationById,
  getApplicationByReference,
  readStore,
  addAuditLog,
  addNotification,
  getSystemConfig,
} from "../../lib/data-store.js";
import { categorizeRTI } from "../ai/categorize.js";
import {
  analyzeKeywordRouting,
  findOfficerForDepartment,
  getDepartmentCode,
  normalizeDepartmentName,
} from "../../lib/routing-rules.js";

/**
 * Generates an official RTI Reference Number adhering to government formatting standards.
 * Example: RTI-2026-PWD-4821
 */
export function generateReferenceNumber(deptCode = "GEN") {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `RTI-${year}-${deptCode.toUpperCase()}-${random}`;
}

/**
 * Submits an RTI Application with strict keyword-to-department & single-officer routing:
 * e.g. "road" -> Public Works Department (PWD) -> exclusive PWD PIO only.
 */
export async function submitRTIApplication(data, citizenUser) {
  const store = await readStore();
  const dynamicDepartments = store.departments || [];
  const allUsers = store.users || [];
  const allApplications = store.applications || [];
  const sysConfig = await getSystemConfig();

  // 1. Run deterministic keyword router + AI categorizer
  const routing = analyzeKeywordRouting({
    subject: data.subject,
    question: `${data.question || ""} ${data.shortDetails || ""}`.trim(),
    requestedDepartment: data.department,
    dynamicDepartments,
  });

  const aiResult = await categorizeRTI(
    data.subject,
    `${data.question || ""} ${data.shortDetails || ""}`.trim(),
    dynamicDepartments
  );

  // 2. Strict target department selection: matched words ALWAYS lock department
  const targetDept =
    routing.matchedBy === "keyword"
      ? routing.department
      : normalizeDepartmentName(data.department, dynamicDepartments) ||
        routing.department;

  const deptCode = getDepartmentCode(targetDept, dynamicDepartments);

  // 3. Assign exclusively to an active PIO belonging ONLY to targetDept
  const assignedOfficer = findOfficerForDepartment(
    targetDept,
    allUsers,
    allApplications,
    null,
    dynamicDepartments
  );

  const assignedOfficerId = assignedOfficer?.id || null;
  const assignedOfficerName =
    assignedOfficer?.name || "Unassigned (Pending Dept PIO)";

  let referenceNumber = data.referenceNumber?.trim();
  if (referenceNumber) {
    const existingWithRef = await getApplicationByReference(referenceNumber);
    if (existingWithRef) {
      referenceNumber = generateReferenceNumber(deptCode);
    }
  } else {
    referenceNumber = generateReferenceNumber(deptCode);
  }

  // 4. Compute statutory response deadline (30 days or 48h Life & Liberty)
  const filingDate = new Date();
  const deadlineDate = new Date(filingDate);
  const isLifeOrLiberty = Boolean(data.isLifeOrLiberty);
  if (isLifeOrLiberty) {
    const hours = Number(sysConfig?.lifeLibertyDeadlineHours) || 48;
    deadlineDate.setHours(filingDate.getHours() + hours);
  } else {
    const days = Number(sysConfig?.statutoryDeadlineDays) || 30;
    deadlineDate.setDate(filingDate.getDate() + days);
  }

  const routingRemark =
    routing.matchedKeywords.length > 0
      ? `Matched keyword(s) [${routing.matchedKeywords.join(
          ", "
        )}] -> Strictly routed to ${targetDept} (${deptCode}) and assigned exclusively to ${assignedOfficerName}.`
      : `Routed to ${targetDept} (${deptCode}) -> Assigned exclusively to ${assignedOfficerName}.`;

  // 5. Build application record
  const newApp = {
    id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    referenceNumber,
    citizenId: citizenUser.id || "user-citizen-1",
    citizenName: citizenUser.name || data.fullName,
    citizenFatherName: data.fatherName || "",
    citizenEmail: citizenUser.email || data.email,
    citizenMobile: data.mobileNumber || "9876543210",
    citizenAddress: data.address || "",
    citizenState: data.state || "",
    citizenDistrict: data.district || "",
    citizenPinCode: data.pinCode || "",
    applicationDate: data.applicationDate || filingDate.toISOString().slice(0, 10),
    shortDetails: data.shortDetails || "",
    subject: data.subject,
    question: data.question,
    category: routing.category || aiResult.category,
    department: targetDept,
    governmentType: data.governmentType || "State Government",
    publicAuthority: data.publicAuthority || `${targetDept} Head Office`,
    preferredLanguage: data.preferredLanguage || "English",
    isLifeOrLiberty,
    isBplExempt: Boolean(data.isBplExempt),
    feeAmount: data.isBplExempt ? 0 : Number(sysConfig?.defaultFeeAmount ?? 10),
    status: "Submitted",
    filingDate: filingDate.toISOString(),
    deadlineDate: deadlineDate.toISOString(),
    internalNotes: isLifeOrLiberty
      ? `URGENT: 48-hour Life or Liberty Proviso (${targetDept}). Restricted exclusively to ${assignedOfficerName}.`
      : `Exclusive jurisdiction: ${targetDept}. Assigned strictly to ${assignedOfficerName}.`,
    assignedOfficerId,
    assignedOfficerName,
    feePaid: true,
    createdAt: filingDate.toISOString(),
    updatedAt: filingDate.toISOString(),
    documents: data.documents || [],
    aiAnalysis: {
      predictedCategory: routing.category || aiResult.category,
      confidence: routing.confidence || aiResult.confidence,
      recommendedDepartment: targetDept,
      summary: aiResult.summary,
      keywords: aiResult.keywords,
      matchedKeywords: routing.matchedKeywords,
      routingBasis: routing.matchedBy,
      reasoning: routing.reasoning || aiResult.reason,
      provider: aiResult.provider,
      isSimulated: aiResult.isSimulated,
      isOverridden: false,
      createdAt: filingDate.toISOString(),
    },
    statusHistory: [
      {
        id: `sh-${Date.now()}-1`,
        status: "Submitted",
        remarks:
          "RTI application filed successfully through online portal with statutory fee verification.",
        updatedBy: citizenUser.name || "Citizen",
        createdAt: filingDate.toISOString(),
      },
      {
        id: `sh-${Date.now()}-2`,
        status: "AI Analysis",
        remarks: routingRemark,
        updatedBy: "Word-Routing Engine",
        createdAt: new Date(Date.now() + 100).toISOString(),
      },
      {
        id: `sh-${Date.now()}-3`,
        status: "Officer Assigned",
        remarks: assignedOfficer
          ? `Assigned exclusively to ${assignedOfficer.name} (${targetDept}). No cross-department assignment allowed.`
          : `Queued strictly for ${targetDept} (awaiting PIO appointment in this department).`,
        updatedBy: "Nodal Routing Desk",
        createdAt: new Date(Date.now() + 200).toISOString(),
      },
    ],
  };

  await storeAddApp(newApp);

  await addAuditLog({
    userId: citizenUser.id || "user-citizen-1",
    userName: citizenUser.name || "Citizen",
    action: "SUBMIT_RTI",
    entityType: "RTIApplication",
    entityId: newApp.id,
    details: `Filed RTI ${referenceNumber} -> ${targetDept} -> Officer: ${assignedOfficerName}.`,
    ipAddress: "127.0.0.1",
  });

  await addNotification({
    userId: newApp.citizenId,
    title: "RTI Application Filed Successfully",
    message: `Reference ${referenceNumber} registered and routed exclusively to ${targetDept} (${assignedOfficerName}).`,
    type: "success",
    link: `/citizen/track?ref=${referenceNumber}`,
  });

  // Notify ONLY the assigned officer in the target department
  if (assignedOfficer?.id) {
    await addNotification({
      userId: assignedOfficer.id,
      title: `New ${deptCode} RTI Assigned`,
      message: `${referenceNumber}: "${data.subject.slice(0, 60)}" matched ${
        routing.matchedKeywords.length
          ? `words [${routing.matchedKeywords.slice(0, 3).join(", ")}]`
          : targetDept
      }.`,
      type: isLifeOrLiberty ? "warning" : "info",
      link: `/officer/applications?id=${newApp.id}`,
    });
  }

  return newApp;
}

/**
 * Transfers an RTI application strictly to another department AND assigns
 * exclusively that target department's designated officer.
 */
export async function transferApplicationToDepartment(
  app,
  targetDepartmentRaw,
  actorUser,
  remarksOverride = null
) {
  const store = await readStore();
  const dynamicDepartments = store.departments || [];
  const canonicalTarget =
    normalizeDepartmentName(targetDepartmentRaw, dynamicDepartments) ||
    targetDepartmentRaw;

  const targetOfficer = findOfficerForDepartment(
    canonicalTarget,
    store.users || [],
    store.applications || [],
    null,
    dynamicDepartments
  );

  const historyRemark =
    remarksOverride ||
    `Transferred to ${canonicalTarget} under Section 6(3) of RTI Act, 2005 -> Reassigned exclusively to ${
      targetOfficer?.name || "Department PIO Desk"
    }.`;

  const updated = await storeUpdateApp(app.id, {
    department: canonicalTarget,
    assignedOfficerId: targetOfficer?.id || null,
    assignedOfficerName:
      targetOfficer?.name || `Unassigned (${canonicalTarget} PIO)`,
    status: "Transferred",
    statusHistory: [
      ...(app.statusHistory || []),
      {
        id: `sh-${Date.now()}`,
        status: "Transferred",
        remarks: historyRemark,
        updatedBy: actorUser.name,
        createdAt: new Date().toISOString(),
      },
    ],
  });

  if (targetOfficer?.id) {
    await addNotification({
      userId: targetOfficer.id,
      title: "Section 6(3) Transfer Assigned to Your Dept",
      message: `${app.referenceNumber} has been transferred to ${canonicalTarget} and assigned to your desk.`,
      type: "info",
      link: `/officer/applications?id=${app.id}`,
    });
  }

  return { updated, targetDepartment: canonicalTarget, targetOfficer };
}

/**
 * Updates application status, adds status history entry, and notifies citizen.
 */
export async function updateApplicationStatus(
  id,
  newStatus,
  remarks,
  officerUser
) {
  const app = await getApplicationById(id);
  if (!app) throw new Error("Application not found");

  const newHistoryEntry = {
    id: `sh-${Date.now()}`,
    status: newStatus,
    remarks: remarks || `Status transitioned to ${newStatus}.`,
    updatedBy: officerUser.name || "Government Officer",
    createdAt: new Date().toISOString(),
  };

  const updated = await storeUpdateApp(id, {
    status: newStatus,
    statusHistory: [...(app.statusHistory || []), newHistoryEntry],
  });

  await addAuditLog({
    userId: officerUser.id,
    userName: officerUser.name,
    action: "UPDATE_STATUS",
    entityType: "RTIApplication",
    entityId: id,
    details: `Status updated to ${newStatus}. Remarks: ${remarks || "None"}`,
  });

  await addNotification({
    userId: app.citizenId,
    title: `RTI Status Updated: ${newStatus}`,
    message: `Your application ${app.referenceNumber} is now marked as '${newStatus}'. Remarks: ${
      remarks || "Under official processing."
    }`,
    type: newStatus === "Response Sent" ? "success" : "info",
    link: `/citizen/track?ref=${app.referenceNumber}`,
  });

  return updated;
}
