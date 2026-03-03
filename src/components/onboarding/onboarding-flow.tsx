"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  PROFILE_TEMPLATES,
  PROFILE_MODIFIERS,
  applyModifiers,
  type ProfileTemplate,
  type BucketTemplate,
} from "@/lib/profiles";

interface OnboardingFlowProps {
  onComplete: (data: {
    profileId: string;
    buckets: BucketTemplate[];
    categories: Record<string, string[]>;
    modifiers: string[];
  }) => void;
  onAddIncome: (data: {
    profileId: string;
    buckets: BucketTemplate[];
    categories: Record<string, string[]>;
    modifiers: string[];
  }) => void;
}

const pageVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -300 : 300,
    opacity: 0,
  }),
};

const pageTransition = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
};

export function OnboardingFlow({ onComplete, onAddIncome }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [selectedProfile, setSelectedProfile] = useState<ProfileTemplate | null>(null);
  const [activeModifiers, setActiveModifiers] = useState<string[]>([]);

  const finalBuckets = useMemo(() => {
    if (!selectedProfile) return [];
    return applyModifiers(selectedProfile.buckets, activeModifiers);
  }, [selectedProfile, activeModifiers]);

  const finalCategories = useMemo(() => {
    if (!selectedProfile) return {};
    // Start with profile categories, add categories for any new buckets from modifiers
    const cats = { ...selectedProfile.categories };
    for (const b of finalBuckets) {
      if (!cats[b.key]) {
        // New bucket added by modifier — provide sensible defaults
        if (b.key === "DEBT_PAYOFF") {
          cats[b.key] = ["Credit Card", "Student Loan", "Personal Loan", "Extra Payments"];
        } else if (b.key === "TAX_RESERVE") {
          cats[b.key] = ["Income Tax", "Quarterly Tax", "Tax Prep"];
        } else {
          cats[b.key] = ["General"];
        }
      }
    }
    return cats;
  }, [selectedProfile, finalBuckets]);

  function goNext() {
    setDirection(1);
    setStep((s) => Math.min(s + 1, 2));
  }

  function goBack() {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  }

  function toggleModifier(id: string) {
    setActiveModifiers((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  }

  function getCompletionData() {
    return {
      profileId: selectedProfile!.id,
      buckets: finalBuckets,
      categories: finalCategories,
      modifiers: activeModifiers,
    };
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
      <div className="relative flex h-full w-full max-w-2xl flex-col items-center justify-center px-6 py-12">
        <div className="relative flex w-full flex-1 items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            {/* Screen 1: Profile Selection */}
            {step === 0 && (
              <motion.div
                key="profiles"
                custom={direction}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={pageTransition}
                className="absolute flex w-full flex-col items-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10"
                >
                  <Sparkles className="h-8 w-8 text-primary" />
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-2xl font-bold tracking-tight sm:text-3xl"
                >
                  What best describes you?
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 }}
                  className="mt-1 text-sm text-muted-foreground"
                >
                  Let&apos;s build your budget in 30 seconds
                </motion.p>

                <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
                  {PROFILE_TEMPLATES.map((profile, i) => (
                    <motion.div
                      key={profile.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + i * 0.05 }}
                    >
                      <Card
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          selectedProfile?.id === profile.id
                            ? "ring-2 ring-primary shadow-md"
                            : ""
                        }`}
                        onClick={() => setSelectedProfile(profile)}
                      >
                        <CardContent className="flex items-center gap-3 p-3">
                          <span className="text-2xl">{profile.emoji}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-semibold">{profile.name}</span>
                              <span className="text-xs text-muted-foreground">
                                {profile.bucketCount} buckets
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {profile.description}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-6">
                  <Button
                    size="lg"
                    onClick={goNext}
                    disabled={!selectedProfile}
                  >
                    Next
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Screen 2: Modifiers + Live Preview */}
            {step === 1 && (
              <motion.div
                key="modifiers"
                custom={direction}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={pageTransition}
                className="absolute flex w-full flex-col items-center"
              >
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Fine-tune your plan
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Toggle any that apply — your buckets update in real-time
                </p>

                {/* Modifier pills */}
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {PROFILE_MODIFIERS.map((mod) => (
                    <button
                      key={mod.id}
                      onClick={() => toggleModifier(mod.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-all ${
                        activeModifiers.includes(mod.id)
                          ? "border-primary bg-primary/10 text-primary font-medium"
                          : "border-border text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      <span>{mod.emoji}</span>
                      {mod.label}
                    </button>
                  ))}
                </div>

                {/* Live preview — stacked bar */}
                <div className="mt-5 w-full">
                  <div className="flex h-4 w-full overflow-hidden rounded-full">
                    {finalBuckets.map((bucket) => (
                      <motion.div
                        key={bucket.key}
                        layout
                        className="h-full"
                        style={{ backgroundColor: bucket.color }}
                        animate={{ width: `${bucket.percentage}%` }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        title={`${bucket.name} ${bucket.percentage}%`}
                      />
                    ))}
                  </div>
                </div>

                {/* Bucket list */}
                <div className="mt-4 w-full space-y-2">
                  <AnimatePresence mode="popLayout">
                    {finalBuckets.map((bucket) => (
                      <motion.div
                        key={bucket.key}
                        layout
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      >
                        <div className="flex items-center justify-between rounded-lg border p-3">
                          <div className="flex items-center gap-2">
                            <div
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: bucket.color }}
                            />
                            <span className="text-lg">{bucket.emoji}</span>
                            <span className="text-sm font-medium">{bucket.name}</span>
                          </div>
                          <motion.span
                            key={bucket.percentage}
                            initial={{ scale: 1.2 }}
                            animate={{ scale: 1 }}
                            className="text-sm font-bold"
                          >
                            {bucket.percentage}%
                          </motion.span>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                <div className="mt-6 flex gap-3">
                  <Button variant="outline" onClick={goBack}>
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Back
                  </Button>
                  <Button size="lg" onClick={goNext}>
                    Looks good
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Screen 3: Ready */}
            {step === 2 && (
              <motion.div
                key="ready"
                custom={direction}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={pageTransition}
                className="absolute flex w-full flex-col items-center text-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-green-500/10"
                >
                  <Sparkles className="h-10 w-10 text-green-500" />
                </motion.div>

                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-2xl font-bold tracking-tight sm:text-3xl"
                >
                  Your budget is ready!
                </motion.h2>

                {/* Compact bucket grid */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-4 grid w-full gap-2 sm:grid-cols-2"
                >
                  {finalBuckets.map((bucket) => (
                    <div
                      key={bucket.key}
                      className="flex items-center gap-2 rounded-lg border p-2.5"
                    >
                      <div
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: bucket.color }}
                      />
                      <span>{bucket.emoji}</span>
                      <span className="text-sm">{bucket.name}</span>
                      <span className="ml-auto text-sm font-bold">{bucket.percentage}%</span>
                    </div>
                  ))}
                </motion.div>

                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-4 text-xs text-muted-foreground"
                >
                  You can customize buckets anytime in Settings
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 }}
                  className="mt-6 flex flex-col gap-3 sm:flex-row"
                >
                  <Button size="lg" onClick={() => onAddIncome(getCompletionData())}>
                    <DollarSign className="mr-2 h-4 w-4" />
                    Add My First Income
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => onComplete(getCompletionData())}
                  >
                    Explore Dashboard
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Step indicator dots */}
        <div className="flex items-center gap-2 pb-4">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="rounded-full"
              animate={{
                width: i === step ? 24 : 8,
                backgroundColor:
                  i === step
                    ? "var(--color-primary)"
                    : "var(--color-muted-foreground)",
                opacity: i === step ? 1 : 0.3,
              }}
              transition={{ duration: 0.3 }}
              style={{ height: 8 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
