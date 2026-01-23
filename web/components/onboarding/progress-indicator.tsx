"use client"

import { cn } from "@/lib/utils"
import { ONBOARDING_STEPS, getStepNumber, type OnboardingStep } from "@/lib/onboarding"
import { Check } from "lucide-react"

interface ProgressIndicatorProps {
  currentStep: string
}

export function ProgressIndicator({ currentStep }: ProgressIndicatorProps) {
  const currentNumber = getStepNumber(currentStep as OnboardingStep)
  // Don't show 'complete' in progress bar (show 6 steps, not 7)
  const visibleSteps = ONBOARDING_STEPS.filter((s) => s.id !== "complete")

  return (
    <div className="border-b bg-muted/30">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-center gap-2">
          {visibleSteps.map((step, index) => {
            const stepNumber = index + 1
            const isCompleted = stepNumber < currentNumber
            const isCurrent = step.id === currentStep

            return (
              <div key={step.id} className="flex items-center">
                {/* Step circle */}
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium transition-colors",
                    isCompleted && "border-primary bg-primary text-primary-foreground",
                    isCurrent && "border-primary text-primary",
                    !isCompleted && !isCurrent && "border-muted-foreground/30 text-muted-foreground"
                  )}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : stepNumber}
                </div>

                {/* Step label (visible on md+) */}
                <span
                  className={cn(
                    "ml-2 hidden text-sm md:inline",
                    isCurrent && "font-medium text-foreground",
                    !isCurrent && "text-muted-foreground"
                  )}
                >
                  {step.title}
                </span>

                {/* Connector line */}
                {index < visibleSteps.length - 1 && (
                  <div
                    className={cn(
                      "mx-3 h-0.5 w-8 md:w-12",
                      stepNumber < currentNumber ? "bg-primary" : "bg-muted-foreground/30"
                    )}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
