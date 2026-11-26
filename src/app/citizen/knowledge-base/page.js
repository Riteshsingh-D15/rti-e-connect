"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  BookOpen,
  Settings,
  HelpCircle,
  Building2,
  Gavel,
  ArrowRight,
  Landmark,
  Sparkles,
} from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { CIC_LANDMARK_DECISIONS } from "@/lib/constitution-rights";
import { useLanguage } from "@/components/providers/language-provider";

const TOPICS = [
  {
    title: "RTI Act Basics",
    desc: "Learn the fundamentals",
    icon: BookOpen,
    category: "Eligibility",
  },
  {
    title: "Filing & Timeline",
    desc: "30-day & 48h rules",
    icon: Settings,
    category: "Timeline",
  },
  {
    title: "Common FAQs",
    desc: "Get quick answers",
    icon: HelpCircle,
    category: "All",
  },
  {
    title: "Appeals & Remedies",
    desc: "Section 19(1) guide",
    icon: Building2,
    category: "Appeals",
  },
];

const GUIDES = [
  {
    q: "Who is eligible to file an RTI request?",
    a: "Any citizen of India can file an RTI request under Section 3 of the Right to Information Act, 2005.",
    tag: "Eligibility",
  },
  {
    q: "What is the statutory time limit for receiving an RTI response?",
    a: "Under Section 7(1), the PIO must reply within 30 days of receipt. If the information concerns life or liberty, reply must be provided within 48 hours.",
    tag: "Timeline",
  },
  {
    q: "What exemptions can stop disclosure (Section 8 & 9)?",
    a: "Section 8 exempts information affecting national sovereignty, commercial trade secrets without public interest, pending investigations, or unwarranted third-party privacy.",
    tag: "Eligibility",
  },
  {
    q: "What if the information is denied or delayed?",
    a: "You have the right to file a Section 19(1) First Appeal with the First Appellate Authority within 30 days of the deadline expiry.",
    tag: "Appeals",
  },
];

export default function KnowledgeBasePage() {
  const { t, lang } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");

  const filteredGuides = GUIDES.filter(
    (g) =>
      (selectedTag === "All" || g.tag === selectedTag) &&
      (g.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.a.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredDecisions = CIC_LANDMARK_DECISIONS.filter(
    (d) =>
      d.citation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.summary.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <div className="space-y-6 pt-2">
        {/* Header with Title & Clickable 3D RTI Act Book -> /constitution */}
        <div className="flex flex-col-reverse sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {t("kbHeading")}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500">
              {t("kbSub")}
            </p>
            <Link
              href="/constitution"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 transition"
            >
              <Landmark className="h-3.5 w-3.5 text-amber-600" />
              <span>
                {lang === "hi"
                  ? "3D किताब पर क्लिक करें: संविधान व मौलिक अधिकार पढ़ें"
                  : "Click 3D Book to Explore Constitution & Fundamental Rights"}
              </span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {/* Clickable 3D RTI Book Graphic Redirecting to /constitution */}
          <Link
            href="/constitution"
            title="Click to open Indian Constitution & Fundamental Rights (RTI Highlighted)"
            className="group relative flex flex-col items-center shrink-0 self-end sm:self-auto"
          >
            <div className="relative h-28 w-32 sm:h-40 sm:w-44 md:h-48 md:w-52 transition-transform duration-300 group-hover:scale-105">
              <Image
                src="/images/dashboard/kb-book.png"
                alt="Open Constitution and RTI Act 2005 Book"
                fill
                sizes="(max-width: 640px) 144px, (max-width: 768px) 176px, 208px"
                className="object-contain filter drop-shadow-lg"
                priority
              />
            </div>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#0C3273] px-3 py-1 text-[10px] font-bold text-white shadow-sm group-hover:bg-[#1D63ED] transition-colors">
              <Sparkles className="h-2.5 w-2.5 text-amber-300" />
              <span>{t("openConstitutionBook")}</span>
              <ArrowRight className="h-2.5 w-2.5" />
            </span>
          </Link>
        </div>

        {/* Search Bar with Blue Capsule Button */}
        <div className="max-w-2xl">
          <div className="relative flex items-center rounded-full border border-slate-200/90 bg-white p-1.5 shadow-xs transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
            <Search className="ml-3.5 h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search RTI rules, CIC rulings, exemptions, or appeals..."
              className="w-full bg-transparent px-3 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#1D63ED] px-4 sm:px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>
        </div>

        {/* Popular Topics 4 Cards Grid */}
        <div>
          <h2 className="text-sm font-bold text-slate-900 mb-3">Popular Topics</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {TOPICS.map(({ title, desc, icon: Icon, category }) => {
              const active = selectedTag === category;
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => setSelectedTag(category)}
                  className={`group flex flex-col items-center justify-center rounded-2xl border p-4 sm:p-5 text-center shadow-xs transition cursor-pointer backdrop-blur-xs ${
                    active
                      ? "border-[#1D63ED] bg-blue-50/90 ring-2 ring-blue-200"
                      : "border-white/80 bg-white/95 hover:border-blue-200 hover:shadow-sm"
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                      active
                        ? "bg-[#1D63ED] text-white"
                        : "bg-blue-50 text-[#1D63ED] group-hover:scale-110 group-hover:bg-[#1D63ED] group-hover:text-white"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="mt-3 text-xs font-bold text-slate-900 group-hover:text-[#1D63ED] transition-colors">
                    {title}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                    {desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Frequently Asked Legal Guidance Cards */}
        <div className="rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xs backdrop-blur-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900">
              Essential RTI Act Guidelines
            </h3>
            <Link
              href="/citizen/ai-assistant"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D63ED] hover:underline"
            >
              Ask AI for More Help <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredGuides.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-100/90 bg-slate-50/50 p-3.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {item.q}
                  </span>
                  <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[9.5px] font-bold text-blue-600">
                    {item.tag}
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-600 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Landmark CIC & Supreme Court Decisions */}
        <div className="rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xs backdrop-blur-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Gavel className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  Landmark CIC &amp; Supreme Court RTI Rulings
                </h3>
                <p className="text-[10.5px] text-slate-500">
                  Binding precedents you can cite when filing RTIs or First Appeals
                </p>
              </div>
            </div>
            <Link
              href="/constitution"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D63ED] hover:underline"
            >
              Constitutional Rights <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {filteredDecisions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredDecisions.map((decision) => (
                <div
                  key={decision.id}
                  className="rounded-xl border border-indigo-100/80 bg-indigo-50/30 p-3.5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-[#0C3273]">
                      {decision.citation}
                    </span>
                    <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[9.5px] font-bold text-indigo-700">
                      {decision.topic}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-600 leading-relaxed">
                    {decision.summary}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-2">
              No CIC landmark rulings matched your filter &ldquo;{searchQuery}&rdquo;.
            </p>
          )}
        </div>
      </div>
    </RoleShell>
  );
}
