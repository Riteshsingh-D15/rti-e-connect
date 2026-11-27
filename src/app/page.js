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

const ROLE_TOP_NAV = {
  ADMINISTRATOR: [
    { label: "Home", href: "/", active: true },
    { label: "Users", href: "/admin/users" },
    { label: "Officers", href: "/admin/officers" },
    { label: "Departments", href: "/admin/departments" },
    { label: "Analytics", href: "/admin/analytics" },
    { label: "AI & Audit", href: "/admin/settings" },
  ],
  "GOVERNMENT OFFICER": [
    { label: "Home", href: "/", active: true },
    { label: "Applications", href: "/officer/applications" },
    { label: "AI Analysis", href: "/officer/ai-analysis" },
    { label: "Semantic Search", href: "/officer/semantic-search" },
    { label: "Responses", href: "/officer/responses" },
    { label: "Appeals", href: "/officer/appeals" },
  ],
  CITIZEN: [
    { label: "Home", href: "/", active: true },
    { label: "AI Assistant", href: "/citizen/ai-assistant" },
    { label: "File RTI", href: "/citizen/submit" },
    { label: "Track Status", href: "/citizen/track" },
    { label: "Knowledge Base", href: "/citizen/knowledge-base" },
    { label: "Appeals", href: "/citizen/appeals" },
  ],
  GUEST: [
    { label: "Home", href: "/", active: true },
    { label: "AI Assistant", href: "/citizen/submit?mode=ai" },
    { label: "File RTI", href: "/citizen/submit" },
    { label: "Track Status", href: "/citizen/track" },
    { label: "Knowledge Base", href: "#quick-templates" },
    { label: "About", href: "#how-it-works" },
  ],
};

export default async function HomePage() {
  const session = await getAuthSession();
  const userRole = session?.user?.role || null;
  const homeRoute = userRole ? getHomeRouteForRole(userRole) : "/login";
  const topNavItems = ROLE_TOP_NAV[userRole] || ROLE_TOP_NAV.GUEST;
  const portalLabel =
    userRole === "GOVERNMENT OFFICER"
      ? "Officer Portal"
      : userRole === "ADMINISTRATOR"
      ? "Admin Console"
      : "Citizen Dashboard";

  return (
    <div
      className="min-h-screen text-[#0A2540] flex flex-col font-sans selection:bg-blue-100 selection:text-[#0C3273] bg-[#E3EEFA] bg-gradient-to-b from-[#DCEAF8] via-[#EBF3FC] to-[#DCEAF8]"
      style={{
        backgroundImage:
          'url("/images/landing/how-it-works-background.png")',
        backgroundAttachment: "fixed",
        backgroundSize: "cover",
      }}
    >
      {/* ============================================================ */}
      {/* 1. FIXED TOP NAVBAR (STICKY / FIXED OVER SKY WITH FROSTED GLASS) */}
      {/* ============================================================ */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#E2EDFA]/70 backdrop-blur-md border-b border-white/60 shadow-[0_4px_20px_rgba(12,50,115,0.03)] py-2.5 px-4 sm:px-6 lg:px-8 transition-all">
        <div className="max-w-[1285px] mx-auto flex items-center justify-between gap-3">
          {/* Left Brand: Ashoka Lion Capital + RTI Intelligence */}
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="relative w-8 h-10 shrink-0 flex items-center justify-center">
                <Image
                  src="/images/landing/emblem.png"
                  alt="National Emblem of India"
                  width={32}
                  height={40}
                  className="object-contain"
                  priority
                />
              </div>
              <div className="flex flex-col">
                <span className="text-[18px] font-extrabold tracking-tight text-[#08214D] leading-tight">
                  RTI Intelligence
                </span>
                <span className="text-[10px] font-medium text-[#334A6A] tracking-normal">
                  Right to Information &bull; Made Smarter
                </span>
              </div>
            </Link>
            <div className="hidden sm:block h-6 w-[1.5px] bg-[#9BB7DA] mx-1" />
          </div>

          {/* Center + Right Role-Aware Navigation Pill Capsule */}
          <nav
            aria-label="Primary role navigation"
            className="hidden lg:flex items-center bg-white/55 backdrop-blur-md border border-white/80 shadow-[0_4px_20px_rgba(12,50,115,0.05)] rounded-full px-2 py-1.5 gap-0.5"
          >
            {topNavItems.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                className={
                  item.active
                    ? "px-4 py-1.5 rounded-full bg-[#0C3273] text-white text-[13px] font-semibold shadow-xs transition-all"
                    : "px-3.5 py-1.5 rounded-full text-[#1A3358] hover:text-[#0C3273] hover:bg-white/60 text-[13px] font-medium transition-all"
                }
              >
                {item.label}
              </Link>
            ))}

            {/* Right inside capsule: Role Indicator / Theme Icon + Divider + Portal/Login CTA */}
            <div className="flex items-center gap-1.5 pl-2 ml-1 border-l border-slate-300/60">
              <button
                type="button"
                aria-label="Toggle theme"
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#1A3358] hover:text-[#0C3273] hover:bg-white/60 transition-colors"
              >
                <Sun className="w-3.5 h-3.5 stroke-[1.8]" />
              </button>
              <div className="h-4 w-[1px] bg-slate-300/70 mx-0.5" />

              {session?.user ? (
                <Link
                  href={homeRoute}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0C3273] hover:bg-[#143B78] text-white text-[13px] font-semibold shadow-xs transition-all"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{portalLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0C3273] hover:bg-[#143B78] text-white text-[13px] font-semibold shadow-xs transition-all hover:-translate-y-0.5"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Login</span>
                </Link>
              )}
            </div>
          </nav>

          {/* Mobile Right: Role-aware Portal CTA or Login */}
          <div className="flex lg:hidden items-center gap-2">
            {session?.user ? (
              <Link
                href={homeRoute}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0C3273] text-white text-xs font-semibold shadow-xs"
              >
                <User className="w-3.5 h-3.5" />
                <span>{portalLabel}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0C3273] text-white text-xs font-semibold"
              >
                <User className="w-3.5 h-3.5" />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Role-Aware Horizontal Quick Nav Pills */}
        <div className="max-w-[1285px] mx-auto mt-2 flex lg:hidden items-center gap-1.5 overflow-x-auto pb-0.5">
          {topNavItems.map((item) => (
            <Link
              key={`mob-${item.href}-${item.label}`}
              href={item.href}
              className={
                item.active
                  ? "shrink-0 px-3 py-1 rounded-full bg-[#0C3273] text-white text-[11px] font-semibold"
                  : "shrink-0 px-3 py-1 rounded-full bg-white/75 border border-white/80 text-[#1A3358] text-[11px] font-medium"
              }
            >
              {item.label}
            </Link>
          ))}
        </div>
      </header>

      {/* ============================================================ */}
      {/* 2. HERO WRAPPER WITH FULL SKY & PARLIAMENT BACKDROP          */}
      {/* ============================================================ */}
      <div className="relative overflow-hidden w-full pt-24 sm:pt-28 lg:pt-20">
        {/* Full Parliament + Sky + Chakra + Wave backdrop */}
        <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
          <Image
            src="/images/landing/parliament-full.jpg"
            alt="Parliament of India"
            fill
            priority
            sizes="100vw"
            className="object-cover object-right-bottom"
          />
        </div>

        {/* ============================================================ */}
        {/* HERO CONTENT SECTION                                         */}
        {/* ============================================================ */}
        <section className="relative pt-6 pb-20 sm:pt-8 sm:pb-28">
          <div className="relative max-w-[1285px] mx-auto px-4 sm:px-6 lg:px-0">
            <div className="max-w-[540px] space-y-3.5 pt-2 sm:pt-4">
              {/* Pill Badge */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCEAF8]/90 border border-[#BBD5F3] text-[11px] font-semibold text-[#144896] shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-[#144896]" />
                <span>Transparent India, Empowered Citizens</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-[44px] sm:text-[52px] lg:text-[58px] font-black tracking-tight leading-[1.06] text-[#0A1C3E]">
                RTI <span className="text-[#0D50B8]">Intelligence</span>
              </h1>

              {/* Subheadline */}
              <p className="text-[14.5px] sm:text-[16px] text-[#334A6A] font-normal leading-relaxed max-w-[460px]">
                File RTI, Track Your Application and Get AI-Powered Assistance &mdash; All in One Place.
              </p>

              {/* Call To Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/citizen/submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0A3F99] hover:bg-[#08347E] text-white font-semibold text-[13.5px] shadow-[0_6px_20px_rgba(10,63,153,0.28)] hover:-translate-y-0.5 active:translate-y-0 transition-all"
                >
                  <Send className="w-3.5 h-3.5 rotate-45 -mt-0.5" />
                  <span>Start Filing RTI</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/85 hover:bg-white text-[#0A2540] font-semibold text-[13.5px] border border-[#CBDDF2] shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all"
                >
                  <PlayCircle className="w-[17px] h-[17px] text-[#0A2540]" />
                  <span>Watch Demo</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ============================================================ */}
      {/* 3. 4 FLOATING 3D FEATURE CARDS                               */}
      {/* ============================================================ */}
      <section className="relative z-20 -mt-8 sm:-mt-12 max-w-[1285px] mx-auto px-4 sm:px-6 lg:px-0 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: AI RTI Assistant */}
          <Link
            href="/citizen/submit?mode=ai"
            className="group bg-white rounded-[22px] p-5 border border-white/80 shadow-[0_10px_30px_rgba(12,50,115,0.07)] hover:shadow-[0_16px_36px_rgba(12,50,115,0.12)] hover:-translate-y-1 transition-all duration-300 flex items-center gap-3.5 relative overflow-hidden"
          >
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative">
              <Image
                src="/images/landing/icon-ai-assistant.png"
                alt="AI RTI Assistant Icon"
                width={44}
                height={44}
                className="object-contain"
              />
            </div>
            <div className="flex-1 pr-6">
              <h3 className="text-[14px] font-bold text-[#0A2540] leading-snug">
                AI RTI Assistant
              </h3>
              <p className="text-[11px] text-[#64748B] leading-relaxed mt-0.5">
                Describe your query and get a ready-to-use RTI draft.
              </p>
            </div>
            <div className="absolute right-3.5 bottom-3.5 w-6 h-6 rounded-full border border-[#9BBCE3] flex items-center justify-center text-[#1D4ED8] group-hover:bg-[#0C3273] group-hover:text-white group-hover:border-[#0C3273] transition-all">
              <ArrowRight className="w-3 h-3" />
            </div>
          </Link>

          {/* Card 2: File RTI */}
          <Link
            href="/citizen/submit"
            className="group bg-white rounded-[22px] p-5 border border-white/80 shadow-[0_10px_30px_rgba(12,50,115,0.07)] hover:shadow-[0_16px_36px_rgba(12,50,115,0.12)] hover:-translate-y-1 transition-all duration-300 flex items-center gap-3.5 relative overflow-hidden"
          >
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative">
              <Image
                src="/images/landing/icon-file-rti.png"
                alt="File RTI Icon"
                width={44}
                height={44}
                className="object-contain"
              />
            </div>
            <div className="flex-1 pr-6">
              <h3 className="text-[14px] font-bold text-[#0A2540] leading-snug">
                File RTI
              </h3>
              <p className="text-[11px] text-[#64748B] leading-relaxed mt-0.5">
                Submit your application with ease.
              </p>
            </div>
            <div className="absolute right-3.5 bottom-3.5 w-6 h-6 rounded-full border border-[#9BBCE3] flex items-center justify-center text-[#1D4ED8] group-hover:bg-[#0C3273] group-hover:text-white group-hover:border-[#0C3273] transition-all">
              <ArrowRight className="w-3 h-3" />
            </div>
          </Link>

          {/* Card 3: Track Status */}
          <Link
            href="/citizen/track"
            className="group bg-white rounded-[22px] p-5 border border-white/80 shadow-[0_10px_30px_rgba(12,50,115,0.07)] hover:shadow-[0_16px_36px_rgba(12,50,115,0.12)] hover:-translate-y-1 transition-all duration-300 flex items-center gap-3.5 relative overflow-hidden"
          >
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative">
              <Image
                src="/images/landing/icon-track-status.png"
                alt="Track Status Icon"
                width={44}
                height={44}
                className="object-contain"
              />
            </div>
            <div className="flex-1 pr-6">
              <h3 className="text-[14px] font-bold text-[#0A2540] leading-snug">
                Track Status
              </h3>
              <p className="text-[11px] text-[#64748B] leading-relaxed mt-0.5">
                Know the status of your RTI application.
              </p>
            </div>
            <div className="absolute right-3.5 bottom-3.5 w-6 h-6 rounded-full border border-[#9BBCE3] flex items-center justify-center text-[#1D4ED8] group-hover:bg-[#0C3273] group-hover:text-white group-hover:border-[#0C3273] transition-all">
              <ArrowRight className="w-3 h-3" />
            </div>
          </Link>

          {/* Card 4: Knowledge Base */}
          <a
            href="#quick-templates"
            className="group bg-white rounded-[22px] p-5 border border-white/80 shadow-[0_10px_30px_rgba(12,50,115,0.07)] hover:shadow-[0_16px_36px_rgba(12,50,115,0.12)] hover:-translate-y-1 transition-all duration-300 flex items-center gap-3.5 relative overflow-hidden"
          >
            <div className="w-12 h-12 shrink-0 flex items-center justify-center relative">
              <Image
                src="/images/landing/icon-knowledge-base.png"
                alt="Knowledge Base Icon"
                width={44}
                height={44}
                className="object-contain"
              />
            </div>
            <div className="flex-1 pr-6">
              <h3 className="text-[14px] font-bold text-[#0A2540] leading-snug">
                Knowledge Base
              </h3>
              <p className="text-[11px] text-[#64748B] leading-relaxed mt-0.5">
                Search past RTIs &amp; learn more.
              </p>
            </div>
            <div className="absolute right-3.5 bottom-3.5 w-6 h-6 rounded-full border border-[#9BBCE3] flex items-center justify-center text-[#1D4ED8] group-hover:bg-[#0C3273] group-hover:text-white group-hover:border-[#0C3273] transition-all">
              <ArrowRight className="w-3 h-3" />
            </div>
          </a>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. DUAL PANELS: "OUR IMPACT" & "HOW IT WORKS?"               */}
      {/* ============================================================ */}
      <section className="max-w-[1285px] mx-auto px-4 sm:px-6 lg:px-0 mt-5 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-[37%_63%] gap-4 sm:gap-5">
          {/* Left Panel: Our Impact (5 cols) */}
          <div className="bg-gradient-to-br from-[#E8F1FC] via-[#F2F7FD] to-[#DFECFB] rounded-[22px] p-5 sm:p-6 border border-[#BBD5F3] shadow-[0_10px_30px_rgba(12,50,115,0.07)] flex flex-col justify-between">
            <div className="flex items-center gap-2 mb-6">
              <BarChart3 className="w-5 h-5 text-[#0C3273]" />
              <h3 className="text-[15px] font-bold text-[#0A2540]">
                Our Impact
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pb-2 items-center">
              <div className="px-1">
                <p className="text-[20px] sm:text-[25px] font-extrabold text-[#0C3273] tracking-tight leading-none">
                  48 Hours
                </p>
                <p className="text-[10.5px] sm:text-[11px] text-[#64748B] font-medium mt-1.5">
                  RTI Response
                </p>
              </div>
              <div className="border-l border-[#CBDDF2] px-1">
                <p className="text-[20px] sm:text-[25px] font-extrabold text-[#0C3273] tracking-tight leading-none">
                  100%
                </p>
                <p className="text-[10.5px] sm:text-[11px] text-[#64748B] font-medium mt-1.5">
                  Response Rate
                </p>
              </div>
              <div className="border-l border-[#CBDDF2] px-1">
                <p className="text-[20px] sm:text-[25px] font-extrabold text-[#0C3273] tracking-tight leading-none">
                  30 Days
                </p>
                <p className="text-[10.5px] sm:text-[11px] text-[#64748B] font-medium mt-1.5">
                  Max RTI Limit
                </p>
              </div>
            </div>
          </div>

          {/* Right Panel: How It Works? with Stepper & Scales of Justice */}
          <div
            id="how-it-works"
            className="bg-gradient-to-br from-[#E8F1FC] via-[#F2F7FD] to-[#DFECFB] rounded-[22px] p-5 sm:p-6 border border-[#BBD5F3] shadow-[0_10px_30px_rgba(12,50,115,0.07)] relative overflow-hidden flex flex-col justify-between"
          >
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-0.5">
                <Lightbulb className="w-5 h-5 text-[#0C3273]" />
                <h3 className="text-[15px] font-bold text-[#0A2540]">
                  How It Works?
                </h3>
              </div>
              <p className="text-[11px] text-[#64748B] mb-5">
                Get the information you deserve in just a few simple steps.
              </p>

              {/* Stepper with centered horizontal connector line */}
              <div className="relative z-10 w-full sm:w-[66%]">
                {/* Connector aligns with the center of every step circle */}
                <div className="absolute top-[13px] left-[12.5%] right-[12.5%] h-[1.5px] bg-[#CBDDF2] -z-10" />

                <div className="grid grid-cols-4 gap-1 items-start">
                  {/* Step 1 */}
                  <div className="text-center space-y-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#0C3273] text-white text-[11px] font-bold flex items-center justify-center mx-auto shadow-xs ring-4 ring-white">
                      1
                    </div>
                    <p className="text-[11px] font-bold text-[#0A2540] leading-tight">
                      Ask Your Query
                    </p>
                    <p className="text-[9px] text-[#64748B] leading-none">
                      (in Simple Language)
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="text-center space-y-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#0C3273] text-white text-[11px] font-bold flex items-center justify-center mx-auto shadow-xs ring-4 ring-white">
                      2
                    </div>
                    <p className="text-[11px] font-bold text-[#0A2540] leading-tight">
                      Get AI Draft
                    </p>
                    <p className="text-[9px] text-[#64748B] leading-none">
                      &amp; File RTI
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="text-center space-y-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#0C3273] text-white text-[11px] font-bold flex items-center justify-center mx-auto shadow-xs ring-4 ring-white">
                      3
                    </div>
                    <p className="text-[11px] font-bold text-[#0A2540] leading-tight">
                      Track Progress
                    </p>
                    <p className="text-[9px] text-[#64748B] leading-none">
                      in Real-Time
                    </p>
                  </div>

                  {/* Step 4 */}
                  <div className="text-center space-y-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#0C3273] text-white text-[11px] font-bold flex items-center justify-center mx-auto shadow-xs ring-4 ring-white">
                      4
                    </div>
                    <p className="text-[11px] font-bold text-[#0A2540] leading-tight">
                      Receive Response
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Scales of Justice Graphic on the right */}
            <div className="hidden sm:block absolute right-1 bottom-[-10px] w-[190px] h-[170px] pointer-events-none select-none z-20">
              <Image
                src="/images/landing/ornate-scales.png"
                alt="Ornate scales of justice"
                fill
                sizes="190px"
                className="object-contain object-right-bottom"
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
      <section id="rti-act" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Statutory Alignment
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A2540]">
              Statutory Safeguards &amp; Time-Bound Delivery
            </h2>
            <Link
              href="/citizen/submit"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0C3273] hover:underline pt-1"
            >
              Start Section 6(1) Filing <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Clickable 3D Book Redirect to Constitution Rights Page */}
          <Link
            href="/constitution"
            className="group flex items-center gap-4 rounded-2xl border border-blue-200/90 bg-white/90 px-4 py-3 shadow-sm hover:shadow-md hover:border-[#1D63ED] transition-all"
          >
            <div className="relative h-20 w-24 shrink-0 transition-transform duration-300 group-hover:scale-110">
              <Image
                src="/images/dashboard/kb-book.png"
                alt="Constitution and RTI Act Book"
                fill
                sizes="96px"
                className="object-contain filter drop-shadow-md"
              />
            </div>
            <div className="pr-2">
              <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                Art. 19(1)(a) &bull; Fundamental Right
              </span>
              <div className="mt-1 text-sm font-extrabold text-[#0A2540] group-hover:text-[#1D63ED] transition-colors">
                Read Constitution &amp; Major Rights
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                <span>Click book to explore all rights</span>
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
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
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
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
                requiredRole: "CITIZEN",
                role: "Citizen Workspace",
                badge: "Applicants",
                desc: "Submit guided RTI requests, track live 30-day deadlines, respond to clarifications, download signed orders, and file appeals.",
                href: "/citizen/dashboard",
                cta: "Enter Citizen Portal",
                icon: Users,
              },
              {
                requiredRole: "GOVERNMENT OFFICER",
                role: "Officer Workspace",
                badge: "PIO Officers",
                desc: "Review assigned queues, inspect AI categorization & semantic precedents, draft RAG replies, and approve official responses.",
                href: "/officer/dashboard",
                cta: "Enter Officer Portal",
                icon: UserCheck,
              },
              {
                requiredRole: "ADMINISTRATOR",
                role: "Administrator Console",
                badge: "Governance",
                desc: "Provision officer accounts, configure statutory SLA days, manage departments, analyze compliance charts, and inspect audit logs.",
                href: "/admin/dashboard",
                cta: "Enter Admin Console",
                icon: ShieldCheck,
              },
            ].map((ws) => {
              const Icon = ws.icon;
              const targetHref =
                userRole === ws.requiredRole
                  ? ws.href
                  : `/login?role=${encodeURIComponent(ws.requiredRole)}&callbackUrl=${encodeURIComponent(ws.href)}${
                      userRole ? "&switchRole=1" : ""
                    }`;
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
                    href={targetHref}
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
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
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
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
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

      {/* Fixed Bottom-Left 3D Constitution Book Logo Redirect */}
      <Link
        href="/constitution"
        aria-label="Explore Constitution Rights & RTI Act"
        title="Click to read Indian Constitution & Fundamental Rights (RTI Highlighted)"
        className="group fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 flex items-center gap-2 rounded-2xl border border-white/85 bg-white/85 p-2 shadow-[0_12px_30px_rgba(12,50,115,0.18)] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-[#1D63ED] hover:bg-white hover:shadow-[0_18px_36px_rgba(29,99,237,0.24)]"
      >
        <div className="relative h-12 w-14 sm:h-14 sm:w-16 shrink-0 transition-transform duration-300 group-hover:scale-110">
          <Image
            src="/images/dashboard/kb-book.png"
            alt="3D Constitution Book"
            fill
            sizes="64px"
            className="object-contain filter drop-shadow-md"
          />
        </div>
        <div className="hidden sm:block pr-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#1D63ED]">
            Constitution
          </div>
          <div className="text-xs font-extrabold text-[#0A2540] leading-tight">
            Major Rights &amp; RTI
          </div>
        </div>
      </Link>
    </div>
  );
}
