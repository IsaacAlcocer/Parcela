"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BucketConfigType } from "@/types";
import { ExpensePrefill } from "@/components/modals/add-expense-modal";
import { Sparkles, Mic, MicOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface NLInputBarProps {
  buckets: BucketConfigType[];
  onSubmit: (prefill: ExpensePrefill) => void;
}

// Extend Window to include vendor-prefixed SpeechRecognition
interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognition(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === "undefined") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const win = window as any;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function parseInput(text: string, buckets: BucketConfigType[]): ExpensePrefill {
  const parts = text.trim().split(/\s+/);
  const result: ExpensePrefill = {};

  // Try to find amount (any numeric token)
  for (const part of parts) {
    const num = parseFloat(part.replace(/[$,]/g, ""));
    if (!isNaN(num) && num > 0) {
      result.amount = num;
      break;
    }
  }

  // Try to match bucket (case-insensitive name or key)
  for (const part of parts) {
    const lower = part.toLowerCase();
    const match = buckets.find(
      (b) =>
        b.name.toLowerCase() === lower ||
        b.key.toLowerCase() === lower
    );
    if (match) {
      result.bucket = match.key;
      break;
    }
  }

  // Everything that isn't the amount or bucket match is the description
  const descParts = parts.filter((p) => {
    const num = parseFloat(p.replace(/[$,]/g, ""));
    if (!isNaN(num) && num > 0 && num === result.amount) return false;
    const lower = p.toLowerCase();
    if (
      result.bucket &&
      buckets.some(
        (b) =>
          (b.name.toLowerCase() === lower || b.key.toLowerCase() === lower) &&
          b.key === result.bucket
      )
    )
      return false;
    return true;
  });

  if (descParts.length > 0) {
    result.description = descParts.join(" ");
    result.category = descParts[0].charAt(0).toUpperCase() + descParts[0].slice(1);
  }

  return result;
}

export function NLInputBar({ buckets, onSubmit }: NLInputBarProps) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ExpensePrefill>({});
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Check for Speech API support on mount
  useEffect(() => {
    setSpeechSupported(getSpeechRecognition() !== null);
  }, []);

  // Cleanup recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (text.trim()) {
      setPreview(parseInput(text, buckets));
    } else {
      setPreview({});
    }
  }, [text, buckets]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) return;

    // Stop any existing session
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        setText((prev) => {
          const trimmed = prev.trim();
          return trimmed ? trimmed + " " + transcript : transcript;
        });
      }
    };

    recognition.onerror = (event: { error: string }) => {
      // "aborted" is not a real error -- user or code stopped it
      if (event.error !== "aborted") {
        console.warn("Speech recognition error:", event.error);
      }
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && text.trim()) {
      e.preventDefault();
      onSubmit(preview);
      setText("");
    }
  }

  const hasPreview = preview.amount || preview.bucket || preview.description;

  return (
    <div className="space-y-1.5">
      <div className="relative flex items-center">
        <Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          placeholder='Quick add: "Coffee 85 living"'
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          className={`pl-9 text-sm ${speechSupported ? "pr-10" : ""}`}
        />
        {speechSupported && (
          <button
            type="button"
            onClick={toggleListening}
            aria-label={isListening ? "Stop voice input" : "Start voice input"}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center h-6 w-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <AnimatePresence mode="wait">
              {isListening ? (
                <motion.span
                  key="listening"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="relative flex items-center justify-center"
                >
                  {/* Pulsing red dot behind the icon */}
                  <motion.span
                    className="absolute h-5 w-5 rounded-full bg-red-500/20"
                    animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0.2, 0.5] }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <MicOff className="relative h-4 w-4 text-red-500" />
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center justify-center"
                >
                  <Mic className="h-4 w-4" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        )}
      </div>
      {hasPreview && (
        <div className="flex flex-wrap gap-1.5 px-1">
          {preview.description && (
            <Badge variant="outline" className="text-[10px]">
              {preview.description}
            </Badge>
          )}
          {preview.amount && (
            <Badge variant="secondary" className="text-[10px] font-mono">
              ${preview.amount}
            </Badge>
          )}
          {preview.bucket && (
            <Badge
              className="text-[10px]"
              style={{
                backgroundColor: buckets.find((b) => b.key === preview.bucket)?.color + "20",
                color: buckets.find((b) => b.key === preview.bucket)?.color,
                borderColor: buckets.find((b) => b.key === preview.bucket)?.color,
              }}
            >
              {buckets.find((b) => b.key === preview.bucket)?.emoji}{" "}
              {buckets.find((b) => b.key === preview.bucket)?.name}
            </Badge>
          )}
          <span className="text-[10px] text-muted-foreground self-center">Press Enter to add</span>
        </div>
      )}
    </div>
  );
}
