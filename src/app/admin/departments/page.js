"use client";

import { useEffect, useState } from "react";
import {
  BookOpenCheck,
  Building2,
  Loader2,
  Mail,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { Alert, Card } from "@/components/ui";
import { Button } from "@/components/ui/button";

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [proactiveDisclosures, setProactiveDisclosures] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: "",
    code: "",
    contactEmail: "",
    keywords: "",
    isStateLevel: true,
  });
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [deptRes, aiRes] = await Promise.all([
          fetch("/api/departments"),
          fetch("/api/admin/ai-insights"),
        ]);
        const data = deptRes.ok ? await deptRes.json() : [];
        const aiData = aiRes.ok ? await aiRes.json() : null;
        if (active) {
          setDepartments(Array.isArray(data) ? data : []);
          setProactiveDisclosures(
            Array.isArray(aiData?.proactiveDisclosures) ? aiData.proactiveDisclosures : []
          );
        }
      } catch {
        if (active) setFeedback({ type: "error", message: "Failed to load departments." });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setFeedback({ type: "", message: "" });

    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", message: data.error || "Unable to register department." });
      } else {
        setDepartments((prev) => [...prev, data.department]);
        setForm({ name: "", code: "", contactEmail: "", keywords: "", isStateLevel: true });
        setFeedback({
          type: "success",
          message: `Registered public authority "${data.department.name}" (${data.department.code}).`,
        });
      }
    } catch {
      setFeedback({ type: "error", message: "Network error adding department." });
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback({ type: "", message: "" });

    try {
      const res = await fetch(`/api/departments?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", message: data.error || "Failed to remove department." });
      } else {
        setDepartments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
        setFeedback({
          type: "success",
          message: `Removed department "${deleteTarget.name}" from registry.`,
        });
        setDeleteTarget(null);
      }
    } catch {
      setFeedback({ type: "error", message: "Network error removing department." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <RoleShell
      title="Departments & Public Authorities Registry"
      subtitle="Register government authorities, monitor caseload distribution, and maintain AI routing targets."
      userRole="ADMINISTRATOR"
    >
      {feedback.message && (
        <Alert
          type={feedback.type === "error" ? "error" : "success"}
          title={feedback.type === "error" ? "Registry Error" : "Registry Updated"}
        >
          {feedback.message}
        </Alert>
      )}

      {/* Add Department Card */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-[#102A43]">Register New Public Authority</h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Department Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g., Forest & Wildlife Dept"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Short Code <span className="text-red-500">*</span>
            </label>
            <input
              required
              maxLength={8}
              value={form.code}
              onChange={(e) =>
                setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
              }
              placeholder="ENV"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono uppercase"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Routing Trigger Words
            </label>
            <input
              value={form.keywords}
              onChange={(e) => setForm((p) => ({ ...p, keywords: e.target.value }))}
              placeholder="road, bridge, flyover..."
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nodal PIO Email
            </label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
              placeholder="pio.env@gov.in"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="md:col-span-2 flex items-center gap-2">
            <label className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={form.isStateLevel}
                onChange={(e) =>
                  setForm((p) => ({ ...p, isStateLevel: e.target.checked }))
                }
                className="w-4 h-4 accent-[#2563EB]"
              />
              State
            </label>
            <Button type="submit" variant="navy" disabled={creating} className="w-full gap-1.5">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Add Dept
            </Button>
          </div>
        </form>
      </Card>

      {/* AI Proactive Disclosure Advisor (Section 4(1)(b)) */}
      {proactiveDisclosures.length > 0 && (
        <Card className="p-6 space-y-4 border-blue-200/80">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                <BookOpenCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#102A43] flex items-center gap-1.5">
                  AI Section 4(1)(b) Proactive Disclosure Advisor
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                </h2>
                <p className="text-xs text-slate-500">
                  Clustered recurring RTI themes recommended for public suo motu publishing to reduce repeat caseload.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {proactiveDisclosures.slice(0, 4).map((rec) => (
              <div
                key={rec.department}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-[#102A43]">
                    {rec.department}
                  </span>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    -{rec.estimatedRtiReduction} repeat RTIs
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#2563EB]">
                  {rec.recommendedDataset}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                  <span>
                    Driven by {rec.filingCount} filings ({rec.sharePercent}% share)
                  </span>
                  <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200">
                    {rec.statutoryClause}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Department Grid */}
      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading departments...</Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {departments.map((dept) => (
            <Card key={dept.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#102A43] leading-snug">
                        {dept.name}
                      </h3>
                      <span className="inline-block font-mono text-[11px] font-bold text-slate-500 mt-0.5">
                        CODE: {dept.code} · {dept.isStateLevel ? "State Authority" : "Central Ministry"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(dept)}
                    aria-label={`Remove ${dept.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{dept.contactEmail}</span>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] space-y-1">
                  <p className="font-semibold text-[#102A43]">
                    Dedicated PIO:{" "}
                    <span className="text-emerald-700">
                      {Array.isArray(dept.assignedOfficers) && dept.assignedOfficers.length > 0
                        ? dept.assignedOfficers.map((o) => o.name).join(", ")
                        : "Unassigned (Appoint in PIO Mgmt)"}
                    </span>
                  </p>
                  {Array.isArray(dept.keywords) && dept.keywords.length > 0 && (
                    <p className="text-slate-500 line-clamp-2">
                      <strong>Word triggers:</strong> {dept.keywords.slice(0, 10).join(", ")}
                      {dept.keywords.length > 10 ? ` (+${dept.keywords.length - 10})` : ""}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
                <div className="p-2 rounded-lg bg-[#F4F7FB]">
                  <p className="text-base font-bold text-[#102A43]">
                    {dept.totalApplications ?? 0}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500">Total</p>
                </div>
                <div className="p-2 rounded-lg bg-amber-50">
                  <p className="text-base font-bold text-amber-800">{dept.pending ?? 0}</p>
                  <p className="text-[10px] font-medium text-amber-700">Active</p>
                </div>
                <div className="p-2 rounded-lg bg-emerald-50">
                  <p className="text-base font-bold text-emerald-800">{dept.resolved ?? 0}</p>
                  <p className="text-[10px] font-medium text-emerald-700">Resolved</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#102A43]">Confirm Department Removal</h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Remove <strong>{deleteTarget.name}</strong> ({deleteTarget.code}) from the public
              authority registry? Existing historical applications remain intact.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? "Removing..." : "Remove Department"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </RoleShell>
  );
}
