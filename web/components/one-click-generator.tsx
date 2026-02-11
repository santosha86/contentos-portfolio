/**
 * One-Click Content Generator Component
 *
 * Provides a streamlined UI for generating content using the full agent pipeline.
 * Integrates profile, voice, strategy, creator, and optimizer agents.
 *
 * @see DELIVERY_TRACKER.csv P4B-08
 */

"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Loader2, Sparkles, Wand2, Copy, Check, RefreshCw, TrendingUp, Lightbulb } from "lucide-react"

interface GenerationResult {
  content?: string
  thread?: string[]
  hook?: string
  hashtags?: string[]
  templateUsed?: string
  scores?: {
    overall: number
    breakdown?: Record<string, number>
    suggestions?: string[]
    predictedEngagement?: string
  }
  persona?: {
    type: string
    confidence: number
    reasoning: string
  }
  metadata?: {
    agentsUsed: string[]
    tokensUsed: number
    estimatedCost: number
    generatedAt: string
  }
}

interface OneClickGeneratorProps {
  /** Pre-filled topic (optional) */
  initialTopic?: string
  /** Pre-selected platform */
  platform?: "linkedin" | "twitter"
  /** Callback when content is generated */
  onGenerated?: (result: GenerationResult) => void
  /** Compact mode for inline use */
  compact?: boolean
}

export function OneClickGenerator({
  initialTopic = "",
  platform = "linkedin",
  onGenerated,
  compact = false,
}: OneClickGeneratorProps) {
  const [topic, setTopic] = useState(initialTopic)
  const [selectedPlatform, setSelectedPlatform] = useState<"linkedin" | "twitter">(platform)
  const [useVoiceLearning, setUseVoiceLearning] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState<GenerationResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleGenerate = async () => {
    if (!topic.trim() || topic.length < 10) {
      setError("Please enter a topic with at least 10 characters")
      return
    }

    setIsGenerating(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch("/api/agents/generate-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          platform: selectedPlatform,
          useVoiceLearning,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to generate content")
      }

      const data = await response.json()
      setResult(data)
      onGenerated?.(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopy = async () => {
    const textToCopy = result?.content || result?.thread?.join("\n\n---\n\n") || ""
    await navigator.clipboard.writeText(textToCopy)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleReset = () => {
    setResult(null)
    setError(null)
  }

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="flex gap-2">
          <Textarea
            placeholder="Enter your topic (e.g., 'Why building in public works')"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="min-h-[60px] flex-1"
          />
          <Button onClick={handleGenerate} disabled={isGenerating || topic.length < 10}>
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {result && (
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="text-sm whitespace-pre-wrap line-clamp-4">
              {result.content || result.thread?.[0]}
            </p>
            <Button variant="ghost" size="sm" onClick={handleCopy} className="mt-2">
              {copied ? <Check className="h-3 w-3 mr-1" /> : <Copy className="h-3 w-3 mr-1" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <CardTitle>AI Content Generator</CardTitle>
        </div>
        <CardDescription>
          Generate optimized content using our full agent pipeline
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!result ? (
          <>
            {/* Topic Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium">What do you want to write about?</label>
              <Textarea
                placeholder="Enter your topic or idea (e.g., 'The key lesson I learned from my first startup failure')"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="min-h-[100px]"
              />
              <p className="text-xs text-muted-foreground">
                {topic.length}/10 minimum characters
              </p>
            </div>

            {/* Platform Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Platform</label>
              <div className="flex gap-2">
                <Button
                  variant={selectedPlatform === "linkedin" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedPlatform("linkedin")}
                >
                  LinkedIn
                </Button>
                <Button
                  variant={selectedPlatform === "twitter" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedPlatform("twitter")}
                >
                  Twitter/X
                </Button>
              </div>
            </div>

            {/* Voice Learning Toggle */}
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Use Voice Learning</p>
                <p className="text-xs text-muted-foreground">
                  Match content to your writing style
                </p>
              </div>
              <Button
                variant={useVoiceLearning ? "default" : "outline"}
                size="sm"
                onClick={() => setUseVoiceLearning(!useVoiceLearning)}
              >
                {useVoiceLearning ? "On" : "Off"}
              </Button>
            </div>

            {/* Error Display */}
            {error && (
              <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* Generate Button */}
            <Button
              className="w-full"
              size="lg"
              onClick={handleGenerate}
              disabled={isGenerating || topic.length < 10}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating with 5 AI agents...
                </>
              ) : (
                <>
                  <Wand2 className="mr-2 h-4 w-4" />
                  Generate Content
                </>
              )}
            </Button>

            {/* Agent Info */}
            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                Uses Profile, Voice, Strategy, Creator, and Optimizer agents
              </p>
            </div>
          </>
        ) : (
          <>
            {/* Generated Content */}
            <div className="space-y-4">
              {/* Header with actions */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{selectedPlatform}</Badge>
                  {result.persona && (
                    <Badge variant="secondary">{result.persona.type}</Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopy}>
                    {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                    {copied ? "Copied!" : "Copy"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleReset}>
                    <RefreshCw className="h-4 w-4 mr-1" />
                    New
                  </Button>
                </div>
              </div>

              {/* Content Preview */}
              <div className="rounded-lg border bg-card p-4">
                {result.hook && (
                  <p className="font-semibold text-lg mb-3">{result.hook}</p>
                )}
                <div className="whitespace-pre-wrap text-sm">
                  {result.content || result.thread?.join("\n\n---\n\n")}
                </div>
                {result.hashtags && result.hashtags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {result.hashtags.map((tag, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Score Preview */}
              {result.scores && (
                <div className="rounded-lg border p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">Algorithm Score</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-2xl font-bold ${
                        result.scores.overall >= 80 ? "text-emerald-500" :
                        result.scores.overall >= 60 ? "text-green-500" :
                        result.scores.overall >= 40 ? "text-yellow-500" : "text-red-500"
                      }`}>
                        {result.scores.overall}
                      </span>
                      <Badge variant={
                        result.scores.overall >= 80 ? "default" :
                        result.scores.overall >= 60 ? "secondary" : "outline"
                      }>
                        {result.scores.predictedEngagement || "medium"}
                      </Badge>
                    </div>
                  </div>
                  <Progress
                    value={result.scores.overall}
                    className={`h-2 ${
                      result.scores.overall >= 80 ? "[&>div]:bg-emerald-500" :
                      result.scores.overall >= 60 ? "[&>div]:bg-green-500" :
                      result.scores.overall >= 40 ? "[&>div]:bg-yellow-500" : "[&>div]:bg-red-500"
                    }`}
                  />
                  {result.scores.suggestions && result.scores.suggestions.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Lightbulb className="h-3 w-3" />
                        <span>Suggestions</span>
                      </div>
                      <ul className="text-xs space-y-1">
                        {result.scores.suggestions.slice(0, 3).map((suggestion, i) => (
                          <li key={i} className="text-muted-foreground">• {suggestion}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Metadata */}
              {result.metadata && (
                <div className="rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <span>Agents: {result.metadata.agentsUsed.join(", ")}</span>
                    <span>Tokens: {result.metadata.tokensUsed}</span>
                    <span>Cost: ${result.metadata.estimatedCost.toFixed(4)}</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default OneClickGenerator
