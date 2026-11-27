"use client";

import { useEffect } from "react";
import { Download, Printer, X, FileCheck2 } from "lucide-react";

export function FormAPrintModal({
  open,
  onClose,
  department = "Public Works Department",
  publicAuthority = "",
  subject = "Information Request under Section 6(1)",
  questions = "",
  referenceNumber = "DRAFT-SECTION-6(1)",
  applicantName = "Citizen Applicant",
  fatherName = "",
  address = "",
  state = "",
  district = "",
  pinCode = "",
  mobileNumber = "",
  email = "",
  dateStr,
}) {
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("printing-form-a");
    return () => {
      document.body.classList.remove("printing-form-a");
    };
  }, [open]);

  if (!open) return null;

  const targetAuthority = publicAuthority || department;
  const fullAddress = [
    address,
    district,
    state,
    pinCode ? `PIN - ${pinCode}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const displayDate =
    dateStr ||
    new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const handlePrintPdf = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleDownloadTxt = () => {
    const content = [
      "FORM 'A' — APPLICATION FOR INFORMATION UNDER SECTION 6(1) OF THE RTI ACT, 2005",
      "================================================================================",
      `Reference / Draft No.: ${referenceNumber}`,
      `Date: ${displayDate}`,
      "",
      "To,",
      "The Central / State Public Information Officer (PIO),",
      `${targetAuthority}`,
      `${department}`,
      "",
      `1. Applicant's Name: ${applicantName}`,
      fatherName ? `2. Father's Name: ${fatherName}` : null,
      fullAddress ? `3. Address: ${fullAddress}` : null,
      mobileNumber || email
        ? `4. Contact: ${[
            mobileNumber ? `Mobile: ${mobileNumber}` : "",
            email ? `Email: ${email}` : "",
          ]
            .filter(Boolean)
            .join(" | ")}`
        : null,
      `5. Public Authority: ${targetAuthority}`,
      `6. Subject: ${subject}`,
      "",
      "7. Particulars of Information Requested:",
      questions || "1. Certified copies of relevant official records and work orders.",
      "",
      "8. Period to which information relates: As specified above.",
      "9. Mode of delivery requested: Certified copy / Electronic copy via Portal.",
      "",
      "Declaration:",
      "I hereby state that the information sought does not fall within the restrictions",
      "contained in Section 8 and 9 of the RTI Act, 2005 and I am a citizen of India.",
      "",
      `Date: ${displayDate}`,
      `Signature of Applicant: ${applicantName}`,
    ]
      .filter((line) => line !== null)
      .join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `RTI_Form_A_${referenceNumber.replace(/[^a-zA-Z0-9-_]/g, "_")}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-3 sm:p-6 backdrop-blur-xs">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Toolbar (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-[#1D63ED]">
              <FileCheck2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                Official RTI Form A (Section 6(1))
              </h3>
              <p className="text-[10.5px] text-slate-500">
                Ready for PDF save, print, or text export
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download TXT</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D63ED] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Save / Print PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Form A preview"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Surface */}
        <div
          id="printable-form-a"
          className="overflow-y-auto p-6 sm:p-10 text-slate-900 bg-white font-serif"
        >
          <div className="mx-auto max-w-2xl border border-slate-300 p-6 sm:p-8 space-y-5">
            <div className="text-center border-b-2 border-slate-800 pb-4">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Government of India &bull; Right to Information Act, 2005
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                FORM &lsquo;A&rsquo; [See Rule 3]
              </h2>
              <p className="text-xs text-slate-600">
                Form of Application for Seeking Information under Section 6(1)
              </p>
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-xs font-sans bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <span className="font-semibold text-slate-600">Reference ID:</span>{" "}
                <span className="font-bold text-slate-900">{referenceNumber}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-600">Date:</span>{" "}
                <span className="font-bold text-slate-900">{displayDate}</span>
              </div>
            </div>

            <div className="text-sm leading-relaxed space-y-1">
              <p className="font-semibold">To,</p>
              <p>The Central / State Public Information Officer (PIO),</p>
              <p className="font-bold text-slate-900">{targetAuthority}</p>
              {publicAuthority && publicAuthority !== department && (
                <p className="text-xs text-slate-600">{department}</p>
              )}
            </div>

            <div className="space-y-3 text-sm leading-relaxed">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 border-b border-slate-200 pb-2">
                <span className="font-semibold text-slate-700">1. Applicant&apos;s Name:</span>
                <span className="sm:col-span-2 font-medium">{applicantName}</span>
              </div>
              {fatherName && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 border-b border-slate-200 pb-2">
                  <span className="font-semibold text-slate-700">2. Father&apos;s Name:</span>
                  <span className="sm:col-span-2 font-medium">{fatherName}</span>
                </div>
              )}
              {fullAddress && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 border-b border-slate-200 pb-2">
                  <span className="font-semibold text-slate-700">3. Complete Address:</span>
                  <span className="sm:col-span-2 font-medium">{fullAddress}</span>
                </div>
              )}
              {(mobileNumber || email) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 border-b border-slate-200 pb-2">
                  <span className="font-semibold text-slate-700">4. Contact Details:</span>
                  <span className="sm:col-span-2 text-xs text-slate-700">
                    {[
                      mobileNumber ? `Mobile: ${mobileNumber}` : "",
                      email ? `Email: ${email}` : "",
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 border-b border-slate-200 pb-2">
                <span className="font-semibold text-slate-700">5. Subject Matter:</span>
                <span className="sm:col-span-2 font-medium">{subject}</span>
              </div>
              <div className="space-y-1.5 border-b border-slate-200 pb-3">
                <span className="font-semibold text-slate-700 block">
                  6. Particulars of Information Required (under Sec 6(1)):
                </span>
                <div className="whitespace-pre-line rounded-md bg-slate-50/70 p-3 text-[13px] font-sans text-slate-800 border border-slate-200">
                  {questions ||
                    "1. Certified copy of work order, sanctioned budget, and inspection reports."}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 border-b border-slate-200 pb-2">
                <span className="font-semibold text-slate-700">7. Constitutional Basis:</span>
                <span className="sm:col-span-2 text-xs text-slate-600">
                  Article 19(1)(a) of the Constitution of India &amp; Section 3, RTI Act 2005
                </span>
              </div>
            </div>

            <div className="pt-2 text-xs text-slate-700 leading-relaxed">
              <p className="font-semibold mb-1">Declaration under Section 3:</p>
              <p>
                I hereby state that the information sought does not fall within the restrictions
                contained in Sections 8 and 9 of the RTI Act, 2005, and to the best of my knowledge
                it pertains to your office. I declare that I am a citizen of India.
              </p>
            </div>

            <div className="pt-6 flex items-end justify-between text-xs">
              <div>
                <p className="text-slate-500">Generated via RTI Intelligence Portal</p>
                <p className="text-[11px] text-slate-400">Electronic Citizen Copy</p>
              </div>
              <div className="text-right">
                <div className="border-t border-slate-800 pt-1 px-4 font-semibold text-slate-900">
                  {applicantName}
                </div>
                <div className="text-[11px] text-slate-500">Signature of Applicant</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
