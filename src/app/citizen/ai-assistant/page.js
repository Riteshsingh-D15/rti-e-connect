"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { ArrowRight, Send, Bot, Loader2 } from "lucide-react";
import { RoleShell } from "@/components/layout/role-shell";
import { VoiceMicButton } from "@/components/ui/voice-mic-button";
import { useLanguage } from "@/components/providers/language-provider";
import { analyzeKeywordRouting } from "@/lib/routing-rules";

const PROMPT_SUGGESTIONS = [
  "How to file an RTI?",
  "Which department handles road related information?",
  "Generate an RTI for me.",
  "Explain my RTI response.",
];

const INITIAL_MESSAGES = [
  {
    id: "init-1",
    sender: "bot",
    text: "Hello! I'm your AI Assistant. How can I help you today?",
    time: "10:24 AM",
  },
];

let messageCounter = 1;
function generateMessageId(prefix) {
  messageCounter += 1;
  return `${prefix}-${messageCounter}`;
}

export default function AIAssistantPage() {
  const { t, lang } = useLanguage();
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (queryText) => {
    const textToSend = (queryText || inputValue).trim();
    if (!textToSend || loading) return;

    const userMsg = {
      id: generateMessageId("user"),
      sender: "user",
      text: textToSend,
      time: new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setLoading(true);

    try {
      // Fetch AI response
      const res = await fetch("/api/ai/categorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: textToSend, subject: textToSend }),
      });
      const data = await res.json();

      let reply = "";
      const routeMatch = analyzeKeywordRouting({ subject: textToSend });

      if (textToSend.toLowerCase().includes("how to file")) {
        reply =
          "To file an RTI:\n1. Describe your issue using clear words like 'road', 'school', 'hospital', 'water', 'electricity', or 'police'.\n2. Our Word-Router automatically assigns it strictly to the matching department & dedicated PIO officer.\n3. Draft specific Section 6(1) questions (or click Generate with AI) and submit.\n4. Track updates in real time across the 30-day statutory window (48 hours for Life & Liberty).";
      } else if (routeMatch.matchedBy === "keyword") {
        const officerLabel = routeMatch.defaultOfficer
          ? `${routeMatch.defaultOfficer.name} (${routeMatch.department})`
          : routeMatch.department;
        reply = `Matched exclusive keyword(s) [${routeMatch.matchedKeywords.join(
          ", "
        )}].\n\nYour RTI will route strictly to: **${
          routeMatch.department
        } (${routeMatch.code})**.\nDedicated PIO Assigned: **${officerLabel}**.\nNo other department officer receives or views this work.`;
      } else if (textToSend.toLowerCase().includes("generate")) {
        reply =
          "I can help generate a formal RTI draft for you! Head to the 'File RTI' page or tell me the topic and department, and I'll structure the exact Section 6(1) questions.";
      } else if (textToSend.toLowerCase().includes("explain")) {
        reply =
          "You can paste your RTI response letter or upload it under Documents. I will analyze whether the PIO provided complete information or if you need to file a Section 19(1) First Appeal.";
      } else if (data?.summary || data?.guidance) {
        reply = data.summary || data.guidance;
      } else {
        reply =
          "I have processed your query regarding the RTI Act, 2005. Under Section 6(1), citizens have the right to inspect works, documents, records, and obtain certified samples from public authorities.";
      }

      const botReply = {
        id: generateMessageId("bot"),
        sender: "bot",
        text: reply,
        time: new Date().toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
      };
      setMessages((prev) => [...prev, botReply]);
    } catch {
      const fallbackReply = {
        id: generateMessageId("bot"),
        sender: "bot",
        text:
          "Under the Right to Information Act 2005, you can request information from any public authority. The statutory reply window is 30 days (48 hours if related to life and liberty).",
        time: new Date().toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
      };
      setMessages((prev) => [...prev, fallbackReply]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <RoleShell userRole="CITIZEN" showParliamentBg={true}>
      <div className="space-y-6 pt-2">
        {/* Header with Heading & 3D Robot Mascot */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {t("aiHeading")}
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">
              {t("aiSub")}
            </p>
          </div>

          {/* 3D Cute Robot Mascot */}
          <div className="relative h-24 w-24 sm:h-36 sm:w-32 md:h-44 md:w-36 shrink-0 -mt-2 sm:-mt-4 transition-transform hover:scale-105">
            <Image
              src="/images/dashboard/ai-robot.png"
              alt="AI Assistant Robot"
              fill
              sizes="(max-width: 640px) 112px, (max-width: 768px) 144px, 160px"
              className="object-contain filter drop-shadow-lg"
              priority
            />
          </div>
        </div>

        {/* 2-Column Layout: Prompt Suggestions (Left) & Chat Box (Right) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Prompt Suggestions Column (Left) */}
          <div className="lg:col-span-5 flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0 lg:space-y-3 shrink-0">
            {PROMPT_SUGGESTIONS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                className="group flex w-auto lg:w-full shrink-0 whitespace-nowrap lg:whitespace-normal items-center justify-between gap-3 rounded-full border border-slate-200/80 bg-white/90 px-4 py-2.5 sm:py-3 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700 text-left backdrop-blur-xs"
              >
                <span className="flex items-center gap-2">
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                  <span>{prompt}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600 transition-colors" />
              </button>
            ))}
          </div>

          {/* Chat Card (Right) */}
          <div className="lg:col-span-7 rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xs backdrop-blur-xs flex flex-col h-[440px]">
            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${
                    msg.sender === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {msg.sender === "bot" ? (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 shadow-2xs">
                      <Bot className="h-4 w-4" />
                    </div>
                  ) : null}

                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs ${
                      msg.sender === "user"
                        ? "bg-[#1D63ED] text-white shadow-xs rounded-tr-xs"
                        : "bg-slate-100/90 text-slate-800 rounded-tl-xs whitespace-pre-line leading-relaxed"
                    }`}
                  >
                    <div>{msg.text}</div>
                    <div
                      className={`mt-1 text-[9.5px] ${
                        msg.sender === "user" ? "text-blue-100" : "text-slate-400"
                      }`}
                    >
                      {msg.time}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                  <span>AI Assistant is thinking...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="mt-4 flex items-center gap-2 pt-2 border-t border-slate-100"
            >
              <VoiceMicButton
                lang={lang}
                onTranscript={(spoken) =>
                  setInputValue((prev) => `${prev ? prev + " " : ""}${spoken}`)
                }
              />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t("typeQuery")}
                disabled={loading}
                className="flex-1 rounded-full border border-slate-200/90 bg-slate-50/80 px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || loading}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D63ED] text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </RoleShell>
  );
}
