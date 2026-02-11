"use client"

import { useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { AlertCircle, CheckCircle, Lightbulb, TrendingUp } from "lucide-react"
import {
  checkAlgorithmCompliance,
  getQuickScore,
  AlgorithmCheckResult,
} from "@/lib/agents/algorithm-checker"
import type { Platform } from "@/lib/agents/state"

interface ContentScorePreviewProps {
  content: string
  platform: Platform
  compact?: boolean
  showDetails?: boolean
}

const categoryColors: Record<string, string> = {
  excellent: "bg-emerald-500/20 text-emerald-500 border-emerald-500/30",
  good: "bg-green-500/20 text-green-500 border-green-500/30",
  fair: "bg-yellow-500/20 text-yellow-500 border-yellow-500/30",
  poor: "bg-red-500/20 text-red-500 border-red-500/30",
}

const scoreColors: Record<string, string> = {
  excellent: "text-emerald-500",
  good: "text-green-500",
  fair: "text-yellow-500",
  poor: "text-red-500",
}

const progressColors: Record<string, string> = {
  excellent: "[&>div]:bg-emerald-500",
  good: "[&>div]:bg-green-500",
  fair: "[&>div]:bg-yellow-500",
  poor: "[&>div]:bg-red-500",
}

export function ContentScorePreview({
  content,
  platform,
  compact = false,
  showDetails = true,
}: ContentScorePreviewProps) {
  const result = useMemo<AlgorithmCheckResult | null>(() => {
    if (!content || content.length < 20) return null
    return checkAlgorithmCompliance(content, platform)
  }, [content, platform])

  const quickScore = useMemo(() => {
    if (!content || content.length < 20) return 0
    return getQuickScore(content, platform)
  }, [content, platform])

  if (!result) {
    return compact ? null : (
      <div className="text-xs text-muted-foreground italic">
        Type more content to see score...
      </div>
    )
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className={`font-bold ${scoreColors[result.category]}`}>
          {result.overallScore}
        </span>
        <Badge
          variant="outline"
          className={`text-xs capitalize ${categoryColors[result.category]}`}
        >
          {result.category}
        </Badge>
      </div>
    )
  }

  return (
    <div className="space-y-3 p-3 rounded-lg border bg-muted/20">
      {/* Header with Score */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Algorithm Score</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-2xl font-bold ${scoreColors[result.category]}`}>
            {result.overallScore}
          </span>
          <Badge
            variant="outline"
            className={`capitalize ${categoryColors[result.category]}`}
          >
            {result.category}
          </Badge>
        </div>
      </div>

      {/* Progress Bar */}
      <Progress
        value={result.overallScore}
        className={`h-2 ${progressColors[result.category]}`}
      />

      {/* Sub-scores */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="text-center p-2 rounded bg-muted/30">
          <div className="font-medium">{result.hookScore}</div>
          <div className="text-muted-foreground">Hook</div>
        </div>
        <div className="text-center p-2 rounded bg-muted/30">
          <div className="font-medium">{result.structureScore}</div>
          <div className="text-muted-foreground">Structure</div>
        </div>
        <div className="text-center p-2 rounded bg-muted/30">
          <div className="font-medium">{result.engagementScore}</div>
          <div className="text-muted-foreground">Engagement</div>
        </div>
      </div>

      {showDetails && (
        <>
          {/* Critical Issues */}
          {result.criticalIssues.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-xs font-medium text-red-500">
                <AlertCircle className="h-3 w-3" />
                Issues to Fix
              </div>
              <ul className="space-y-1">
                {result.criticalIssues.map((issue, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-red-500 mt-0.5">-</span>
                    {issue}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Suggestions */}
          {result.suggestions.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-xs font-medium text-yellow-500">
                <Lightbulb className="h-3 w-3" />
                Suggestions
              </div>
              <ul className="space-y-1">
                {result.suggestions.map((suggestion, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-yellow-500 mt-0.5">-</span>
                    {suggestion}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Success State */}
          {result.criticalIssues.length === 0 && result.suggestions.length === 0 && (
            <div className="flex items-center gap-2 text-xs text-emerald-500">
              <CheckCircle className="h-3 w-3" />
              Content is optimized for {platform === "linkedin" ? "LinkedIn" : "X/Twitter"}
            </div>
          )}

          {/* Pass/Total */}
          <div className="text-xs text-muted-foreground text-right">
            {result.passedCount}/{result.totalCount} checks passed
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Inline score display for use in content cards
 */
export function ContentScoreInline({
  content,
  platform,
}: {
  content: string
  platform: Platform
}) {
  const score = useMemo(() => {
    if (!content || content.length < 20) return null
    return getQuickScore(content, platform)
  }, [content, platform])

  if (score === null) return null

  const category = score >= 85 ? "excellent" : score >= 70 ? "good" : score >= 50 ? "fair" : "poor"

  return (
    <div className="flex items-center gap-1.5">
      <div
        className={`h-2 w-2 rounded-full ${
          category === "excellent"
            ? "bg-emerald-500"
            : category === "good"
            ? "bg-green-500"
            : category === "fair"
            ? "bg-yellow-500"
            : "bg-red-500"
        }`}
      />
      <span className="text-[10px] text-muted-foreground">{score}%</span>
    </div>
  )
}
