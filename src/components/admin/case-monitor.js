"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Flame, Loader2, RefreshCw, ShieldAlert, UserCheck } from "lucide-react";
import { Alert, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { departmentsMatch } from "@/lib/routing-rules";
import {
  mergeAndRehydrateApplications,
  publishApplicationSync,
  subscribeApplicationSync,
} from "@/lib/realtime-sync";

export function AdminCaseMonitor({ initialApps = [], officers = [] }) {
  const [apps, setApps] = useState(initialApps);
  const [savingId, setSavingId] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const syncApps = useCallback(async (showSpinner = false) => {
    if (showSpinner) setSyncing(true);
    try {
      const res = await fetch(`/api/applications?ts=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const serverApps = await res.json();
      if (Array.isArray(serverApps)) {
        const merged = await mergeAndRehydrateApplications(serverApps, {
          role: "ADMINISTRATOR",
        });
        setApps(merged);
      }
    } catch {
      // Keep current list on transient network errors
    } finally {
      if (showSpinner) setSyncing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const triggerSync = async () => {
      if (!active) return;
      await syncApps(false);
    };

    triggerSync();
    const unsubscribe = subscribeApplicationSync(() => {
      triggerSync();
    });
    const onFocus = () => triggerSync();
    window.addEventListener("focus", onFocus);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        triggerSync();
      }
    }, 5000);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [syncApps]);

  const handleReassign = async (appId, officerId) => {
    const officer = officers.find((o) => o.id === officerId);
    if (!officer) return;

    setSavingId(appId);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedOfficerId: officer.id,
          assignedOfficerName: officer.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Failed to reassign officer.",
        });
      } else {
        setApps((prev) =>
          prev.map((a) => (a.id === appId ? data.application : a))
        );
        publishApplicationSync(data.application);
        setMessage({
          type: "success",
          text: `Assigned ${data.application.referenceNumber} within ${officer.department} to ${officer.name}.`,
        });
      }
    } catch {
      setMessage({ type: "error", text: "Network error during reassignment." });
    } finally {
      setSavingId("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2 font-semibold text-[#102A43]">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Real-Time Word-Routed Feed Active ({apps.length} filings · Strict Dept Lock)
        </span>
        <button
          type="button"
          onClick={() => syncApps(true)}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#102A43] hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing..." : "Refresh Queue"}
        </button>
      </div>

      {message.text && (
        <Alert
          type={message.type === "error" ? "error" : "success"}
          title={message.type === "error" ? "Assignment Error" : "Officer Reassigned"}
        >
          {message.text}
        </Alert>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 pr-4">Reference</th>
              <th className="py-3 pr-4">Subject &amp; Trigger Words</th>
              <th className="py-3 pr-4">Department</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 pr-4">Deadline</th>
              <th className="py-3">Department PIO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {apps.map((app) => {
              const deptOfficers = officers.filter((o) =>
                departmentsMatch(o.department, app.department)
              );
              const assignedOfficer = officers.find(
                (o) => o.id === app.assignedOfficerId
              );
              const crossDeptMismatch =
                assignedOfficer &&
                !departmentsMatch(assignedOfficer.department, app.department);

              return (
                <tr key={app.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-mono text-xs font-bold text-[#2563EB] whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      {app.referenceNumber}
                      {app.isLifeOrLiberty && (
                        <Flame
                          className="w-3.5 h-3.5 text-amber-600"
                          title="48h Life & Liberty"
                        />
                      )}
                    </div>
                  </td>
                  <td className="py-3 pr-4 max-w-xs">
                    <p className="font-semibold text-[#102A43] truncate">
                      {app.subject}
                    </p>
                    <div className="flex flex-wrap items-center gap-1 mt-0.5">
                      <span className="text-xs text-slate-500">
                        {app.citizenName}
                      </span>
                      {Array.isArray(app.aiAnalysis?.matchedKeywords) &&
                        app.aiAnalysis.matchedKeywords.length > 0 && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                            words: {app.aiAnalysis.matchedKeywords.slice(0, 2).join(", ")}
                          </span>
                        )}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-xs font-medium text-slate-700">
                    {app.department}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600 whitespace-nowrap">
                    {formatDate(app.deadlineDate)}
                  </td>
                  <td className="py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {savingId === app.id ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                      ) : crossDeptMismatch ? (
                        <ShieldAlert
                          className="w-4 h-4 text-amber-600"
                          title="Cross-department officer mismatch detected"
                        />
                      ) : (
                        <UserCheck className="w-4 h-4 text-emerald-600" />
                      )}
                      {deptOfficers.length > 0 ? (
                        <select
                          aria-label={`Assign PIO for ${app.referenceNumber}`}
                          value={
                            deptOfficers.some((o) => o.id === app.assignedOfficerId)
                              ? app.assignedOfficerId
                              : ""
                          }
                          disabled={savingId === app.id}
                          onChange={(e) => handleReassign(app.id, e.target.value)}
                          className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        >
                          {!deptOfficers.some(
                            (o) => o.id === app.assignedOfficerId
                          ) && (
                            <option value="">
                              Select {app.department} PIO...
                            </option>
                          )}
                          {deptOfficers.map((off) => (
                            <option key={off.id} value={off.id}>
                              {off.name} (Dept PIO)
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="inline-flex items-center rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                          No PIO in {app.department}
                        </span>
                      )}
                      {app.officialResponse?.status === "Sent" && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600"
                          title="Official reply sent"
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
