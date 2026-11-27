"use client";

import { Suspense, useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Check,
  Loader2,
  ChevronDown,
  FileText,
  Building2,
  Truck,
  Scale,
  Printer,
  ArrowRight,
  MessageSquareWarning,
  Send,
  CheckCircle2,
  Download,
} from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { FormAPrintModal } from "@/components/forms/form-a-print-modal";
import { useLanguage } from "@/components/providers/language-provider";
import {
  getLocalSyncedApplications,
  mergeAndRehydrateApplications,
  publishApplicationSync,
  subscribeApplicationSync,
} from "@/lib/realtime-sync";
import {
  downloadVerifiedReport,
  isOfficerVerificationCompleted,
} from "@/lib/report-download";

function TrackContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") || "";

  const [refInput, setRefInput] = useState(initialRef || "RTI-2026-PWD-6170");
  const [loading, setLoading] = useState(false);
  const [trackNotice, setTrackNotice] = useState("");
  const [userApplications, setUserApplications] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [formAOpen, setFormAOpen] = useState(false);
  const [clarifyReply, setClarifyReply] = useState("");
  const [sendingClarify, setSendingClarify] = useState(false);
  const [clarifyFeedback, setClarifyFeedback] = useState({ type: "", message: "" });
  const dropdownRef = useRef(null);
  const refInputRef = useRef(refInput);

  useEffect(() => {
    refInputRef.current = refInput;
  }, [refInput]);

  const [appData, setAppData] = useState({
    id: "",
    ref: "RTI-2026-PWD-6170",
    subject: "Ward 14 Streetlight LED Replacement Expenditure FY 2025-26",
    department: "Public Works Department",
    assignedOfficerName: "",
    status: "Response Sent",
    clarificationResponse: "",
    officialResponse: null,
    statusHistory: [],
    currentStage: 4, // 1 to 4
    dates: {
      submitted: "Nov 18, 2026",
      review: "Nov 19, 2026",
      response: "Nov 24, 2026",
      delivered: "Delivered",
    },
  });

  const handleTrack = useCallback(async (searchTarget) => {
    const target = (searchTarget ?? refInputRef.current).trim();
    if (!target) return;
    setLoading(true);
    setTrackNotice("");

    try {
      const res = await fetch(
        `/api/applications?ref=${encodeURIComponent(target)}&ts=${Date.now()}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      const serverItem =
        res.ok && data
          ? Array.isArray(data)
            ? data[0]
            : data.application || data
          : null;
      const localMatch = getLocalSyncedApplications().find(
        (a) => a.referenceNumber?.toLowerCase() === target.toLowerCase()
      );
      const resolvedItem =
        serverItem && serverItem.referenceNumber ? serverItem : localMatch;

      if ((!serverItem || !serverItem.referenceNumber) && localMatch) {
        fetch("/api/applications/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ applications: [localMatch] }),
        }).catch(() => {});
      }

      if (resolvedItem) {
        const item = resolvedItem;
        if (item && item.referenceNumber) {
          let stage = 1;
          if (
            [
              "Under Review",
              "Officer Assigned",
              "Department Identification",
              "Awaiting Clarification",
              "Transferred",
              "In Progress",
              "AI Analysis",
            ].includes(item.status)
          ) {
            stage = 2;
          } else if (
            [
              "Draft Prepared",
              "Response Prepared",
              "Awaiting Approval",
              "Under Final Approval",
              "Appeal Filed",
            ].includes(item.status)
          ) {
            stage = 3;
          } else if (
            ["Response Sent", "Completed", "Resolved"].includes(item.status)
          ) {
            stage = 4;
          }

          const filingDateStr = item.filingDate
            ? new Date(item.filingDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Nov 18, 2026";

          const updatedDateStr = item.updatedAt
            ? new Date(item.updatedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Nov 19, 2026";

          setAppData({
            id: item.id || "",
            ref: item.referenceNumber,
            subject: item.subject || "RTI Application",
            department: item.department || "Public Works Department",
            assignedOfficerName: item.assignedOfficerName || "",
            status: item.status || "Submitted",
            clarificationResponse: item.clarificationResponse || "",
            officialResponse: item.officialResponse || null,
            statusHistory: Array.isArray(item.statusHistory) ? item.statusHistory : [],
            rawApplication: item,
            currentStage: stage,
            dates: {
              submitted: filingDateStr,
              review: stage >= 2 ? updatedDateStr : "Pending Review",
              response:
                stage >= 3
                  ? updatedDateStr
                  : "Expected within 30 days",
              delivered: stage >= 4 ? "Delivered" : "In Progress",
            },
          });
          return;
        }
      }

      setTrackNotice(
        data?.error ||
          `No filing found matching "${target}". Showing reference status preview.`
      );
      // Fallback
      setAppData({
        id: "",
        ref: target,
        subject: "RTI Application",
        department: "Public Authority",
        assignedOfficerName: "",
        status: "Submitted",
        clarificationResponse: "",
        officialResponse: null,
        statusHistory: [],
        currentStage: 1,
        dates: {
          submitted: "Nov 18, 2026",
          review: "Nov 19, 2026",
          response: "Expected within 30 days",
          delivered: "Pending Dispatch",
        },
      });
    } catch (e) {
      console.error("Track failed:", e);
      setTrackNotice("Unable to reach server — showing cached reference status.");
      setAppData({
        ref: target,
        subject: "RTI Application",
        department: "Public Authority",
        status: "Submitted",
        currentStage: 1,
        dates: {
          submitted: "Nov 18, 2026",
          review: "Nov 19, 2026",
          response: "Expected by Dec 18, 2026",
          delivered: "Pending Dispatch",
        },
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch all applications filed by the user and handle initial tracking
  useEffect(() => {
    let isMounted = true;
    async function initTrack() {
      if (initialRef) {
        handleTrack(initialRef);
      }
      try {
        const res = await fetch(`/api/applications?ts=${Date.now()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (isMounted && res.ok && Array.isArray(data)) {
          const merged = await mergeAndRehydrateApplications(data, {
            role: "CITIZEN",
          });
          if (!isMounted) return;
          setUserApplications(merged);
          if (!initialRef && merged.length > 0) {
            const first = merged[0];
            setRefInput(first.referenceNumber);
            handleTrack(first.referenceNumber);
          }
        }
      } catch (err) {
        console.error("Failed to load user applications:", err);
      }
    }
    initTrack();

    const unsubscribe = subscribeApplicationSync(() => {
      if (isMounted && refInputRef.current) {
        handleTrack(refInputRef.current);
      }
    });
    const onFocus = () => {
      if (isMounted && refInputRef.current) {
        handleTrack(refInputRef.current);
      }
    };
    window.addEventListener("focus", onFocus);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener("focus", onFocus);
    };
  }, [initialRef, handleTrack]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filter applications by search query in the dropdown
  const filteredApps = userApplications.filter((app) => {
    if (!refInput) return true;
    const q = refInput.toLowerCase().trim();
    return (
      (app.referenceNumber && app.referenceNumber.toLowerCase().includes(q)) ||
      (app.subject && app.subject.toLowerCase().includes(q)) ||
      (app.department && app.department.toLowerCase().includes(q))
    );
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case "Response Sent":
      case "Completed":
      case "Resolved":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Under Review":
      case "Officer Assigned":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Draft Prepared":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      default:
        return "bg-blue-50 text-blue-700 border-blue-200";
    }
  };

  const latestClarifyEntry = [...(appData.statusHistory || [])]
    .reverse()
    .find((h) => h.status === "Awaiting Clarification");

  const handleSubmitClarification = async (e) => {
    e.preventDefault();
    if (!appData.id) return;
    const trimmed = clarifyReply.trim();
    if (trimmed.length < 10) {
      setClarifyFeedback({
        type: "error",
        message: "Please write at least 10 characters addressing the PIO's clarification request.",
      });
      return;
    }

    setSendingClarify(true);
    setClarifyFeedback({ type: "", message: "" });
    try {
      const res = await fetch(`/api/applications/${appData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clarificationReply: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClarifyFeedback({
          type: "error",
          message: data.error || "Unable to submit clarification reply.",
        });
      } else {
        publishApplicationSync(data.application);
        setClarifyReply("");
        setClarifyFeedback({
          type: "success",
          message:
            "Clarification sent to the Public Information Officer. Your RTI is back Under Review.",
        });
        await handleTrack(data.application.referenceNumber);
      }
    } catch {
      setClarifyFeedback({
        type: "error",
        message: "Network error while sending clarification. Please try again.",
      });
    } finally {
      setSendingClarify(false);
    }
  };

  return (
    <div className="space-y-6 pt-2">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {t("trackHeading")}
        </h1>
        <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">
          {t("trackSub")}
        </p>
      </div>

      {/* Large Pill Search Bar with Dropdown Auto-Suggest */}
      {trackNotice && (
        <div className="max-w-2xl rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2 text-xs font-medium text-amber-800">
          {trackNotice}
        </div>
      )}
      <div ref={dropdownRef} className="relative max-w-2xl z-30">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setIsDropdownOpen(false);
            handleTrack();
          }}
        >
          <div className="relative flex items-center rounded-full border border-slate-200/90 bg-white p-1.5 shadow-xs transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
            <Search className="ml-3.5 h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={refInput}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setRefInput(e.target.value);
                setIsDropdownOpen(true);
              }}
              placeholder="Enter Application Number (e.g. RTI-2026-PWD-6170)"
              className="w-full bg-transparent px-3 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            {userApplications.length > 0 && (
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="p-1 mr-1 text-slate-400 hover:text-slate-600 transition"
                title="Show my RTI applications"
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#1D63ED] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>{t("trackBtn")}</span>
            </button>
          </div>
        </form>

        {/* Dropdown Menu showing all RTIs filed by the user */}
        {isDropdownOpen && (
          <div className="absolute left-0 right-0 top-full mt-2 max-h-72 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/95 p-2 shadow-xl backdrop-blur-md z-50">
            <div className="px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between border-b border-slate-100 mb-1">
              <span>Your Filed RTI Applications ({filteredApps.length})</span>
              <span className="text-[9.5px] font-normal lowercase text-slate-400">
                select to track
              </span>
            </div>

            {filteredApps.length > 0 ? (
              <ul className="space-y-1">
                {filteredApps.map((item) => (
                  <li key={item.id || item.referenceNumber}>
                    <button
                      type="button"
                      onClick={() => {
                        setRefInput(item.referenceNumber);
                        setIsDropdownOpen(false);
                        handleTrack(item.referenceNumber);
                      }}
                      className="group flex w-full items-start justify-between rounded-xl p-2.5 text-left text-xs transition hover:bg-blue-50/80 cursor-pointer"
                    >
                      <div className="flex items-start gap-2.5 min-w-0 pr-3">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 group-hover:bg-[#1D63ED] group-hover:text-white transition-colors">
                          <FileText className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-900 group-hover:text-[#1D63ED] transition-colors truncate">
                            {item.referenceNumber}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate mt-0.5">
                            {item.subject}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {item.department || "Public Works Department"} &bull;{" "}
                            {item.filingDate
                              ? new Date(item.filingDate).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })
                              : "Nov 18, 2026"}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold border ${getStatusBadge(
                            item.status
                          )}`}
                        >
                          {item.status || "Submitted"}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 text-center text-xs text-slate-500">
                No matching RTI applications found.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Track Progress Card with Stepper & 3D Illustration */}
      <div className="rounded-2xl border border-white/80 bg-white/95 p-6 sm:p-7 shadow-xs backdrop-blur-xs relative overflow-hidden">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
          {/* Left Stepper Column */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Application Details
                </span>
                <h2 className="text-sm font-bold text-slate-900">
                  {appData.ref} &bull; {appData.subject}
                </h2>
                <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3 w-3 text-slate-400" />
                    {appData.department}
                  </span>
                  <span>&bull;</span>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold border ${getStatusBadge(
                      appData.status
                    )}`}
                  >
                    {appData.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Stepper with Checkpoints */}
            <div className="relative pt-2 pb-4">
              {/* Horizontal line */}
              <div className="absolute top-5 left-4 right-4 h-1 bg-slate-200 -z-0">
                <div
                  className="h-full bg-[#1D63ED] transition-all duration-500"
                  style={{
                    width:
                      appData.currentStage === 1
                        ? "0%"
                        : appData.currentStage === 2
                        ? "33%"
                        : appData.currentStage === 3
                        ? "66%"
                        : "100%",
                  }}
                />
              </div>

              {/* Steps grid */}
              <div className="relative z-10 flex justify-between items-start">
                {/* Step 1: Application Submitted */}
                <div className="flex flex-col items-center text-center max-w-[90px] sm:max-w-[120px]">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${
                      appData.currentStage >= 1
                        ? "bg-[#1D63ED]"
                        : "bg-slate-300"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-800">
                    Application Submitted
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-slate-400">
                    {appData.dates.submitted}
                  </div>
                </div>

                {/* Step 2: Under Review */}
                <div className="flex flex-col items-center text-center max-w-[90px] sm:max-w-[120px]">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${
                      appData.currentStage >= 2
                        ? "bg-[#1D63ED]"
                        : "bg-slate-300"
                    }`}
                  >
                    {appData.currentStage >= 2 ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <span className="text-[10px]">2</span>
                    )}
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-800">
                    Under Review
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-slate-400">
                    {appData.dates.review}
                  </div>
                </div>

                {/* Step 3: Response Ready */}
                <div className="flex flex-col items-center text-center max-w-[90px] sm:max-w-[120px]">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${
                      appData.currentStage >= 3
                        ? "bg-[#1D63ED]"
                        : "bg-slate-300"
                    }`}
                  >
                    {appData.currentStage >= 3 ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <span className="text-[10px]">3</span>
                    )}
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-800">
                    Response Ready
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-slate-400">
                    {appData.dates.response}
                  </div>
                </div>

                {/* Step 4: Delivered */}
                <div className="flex flex-col items-center text-center max-w-[90px] sm:max-w-[120px]">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${
                      appData.currentStage >= 4
                        ? "bg-[#1D63ED]"
                        : "bg-slate-200 text-slate-400 border border-slate-300"
                    }`}
                  >
                    {appData.currentStage >= 4 ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <div className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    )}
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-800">
                    Delivered
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-slate-400">
                    {appData.dates.delivered}
                  </div>
                </div>
              </div>
            </div>

            {/* India Post Speed Post Dispatch & Appeal Bridge */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1D63ED] text-white">
                    <Truck className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {t("speedPostDispatch")}
                    </div>
                    <div className="text-[10.5px] text-slate-500 font-mono">
                      Consignment #ED
                      {appData.ref.replace(/\D/g, "").padEnd(9, "4").slice(0, 9)}IN
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                    appData.currentStage >= 3
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {appData.currentStage >= 4
                    ? "Delivered to Citizen"
                    : appData.currentStage === 3
                    ? "In Transit via Speed Post"
                    : "Awaiting Physical Dispatch"}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-100">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFormAOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#1D63ED]" />
                    <span>{t("downloadFormA")}</span>
                  </button>

                  {isOfficerVerificationCompleted(appData.rawApplication) && (
                    <button
                      type="button"
                      onClick={() => downloadVerifiedReport(appData.rawApplication)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800 shadow-2xs hover:bg-emerald-600 hover:text-white transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Verified Report</span>
                    </button>
                  )}
                </div>

                <Link
                  href={`/citizen/appeals?ref=${encodeURIComponent(appData.ref)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C3273] px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:bg-[#143B78] transition"
                >
                  <Scale className="h-3.5 w-3.5 text-amber-300" />
                  <span>{t("fileFirstAppeal")}</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right 3D Clipboard & Clock Illustration */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end items-center">
            <div className="relative h-44 w-44 sm:h-56 sm:w-56 lg:h-72 lg:w-72 transition-transform hover:scale-105">
              <Image
                src="/images/dashboard/clipboard-clock.png"
                alt="Track Status Clipboard with Clock"
                fill
                sizes="(max-width: 640px) 224px, (max-width: 1024px) 256px, 288px"
                className="object-contain filter drop-shadow-lg"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Citizen Clarification Request / Response Card (Section 5(3)) */}
      {(appData.status === "Awaiting Clarification" ||
        appData.clarificationResponse ||
        clarifyFeedback.message) && (
        <div
          className={`rounded-2xl border p-5 sm:p-6 shadow-xs backdrop-blur-xs space-y-3 ${
            appData.status === "Awaiting Clarification"
              ? "border-amber-300 bg-amber-50/90"
              : "border-emerald-200 bg-emerald-50/80"
          }`}
        >
          {clarifyFeedback.message && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                clarifyFeedback.type === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : "border-emerald-300 bg-white text-emerald-800"
              }`}
            >
              {clarifyFeedback.message}
            </div>
          )}

          {appData.status === "Awaiting Clarification" && appData.id && (
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <MessageSquareWarning className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Clarification Requested by PIO (Section 5(3))
                  </h3>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Requested by{" "}
                    <strong>
                      {latestClarifyEntry?.updatedBy ||
                        appData.assignedOfficerName ||
                        "Public Information Officer"}
                    </strong>
                  </p>
                  <div className="mt-2 rounded-xl border border-amber-200 bg-white p-3 text-xs sm:text-sm text-slate-800">
                    {latestClarifyEntry?.remarks
                      ? latestClarifyEntry.remarks.replace(
                          /^Clarification Requested:\s*/i,
                          ""
                        )
                      : "The assigned PIO requires additional specifics (such as ward/block number, document period, or record reference) to process your RTI."}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmitClarification} className="space-y-2.5">
                <label className="block text-xs font-bold text-amber-950">
                  Your Clarification Reply (Sent Directly to Assigned PIO Desk)
                </label>
                <textarea
                  rows={3}
                  required
                  value={clarifyReply}
                  onChange={(e) => setClarifyReply(e.target.value)}
                  placeholder="Provide exact dates, ward/locality numbers, or document particulars requested above (min 10 chars)..."
                  className="w-full rounded-xl border border-amber-300 bg-white p-3 text-xs sm:text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={sendingClarify}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-700 disabled:opacity-50"
                  >
                    {sendingClarify ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {sendingClarify
                        ? "Submitting Clarification..."
                        : "Submit Clarification to PIO"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {appData.clarificationResponse &&
            appData.status !== "Awaiting Clarification" && (
              <div className="flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-emerald-900">
                    Your Submitted Clarification (Delivered to PIO)
                  </p>
                  <p className="mt-1 text-slate-700">
                    {appData.clarificationResponse}
                  </p>
                </div>
              </div>
            )}
        </div>
      )}

      {/* Official PIO Reply Card (When Sent) */}
      {appData.officialResponse?.status === "Sent" && (
        <div className="rounded-2xl border border-emerald-200 bg-white/95 p-5 sm:p-6 shadow-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-[#102A43] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Official Section 7(1) PIO Response Issued
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-emerald-700">
                Approved by {appData.officialResponse.approvedBy || appData.assignedOfficerName || "PIO"}
              </span>
              {appData.rawApplication && (
                <button
                  type="button"
                  onClick={() => downloadVerifiedReport(appData.rawApplication)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 transition"
                >
                  <Download className="h-3 w-3" />
                  <span>Download Report</span>
                </button>
              )}
            </div>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-900">
            {appData.officialResponse.subject}
          </p>
          <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
            {appData.officialResponse.pointWiseResponse ||
              appData.officialResponse.responseText}
          </p>
        </div>
      )}

      {/* Live Audit Milestones */}
      {Array.isArray(appData.statusHistory) && appData.statusHistory.length > 0 && (
        <div className="rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Case Audit Timeline ({appData.statusHistory.length} updates)
          </h3>
          <div className="space-y-2">
            {[...appData.statusHistory].reverse().map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#102A43]">{entry.status}</span>
                    <span className="text-slate-400">&bull;</span>
                    <span className="text-slate-600">{entry.updatedBy}</span>
                  </div>
                  <p className="text-slate-600">{entry.remarks}</p>
                </div>
                <span className="font-mono text-[10.5px] text-slate-400">
                  {entry.createdAt
                    ? new Date(entry.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <FormAPrintModal
        open={formAOpen}
        onClose={() => setFormAOpen(false)}
        department={appData.department}
        publicAuthority={appData.rawApplication?.publicAuthority}
        subject={appData.subject}
        questions={appData.rawApplication?.question}
        referenceNumber={appData.ref}
        applicantName={appData.rawApplication?.citizenName || "Citizen Applicant"}
        fatherName={appData.rawApplication?.citizenFatherName}
        address={appData.rawApplication?.citizenAddress}
        state={appData.rawApplication?.citizenState}
        district={appData.rawApplication?.citizenDistrict}
        pinCode={appData.rawApplication?.citizenPinCode}
        mobileNumber={appData.rawApplication?.citizenMobile}
        email={appData.rawApplication?.citizenEmail}
        dateStr={appData.rawApplication?.applicationDate || appData.dates?.submitted}
      />
    </div>
  );
}

export default function CitizenTrackPage() {
  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <Suspense fallback={<div className="p-8 text-xs text-slate-500">Loading tracker...</div>}>
        <TrackContent />
      </Suspense>
    </RoleShell>
  );
}
