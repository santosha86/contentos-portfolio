"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Loader2, ChevronLeft, ChevronRight, SkipForward } from "lucide-react"
import {
  getNextStep,
  getPreviousStep,
  isStepOptional,
  type OnboardingStep,
} from "@/lib/onboarding"

interface StepNavigationProps {
  currentStep: OnboardingStep
  onNext: () => Promise<void> | void
  loading?: boolean
  disabled?: boolean
  showSkip?: boolean
  nextLabel?: string
}

export function StepNavigation({
  currentStep,
  onNext,
  loading = false,
  disabled = false,
  showSkip,
  nextLabel = "Continue",
}: StepNavigationProps) {
  const router = useRouter()
  const prevStep = getPreviousStep(currentStep)
  const nextStep = getNextStep(currentStep)
  // Show skip if explicitly enabled or if step is optional
  const canSkip = showSkip ?? isStepOptional(currentStep)

  const handleBack = () => {
    if (prevStep) {
      router.push(`/onboarding/${prevStep}`)
    }
  }

  const handleSkip = async () => {
    if (nextStep) {
      // Call the API to update the step without saving data
      try {
        const res = await fetch(`/api/onboarding/${currentStep}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ skip: true }),
        })
        if (res.ok) {
          router.push(`/onboarding/${nextStep}`)
        }
      } catch {
        // If skip fails, just navigate anyway
        router.push(`/onboarding/${nextStep}`)
      }
    }
  }

  return (
    <div className="flex items-center justify-between pt-6">
      {/* Back button */}
      <div>
        {prevStep && (
          <Button variant="ghost" onClick={handleBack} disabled={loading}>
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        )}
      </div>

      {/* Next/Skip buttons */}
      <div className="flex gap-3">
        {canSkip && nextStep && (
          <Button variant="outline" onClick={handleSkip} disabled={loading}>
            Skip for now
            <SkipForward className="ml-2 h-4 w-4" />
          </Button>
        )}
        <Button onClick={onNext} disabled={loading || disabled}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              {nextLabel}
              <ChevronRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
