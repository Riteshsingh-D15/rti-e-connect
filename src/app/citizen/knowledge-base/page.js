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
  FileText,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";

const TOPICS = [
  {
    title: "RTI Act Basics",
    desc: "Learn the fundamentals",
    icon: BookOpen,
    category: "basics",
  },
  {
    title: "Filing Process",
    desc: "Step-by-step guide",
    icon: Settings,
    category: "process",
  },
  {
    title: "Common FAQs",
    desc: "Get quick answers",
    icon: HelpCircle,
    category: "faqs",
  },
  {
    title: "Department List",
    desc: "Find relevant departments",
    icon: Building2,
    category: "departments",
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
    q: "What is the statutory application fee?",
    a: "The central application fee is ₹10. Citizens living Below Poverty Line (BPL) are completely exempt from paying any fee.",
    tag: "Fees",
  },
  {
    q: "What if the information is denied or delayed?",
    a: "You have the right to file a Section 19(1) First Appeal with the First Appellate Authority within 30 days of the deadline expiry.",
    tag: "Appeals",
  },
];

export default function KnowledgeBasePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");

  const filteredGuides = GUIDES.filter(
    (g) =>
      (selectedTag === "All" || g.tag === selectedTag) &&
      (g.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.a.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <div className="space-y-6 pt-2">
        {/* Header with Title & 3D RTI Act Book + Plant Graphic */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Knowledge Base
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">
              Search past RTIs and learn more about RTI Act.
            </p>
          </div>

          {/* 3D RTI Book Graphic */}
          <div className="relative h-24 w-28 sm:h-36 sm:w-40 md:h-48 md:w-52 shrink-0 -mt-2 sm:-mt-4 transition-transform hover:scale-105">
            <Image
              src="/images/dashboard/kb-book.png"
              alt="RTI Act 2005 Book"
              fill
              sizes="(max-width: 640px) 144px, (max-width: 768px) 176px, 208px"
              className="object-contain filter drop-shadow-lg"
              priority
            />
          </div>
        </div>

        {/* Search Bar with Blue Capsule Button */}
        <div className="max-w-2xl">
          <div className="relative flex items-center rounded-full border border-slate-200/90 bg-white p-1.5 shadow-xs transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
            <Search className="ml-3.5 h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for previous RTIs, departments, or topics..."
              className="w-full bg-transparent px-3 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#1D63ED] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search</span>
            </button>
          </div>
        </div>

        {/* Popular Topics 4 Cards Grid */}
        <div>
          <h2 className="text-sm font-bold text-slate-900 mb-3">Popular Topics</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {TOPICS.map(({ title, desc, icon: Icon }) => (
              <div
                key={title}
                className="group flex flex-col items-center justify-center rounded-2xl border border-white/80 bg-white/95 p-5 text-center shadow-xs transition hover:border-blue-200 hover:shadow-sm cursor-pointer backdrop-blur-xs"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-[#1D63ED] transition group-hover:scale-110 group-hover:bg-[#1D63ED] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="mt-3 text-xs font-bold text-slate-900 group-hover:text-[#1D63ED] transition-colors">
                  {title}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                  {desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Frequently Asked Legal Guidance Cards */}
        <div className="rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xs backdrop-blur-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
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
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[9.5px] font-bold text-blue-600">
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
      </div>
    </RoleShell>
  );
}
