"use client"

import { useRouter, usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { ONBOARDING_STEPS, getStepNumber, type OnboardingStep } from "@/lib/onboarding"
import { Check } from "lucide-react"

interface ProgressIndicatorProps {
  currentStep: string // Server-side value (used as fallback for max completed step)
}

export function ProgressIndicator({ currentStep: serverStep }: ProgressIndicatorProps) {
  const router = useRouter()
  const pathname = usePathname()

  // Derive current step from URL pathname (e.g., "/onboarding/persona" -> "persona")
  const pathStep = pathname?.split("/").pop() || ""

  // Use URL-based step for display, fallback to server step
  const displayStep = ONBOARDING_STEPS.some(s => s.id === pathStep) ? pathStep : serverStep
  const currentNumber = getStepNumber(displayStep as OnboardingStep)

  // Max completed step from server (for determining which steps are clickable)
  const serverStepNumber = getStepNumber(serverStep as OnboardingStep)
  // Don't show 'complete' in progress bar (show 6 steps, not 7)
  const visibleSteps = ONBOARDING_STEPS.filter((s) => s.id !== "complete")

  const handleStepClick = (stepId: string, stepNumber: number) => {
    // Allow navigation to completed steps or current step
    // Use serverStepNumber to determine max accessible step
    if (stepNumber <= serverStepNumber) {
      router.push(`/onboarding/${stepId}`)
    }
  }

  return (
    <div className="border-b bg-muted/30">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-center gap-2">
          {visibleSteps.map((step, index) => {
            const stepNumber = index + 1
            // A step is completed if it's before the current URL step
            const isCompleted = stepNumber < currentNumber
            // Current step based on URL
            const isCurrent = step.id === displayStep
            // Clickable if step is at or before the max server step
            const isClickable = stepNumber <= serverStepNumber

            return (
              <div key={step.id} className="flex items-center">
                {/* Step circle */}
                <button
                  type="button"
                  onClick={() => handleStepClick(step.id, stepNumber)}
                  disabled={!isClickable}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium transition-colors",
                    isCompleted && "border-primary bg-primary text-primary-foreground cursor-pointer hover:opacity-80",
                    isCurrent && "border-primary text-primary",
                    !isCompleted && !isCurrent && "border-muted-foreground/30 text-muted-foreground cursor-not-allowed",
                    isClickable && !isCurrent && "cursor-pointer"
                  )}
                  title={isClickable ? `Go to ${step.title}` : `Complete previous steps first`}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : stepNumber}
                </button>

                {/* Step label (visible on md+) */}
                <button
                  type="button"
                  onClick={() => handleStepClick(step.id, stepNumber)}
                  disabled={!isClickable}
                  className={cn(
                    "ml-2 hidden text-sm md:inline transition-colors",
                    isCurrent && "font-medium text-foreground",
                    !isCurrent && "text-muted-foreground",
                    isClickable && !isCurrent && "cursor-pointer hover:text-foreground",
                    !isClickable && "cursor-not-allowed"
                  )}
                >
                  {step.title}
                </button>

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
