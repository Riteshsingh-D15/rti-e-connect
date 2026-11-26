"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileBarChart,
  Sparkles,
} from "lucide-react";
import { DashboardCharts } from "@/components/dashboard/charts";
import { StatCard } from "@/components/dashboard/stat-card";
import { RoleShell } from "@/components/layout/role-shell";
import { Alert, Card } from "@/components/ui";
import { Button } from "@/components/ui/button";

export default function AdminAnalyticsPage() {
  const [summary, setSummary] = useState(null);
  const [aiInsights, setAiInsights] = useState(null);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [res, aiRes] = await Promise.all([
          fetch("/api/analytics"),
          fetch("/api/admin/ai-insights"),
        ]);
        const data = await res.json();
        const aiData = aiRes.ok ? await aiRes.json() : null;
        if (!res.ok) {
          if (active) setError(data.error || "Failed to load portal analytics.");
        } else if (active) {
          setSummary(data);
          setAiInsights(aiData);
        }
      } catch {
        if (active) setError("Network error fetching analytics telemetry.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleDownloadCSV = () => {
    if (!summary) return;
    const rows = [
      ["Metric", "Value"],
      ["Total RTI Applications", summary.total],
      ["Pending / Assigned", summary.pending],
      ["Under Active Review", summary.underReview],
      ["Responses Issued", summary.responded],
      ["Overdue Cases", summary.overdueCount || 0],
      ["Statutory Compliance Rate (%)", summary.statutoryComplianceRate],
      ["Average Disposal Time (Days)", summary.avgProcessingTimeDays],
      [],
      ["Department", "Volume"],
      ...(summary.departmentData || []).map((d) => [d.name, d.count]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c ?? ""}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rti-compliance-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <RoleShell
      title="Executive Analytics & SLA Telemetry"
      subtitle="Live statutory compliance metrics, departmental volume trends, and AI accuracy telemetry."
      userRole="ADMINISTRATOR"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#102A43]">Statutory Compliance Intelligence</h2>
          <p className="text-xs text-slate-500">
            Computed in real time from active RTI E Connect case records and disposal logs.
          </p>
        </div>

        <Button
          type="button"
          variant="navy"
          disabled={!summary}
          onClick={handleDownloadCSV}
          className="gap-2"
        >
          <Download className="w-4 h-4 text-[#F59E0B]" />
          Export Compliance Report (CSV)
        </Button>
      </div>

      {error && (
        <Alert type="error" title="Telemetry Error">
          {error}
        </Alert>
      )}

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          Computing live analytics &amp; department charts...
        </Card>
      ) : (
        summary && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total RTI Volume"
                value={String(summary.total)}
                detail={`${summary.responded} cases disposed`}
                icon={FileBarChart}
                tone="navy"
              />
              <StatCard
                title="Compliance Rate"
                value={`${summary.statutoryComplianceRate}%`}
                detail="Section 7(1) 30-day mandate"
                icon={CheckCircle2}
                tone="emerald"
              />
              <StatCard
                title="Avg. Turnaround"
                value={`${summary.avgProcessingTimeDays} days`}
                detail="Filing to PIO dispatch"
                icon={Clock}
                tone="blue"
              />
              <StatCard
                title="Overdue Breach Risk"
                value={String(summary.overdueCount || 0)}
                detail="Requires immediate escalation"
                icon={AlertTriangle}
                tone="amber"
              />
            </div>

            <DashboardCharts summary={summary} />

            {/* 1-Click AI Executive Compliance Briefing + SLA Forecast */}
            {aiInsights?.executiveBriefing && (
              <Card className="p-6 space-y-4 border-blue-200/80">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#102A43] to-[#2563EB] text-white">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#102A43] flex items-center gap-1.5">
                        {aiInsights.executiveBriefing.headline}
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      </h3>
                      <p className="text-xs text-slate-500">
                        AI-synthesized governance briefing &amp; predicted SLA bottleneck summary
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const text = [
                          aiInsights.executiveBriefing.headline,
                          "",
                          ...aiInsights.executiveBriefing.paragraphs,
                          "",
                          "Recommended Actions:",
                          ...aiInsights.executiveBriefing.actionItems.map((a, i) => `${i + 1}. ${a}`),
                        ].join("\n");
                        navigator.clipboard?.writeText(text);
                        setCopiedBrief(true);
                        setTimeout(() => setCopiedBrief(false), 2000);
                      }}
                      className="gap-1.5 text-xs"
                    >
                      {copiedBrief ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedBrief ? "Copied" : "Copy Brief"}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {aiInsights.executiveBriefing.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>

                <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#102A43]">
                    Priority AI Governance Recommendations
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {aiInsights.executiveBriefing.actionItems.map((act, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            )}

            {/* Department Workload Breakdown */}
            <Card className="p-6 space-y-4">
              <h3 className="text-base font-bold text-[#102A43]">
                Department-Wise Caseload Distribution
              </h3>
              <div className="space-y-3">
                {(summary.departmentData || []).map((dept) => {
                  const pct = summary.total
                    ? Math.round((dept.count / summary.total) * 100)
                    : 0;
                  return (
                    <div key={dept.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#102A43]">{dept.name}</span>
                        <span className="text-slate-600">
                          {dept.count} filings ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2563EB]"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </>
        )
      )}
    </RoleShell>
  );
}
