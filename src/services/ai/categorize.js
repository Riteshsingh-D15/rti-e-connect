import { analyzeKeywordRouting, normalizeDepartmentName } from "../../lib/routing-rules.js";
import { DEPARTMENT_MAPPINGS } from "./department.js";

export const RTI_CATEGORIES = [
  "Public Infrastructure",
  "Education",
  "Healthcare",
  "Electricity",
  "Water Supply",
  "Transportation",
  "Municipal Administration",
  "Police",
  "Revenue and Land Records",
  "Agriculture",
  "Environment",
  "Employment",
  "Finance",
  "Other",
];

/**
 * Analyzes an RTI application and generates structured categorization, summary,
 * matched routing keywords, exclusive department recommendation, and confidence score.
 */
export async function categorizeRTI(
  subject = "",
  question = "",
  dynamicDepartments = []
) {
  const fullText = `${subject}\n${question}`.trim();
  const keywordRouting = analyzeKeywordRouting({
    subject,
    question,
    dynamicDepartments,
  });

  // 1. Google Gemini Provider if available (with strict keyword override protection)
  if (process.env.GEMINI_API_KEY) {
    try {
      const prompt = `You are an expert Indian Right to Information (RTI Act 2005) administrative classifier.
Analyze the following citizen RTI request and return ONLY a valid JSON object with these exact keys:
{
  "category": "One of: Public Infrastructure, Education, Healthcare, Electricity, Water Supply, Transportation, Municipal Administration, Police, Revenue and Land Records, Other",
  "department": "One of the canonical Indian departments: Public Works Department, Education Department, Health and Family Welfare Department, Electricity and Power Department, Water Supply and Sanitation Department, Transport Department, Municipal Administration and Urban Development, Home / Police Department, Revenue and Land Records Department",
  "keywords": ["Keyword1", "Keyword2"],
  "summary": "A concise 1-sentence summary of the requested government records",
  "confidence": 0.95,
  "reason": "Clear explanation of why this belongs to the predicted category"
}

RTI Subject: ${subject}
RTI Query: ${question}`;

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
        const data = await res.json();
        const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawJson) {
          const parsed = JSON.parse(rawJson);
          const strictDept =
            keywordRouting.matchedBy === "keyword"
              ? keywordRouting.department
              : normalizeDepartmentName(parsed.department, dynamicDepartments) ||
                keywordRouting.department;

          return {
            category:
              keywordRouting.matchedBy === "keyword"
                ? keywordRouting.category
                : parsed.category || keywordRouting.category || "Other",
            department: strictDept,
            matchedKeywords: keywordRouting.matchedKeywords,
            matchedBy: keywordRouting.matchedBy,
            keywords: Array.isArray(parsed.keywords)
              ? parsed.keywords
              : keywordRouting.matchedKeywords.length
              ? keywordRouting.matchedKeywords
              : ["RTI", "Public Record"],
            summary: parsed.summary || subject,
            confidence:
              typeof parsed.confidence === "number"
                ? parsed.confidence
                : keywordRouting.confidence,
            reason:
              keywordRouting.matchedBy === "keyword"
                ? keywordRouting.reasoning
                : parsed.reason || "Classified via Gemini AI LLM engine.",
            provider: "Google Gemini 1.5 Flash (Word-Locked Router)",
            isSimulated: false,
          };
        }
      }
    } catch (err) {
      console.warn(
        "Gemini categorization error, falling back to word-routing engine:",
        err.message
      );
    }
  }

  // 2. OpenAI Provider if available (with strict keyword override protection)
  if (process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are an Indian RTI Act 2005 classification engine. Return JSON with category, department, keywords, summary, confidence, reason.",
            },
            {
              role: "user",
              content: `Subject: ${subject}\nQuestion: ${question}`,
            },
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          const strictDept =
            keywordRouting.matchedBy === "keyword"
              ? keywordRouting.department
              : normalizeDepartmentName(parsed.department, dynamicDepartments) ||
                keywordRouting.department;

          return {
            category:
              keywordRouting.matchedBy === "keyword"
                ? keywordRouting.category
                : parsed.category || keywordRouting.category || "Other",
            department: strictDept,
            matchedKeywords: keywordRouting.matchedKeywords,
            matchedBy: keywordRouting.matchedBy,
            keywords: Array.isArray(parsed.keywords)
              ? parsed.keywords
              : keywordRouting.matchedKeywords.length
              ? keywordRouting.matchedKeywords
              : ["RTI Record"],
            summary: parsed.summary || subject,
            confidence: parsed.confidence || keywordRouting.confidence,
            reason:
              keywordRouting.matchedBy === "keyword"
                ? keywordRouting.reasoning
                : parsed.reason || "Classified via OpenAI GPT engine.",
            provider: "OpenAI GPT-4o-mini (Word-Locked Router)",
            isSimulated: false,
          };
        }
      }
    } catch (err) {
      console.warn(
        "OpenAI categorization error, falling back to word-routing engine:",
        err.message
      );
    }
  }

  // 3. Deterministic Word-Boundary Domain Categorizer
  let detectedCategory = keywordRouting.category || "Other";
  for (const mapping of DEPARTMENT_MAPPINGS) {
    if (
      mapping.department.toLowerCase() ===
      keywordRouting.department.toLowerCase()
    ) {
      detectedCategory = mapping.category;
      break;
    }
  }

  const stopWords = new Set([
    "the", "and", "for", "with", "from", "that", "this", "details", "provide", "please",
    "request", "information", "under", "act", "regarding", "about", "copy", "records",
    "last", "year", "during", "what", "which", "where", "how", "much", "many", "give", "me",
  ]);

  const candidateWords = fullText
    .split(/[\s,.;:?!()"-]+/)
    .filter((w) => w.length > 2 && !stopWords.has(w.toLowerCase()));

  const prioritizedKeywords = Array.from(
    new Set([
      ...keywordRouting.matchedKeywords.map(
        (w) => w.charAt(0).toUpperCase() + w.slice(1)
      ),
      ...candidateWords.map(
        (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
      ),
    ])
  ).slice(0, 6);

  if (prioritizedKeywords.length === 0) {
    prioritizedKeywords.push("Public Information", "Administrative Records");
  }

  const cleanSummary =
    subject.length > 10
      ? `Request for ${subject.replace(/^(request for|please provide|provide)\s*/i, "").trim()}.`
      : `Citizen query concerning ${detectedCategory.toLowerCase()} administrative data.`;

  return {
    category: detectedCategory,
    department: keywordRouting.department,
    code: keywordRouting.code,
    matchedKeywords: keywordRouting.matchedKeywords,
    matchedBy: keywordRouting.matchedBy,
    keywords: prioritizedKeywords,
    summary: cleanSummary,
    confidence: keywordRouting.confidence,
    reason:
      keywordRouting.matchedKeywords.length > 0
        ? keywordRouting.reasoning
        : `The application text references ${prioritizedKeywords.slice(0, 2).join(" and ")} concerning ${detectedCategory.toLowerCase()} administration.`,
    provider:
      "Word-Boundary Deterministic Router (Configure GEMINI_API_KEY for Cloud LLM)",
    isSimulated: true,
  };
}
