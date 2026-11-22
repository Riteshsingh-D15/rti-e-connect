import Link from "next/link";
import { FileText, Download, ArrowRight, Eye, ShieldCheck, Folder } from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { getAuthSession } from "@/lib/auth";
import { readStore } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export default async function CitizenDocumentsPage() {
  const session = await getAuthSession();
  const store = await readStore();
  const allApps = store.applications || [];

  const isAdmin = session?.user?.role === "ADMINISTRATOR";
  const userId = session?.user?.id;

  const applications =
    isAdmin || !userId
      ? allApps
      : allApps.filter((a) => a.citizenId === userId);

  const docs =
    applications.length > 0
      ? applications.map((a) => ({
          id: a.id || a.referenceNumber,
          ref: a.referenceNumber || `RTI-${a.id?.slice(0, 8)}`,
          title: a.subject || "RTI Application",
          type: "Official Application Copy",
          date: a.filingDate
            ? new Date(a.filingDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Nov 18, 2026",
          status: a.status || "Submitted",
        }))
      : [
          {
            id: "1",
            ref: "RTI-2026-1123",
            title: "Road Construction Details",
            type: "Certified Application PDF",
            date: "Nov 18, 2026",
            status: "Submitted",
          },
          {
            id: "2",
            ref: "RTI-2026-1122",
            title: "College Fee Structure",
            type: "Acknowledgement Receipt",
            date: "Nov 15, 2026",
            status: "In Progress",
          },
        ];

  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <div className="space-y-6 pt-2">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Documents &amp; Records
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">
            Certified statutory copies, receipts, and official RTI responses.
          </p>
        </div>

        {/* Documents Table / Grid Card */}
        <div className="rounded-2xl border border-white/80 bg-white/95 p-5 sm:p-6 shadow-xs backdrop-blur-xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Folder className="h-4 w-4 text-[#1D63ED]" />
              <h2 className="text-xs font-bold text-slate-900">
                Your Document Repository
              </h2>
            </div>
            <Link
              href="/citizen/submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D63ED] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              File New Request <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 hover:bg-slate-50/50 px-2 rounded-xl transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {doc.ref} • {doc.title}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {doc.type} • Filed on {doc.date}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-600">
                    {doc.status}
                  </span>
                  <Link
                    href={`/citizen/track?ref=${encodeURIComponent(doc.ref)}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3 w-3 text-slate-500" />
                    <span>View</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </RoleShell>
  );
}
