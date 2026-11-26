"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRightLeft,
  Bot,
  CheckCircle2,
  Copy,
  Flame,
  Loader2,
  Scale,
  Sparkles,
  Users,
} from "lucide-react";
import { Alert } from "@/components/ui";
import { Button } from "@/components/ui/button";

export function AdminAIGovernancePanel() {
  const router = useRouter();
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("sla");
  const [busyAction, setBusyAction] = useState("");
  const [banner, setBanner] = useState({ type: "", text: "" });

  const loadInsights = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/ai-insights");
      if (res.ok) {
        const data = await res.json();
        setInsights(data);
      }
    } catch {
      // Keep UI clean if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/admin/ai-insights");
        if (res.ok && active) {
          const data = await res.json();
          if (active) setInsights(data);
        }
      } catch {
        // Keep UI clean if offline
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleApplyRebalance = async (recommendations) => {
    if (!recommendations?.length) return;
    setBusyAction("rebalance");
    setBanner({ type: "", text: "" });
    try {
      const res = await fetch("/api/admin/ai-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply_rebalance",
          reassignments: recommendations,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Failed to rebalance workload." });
      } else {
        setBanner({
          type: "success",
          text: `AI rebalanced ${data.appliedCount} RTI filing(s) across available PIOs.`,
        });
        await loadInsights();
        router.refresh();
      }
    } catch {
      setBanner({ type: "error", text: "Network error during AI workload rebalance." });
    } finally {
      setBusyAction("");
    }
  };

  const handleApplyTransfer = async (item) => {
    setBusyAction(item.appId);
    setBanner({ type: "", text: "" });
    try {
      const res = await fetch("/api/admin/ai-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply_transfer",
          appId: item.appId,
          department: item.suggestedDepartment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Failed to transfer filing." });
      } else {
        setBanner({
          type: "success",
          text: `Transferred ${item.referenceNumber} to ${item.suggestedDepartment} under Section 6(3).`,
        });
        await loadInsights();
        router.refresh();
      }
    } catch {
      setBanner({ type: "error", text: "Network error applying Section 6(3) transfer." });
    } finally {
      setBusyAction("");
    }
  };

  if (loading) {
    return (
      <section className="rounded-2xl border border-blue-200/80 bg-white/95 p-6 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
          <span>Running Admin AI Governance Diagnostics...</span>
        </div>
      </section>
    );
  }

  if (!insights) return null;

  const {
    slaRiskCases = [],
    officerStats = [],
    rebalanceRecommendations = [],
    duplicateClusters = [],
    misroutedCases = [],
  } = insights;

  const highRiskCount = slaRiskCases.filter(
    (c) => c.riskLevel === "Critical" || c.riskLevel === "High"
  ).length;

  return (
    <section className="rounded-2xl border border-blue-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#102A43] to-[#2563EB] text-white shadow-xs">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[#102A43]">
                Admin AI Governance Intelligence
              </h2>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                Live Node.js Engine
              </span>
            </div>
            <p className="text-xs text-slate-500">
              SLA Breach Prediction, Smart PIO Workload Balancing, Duplicate Clustering &amp; Misrouting Detection.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveTab("sla")}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              activeTab === "sla"
                ? "bg-[#102A43] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            <span>SLA Risk ({highRiskCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("balance")}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              activeTab === "balance"
                ? "bg-[#102A43] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Users className="h-3.5 w-3.5 text-blue-400" />
            <span>Workload ({rebalanceRecommendations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("routing")}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              activeTab === "routing"
                ? "bg-[#102A43] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-emerald-400" />
            <span>Duplicates &amp; Routing ({duplicateClusters.length + misroutedCases.length})</span>
          </button>
        </div>
      </div>

      {banner.text && (
        <Alert
          type={banner.type === "error" ? "error" : "success"}
          title={banner.type === "error" ? "AI Action Error" : "AI Governance Applied"}
        >
          {banner.text}
        </Alert>
      )}

      {/* TAB 1: AI SLA BREACH & BOTTLENECK PREDICTOR */}
      {activeTab === "sla" && (
        <div className="space-y-3">
          {slaRiskCases.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              All active applications are currently clear of SLA breach risk.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {slaRiskCases.slice(0, 6).map((item) => (
                <div
                  key={item.appId}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-[#2563EB]">
                          {item.referenceNumber}
                        </span>
                        {item.reason.includes("Life & Liberty") && (
                          <Flame className="h-3.5 w-3.5 text-amber-600" />
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#102A43] truncate mt-0.5">
                        {item.subject}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.department} &bull; PIO: {item.assignedOfficerName}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border ${
                        item.riskLevel === "Critical"
                          ? "bg-rose-100 text-rose-800 border-rose-200"
                          : item.riskLevel === "High"
                          ? "bg-amber-100 text-amber-800 border-amber-200"
                          : "bg-blue-50 text-blue-700 border-blue-200"
                      }`}
                    >
                      {item.riskScore}/100 ({item.riskLevel})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 border-t border-slate-200/70 pt-1.5 flex items-center justify-between gap-2">
                    <span className="truncate">{item.reason}</span>
                    <span className="shrink-0 font-mono font-bold text-slate-700">
                      {item.hoursRemaining <= 0
                        ? "OVERDUE"
                        : item.hoursRemaining < 48
                        ? `${item.hoursRemaining}h left`
                        : `${Math.ceil(item.hoursRemaining / 24)}d left`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AI SMART PIO WORKLOAD BALANCER */}
      {activeTab === "balance" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Officer Queues */}
          <div className="lg:col-span-5 space-y-2.5 bg-[#F8FAFC] rounded-xl border border-slate-200 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live PIO Queue Load
            </h3>
            {officerStats.length === 0 ? (
              <p className="text-xs text-slate-500">No active PIO accounts configured.</p>
            ) : (
              officerStats.map((off) => {
                const maxLoad = Math.max(4, officerStats[0]?.activeCount || 4);
                const widthPct = Math.round((off.activeCount / maxLoad) * 100);
                return (
                  <div key={off.officerId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#102A43] truncate pr-2">
                        {off.name}
                      </span>
                      <span className="font-mono font-bold text-slate-600 shrink-0">
                        {off.activeCount} active
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          off.activeCount >= 4
                            ? "bg-amber-500"
                            : "bg-[#2563EB]"
                        }`}
                        style={{ width: `${Math.max(8, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Recommendations + 1-Click Balance */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                AI Rebalancing Suggestions
              </h3>
              {rebalanceRecommendations.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="navy"
                  disabled={busyAction === "rebalance"}
                  onClick={() => handleApplyRebalance(rebalanceRecommendations)}
                  className="gap-1.5 text-xs"
                >
                  {busyAction === "rebalance" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  Apply All AI Rebalance ({rebalanceRecommendations.length})
                </Button>
              )}
            </div>

            {rebalanceRecommendations.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Officer workloads are currently well balanced across all open RTI filings.
              </div>
            ) : (
              <div className="space-y-2.5">
                {rebalanceRecommendations.map((rec) => (
                  <div
                    key={rec.appId}
                    className="rounded-xl border border-blue-200 bg-blue-50/40 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#102A43]">
                        {rec.referenceNumber}: {rec.fromOfficerName} &rarr;{" "}
                        <span className="text-[#2563EB]">{rec.toOfficerName}</span>
                      </div>
                      <div className="text-[11px] text-slate-600">{rec.reason}</div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyAction === "rebalance"}
                      onClick={() => handleApplyRebalance([rec])}
                      className="shrink-0 text-xs"
                    >
                      Apply Move
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DUPLICATE CLUSTERS & SECTION 6(3) MISROUTING */}
      {activeTab === "routing" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Duplicate Clusters */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#102A43]">
              <Copy className="h-4 w-4 text-indigo-600" />
              <span>AI Duplicate / Mass-Campaign Clusters</span>
            </div>
            {duplicateClusters.length === 0 ? (
              <p className="text-xs text-slate-500">
                No near-duplicate RTI filings detected right now.
              </p>
            ) : (
              duplicateClusters.map((cl) => (
                <div
                  key={cl.clusterId}
                  className="rounded-lg border border-indigo-200 bg-white p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#102A43] truncate">
                      {cl.topic}
                    </span>
                    <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                      {cl.count} similar
                    </span>
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    Refs: {cl.applications.map((a) => a.referenceNumber).join(", ")}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {cl.sharedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-600"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Section 6(3) Misrouting Alerts */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#102A43]">
              <Scale className="h-4 w-4 text-amber-600" />
              <span>Section 6(3) Misrouting Alerts</span>
            </div>
            {misroutedCases.length === 0 ? (
              <p className="text-xs text-slate-500">
                All active RTIs align cleanly with their assigned public authorities.
              </p>
            ) : (
              misroutedCases.map((m) => (
                <div
                  key={m.appId}
                  className="rounded-lg border border-amber-200 bg-white p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#102A43] truncate">
                        {m.referenceNumber} &bull; {m.subject}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        Current: <span className="line-through">{m.currentDepartment}</span>
                        <br />
                        AI Suggested:{" "}
                        <strong className="text-[#2563EB]">{m.suggestedDepartment}</strong> (
                        {m.confidence}% match)
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyAction === m.appId}
                      onClick={() => handleApplyTransfer(m)}
                      className="shrink-0 text-[11px]"
                    >
                      {busyAction === m.appId ? "Transferring..." : "Transfer Sec 6(3)"}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
