"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap } from "lucide-react";

interface ProfileTipsCardProps {
  tips: string[];
  profileName: string;
  profileEmoji: string;
}

export function ProfileTipsCard({ tips, profileName, profileEmoji }: ProfileTipsCardProps) {
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    if (tips.length <= 1) return;
    const interval = setInterval(() => {
      setTipIndex((i) => (i + 1) % tips.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [tips.length]);

  if (!tips.length) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <GraduationCap className="h-4 w-4" />
          {profileEmoji} {profileName} Tips
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {tips[tipIndex]}
        </p>
        {tips.length > 1 && (
          <div className="mt-2 flex gap-1 justify-center">
            {tips.map((_, i) => (
              <button
                key={i}
                onClick={() => setTipIndex(i)}
                className={`h-1 rounded-full transition-all ${
                  i === tipIndex ? "w-4 bg-primary" : "w-1 bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
