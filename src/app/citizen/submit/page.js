"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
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
  UserCheck,
  Calendar,
  MapPin,
  Building2,
  User,
  CheckCircle2,
} from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { VoiceMicButton } from "@/components/ui/voice-mic-button";
import { FormAPrintModal } from "@/components/forms/form-a-print-modal";
import { useLanguage } from "@/components/providers/language-provider";
import { publishApplicationSync } from "@/lib/realtime-sync";
import {
  ROUTING_DEPARTMENTS,
  analyzeKeywordRouting,
} from "@/lib/routing-rules";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Lakshadweep",
];

const SUGGESTIONS = {
  "Public Works Department": [
    {
      subject: "Road construction & resurfacing status in Ward / Sector",
      short: "road repair work not completed in our ward, want work order, contractor name and bill paid details for 2025",
    },
    {
      subject: "Road repair contractor bills & quality audit report",
      short: "road asphalt quality audit and payment released to contractor during FY 2025-26",
    },
    {
      subject: "Flyover or bridge construction completion timeline",
      short: "flyover and bridge sanctioned estimate and expected completion date in our district",
    },
  ],
  "Education Department": [
    {
      subject: "Annual budget allocation vs expenditure for govt schools",
      short: "government school budget sanctioned and spent on classrooms and facilities in 2025",
    },
    {
      subject: "Teacher-to-student ratio & vacant posts across schools",
      short: "sanctioned vs vacant school teacher posts in our district",
    },
    {
      subject: "Status of pending student scholarship disbursement",
      short: "pending college and school scholarship payment dates and verification status",
    },
  ],
  "Health and Family Welfare Department": [
    {
      subject: "Essential medicines stock in district civil hospital",
      short: "hospital medicine shortage and monthly stock register details for 2025",
    },
    {
      subject: "Approved doctor vacancies and emergency ward duty roster",
      short: "district hospital sanctioned doctor posts vs actual posted doctors and duty chart",
    },
    {
      subject: "Funds utilized for primary health clinic upgrade",
      short: "clinic upgrade funds sanctioned, equipment purchased and action taken report",
    },
  ],
  "Water Supply and Sanitation Department": [
    {
      subject: "Drinking water pipeline leakage & repair schedule",
      short: "broken drinking water pipeline repair status and timeline in our locality",
    },
    {
      subject: "Water quality TDS test report under Jal Jeevan Mission",
      short: "drinking water quality test report and chlorination log for our district",
    },
    {
      subject: "Municipal drainage cleaning & sewage maintenance log",
      short: "drainage and sewage cleaning work schedule and inspection log",
    },
  ],
  "Electricity and Power Department": [
    {
      subject: "Transformer replacement & frequent power cut log",
      short: "frequent electricity power cut log and failed transformer replacement status",
    },
    {
      subject: "Electricity meter audit and tariff billing breakdown",
      short: "smart meter inspection report and tariff billing grievance action",
    },
    {
      subject: "Substation load shedding schedule and feeder status",
      short: "substation feeder maintenance log and scheduled outage hours",
    },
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

function getTodayIsoClient() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function FileRTIPage() {
  const { data: session } = useSession();
  const { t, lang } = useLanguage();

  const clientTodayDate = useSyncExternalStore(
    () => () => {},
    getTodayIsoClient,
    () => ""
  );

  const [step, setStep] = useState(1);
  const [departmentsList, setDepartmentsList] = useState(
    ROUTING_DEPARTMENTS.map((d) => ({
      name: d.name,
      code: d.code,
      publicAuthority: d.publicAuthority,
      keywords: d.keywords,
      primaryOfficer: d.defaultOfficer,
    }))
  );

  // Applicant & Filing Particulars (null overrides fall back cleanly to session / today)
  const [fullNameInput, setFullNameInput] = useState(null);
  const [fatherName, setFatherName] = useState("");
  const [address, setAddress] = useState("");
  const [stateName, setStateName] = useState("Delhi");
  const [district, setDistrict] = useState("New Delhi");
  const [pinCode, setPinCode] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [emailInput, setEmailInput] = useState(null);
  const [applicationDateInput, setApplicationDateInput] = useState(null);

  // Authority, Subject & Information Required (Short -> AI Optimize -> Final)
  const [department, setDepartment] = useState("AUTO");
  const [publicAuthorityInput, setPublicAuthorityInput] = useState(null);
  const [subject, setSubject] = useState("");
  const [shortDetails, setShortDetails] = useState("");
  const [questions, setQuestions] = useState("");
  const [aiImprovements, setAiImprovements] = useState([]);
  const [aiProviderLabel, setAiProviderLabel] = useState("");
  const [generating, setGenerating] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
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
  const matchedDeptInfo = departmentsList.find(
    (d) => d.name.toLowerCase() === effectiveDepartment.toLowerCase()
  );
  const effectiveOfficer =
    matchedDeptInfo?.primaryOfficer ||
    liveRoute.defaultOfficer || {
      name: "Designated Dept PIO",
      department: effectiveDepartment,
    };

  const suggestedPublicAuthority =
    matchedDeptInfo?.publicAuthority ||
    liveRoute.publicAuthority ||
    `Office of the Public Information Officer, ${effectiveDepartment}`;

  const effectivePublicAuthority =
    publicAuthorityInput !== null ? publicAuthorityInput : suggestedPublicAuthority;

  const currentSuggestions =
    SUGGESTIONS[effectiveDepartment] || SUGGESTIONS["Public Works Department"];

  const validateStep1 = () => {
    if (applicantName.trim().length < 3) {
      return "Please enter Applicant's full name (minimum 3 characters).";
    }
    if (address.trim().length < 5) {
      return "Please enter your complete postal address (minimum 5 characters).";
    }
    if (stateName.trim().length < 2) {
      return "Please enter or select your State.";
    }
    if (district.trim().length < 2) {
      return "Please enter your District.";
    }
    if (!/^\d{6}$/.test(pinCode.trim())) {
      return "Please enter a valid 6-digit PIN code.";
    }
    if (!/^[6-9]\d{9}$/.test(mobileNumber.trim())) {
      return "Please enter a valid 10-digit Indian mobile number (starting with 6-9).";
    }
    if (
      applicantEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicantEmail.trim())
    ) {
      return "Please enter a valid email address or leave it blank.";
    }
    if (!applicationDate || !/^\d{4}-\d{2}-\d{2}$/.test(applicationDate)) {
      return "Please choose the application submission date.";
    }
    return "";
  };

  const validateStep2 = () => {
    if (effectivePublicAuthority.trim().length < 3) {
      return "Please specify the Public Authority (government department or institution).";
    }
    if (subject.trim().length < 3) {
      return "Please enter a clear Subject (short title of your RTI request).";
    }
    if (questions.trim().length < 10 && shortDetails.trim().length < 5) {
      return "Please write your brief details in short and optimize with AI (or enter the Information Required).";
    }
    return "";
  };

  const handleOptimizeWithAI = async () => {
    if (shortDetails.trim().length < 5 && subject.trim().length < 3) {
      setFormError(
        "Write a Subject or short description in the box above first, then click Optimize with AI."
      );
      return;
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
        setQuestions(data.optimizedInformation);
        if (!subject.trim() && data.suggestedSubject) {
          setSubject(data.suggestedSubject);
        }
        setAiImprovements(Array.isArray(data.improvements) ? data.improvements : []);
        setAiProviderLabel(data.provider || "AI RTI Query Optimizer");
      } else {
        const topic = shortDetails.trim() || subject.trim() || effectiveDepartment;
        setQuestions(
          `1. Provide certified copies of work orders, official sanctions, and inspection reports held by ${effectivePublicAuthority} regarding "${topic}" (${district}, ${stateName}).\n2. Provide total sanctioned budget, funds released, and expenditure statement for FY 2025-26.\n3. Provide date-wise action-taken report and designation of the accountable supervising officer.`
        );
        setAiImprovements([
          "Structured brief input into formal numbered Section 6(1) record requests",
          `Anchored request to ${effectivePublicAuthority}`,
        ]);
        setAiProviderLabel("Section 6(1) Structured Formatter");
      }
      setScanResult(null);
    } catch {
      const topic = shortDetails.trim() || subject.trim() || effectiveDepartment;
      setQuestions(
        `1. Provide certified copies of official records and sanction orders held by ${effectivePublicAuthority} regarding "${topic}".\n2. Provide expenditure breakdown and action-taken report for FY 2025-26.`
      );
      setAiImprovements(["Expanded brief details into formal numbered Section 6(1) queries"]);
      setAiProviderLabel("Offline Structured Formatter");
    } finally {
      setGenerating(false);
    }
  };

  const handleScanCompliance = async () => {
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

  const handleNextStep = async () => {
    setFormError("");
    if (step === 1) {
      const err1 = validateStep1();
      if (err1) {
        setFormError(err1);
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!questions.trim() && (shortDetails.trim().length >= 5 || subject.trim().length >= 3)) {
        await handleOptimizeWithAI();
      }
      const err2 = validateStep2();
      if (err2) {
        setFormError(err2);
        return;
      }
      setStep(3);
    }
  };

  const handleSubmitRTI = async () => {
    const err1 = validateStep1();
    if (err1) {
      setSubmitError(err1);
      setStep(1);
      return;
    }
    const err2 = validateStep2();
    if (err2) {
      setSubmitError(err2);
      setStep(2);
      return;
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
          subject: subject.trim(),
          shortDetails: shortDetails.trim(),
          question: finalQuestions,
          applicationDate,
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
  };

  const formADisplayDate = applicationDate
    ? new Date(`${applicationDate}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : undefined;

  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <div className="space-y-6 pt-2">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {t("fileRtiHeading")}
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">
            Fill your applicant particulars, write brief query details, and let AI optimize them into formal Section 6(1) RTI questions.
          </p>
        </div>

        {/* 3-Step Stepper */}
        <div className="mx-auto flex max-w-2xl items-center justify-center gap-2 sm:gap-5 py-2">
          <button
            type="button"
            onClick={() => {
              setFormError("");
              setStep(1);
            }}
            className="flex items-center gap-2 cursor-pointer"
          >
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
              Applicant &amp; Date
            </span>
          </button>

          <div className={`h-0.5 w-6 sm:w-16 transition-colors ${step >= 2 ? "bg-[#1D63ED]" : "bg-slate-200"}`} />

          <button
            type="button"
            onClick={() => {
              const err1 = validateStep1();
              if (err1) {
                setFormError(err1);
                return;
              }
              setFormError("");
              setStep(2);
            }}
            className="flex items-center gap-2 cursor-pointer"
          >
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
              Authority &amp; AI Query
            </span>
          </button>

          <div className={`h-0.5 w-6 sm:w-16 transition-colors ${step >= 3 ? "bg-[#1D63ED]" : "bg-slate-200"}`} />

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
                {submittedApp.citizenFatherName ? ` (S/o / D/o ${submittedApp.citizenFatherName})` : ""}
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

              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <User className="h-4 w-4 text-[#1D63ED]" />
                    <h2 className="text-sm font-bold text-slate-900">
                      Applicant Particulars &amp; Communication Details
                    </h2>
                  </div>

                  {/* Row 1: Applicant's Name & Father's Name */}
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

                  {/* Row 2: Complete Postal Address */}
                  <div>
                    <label htmlFor="rti-address" className="block text-xs font-bold text-slate-800 mb-1">
                      Address <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="rti-address"
                      rows={2}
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

                  {/* Row 3: State, District & PIN code */}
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

                  {/* Row 4: Mobile number, Email address, Application Date */}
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
                      <div className="relative">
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
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  {/* Department Selector & Public Authority */}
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
                  </div>

                  {/* Subject */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="rti-subject" className="text-xs font-bold text-slate-800">
                        Subject <span className="text-rose-500">*</span>{" "}
                        <span className="font-normal text-slate-400">(Short title of your RTI request)</span>
                      </label>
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
                      placeholder="Short title of your RTI request (e.g. Road resurfacing bills for Sector 9)"
                      className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  {/* Step 2A: First write details in short */}
                  <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/35 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="rti-short-details" className="text-xs font-bold text-[#102A43]">
                        Information Required — Step 1: Write Details in Short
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
                            <span>Optimizing with AI...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5 text-purple-200" />
                            <span>Optimize with AI (Convert to Formal Sec 6(1) Query)</span>
                          </>
                        )}
                      </button>
                      <span className="text-[11px] text-slate-500">
                        Short text &rarr; AI-structured RTI points
                      </span>
                    </div>
                  </div>

                  {/* Live Word-to-Officer Routing Preview */}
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

                  {/* Step 2B: Final AI-Optimized Information Required */}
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
                      rows={6}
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

                  {/* Compliance Scanner */}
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
                <div className="space-y-4">
                  {/* Applicant Details Card */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs text-slate-700">
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                        <MapPin className="h-3.5 w-3.5 text-[#1D63ED]" />
                        Applicant &amp; Filing Particulars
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
                      <strong>Public Authority:</strong> {effectivePublicAuthority}
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Locked Department:</strong> {effectiveDepartment}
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

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D63ED] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    <span>{step === 1 ? "Next: Authority & Query" : "Next: Review & Submit"}</span>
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
                        if (step === 1) {
                          setStep(2);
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
