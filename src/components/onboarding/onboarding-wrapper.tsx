"use client";

import { useState, useEffect } from "react";
import { OnboardingFlow } from "./onboarding-flow";
import type { BucketTemplate } from "@/lib/profiles";

interface OnboardingData {
  profileId: string;
  buckets: BucketTemplate[];
  categories: Record<string, string[]>;
  modifiers: string[];
}

export function OnboardingWrapper({ children, onAddIncome }: { children: React.ReactNode; onAddIncome?: () => void }) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/onboarding")
      .then((r) => r.json())
      .then((data) => {
        if (!data.complete) {
          setShowOnboarding(true);
        }
      })
      .catch(() => {
        // On error, don't block the app
      })
      .finally(() => setChecking(false));
  }, []);

  async function handleComplete(data: OnboardingData) {
    await saveOnboarding(data);
    setShowOnboarding(false);
    window.location.reload();
  }

  async function handleAddIncome(data: OnboardingData) {
    await saveOnboarding(data);
    setShowOnboarding(false);
    // Reload to pick up new buckets, then trigger income modal
    window.location.reload();
  }

  async function saveOnboarding(data: OnboardingData) {
    try {
      await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error("Failed to save onboarding:", error);
    }
  }

  // Don't flash content while checking onboarding status
  if (checking) return null;

  if (showOnboarding) {
    return (
      <>
        {children}
        <OnboardingFlow
          onComplete={handleComplete}
          onAddIncome={handleAddIncome}
        />
      </>
    );
  }

  return <>{children}</>;
}
