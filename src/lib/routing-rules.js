/**
 * Canonical Word-to-Department & Exclusive PIO Officer Routing Rules
 *
 * Ensures specific keywords (e.g. "road" -> Public Works Department -> PWD Officer)
 * deterministically route to their exact department and dedicated officer, and ensures
 * no cross-department or unassigned work leaks onto another officer's desk.
 */

export const CLOSED_RTI_STATUSES = [
  "Response Sent",
  "Completed",
  "Withdrawn",
  "Rejected with Reason",
];

export const ROUTING_DEPARTMENTS = [
  {
    id: "dept-1",
    code: "PWD",
    name: "Public Works Department",
    category: "Public Infrastructure",
    publicAuthority: "Office of the Chief Engineer, Public Works Department (PWD)",
    contactEmail: "pio.pwd@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-1",
      name: "Rakesh Verma",
      email: "officer@example.com",
      employeeId: "GOV-PIO-8492",
      designation: "PIO - Road & Public Works Division",
    },
    keywords: [
      "road",
      "roads",
      "roadway",
      "sadak",
      "highway",
      "expressway",
      "flyover",
      "bridge",
      "overbridge",
      "underpass",
      "pothole",
      "potholes",
      "asphalt",
      "bitumen",
      "tarmac",
      "culvert",
      "footpath",
      "pavement",
      "streetlight",
      "streetlights",
      "resurfacing",
      "pwd",
      "cpwd",
      "nhai",
      "construction",
      "contractor",
      "tender",
      "civic work",
      "public works",
    ],
    description:
      "Exclusive authority for roads, highways, bridges, flyovers, potholes, streetlights, and civil PWD tenders.",
  },
  {
    id: "dept-2",
    code: "EDU",
    name: "Education Department",
    category: "Education",
    publicAuthority: "Directorate of School & Higher Education",
    contactEmail: "pio.edu@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-2",
      name: "Dr. Kavita Iyer",
      email: "officer.edu@example.com",
      employeeId: "GOV-PIO-8493",
      designation: "PIO - Education & Scholarships Division",
    },
    keywords: [
      "education",
      "school",
      "schools",
      "college",
      "colleges",
      "university",
      "universities",
      "teacher",
      "teachers",
      "faculty",
      "principal",
      "student",
      "students",
      "scholarship",
      "scholarships",
      "admission",
      "admissions",
      "curriculum",
      "syllabus",
      "cbse",
      "ncert",
      "exam",
      "examination",
      "mid-day meal",
      "classroom",
      "hostel",
      "tuition",
      "marksheet",
      "degree",
      "laboratory",
      "fee reimbursement",
    ],
    description:
      "Exclusive authority for schools, colleges, teachers, exams, scholarships, and academic institutions.",
  },
  {
    id: "dept-3",
    code: "HLT",
    name: "Health and Family Welfare Department",
    category: "Healthcare",
    publicAuthority: "Directorate of Health & Civil Hospital Administration",
    contactEmail: "pio.health@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-3",
      name: "Dr. Arvind Kulkarni",
      email: "officer.health@example.com",
      employeeId: "GOV-PIO-8494",
      designation: "PIO - Public Health & Hospitals Division",
    },
    keywords: [
      "health",
      "healthcare",
      "hospital",
      "hospitals",
      "doctor",
      "doctors",
      "nurse",
      "nurses",
      "medicine",
      "medicines",
      "drug",
      "drugs",
      "clinic",
      "dispensary",
      "phc",
      "chc",
      "vaccine",
      "vaccination",
      "patient",
      "patients",
      "ambulance",
      "medical",
      "surgery",
      "icu",
      "blood bank",
      "oxygen",
      "x-ray",
      "pathology",
      "ayushman",
    ],
    description:
      "Exclusive authority for government hospitals, doctors, medicines, PHCs, ambulances, and medical equipment.",
  },
  {
    id: "dept-4",
    code: "ELEC",
    name: "Electricity and Power Department",
    category: "Electricity",
    publicAuthority: "State Electricity Distribution & Regulatory Authority",
    contactEmail: "pio.power@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-4",
      name: "Suresh Babu Nair",
      email: "officer.power@example.com",
      employeeId: "GOV-PIO-8495",
      designation: "PIO - Electricity & Grid Division",
    },
    keywords: [
      "electricity",
      "electric",
      "electrical",
      "power",
      "power cut",
      "load shedding",
      "outage",
      "blackout",
      "transformer",
      "transformers",
      "substation",
      "meter",
      "electricity bill",
      "power bill",
      "grid",
      "voltage",
      "discom",
      "feeder",
      "high tension",
      "electric pole",
      "wire",
      "wiring",
      "solar",
    ],
    description:
      "Exclusive authority for electricity supply, transformers, billing, power outages, and grid maintenance.",
  },
  {
    id: "dept-5",
    code: "WAT",
    name: "Water Supply and Sanitation Department",
    category: "Water Supply",
    publicAuthority: "State Water Supply Board & Jal Jeevan Mission Cell",
    contactEmail: "pio.water@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-5",
      name: "Priya Deshmukh",
      email: "officer.water@example.com",
      employeeId: "GOV-PIO-8496",
      designation: "PIO - Water Supply & Pipeline Division",
    },
    keywords: [
      "water",
      "drinking water",
      "water supply",
      "pipeline",
      "pipelines",
      "jal",
      "jal jeevan",
      "borewell",
      "tubewell",
      "sewage",
      "sewer",
      "sewerage",
      "drainage",
      "drain",
      "drains",
      "tap",
      "waterlogging",
      "contamination",
      "filtration",
      "tds",
      "tanker",
      "overhead tank",
      "leakage",
      "handpump",
    ],
    description:
      "Exclusive authority for drinking water, pipelines, Jal Jeevan Mission, sewage, drainage, and water quality.",
  },
  {
    id: "dept-6",
    code: "TRN",
    name: "Transport Department",
    category: "Transportation",
    publicAuthority: "State Transport Authority & Regional Transport Office (RTO)",
    contactEmail: "pio.transport@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-6",
      name: "Vikramaditya Rao",
      email: "officer.transport@example.com",
      employeeId: "GOV-PIO-8497",
      designation: "PIO - Transport, Buses & RTO Division",
    },
    keywords: [
      "transport",
      "transportation",
      "bus",
      "buses",
      "bus stand",
      "depot",
      "rto",
      "driving license",
      "license",
      "vehicle",
      "vehicles",
      "traffic",
      "challan",
      "permit",
      "fare",
      "metro",
      "railway",
      "railways",
      "train",
      "auto",
      "rickshaw",
      "rc book",
      "registration certificate",
      "puc",
    ],
    description:
      "Exclusive authority for public buses, RTO services, driving licenses, vehicle permits, and transit.",
  },
  {
    id: "dept-7",
    code: "MUN",
    name: "Municipal Administration and Urban Development",
    category: "Municipal Administration",
    publicAuthority: "Municipal Corporation & Urban Local Bodies Directorate",
    contactEmail: "pio.urban@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-7",
      name: "Sunita Chawla",
      email: "officer.municipal@example.com",
      employeeId: "GOV-PIO-8498",
      designation: "PIO - Municipal & Civic Sanitation Division",
    },
    keywords: [
      "municipal",
      "municipality",
      "nagar nigam",
      "nagar palika",
      "mcd",
      "garbage",
      "waste",
      "solid waste",
      "dustbin",
      "cleanliness",
      "sanitation",
      "sweeping",
      "property tax",
      "house tax",
      "trade license",
      "building permission",
      "building plan",
      "park",
      "parks",
      "birth certificate",
      "death certificate",
      "stray",
      "community hall",
    ],
    description:
      "Exclusive authority for municipal corporations, waste collection, property tax, civic licenses, and certificates.",
  },
  {
    id: "dept-8",
    code: "POL",
    name: "Home / Police Department",
    category: "Police",
    publicAuthority: "Office of Superintendent of Police / Home Department",
    contactEmail: "pio.police@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-8",
      name: "Insp. Rajeshwar Singh",
      email: "officer.police@example.com",
      employeeId: "GOV-PIO-8499",
      designation: "PIO - Police & Law Enforcement Division",
    },
    keywords: [
      "police",
      "fir",
      "crime",
      "police station",
      "thana",
      "chowki",
      "investigation",
      "arrest",
      "law and order",
      "passport verification",
      "constable",
      "sho",
      "sp office",
      "cyber crime",
      "cctv",
      "custody",
      "complaint status",
      "traffic police",
      "security",
    ],
    description:
      "Exclusive authority for police stations, FIR action taken reports, verification, and law enforcement.",
  },
  {
    id: "dept-9",
    code: "REV",
    name: "Revenue and Land Records Department",
    category: "Revenue and Land Records",
    publicAuthority: "Office of the District Collector & Land Revenue Board",
    contactEmail: "pio.revenue@gov.in",
    isStateLevel: true,
    defaultOfficer: {
      id: "user-officer-9",
      name: "Maheshwar Prasad",
      email: "officer.revenue@example.com",
      employeeId: "GOV-PIO-8500",
      designation: "PIO - Revenue, Land & Civil Supplies Division",
    },
    keywords: [
      "revenue",
      "land",
      "land record",
      "land records",
      "khasra",
      "khatauni",
      "jamabandi",
      "patwari",
      "registry",
      "mutation",
      "survey",
      "tehsil",
      "tehsildar",
      "stamp duty",
      "encroachment",
      "demarcation",
      "ration",
      "ration card",
      "pds",
      "fair price shop",
      "bpl",
      "caste certificate",
      "domicile",
      "income certificate",
      "pension",
      "mgnrega",
      "farmer",
      "crop",
      "subsidy",
      "forest",
      "treasury",
    ],
    description:
      "Exclusive authority for land mutation, Khasra/Jamabandi records, tehsil revenue, ration/PDS, and collectorate services.",
  },
];

const DEPARTMENT_ALIASES = new Map([
  ["public works department", "Public Works Department"],
  ["public works department (pwd)", "Public Works Department"],
  ["pwd", "Public Works Department"],
  ["road department", "Public Works Department"],
  ["road and highways", "Public Works Department"],
  ["ministry of road transport & highways", "Public Works Department"],
  ["department of education", "Education Department"],
  ["ministry of education", "Education Department"],
  ["ministry of education / higher education", "Education Department"],
  ["education department", "Education Department"],
  ["ministry of health and family welfare", "Health and Family Welfare Department"],
  ["ministry of health & family welfare", "Health and Family Welfare Department"],
  ["health and family welfare department", "Health and Family Welfare Department"],
  ["health department", "Health and Family Welfare Department"],
  ["power and electricity department", "Electricity and Power Department"],
  ["electricity and power department", "Electricity and Power Department"],
  ["electricity department", "Electricity and Power Department"],
  ["water supply and sanitation", "Water Supply and Sanitation Department"],
  ["water supply and sanitation department", "Water Supply and Sanitation Department"],
  ["public health engineering / water supply department", "Water Supply and Sanitation Department"],
  ["transport department", "Transport Department"],
  ["ministry of railways", "Transport Department"],
  ["municipal corporation", "Municipal Administration and Urban Development"],
  ["municipal corporation / urban development", "Municipal Administration and Urban Development"],
  ["municipal administration and urban development", "Municipal Administration and Urban Development"],
  ["home department / police", "Home / Police Department"],
  ["home / police department", "Home / Police Department"],
  ["police department", "Home / Police Department"],
  ["revenue and land records", "Revenue and Land Records Department"],
  ["revenue and land records department", "Revenue and Land Records Department"],
  ["ministry of rural development", "Revenue and Land Records Department"],
  ["ministry of consumer affairs & public distribution", "Revenue and Land Records Department"],
]);

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildCombinedCatalog(dynamicDepartments = []) {
  const byName = new Map();

  for (const base of ROUTING_DEPARTMENTS) {
    byName.set(base.name.toLowerCase(), {
      ...base,
      keywords: [...base.keywords],
    });
  }

  for (const dyn of Array.isArray(dynamicDepartments) ? dynamicDepartments : []) {
    if (!dyn?.name) continue;
    const key = dyn.name.trim().toLowerCase();
    const extraKeywords = Array.isArray(dyn.keywords)
      ? dyn.keywords
      : typeof dyn.keywords === "string"
      ? dyn.keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean)
      : [];

    if (byName.has(key)) {
      const existing = byName.get(key);
      if (extraKeywords.length > 0) {
        existing.keywords = Array.from(
          new Set([...existing.keywords, ...extraKeywords.map((k) => k.toLowerCase())])
        );
      }
      if (dyn.code) existing.code = dyn.code.toUpperCase();
      if (dyn.contactEmail) existing.contactEmail = dyn.contactEmail;
    } else {
      byName.set(key, {
        id: dyn.id || `dept-custom-${byName.size + 1}`,
        code: (dyn.code || "GEN").toUpperCase(),
        name: dyn.name.trim(),
        category: dyn.category || dyn.name.trim(),
        publicAuthority: `${dyn.name.trim()} Head Office`,
        contactEmail: dyn.contactEmail || `pio.${(dyn.code || "gen").toLowerCase()}@gov.in`,
        isStateLevel: dyn.isStateLevel !== false,
        defaultOfficer: null,
        keywords: extraKeywords.map((k) => k.toLowerCase()),
        description: dyn.description || `${dyn.name.trim()} Public Authority`,
      });
    }
  }

  return Array.from(byName.values());
}

/**
 * Resolves legacy or colloquial department strings into a canonical department name.
 */
export function normalizeDepartmentName(name = "", dynamicDepartments = []) {
  const raw = String(name || "").trim();
  if (!raw || raw.toUpperCase() === "AUTO") return "";

  const lower = raw.toLowerCase();
  if (DEPARTMENT_ALIASES.has(lower)) {
    return DEPARTMENT_ALIASES.get(lower);
  }

  const catalog = buildCombinedCatalog(dynamicDepartments);
  const direct = catalog.find(
    (d) =>
      d.name.toLowerCase() === lower ||
      d.code.toLowerCase() === lower ||
      lower.includes(d.name.toLowerCase())
  );
  if (direct) return direct.name;

  return raw;
}

export function getDepartmentRule(name = "", dynamicDepartments = []) {
  const canonical = normalizeDepartmentName(name, dynamicDepartments);
  if (!canonical) return null;
  const catalog = buildCombinedCatalog(dynamicDepartments);
  return catalog.find((d) => d.name.toLowerCase() === canonical.toLowerCase()) || null;
}

export function getDepartmentCode(name = "", dynamicDepartments = []) {
  const rule = getDepartmentRule(name, dynamicDepartments);
  if (rule?.code) return rule.code;

  const upper = String(name || "").toUpperCase();
  if (upper.includes("PUBLIC WORKS") || upper.includes("ROAD")) return "PWD";
  if (upper.includes("EDUCATION")) return "EDU";
  if (upper.includes("HEALTH")) return "HLT";
  if (upper.includes("ELECTRIC") || upper.includes("POWER")) return "ELEC";
  if (upper.includes("WATER")) return "WAT";
  if (upper.includes("TRANSPORT") || upper.includes("RAILWAY")) return "TRN";
  if (upper.includes("POLICE") || upper.includes("HOME")) return "POL";
  if (upper.includes("REVENUE") || upper.includes("LAND")) return "REV";
  if (upper.includes("MUNICIPAL") || upper.includes("URBAN")) return "MUN";
  return "GEN";
}

export function departmentsMatch(deptA = "", deptB = "", dynamicDepartments = []) {
  const normA = normalizeDepartmentName(deptA, dynamicDepartments).toLowerCase();
  const normB = normalizeDepartmentName(deptB, dynamicDepartments).toLowerCase();
  if (!normA || !normB) return false;
  return normA === normB;
}

function matchesWholeWord(text, keyword) {
  if (!text || !keyword) return false;
  const cleanKw = String(keyword).trim().toLowerCase();
  if (!cleanKw) return false;
  const pattern = new RegExp(`(?<![a-z0-9])${escapeRegex(cleanKw)}(?![a-z0-9])`, "i");
  return pattern.test(text);
}

/**
 * Deterministic Word-to-Department & Exclusive Officer Router.
 * Uses whole-word boundary matching so e.g. "road" always routes strictly to
 * Public Works Department (PWD) and never falsely fires on substrings like "broad".
 */
export function analyzeKeywordRouting({
  subject = "",
  question = "",
  category = "",
  requestedDepartment = "",
  dynamicDepartments = [],
} = {}) {
  const catalog = buildCombinedCatalog(dynamicDepartments);
  const cleanSubject = String(subject || "").trim();
  const cleanQuestion = String(question || "").trim();
  const combinedText = `${cleanSubject} ${cleanQuestion}`.trim();

  const candidates = [];

  for (const entry of catalog) {
    let score = 0;
    const matchedKeywords = [];

    for (const kw of entry.keywords || []) {
      const inSubject = matchesWholeWord(cleanSubject, kw);
      const inQuestion = matchesWholeWord(cleanQuestion, kw);

      if (inSubject || inQuestion) {
        const isPhrase = kw.includes(" ");
        const weight =
          (inSubject ? (isPhrase ? 8 : 6) : 0) +
          (inQuestion ? (isPhrase ? 5 : 3) : 0);
        score += weight;
        if (!matchedKeywords.includes(kw)) {
          matchedKeywords.push(kw);
        }
      }
    }

    if (matchedKeywords.length === 0 && category && entry.category.toLowerCase() === category.toLowerCase()) {
      score += 2;
    }

    if (score > 0) {
      candidates.push({
        entry,
        score,
        matchedKeywords,
      });
    }
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.matchedKeywords.length - a.matchedKeywords.length;
  });

  const top = candidates[0] || null;
  const normalizedRequested = normalizeDepartmentName(requestedDepartment, dynamicDepartments);

  if (top && top.matchedKeywords.length > 0) {
    const confidence = Math.min(0.99, Number((0.76 + Math.min(23, top.score * 2.5) / 100).toFixed(2)));
    return {
      department: top.entry.name,
      code: top.entry.code,
      category: top.entry.category,
      matchedKeywords: top.matchedKeywords.slice(0, 6),
      matchedBy: "keyword",
      confidence,
      reasoning: `Matched exclusive keyword(s) [${top.matchedKeywords
        .slice(0, 4)
        .join(", ")}] in application text -> Strictly routed to ${top.entry.name} (${top.entry.code}).`,
      alternateDepartments: candidates.slice(1, 4).map((c) => ({
        name: c.entry.name,
        code: c.entry.code,
        category: c.entry.category,
        matchedKeywords: c.matchedKeywords,
      })),
      defaultOfficer: top.entry.defaultOfficer,
    };
  }

  // No keyword hit: respect explicitly requested canonical department if provided
  if (normalizedRequested) {
    const matchedRule = catalog.find(
      (d) => d.name.toLowerCase() === normalizedRequested.toLowerCase()
    );
    return {
      department: matchedRule?.name || normalizedRequested,
      code: matchedRule?.code || getDepartmentCode(normalizedRequested, dynamicDepartments),
      category: matchedRule?.category || category || "Other",
      matchedKeywords: [],
      matchedBy: "requested",
      confidence: 0.72,
      reasoning: `No exclusive keyword triggers detected; routed to requested authority ${
        matchedRule?.name || normalizedRequested
      }.`,
      alternateDepartments: catalog.slice(0, 3).map((d) => ({
        name: d.name,
        code: d.code,
        category: d.category,
      })),
      defaultOfficer: matchedRule?.defaultOfficer || null,
    };
  }

  // Fallback default if completely blank text + AUTO
  const fallback = catalog.find((d) => d.code === "MUN") || catalog[0];
  return {
    department: fallback.name,
    code: fallback.code,
    category: fallback.category,
    matchedKeywords: [],
    matchedBy: "fallback",
    confidence: 0.65,
    reasoning: combinedText
      ? "No domain keyword matched; routed to Municipal Administration desk pending initial scrutiny."
      : "Awaiting keywords to auto-route department.",
    alternateDepartments: catalog.slice(0, 3).map((d) => ({
      name: d.name,
      code: d.code,
      category: d.category,
    })),
    defaultOfficer: fallback.defaultOfficer || null,
  };
}

/**
 * Selects the ONLY eligible active PIO officer within the exact target department.
 * Never returns an officer from any other department.
 */
export function findOfficerForDepartment(
  departmentName,
  users = [],
  applications = [],
  preferredOfficerId = null,
  dynamicDepartments = []
) {
  const canonicalDept = normalizeDepartmentName(departmentName, dynamicDepartments);
  if (!canonicalDept) return null;

  const eligibleOfficers = (users || []).filter(
    (u) =>
      u &&
      u.role === "GOVERNMENT OFFICER" &&
      u.isActive !== false &&
      u.department &&
      departmentsMatch(u.department, canonicalDept, dynamicDepartments)
  );

  if (eligibleOfficers.length === 0) {
    return null;
  }

  if (preferredOfficerId) {
    const preferred = eligibleOfficers.find((u) => u.id === preferredOfficerId);
    if (preferred) return preferred;
  }

  if (eligibleOfficers.length === 1) {
    return eligibleOfficers[0];
  }

  // Intra-department load balancing (only among officers in this same department)
  const closedSet = new Set(CLOSED_RTI_STATUSES);
  const activeLoads = new Map(eligibleOfficers.map((u) => [u.id, 0]));
  for (const app of applications || []) {
    if (!closedSet.has(app.status) && activeLoads.has(app.assignedOfficerId)) {
      activeLoads.set(app.assignedOfficerId, activeLoads.get(app.assignedOfficerId) + 1);
    }
  }

  return [...eligibleOfficers].sort(
    (a, b) => (activeLoads.get(a.id) || 0) - (activeLoads.get(b.id) || 0)
  )[0];
}

/**
 * Strict Jurisdiction Guard:
 * An officer may ONLY access applications inside their assigned department, AND
 * if assignedOfficerId is set, it MUST match their exact user ID.
 */
export function isApplicationAssignedToOfficer(app, officerUser, dynamicDepartments = []) {
  if (!app || !officerUser || officerUser.isActive === false) return false;
  if (!officerUser.department) return false;

  const sameDept = departmentsMatch(
    app.department,
    officerUser.department,
    dynamicDepartments
  );
  if (!sameDept) return false;

  if (app.assignedOfficerId && app.assignedOfficerId !== officerUser.id) {
    return false;
  }

  return true;
}

/**
 * Filters a list of applications to strictly match the authenticated user's jurisdiction.
 */
export function filterApplicationsForUser(applications = [], user, dynamicDepartments = []) {
  const list = Array.isArray(applications) ? applications : [];
  if (!user) return [];

  if (user.role === "ADMINISTRATOR") {
    return list;
  }

  if (user.role === "GOVERNMENT OFFICER") {
    return list.filter((app) =>
      isApplicationAssignedToOfficer(app, user, dynamicDepartments)
    );
  }

  if (user.role === "CITIZEN") {
    return list.filter((app) => app.citizenId === user.id);
  }

  return [];
}
