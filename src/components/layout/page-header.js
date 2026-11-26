"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useLanguage } from "@/components/providers/language-provider";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  CircleAlert,
  Globe,
  Home,
  Menu,
  Search,
} from "lucide-react";

import { subscribeApplicationSync } from "@/lib/realtime-sync";

const NOTIF_CACHE_TTL_MS = 8000;
let cachedNotifications = null;
let cachedNotificationsAt = 0;

function notificationTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Recently"
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
}

export function PageHeader({
  title,
  subtitle,
  userRole = "CITIZEN",
  onOpenMobileNav,
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const { lang, toggleLang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(
    () => cachedNotifications || []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quickRef, setQuickRef] = useState("");

  const fetchNotifications = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to load notifications.");
      }
      const list = Array.isArray(data) ? data : [];
      cachedNotifications = list;
      cachedNotificationsAt = Date.now();
      setNotifications(list);
    } catch (requestError) {
      setError(requestError.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const now = Date.now();
    if (!cachedNotifications || now - cachedNotificationsAt > NOTIF_CACHE_TTL_MS) {
      fetch("/api/notifications", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (active && Array.isArray(data)) {
            cachedNotifications = data;
            cachedNotificationsAt = Date.now();
            setNotifications(data);
          }
        })
        .catch(() => {});
    }
    const unsub = subscribeApplicationSync(() => {
      cachedNotificationsAt = 0;
      fetch("/api/notifications", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (active && Array.isArray(data)) {
            cachedNotifications = data;
            cachedNotificationsAt = Date.now();
            setNotifications(data);
          }
        })
        .catch(() => {});
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const toggleNotifications = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      fetchNotifications();
    }
  };

  const markRead = async (notification) => {
    if (notification.isRead || notification.read) return;
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notification.id }),
      });
      if (response.ok) {
        setNotifications((current) => {
          const next = current.map((item) =>
            item.id === notification.id
              ? { ...item, isRead: true, read: true }
              : item
          );
          cachedNotifications = next;
          return next;
        });
      }
    } catch {}
  };

  const markAllRead = async () => {
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (response.ok) {
        setNotifications((current) => {
          const next = current.map((item) => ({
            ...item,
            isRead: true,
            read: true,
          }));
          cachedNotifications = next;
          return next;
        });
      }
    } catch {}
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickRef.trim();
    if (!q) return;
    if (userRole === "CITIZEN") {
      router.push(`/citizen/track?ref=${encodeURIComponent(q)}`);
    } else if (userRole === "GOVERNMENT OFFICER") {
      router.push(`/officer/semantic-search?q=${encodeURIComponent(q)}`);
    } else {
      router.push(`/admin/users`);
    }
    setQuickRef("");
  };

  const unreadCount = notifications.filter(
    (item) => !item.isRead && !item.read
  ).length;

  const userInitial =
    (session?.user?.name && session.user.name.charAt(0).toUpperCase()) || "R";

  return (
    <header className="no-print relative flex items-center justify-between gap-4 py-2">
      {/* Mobile nav toggle */}
      {onOpenMobileNav ? (
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden shadow-xs"
        >
          <Menu className="h-5 w-5" />
        </button>
      ) : null}

      {/* Modern Search Capsule */}
      <form onSubmit={handleQuickSearch} className="flex-1 max-w-sm">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={quickRef}
            onChange={(e) => setQuickRef(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="w-full rounded-full border border-slate-200/80 bg-white/90 py-1.5 pr-4 pl-9 text-xs text-slate-700 shadow-xs transition placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </form>

      {/* Right Controls: Back to Home, Language Toggle, Notifications & User Avatar */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        {/* Back to Home Button (All Dashboards: Citizen, Officer, Admin) */}
        <Link
          href="/"
          title="Back to Home"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1.5 text-[11px] font-bold text-[#0C3273] shadow-2xs transition hover:border-blue-300 hover:bg-blue-50"
        >
          <Home className="h-3.5 w-3.5 text-[#1D63ED]" />
          <span className="hidden sm:inline">
            {userRole === "CITIZEN" && lang === "hi" ? "होम" : "Back to Home"}
          </span>
        </Link>

        {userRole === "CITIZEN" && (
          <button
            type="button"
            onClick={toggleLang}
            title="Switch Language (English / हिंदी)"
            aria-label="Switch Language"
            className="inline-flex items-center gap-1 rounded-full border border-blue-200/80 bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#0C3273] shadow-2xs transition hover:bg-blue-50"
          >
            <Globe className="h-3.5 w-3.5 text-[#1D63ED]" />
            <span>{lang === "en" ? "हिंदी" : "EN"}</span>
          </button>
        )}

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={toggleNotifications}
            aria-label="Notifications"
            aria-expanded={open}
            className="relative flex h-8 w-8 items-center justify-center rounded-full text-slate-600 transition hover:bg-white/80 hover:text-slate-900"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span className="absolute top-0 right-0 flex h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
            ) : null}
          </button>

          {open ? (
            <section className="absolute top-10 right-0 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                <div>
                  <h2 className="text-xs font-bold text-slate-800">
                    Notifications
                  </h2>
                  <p className="text-[10px] text-slate-500">
                    {unreadCount > 0
                      ? `${unreadCount} unread update${unreadCount > 1 ? "s" : ""}`
                      : "All caught up"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold text-[#2563EB] hover:bg-blue-50"
                    >
                      <CheckCheck className="h-3 w-3" />
                      Clear
                    </button>
                  ) : null}
                  <button
                    type="button"
                    aria-label="Close notifications"
                    onClick={() => setOpen(false)}
                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {error ? (
                <div role="alert" className="flex gap-2 p-3 text-xs text-rose-700">
                  <CircleAlert className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              ) : loading && notifications.length === 0 ? (
                <div className="p-4 text-xs text-slate-500">
                  Loading notifications...
                </div>
              ) : notifications.length ? (
                <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.map((item) => {
                    const isRead = item.isRead || item.read;
                    return (
                      <li
                        key={item.id}
                        className={`p-3 transition ${
                          isRead ? "bg-white" : "bg-blue-50/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            {item.link ? (
                              <Link
                                href={item.link}
                                onClick={() => {
                                  markRead(item);
                                  setOpen(false);
                                }}
                                className="text-xs font-bold text-slate-800 hover:text-[#2563EB]"
                              >
                                {item.title || item.type}
                              </Link>
                            ) : (
                              <p className="text-xs font-bold text-slate-800">
                                {item.title || item.type}
                              </p>
                            )}
                            <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                              {item.message}
                            </p>
                          </div>
                          {!isRead ? (
                            <button
                              type="button"
                              onClick={() => markRead(item)}
                              className="rounded p-1 text-[#2563EB] hover:bg-blue-100"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="p-4 text-center text-xs text-slate-500">
                  No notifications yet.
                </div>
              )}
            </section>
          ) : null}
        </div>

        {/* User Avatar Circle */}
        <Link
          href={
            userRole === "CITIZEN"
              ? "/citizen/profile"
              : userRole === "GOVERNMENT OFFICER"
              ? "/officer/dashboard"
              : "/admin/dashboard"
          }
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#102A43] text-white font-bold text-xs shadow-xs hover:ring-2 hover:ring-blue-300 transition-all"
        >
          {userInitial}
        </Link>
      </div>
    </header>
  );
}
