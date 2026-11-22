"use client";

import { Suspense, useState, useEffect } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Search, CheckCircle2, Clock, Check, Loader2 } from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";

function TrackContent() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") || "";

  const [refInput, setRefInput] = useState(initialRef || "RTI-2026-1123");
  const [loading, setLoading] = useState(false);
  const [appData, setAppData] = useState({
    ref: "RTI-2026-1123",
    subject: "Road Construction Details",
    currentStage: 3, // 1 to 4
    dates: {
      submitted: "Nov 18, 2026",
      review: "Nov 19, 2026",
      response: "Expected by Nov 26, 2026",
      delivered: "Pending Dispatch",
    },
  });

  const handleTrack = async (searchTarget) => {
    const target = (searchTarget || refInput).trim();
    if (!target) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/applications?ref=${encodeURIComponent(target)}`);
      const data = await res.json();
      if (res.ok && data?.applications?.length) {
        const item = data.applications[0];
        let stage = 1;
        if (["Under Review", "Officer Assigned"].includes(item.status)) stage = 2;
        if (["Draft Prepared", "Awaiting Approval"].includes(item.status)) stage = 3;
        if (["Response Sent", "Completed"].includes(item.status)) stage = 4;

        setAppData({
          ref: item.referenceNumber || target,
          subject: item.subject || "RTI Application",
          currentStage: stage,
          dates: {
            submitted: item.filingDate
              ? new Date(item.filingDate).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Nov 18, 2026",
            review: "Nov 19, 2026",
            response: "Expected by Nov 26, 2026",
            delivered: stage === 4 ? "Delivered" : "Pending Dispatch",
          },
        });
      } else {
        // Fallback demo state
        setAppData({
          ref: target,
          subject: "Information Request under Section 6(1)",
          currentStage: 3,
          dates: {
            submitted: "Nov 18, 2026",
            review: "Nov 19, 2026",
            response: "Expected by Nov 26, 2026",
            delivered: "Pending Dispatch",
          },
        });
      }
    } catch {
      setAppData({
        ref: target,
        subject: "Information Request under Section 6(1)",
        currentStage: 3,
        dates: {
          submitted: "Nov 18, 2026",
          review: "Nov 19, 2026",
          response: "Expected by Nov 26, 2026",
          delivered: "Pending Dispatch",
        },
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialRef) {
      setRefInput(initialRef);
      handleTrack(initialRef);
    }
  }, [initialRef]);

  return (
    <div className="space-y-6 pt-2">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Track Your RTI Application
        </h1>
        <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">
          Enter your application number to check status.
        </p>
      </div>

      {/* Large Pill Search Bar with Embedded Blue Button */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleTrack();
        }}
        className="max-w-2xl"
      >
        <div className="relative flex items-center rounded-full border border-slate-200/90 bg-white p-1.5 shadow-xs transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
          <Search className="ml-3.5 h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={refInput}
            onChange={(e) => setRefInput(e.target.value)}
            placeholder="Enter Application Number (e.g. RTI-2026-1123)"
            className="w-full bg-transparent px-3 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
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
            <span>Track</span>
          </button>
        </div>
      </form>

      {/* Main Track Progress Card with Stepper & 3D Illustration */}
      <div className="rounded-2xl border border-white/80 bg-white/95 p-6 sm:p-7 shadow-xs backdrop-blur-xs relative overflow-hidden">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
          {/* Left Stepper Column */}
          <div className="lg:col-span-8 space-y-6">
            <h2 className="text-sm font-bold text-slate-900">Track Progress</h2>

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
          </div>

          {/* Right 3D Clipboard & Clock Illustration */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="relative h-44 w-44 sm:h-52 sm:w-52">
              <Image
                src="/images/dashboard/clipboard-clock.png"
                alt="Track Status Clipboard with Clock"
                fill
                className="object-contain filter drop-shadow-md"
              />
            </div>
          </div>
        </div>
      </div>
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
