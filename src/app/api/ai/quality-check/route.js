import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { categorizeRTI } from "@/services/ai/categorize";

const EXEMPTION_RULES = [
  {
    pattern: /\b(army|defence|missile|classified|intelligence agency|cabinet note|diplomatic|nuclear|raw|ib)\b/i,
    section: "Section 8(1)(a) & 8(1)(i)",
    risk: "High",
    warning:
      "Requests involving national security, strategic intelligence, or unfinalized cabinet papers may be refused under Section 8(1)(a)/(i).",
  },
  {
    pattern: /\b(trade secret|proprietary formula|intellectual property|patent source|commercial confidence|bank account number)\b/i,
    section: "Section 8(1)(d)",
    risk: "Medium",
    warning:
      "Commercial confidence or trade secrets can be denied unless you demonstrate an overriding larger public interest.",
  },
  {
    pattern: /\b(aadhaar|pan number|medical file of|salary slip of|personal address|phone number of|matrimonial|divorce)\b/i,
    section: "Section 8(1)(j)",
    risk: "High",
    warning:
      "Personal third-party information without direct nexus to public activity or larger public interest is exempt under Section 8(1)(j).",
  },
  {
    pattern: /\b(ongoing criminal|fir copy of accused|under investigation|pending vigilance probe|charge sheet draft)\b/i,
    section: "Section 8(1)(h)",
    risk: "Medium",
    warning:
      "Information that could impede an active criminal investigation or prosecution may be temporarily withheld under Section 8(1)(h).",
  },
  {
    pattern: /\b(private copyright|republish book|commercial software code)\b/i,
    section: "Section 9",
    risk: "Medium",
    warning:
      "Section 9 allows rejection if disclosure infringes copyright subsisting in a non-State party.",
  },
];

export async function POST(request) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const { subject = "", question = "" } = await request.json();
    const full = `${subject} ${question}`.trim();

    if (full.length < 10) {
      return NextResponse.json(
        { error: "Enter your RTI subject and question first." },
        { status: 400 }
      );
    }

    const ai = await categorizeRTI(subject, question);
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

    if (
      !/\b(20\d{2}|fy|month|year|between|from|quarter|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(
        question
      )
    ) {
      score -= 12;
      suggestions.push(
        "Mention a clear time period or financial year (e.g. FY 2025-26) to avoid 'voluminous/unspecified period' delays."
      );
    }

    if (/^\s*(why|how come|explain why)\b/i.test(question) || /\bwhy did\b/i.test(question)) {
      score -= 20;
      suggestions.push(
        "Section 2(f) Compliance Tip: PIOs must supply existing 'records, memos, or orders', not subjective opinions ('why')."
      );
      const cleanedTopic = question
        .replace(/^(why did|why was|why is|why are|why|explain why)\s+/i, "")
        .replace(/\?+$/, "")
        .trim();
      reframedQuestion = `1. Provide certified copies of all official orders, inspection memos, and file notings recorded regarding: ${cleanedTopic || subject}.\n2. Provide the sanctioned budget allocation, contractor/department work schedule, and action taken report for FY 2025-26.`;
    }

    if (
      !/\b(district|ward|tehsil|zone|division|block|hospital|school|road|department|ministry)\b/i.test(
        full
      )
    ) {
      score -= 10;
      suggestions.push(
        "Specify the exact location, ward, division, or office jurisdiction."
      );
    }

    for (const rule of EXEMPTION_RULES) {
      if (rule.pattern.test(full)) {
        score -= rule.risk === "High" ? 18 : 10;
        exemptionRisks.push({
          section: rule.section,
          risk: rule.risk,
          warning: rule.warning,
        });
      }
    }

    if (exemptionRisks.length > 0 && !reframedQuestion) {
      reframedQuestion = `1. Provide certified copies of non-exempt public expenditure summaries, sanction numbers, and public-interest compliance reports related to ${subject || "this matter"}.\n2. Under Section 10 (Severability Clause), provide severed records after redacting any third-party personal identifiers.`;
    }

    if (suggestions.length === 0 && exemptionRisks.length === 0) {
      suggestions.push(
        "Your RTI question clearly specifies records, scope, and jurisdiction under Section 6(1) with zero Section 8/9 exemption risks."
      );
    }

    return NextResponse.json({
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
      predictedCategory: ai.category,
      recommendedDepartment: ai.department,
      confidence: ai.confidence,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Quality check failed" },
      { status: 500 }
    );
  }
}
