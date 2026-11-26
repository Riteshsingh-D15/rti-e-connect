"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useLanguage } from "@/components/providers/language-provider";
import {
  LayoutGrid,
  Bot,
  FileText,
  Search,
  BookOpen,
  Folder,
  User,
  LogOut,
  X,
  Briefcase,
  BarChart3,
  ShieldCheck,
  MessageSquare,
  Users,
  Building2,
  Settings,
  PieChart,
  Landmark,
  Scale,
} from "lucide-react";

const NAV = {
  CITIZEN: [
    { label: "Dashboard", labelKey: "dashboard", href: "/citizen/dashboard", icon: LayoutGrid },
    { label: "AI Assistant", labelKey: "aiAssistant", href: "/citizen/ai-assistant", icon: Bot },
    { label: "File RTI", labelKey: "fileRti", href: "/citizen/submit", icon: FileText },
    { label: "Track Status", labelKey: "trackStatus", href: "/citizen/track", icon: Search },
    { label: "First Appeals", labelKey: "appeals", href: "/citizen/appeals", icon: Scale },
    { label: "Knowledge Base", labelKey: "knowledgeBase", href: "/citizen/knowledge-base", icon: BookOpen },
    { label: "Constitution Rights", labelKey: "constitutionRights", href: "/constitution", icon: Landmark },
    { label: "Documents", labelKey: "documents", href: "/citizen/documents", icon: Folder },
    { label: "Profile", labelKey: "profile", href: "/citizen/profile", icon: User },
  ],
  "GOVERNMENT OFFICER": [
    { label: "Dashboard", href: "/officer/dashboard", icon: LayoutGrid },
    { label: "Applications", href: "/officer/applications", icon: Briefcase },
    { label: "AI Analysis", href: "/officer/ai-analysis", icon: BarChart3 },
    { label: "Semantic Search", href: "/officer/semantic-search", icon: Search },
    { label: "Responses", href: "/officer/responses", icon: MessageSquare },
    { label: "Appeals Docket", href: "/officer/appeals", icon: ShieldCheck },
  ],
  ADMINISTRATOR: [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutGrid },
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Officers", href: "/admin/officers", icon: Briefcase },
    { label: "Departments", href: "/admin/departments", icon: Building2 },
    { label: "Analytics", href: "/admin/analytics", icon: PieChart },
    { label: "System & Audit", href: "/admin/settings", icon: Settings },
  ],
};

function SidebarContent({ role, pathname, onNavigate }) {
  useSession();
  const { t } = useLanguage();
  const items = NAV[role] || NAV.CITIZEN;

  return (
    <div className="flex h-full flex-col justify-between bg-gradient-to-b from-[#F2F6FA]/95 to-[#EBF2F9]/95 backdrop-blur-md border-r border-[#D9E3EF] text-slate-700">
      {/* Brand Header */}
      <div>
        <div className="flex items-center justify-between px-6 py-6 border-b border-slate-200/60">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center gap-3 transition hover:opacity-90"
          >
            <div className="relative h-10 w-9 shrink-0 flex items-center justify-center">
              <Image
                src="/images/landing/emblem.png"
                alt="National Emblem of India"
                width={36}
                height={40}
                className="object-contain"
                priority
              />
            </div>
            <div>
              <div className="text-base font-black tracking-tight text-slate-900 leading-tight">
                RTI
              </div>
              <div className="text-sm font-bold tracking-tight text-slate-800 leading-tight">
                Intelligence
              </div>
            </div>
          </Link>

          {onNavigate ? (
            <button
              type="button"
              onClick={onNavigate}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          ) : null}
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main navigation" className="px-3.5 py-4">
          <ul className="space-y-1">
            {items.map(({ label, labelKey, href, icon: Icon }) => {
              const displayLabel =
                role === "CITIZEN" && labelKey ? t(labelKey) : label;
              const active =
                pathname === href ||
                (href !== "/citizen/dashboard" &&
                  href !== "/officer/dashboard" &&
                  href !== "/admin/dashboard" &&
                  pathname.startsWith(href + "/"));

              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    className={`group flex items-center gap-3.5 rounded-2xl px-4 py-2.5 text-xs transition-all ${
                      active
                        ? "bg-[#E1EDFE] font-semibold text-[#1D63ED] shadow-xs"
                        : "font-medium text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        active
                          ? "text-[#1D63ED]"
                          : "text-slate-500 group-hover:text-slate-800"
                      }`}
                    />
                    <span className="truncate">{displayLabel}</span>
                  </Link>
                </li>
              );
            })}

            {/* Logout Link */}
            <li>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="group flex w-full items-center gap-3.5 rounded-2xl px-4 py-2.5 text-xs font-medium text-slate-600 transition-all hover:bg-rose-50 hover:text-rose-600 text-left"
              >
                <LogOut className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-rose-600 transition-colors" />
                <span>{role === "CITIZEN" ? t("logout") : "Logout"}</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {/* Bottom Miniature Parliament House Widget */}
      <div className="p-4 border-t border-slate-200/60">
        <div className="overflow-hidden rounded-xl bg-white/70 p-2 border border-slate-200/60 shadow-xs">
          <div className="relative h-16 w-full rounded-lg overflow-hidden bg-slate-100">
            <Image
              src="/images/dashboard/sidebar-parliament.png"
              alt="Parliament of India"
              fill
              className="object-cover"
              sizes="180px"
            />
          </div>
          <div className="mt-2 text-center">
            <div className="text-[11px] font-bold text-slate-800 tracking-tight">
              {role === "CITIZEN" ? t("empowerTagline") : "Right to Information"}
            </div>
            <div className="text-[9.5px] font-medium text-slate-500">
              {role === "CITIZEN" ? t("empoweredCitizens") : "Empowered Citizens"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({
  role = "CITIZEN",
  mobileOpen = false,
  onCloseMobile,
}) {
  const pathname = usePathname();

  return (
    <>
      {/* Fixed Desktop Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col">
        <SidebarContent role={role} pathname={pathname} />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 flex w-68 max-w-[85vw] flex-col shadow-2xl">
            <SidebarContent
              role={role}
              pathname={pathname}
              onNavigate={onCloseMobile}
            />
          </aside>
        </div>
      ) : null}
    </>
  );
}
