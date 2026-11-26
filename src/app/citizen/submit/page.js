"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Star,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Printer,
  Wand2,
} from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { VoiceMicButton } from "@/components/ui/voice-mic-button";
import { FormAPrintModal } from "@/components/forms/form-a-print-modal";
import { useLanguage } from "@/components/providers/language-provider";

const DEPARTMENTS = [
  "Ministry of Road Transport & Highways",
  "Ministry of Education / Higher Education",
  "Ministry of Health & Family Welfare",
  "Ministry of Railways",
  "Ministry of Rural Development",
  "Public Works Department (PWD)",
  "Municipal Corporation / Urban Development",
  "Ministry of Consumer Affairs & Public Distribution",
];

const SUGGESTIONS = {
  "Ministry of Road Transport & Highways": [
    "Details of road construction in your area",
    "Expenditure details & contractor breakdown",
    "Project completion timeline & delay penalties",
  ],
  "Ministry of Education / Higher Education": [
    "Annual budget allocation vs expenditure",
    "Teacher-to-student ratio across institutions",
    "Status of pending scholarship disbursement",
  ],
  "Ministry of Health & Family Welfare": [
    "Availability of essential medicines in district hospitals",
    "Approved staff vacancies and sanctioned posts",
    "Funds allocated for public health infrastructure",
  ],
};

function runClientFallbackScan(subject, question) {
  const full = `${subject} ${question}`.trim();
  const suggestions = [];
  const exemptionRisks = [];
  let score = 100;
  let reframedQuestion = null;

  if (question.trim().length < 35) {
    score -= 15;
    suggestions.push(
      "Expand your query with exact record names (e.g. tender register, sanction order, inspection report) so the PIO can locate files quickly."
    );
  }
  if (!/\b(20\d{2}|fy|month|year|between|from)\b/i.test(question)) {
    score -= 12;
    suggestions.push("Mention a clear financial year or date range (e.g. FY 2025-26).");
  }
  if (/^\s*(why|how come|explain why)\b/i.test(question) || /\bwhy did\b/i.test(question)) {
    score -= 20;
    suggestions.push(
      "Section 2(f) Notice: PIOs supply documented records/orders, not subjective reasons ('why')."
    );
    const cleaned = question
      .replace(/^(why did|why was|why is|why are|why|explain why)\s+/i, "")
      .replace(/\?+$/, "")
      .trim();
    reframedQuestion = `1. Provide certified copies of official orders, inspection memos, and file notings recorded regarding: ${cleaned || subject}.\n2. Provide sanctioned budget allocation and action-taken report for FY 2025-26.`;
  }
  if (/\b(army|defence|missile|classified|aadhaar|pan number|trade secret|ongoing criminal)\b/i.test(full)) {
    score -= 18;
    exemptionRisks.push({
      section: "Section 8(1)",
      risk: "High",
      warning:
        "Contains sensitive terms that may trigger Section 8(1) refusal (privacy, security, or active probe). Request public expenditure summaries instead.",
    });
    if (!reframedQuestion) {
      reframedQuestion = `1. Provide non-exempt public expenditure summaries and compliance status reports regarding ${subject || "this matter"}.\n2. Under Section 10 Severability, sever any confidential third-party identifiers.`;
    }
  }
  if (suggestions.length === 0 && exemptionRisks.length === 0) {
    suggestions.push("Clear Section 6(1) record specification with zero Section 8/9 exemption risks detected.");
  }

  return {
    readinessScore: Math.max(35, score),
    status: score >= 85 ? "Strong Filing" : score >= 65 ? "Needs Minor Details" : "Exemption / Clarity Risk",
    suggestions,
    exemptionRisks,
    reframedQuestion,
  };
}

export default function FileRTIPage() {
  const { data: session } = useSession();
  const { t, lang } = useLanguage();

  const [step, setStep] = useState(1);
  const [department, setDepartment] = useState("Ministry of Road Transport & Highways");
  const [query, setQuery] = useState("");
  const [questions, setQuestions] = useState("");
  const [generating, setGenerating] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedRef, setSubmittedRef] = useState(null);
  const [formAModalOpen, setFormAModalOpen] = useState(false);

  const currentSuggestions =
    SUGGESTIONS[department] || SUGGESTIONS["Ministry of Road Transport & Highways"];

  const handleGenerateAI = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/draft-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: query || department,
          department,
          type: "citizen_query",
        }),
      });
      const data = await res.json();
      if (data?.draft) {
        setQuestions(data.draft);
      } else {
        setQuestions(
          `1. Certified copy of work order and tender sanctioned for the project under ${department}.\n2. Total budget allocated, funds released, and expenditure incurred to date.\n3. Scheduled date of completion and reasons recorded for any ongoing delays.\n4. Names and designations of the inspecting officers responsible for quality certification.`
        );
      }
      setScanResult(null);
      setStep(2);
    } catch {
      setQuestions(
        `1. Certified copy of work order and tender sanctioned for the project under ${department}.\n2. Total budget allocated, funds released, and expenditure incurred to date.\n3. Scheduled date of completion and reasons recorded for any ongoing delays.\n4. Names and designations of the inspecting officers responsible for quality certification.`
      );
      setScanResult(null);
      setStep(2);
    } finally {
      setGenerating(false);
    }
  };

  const handleScanCompliance = async () => {
    setScanning(true);
    const subjectText = query || `RTI regarding ${department}`;
    const qText = questions || query;
    try {
      const res = await fetch("/api/ai/quality-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subjectText, question: qText }),
      });
      if (res.ok) {
        const data = await res.json();
        setScanResult(data);
      } else {
        setScanResult(runClientFallbackScan(subjectText, qText));
      }
    } catch {
      setScanResult(runClientFallbackScan(subjectText, qText));
    } finally {
      setScanning(false);
    }
  };

  const handleSubmitRTI = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const refNo = `RTI-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: query.trim() || `RTI Application regarding ${department}`,
          department,
          question:
            questions.trim() ||
            "1. Provide certified copies of official records and sanctioned work orders for FY 2025-26.",
          referenceNumber: refNo,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSubmittedRef(data.referenceNumber || data.application?.referenceNumber || refNo);
      } else {
        setSubmitError(
          data.error || "Unable to submit RTI application. Please verify your inputs."
        );
      }
    } catch {
      setSubmitError("Network error while filing RTI application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <div className="space-y-6 pt-2">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {t("fileRtiHeading")}
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">
            {t("fileRtiSub")}
          </p>
        </div>

        {/* 3-Step Stepper */}
        <div className="mx-auto flex max-w-xl items-center justify-center gap-3 sm:gap-6 py-2">
          {/* Step 1: Details */}
          <div className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                step >= 1
                  ? "bg-[#1D63ED] text-white shadow-xs"
                  : "border border-slate-300 text-slate-400"
              }`}
            >
              1
            </div>
            <span className={`text-xs font-semibold ${step >= 1 ? "text-slate-900" : "text-slate-400"}`}>
              {t("stepDetails")}
            </span>
          </div>

          <div className={`h-0.5 w-8 sm:w-20 transition-colors ${step >= 2 ? "bg-[#1D63ED]" : "bg-slate-200"}`} />

          {/* Step 2: Questions */}
          <div className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                step >= 2
                  ? "bg-[#1D63ED] text-white shadow-xs"
                  : "border border-slate-300 text-slate-400 bg-white"
              }`}
            >
              2
            </div>
            <span className={`text-xs font-semibold ${step >= 2 ? "text-slate-900" : "text-slate-400"}`}>
              {t("stepQuestions")}
            </span>
          </div>

          <div className={`h-0.5 w-8 sm:w-20 transition-colors ${step >= 3 ? "bg-[#1D63ED]" : "bg-slate-200"}`} />

          {/* Step 3: Review */}
          <div className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                step >= 3
                  ? "bg-[#1D63ED] text-white shadow-xs"
                  : "border border-slate-300 text-slate-400 bg-white"
              }`}
            >
              3
            </div>
            <span className={`text-xs font-semibold ${step >= 3 ? "text-slate-900" : "text-slate-400"}`}>
              {t("stepReview")}
            </span>
          </div>
        </div>

        {/* Success Modal / State */}
        {submittedRef ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center max-w-lg mx-auto">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-3">
              <Check className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">RTI Successfully Filed!</h2>
            <p className="mt-1 text-xs text-slate-600">
              Your application has been registered with reference number:
            </p>
            <div className="mt-3 text-lg font-black tracking-wider text-[#1D63ED] bg-white rounded-xl py-2 px-4 inline-block border border-blue-200 shadow-2xs">
              {submittedRef}
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setFormAModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-[#1D63ED] shadow-2xs hover:bg-blue-50"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{t("downloadFormA")}</span>
              </button>
              <Link
                href={`/citizen/track?ref=${encodeURIComponent(submittedRef)}`}
                className="rounded-xl bg-[#1D63ED] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
              >
                {t("trackStatus")}
              </Link>
              <Link
                href="/citizen/dashboard"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("dashboard")}
              </Link>
            </div>
          </div>
        ) : (
          /* 2-Column Content Layout */
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* Left Form Card */}
            <div className="lg:col-span-7 rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xs backdrop-blur-xs">
              {submitError && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {submitError}
                </div>
              )}
              {step === 1 && (
                <div className="space-y-4">
                  {/* Select Department */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      {t("selectDept")}
                    </label>
                    <div className="relative">
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute right-3.5 top-3 text-slate-400 text-xs">
                        ▼
                      </div>
                    </div>
                  </div>

                  {/* Your Query (Optional) + Voice Mic */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="text-xs font-bold text-slate-800">
                        {t("yourQuery")}
                      </label>
                      <div className="flex items-center gap-2">
                        <VoiceMicButton
                          lang={lang}
                          onTranscript={(spoken) =>
                            setQuery((prev) => `${prev ? prev + " " : ""}${spoken}`.slice(0, 500))
                          }
                        />
                        <span className="text-[11px] text-slate-400">{query.length}/500</span>
                      </div>
                    </div>
                    <textarea
                      rows={4}
                      maxLength={500}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Describe what information you need or tap Speak..."
                      className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 resize-none"
                    />
                  </div>

                  {/* Generate with AI Button */}
                  <div>
                    <button
                      type="button"
                      onClick={handleGenerateAI}
                      disabled={generating}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
                    >
                      {generating ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Generating with AI...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-purple-200" />
                          <span>{t("generateWithAi")}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="block text-xs font-bold text-slate-800">
                        Specific Questions for Public Information Officer
                      </label>
                      <VoiceMicButton
                        lang={lang}
                        onTranscript={(spoken) =>
                          setQuestions((prev) => `${prev ? prev + "\n" : ""}${spoken}`)
                        }
                      />
                    </div>
                    <textarea
                      rows={6}
                      value={questions}
                      onChange={(e) => {
                        setQuestions(e.target.value);
                        setScanResult(null);
                      }}
                      placeholder="Enter numbered questions to be asked under Section 6(1)..."
                      className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 p-3 text-xs font-medium text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 leading-relaxed resize-none"
                    />
                  </div>

                  {/* Section 8 & 9 + 2(f) Exemption Risk Scanner */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleScanCompliance}
                      disabled={scanning}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/80 px-3.5 py-2 text-xs font-bold text-[#0C3273] hover:bg-blue-100 transition disabled:opacity-50"
                    >
                      {scanning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5 text-[#1D63ED]" />
                      )}
                      <span>{scanning ? "Scanning..." : t("scanCompliance")}</span>
                    </button>
                    <span className="text-[10.5px] text-slate-400">
                      Checks Section 8/9 exemptions &amp; Section 2(f) wording
                    </span>
                  </div>

                  {scanResult && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">
                          AI Compliance Score:{" "}
                          <span
                            className={
                              scanResult.readinessScore >= 85
                                ? "text-emerald-600"
                                : scanResult.readinessScore >= 65
                                ? "text-amber-600"
                                : "text-rose-600"
                            }
                          >
                            {scanResult.readinessScore}/100 ({scanResult.status})
                          </span>
                        </span>
                      </div>

                      {Array.isArray(scanResult.exemptionRisks) &&
                        scanResult.exemptionRisks.map((risk, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50/90 p-2.5 text-[11px] text-rose-800"
                          >
                            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                            <div>
                              <span className="font-bold">
                                {risk.section} ({risk.risk} Risk):
                              </span>{" "}
                              {risk.warning}
                            </div>
                          </div>
                        ))}

                      <ul className="space-y-1 text-[11px] text-slate-600">
                        {scanResult.suggestions?.map((s, idx) => (
                          <li key={idx}>• {s}</li>
                        ))}
                      </ul>

                      {scanResult.reframedQuestion && (
                        <div className="pt-1 border-t border-slate-200">
                          <button
                            type="button"
                            onClick={() => {
                              setQuestions(scanResult.reframedQuestion);
                              setScanResult(null);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D63ED] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 transition"
                          >
                            <Wand2 className="h-3 w-3" />
                            <span>Apply Suggested Record-Safe Reframe</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-800">
                        Application Summary
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormAModalOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D63ED] hover:bg-blue-50 transition"
                      >
                        <Printer className="h-3 w-3" />
                        <span>Preview Form A (PDF)</span>
                      </button>
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Public Authority:</strong> {department}
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Subject:</strong> {query || "Information Request under Section 6(1)"}
                    </div>
                    <div className="text-xs text-slate-600 whitespace-pre-line border-t border-blue-100 pt-2">
                      <strong>Questions:</strong>
                      <br />
                      {questions || "Specific details regarding sanctioned work and expenditures."}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Navigation Buttons */}
              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  disabled={step === 1}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (step === 1 && !questions) {
                        setQuestions(
                          `1. Details of sanctioned works in the designated sector for FY 2025-26.\n2. Total expenditure allocated and actual payments made.\n3. Certified copy of completion certificate and quality audit report.`
                        );
                      }
                      setStep((s) => Math.min(3, s + 1));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D63ED] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
                  >
                    Next <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitRTI}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D63ED] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Filing...</span>
                      </>
                    ) : (
                      <>
                        <span>{t("submitRti")}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Right AI Suggestion Card */}
            <div className="lg:col-span-5 rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xs backdrop-blur-xs relative overflow-hidden">
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D63ED]">
                  <Star className="h-3.5 w-3.5 fill-[#1D63ED]" />
                  <span>AI Suggestion</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </div>

              <p className="mt-2 text-xs font-medium text-slate-700">
                Ask specific questions like:
              </p>

              <div className="mt-3 flex flex-col-reverse sm:flex-row items-center sm:items-end justify-between gap-3">
                <ul className="space-y-2 text-xs text-slate-600 flex-1">
                  {currentSuggestions.map((sug, i) => (
                    <li
                      key={i}
                      className="cursor-pointer hover:text-blue-600 transition"
                      onClick={() => {
                        setQuery(sug);
                      }}
                    >
                      • {sug}
                    </li>
                  ))}
                </ul>

                {/* 3D Checklist Illustration */}
                <div className="relative h-32 w-28 sm:h-40 sm:w-36 shrink-0 transition-transform hover:scale-105">
                  <Image
                    src="/images/dashboard/clipboard-pencil.png"
                    alt="Checklist icon"
                    fill
                    sizes="(max-width: 640px) 112px, 144px"
                    className="object-contain filter drop-shadow-md"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Printable Official Form A (Section 6(1)) Modal */}
      <FormAPrintModal
        open={formAModalOpen}
        onClose={() => setFormAModalOpen(false)}
        department={department}
        subject={query || `RTI Application regarding ${department}`}
        questions={questions}
        referenceNumber={submittedRef || "DRAFT-SECTION-6(1)"}
        applicantName={session?.user?.name || "Citizen Applicant"}
      />
    </RoleShell>
  );
}
