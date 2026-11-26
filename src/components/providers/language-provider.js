"use client";

import { createContext, useContext, useSyncExternalStore } from "react";

const STORAGE_KEY = "rti_intelligence_lang";
const LANG_EVENT = "rti-lang-change";

const DICTIONARY = {
  en: {
    // Nav & Global
    dashboard: "Dashboard",
    aiAssistant: "AI Assistant",
    fileRti: "File RTI",
    trackStatus: "Track Status",
    knowledgeBase: "Knowledge Base",
    constitutionRights: "Constitution Rights",
    appeals: "First Appeals",
    documents: "Documents",
    profile: "Profile",
    logout: "Logout",
    searchPlaceholder: "Search anything...",
    empowerTagline: "Right to Information",
    empoweredCitizens: "Empowered Citizens",
    // Citizen Dashboard
    welcomeBack: "Welcome back",
    journeySubtitle: "Your RTI journey, made simpler.",
    totalApps: "Total Applications",
    pending: "Pending",
    resolved: "Resolved",
    aiCredits: "AI Credits",
    unlimited: "Unlimited",
    recentApps: "Recent Applications",
    viewAll: "View All",
    quickActions: "Quick Actions",
    fileNewRti: "File a New RTI",
    askAiAssistant: "Ask AI Assistant",
    trackApplication: "Track Application",
    exploreConstitution: "Indian Constitution & RTI Right",
    // Submit Page
    fileRtiHeading: "File RTI Application",
    fileRtiSub: "Let AI help you create a perfect RTI application.",
    stepDetails: "Details",
    stepQuestions: "Questions",
    stepReview: "Review",
    selectDept: "Select Department",
    yourQuery: "Your Query (Optional)",
    generateWithAi: "Generate with AI",
    scanCompliance: "Scan Compliance (Sec 8/9 & 2(f))",
    downloadFormA: "Download / Print Form A (PDF)",
    submitRti: "Submit RTI",
    // Track Page
    trackHeading: "Track RTI Status",
    trackSub: "Enter your application number to check real-time statutory progress.",
    trackBtn: "Track",
    speedPostDispatch: "India Post Speed Post Dispatch",
    fileFirstAppeal: "File Section 19(1) First Appeal",
    // Knowledge Base
    kbHeading: "Knowledge Base",
    kbSub: "Search past RTIs, CIC rulings, and learn more about the RTI Act.",
    openConstitutionBook: "Read Constitution & Rights",
    // AI Assistant
    aiHeading: "AI RTI Assistant",
    aiSub: "Ask anything about RTI, and let AI help you!",
    typeQuery: "Type your query here or use voice mic...",
  },
  hi: {
    // Nav & Global
    dashboard: "डैशबोर्ड",
    aiAssistant: "AI सहायक",
    fileRti: "RTI दर्ज करें",
    trackStatus: "स्थिति ट्रैक करें",
    knowledgeBase: "ज्ञान कोष",
    constitutionRights: "संवैधानिक अधिकार",
    appeals: "प्रथम अपील",
    documents: "दस्तावेज़",
    profile: "प्रोफ़ाइल",
    logout: "लॉग आउट",
    searchPlaceholder: "कुछ भी खोजें...",
    empowerTagline: "सूचना का अधिकार",
    empoweredCitizens: "सशक्त नागरिक",
    // Citizen Dashboard
    welcomeBack: "वापसी पर स्वागत है",
    journeySubtitle: "आपकी RTI प्रक्रिया, अब और भी सरल।",
    totalApps: "कुल आवेदन",
    pending: "लंबित",
    resolved: "निस्तारित",
    aiCredits: "AI क्रेडिट्स",
    unlimited: "असीमित",
    recentApps: "हाल के आवेदन",
    viewAll: "सभी देखें",
    quickActions: "त्वरित कार्य",
    fileNewRti: "नया RTI आवेदन करें",
    askAiAssistant: "AI सहायक से पूछें",
    trackApplication: "आवेदन ट्रैक करें",
    exploreConstitution: "भारतीय संविधान और RTI अधिकार",
    // Submit Page
    fileRtiHeading: "RTI आवेदन दर्ज करें",
    fileRtiSub: "AI की मदद से सटीक और प्रभावी RTI आवेदन तैयार करें।",
    stepDetails: "विवरण",
    stepQuestions: "प्रश्न",
    stepReview: "समीक्षा",
    selectDept: "विभाग चुनें",
    yourQuery: "आपकी जिज्ञासा (वैकल्पिक)",
    generateWithAi: "AI से ड्राफ्ट बनाएं",
    scanCompliance: "धारा 8/9 व 2(f) जांच करें",
    downloadFormA: "फॉर्म A (PDF) प्रिंट / डाउनलोड करें",
    submitRti: "RTI सबमिट करें",
    // Track Page
    trackHeading: "RTI स्थिति ट्रैक करें",
    trackSub: "आवेदन की वर्तमान वैधानिक स्थिति जानने के लिए संदर्भ संख्या दर्ज करें।",
    trackBtn: "ट्रैक करें",
    speedPostDispatch: "भारतीय डाक स्पीड पोस्ट ट्रैकिंग",
    fileFirstAppeal: "धारा 19(1) प्रथम अपील दर्ज करें",
    // Knowledge Base
    kbHeading: "RTI ज्ञान कोष",
    kbSub: "पिछले RTI, CIC के प्रमुख निर्णय और RTI अधिनियम के नियम जानें।",
    openConstitutionBook: "संविधान व मौलिक अधिकार पढ़ें",
    // AI Assistant
    aiHeading: "AI RTI सहायक",
    aiSub: "RTI से जुड़ा कोई भी प्रश्न पूछें और तुरंत सहायता पाएं!",
    typeQuery: "अपना प्रश्न लिखें या माइक से बोलें...",
  },
};

const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => DICTIONARY.en[key] || key,
});

function subscribe(callback) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANG_EVENT, callback);
  };
}

function getSnapshot() {
  if (typeof window === "undefined") return "en";
  return window.localStorage.getItem(STORAGE_KEY) === "hi" ? "hi" : "en";
}

function getServerSnapshot() {
  return "en";
}

export function LanguageProvider({ children }) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setLang = (nextLang) => {
    if (typeof window === "undefined") return;
    const val = nextLang === "hi" ? "hi" : "en";
    window.localStorage.setItem(STORAGE_KEY, val);
    window.dispatchEvent(new Event(LANG_EVENT));
  };

  const toggleLang = () => {
    setLang(lang === "en" ? "hi" : "en");
  };

  const t = (key) => DICTIONARY[lang]?.[key] || DICTIONARY.en[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
