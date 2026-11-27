export const FILING_SECTIONS = [
  { id: 1, title: "Applicant Info" },
  { id: 2, title: "Address Details" },
  { id: 3, title: "Public Authority" },
  { id: 4, title: "Subject & AI Query" },
  { id: 5, title: "Review & Submit" },
];

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Lakshadweep",
];

export const DOMAIN_SUGGESTIONS = {
  "Public Works Department": [
    {
      subject: "Road construction & resurfacing status in Ward / Sector",
      short:
        "road repair work not completed in our ward, want work order, contractor name and bill paid details for 2025",
    },
    {
      subject: "Road repair contractor bills & quality audit report",
      short:
        "road asphalt quality audit and payment released to contractor during FY 2025-26",
    },
    {
      subject: "Flyover or bridge construction completion timeline",
      short:
        "flyover and bridge sanctioned estimate and expected completion date in our district",
    },
  ],
  "Education Department": [
    {
      subject: "Annual budget allocation vs expenditure for govt schools",
      short:
        "government school budget sanctioned and spent on classrooms and facilities in 2025",
    },
    {
      subject: "Teacher-to-student ratio & vacant posts across schools",
      short: "sanctioned vs vacant school teacher posts in our district",
    },
    {
      subject: "Status of pending student scholarship disbursement",
      short:
        "pending college and school scholarship payment dates and verification status",
    },
  ],
  "Health and Family Welfare Department": [
    {
      subject: "Essential medicines stock in district civil hospital",
      short:
        "hospital medicine shortage and monthly stock register details for 2025",
    },
    {
      subject: "Approved doctor vacancies and emergency ward duty roster",
      short:
        "district hospital sanctioned doctor posts vs actual posted doctors and duty chart",
    },
    {
      subject: "Funds utilized for primary health clinic upgrade",
      short:
        "clinic upgrade funds sanctioned, equipment purchased and action taken report",
    },
  ],
  "Water Supply and Sanitation Department": [
    {
      subject: "Drinking water pipeline leakage & repair schedule",
      short:
        "broken drinking water pipeline repair status and timeline in our locality",
    },
    {
      subject: "Water quality TDS test report under Jal Jeevan Mission",
      short:
        "drinking water quality test report and chlorination log for our district",
    },
    {
      subject: "Municipal drainage cleaning & sewage maintenance log",
      short:
        "drainage and sewage cleaning work schedule and inspection log",
    },
  ],
  "Electricity and Power Department": [
    {
      subject: "Transformer replacement & frequent power cut log",
      short:
        "frequent electricity power cut log and failed transformer replacement status",
    },
    {
      subject: "Electricity meter audit and tariff billing breakdown",
      short:
        "smart meter inspection report and tariff billing grievance action",
    },
    {
      subject: "Substation load shedding schedule and feeder status",
      short: "substation feeder maintenance log and scheduled outage hours",
    },
  ],
};

export function getTodayIsoClient() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function runClientFallbackScan(subject = "", question = "") {
  const full = `${subject} ${question}`.trim();
  const suggestions = [];
  const exemptionRisks = [];
  let score = 100;
  let reframedQuestion = null;

  if (question.trim().length < 35) {
    score -= 15;
    suggestions.push(
      "Expand your query with exact record names (e.g. tender register, sanction order, inspection report) so the PIO can locate files quickly."
    );
  }
  if (!/\b(20\d{2}|fy|month|year|between|from)\b/i.test(question)) {
    score -= 12;
    suggestions.push(
      "Mention a clear financial year or date range (e.g. FY 2025-26)."
    );
  }
  if (/^\s*(why|how come|explain why)\b/i.test(question) || /\bwhy did\b/i.test(question)) {
    score -= 20;
    suggestions.push(
      "Section 2(f) Notice: PIOs supply documented records/orders, not subjective reasons ('why')."
    );
    const cleaned = question
      .replace(/^(why did|why was|why is|why are|why|explain why)\s+/i, "")
      .replace(/\?+$/, "")
      .trim();
    reframedQuestion = `1. Provide certified copies of official orders, inspection memos, and file notings recorded regarding: ${cleaned || subject}.\n2. Provide sanctioned budget allocation and action-taken report for FY 2025-26.`;
  }
  if (
    /\b(army|defence|missile|classified|aadhaar|pan number|trade secret|ongoing criminal)\b/i.test(
      full
    )
  ) {
    score -= 18;
    exemptionRisks.push({
      section: "Section 8(1)",
      risk: "High",
      warning:
        "Contains sensitive terms that may trigger Section 8(1) refusal (privacy, security, or active probe). Request public expenditure summaries instead.",
    });
    if (!reframedQuestion) {
      reframedQuestion = `1. Provide non-exempt public expenditure summaries and compliance status reports regarding ${subject || "this matter"}.\n2. Under Section 10 Severability, sever any confidential third-party identifiers.`;
    }
  }
  if (suggestions.length === 0 && exemptionRisks.length === 0) {
    suggestions.push(
      "Clear Section 6(1) record specification with zero Section 8/9 exemption risks detected."
    );
  }

  return {
    readinessScore: Math.max(35, score),
    status:
      score >= 85
        ? "Strong Filing"
        : score >= 65
        ? "Needs Minor Details"
        : "Exemption / Clarity Risk",
    suggestions,
    exemptionRisks,
    reframedQuestion,
  };
}

export function validateFilingSection(sectionId, fields) {
  if (sectionId === 1) {
    if (String(fields.applicantName || "").trim().length < 3) {
      return "Please enter Applicant's full name (minimum 3 characters).";
    }
    if (!/^[6-9]\d{9}$/.test(String(fields.mobileNumber || "").trim())) {
      return "Please enter a valid 10-digit mobile number (starting with 6-9).";
    }
    const emailVal = String(fields.applicantEmail || "").trim();
    if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      return "Please enter a valid email address or leave it blank.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fields.applicationDate || ""))) {
      return "Please select a valid Date of submission.";
    }
    return "";
  }

  if (sectionId === 2) {
    if (String(fields.address || "").trim().length < 5) {
      return "Please enter your complete postal address (minimum 5 characters).";
    }
    if (String(fields.stateName || "").trim().length < 2) {
      return "Please select or enter your State.";
    }
    if (String(fields.district || "").trim().length < 2) {
      return "Please enter your District.";
    }
    if (!/^\d{6}$/.test(String(fields.pinCode || "").trim())) {
      return "Please enter a valid 6-digit PIN code.";
    }
    return "";
  }

  if (sectionId === 3) {
    if (String(fields.effectivePublicAuthority || "").trim().length < 3) {
      return "Please enter the Public Authority (government department or institution name).";
    }
    return "";
  }

  if (sectionId === 4) {
    if (String(fields.subject || "").trim().length < 3) {
      return "Please enter a Subject or click 'Optimize with AI' to auto-generate both Subject and Information Required.";
    }
    if (
      String(fields.questions || "").trim().length < 10 &&
      String(fields.shortDetails || "").trim().length < 5
    ) {
      return "First write brief details in short and optimize with AI (or enter the exact Information Required).";
    }
    return "";
  }

  return "";
}
