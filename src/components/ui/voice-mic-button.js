"use client";

import { useState, useRef } from "react";
import { Mic, MicOff } from "lucide-react";

export function VoiceMicButton({
  onTranscript,
  lang = "en",
  className = "",
  label = "Voice input",
}) {
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const recognitionRef = useRef(null);

  const handleToggle = () => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setUnsupported(true);
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = () => setListening(false);
      recognition.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || "";
        if (transcript.trim() && onTranscript) {
          onTranscript(transcript.trim());
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  if (unsupported) {
    return (
      <span
        title="Voice dictation is supported in Chrome, Edge, and Safari."
        className={`inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-400 ${className}`}
      >
        <MicOff className="h-3 w-3" />
        <span className="hidden sm:inline">Mic N/A</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={listening ? "Stop voice dictation" : label}
      aria-label={listening ? "Stop voice dictation" : label}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all ${
        listening
          ? "border-rose-300 bg-rose-50 text-rose-600 shadow-xs animate-pulse"
          : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D63ED]"
      } ${className}`}
    >
      <Mic className="h-3.5 w-3.5" />
      <span>
        {listening
          ? lang === "hi"
            ? "सुन रहे हैं..."
            : "Listening..."
          : lang === "hi"
          ? "बोलकर लिखें"
          : "Speak"}
      </span>
    </button>
  );
}
