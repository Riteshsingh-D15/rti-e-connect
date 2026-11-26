import Link from "next/link";
import {
  FileText,
  Clock,
  CheckCircle2,
  Star,
  ArrowRight,
  FolderClosed,
  Bot,
  Search,
  Landmark,
} from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { getAuthSession } from "@/lib/auth";
import { readStore } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export default async function CitizenDashboardPage() {
  const session = await getAuthSession();
  const store = await readStore();
  const allApps = store.applications || [];

  const isAdmin = session?.user?.role === "ADMINISTRATOR";
  const userId = session?.user?.id;

  const applications =
    isAdmin || !userId
      ? allApps
      : allApps.filter((a) => a.citizenId === userId);

  const pendingCount = applications.filter((a) =>
    [
      "Submitted",
      "AI Analysis",
      "Department Identification",
      "Officer Assigned",
      "Under Review",
      "Awaiting Clarification",
      "Draft Prepared",
      "Awaiting Approval",
      "Transferred",
      "Appeal Filed",
      "In Progress",
    ].includes(a.status)
  ).length;

  const resolvedCount = applications.filter((a) =>
    ["Response Sent", "Completed", "Resolved"].includes(a.status)
  ).length;

  const clarificationDue = applications.filter(
    (a) => a.status === "Awaiting Clarification"
  );

  // Format list items - use existing applications if available, otherwise show sample items
  const displayItems =
    applications.length > 0
      ? applications.slice(0, 5).map((app) => {
          let statusTone = "green";
          if (
            ["Under Review", "Draft Prepared", "Awaiting Approval", "Transferred", "In Progress"].includes(
              app.status
            )
          ) {
            statusTone = "blue";
          } else if (["Awaiting Clarification", "Appeal Filed"].includes(app.status)) {
            statusTone = "amber";
          } else if (["Rejected with Reason", "Withdrawn"].includes(app.status)) {
            statusTone = "rose";
          }

          return {
            ref: app.referenceNumber || `RTI-${app.id?.slice(0, 8)}`,
            title: app.subject || "RTI Application",
            status: ["Response Sent", "Completed"].includes(app.status)
              ? "Resolved"
              : app.status || "Submitted",
            statusTone,
            date: app.filingDate
              ? new Date(app.filingDate).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Nov 18, 2026",
            id: app.id || app.referenceNumber,
          };
        })
      : [
          {
            ref: "RTI-2026-1123",
            title: "Road Construction Details",
            status: "Submitted",
            statusTone: "green",
            date: "Nov 18, 2026",
            id: "RTI-2026-1123",
          },
          {
            ref: "RTI-2026-1122",
            title: "College Fee Structure",
            status: "In Progress",
            statusTone: "blue",
            date: "Nov 15, 2026",
            id: "RTI-2026-1122",
          },
        ];

  const hasApps = applications.length > 0;
  const totalCount = hasApps ? applications.length : 2;
  const displayPending = hasApps ? pendingCount : 1;
  const displayResolved = hasApps ? resolvedCount : 1;
  const userName = session?.user?.name || "Ritesh";

  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <div className="space-y-6 pt-2">
        {/* Welcome Greeting */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {userName}!
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">
            Your RTI journey, made simpler.
          </p>
        </div>

        {clarificationDue.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-xs shadow-xs">
            <div className="space-y-0.5">
              <p className="font-bold text-amber-900">
                Action Required: PIO Requested Clarification ({clarificationDue.length})
              </p>
              <p className="text-amber-800">
                {clarificationDue[0].referenceNumber} — {clarificationDue[0].subject}
              </p>
            </div>
            <Link
              href={`/citizen/track?ref=${encodeURIComponent(
                clarificationDue[0].referenceNumber
              )}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 font-bold text-white shadow-xs hover:bg-amber-700"
            >
              <span>Reply to Clarification</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* 4 Stat Cards Row */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {/* Card 1: Total Applications */}
          <div className="flex flex-col justify-between rounded-2xl bg-white/90 p-4 sm:p-5 shadow-xs border border-white/80 backdrop-blur-xs">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <FolderClosed className="h-5 w-5" />
            </div>
            <div className="mt-4">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {totalCount}
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-500">
                Total Applications
              </div>
            </div>
          </div>

          {/* Card 2: Pending */}
          <div className="flex flex-col justify-between rounded-2xl bg-white/90 p-4 sm:p-5 shadow-xs border border-white/80 backdrop-blur-xs">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
            <div className="mt-4">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {displayPending}
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-500">
                Pending
              </div>
            </div>
          </div>

          {/* Card 3: Resolved */}
          <div className="flex flex-col justify-between rounded-2xl bg-white/90 p-4 sm:p-5 shadow-xs border border-white/80 backdrop-blur-xs">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="mt-4">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {displayResolved}
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-500">
                Resolved
              </div>
            </div>
          </div>

          {/* Card 4: AI Credits */}
          <div className="flex flex-col justify-between rounded-2xl bg-white/90 p-4 sm:p-5 shadow-xs border border-white/80 backdrop-blur-xs">
            <div className="flex h-9 w-9 items-center justify-center text-amber-400">
              <Star className="h-6 w-6 fill-amber-400" />
            </div>
            <div className="mt-4">
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                AI Credits
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-500">
                Unlimited
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section: Recent Applications & Quick Actions */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Recent Applications (Left - 2 Cols) */}
          <div className="rounded-2xl bg-white/90 p-5 shadow-xs border border-white/80 backdrop-blur-xs lg:col-span-2">
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-sm font-bold text-slate-900">
                Recent Applications
              </h2>
              <Link
                href="/citizen/documents"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D63ED] hover:underline"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-2 space-y-2.5">
              {displayItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/citizen/track?ref=${encodeURIComponent(item.ref)}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100/90 bg-white/80 p-3 transition hover:bg-slate-50/90 shadow-2xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {item.ref}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 truncate">
                        {item.title}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                        item.statusTone === "green"
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                          : item.statusTone === "amber"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : item.statusTone === "rose"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-blue-50 text-blue-600 border border-blue-100"
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      {item.date}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Quick Actions (Right - 1 Col) */}
          <div className="rounded-2xl bg-white/90 p-5 shadow-xs border border-white/80 backdrop-blur-xs flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 pb-3">
                Quick Actions
              </h2>

              <div className="space-y-2.5">
                {/* File a New RTI */}
                <Link
                  href="/citizen/submit"
                  className="flex items-center justify-between rounded-xl bg-[#1D63ED] px-4 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
                >
                  <div className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 text-white" />
                    <span>File a New RTI</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-white/90" />
                </Link>

                {/* Ask AI Assistant */}
                <Link
                  href="/citizen/ai-assistant"
                  className="flex items-center justify-between rounded-xl bg-[#EDEAFE] px-4 py-3 text-xs font-semibold text-[#5B4DF6] transition hover:bg-[#E2DEFD]"
                >
                  <div className="flex items-center gap-2.5">
                    <Bot className="h-4 w-4 text-[#5B4DF6]" />
                    <span>Ask AI Assistant</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#5B4DF6]/80" />
                </Link>

                {/* Track Application */}
                <Link
                  href="/citizen/track"
                  className="flex items-center justify-between rounded-xl bg-[#DCF5EB] px-4 py-3 text-xs font-semibold text-[#0D9488] transition hover:bg-[#CFF0E3]"
                >
                  <div className="flex items-center gap-2.5">
                    <Search className="h-4 w-4 text-[#0D9488]" />
                    <span>Track Application</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#0D9488]/80" />
                </Link>

                {/* Explore Indian Constitution & RTI Right */}
                <Link
                  href="/constitution"
                  className="flex items-center justify-between rounded-xl bg-amber-50 border border-amber-200/80 px-4 py-3 text-xs font-semibold text-amber-800 transition hover:bg-amber-100/80"
                >
                  <div className="flex items-center gap-2.5">
                    <Landmark className="h-4 w-4 text-amber-600" />
                    <span>Constitution &amp; RTI Right</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-amber-600/80" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RoleShell>
  );
}
