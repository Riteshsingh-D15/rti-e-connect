"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Clock,
  FileEdit,
  Flame,
  RefreshCw,
  Scale,
  Sparkles,
} from "lucide-react";
import { ApplicationTable } from "@/components/applications/application-table";
import { DashboardCharts } from "@/components/dashboard/charts";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import {
  mergeAndRehydrateApplications,
  subscribeApplicationSync,
} from "@/lib/realtime-sync";

function computeRemainingLabel(deadlineDate, referenceMs) {
  if (!deadlineDate) return { label: "30d SLA", urgent: false };
  const hours = Math.ceil(
    (new Date(deadlineDate).getTime() - referenceMs) / (1000 * 60 * 60)
  );
  if (hours <= 0) return { label: "OVERDUE", urgent: true };
  if (hours <= 48) return { label: `${hours}h remaining`, urgent: true };
  const days = Math.ceil(hours / 24);
  return { label: `${days}d remaining`, urgent: days <= 5 };
}

function buildLiveSummary(apps, appealsList, baseSummary, nowMs) {
  const total = apps.length;
  const pending = apps.filter((a) =>
    ["Submitted", "AI Analysis", "Department Identification", "Officer Assigned"].includes(a.status)
  ).length;
  const underReview = apps.filter((a) =>
    ["Under Review", "Awaiting Clarification", "Draft Prepared", "Awaiting Approval"].includes(a.status)
  ).length;
  const responded = apps.filter((a) =>
    ["Response Sent", "Completed"].includes(a.status)
  ).length;
  const overdueCount = apps.filter((a) => {
    if (["Response Sent", "Completed", "Withdrawn", "Rejected with Reason"].includes(a.status)) {
      return false;
    }
    return a.deadlineDate && new Date(a.deadlineDate).getTime() < nowMs;
  }).length;

  return {
    ...baseSummary,
    total,
    pending,
    underReview,
    responded,
    appeals: appealsList.length,
    overdueCount,
    statutoryComplianceRate:
      total > 0 ? Number((((total - overdueCount) / total) * 100).toFixed(1)) : 100,
    serverNow: nowMs,
  };
}

export function OfficerDashboardLive({
  initialApplications = [],
  initialAppeals = [],
  initialSummary = {},
  officerProfile = {},
}) {
  const [applications, setApplications] = useState(initialApplications);
  const [appeals, setAppeals] = useState(initialAppeals);
  const [baseSummary, setBaseSummary] = useState(initialSummary);
  const [referenceMs, setReferenceMs] = useState(initialSummary.serverNow || 0);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState("Live");

  const viewerContext = useMemo(
    () => ({
      role: "GOVERNMENT OFFICER",
      userId: officerProfile.id || "",
      department: officerProfile.department || "",
    }),
    [officerProfile.id, officerProfile.department]
  );

  const syncFromServer = useCallback(async (showSpinner = false) => {
    if (showSpinner) setSyncing(true);
    try {
      const ts = Date.now();
      const appsRes = await fetch(`/api/applications?ts=${ts}`, {
        cache: "no-store",
      });
      const appsJson = appsRes.ok ? await appsRes.json() : null;

      if (Array.isArray(appsJson)) {
        const merged = await mergeAndRehydrateApplications(
          appsJson,
          viewerContext
        );
        setApplications(merged);
      }

      if (showSpinner) {
        const [sumRes, appRes] = await Promise.all([
          fetch(`/api/analytics?ts=${ts}`, { cache: "no-store" }),
          fetch(`/api/appeals?ts=${ts}`, { cache: "no-store" }),
        ]);
        const sumJson = sumRes.ok ? await sumRes.json() : null;
        const appealsJson = appRes.ok ? await appRes.json() : null;
        if (sumJson && typeof sumJson === "object") {
          setBaseSummary(sumJson);
        }
        if (Array.isArray(appealsJson)) {
          setAppeals(appealsJson);
        }
      }

      const now = Date.now();
      setReferenceMs(now);
      setLastSyncedLabel(
        new Date(now).toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch {
      // Retain existing dashboard snapshot on transient offline error
    } finally {
      if (showSpinner) setSyncing(false);
    }
  }, [viewerContext]);

  useEffect(() => {
    let active = true;

    async function initialHydrate() {
      const merged = await mergeAndRehydrateApplications(
        initialApplications,
        viewerContext
      );
      if (active && merged.length !== initialApplications.length) {
        setApplications(merged);
        await syncFromServer(true);
      }
    }

    initialHydrate();

    const intervalId = setInterval(() => {
      if (active && document.visibilityState === "visible") {
        syncFromServer(false);
      }
    }, 5000);

    const handleFocus = () => {
      if (active) syncFromServer(false);
    };
    window.addEventListener("focus", handleFocus);

    const unsubscribe = subscribeApplicationSync(() => {
      if (active) syncFromServer(true);
    });

    return () => {
      active = false;
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      unsubscribe();
    };
  }, [initialApplications, syncFromServer, viewerContext]);

  const summary = useMemo(
    () => buildLiveSummary(applications, appeals, baseSummary, referenceMs),
    [applications, appeals, baseSummary, referenceMs]
  );

  // Sort active queue: Urgent/Overdue OR Brand-New ("Submitted") filings prioritized first, then earliest deadline
  const activeQueue = useMemo(() => {
    return applications
      .filter((a) => !["Response Sent", "Completed", "Withdrawn", "Rejected with Reason"].includes(a.status))
      .sort((a, b) => {
        const aNew = a.status === "Submitted" ? 1 : 0;
        const bNew = b.status === "Submitted" ? 1 : 0;
        if (aNew !== bNew) return bNew - aNew;
        return new Date(a.deadlineDate || 0) - new Date(b.deadlineDate || 0);
      });
  }, [applications]);

  const sortedDocket = useMemo(() => {
    return [...applications].sort(
      (a, b) =>
        new Date(b.filingDate || b.createdAt || 0).getTime() -
        new Date(a.filingDate || a.createdAt || 0).getTime()
    );
  }, [applications]);

  const urgentCount = useMemo(() => {
    return activeQueue.filter((a) => {
      if (a.isLifeOrLiberty) return true;
      const hours = (new Date(a.deadlineDate).getTime() - referenceMs) / (1000 * 60 * 60);
      return hours <= 120;
    }).length;
  }, [activeQueue, referenceMs]);

  const openAppeals = useMemo(() => {
    return appeals.filter(
      (ap) => !["Allowed", "Dismissed", "Disposed"].includes(ap.status)
    ).length;
  }, [appeals]);

  const stats = [
    {
      title: "Total Docket",
      value: String(summary.total),
      detail: `${activeQueue.length} currently active`,
      icon: Briefcase,
      tone: "navy",
    },
    {
      title: "Active Review Queue",
      value: String(summary.underReview + summary.pending),
      detail: "Pending or under scrutiny",
      icon: Clock,
      tone: "blue",
    },
    {
      title: "Urgent / ≤5d SLA",
      value: String(urgentCount),
      detail: `${summary.overdueCount || 0} past statutory deadline`,
      icon: AlertTriangle,
      tone: "amber",
    },
    {
      title: "Responses Issued",
      value: String(summary.responded),
      detail: `${summary.statutoryComplianceRate}% SLA compliance`,
      icon: CheckCircle2,
      tone: "emerald",
    },
    {
      title: "Open First Appeals",
      value: String(openAppeals),
      detail: `${appeals.length} total Sec 19(1) appeals`,
      icon: Scale,
      tone: "rose",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Statutory Command Banner */}
      <div className="relative isolate min-h-[175px] overflow-hidden rounded-2xl border border-white/70 bg-[#17345A] p-6 text-white shadow-[0_14px_35px_-18px_rgba(16,42,67,0.35)]">
        <Image
          src="/images/landing/parliament-full.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 75vw"
          className="-z-20 object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#102A43]/95 via-[#102A43]/75 to-[#102A43]/15" />
        <div className="relative z-10 flex h-full min-h-[127px] flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 drop-shadow-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              <span className="inline-flex items-center gap-1.5">
                <Bot className="w-4 h-4" /> AI Word-Routed Jurisdiction
              </span>
              {officerProfile?.department && (
                <span className="rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-[11px] font-bold text-white normal-case tracking-normal">
                  {officerProfile.department}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold">
              {officerProfile?.department
                ? `${officerProfile.department} — PIO Desk`
                : "Officer Review, Drafting & Statutory Sign-Off"}
            </h2>
            <p className="text-sm text-slate-200 max-w-2xl">
              Exclusive desk queue: only RTIs whose keywords and jurisdiction belong strictly to{" "}
              <strong className="text-white">
                {officerProfile?.department || "your department"}
              </strong>{" "}
              are assigned here. No cross-department filings enter this queue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => syncFromServer(true)}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-2 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30 transition"
              title="Real-time auto-sync runs every 4 seconds"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing..." : `Live Sync (${lastSyncedLabel})`}</span>
            </button>

            <Link href="/officer/applications">
              <Button variant="saffron" className="font-bold">
                Open Review Queue
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/officer/responses">
              <Button variant="glass">
                <FileEdit className="mr-2 h-4 w-4" /> Draft / Sign Reply
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 5 Live Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((st) => (
          <StatCard key={st.title} {...st} />
        ))}
      </div>

      {/* Urgent & Newly Filed SLA Priority Queue */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#102A43]">
              Priority &amp; Live Intake Queue ({activeQueue.length} Active)
            </h2>
            <p className="text-xs text-slate-500">
              Auto-syncs every 4s. Newly filed RTIs and 48h/urgent deadlines appear immediately.
            </p>
          </div>
          <Link
            href="/officer/applications"
            className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
          >
            Manage All Applications <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {activeQueue.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            All pending RTI applications have been disposed of!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeQueue.slice(0, 9).map((item) => {
              const rem = computeRemainingLabel(item.deadlineDate, referenceMs);
              const isNew = item.status === "Submitted";
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-4 transition-all ${
                    isNew
                      ? "bg-blue-50/50 border-blue-200 ring-1 ring-blue-100"
                      : item.isLifeOrLiberty || rem.urgent
                      ? "bg-amber-50/50 border-amber-200"
                      : "bg-[#F4F7FB] border-slate-200"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-[#2563EB]">
                          {item.referenceNumber}
                        </span>
                        {isNew && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#1D63ED] px-2 py-0.5 text-[9.5px] font-bold text-white">
                            <Sparkles className="w-2.5 h-2.5" /> NEW
                          </span>
                        )}
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <h3 className="text-sm font-bold text-[#102A43] line-clamp-2">
                      {item.subject}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span>{item.department}</span>
                      <span>·</span>
                      <span className={rem.urgent ? "text-rose-700 font-bold" : "font-medium"}>
                        {rem.label}
                      </span>
                      {item.isLifeOrLiberty && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                          <Flame className="w-3 h-3" /> 48h Urgent
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Due: {formatDate(item.deadlineDate)} · Applicant: {item.citizenName}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200/80">
                    <Link
                      href={`/officer/applications?id=${encodeURIComponent(item.id)}`}
                      className="flex-1 text-center px-3 py-1.5 rounded-lg bg-[#102A43] text-white text-xs font-semibold hover:bg-[#1B3A57] transition-colors"
                    >
                      Inspect Dossier
                    </Link>
                    <Link
                      href={`/officer/responses?id=${encodeURIComponent(item.id)}`}
                      className="flex-1 text-center px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[#102A43] text-xs font-semibold hover:bg-slate-50 transition-colors"
                    >
                      Draft Response
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Analytics Charts */}
      <DashboardCharts summary={summary} />

      {/* Full Docket Table (Newest Filings First) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#102A43]">Recent Applications Docket</h2>
            <p className="text-xs text-slate-500">
              Complete citizen filing stream sorted newest-first with real-time intake sync.
            </p>
          </div>
        </div>
        <ApplicationTable rows={sortedDocket} isOfficer={true} />
      </section>
    </div>
  );
}
