import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { readStore } from "@/lib/data-store";
import {
  analyzeKeywordRouting,
  getDepartmentRule,
} from "@/lib/routing-rules";

function extractPeriodHint(text = "") {
  const match = String(text).match(
    /\b(?:FY\s*)?20\d{2}(?:\s*-\s*(?:20)?\d{2})?\b/i
  );
  if (match) return match[0].toUpperCase();
  return "the preceding 24 months / FY 2025-26";
}

function normalizeUserShortNotes(shortDetails = "", subject = "") {
  const raw = String(shortDetails || subject || "")
    .replace(/^(why did|why was|why is|why are|why|explain why|tell me|i want to know|please give)\s+/i, "")
    .replace(/\?+$/, "")
    .trim();
  return raw || "the referenced public works, sanction orders, and departmental action";
}

function buildSuggestedSubject({
  deptCode,
  department,
  cleanTopic,
  rawSubject,
  locationText,
  periodText,
}) {
  const baseTopic = String(rawSubject || cleanTopic || department || "official records")
    .replace(/\s+/g, " ")
    .trim();
  const compactTopic =
    baseTopic.length > 85 ? `${baseTopic.slice(0, 82).replace(/\s+\S*$/, "")}...` : baseTopic;

  const deptTag = deptCode && deptCode !== "GEN" ? `${deptCode} ` : "";
  const locSuffix = locationText ? ` (${locationText})` : "";
  const shortPeriod = periodText.startsWith("THE PRECEDING") ? "" : ` [${periodText}]`;

  const generated = `RTI under Sec 6(1): ${deptTag}records & action report regarding ${compactTopic}${locSuffix}${shortPeriod}`;
  return generated.length > 180 ? `${generated.slice(0, 177).trim()}...` : generated;
}

function buildDomainSpecificPoints({
  deptCode,
  topic,
  authority,
  locationText,
  periodText,
}) {
  const locClause = locationText ? ` covering ${locationText}` : "";

  switch (deptCode) {
    case "PWD":
      return [
        `1. Provide certified copies of the work order, tender award details, administrative sanction, and bill of quantities (BoQ) issued by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide the name of the executing contractor/agency, date of work commencement, stipulated date of completion, and actual inspection status as recorded on file.`,
        `3. Provide point-wise details of total funds sanctioned, bills verified, payments released to date, and copies of quality/measurement book (MB) test certificates.`,
        `4. Provide names and designations of the Junior/Assistant/Executive Engineers responsible for supervision and quality inspection of this work.`,
      ];
    case "HLT":
      return [
        `1. Provide certified copies of stock registers, drug/supply indents, and availability status records held by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide sanctioned vs. actual posted strength of medical officers, specialists, and paramedical staff along with duty rosters maintained on record.`,
        `3. Provide total budget utilized, procurement orders, and inspection/grievance action-taken reports recorded during the above period.`,
        `4. If any stock deficit or service disruption has been recorded in official files, provide certified copies of remedial orders issued.`,
      ];
    case "EDU":
      return [
        `1. Provide certified copies of official circulars, fund sanction orders, and scheme disbursement registers maintained by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide institution-wise/beneficiary count summary, sanctioned vs. vacant posts, or infrastructure utilization certificates available on official record.`,
        `3. Provide status of pending verifications or file notings explaining delays as documented in departmental review registers.`,
        `4. Provide the name and designation of the nodal inspecting officer accountable for timely implementation.`,
      ];
    case "ELEC":
      return [
        `1. Provide certified copies of feeder/transformer logbook entries, fault/outage registers, and maintenance work orders maintained by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide sanctioned estimate, equipment replacement schedule, or billing/metering audit reports recorded on file.`,
        `3. Provide certified copy of complaint disposal registers and action-taken reports submitted by the Junior Engineer / Sub-Divisional Officer.`,
        `4. State the prescribed citizen charter turnaround timeline applicable to restoring this service under regulatory norms.`,
      ];
    case "WAT":
      return [
        `1. Provide certified copies of pipeline/water-supply maintenance work orders, valve operation schedules, and water quality (TDS/chlorination) test reports held by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide details of sanctioned budget, contractor/departmental repair log, and completion dates recorded on file.`,
        `3. Provide copies of inspection memos and citizen grievance action-taken reports registered for the affected locality.`,
        `4. Provide contact details and designation of the sectional officer supervising water/sanitation maintenance in this jurisdiction.`,
      ];
    case "TRN":
      return [
        `1. Provide certified copies of route permits, timetable/fleet deployment logs, or licensing/registration records maintained by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide inspection records, revenue/fee receipts summary, and departmental orders issued in respect of this matter.`,
        `3. Provide action-taken report and current file status recorded against citizen representations received on this subject.`,
        `4. Provide the designation of the Regional Transport / Depot officer responsible for compliance oversight.`,
      ];
    case "POL":
      return [
        `1. Provide certified copies of non-exempt station diary abstract, complaint registration number/status, and action-taken report (excluding Section 8(1)(h) sensitive investigation particulars) held by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide details of the present stage of inquiry/verification and forwarding dates recorded in the official movement register.`,
        `3. Provide applicable citizen charter timeline and designation of the supervising supervisory police officer.`,
      ];
    case "REV":
      return [
        `1. Provide certified extracts of land/revenue mutation registers, survey/demarcation orders, or beneficiary ration/certificate records maintained by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide date-wise movement register / file notings showing when the case was processed at Patwari / Tehsildar / SDM level.`,
        `3. Provide certified copy of any objection memo or deficiency notice recorded on file, along with expected disposal procedure.`,
      ];
    case "MUN":
      return [
        `1. Provide certified copies of municipal work orders, sanitation/drainage attendance & deployment logs, or building/tax assessment records held by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide sanctioned funds, contractor inspection verification notes, and action-taken reports recorded on municipal grievance portals.`,
        `3. Provide names and designations of the Ward Officer / Sanitary Inspector / Engineer in charge of the concerned ward.`,
      ];
    default:
      return [
        `1. Provide certified copies of official orders, file notings, and sanction registers held by ${authority} regarding "${topic}"${locClause} for ${periodText}.`,
        `2. Provide date-wise action-taken report (ATR) and movement register details showing the officers who handled this matter.`,
        `3. Provide summary of total public funds allocated, released, and utilized along with inspection or completion certificates on record.`,
        `4. Under Section 4(1)(b) & Section 2(f) of the RTI Act, 2005, furnish certified photocopies or electronic copies of all relevant records.`,
      ];
  }
}

export async function POST(request) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const subject = String(body.subject || "").trim();
    const shortDetails = String(body.shortDetails || "").trim();
    const requestedAuthority = String(body.publicAuthority || "").trim();
    const requestedDepartment = String(body.department || "").trim();
    const district = String(body.district || "").trim();
    const state = String(body.state || "").trim();

    if (subject.length < 3 && shortDetails.length < 5) {
      return NextResponse.json(
        {
          error:
            "Please enter a Subject or brief short details before optimizing with AI.",
        },
        { status: 400 }
      );
    }

    const store = await readStore();
    const dynamicDepartments = store.departments || [];
    const routing = analyzeKeywordRouting({
      subject,
      question: `${shortDetails} ${requestedAuthority}`.trim(),
      requestedDepartment,
      dynamicDepartments,
    });

    const deptRule = getDepartmentRule(routing.department, dynamicDepartments);
    const authority =
      requestedAuthority ||
      deptRule?.publicAuthority ||
      `${routing.department} Head Office`;
    const locationText = [district, state].filter(Boolean).join(", ");
    const periodText = extractPeriodHint(`${subject} ${shortDetails}`);
    const cleanTopic = normalizeUserShortNotes(shortDetails, subject);

    if (process.env.GEMINI_API_KEY) {
      try {
        const prompt = `You are an expert Indian Right to Information (RTI Act, 2005) drafting assistant.
Convert the citizen's short notes into clear, legally compliant, numbered Section 6(1) & Section 2(f) information requests.
Rules:
- Ask ONLY for tangible existing records (certified copies of orders, registers, bills, inspection reports, file notings), NOT subjective "why" questions.
- Preserve every domain keyword (e.g., road, hospital, school, water, electricity), place, and timeframe from the citizen's short notes without fabricating figures.
- Avoid requesting third-party personal data barred under Section 8(1)(j).

CITIZEN INPUT:
- Subject: ${subject || "Not specified"}
- Brief Details Written by Citizen: ${shortDetails || subject}
- Public Authority: ${authority}
- Jurisdiction Location: ${locationText || "India"}

Return ONLY valid JSON:
{
  "suggestedSubject": "Concise formal RTI Subject line (under 140 chars)",
  "optimizedInformation": "Numbered list (1., 2., 3., 4.) of exact Section 6(1) questions",
  "improvements": ["Short bullet describing improvement 1", "Short bullet 2", "Short bullet 3"]
}`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json" },
            }),
          }
        );

        if (res.ok) {
          const gemData = await res.json();
          const rawJson = gemData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawJson) {
            const parsed = JSON.parse(rawJson);
            if (parsed?.optimizedInformation) {
              return NextResponse.json({
                suggestedSubject: parsed.suggestedSubject || subject,
                optimizedInformation: parsed.optimizedInformation,
                improvements: Array.isArray(parsed.improvements)
                  ? parsed.improvements
                  : [
                      "Expanded brief details into Section 2(f) record requests",
                      "Scoped request to Public Authority & timeframe",
                    ],
                routedDepartment: routing.department,
                suggestedPublicAuthority: authority,
                matchedKeywords: routing.matchedKeywords,
                provider: "Google Gemini 1.5 Flash",
                isSimulated: false,
              });
            }
          }
        }
      } catch (err) {
        console.warn("Gemini query optimizer fallback:", err.message);
      }
    }

    const points = buildDomainSpecificPoints({
      deptCode: deptRule?.code || "GEN",
      topic: cleanTopic,
      authority,
      locationText,
      periodText,
    });

    const suggestedSubject = buildSuggestedSubject({
      deptCode: deptRule?.code || "GEN",
      department: routing.department,
      cleanTopic,
      rawSubject: subject,
      locationText,
      periodText,
    });

    const improvements = [
      "Auto-generated a crisp, statutory RTI Subject line from your brief query",
      "Converted brief notes into Section 2(f)-compliant numbered record requests",
      `Targeted specifically to ${authority}${locationText ? ` (${locationText})` : ""}`,
      `Included defined inspection & financial timeframe (${periodText}) to prevent rejection`,
      "Preserved domain trigger keywords for strict exclusive PIO routing",
    ];

    return NextResponse.json({
      suggestedSubject,
      optimizedInformation: points.join("\n"),
      improvements,
      routedDepartment: routing.department,
      suggestedPublicAuthority: authority,
      matchedKeywords: routing.matchedKeywords,
      provider: "RTI Intelligent Section 6(1) Query Optimizer",
      isSimulated: false,
    });
  } catch (error) {
    console.error("Optimize RTI query error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to optimize RTI details" },
      { status: 500 }
    );
  }
}
