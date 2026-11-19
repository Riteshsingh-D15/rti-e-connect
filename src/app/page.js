import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  Lightbulb,
  PlayCircle,
  Send,
  ShieldCheck,
  Sun,
  User,
  Users,
  UserCheck,
} from "lucide-react";
import { getAuthSession, getHomeRouteForRole } from "@/lib/auth";
import { RTIHelperSection } from "@/components/landing/rti-helper-section";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getAuthSession();
  const homeRoute = session?.user?.role
    ? getHomeRouteForRole(session.user.role)
    : "/login";

  return (
    <div className="min-h-screen bg-[#F0F5FA] text-[#0A2540] flex flex-col font-sans selection:bg-blue-100 selection:text-[#0C3273]">
      {/* ============================================================ */}
      {/* 1. TOP HEADER / NAVBAR (EXACT MATCH WITH REFERENCE)          */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-[#E8F0FA]/95 backdrop-blur-md border-b border-[#D4E3F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Left Brand: Ashoka Emblem + RTI Intelligence */}
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
                <Image
                  src="/images/landing/emblem.png"
                  alt="National Emblem of India"
                  width={38}
                  height={42}
                  className="object-contain"
                  priority
                />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold tracking-tight text-[#0A2540] leading-none group-hover:text-[#0C3273] transition-colors">
                  RTI Intelligence
                </span>
                <span className="text-[11px] font-semibold text-slate-500 tracking-wide mt-1">
                  Right to Information &bull; Made Smarter
                </span>
              </div>
            </Link>
            <div className="hidden sm:block h-8 w-[1.5px] bg-slate-300/80 mx-2" />
          </div>

          {/* Center Navigation Pill Bar */}
          <nav className="hidden lg:flex items-center gap-1 bg-white/70 backdrop-blur-sm border border-slate-200/80 p-1.5 rounded-full shadow-[0_2px_8px_rgba(12,50,115,0.04)]">
            <Link
              href="/"
              className="px-5 py-1.5 rounded-full bg-[#0C3273] text-white text-sm font-semibold shadow-xs transition-all"
            >
              Home
            </Link>
            <Link
              href="/citizen/submit?mode=ai"
              className="px-4 py-1.5 rounded-full text-slate-600 hover:text-[#0A2540] hover:bg-slate-100/70 text-sm font-medium transition-all"
            >
              AI Assistant
            </Link>
            <Link
              href="/citizen/submit"
              className="px-4 py-1.5 rounded-full text-slate-600 hover:text-[#0A2540] hover:bg-slate-100/70 text-sm font-medium transition-all"
            >
              File RTI
            </Link>
            <Link
              href="/citizen/track"
              className="px-4 py-1.5 rounded-full text-slate-600 hover:text-[#0A2540] hover:bg-slate-100/70 text-sm font-medium transition-all"
            >
              Track Status
            </Link>
            <Link
              href="#quick-templates"
              className="px-4 py-1.5 rounded-full text-slate-600 hover:text-[#0A2540] hover:bg-slate-100/70 text-sm font-medium transition-all"
            >
              Knowledge Base
            </Link>
            <Link
              href="#how-it-works"
              className="px-4 py-1.5 rounded-full text-slate-600 hover:text-[#0A2540] hover:bg-slate-100/70 text-sm font-medium transition-all"
            >
              About
            </Link>
          </nav>

          {/* Right Action: Theme toggle + Login Pill Button */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-full border border-slate-300/80 bg-white/80 flex items-center justify-center text-slate-600 hover:text-[#0A2540] hover:bg-white shadow-2xs transition-colors"
            >
              <Sun className="w-4 h-4" />
            </button>

            {session?.user ? (
              <Link
                href={homeRoute}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0C3273] hover:bg-[#143B78] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(12,50,115,0.22)] transition-all"
              >
                <User className="w-4 h-4" />
                <span>
                  {session.user.role === "GOVERNMENT OFFICER"
                    ? "Officer Portal"
                    : session.user.role === "ADMINISTRATOR"
                    ? "Admin Console"
                    : "Citizen Dashboard"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0C3273] hover:bg-[#143B78] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(12,50,115,0.22)] transition-all hover:-translate-y-0.5"
              >
                <User className="w-4 h-4" />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* 2. HERO SECTION WITH ASHOKA CHAKRA & PARLIAMENT BACKDROP     */}
      {/* ============================================================ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#E8F0FA] via-[#EDF4FB] to-[#F8FAFD] pt-12 pb-24 sm:pt-16 sm:pb-36">
        {/* Ashoka Chakra watermark in background */}
        <div className="absolute right-12 sm:right-32 top-4 w-80 sm:w-[480px] h-80 sm:h-[480px] pointer-events-none opacity-[0.16] select-none">
          <Image
            src="/images/landing/ashoka-chakra.svg"
            alt="Ashoka Chakra Watermark"
            width={480}
            height={480}
            className="w-full h-full object-contain"
          />
        </div>

        {/* Parliament of India building image with green trees */}
        <div className="absolute right-0 top-12 sm:top-6 w-full sm:w-[60%] lg:w-[52%] h-[320px] sm:h-[400px] pointer-events-none select-none flex justify-end items-end">
          <div className="relative w-full h-full">
            <Image
              src="/images/landing/parliament-hero.png"
              alt="Parliament of India"
              fill
              className="object-contain object-right-bottom"
              priority
            />
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-6 pt-4">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E3EEF9] border border-[#CDE0F5] text-xs font-semibold text-[#1D4ED8] shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
              <span>Transparent India, Empowered Citizens</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0C3273] leading-[1.08]">
              RTI Intelligence
            </h1>

            {/* Subheadline */}
            <p className="text-base sm:text-lg lg:text-xl text-slate-600 font-normal leading-relaxed max-w-xl">
              File RTI, Track Your Application and Get AI-Powered Assistance &mdash; All in One Place.
            </p>

            {/* Call To Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/citizen/submit"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#0C3273] hover:bg-[#143B78] text-white font-semibold text-sm sm:text-base shadow-[0_6px_20px_rgba(12,50,115,0.28)] hover:-translate-y-0.5 active:translate-y-0 transition-all"
              >
                <Send className="w-4 h-4 rotate-45 -mt-0.5" />
                <span>Start Filing RTI</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/90 hover:bg-white text-[#0C3273] font-semibold text-sm sm:text-base border border-slate-200/90 shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all"
              >
                <PlayCircle className="w-5 h-5 text-[#0C3273]" />
                <span>Watch Demo</span>
              </a>
            </div>
          </div>
        </div>

        {/* Smooth Wave Transition at bottom of Hero */}
        <div className="absolute -bottom-1 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none">
          <svg
            viewBox="0 0 1440 90"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-12 sm:h-20 text-[#F0F5FA] preserve-3d"
          >
            <path
              d="M0,32L80,37.3C160,43,320,53,480,48C640,43,800,21,960,16C1120,11,1280,21,1360,26.7L1440,32L1440,90L1360,90C1280,90,1120,90,960,90C800,90,640,90,480,90C320,90,160,90,80,90L0,90Z"
              fill="currentColor"
            />
          </svg>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. 4 FLOATING 3D FEATURE CARDS (EXACT MATCH WITH IMAGE)      */}
      {/* ============================================================ */}
      <section className="relative z-20 -mt-10 sm:-mt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: AI RTI Assistant */}
          <Link
            href="/citizen/submit?mode=ai"
            className="group bg-white rounded-[22px] p-5 sm:p-6 border border-slate-200/70 shadow-[0_8px_30px_rgba(12,50,115,0.06)] hover:shadow-[0_16px_38px_rgba(12,50,115,0.12)] hover:-translate-y-1 transition-all duration-300 flex items-start gap-4 relative overflow-hidden"
          >
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative">
              <Image
                src="/images/landing/icon-ai-assistant.png"
                alt="AI RTI Assistant Icon"
                width={48}
                height={48}
                className="object-contain"
              />
            </div>
            <div className="flex-1 pr-6">
              <h3 className="text-base font-bold text-[#0C3273] leading-snug">
                AI RTI Assistant
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mt-1">
                Describe your query and get a ready-to-use RTI draft.
              </p>
            </div>
            <div className="absolute right-4 bottom-4 w-7 h-7 rounded-full border border-blue-400/60 flex items-center justify-center text-blue-600 group-hover:bg-[#0C3273] group-hover:text-white group-hover:border-[#0C3273] transition-all">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* Card 2: File RTI */}
          <Link
            href="/citizen/submit"
            className="group bg-white rounded-[22px] p-5 sm:p-6 border border-slate-200/70 shadow-[0_8px_30px_rgba(12,50,115,0.06)] hover:shadow-[0_16px_38px_rgba(12,50,115,0.12)] hover:-translate-y-1 transition-all duration-300 flex items-start gap-4 relative overflow-hidden"
          >
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative">
              <Image
                src="/images/landing/icon-file-rti.png"
                alt="File RTI Icon"
                width={48}
                height={48}
                className="object-contain"
              />
            </div>
            <div className="flex-1 pr-6">
              <h3 className="text-base font-bold text-[#0C3273] leading-snug">
                File RTI
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mt-1">
                Submit your application with ease.
              </p>
            </div>
            <div className="absolute right-4 bottom-4 w-7 h-7 rounded-full border border-blue-400/60 flex items-center justify-center text-blue-600 group-hover:bg-[#0C3273] group-hover:text-white group-hover:border-[#0C3273] transition-all">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* Card 3: Track Status */}
          <Link
            href="/citizen/track"
            className="group bg-white rounded-[22px] p-5 sm:p-6 border border-slate-200/70 shadow-[0_8px_30px_rgba(12,50,115,0.06)] hover:shadow-[0_16px_38px_rgba(12,50,115,0.12)] hover:-translate-y-1 transition-all duration-300 flex items-start gap-4 relative overflow-hidden"
          >
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative">
              <Image
                src="/images/landing/icon-track-status.png"
                alt="Track Status Icon"
                width={48}
                height={48}
                className="object-contain"
              />
            </div>
            <div className="flex-1 pr-6">
              <h3 className="text-base font-bold text-[#0C3273] leading-snug">
                Track Status
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mt-1">
                Know the status of your RTI application.
              </p>
            </div>
            <div className="absolute right-4 bottom-4 w-7 h-7 rounded-full border border-blue-400/60 flex items-center justify-center text-blue-600 group-hover:bg-[#0C3273] group-hover:text-white group-hover:border-[#0C3273] transition-all">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* Card 4: Knowledge Base */}
          <a
            href="#quick-templates"
            className="group bg-white rounded-[22px] p-5 sm:p-6 border border-slate-200/70 shadow-[0_8px_30px_rgba(12,50,115,0.06)] hover:shadow-[0_16px_38px_rgba(12,50,115,0.12)] hover:-translate-y-1 transition-all duration-300 flex items-start gap-4 relative overflow-hidden"
          >
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative">
              <Image
                src="/images/landing/icon-knowledge-base.png"
                alt="Knowledge Base Icon"
                width={48}
                height={48}
                className="object-contain"
              />
            </div>
            <div className="flex-1 pr-6">
              <h3 className="text-base font-bold text-[#0C3273] leading-snug">
                Knowledge Base
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mt-1">
                Search past RTIs &amp; learn more.
              </p>
            </div>
            <div className="absolute right-4 bottom-4 w-7 h-7 rounded-full border border-blue-400/60 flex items-center justify-center text-blue-600 group-hover:bg-[#0C3273] group-hover:text-white group-hover:border-[#0C3273] transition-all">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </a>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. DUAL PANELS: "OUR IMPACT" & "HOW IT WORKS?"               */}
      {/* ============================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          {/* Left Panel: Our Impact (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-[22px] p-6 sm:p-7 border border-slate-200/70 shadow-[0_8px_30px_rgba(12,50,115,0.06)] flex flex-col justify-between">
            <div className="flex items-center gap-2.5 mb-8">
              <BarChart3 className="w-5 h-5 text-[#0C3273]" />
              <h3 className="text-base sm:text-lg font-bold text-[#0C3273]">
                Our Impact
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2 text-left sm:text-center pb-4">
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#0C3273] tracking-tight">
                  1M+
                </p>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  Citizens Helped
                </p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#0C3273] tracking-tight">
                  500K+
                </p>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  RTI Filed
                </p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#0C3273] tracking-tight">
                  99%
                </p>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  Transparency
                </p>
              </div>
            </div>
          </div>

          {/* Right Panel: How It Works? with Stepper & Scales of Justice */}
          <div
            id="how-it-works"
            className="lg:col-span-7 bg-white rounded-[22px] p-6 sm:p-7 border border-slate-200/70 shadow-[0_8px_30px_rgba(12,50,115,0.06)] relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Lightbulb className="w-5 h-5 text-amber-500 fill-amber-500/20" />
                <h3 className="text-base sm:text-lg font-bold text-[#0C3273]">
                  How It Works?
                </h3>
              </div>
              <p className="text-xs text-slate-500 mb-6">
                Get the information you deserve in just a few simple steps.
              </p>

              {/* Stepper with centered horizontal connector line */}
              <div className="relative z-10 pr-0 sm:pr-32">
                {/* Horizontal line behind the circles */}
                <div className="absolute top-3.5 left-6 right-6 sm:right-36 h-[2px] bg-slate-200 -z-10" />

                <div className="grid grid-cols-4 gap-2 sm:gap-3 items-start">
                  {/* Step 1 */}
                  <div className="text-center space-y-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#0C3273] text-white text-xs font-bold flex items-center justify-center mx-auto shadow-xs ring-4 ring-white">
                      1
                    </div>
                    <p className="text-[11px] sm:text-xs font-bold text-[#0A2540] leading-tight">
                      Ask Your Query
                    </p>
                    <p className="text-[10px] text-slate-500 leading-none">
                      (in Simple Language)
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="text-center space-y-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#1A4B9C] text-white text-xs font-bold flex items-center justify-center mx-auto shadow-xs ring-4 ring-white">
                      2
                    </div>
                    <p className="text-[11px] sm:text-xs font-bold text-[#0A2540] leading-tight">
                      Get AI Draft
                    </p>
                    <p className="text-[10px] text-slate-500 leading-none">
                      &amp; File RTI
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="text-center space-y-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center mx-auto shadow-xs ring-4 ring-white">
                      3
                    </div>
                    <p className="text-[11px] sm:text-xs font-bold text-[#0A2540] leading-tight">
                      Track Progress
                    </p>
                    <p className="text-[10px] text-slate-500 leading-none">
                      in Real-Time
                    </p>
                  </div>

                  {/* Step 4 */}
                  <div className="text-center space-y-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#0C3273] text-white text-xs font-bold flex items-center justify-center mx-auto shadow-xs ring-4 ring-white">
                      4
                    </div>
                    <p className="text-[11px] sm:text-xs font-bold text-[#0A2540] leading-tight">
                      Receive Response
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Scales of Justice Graphic on the right */}
            <div className="hidden sm:block absolute right-2 bottom-2 w-32 h-28 pointer-events-none select-none">
              <Image
                src="/images/landing/scales-justice.png"
                alt="Scales of Justice"
                width={130}
                height={100}
                className="object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. READY TEMPLATES & ACCORDION (HARMONIZED LIGHT THEME)      */}
      {/* ============================================================ */}
      <div id="quick-templates">
        <RTIHelperSection />
      </div>

      {/* ============================================================ */}
      {/* 6. STATUTORY SAFEGUARDS (RTI ACT, 2005)                      */}
      {/* ============================================================ */}
      <section id="rti-act" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Statutory Alignment
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
              Statutory Safeguards &amp; Time-Bound Delivery
            </h2>
          </div>
          <Link
            href="/citizen/submit"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0C3273] hover:underline"
          >
            Start Section 6(1) Filing <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              section: "Section 6(1) & 7(5)",
              title: "Filing & BPL Exemption",
              text: "Clean step-by-step application capture with automated tracking of BPL fee waiver declarations and bilingual support.",
            },
            {
              section: "Section 6(3)",
              title: "Inter-Department Transfer",
              text: "Public Authorities can transfer misdirected applications within 5 days with full audit trail updates for citizens.",
            },
            {
              section: "Section 7(1)",
              title: "30-Day & 48-Hour SLAs",
              text: "Automated statutory deadline countdowns, highlighting overdue queues and Life & Liberty emergency filings.",
            },
            {
              section: "Section 19(1)",
              title: "First Appellate Review",
              text: "Built-in appeal filing for delayed or unsatisfactory orders, routed directly to First Appellate Authority tracking.",
            },
          ].map((card) => (
            <div
              key={card.section}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_4px_16px_rgba(12,50,115,0.04)] space-y-2.5"
            >
              <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF3FB] text-[#0C3273]">
                {card.section}
              </span>
              <h3 className="text-base font-bold text-[#0A2540]">{card.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{card.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 7. UNIFIED ROLE PORTALS (CITIZEN, OFFICER, ADMIN)            */}
      {/* ============================================================ */}
      <section id="workspaces" className="bg-[#EBF3FB]/50 border-t border-slate-200/80 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Role-Based Access
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
              Dedicated Workspaces for Every Role
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                role: "Citizen Workspace",
                badge: "Applicants",
                desc: "Submit guided RTI requests, track live 30-day deadlines, respond to clarifications, download signed orders, and file appeals.",
                href: "/citizen/dashboard",
                cta: "Enter Citizen Portal",
                icon: Users,
              },
              {
                role: "Officer Workspace",
                badge: "PIO Officers",
                desc: "Review assigned queues, inspect AI categorization & semantic precedents, draft RAG replies, and approve official responses.",
                href: "/officer/dashboard",
                cta: "Enter Officer Portal",
                icon: UserCheck,
              },
              {
                role: "Administrator Console",
                badge: "Governance",
                desc: "Provision officer accounts, configure statutory SLA days, manage departments, analyze compliance charts, and inspect audit logs.",
                href: "/admin/dashboard",
                cta: "Enter Admin Console",
                icon: ShieldCheck,
              },
            ].map((ws) => {
              const Icon = ws.icon;
              return (
                <div
                  key={ws.role}
                  className="bg-white rounded-[22px] p-6 border border-slate-200/80 shadow-[0_8px_24px_rgba(12,50,115,0.05)] flex flex-col justify-between hover:shadow-[0_12px_32px_rgba(12,50,115,0.1)] transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF3FB] text-[#0C3273] flex items-center justify-center shadow-xs">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        {ws.badge}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#0A2540] mb-2">{ws.role}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-6">{ws.desc}</p>
                  </div>

                  <Link
                    href={ws.href}
                    className="inline-flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#F0F5FA] hover:bg-[#0C3273] text-[#0C3273] hover:text-white text-sm font-semibold shadow-2xs transition-colors"
                  >
                    <span>{ws.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 8. FOOTER                                                    */}
      {/* ============================================================ */}
      <footer className="bg-[#0A2540] text-slate-300 mt-auto border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-white">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                <Image
                  src="/images/landing/emblem.png"
                  alt="National Emblem"
                  width={22}
                  height={22}
                  className="object-contain"
                />
              </div>
              <span className="font-extrabold tracking-tight text-lg">RTI Intelligence</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Right to Information &bull; Made Smarter. Empowering Indian citizens through modern, transparent public technology.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="text-sm font-semibold text-white mb-2">Quick Links</p>
            <div className="grid grid-cols-2 gap-2 text-slate-400">
              <Link href="/citizen/submit" className="hover:text-white transition-colors">
                Submit RTI
              </Link>
              <Link href="/citizen/track" className="hover:text-white transition-colors">
                Track Status
              </Link>
              <Link href="/login" className="hover:text-white transition-colors">
                Portal Sign In
              </Link>
              <Link href="/register" className="hover:text-white transition-colors">
                Citizen Registration
              </Link>
            </div>
          </div>

          <div className="text-xs leading-relaxed bg-white/5 border border-white/10 rounded-xl p-4">
            <p className="font-semibold text-amber-400 mb-1">Statutory Governance Note</p>
            AI drafting and classification are strictly advisory under the RTI Act, 2005. Authorized Public Information Officers verify and sign all official responses.
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>&copy; 2026 RTI Intelligence &bull; Digital India Citizen Services</span>
            <div className="flex items-center gap-4">
              <a href="https://github.com/Riteshsingh-D15/rti-e-connect" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                GitHub Repository
              </a>
              <span>&bull;</span>
              <a href="https://rti-e-connect.vercel.app" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                Live Deployment
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
