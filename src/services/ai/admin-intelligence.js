import {
  analyzeKeywordRouting,
  departmentsMatch,
} from "../../lib/routing-rules.js";

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "under", "details",
  "provide", "certified", "copy", "copies", "information", "regarding", "section",
  "application", "rti", "act", "2005", "please", "what", "are", "was", "were", "has",
  "have", "had", "all", "any", "department", "public", "office", "total", "year",
]);

function tokenize(text = "") {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  );
}

function jaccard(setA, setB) {
  if (!setA.size || !setB.size) return { score: 0, shared: [] };
  let intersection = 0;
  const shared = [];
  for (const token of setA) {
    if (setB.has(token)) {
      intersection += 1;
      shared.push(token);
    }
  }
  const union = setA.size + setB.size - intersection;
  return { score: union ? intersection / union : 0, shared };
}

/**
 * Computes all Top 5 Admin AI Intelligence metrics & action plans in pure Node.js,
 * strictly enforcing intra-department officer boundaries (no cross-department PIO assignments).
 */
export function analyzeAdminIntelligence({ store, summary }) {
  const applications = Array.isArray(store?.applications) ? store.applications : [];
  const users = Array.isArray(store?.users) ? store.users : [];
  const departments = Array.isArray(store?.departments) ? store.departments : [];
  const auditLogs = Array.isArray(store?.auditLogs) ? store.auditLogs : [];

  const nowMs = summary?.serverNow || Date.now();
  const officers = users.filter(
    (u) => u.role === "GOVERNMENT OFFICER" && u.isActive !== false
  );

  const closedStatuses = new Set([
    "Response Sent",
    "Completed",
    "Withdrawn",
    "Resolved",
    "Rejected with Reason",
  ]);
  const activeApps = applications.filter((a) => !closedStatuses.has(a.status));

  // ------------------------------------------------------------------
  // 1. Strict Intra-Department PIO Workload Balancer
  // ------------------------------------------------------------------
  const loadByOfficer = new Map();
  for (const off of officers) {
    loadByOfficer.set(off.id, {
      officerId: off.id,
      name: off.name,
      department: off.department || "General Administration",
      activeCount: 0,
      urgentCount: 0,
      cases: [],
    });
  }

  for (const app of activeApps) {
    if (app.assignedOfficerId && loadByOfficer.has(app.assignedOfficerId)) {
      const entry = loadByOfficer.get(app.assignedOfficerId);
      entry.activeCount += 1;
      if (app.isLifeOrLiberty) entry.urgentCount += 1;
      entry.cases.push(app);
    }
  }

  const officerStats = Array.from(loadByOfficer.values())
    .map(({ cases, ...rest }) => ({ ...rest, caseCount: cases.length }))
    .sort((a, b) => b.activeCount - a.activeCount);

  const rebalanceRecommendations = [];
  const simCounts = new Map(
    officerStats.map((o) => [o.officerId, o.activeCount])
  );

  // Only recommend officers who match app.department! Never assign cross-department work.
  for (const app of activeApps) {
    const deptOfficers = officers.filter((o) =>
      departmentsMatch(o.department, app.department, departments)
    );
    if (deptOfficers.length === 0) continue;

    const currentAssignedOfficer = officers.find(
      (o) => o.id === app.assignedOfficerId
    );
    const hasCrossDeptAnomaly =
      !currentAssignedOfficer ||
      !departmentsMatch(
        currentAssignedOfficer.department,
        app.department,
        departments
      );

    if (hasCrossDeptAnomaly) {
      const target = [...deptOfficers].sort(
        (a, b) => (simCounts.get(a.id) || 0) - (simCounts.get(b.id) || 0)
      )[0];
      if (target) {
        rebalanceRecommendations.push({
          appId: app.id,
          referenceNumber: app.referenceNumber,
          subject: app.subject,
          department: app.department,
          fromOfficerId: app.assignedOfficerId || "",
          fromOfficerName: app.assignedOfficerName || "Unassigned",
          toOfficerId: target.id,
          toOfficerName: target.name,
          reason: `Cross-department fix: Assigned strictly to ${target.name} (${app.department}).`,
        });
        simCounts.set(target.id, (simCounts.get(target.id) || 0) + 1);
      }
    }
  }

  // Balance only between multiple officers INSIDE the same department
  const deptGroups = new Map();
  for (const off of officers) {
    const key = (off.department || "").toLowerCase();
    if (!deptGroups.has(key)) deptGroups.set(key, []);
    deptGroups.get(key).push(off);
  }

  for (const groupOfficers of deptGroups.values()) {
    if (groupOfficers.length < 2) continue;
    const sorted = [...groupOfficers].sort(
      (a, b) => (simCounts.get(b.id) || 0) - (simCounts.get(a.id) || 0)
    );
    const busiest = sorted[0];
    const lightest = sorted[sorted.length - 1];
    const diff = (simCounts.get(busiest.id) || 0) - (simCounts.get(lightest.id) || 0);
    if (diff >= 2) {
      const movable =
        loadByOfficer.get(busiest.id)?.cases.find((c) => c.status !== "Draft Prepared") ||
        loadByOfficer.get(busiest.id)?.cases[0];
      if (movable && !rebalanceRecommendations.some((r) => r.appId === movable.id)) {
        rebalanceRecommendations.push({
          appId: movable.id,
          referenceNumber: movable.referenceNumber,
          subject: movable.subject,
          department: movable.department,
          fromOfficerId: busiest.id,
          fromOfficerName: busiest.name,
          toOfficerId: lightest.id,
          toOfficerName: lightest.name,
          reason: `Same-dept balance inside ${movable.department}: ${busiest.name} (${simCounts.get(
            busiest.id
          )}) vs. ${lightest.name} (${simCounts.get(lightest.id)}).`,
        });
      }
    }
  }

  // ------------------------------------------------------------------
  // 2. AI SLA Breach & Bottleneck Predictor
  // ------------------------------------------------------------------
  const slaRiskCases = activeApps
    .map((app) => {
      const deadlineMs = app.deadlineDate
        ? new Date(app.deadlineDate).getTime()
        : nowMs + 25 * 24 * 3600 * 1000;
      const hoursRemaining = Math.round((deadlineMs - nowMs) / (1000 * 60 * 60));
      const officerLoad = loadByOfficer.get(app.assignedOfficerId)?.activeCount || 1;

      let riskScore = 25;
      const factors = [];

      if (hoursRemaining <= 0) {
        riskScore = 98;
        factors.push("Statutory SLA already breached");
      } else if (hoursRemaining <= 48) {
        riskScore += 50;
        factors.push(`Only ${hoursRemaining}h remaining until deadline`);
      } else if (hoursRemaining <= 120) {
        riskScore += 32;
        factors.push(`${Math.ceil(hoursRemaining / 24)} days left to deadline`);
      } else if (hoursRemaining <= 240) {
        riskScore += 18;
      }

      if (app.isLifeOrLiberty) {
        riskScore += 18;
        factors.push("48h Life & Liberty statutory proviso");
      }
      if (["Submitted", "Department Identification"].includes(app.status)) {
        riskScore += 12;
        factors.push(`Early stage (${app.status})`);
      }
      if (officerLoad >= 3) {
        riskScore += 10;
        factors.push(`Assigned PIO queue depth: ${officerLoad}`);
      }

      riskScore = Math.min(99, Math.max(12, riskScore));
      const riskLevel =
        riskScore >= 80
          ? "Critical"
          : riskScore >= 55
          ? "High"
          : riskScore >= 35
          ? "Moderate"
          : "Low";

      return {
        appId: app.id,
        referenceNumber: app.referenceNumber,
        subject: app.subject,
        department: app.department,
        status: app.status,
        assignedOfficerName: app.assignedOfficerName || "Unassigned",
        hoursRemaining,
        riskScore,
        riskLevel,
        reason: factors.join(" • ") || "Normal statutory progress",
      };
    })
    .sort((a, b) => b.riskScore - a.riskScore);

  // ------------------------------------------------------------------
  // 3. AI Duplicate & Keyword Misrouting Detector
  // ------------------------------------------------------------------
  const tokenMap = applications.map((app) => ({
    app,
    tokens: tokenize(`${app.subject || ""} ${app.question || ""}`),
  }));

  const duplicateClusters = [];
  const usedInCluster = new Set();

  for (let i = 0; i < tokenMap.length; i++) {
    if (usedInCluster.has(tokenMap[i].app.id)) continue;
    const group = [tokenMap[i].app];
    let clusterKeywords = [];

    for (let j = i + 1; j < tokenMap.length; j++) {
      if (usedInCluster.has(tokenMap[j].app.id)) continue;
      const { score, shared } = jaccard(tokenMap[i].tokens, tokenMap[j].tokens);
      if (score >= 0.32 && shared.length >= 2) {
        group.push(tokenMap[j].app);
        clusterKeywords = Array.from(new Set([...clusterKeywords, ...shared]));
      }
    }

    if (group.length >= 2) {
      group.forEach((g) => usedInCluster.add(g.id));
      duplicateClusters.push({
        clusterId: `dup-${i}`,
        topic: group[0].subject,
        count: group.length,
        sharedKeywords: clusterKeywords.slice(0, 5),
        applications: group.map((g) => ({
          id: g.id,
          referenceNumber: g.referenceNumber,
          subject: g.subject,
          department: g.department,
          status: g.status,
        })),
      });
    }
  }

  const misroutedCases = [];
  for (const app of activeApps) {
    const rec = analyzeKeywordRouting({
      subject: app.subject || "",
      question: app.question || "",
      category: app.category,
      dynamicDepartments: departments,
    });
    if (
      rec.matchedBy === "keyword" &&
      rec.confidence >= 0.78 &&
      rec.department &&
      !departmentsMatch(app.department, rec.department, departments)
    ) {
      misroutedCases.push({
        appId: app.id,
        referenceNumber: app.referenceNumber,
        subject: app.subject,
        currentDepartment: app.department,
        suggestedDepartment: rec.department,
        confidence: Math.round(rec.confidence * 100),
        reason: rec.reasoning,
      });
    }
  }

  // ------------------------------------------------------------------
  // 4. AI Proactive Disclosure Advisor — Section 4(1)(b)
  // ------------------------------------------------------------------
  const deptGrouping = new Map();
  for (const app of applications) {
    const dept = app.department || "General Administration";
    if (!deptGrouping.has(dept)) deptGrouping.set(dept, []);
    deptGrouping.get(dept).push(app);
  }

  const proactiveDisclosures = [];
  for (const [dept, list] of deptGrouping.entries()) {
    const wordFreq = new Map();
    for (const app of list) {
      for (const tok of tokenize(app.subject || "")) {
        wordFreq.set(tok, (wordFreq.get(tok) || 0) + 1);
      }
    }
    const topThemes = Array.from(wordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1));

    const deptShare = applications.length
      ? Math.round((list.length / applications.length) * 100)
      : 0;

    proactiveDisclosures.push({
      department: dept,
      filingCount: list.length,
      sharePercent: deptShare,
      topThemes: topThemes.length ? topThemes : ["Expenditure", "Tenders"],
      recommendedDataset: `Suo Motu Disclosure: ${dept} (${topThemes.join(", ") || "Sanction & Expenditure"} Records)`,
      estimatedRtiReduction: `${Math.min(48, Math.max(15, list.length * 10))}%`,
      statutoryClause: "Section 4(1)(b) & 4(2), RTI Act 2005",
    });
  }
  proactiveDisclosures.sort((a, b) => b.filingCount - a.filingCount);

  // ------------------------------------------------------------------
  // 5. AI Audit Log Anomaly Monitor & Executive Briefing
  // ------------------------------------------------------------------
  const actorCounts = new Map();
  const transferEvents = [];
  const overrideEvents = [];

  for (const log of auditLogs) {
    const actor = log.userName || "Unknown";
    actorCounts.set(actor, (actorCounts.get(actor) || 0) + 1);
    if (log.action === "TRANSFER_SECTION_6_3" || log.action === "AI_TRANSFER_SECTION_6_3") {
      transferEvents.push(log);
    } else if (log.action === "VERIFY_AI_CLASSIFICATION") {
      overrideEvents.push(log);
    }
  }

  const auditAnomalies = [];
  for (const [actor, count] of actorCounts.entries()) {
    if (count >= 6) {
      auditAnomalies.push({
        severity: "Medium",
        title: `High Activity Burst by ${actor}`,
        detail: `${count} logged administrative/operational actions recorded in current audit window.`,
      });
    }
  }
  if (transferEvents.length >= 2) {
    auditAnomalies.push({
      severity: "Info",
      title: `Repeated Section 6(3) Transfers (${transferEvents.length})`,
      detail: "Multiple inter-departmental transfers suggest refining keyword rules.",
    });
  }
  if (overrideEvents.length >= 2) {
    auditAnomalies.push({
      severity: "Low",
      title: `AI Classification Overrides (${overrideEvents.length})`,
      detail: "Officers manually adjusted AI routing; consider adding custom department keywords.",
    });
  }
  if (slaRiskCases.filter((c) => c.riskLevel === "Critical").length > 0) {
    const critCount = slaRiskCases.filter((c) => c.riskLevel === "Critical").length;
    auditAnomalies.push({
      severity: "High",
      title: `${critCount} Critical SLA Breach Alert(s)`,
      detail: "Immediate escalation recommended to prevent Section 20 penalty exposure.",
    });
  }
  if (auditAnomalies.length === 0) {
    auditAnomalies.push({
      severity: "Healthy",
      title: "Clean Governance & Jurisdiction Isolation",
      detail: "Zero cross-department leakage or abnormal security events detected.",
    });
  }

  const highRiskCount = slaRiskCases.filter(
    (c) => c.riskLevel === "Critical" || c.riskLevel === "High"
  ).length;
  const topBottleneckDept = proactiveDisclosures[0]?.department || "Public Works Department";

  const executiveBriefing = {
    generatedAt: new Date(nowMs).toISOString(),
    headline: `Executive Governance Brief — ${summary?.statutoryComplianceRate ?? 100}% Statutory SLA Compliance`,
    paragraphs: [
      `Out of ${applications.length} total RTI filings across ${departments.length} keyword-routed authorities, ${activeApps.length} remain open in active processing and ${summary?.responded || 0} have received official PIO responses (avg turnaround: ${summary?.avgProcessingTimeDays ?? 0} days).`,
      `${highRiskCount} active application(s) currently carry Critical or High SLA breach risk. ${topBottleneckDept} accounts for the highest concentration (${proactiveDisclosures[0]?.filingCount || 0} filings, ${proactiveDisclosures[0]?.sharePercent || 0}% share).`,
      rebalanceRecommendations.length > 0
        ? `Word-Routing Diagnostics identified ${rebalanceRecommendations.length} jurisdiction alignment action(s) and ${misroutedCases.length} keyword misrouted case(s) ready for one-click fix.`
        : `All active RTIs are strictly aligned to their matched department officers (${misroutedCases.length} misrouted cases flagged).`,
    ],
    actionItems: [
      rebalanceRecommendations.length > 0
        ? `Apply ${rebalanceRecommendations.length} strict department-officer alignment update(s).`
        : "Word-to-officer routing is strictly aligned with zero cross-department leakage.",
      proactiveDisclosures[0]
        ? `Direct ${proactiveDisclosures[0].department} to publish "${proactiveDisclosures[0].recommendedDataset}" under Section 4(1)(b).`
        : "Continue periodic Section 4 proactive disclosures.",
      highRiskCount > 0
        ? `Review ${highRiskCount} High/Critical SLA risk case(s) before 30-day / 48-hour expiry.`
        : "Zero immediate statutory breach emergencies detected.",
    ],
  };

  return {
    slaRiskCases,
    officerStats,
    rebalanceRecommendations,
    duplicateClusters,
    misroutedCases,
    proactiveDisclosures,
    auditAnomalies,
    executiveBriefing,
  };
}
