"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  User,
  UserCheck,
  Wand2,
} from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { VoiceMicButton } from "@/components/ui/voice-mic-button";
import { FormAPrintModal } from "@/components/forms/form-a-print-modal";
import { useLanguage } from "@/components/providers/language-provider";
import { publishApplicationSync } from "@/lib/realtime-sync";
import { ROUTING_DEPARTMENTS, analyzeKeywordRouting } from "@/lib/routing-rules";
import {
  DOMAIN_SUGGESTIONS,
  FILING_SECTIONS,
  INDIAN_STATES,
  getTodayIsoClient,
  runClientFallbackScan,
  validateFilingSection,
} from "@/lib/rti-filing-helpers";

const LANGUAGES = ["English", "Hindi", "Regional Language"];

export default function FileRTIPage() {
  const { data: session } = useSession();
  const { t, lang } = useLanguage();

  const clientTodayDate = useSyncExternalStore(
    () => () => {},
    getTodayIsoClient,
    () => ""
  );

  const [step, setStep] = useState(1);
  const [departmentsList, setDepartmentsList] = useState(() =>
    ROUTING_DEPARTMENTS.map((d) => ({
      name: d.name,
      code: d.code,
      publicAuthority: d.publicAuthority,
      keywords: d.keywords,
      primaryOfficer: d.defaultOfficer,
    }))
  );

  // Section 1: Applicant Info & Date
  const [fullNameInput, setFullNameInput] = useState(null);
  const [fatherName, setFatherName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [emailInput, setEmailInput] = useState(null);
  const [applicationDateInput, setApplicationDateInput] = useState(null);

  // Section 2: Address Details
  const [address, setAddress] = useState("");
  const [stateName, setStateName] = useState("Delhi");
  const [district, setDistrict] = useState("New Delhi");
  const [pinCode, setPinCode] = useState("");

  // Section 3: Public Authority & Routing
  const [department, setDepartment] = useState("AUTO");
  const [publicAuthorityInput, setPublicAuthorityInput] = useState(null);
  const [governmentType, setGovernmentType] = useState("State Government");
  const [preferredLanguage, setPreferredLanguage] = useState("English");

  // Section 4: Subject & AI Query
  const [subject, setSubject] = useState("");
  const [shortDetails, setShortDetails] = useState("");
  const [questions, setQuestions] = useState("");
  const [aiImprovements, setAiImprovements] = useState([]);
  const [aiProviderLabel, setAiProviderLabel] = useState("");
  const [generating, setGenerating] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  // Section 5: Processing Options, Evidence Upload & Submit
  const [isLifeOrLiberty, setIsLifeOrLiberty] = useState(false);
  const [isBplExempt, setIsBplExempt] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedApp, setSubmittedApp] = useState(null);
  const [formAModalOpen, setFormAModalOpen] = useState(false);

  const applicantName = fullNameInput ?? session?.user?.name ?? "";
  const applicantEmail = emailInput ?? session?.user?.email ?? "";
  const applicationDate = applicationDateInput ?? clientTodayDate;

  useEffect(() => {
    let active = true;
    fetch("/api/departments", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setDepartmentsList(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const liveRoute = useMemo(
    () =>
      analyzeKeywordRouting({
        subject,
        question: `${shortDetails} ${questions}`.trim(),
        requestedDepartment: department === "AUTO" ? "" : department,
        dynamicDepartments: departmentsList,
      }),
    [subject, shortDetails, questions, department, departmentsList]
  );

  const effectiveDepartment = liveRoute.department;
  const matchedDeptInfo = useMemo(
    () =>
      departmentsList.find(
        (d) => d.name.toLowerCase() === effectiveDepartment.toLowerCase()
      ),
    [departmentsList, effectiveDepartment]
  );

  const effectiveOfficer = useMemo(
    () =>
      matchedDeptInfo?.primaryOfficer ||
      liveRoute.defaultOfficer || {
        name: "Designated Dept PIO",
        department: effectiveDepartment,
      },
    [matchedDeptInfo, liveRoute.defaultOfficer, effectiveDepartment]
  );

  const suggestedPublicAuthority =
    matchedDeptInfo?.publicAuthority ||
    liveRoute.publicAuthority ||
    `Office of the Public Information Officer, ${effectiveDepartment}`;

  const effectivePublicAuthority =
    publicAuthorityInput !== null ? publicAuthorityInput : suggestedPublicAuthority;

  const currentSuggestions =
    DOMAIN_SUGGESTIONS[effectiveDepartment] ||
    DOMAIN_SUGGESTIONS["Public Works Department"];

  const validationPayload = useMemo(
    () => ({
      applicantName,
      mobileNumber,
      applicantEmail,
      applicationDate,
      address,
      stateName,
      district,
      pinCode,
      effectivePublicAuthority,
      subject,
      shortDetails,
      questions,
    }),
    [
      applicantName,
      mobileNumber,
      applicantEmail,
      applicationDate,
      address,
      stateName,
      district,
      pinCode,
      effectivePublicAuthority,
      subject,
      shortDetails,
      questions,
    ]
  );

  const handleOptimizeWithAI = useCallback(async () => {
    if (shortDetails.trim().length < 5 && subject.trim().length < 3) {
      setFormError(
        "Write brief short details (or a topic) in the box below first, then click Optimize with AI."
      );
      return null;
    }

    setFormError("");
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/optimize-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim(),
          shortDetails: shortDetails.trim() || subject.trim(),
          publicAuthority: effectivePublicAuthority.trim(),
          department: department === "AUTO" ? "" : effectiveDepartment,
          district: district.trim(),
          state: stateName.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.optimizedInformation) {
        const nextQuestions = data.optimizedInformation;
        const nextSubject = data.suggestedSubject || subject.trim();
        setQuestions(nextQuestions);
        if (nextSubject) {
          setSubject(nextSubject);
        }
        setAiImprovements(
          Array.isArray(data.improvements) ? data.improvements : []
        );
        setAiProviderLabel(data.provider || "AI RTI Query Optimizer");
        setScanResult(null);
        return { subject: nextSubject, questions: nextQuestions };
      }

      const topic = shortDetails.trim() || subject.trim() || effectiveDepartment;
      const nextSubject =
        subject.trim() ||
        `RTI under Sec 6(1): Records & action report regarding ${topic.slice(0, 90)}`;
      const nextQuestions = `1. Provide certified copies of work orders, official sanctions, and inspection reports held by ${effectivePublicAuthority} regarding "${topic}" (${district}, ${stateName}).\n2. Provide total sanctioned budget, funds released, and expenditure statement for FY 2025-26.\n3. Provide date-wise action-taken report and designation of the accountable supervising officer.`;
      setSubject(nextSubject);
      setQuestions(nextQuestions);
      setAiImprovements([
        "Auto-generated a crisp RTI Subject line from your short input",
        "Structured brief input into formal numbered Section 6(1) record requests",
        `Anchored request to ${effectivePublicAuthority}`,
      ]);
      setAiProviderLabel("Section 6(1) Structured Formatter");
      setScanResult(null);
      return { subject: nextSubject, questions: nextQuestions };
    } catch {
      const topic = shortDetails.trim() || subject.trim() || effectiveDepartment;
      const nextSubject =
        subject.trim() ||
        `RTI under Sec 6(1): Records regarding ${topic.slice(0, 90)}`;
      const nextQuestions = `1. Provide certified copies of official records held by ${effectivePublicAuthority} regarding "${topic}".\n2. Provide expenditure statement and action-taken report for FY 2025-26.`;
      setSubject(nextSubject);
      setQuestions(nextQuestions);
      setAiImprovements([
        "Auto-generated RTI Subject & formal numbered Section 6(1) queries",
      ]);
      setAiProviderLabel("Offline Structured Formatter");
      return { subject: nextSubject, questions: nextQuestions };
    } finally {
      setGenerating(false);
    }
  }, [
    shortDetails,
    subject,
    effectivePublicAuthority,
    department,
    effectiveDepartment,
    district,
    stateName,
  ]);

  const handleScanCompliance = useCallback(async () => {
    setScanning(true);
    const subjectText = subject.trim() || `RTI regarding ${effectiveDepartment}`;
    const qText = questions.trim() || shortDetails.trim() || subjectText;
    try {
      const res = await fetch("/api/ai/quality-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subjectText, question: qText }),
      });
      if (res.ok) {
        setScanResult(await res.json());
      } else {
        setScanResult(runClientFallbackScan(subjectText, qText));
      }
    } catch {
      setScanResult(runClientFallbackScan(subjectText, qText));
    } finally {
      setScanning(false);
    }
  }, [subject, questions, shortDetails, effectiveDepartment]);

  const handleFileUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.document) {
        setDocuments((prev) => [...prev, data.document]);
      } else {
        setFormError(data.error || "Unable to upload document.");
      }
    } catch {
      setFormError("Upload failed. Please retry.");
    } finally {
      setUploading(false);
    }
  }, []);

  const jumpToSection = useCallback(
    (targetStep) => {
      if (targetStep <= step) {
        setFormError("");
        setStep(targetStep);
        return;
      }
      for (let s = 1; s < targetStep; s += 1) {
        const err = validateFilingSection(s, validationPayload);
        if (err) {
          setFormError(err);
          setStep(s);
          return;
        }
      }
      setFormError("");
      setStep(targetStep);
    },
    [step, validationPayload]
  );

  const handleNextStep = useCallback(async () => {
    setFormError("");
    let activeValidationPayload = validationPayload;
    if (
      step === 4 &&
      (!questions.trim() || !subject.trim()) &&
      (shortDetails.trim().length >= 5 || subject.trim().length >= 3)
    ) {
      const optimized = await handleOptimizeWithAI();
      if (optimized) {
        activeValidationPayload = {
          ...validationPayload,
          subject: optimized.subject,
          questions: optimized.questions,
        };
      }
    }
    const err = validateFilingSection(step, activeValidationPayload);
    if (err) {
      setFormError(err);
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  }, [step, questions, shortDetails, subject, handleOptimizeWithAI, validationPayload]);

  const handleSubmitRTI = useCallback(async () => {
    for (let s = 1; s <= 4; s += 1) {
      const err = validateFilingSection(s, validationPayload);
      if (err) {
        setSubmitError(err);
        setStep(s);
        return;
      }
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const finalQuestions =
        questions.trim() ||
        `1. Provide certified copies of official records held by ${effectivePublicAuthority} regarding ${
          shortDetails.trim() || subject.trim()
        }.\n2. Provide expenditure statement and action-taken report for FY 2025-26.`;

      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: applicantName.trim(),
          fatherName: fatherName.trim(),
          address: address.trim(),
          state: stateName.trim(),
          district: district.trim(),
          pinCode: pinCode.trim(),
          mobileNumber: mobileNumber.trim(),
          email: applicantEmail.trim(),
          publicAuthority: effectivePublicAuthority.trim(),
          department: effectiveDepartment,
          governmentType,
          preferredLanguage,
          subject: subject.trim(),
          shortDetails: shortDetails.trim(),
          question: finalQuestions,
          applicationDate,
          isLifeOrLiberty,
          isBplExempt,
          documents,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.application) {
        publishApplicationSync(data.application);
        setSubmittedApp(data.application);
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
  }, [
    validationPayload,
    questions,
    effectivePublicAuthority,
    shortDetails,
    subject,
    applicantName,
    fatherName,
    address,
    stateName,
    district,
    pinCode,
    mobileNumber,
    applicantEmail,
    effectiveDepartment,
    governmentType,
    preferredLanguage,
    applicationDate,
    isLifeOrLiberty,
    isBplExempt,
    documents,
  ]);

  const formADisplayDate = applicationDate
    ? new Date(`${applicationDate}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : undefined;

  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <div className="space-y-5 pt-2">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {t("fileRtiHeading")}
          </h1>
          <p className="mt-1 inline-block rounded-lg bg-white/65 px-2.5 py-0.5 text-xs sm:text-sm font-medium text-slate-600 backdrop-blur-xs">
            Complete the 5-section RTI filing workflow: Applicant Info, Address, Public Authority, Subject &amp; AI Query Optimization, and Review.
          </p>
        </div>

        {/* 5-Section Animated Blue Line & Green Tick Stepper */}
        <div className="rounded-2xl border border-white/90 bg-white/90 px-3 sm:px-5 py-3 shadow-xs backdrop-blur-sm">
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3">
            {FILING_SECTIONS.map((sec, idx) => {
              const isCompleted = step > sec.id;
              const isCurrent = step === sec.id;
              return (
                <div
                  key={sec.id}
                  className={`flex items-center gap-2 sm:gap-3 ${
                    idx < FILING_SECTIONS.length - 1 ? "lg:flex-1" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => jumpToSection(sec.id)}
                    className="flex items-center gap-2 shrink-0 cursor-pointer"
                  >
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                        isCompleted
                          ? "bg-emerald-600 text-white shadow-xs"
                          : isCurrent
                          ? "bg-[#1D63ED] text-white shadow-xs ring-2 ring-blue-200"
                          : "border border-slate-300 text-slate-400 bg-white"
                      }`}
                    >
                      {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : sec.id}
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap transition-colors duration-300 ${
                        isCompleted
                          ? "text-emerald-700"
                          : isCurrent
                          ? "text-slate-900"
                          : "text-slate-600"
                      }`}
                    >
                      {sec.title}
                    </span>
                  </button>

                  {idx < FILING_SECTIONS.length - 1 && (
                    <div className="relative h-0.5 w-6 sm:w-8 lg:w-full lg:min-w-4 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full bg-[#1D63ED] transition-all duration-500 ease-out ${
                          isCompleted ? "w-full" : "w-0"
                        }`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Success Confirmation State */}
        {submittedApp ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center max-w-xl mx-auto space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <Check className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">RTI Successfully Filed!</h2>
              <p className="mt-1 text-xs text-slate-600">
                Registered on {submittedApp.applicationDate || applicationDate} and synced in real time to the designated Department PIO:
              </p>
            </div>
            <div className="text-lg font-black tracking-wider text-[#1D63ED] bg-white rounded-xl py-2 px-4 inline-block border border-blue-200 shadow-2xs">
              {submittedApp.referenceNumber}
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white p-3.5 text-left text-xs space-y-1">
              <p className="text-slate-600">
                <strong>Applicant:</strong> {submittedApp.citizenName}
                {submittedApp.citizenFatherName ? ` (Father: ${submittedApp.citizenFatherName})` : ""}
              </p>
              <p className="text-slate-600">
                <strong>Address:</strong> {submittedApp.citizenAddress}, {submittedApp.citizenDistrict},{" "}
                {submittedApp.citizenState}
                {submittedApp.citizenPinCode ? ` — ${submittedApp.citizenPinCode}` : ""}
              </p>
              <p className="text-slate-600">
                <strong>Public Authority:</strong> {submittedApp.publicAuthority}
              </p>
              <p className="text-slate-600">
                <strong>Routed Department:</strong>{" "}
                <span className="text-[#102A43] font-bold">{submittedApp.department}</span>
              </p>
              <p className="text-slate-600">
                <strong>Assigned Exclusive PIO:</strong>{" "}
                <span className="text-emerald-700 font-bold">
                  {submittedApp.assignedOfficerName}
                </span>
              </p>
              {Array.isArray(submittedApp.aiAnalysis?.matchedKeywords) &&
                submittedApp.aiAnalysis.matchedKeywords.length > 0 && (
                  <p className="text-slate-500">
                    <strong>Matched Word Triggers:</strong>{" "}
                    {submittedApp.aiAnalysis.matchedKeywords.join(", ")}
                  </p>
                )}
            </div>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setFormAModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-[#1D63ED] shadow-2xs hover:bg-blue-50"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{t("downloadFormA")}</span>
              </button>
              <Link
                href={`/citizen/track?ref=${encodeURIComponent(submittedApp.referenceNumber)}`}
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
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* Left Form Card */}
            <div className="lg:col-span-7 rounded-2xl border border-white/80 bg-white/95 p-5 sm:p-6 shadow-xs backdrop-blur-xs">
              {(formError || submitError) && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {submitError || formError}
                </div>
              )}

              {/* SECTION 1: APPLICANT INFO */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-[#1D63ED]" />
                      <h2 className="text-sm font-bold text-slate-900">
                        Section 1: Applicant Info &amp; Filing Date
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">1 of 5</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="rti-fullname" className="block text-xs font-bold text-slate-800 mb-1">
                        Applicant&apos;s Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="rti-fullname"
                        type="text"
                        required
                        value={applicantName}
                        onChange={(e) => {
                          setFullNameInput(e.target.value);
                          setFormError("");
                        }}
                        placeholder="Your full name"
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label htmlFor="rti-fathername" className="block text-xs font-bold text-slate-800 mb-1">
                        Father&apos;s Name <span className="font-normal text-slate-400">(If required)</span>
                      </label>
                      <input
                        id="rti-fathername"
                        type="text"
                        value={fatherName}
                        onChange={(e) => setFatherName(e.target.value)}
                        placeholder="Father's / Guardian's full name"
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label htmlFor="rti-mobile" className="block text-xs font-bold text-slate-800 mb-1">
                        Mobile Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="rti-mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={mobileNumber}
                        onChange={(e) => {
                          setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                          setFormError("");
                        }}
                        placeholder="10-digit contact number"
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label htmlFor="rti-email" className="block text-xs font-bold text-slate-800 mb-1">
                        Email Address <span className="font-normal text-slate-400">(If required)</span>
                      </label>
                      <input
                        id="rti-email"
                        type="email"
                        value={applicantEmail}
                        onChange={(e) => {
                          setEmailInput(e.target.value);
                          setFormError("");
                        }}
                        placeholder="Your email ID"
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label htmlFor="rti-date" className="block text-xs font-bold text-slate-800 mb-1">
                        Date <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="rti-date"
                        type="date"
                        required
                        value={applicationDate}
                        onChange={(e) => {
                          setApplicationDateInput(e.target.value);
                          setFormError("");
                        }}
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-900 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 2: ADDRESS DETAILS */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#1D63ED]" />
                      <h2 className="text-sm font-bold text-slate-900">
                        Section 2: Complete Postal Address &amp; PIN
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">2 of 5</span>
                  </div>

                  <div>
                    <label htmlFor="rti-address" className="block text-xs font-bold text-slate-800 mb-1">
                      Address <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="rti-address"
                      rows={3}
                      required
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        setFormError("");
                      }}
                      placeholder="Your complete postal address (House/Flat No., Street, Locality, Post Office)"
                      className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label htmlFor="rti-state" className="block text-xs font-bold text-slate-800 mb-1">
                        State <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="rti-state"
                        list="indian-states-list"
                        required
                        value={stateName}
                        onChange={(e) => {
                          setStateName(e.target.value);
                          setFormError("");
                        }}
                        placeholder="Your state"
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                      <datalist id="indian-states-list">
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label htmlFor="rti-district" className="block text-xs font-bold text-slate-800 mb-1">
                        District <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="rti-district"
                        type="text"
                        required
                        value={district}
                        onChange={(e) => {
                          setDistrict(e.target.value);
                          setFormError("");
                        }}
                        placeholder="Your district"
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label htmlFor="rti-pincode" className="block text-xs font-bold text-slate-800 mb-1">
                        PIN Code <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="rti-pincode"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={pinCode}
                        onChange={(e) => {
                          setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                          setFormError("");
                        }}
                        placeholder="6-digit postal code"
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 3: PUBLIC AUTHORITY & JURISDICTION */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-[#1D63ED]" />
                      <h2 className="text-sm font-bold text-slate-900">
                        Section 3: Public Authority &amp; Department Lock
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">3 of 5</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="rti-department" className="block text-xs font-bold text-slate-800 mb-1.5">
                        Department Jurisdiction (Word-Locked Router)
                      </label>
                      <div className="relative">
                        <select
                          id="rti-department"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="AUTO">
                            Auto-Detect Department &amp; PIO by Keywords (Recommended)
                          </option>
                          {departmentsList.map((dept) => (
                            <option key={dept.name} value={dept.name}>
                              {dept.name} ({dept.code})
                            </option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute right-3.5 top-3 text-slate-400 text-xs">
                          ▼
                        </div>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="rti-govtype" className="block text-xs font-bold text-slate-800 mb-1.5">
                        Government Level
                      </label>
                      <select
                        id="rti-govtype"
                        value={governmentType}
                        onChange={(e) => setGovernmentType(e.target.value)}
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="State Government">State Government</option>
                        <option value="Central Government">Central Government</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="sm:col-span-2">
                      <label htmlFor="rti-public-authority" className="block text-xs font-bold text-slate-800 mb-1.5">
                        Public Authority <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="rti-public-authority"
                        type="text"
                        required
                        value={effectivePublicAuthority}
                        onChange={(e) => {
                          setPublicAuthorityInput(e.target.value);
                          setFormError("");
                        }}
                        placeholder="Name of the government department or institution"
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label htmlFor="rti-language" className="block text-xs font-bold text-slate-800 mb-1.5">
                        Preferred Language
                      </label>
                      <select
                        id="rti-language"
                        value={preferredLanguage}
                        onChange={(e) => setPreferredLanguage(e.target.value)}
                        className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                      >
                        {LANGUAGES.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Live Word-to-Officer Routing Preview */}
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-3 text-xs text-[#102A43]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <UserCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                        Target Jurisdiction: {effectiveDepartment}
                      </span>
                      <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                        PIO: {effectiveOfficer.name}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      Words entered in Section 4 (like &apos;road&apos;, &apos;school&apos;, &apos;medicine&apos;, &apos;water&apos;, or &apos;electricity&apos;) automatically lock this RTI exclusively to that department&apos;s designated PIO.
                    </p>
                  </div>
                </div>
              )}

              {/* SECTION 4: SUBJECT & AI-OPTIMIZED INFORMATION REQUIRED */}
              {step === 4 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#1D63ED]" />
                      <h2 className="text-sm font-bold text-slate-900">
                        Section 4: Subject &amp; AI Query Optimization
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">4 of 5</span>
                  </div>

                  {/* Step A: First write details in short -> AI generates Subject + Information Required */}
                  <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/35 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="rti-short-details" className="text-xs font-bold text-[#102A43]">
                        Step 1: Write Details in Short (Plain Words)
                      </label>
                      <VoiceMicButton
                        lang={lang}
                        onTranscript={(spoken) =>
                          setShortDetails((prev) => `${prev ? prev + " " : ""}${spoken}`.slice(0, 1000))
                        }
                      />
                    </div>
                    <textarea
                      id="rti-short-details"
                      rows={3}
                      maxLength={1000}
                      value={shortDetails}
                      onChange={(e) => {
                        setShortDetails(e.target.value);
                        setFormError("");
                      }}
                      placeholder="First write what you want in short plain words (e.g. 'Ward 4 road repair started late, want contractor name, total bill and quality test report for 2025')..."
                      className="w-full rounded-xl border border-slate-200/90 bg-white p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 resize-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleOptimizeWithAI}
                        disabled={generating}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
                      >
                        {generating ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Generating Subject &amp; Optimizing Query...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5 text-purple-200" />
                            <span>Optimize with AI (Auto-Generate Subject &amp; Query)</span>
                          </>
                        )}
                      </button>
                      <span className="text-[11px] text-slate-500">
                        Short text &rarr; AI Subject + Sec 6(1) Points
                      </span>
                    </div>
                  </div>

                  {/* Live Word-to-Officer Lock Badge */}
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                      liveRoute.matchedBy === "keyword"
                        ? "border-blue-200 bg-blue-50/80 text-[#102A43]"
                        : "border-slate-200 bg-slate-50/70 text-slate-600"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <UserCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                        Target Jurisdiction: {effectiveDepartment}
                      </span>
                      <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                        PIO: {effectiveOfficer.name}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      {liveRoute.matchedBy === "keyword"
                        ? `Matched word(s): [${liveRoute.matchedKeywords.join(
                            ", "
                          )}] -> Locked strictly to ${effectiveOfficer.name}.`
                        : "Keywords like 'road', 'school', 'medicine', 'water', 'bus', or 'electricity' automatically lock the exact department PIO."}
                    </p>
                  </div>

                  {/* Step B1: AI Auto-Generated Subject */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <label htmlFor="rti-subject" className="text-xs font-bold text-slate-800">
                          Subject <span className="text-rose-500">*</span>{" "}
                          <span className="font-normal text-slate-400">(Auto-generated by AI or editable)</span>
                        </label>
                        {aiProviderLabel && subject.trim() && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                            <Sparkles className="h-2.5 w-2.5" />
                            AI Generated
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <VoiceMicButton
                          lang={lang}
                          onTranscript={(spoken) =>
                            setSubject((prev) => `${prev ? prev + " " : ""}${spoken}`.slice(0, 200))
                          }
                        />
                        <span className="text-[11px] text-slate-400">{subject.length}/200</span>
                      </div>
                    </div>
                    <input
                      id="rti-subject"
                      type="text"
                      maxLength={200}
                      required
                      value={subject}
                      onChange={(e) => {
                        setSubject(e.target.value);
                        setFormError("");
                      }}
                      placeholder="Auto-generated when you click 'Optimize with AI', or enter a short title..."
                      className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  {/* Step B2: Final AI-Optimized Information Required */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="rti-questions" className="text-xs font-bold text-slate-800">
                        Information Required (AI-Optimized Exact Details) <span className="text-rose-500">*</span>
                      </label>
                      {aiProviderLabel && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          {aiProviderLabel}
                        </span>
                      )}
                    </div>

                    {aiImprovements.length > 0 && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-900">
                        <span className="font-bold block mb-1">AI Improvements Applied:</span>
                        <ul className="space-y-0.5 text-emerald-800">
                          {aiImprovements.map((item, idx) => (
                            <li key={idx}>• {item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <textarea
                      id="rti-questions"
                      rows={5}
                      value={questions}
                      onChange={(e) => {
                        setQuestions(e.target.value);
                        setScanResult(null);
                        setFormError("");
                      }}
                      placeholder="Click 'Optimize with AI' above to auto-generate exact numbered Section 6(1) records, or edit them directly here..."
                      className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 p-3 text-xs font-medium text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 leading-relaxed resize-none"
                    />
                  </div>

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

              {/* SECTION 5: SUPPORTING EVIDENCE, FEE PROVISOS & FINAL REVIEW */}
              {step === 5 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#1D63ED]" />
                      <h2 className="text-sm font-bold text-slate-900">
                        Section 5: Options, Evidence &amp; Final Review
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">5 of 5</span>
                  </div>

                  {/* Statutory Options & Document Upload */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isLifeOrLiberty}
                        onChange={(e) => setIsLifeOrLiberty(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-[#1D63ED]"
                      />
                      <span>
                        <strong className="block text-slate-900">48h Life &amp; Liberty (Sec 7(1))</strong>
                        <span className="text-[11px] text-slate-500">Expedited 48-hour SLA proviso</span>
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isBplExempt}
                        onChange={(e) => setIsBplExempt(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-[#1D63ED]"
                      />
                      <span>
                        <strong className="block text-slate-900">BPL Fee Exemption (₹0)</strong>
                        <span className="text-[11px] text-slate-500">Waive standard ₹10 RTI portal fee</span>
                      </span>
                    </label>
                  </div>

                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-700">
                        Supporting Document (Optional — PDF, DOCX, JPG, PNG max 5MB)
                      </span>
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#1D63ED] cursor-pointer hover:bg-blue-50">
                        {uploading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="h-3.5 w-3.5" />
                        )}
                        <span>{uploading ? "Uploading..." : "Attach File"}</span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                          onChange={handleFileUpload}
                        />
                      </label>
                    </div>
                    {documents.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {documents.map((doc) => (
                          <li
                            key={doc.id}
                            className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 border border-slate-200"
                          >
                            <span className="truncate font-medium text-slate-700">{doc.fileName}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setDocuments((prev) => prev.filter((d) => d.id !== doc.id))
                              }
                              className="text-rose-500 hover:text-rose-700 p-0.5"
                              aria-label="Remove attachment"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Verified Summary of Applicant + Address */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs text-slate-700">
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                        <MapPin className="h-3.5 w-3.5 text-[#1D63ED]" />
                        Applicant &amp; Communication Summary
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <Calendar className="h-3 w-3" />
                        Date: {applicationDate}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      <div>
                        <strong>Applicant&apos;s Name:</strong> {applicantName}
                      </div>
                      <div>
                        <strong>Father&apos;s Name:</strong> {fatherName.trim() || "Not provided"}
                      </div>
                      <div>
                        <strong>Mobile Number:</strong> {mobileNumber}
                      </div>
                      <div>
                        <strong>Email Address:</strong> {applicantEmail.trim() || "Not provided"}
                      </div>
                      <div className="sm:col-span-2">
                        <strong>Postal Address:</strong> {address}, {district}, {stateName} — {pinCode}
                      </div>
                    </div>
                  </div>

                  {/* Authority & RTI Query Card */}
                  <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <Building2 className="h-3.5 w-3.5 text-[#1D63ED]" />
                        <span>Authority &amp; Exclusive PIO Routing Summary</span>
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
                      <strong>Public Authority:</strong> {effectivePublicAuthority} ({governmentType})
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Locked Department:</strong> {effectiveDepartment} &bull;{" "}
                      <strong>Language:</strong> {preferredLanguage}
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Assigned Exclusive PIO:</strong>{" "}
                      <span className="font-semibold text-emerald-700">
                        {effectiveOfficer.name}
                      </span>
                    </div>
                    {liveRoute.matchedKeywords.length > 0 && (
                      <div className="text-xs text-slate-600">
                        <strong>Matched Words:</strong>{" "}
                        {liveRoute.matchedKeywords.join(", ")}
                      </div>
                    )}
                    <div className="text-xs text-slate-600">
                      <strong>Subject:</strong> {subject}
                    </div>
                    {shortDetails.trim() && (
                      <div className="text-xs text-slate-500 border-t border-blue-100 pt-2">
                        <strong>Your Short Notes:</strong> {shortDetails}
                      </div>
                    )}
                    <div className="text-xs text-slate-700 whitespace-pre-line border-t border-blue-100 pt-2">
                      <strong>Information Required (AI-Optimized Final):</strong>
                      <br />
                      {questions}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Navigation Buttons */}
              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setStep((s) => Math.max(1, s - 1));
                  }}
                  disabled={step === 1}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>

                {step < 5 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D63ED] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    <span>Next: {FILING_SECTIONS[step].title}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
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
                  <span>Quick Short-Write Templates</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </div>

              <p className="mt-2 text-xs font-medium text-slate-700">
                Click a sample to pre-fill Subject &amp; Short Details ({effectiveDepartment}):
              </p>

              <div className="mt-3 flex flex-col-reverse sm:flex-row items-center sm:items-end justify-between gap-3">
                <ul className="space-y-2 text-xs text-slate-600 flex-1">
                  {currentSuggestions.map((sug, i) => (
                    <li
                      key={i}
                      className="cursor-pointer rounded-lg border border-transparent p-1.5 hover:border-blue-100 hover:bg-blue-50/50 hover:text-blue-700 transition"
                      onClick={() => {
                        setSubject(sug.subject);
                        setShortDetails(sug.short);
                        setFormError("");
                        if (step < 4) {
                          setStep(4);
                        }
                      }}
                    >
                      <span className="font-semibold block text-slate-800">• {sug.subject}</span>
                      <span className="text-[11px] text-slate-500">Short note: &ldquo;{sug.short}&rdquo;</span>
                    </li>
                  ))}
                </ul>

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
        department={effectiveDepartment}
        publicAuthority={effectivePublicAuthority}
        subject={subject || `RTI Application regarding ${effectiveDepartment}`}
        questions={questions || shortDetails}
        referenceNumber={submittedApp?.referenceNumber || "DRAFT-SECTION-6(1)"}
        applicantName={applicantName || "Citizen Applicant"}
        fatherName={fatherName}
        address={address}
        state={stateName}
        district={district}
        pinCode={pinCode}
        mobileNumber={mobileNumber}
        email={applicantEmail}
        dateStr={formADisplayDate}
      />
    </RoleShell>
  );
}
