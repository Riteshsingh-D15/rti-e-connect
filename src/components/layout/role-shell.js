"use client";

import { useState } from "react";
import Image from "next/image";
import { Sidebar } from "@/components/layout/sidebar";
import { PageHeader } from "@/components/layout/page-header";

export function RoleShell({
  children,
  title,
  subtitle,
  userRole = "CITIZEN",
  showParliamentBg = true,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EBF3FD] via-[#F4F8FE] to-[#F8FAFC] text-[#102A43] relative overflow-x-hidden">
      {/* Background Parliament House Artwork (Top Right) */}
      {showParliamentBg && (
        <div className="pointer-events-none absolute top-0 right-0 w-[380px] sm:w-[500px] md:w-[620px] h-[190px] sm:h-[230px] md:h-[260px] opacity-75 z-0 select-none overflow-hidden">
          <Image
            src="/images/landing/parliament-hero.png"
            alt=""
            fill
            sizes="(max-width: 640px) 380px, (max-width: 768px) 500px, 620px"
            priority
            className="object-contain object-top-right filter saturate-[1.15] contrast-[1.05]"
          />
        </div>
      )}

      {/* Shared Navigation Sidebar */}
      <Sidebar
        role={userRole}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Content Area */}
      <main className="relative z-10 min-w-0 p-4 sm:p-6 lg:ml-60 lg:p-7">
        <div className="mx-auto w-full max-w-[1400px] space-y-5">
          <PageHeader
            title={title}
            subtitle={subtitle}
            userRole={userRole}
            onOpenMobileNav={() => setMobileOpen(true)}
          />
          <div className="min-w-0">{children}</div>
        </div>
      </main>
    </div>
  );
}
