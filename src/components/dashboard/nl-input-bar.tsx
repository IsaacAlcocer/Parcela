"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BucketConfigType } from "@/types";
import { ExpensePrefill } from "@/components/modals/add-expense-modal";
import { Sparkles } from "lucide-react";

interface NLInputBarProps {
  buckets: BucketConfigType[];
  onSubmit: (prefill: ExpensePrefill) => void;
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

  useEffect(() => {
    if (text.trim()) {
      setPreview(parseInput(text, buckets));
    } else {
      setPreview({});
    }
  }, [text, buckets]);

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
      <div className="relative">
        <Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder='Quick add: "Coffee 85 living"'
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          className="pl-9 text-sm"
        />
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
