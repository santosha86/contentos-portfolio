"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Key, Globe, User, CheckCircle2, XCircle, Loader2, ExternalLink, Pencil, Save, X, Plus, RefreshCw, Sparkles, Trash2, FileText, Layers, Split } from "lucide-react"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface ConnectionStatus {
  claudeApi: boolean
  googleSheets: boolean
  typefully: boolean
}

interface VoiceSample {
  id: string
  content: string
  platform: "linkedin" | "twitter"
  createdAt: string
}

interface VoiceAnalysis {
  sentenceLength: { avg: number; range: string }
  vocabularyLevel: string
  tonePatterns: string[]
  structurePatterns: string[]
  uniqueTraits: string[]
  recommendations: string[]
}

interface TimezoneOption {
  value: string
  label: string
  offset: string
}

export default function SettingsPage() {
  const [voice, setVoice] = useState<Record<string, string>>({})
  const [editedVoice, setEditedVoice] = useState<Record<string, string>>({})
  const [isEditingVoice, setIsEditingVoice] = useState(false)
  const [savingVoice, setSavingVoice] = useState(false)
  const [loading, setLoading] = useState(true)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    claudeApi: false,
    googleSheets: false,
    typefully: false,
  })
  const [testingConnection, setTestingConnection] = useState<string | null>(null)
  const [newVoiceKey, setNewVoiceKey] = useState("")
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<{ synced: number; total: number } | null>(null)

  // Voice Learning state
  const [voiceSamples, setVoiceSamples] = useState<VoiceSample[]>([])
  const [voiceAnalysis, setVoiceAnalysis] = useState<VoiceAnalysis | null>(null)
  const [newSampleContent, setNewSampleContent] = useState("")
  const [newSamplePlatform, setNewSamplePlatform] = useState<"linkedin" | "twitter">("linkedin")
  const [addingSample, setAddingSample] = useState(false)
  const [analyzingVoice, setAnalyzingVoice] = useState(false)
  const [deletingSampleId, setDeletingSampleId] = useState<string | null>(null)

  // Timezone state
  const [timezone, setTimezone] = useState<string>("")
  const [availableTimezones, setAvailableTimezones] = useState<TimezoneOption[]>([])
  const [savingTimezone, setSavingTimezone] = useState(false)
  const [detectedTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)

  // Platform strategy state
  const [platformStrategy, setPlatformStrategy] = useState<"same" | "different">("same")
  const [savingStrategy, setSavingStrategy] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      // Fetch voice settings
      const voiceRes = await fetch("/api/voice")
      if (voiceRes.ok) {
        const voiceData = await voiceRes.json()
        setVoice(voiceData)
        setConnectionStatus(prev => ({ ...prev, googleSheets: true }))
      }

      // Fetch voice samples
      const samplesRes = await fetch("/api/voice/samples")
      if (samplesRes.ok) {
        const samplesData = await samplesRes.json()
        setVoiceSamples(samplesData.samples || [])
      }

      // Check if Claude API is configured
      const claudeKey = process.env.NEXT_PUBLIC_CLAUDE_CONFIGURED === "true"
      setConnectionStatus(prev => ({ ...prev, claudeApi: claudeKey }))

      // Check Typefully
      const typefullyKey = process.env.NEXT_PUBLIC_TYPEFULLY_CONFIGURED === "true"
      setConnectionStatus(prev => ({ ...prev, typefully: typefullyKey }))

      // Fetch user settings including timezone
      const settingsRes = await fetch("/api/settings")
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json()
        setTimezone(settingsData.timezone || detectedTimezone)
        setAvailableTimezones(settingsData.availableTimezones || [])
      }

      // Fetch platform strategy
      const strategyRes = await fetch("/api/user/strategy")
      if (strategyRes.ok) {
        const strategyData = await strategyRes.json()
        setPlatformStrategy(strategyData.platformStrategy || "same")
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleTestConnection = async (service: string) => {
    setTestingConnection(service)
    // Simulate connection test
    await new Promise(resolve => setTimeout(resolve, 1000))
    setTestingConnection(null)
  }

  const handleSyncStatus = async () => {
    setSyncing(true)
    setSyncResult(null)
    try {
      const response = await fetch("/api/sync-status", { method: "POST" })
      if (response.ok) {
        const data = await response.json()
        setSyncResult({ synced: data.synced, total: data.total || 0 })
      } else {
        alert("Failed to sync status from Typefully")
      }
    } catch (error) {
      console.error("Error syncing status:", error)
      alert("Failed to sync status from Typefully")
    } finally {
      setSyncing(false)
    }
  }

  const handleStartEditVoice = () => {
    setEditedVoice({ ...voice })
    setIsEditingVoice(true)
  }

  const handleCancelEditVoice = () => {
    setEditedVoice({})
    setIsEditingVoice(false)
    setNewVoiceKey("")
  }

  const handleSaveVoice = async () => {
    setSavingVoice(true)
    try {
      const response = await fetch("/api/voice", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editedVoice),
      })

      if (response.ok) {
        setVoice(editedVoice)
        setIsEditingVoice(false)
        setNewVoiceKey("")
      } else {
        alert("Failed to save voice settings")
      }
    } catch (error) {
      console.error("Error saving voice:", error)
      alert("Failed to save voice settings")
    } finally {
      setSavingVoice(false)
    }
  }

  const handleAddVoiceField = () => {
    if (newVoiceKey && !editedVoice[newVoiceKey.toLowerCase()]) {
      setEditedVoice({ ...editedVoice, [newVoiceKey.toLowerCase()]: "" })
      setNewVoiceKey("")
    }
  }

  const handleRemoveVoiceField = (key: string) => {
    const updated = { ...editedVoice }
    delete updated[key]
    setEditedVoice(updated)
  }

  // Voice Learning handlers
  const handleAddVoiceSample = async () => {
    if (!newSampleContent.trim()) return
    if (voiceSamples.length >= 5) {
      alert("Maximum 5 voice samples allowed. Please delete one to add another.")
      return
    }
    setAddingSample(true)
    try {
      const response = await fetch("/api/voice/samples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: newSampleContent,
          platform: newSamplePlatform,
        }),
      })
      if (response.ok) {
        const data = await response.json()
        setVoiceSamples([...voiceSamples, data.sample])
        setNewSampleContent("")
        setVoiceAnalysis(null) // Clear analysis when samples change
      } else {
        const data = await response.json()
        alert(data.error || "Failed to add voice sample")
      }
    } catch (error) {
      console.error("Error adding voice sample:", error)
      alert("Failed to add voice sample")
    } finally {
      setAddingSample(false)
    }
  }

  const handleDeleteVoiceSample = async (sampleId: string) => {
    setDeletingSampleId(sampleId)
    try {
      const response = await fetch(`/api/voice/samples?id=${sampleId}`, {
        method: "DELETE",
      })
      if (response.ok) {
        setVoiceSamples(voiceSamples.filter(s => s.id !== sampleId))
        setVoiceAnalysis(null) // Clear analysis when samples change
      } else {
        alert("Failed to delete voice sample")
      }
    } catch (error) {
      console.error("Error deleting voice sample:", error)
      alert("Failed to delete voice sample")
    } finally {
      setDeletingSampleId(null)
    }
  }

  const handleAnalyzeVoice = async () => {
    if (voiceSamples.length === 0) {
      alert("Add at least one voice sample to analyze")
      return
    }
    setAnalyzingVoice(true)
    try {
      const response = await fetch("/api/voice/analyze", {
        method: "POST",
      })
      if (response.ok) {
        const data = await response.json()
        setVoiceAnalysis(data.analysis)
      } else {
        const data = await response.json()
        alert(data.error || "Failed to analyze voice")
      }
    } catch (error) {
      console.error("Error analyzing voice:", error)
      alert("Failed to analyze voice")
    } finally {
      setAnalyzingVoice(false)
    }
  }

  const handleSaveTimezone = async (newTimezone: string) => {
    setSavingTimezone(true)
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone: newTimezone }),
      })
      if (response.ok) {
        setTimezone(newTimezone)
      } else {
        alert("Failed to save timezone")
      }
    } catch (error) {
      console.error("Error saving timezone:", error)
      alert("Failed to save timezone")
    } finally {
      setSavingTimezone(false)
    }
  }

  const handleSavePlatformStrategy = async (strategy: "same" | "different") => {
    setSavingStrategy(true)
    try {
      const response = await fetch("/api/user/strategy", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platformStrategy: strategy }),
      })
      if (response.ok) {
        setPlatformStrategy(strategy)
      } else {
        alert("Failed to save platform strategy")
      }
    } catch (error) {
      console.error("Error saving platform strategy:", error)
      alert("Failed to save platform strategy")
    } finally {
      setSavingStrategy(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const apis = [
    {
      name: "Claude API",
      key: "claudeApi",
      envVar: "CLAUDE_API_KEY",
      description: "Used for AI content generation",
      connected: connectionStatus.claudeApi,
    },
    {
      name: "Google Sheets",
      key: "googleSheets",
      envVar: "GOOGLE_SHEET_ID + GOOGLE_CREDENTIALS_FILE",
      description: "Content database",
      connected: connectionStatus.googleSheets,
    },
    {
      name: "Typefully",
      key: "typefully",
      envVar: "TYPEFULLY_API_KEY",
      description: "Social media scheduling",
      connected: connectionStatus.typefully,
    },
  ]

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Configure your API keys and preferences
        </p>
      </div>

      <div className="space-y-6">
        {/* API Keys */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              <CardTitle>API Connections</CardTitle>
            </div>
            <CardDescription>
              External services connected via environment variables
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {apis.map((api) => (
              <div
                key={api.name}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div className="flex items-center gap-3">
                  {api.connected ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <div>
                    <p className="font-medium">{api.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {api.description}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground mt-1">
                      {api.envVar}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleTestConnection(api.key)}
                  disabled={testingConnection === api.key}
                >
                  {testingConnection === api.key ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Test"
                  )}
                </Button>
              </div>
            ))}
            <div className="mt-4 rounded-lg bg-muted/50 p-4">
              <p className="text-sm text-muted-foreground">
                API keys are configured via environment variables in <code className="text-xs bg-muted px-1 py-0.5 rounded">.env.local</code> file.
                See the documentation for setup instructions.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Status Sync */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              <CardTitle>Status Sync</CardTitle>
            </div>
            <CardDescription>
              Sync published status from Typefully to update scheduled content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="font-medium">Sync from Typefully</p>
                <p className="text-sm text-muted-foreground">
                  Check Typefully for published posts and update their status
                </p>
                {syncResult && (
                  <p className="text-sm text-green-600 mt-2">
                    Synced {syncResult.synced} of {syncResult.total} scheduled items
                  </p>
                )}
              </div>
              <Button onClick={handleSyncStatus} disabled={syncing}>
                {syncing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Sync Now
              </Button>
            </div>
            <div className="mt-4 rounded-lg bg-muted/50 p-4">
              <p className="text-sm text-muted-foreground">
                This will check all scheduled content with Typefully IDs and update their status to &quot;published&quot; if they have been posted.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Platform Strategy */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5" />
              <CardTitle>Content Strategy Mode</CardTitle>
            </div>
            <CardDescription>
              Choose how content is managed across LinkedIn and X/Twitter
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={platformStrategy}
              onValueChange={(value: string) => handleSavePlatformStrategy(value as "same" | "different")}
              className="space-y-4"
              disabled={savingStrategy}
            >
              {/* Same Strategy Option */}
              <div className="flex items-start space-x-3 rounded-lg border p-4">
                <RadioGroupItem value="same" id="strategy-same" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="strategy-same" className="cursor-pointer">
                    <div className="flex items-center gap-2 mb-1">
                      <Layers className="h-4 w-4" />
                      <span className="font-medium">Same Strategy</span>
                      <Badge variant="secondary" className="text-xs">Recommended</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      One unified content plan for both platforms. Your content is automatically
                      adapted for each platform&apos;s format and style.
                    </p>
                  </Label>
                </div>
              </div>

              {/* Different Strategy Option */}
              <div className="flex items-start space-x-3 rounded-lg border p-4">
                <RadioGroupItem value="different" id="strategy-different" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="strategy-different" className="cursor-pointer">
                    <div className="flex items-center gap-2 mb-1">
                      <Split className="h-4 w-4" />
                      <span className="font-medium">Different Strategy</span>
                      <Badge variant="outline" className="text-xs">Power Users</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Separate content streams for each platform. Customize pillars, posting frequency,
                      and voice tone independently for LinkedIn and X/Twitter.
                    </p>
                  </Label>
                </div>
              </div>
            </RadioGroup>

            {savingStrategy && (
              <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </div>
            )}

            {platformStrategy === "different" && (
              <div className="mt-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  <strong>Different Strategy Active:</strong> You can now configure separate
                  content pillars, schedules, and voice settings for each platform in the
                  respective settings pages.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Voice Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5" />
                <div>
                  <CardTitle>Voice & Profile</CardTitle>
                  <CardDescription>
                    Your writing voice for AI generation
                  </CardDescription>
                </div>
              </div>
              {!isEditingVoice && (
                <Button variant="outline" size="sm" onClick={handleStartEditVoice}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {isEditingVoice ? (
              <>
                {Object.entries(editedVoice).map(([key, value]) => (
                  <div key={key} className="rounded-lg border p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium capitalize">{key}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveVoiceField(key)}
                      >
                        <X className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <textarea
                      className="w-full rounded-md border bg-background p-2 text-sm"
                      rows={3}
                      value={value}
                      onChange={(e) =>
                        setEditedVoice({ ...editedVoice, [key]: e.target.value })
                      }
                      placeholder={`Enter ${key}...`}
                    />
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="flex-1 rounded-md border bg-background p-2 text-sm"
                    placeholder="New field name (e.g., tone, style)"
                    value={newVoiceKey}
                    onChange={(e) => setNewVoiceKey(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddVoiceField()}
                  />
                  <Button variant="outline" onClick={handleAddVoiceField}>
                    <Plus className="mr-1 h-4 w-4" />
                    Add Field
                  </Button>
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={handleCancelEditVoice}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveVoice} disabled={savingVoice}>
                    {savingVoice ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Save Changes
                  </Button>
                </div>
              </>
            ) : (
              <>
                {Object.keys(voice).length === 0 ? (
                  <div className="text-center py-6">
                    <p className="text-sm text-muted-foreground mb-4">
                      No voice settings configured. Click Edit to add your voice profile.
                    </p>
                    <Button variant="outline" onClick={handleStartEditVoice}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Voice Settings
                    </Button>
                  </div>
                ) : (
                  Object.entries(voice).map(([key, value]) => (
                    <div key={key} className="rounded-lg border p-4">
                      <p className="mb-2 font-medium capitalize">{key}</p>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {value}
                      </p>
                    </div>
                  ))
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Voice Learning */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                <div>
                  <CardTitle>Voice Learning</CardTitle>
                  <CardDescription>
                    Train AI on your past posts to match your writing style
                  </CardDescription>
                </div>
              </div>
              {voiceSamples.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAnalyzeVoice}
                  disabled={analyzingVoice}
                >
                  {analyzingVoice ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="mr-2 h-4 w-4" />
                  )}
                  Analyze Voice
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Add Sample Form */}
            <div className="rounded-lg border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-medium">Add Voice Sample</p>
                <Badge variant="outline">{voiceSamples.length}/5 samples</Badge>
              </div>
              <Textarea
                placeholder="Paste one of your best-performing posts here..."
                value={newSampleContent}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewSampleContent(e.target.value)}
                rows={4}
                className="resize-none"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Platform:</span>
                  <select
                    value={newSamplePlatform}
                    onChange={(e) => setNewSamplePlatform(e.target.value as "linkedin" | "twitter")}
                    className="rounded-md border bg-background px-2 py-1 text-sm"
                  >
                    <option value="linkedin">LinkedIn</option>
                    <option value="twitter">Twitter/X</option>
                  </select>
                </div>
                <Button
                  onClick={handleAddVoiceSample}
                  disabled={addingSample || !newSampleContent.trim() || voiceSamples.length >= 5}
                  size="sm"
                >
                  {addingSample ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  Add Sample
                </Button>
              </div>
            </div>

            {/* Existing Samples */}
            {voiceSamples.length > 0 && (
              <div className="space-y-3">
                <p className="font-medium">Your Voice Samples</p>
                {voiceSamples.map((sample) => (
                  <div key={sample.id} className="rounded-lg border p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={sample.platform === "linkedin" ? "default" : "secondary"}>
                          {sample.platform === "linkedin" ? "LinkedIn" : "Twitter/X"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(sample.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteVoiceSample(sample.id)}
                        disabled={deletingSampleId === sample.id}
                        className="h-6 w-6 p-0"
                      >
                        {deletingSampleId === sample.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3 text-destructive" />
                        )}
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3">
                      {sample.content}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Voice Analysis Results */}
            {voiceAnalysis && (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <p className="font-medium">Voice Analysis Results</p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Sentence Length</p>
                    <p className="text-sm">{voiceAnalysis.sentenceLength.avg} words avg ({voiceAnalysis.sentenceLength.range})</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Vocabulary</p>
                    <p className="text-sm">{voiceAnalysis.vocabularyLevel}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Tone Patterns</p>
                  <div className="flex flex-wrap gap-1">
                    {voiceAnalysis.tonePatterns.map((tone, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{tone}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Unique Traits</p>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    {voiceAnalysis.uniqueTraits.map((trait, i) => (
                      <li key={i}>• {trait}</li>
                    ))}
                  </ul>
                </div>
                {voiceAnalysis.recommendations.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Recommendations</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {voiceAnalysis.recommendations.map((rec, i) => (
                        <li key={i}>• {rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Empty State */}
            {voiceSamples.length === 0 && (
              <div className="text-center py-4">
                <FileText className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">
                  Add your best-performing posts as voice samples. The AI will learn your writing style and match it when generating content.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Timezone */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              <CardTitle>Timezone</CardTitle>
            </div>
            <CardDescription>
              Your timezone for scheduling posts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="flex-1">
                <p className="text-sm font-medium mb-2">Select your timezone</p>
                <select
                  value={timezone}
                  onChange={(e) => handleSaveTimezone(e.target.value)}
                  disabled={savingTimezone}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                >
                  {availableTimezones.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label} (UTC{tz.offset})
                    </option>
                  ))}
                  {/* Add detected timezone if not in list */}
                  {!availableTimezones.find((tz) => tz.value === detectedTimezone) && (
                    <option value={detectedTimezone}>
                      {detectedTimezone} (Detected)
                    </option>
                  )}
                </select>
              </div>
              {savingTimezone && (
                <Loader2 className="ml-4 h-4 w-4 animate-spin" />
              )}
            </div>
            <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/30">
              <div>
                <p className="text-sm text-muted-foreground">Detected timezone</p>
                <p className="font-medium">{detectedTimezone}</p>
              </div>
              {timezone !== detectedTimezone && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSaveTimezone(detectedTimezone)}
                  disabled={savingTimezone}
                >
                  Use Detected
                </Button>
              )}
            </div>
            <div className="rounded-lg bg-muted/50 p-4">
              <p className="text-sm text-muted-foreground">
                Current time in {timezone || detectedTimezone}:{" "}
                <span className="font-medium">
                  {new Date().toLocaleTimeString("en-US", {
                    timeZone: timezone || detectedTimezone,
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
            <CardDescription>
              Useful resources and documentation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <a
              href="https://console.anthropic.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent/50 transition-colors"
            >
              <span>Anthropic Console (Claude API)</span>
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
            </a>
            <a
              href="https://typefully.com/settings/api"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent/50 transition-colors"
            >
              <span>Typefully API Settings</span>
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
            </a>
            <a
              href="https://console.cloud.google.com/apis/credentials"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent/50 transition-colors"
            >
              <span>Google Cloud Console</span>
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
