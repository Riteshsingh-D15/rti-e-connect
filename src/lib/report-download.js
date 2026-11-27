"use client";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatReportDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildVerificationSealId(app, signerName) {
  if (app?.officialResponse?.signatureId) return app.officialResponse.signatureId;
  const seed = `${app?.referenceNumber || "RTI"}-${signerName || "PIO"}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return `ESIGN-${(app?.referenceNumber || "RTI").replace(/[^A-Z0-9]/gi, "").slice(-8)}-${hash
    .toString(16)
    .toUpperCase()
    .padStart(6, "0")}`;
}

function isSafeSignatureImage(src) {
  return (
    typeof src === "string" &&
    src.startsWith("data:image/png;base64,") &&
    src.length < 250000
  );
}

/**
 * Returns true once the designated PIO officer has finished verification/approval/disposal.
 */
export function isOfficerVerificationCompleted(app) {
  if (!app) return false;
  if (
    ["Response Sent", "Completed", "Awaiting Approval", "Rejected with Reason"].includes(
      app.status
    )
  ) {
    return true;
  }
  if (["Approved", "Sent"].includes(app.officialResponse?.status)) {
    return true;
  }
  return false;
}

/**
 * Builds and downloads a self-contained official Verification & Disposal Report (.html)
 * with an authorized Public Information Officer signature & verification seal,
 * excluding confidential internal officer notes.
 */
export function downloadVerifiedReport(app) {
  if (typeof window === "undefined" || !app?.referenceNumber) return false;

  const generatedAt = formatReportDate(new Date().toISOString());
  const signerName =
    app.officialResponse?.signatureName ||
    app.officialResponse?.approvedBy ||
    app.aiAnalysis?.verifiedBy ||
    app.assignedOfficerName ||
    "Designated Public Information Officer";
  const signerDesignation =
    app.officialResponse?.signerDesignation ||
    "Public Information Officer (PIO)";
  const signedTimestamp = formatReportDate(
    app.officialResponse?.signedAt ||
      app.officialResponse?.sentAt ||
      app.officialResponse?.approvedAt ||
      app.aiAnalysis?.verifiedAt ||
      app.updatedAt
  );
  const sealId = buildVerificationSealId(app, signerName);

  const matchedWords =
    Array.isArray(app.aiAnalysis?.matchedKeywords) &&
    app.aiAnalysis.matchedKeywords.length > 0
      ? app.aiAnalysis.matchedKeywords.join(", ")
      : Array.isArray(app.aiAnalysis?.keywords)
      ? app.aiAnalysis.keywords.slice(0, 5).join(", ")
      : "Department Routed";

  const statusRows = (Array.isArray(app.statusHistory) ? app.statusHistory : [])
    .map(
      (entry) => `
      <tr>
        <td>${escapeHtml(formatReportDate(entry.createdAt))}</td>
        <td><strong>${escapeHtml(entry.status)}</strong></td>
        <td>${escapeHtml(entry.updatedBy || "System")}</td>
        <td>${escapeHtml(entry.remarks || "")}</td>
      </tr>`
    )
    .join("");

  const documentsHtml =
    Array.isArray(app.documents) && app.documents.length > 0
      ? `<ul>${app.documents
          .map((d) => `<li>${escapeHtml(d.fileName)}</li>`)
          .join("")}</ul>`
      : "<p>No external attachments uploaded.</p>";

  const signatureVisualHtml = isSafeSignatureImage(app.officialResponse?.signatureImage)
    ? `<img src="${app.officialResponse.signatureImage}" alt="Authorized PIO Signature" class="drawn-sign" />`
    : `<div class="cursive-sign">${escapeHtml(signerName)}</div>`;

  const officialReplyHtml = app.officialResponse
    ? `
      <div class="section">
        <h2>4. Verified PIO Section 7(1) Official Order &amp; Reply</h2>
        <div class="meta-grid">
          <div><span>Order Status</span><strong>${escapeHtml(
            app.officialResponse.status || app.status
          )}</strong></div>
          <div><span>Verified &amp; Approved By</span><strong>${escapeHtml(
            signerName
          )}</strong></div>
          <div><span>Approval Timestamp</span><strong>${escapeHtml(
            formatReportDate(app.officialResponse.approvedAt || app.updatedAt)
          )}</strong></div>
          <div><span>Dispatched Timestamp</span><strong>${escapeHtml(
            formatReportDate(app.officialResponse.sentAt)
          )}</strong></div>
        </div>
        <p class="field-label">Reply Subject</p>
        <div class="box"><strong>${escapeHtml(
          app.officialResponse.subject || app.subject
        )}</strong></div>
        ${
          app.officialResponse.responseText
            ? `<p class="field-label">Covering Reply Body</p><div class="box pre">${escapeHtml(
                app.officialResponse.responseText
              )}</div>`
            : ""
        }
        ${
          app.officialResponse.pointWiseResponse
            ? `<p class="field-label">Point-Wise Factual Schedule</p><div class="box pre">${escapeHtml(
                app.officialResponse.pointWiseResponse
              )}</div>`
            : ""
        }
        <p class="legal"><strong>Cited Legal Provisions:</strong> ${escapeHtml(
          app.officialResponse.legalProvisions || "RTI Act, 2005 — Section 7(1)"
        )}</p>
      </div>`
    : `
      <div class="section">
        <h2>4. Verification Decision Summary</h2>
        <div class="box">Current Status: <strong>${escapeHtml(
          app.status
        )}</strong> &bull; Verified &amp; Signed by PIO <strong>${escapeHtml(
        signerName
      )}</strong>.</div>
      </div>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>RTI Verification Report — ${escapeHtml(app.referenceNumber)}</title>
  <style>
    body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 0; padding: 28px; background: #f8fafc; }
    .report { max-width: 900px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; }
    .tricolor { height: 6px; background: linear-gradient(90deg, #FF9933 0%, #FFFFFF 50%, #138808 100%); }
    .header { padding: 24px 28px; border-bottom: 2px solid #102A43; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .header h1 { margin: 4px 0 0; font-size: 20px; color: #102A43; }
    .sub { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; font-weight: 700; }
    .badge { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; white-space: nowrap; }
    .section { padding: 20px 28px; border-bottom: 1px solid #e2e8f0; }
    h2 { margin: 0 0 12px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #1d4ed8; }
    .meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 18px; margin-bottom: 12px; }
    .meta-grid div { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 12px; }
    .meta-grid span { display: block; font-size: 11px; color: #64748b; }
    .meta-grid strong { display: block; font-size: 13px; color: #102A43; margin-top: 2px; }
    .field-label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569; margin: 10px 0 4px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; font-size: 13px; line-height: 1.55; }
    .pre { white-space: pre-line; }
    .legal { font-size: 12px; color: #334155; margin-top: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #102A43; color: #ffffff; font-size: 11px; text-transform: uppercase; }
    .signature-section { padding: 22px 28px; background: #fafcff; border-bottom: 1px solid #e2e8f0; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 20px; }
    .seal-box { display: flex; align-items: center; gap: 14px; }
    .stamp { width: 88px; height: 88px; border-radius: 999px; border: 2px dashed #1d4ed8; color: #1d4ed8; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; font-size: 9px; font-weight: 800; line-height: 1.25; transform: rotate(-6deg); background: rgba(239, 246, 255, 0.7); }
    .seal-meta { font-size: 11.5px; color: #334155; line-height: 1.55; }
    .sign-block { min-width: 260px; text-align: right; }
    .sign-frame { border-bottom: 1.5px solid #102A43; padding-bottom: 6px; margin-bottom: 6px; min-height: 46px; display: flex; align-items: flex-end; justify-content: flex-end; }
    .drawn-sign { max-height: 54px; max-width: 220px; object-fit: contain; }
    .cursive-sign { font-family: "Brush Script MT", "Segoe Script", Georgia, cursive; font-style: italic; font-size: 26px; color: #102A43; line-height: 1.1; }
    .sign-name { font-size: 13px; font-weight: 800; color: #102A43; }
    .sign-role { font-size: 11px; color: #475569; }
    .sign-time { font-size: 10.5px; color: #047857; font-weight: 600; margin-top: 2px; }
    .footer { padding: 14px 28px; background: #f1f5f9; display: flex; justify-content: space-between; font-size: 11px; color: #475569; }
    @media print { body { background: #fff; padding: 0; } .report { border: none; } }
  </style>
</head>
<body>
  <div class="report">
    <div class="tricolor"></div>
    <div class="header">
      <div>
        <div class="sub">RTI E Connect &bull; Right to Information Act, 2005</div>
        <h1>Official RTI Verification &amp; Disposal Report</h1>
        <div style="font-size:12px; color:#475569; margin-top:4px;">Reference No.: <strong>${escapeHtml(
          app.referenceNumber
        )}</strong></div>
      </div>
      <div class="badge">VERIFIED &bull; ${escapeHtml(app.status)}</div>
    </div>

    <div class="section">
      <h2>1. Jurisdiction, Word Routing &amp; SLA Verification</h2>
      <div class="meta-grid">
        <div><span>Assigned Public Authority / Department</span><strong>${escapeHtml(
          app.department
        )}</strong></div>
        <div><span>Designated Verifying PIO Officer</span><strong>${escapeHtml(
          signerName
        )}</strong></div>
        <div><span>Word-Boundary Routing Triggers</span><strong>${escapeHtml(
          matchedWords
        )}</strong></div>
        <div><span>Statutory SLA Window</span><strong>${
          app.isLifeOrLiberty ? "48 Hours (Life &amp; Liberty Sec 7(1))" : "30 Days Standard SLA"
        }</strong></div>
        <div><span>Filing Timestamp</span><strong>${escapeHtml(
          formatReportDate(app.filingDate || app.createdAt)
        )}</strong></div>
        <div><span>Statutory Deadline</span><strong>${escapeHtml(
          formatReportDate(app.deadlineDate)
        )}</strong></div>
      </div>
    </div>

    <div class="section">
      <h2>2. Citizen Applicant &amp; Section 6(1) Request Particulars</h2>
      <div class="meta-grid">
        <div><span>Applicant&apos;s Name</span><strong>${escapeHtml(
          app.citizenName
        )}${
    app.citizenFatherName
      ? ` (Father&apos;s Name: ${escapeHtml(app.citizenFatherName)})`
      : ""
  }</strong></div>
        <div><span>Mobile &amp; Email</span><strong>${escapeHtml(
          app.citizenMobile || "—"
        )}${app.citizenEmail ? ` &bull; ${escapeHtml(app.citizenEmail)}` : ""}</strong></div>
        <div><span>Postal Address, District, State &amp; PIN</span><strong>${escapeHtml(
          [
            app.citizenAddress,
            app.citizenDistrict,
            app.citizenState,
            app.citizenPinCode ? `PIN ${app.citizenPinCode}` : "",
          ]
            .filter(Boolean)
            .join(", ") || "India"
        )}</strong></div>
        <div><span>Public Authority &amp; Date</span><strong>${escapeHtml(
          app.publicAuthority || app.department
        )} &bull; ${escapeHtml(
          app.applicationDate || formatReportDate(app.filingDate || app.createdAt)
        )}</strong></div>
        <div><span>Category &amp; Fee Status</span><strong>${escapeHtml(
          app.category || "RTI Request"
        )} &bull; ${app.isBplExempt ? "BPL Fee Exempt (₹0)" : `₹${app.feeAmount ?? 10} Verified`}</strong></div>
      </div>
      <p class="field-label">Subject</p>
      <div class="box"><strong>${escapeHtml(app.subject)}</strong></div>
      <p class="field-label">Specific Information Requested</p>
      <div class="box pre">${escapeHtml(app.question)}</div>
      ${
        app.clarificationResponse
          ? `<p class="field-label">Citizen Clarification Submitted (Section 5(3))</p><div class="box">${escapeHtml(
              app.clarificationResponse
            )}</div>`
          : ""
      }
      <p class="field-label">Supporting Documents</p>
      <div class="box">${documentsHtml}</div>
    </div>

    <div class="section">
      <h2>3. AI Classification &amp; PIO Verification</h2>
      <div class="meta-grid">
        <div><span>Predicted Category</span><strong>${escapeHtml(
          app.aiAnalysis?.predictedCategory || app.category || "General"
        )}</strong></div>
        <div><span>PIO Verification Status</span><strong>${
          app.aiAnalysis?.isOverridden
            ? `Verified by ${escapeHtml(app.aiAnalysis.verifiedBy || signerName)}`
            : `Confirmed (${escapeHtml(signerName)})`
        }</strong></div>
      </div>
      ${
        app.aiAnalysis?.reasoning
          ? `<div class="box">${escapeHtml(app.aiAnalysis.reasoning)}</div>`
          : ""
      }
    </div>

    ${officialReplyHtml}

    <div class="section">
      <h2>5. Verified Processing &amp; Audit Trail</h2>
      <table>
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>Stage / Status</th>
            <th>Actor</th>
            <th>Official Remarks</th>
          </tr>
        </thead>
        <tbody>
          ${statusRows || '<tr><td colspan="4">No audit trail entries recorded.</td></tr>'}
        </tbody>
      </table>
    </div>

    <div class="signature-section">
      <div class="seal-box">
        <div class="stamp">
          <span>GOVT PORTAL</span>
          <span>PIO VERIFIED</span>
          <span>SEC 7(1) SEAL</span>
        </div>
        <div class="seal-meta">
          <div><strong>Authorized Digital Verification</strong></div>
          <div>e-Sign ID: <span style="font-family:monospace;">${escapeHtml(sealId)}</span></div>
          <div>Jurisdiction: ${escapeHtml(app.department)}</div>
          <div>First Appeal Window: 30 days under Sec 19(1)</div>
        </div>
      </div>

      <div class="sign-block">
        <div class="sign-frame">
          ${signatureVisualHtml}
        </div>
        <div class="sign-name">${escapeHtml(signerName)}</div>
        <div class="sign-role">${escapeHtml(signerDesignation)} &bull; ${escapeHtml(
          app.department
        )}</div>
        <div class="sign-time">Digitally Signed &amp; Verified: ${escapeHtml(
          signedTimestamp
        )}</div>
      </div>
    </div>

    <div class="footer">
      <div>Generated by RTI E Connect Portal &bull; ${escapeHtml(generatedAt)}</div>
      <div>Signed Official Electronic Record &bull; Sections 6(1) &amp; 7(1), RTI Act 2005</div>
    </div>
  </div>
</body>
</html>`;

  const safeRef = String(app.referenceNumber).replace(/[^a-zA-Z0-9-_]/g, "_");
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `RTI_Verified_Report_${safeRef}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return true;
}
