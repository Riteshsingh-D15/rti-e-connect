"use client";

import { isApplicationAssignedToOfficer } from "@/lib/routing-rules";

const SYNC_KEY = "rti_synced_applications_v1";
const CHANNEL_NAME = "rti_realtime_sync";

export function getLocalSyncedApplications() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SYNC_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function publishApplicationSync(application) {
  if (typeof window === "undefined" || !application?.referenceNumber) return;

  try {
    const existing = getLocalSyncedApplications();
    const filtered = existing.filter(
      (a) =>
        a.id !== application.id &&
        a.referenceNumber?.toLowerCase() !== application.referenceNumber.toLowerCase()
    );
    // Retain up to 25 most recent applications in browser sync cache
    const updated = [application, ...filtered].slice(0, 25);
    window.localStorage.setItem(SYNC_KEY, JSON.stringify(updated));

    if (typeof window.BroadcastChannel === "function") {
      const ch = new window.BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: "APP_SYNC", application });
      ch.close();
    }
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function subscribeApplicationSync(onSync) {
  if (typeof window === "undefined") return () => {};

  let ch = null;
  if (typeof window.BroadcastChannel === "function") {
    ch = new window.BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = (event) => {
      if (event?.data?.type === "APP_SYNC") {
        onSync(event.data.application);
      }
    };
  }

  const handleStorage = (event) => {
    if (event.key === SYNC_KEY) {
      onSync(null);
    }
  };
  window.addEventListener("storage", handleStorage);

  return () => {
    if (ch) ch.close();
    window.removeEventListener("storage", handleStorage);
  };
}

function isLocalAppVisibleToViewer(app, viewer) {
  if (!app) return false;
  if (!viewer || typeof viewer === "boolean") {
    return Boolean(viewer);
  }

  const { role, userId, department } = viewer;
  if (role === "ADMINISTRATOR") return true;
  if (role === "CITIZEN") {
    return !userId || app.citizenId === userId;
  }
  if (role === "GOVERNMENT OFFICER") {
    return isApplicationAssignedToOfficer(app, {
      id: userId,
      department,
      isActive: true,
    });
  }
  return false;
}

/**
 * Merges server applications with locally persisted recent filings (important for
 * serverless /tmp environments where separate lambda instances may not share disk),
 * strictly scoped so no officer sees applications assigned to another department/officer.
 */
export async function mergeAndRehydrateApplications(
  serverApps = [],
  viewerOrFlag = false
) {
  const localApps = getLocalSyncedApplications();
  if (!localApps.length) return serverApps;

  const isObjViewer = viewerOrFlag && typeof viewerOrFlag === "object";
  const allowSync = isObjViewer ? true : Boolean(viewerOrFlag);

  const serverRefs = new Set(
    serverApps.map((a) => String(a.referenceNumber || "").toLowerCase())
  );
  const serverIds = new Set(serverApps.map((a) => String(a.id || "")));

  const missingOnServer = localApps.filter(
    (la) =>
      la?.referenceNumber &&
      !serverRefs.has(String(la.referenceNumber).toLowerCase()) &&
      !serverIds.has(String(la.id || ""))
  );

  // Only rehydrate applications relevant to the viewer onto an empty serverless container
  const scopedMissing = missingOnServer.filter((la) =>
    isLocalAppVisibleToViewer(la, viewerOrFlag)
  );

  if (scopedMissing.length > 0 && allowSync) {
    try {
      await fetch("/api/applications/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applications: scopedMissing }),
      });
    } catch {
      // Even if background rehydration fails, merge strictly scoped items for display
    }
  }

  if (scopedMissing.length === 0) return serverApps;

  const merged = [...scopedMissing, ...serverApps];
  return merged.sort(
    (a, b) =>
      new Date(b.filingDate || b.createdAt || 0).getTime() -
      new Date(a.filingDate || a.createdAt || 0).getTime()
  );
}
