"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Gavel,
  Globe,
  Home,
  Scale,
  Sparkles,
  CheckCircle2,
  Landmark,
} from "lucide-react";
import {
  FUNDAMENTAL_RIGHTS,
  CONSTITUTION_OTHER_PILLARS,
  RTI_CONSTITUTIONAL_MILESTONES,
} from "@/lib/constitution-rights";
import { useLanguage } from "@/components/providers/language-provider";

export default function ConstitutionRightsPage() {
  const { lang, toggleLang } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#DCEAF8] via-[#EBF3FC] to-[#F4F8FE] text-[#0A2540] relative overflow-x-hidden">
      {/* Subtle Parliament Artwork Background */}
      <div className="pointer-events-none absolute top-0 right-0 w-[340px] sm:w-[520px] md:w-[680px] h-[200px] sm:h-[260px] opacity-60 z-0 select-none overflow-hidden">
        <Image
          src="/images/landing/parliament-hero.png"
          alt="Parliament of India"
          fill
          sizes="(max-width: 640px) 340px, (max-width: 768px) 520px, 680px"
          priority
          className="object-contain object-top-right filter saturate-[1.15]"
        />
      </div>

      {/* Top Sticky Frosted Navbar */}
      <header className="sticky top-0 z-40 bg-[#E2EDFA]/80 backdrop-blur-md border-b border-white/70 shadow-xs px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#0C3273] hover:bg-blue-50 transition"
            >
              <Home className="h-3.5 w-3.5 text-[#1D63ED]" />
              <span>{lang === "hi" ? "होम पर वापस" : "Back to Home"}</span>
            </Link>

            <Link
              href="/citizen/knowledge-base"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#1D63ED] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{lang === "hi" ? "ज्ञान कोष" : "Knowledge Base"}</span>
            </Link>

            <Link href="/" className="hidden sm:flex items-center gap-2">
              <Image
                src="/images/landing/emblem.png"
                alt="National Emblem"
                width={26}
                height={32}
                className="object-contain"
              />
              <span className="text-sm font-extrabold text-[#08214D]">
                RTI Intelligence
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-[#0C3273] shadow-2xs hover:bg-blue-50 transition"
            >
              <Globe className="h-3.5 w-3.5 text-[#1D63ED]" />
              <span>{lang === "en" ? "हिंदी में पढ़ें" : "Read in English"}</span>
            </button>

            <Link
              href="/citizen/submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1D63ED] px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
            >
              <span>{lang === "hi" ? "RTI दर्ज करें" : "File RTI"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Hero Banner with 3D Book */}
        <section className="rounded-3xl border border-white/80 bg-white/85 backdrop-blur-md p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold text-amber-800">
                <Landmark className="h-3.5 w-3.5 text-amber-600" />
                <span>
                  {lang === "hi"
                    ? "भारत का संविधान • भाग III (मौलिक अधिकार)"
                    : "Constitution of India • Part III (Articles 12 – 35)"}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[#08214D] leading-tight">
                {lang === "hi"
                  ? "भारतीय संविधान के प्रमुख मौलिक अधिकार"
                  : "Fundamental Rights & Major Constitutional Protections"}
              </h1>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {lang === "hi"
                  ? "भारतीय संविधान प्रत्येक नागरिक को छह मौलिक अधिकारों की गारंटी देता है। इनमें से अनुच्छेद 19(1)(a) (वाक् और अभिव्यक्ति की स्वतंत्रता) तथा अनुच्छेद 21 के अंतर्गत 'सूचना का अधिकार (RTI)' एक महत्वपूर्ण संवैधानिक अधिकार के रूप में स्थापित है।"
                  : "Explore all six Fundamental Rights guaranteed under Part III of the Constitution of India — highlighting how the Right to Information (RTI) emerges directly from Article 19(1)(a) and Article 21."}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#rti-spotlight"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0C3273] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#143B78] transition"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>
                    {lang === "hi"
                      ? "RTI अधिकार विशेष खंड देखें"
                      : "Jump to RTI Constitutional Spotlight"}
                  </span>
                </a>
                <Link
                  href="/citizen/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <span>{lang === "hi" ? "नागरिक पोर्टल" : "Citizen Portal"}</span>
                </Link>
              </div>
            </div>

            {/* 3D Book Illustration */}
            <div className="relative h-36 w-40 sm:h-48 sm:w-52 shrink-0">
              <Image
                src="/images/dashboard/kb-book.png"
                alt="Constitution and RTI Act 2005 3D Book"
                fill
                sizes="210px"
                className="object-contain filter drop-shadow-xl"
                priority
              />
            </div>
          </div>
        </section>

        {/* RTI HIGHLIGHTED CONSTITUTIONAL SPOTLIGHT */}
        <section
          id="rti-spotlight"
          className="relative overflow-hidden rounded-3xl border-2 border-[#2563EB] bg-gradient-to-br from-[#0C3273] via-[#134292] to-[#1D63ED] p-6 sm:p-8 text-white shadow-xl"
        >
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-300/50 px-3 py-1 text-[11px] font-bold text-amber-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {lang === "hi"
                    ? "संवैधानिक विशेष आकर्षण • सूचना का अधिकार (RTI)"
                    : "HIGHLIGHTED RIGHT • RIGHT TO INFORMATION (RTI)"}
                </span>
              </div>

              <h2 className="text-xl sm:text-3xl font-black tracking-tight">
                {lang === "hi"
                  ? "अनुच्छेद 19(1)(a) व अनुच्छेद 21: जानने का मौलिक अधिकार"
                  : "Article 19(1)(a) & Article 21: The Fundamental Right to Know"}
              </h2>

              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                {lang === "hi"
                  ? "हालांकि 'सूचना का अधिकार' शब्द संविधान में अलग से नहीं लिखा है, भारत के सर्वोच्च न्यायालय ने राज नारायण (1975) और एस.पी. गुप्ता (1981) निर्णयों में स्पष्ट किया कि पारदर्शिता व जानने का अधिकार अनुच्छेद 19(1)(a) में निहित मौलिक अधिकार है, जिसे RTI अधिनियम 2005 द्वारा कानून का रूप दिया गया।"
                  : "Even before the RTI Act 2005 was enacted, the Supreme Court of India ruled that a citizen cannot exercise true Freedom of Speech & Expression (Article 19(1)(a)) or Life & Liberty (Article 21) without access to public information. Parliamentary democracy thrives on open governance."}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/citizen/submit"
                  className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-[#08214D] shadow-md hover:bg-amber-300 transition"
                >
                  <span>
                    {lang === "hi"
                      ? "अपना संवैधानिक RTI अधिकार उपयोग करें"
                      : "Exercise Your Right — File RTI Now"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/citizen/ai-assistant"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/30 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/25 transition"
                >
                  <span>{lang === "hi" ? "AI से मार्गदर्शन लें" : "Ask AI Assistant"}</span>
                </Link>
              </div>
            </div>

            {/* Milestones timeline inside spotlight */}
            <div className="lg:col-span-5 space-y-2.5 bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/20">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200 pb-1 border-b border-white/15">
                <Gavel className="h-4 w-4" />
                <span>Constitutional Evolution of RTI</span>
              </div>
              {RTI_CONSTITUTIONAL_MILESTONES.map((m) => (
                <div key={m.year} className="space-y-0.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">{m.caseName}</span>
                    <span className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                      {m.year}
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-100 leading-snug">{m.principle}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ALL 6 FUNDAMENTAL RIGHTS GRID */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-2xl font-extrabold text-[#08214D]">
                {lang === "hi"
                  ? "संविधान के 6 प्रमुख मौलिक अधिकार (भाग III)"
                  : "All 6 Fundamental Rights (Part III of Constitution)"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {lang === "hi"
                  ? "सूचना का अधिकार (RTI) अनुच्छेद 19–22 के अंतर्गत विशेष रूप से हाइलाइट किया गया है।"
                  : "Right to Freedom (Articles 19–22) is highlighted in blue to show its direct link to your RTI rights."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {FUNDAMENTAL_RIGHTS.map((right) => (
              <article
                key={right.id}
                className={`rounded-2xl p-5 sm:p-6 transition-all flex flex-col justify-between ${
                  right.isRtiHighlighted
                    ? "border-2 border-[#1D63ED] bg-gradient-to-br from-blue-50/95 via-white to-indigo-50/80 shadow-lg ring-4 ring-blue-500/15"
                    : "border border-white/90 bg-white/90 shadow-xs hover:shadow-md backdrop-blur-xs"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-bold ${
                        right.isRtiHighlighted
                          ? "bg-[#1D63ED] text-white shadow-xs"
                          : "bg-blue-50 text-[#0C3273]"
                      }`}
                    >
                      {right.isRtiHighlighted ? (
                        <Sparkles className="h-3 w-3 text-amber-300" />
                      ) : (
                        <Scale className="h-3 w-3" />
                      )}
                      {right.articles}
                    </span>

                    <span
                      className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full ${
                        right.isRtiHighlighted
                          ? "bg-amber-100 text-amber-800 border border-amber-300"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {right.badge}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {lang === "hi" ? right.titleHi : right.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === "hi" ? right.summaryHi : right.summary}
                  </p>

                  {/* Sub-articles list */}
                  <ul className="space-y-2 pt-2 border-t border-slate-200/70">
                    {right.keyArticles.map((sub) => (
                      <li
                        key={sub.art}
                        className={`flex items-start gap-2 rounded-xl p-2 text-xs ${
                          sub.highlight
                            ? "bg-blue-100/80 border border-blue-300 text-[#08214D] font-medium"
                            : "bg-slate-50/80 text-slate-700"
                        }`}
                      >
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            sub.highlight ? "text-[#1D63ED]" : "text-slate-400"
                          }`}
                        />
                        <div>
                          <span className="font-bold text-slate-900">{sub.art}:</span>{" "}
                          <span>{sub.desc}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {right.isRtiHighlighted && (
                  <div className="mt-4 pt-3 border-t border-blue-200 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#1D63ED]">
                      ★ Primary Constitutional Shield for RTI Citizens
                    </span>
                    <Link
                      href="/citizen/submit"
                      className="inline-flex items-center gap-1 rounded-full bg-[#1D63ED] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 transition"
                    >
                      <span>File RTI</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* OTHER KEY CONSTITUTIONAL PILLARS */}
        <section className="space-y-3">
          <h2 className="text-base sm:text-xl font-extrabold text-[#08214D]">
            {lang === "hi"
              ? "अन्य प्रमुख संवैधानिक स्तंभ (नीति निर्देशक तत्व व कर्तव्य)"
              : "Other Key Constitutional Pillars & Statutory Link"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {CONSTITUTION_OTHER_PILLARS.map((pillar) => (
              <div
                key={pillar.part}
                className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-xs space-y-2"
              >
                <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                  {pillar.part}
                </span>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[#1D63ED]" />
                  <span>{pillar.title}</span>
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
