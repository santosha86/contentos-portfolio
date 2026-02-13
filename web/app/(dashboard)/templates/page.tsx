"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Rocket, TrendingUp, RefreshCw, AlertCircle, DollarSign, Package, X, Loader2, Sparkles, FileText } from "lucide-react"
import type { LucideIcon } from "lucide-react"

interface Template {
  id: string
  name: string
  description: string
  icon: string
  category: string
  platforms: string[]
  prompt: string
  fields: { name: string; placeholder: string; type: "input" | "textarea" }[]
}

// Icon mapping from string to component
const ICON_MAP: Record<string, LucideIcon> = {
  Rocket,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  DollarSign,
  Package,
  FileText,
}

function getIcon(iconName: string): LucideIcon {
  return ICON_MAP[iconName] || FileText
}

export default function TemplatesPage() {
  const router = useRouter()
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [generating, setGenerating] = useState(false)
  const [generatedContent, setGeneratedContent] = useState<{ linkedin?: string; twitter?: string } | null>(null)
  const [error, setError] = useState("")

  // Fetch templates from API
  useEffect(() => {
    async function fetchTemplates() {
      try {
        const res = await fetch("/api/templates")
        if (res.ok) {
          const data = await res.json()
          setTemplates(data.templates || [])
        }
      } catch (error) {
        console.error("Failed to fetch templates:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchTemplates()
  }, [])

  const handleUseTemplate = (template: Template) => {
    setSelectedTemplate(template)
    setFormData({})
    setGeneratedContent(null)
  }

  const handleCloseModal = () => {
    setSelectedTemplate(null)
    setFormData({})
    setGeneratedContent(null)
  }

  const handleGenerate = async () => {
    if (!selectedTemplate) return
    setError("")

    // Build the prompt with filled values
    let filledPrompt = selectedTemplate.prompt
    for (const [key, value] of Object.entries(formData)) {
      filledPrompt = filledPrompt.replace(`{${key}}`, value || `[${key}]`)
    }

    setGenerating(true)
    try {
      const response = await fetch("/api/generate/template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: filledPrompt,
          templateId: selectedTemplate.id,
          platforms: selectedTemplate.platforms,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setGeneratedContent({
          linkedin: data.linkedin,
          twitter: data.twitter,
        })
      } else {
        setError("Failed to generate content. Please try again.")
      }
    } catch (err) {
      console.error("Error generating content:", err)
      setError("Failed to generate content. Please check your connection.")
    } finally {
      setGenerating(false)
    }
  }

  const handleSaveAndEdit = async () => {
    if (!generatedContent) return
    setError("")

    // Save to content calendar and redirect to content page
    try {
      const response = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: `${selectedTemplate?.name}: ${formData[selectedTemplate?.fields[0]?.name || ""] || "Template Post"}`,
          hook: "",
          liDraft: generatedContent.linkedin || "",
          xDraft: generatedContent.twitter || "",
          status: "draft",
          date: new Date().toISOString().split("T")[0],
        }),
      })

      if (response.ok) {
        router.push("/content?status=draft")
      } else {
        setError("Failed to save content. Please try again.")
      }
    } catch (err) {
      console.error("Error saving content:", err)
      setError("Failed to save content. Please check your connection.")
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
          <p className="text-muted-foreground">
            Pre-built templates for common build-in-public posts
          </p>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
        <p className="text-muted-foreground">
          Pre-built templates for common build-in-public posts
        </p>
      </div>

      {/* Template Modal */}
      {selectedTemplate && (() => {
        const IconComponent = getIcon(selectedTemplate.icon)
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <IconComponent className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>{selectedTemplate.name}</CardTitle>
                    <CardDescription>{selectedTemplate.description}</CardDescription>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={handleCloseModal}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {!generatedContent ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Fill in the details below to generate your post:
                  </p>
                  {selectedTemplate.fields.map((field) => (
                    <div key={field.name}>
                      <label className="text-sm font-medium capitalize">
                        {field.name.replace(/([A-Z])/g, " $1").trim()}
                      </label>
                      {field.type === "textarea" ? (
                        <textarea
                          className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                          rows={3}
                          placeholder={field.placeholder}
                          value={formData[field.name] || ""}
                          onChange={(e) =>
                            setFormData({ ...formData, [field.name]: e.target.value })
                          }
                        />
                      ) : (
                        <input
                          type="text"
                          className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                          placeholder={field.placeholder}
                          value={formData[field.name] || ""}
                          onChange={(e) =>
                            setFormData({ ...formData, [field.name]: e.target.value })
                          }
                        />
                      )}
                    </div>
                  ))}
                  <div className="flex justify-end gap-2 pt-4">
                    <Button variant="outline" onClick={handleCloseModal}>
                      Cancel
                    </Button>
                    <Button onClick={handleGenerate} disabled={generating}>
                      {generating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="mr-2 h-4 w-4" />
                          Generate Content
                        </>
                      )}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-4">
                    {generatedContent.linkedin && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge>LinkedIn</Badge>
                        </div>
                        <div className="rounded-lg border p-4 bg-muted/30">
                          <p className="text-sm whitespace-pre-wrap">{generatedContent.linkedin}</p>
                        </div>
                      </div>
                    )}
                    {generatedContent.twitter && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary">Twitter/X</Badge>
                        </div>
                        <div className="rounded-lg border p-4 bg-muted/30">
                          <p className="text-sm whitespace-pre-wrap">{generatedContent.twitter}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end gap-2 pt-4 border-t">
                    <Button
                      variant="outline"
                      onClick={() => setGeneratedContent(null)}
                    >
                      Regenerate
                    </Button>
                    <Button onClick={handleSaveAndEdit}>
                      Save & Edit in Content
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
        )
      })()}

      {/* Template Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => {
          const IconComponent = getIcon(template.icon)
          return (
            <Card key={template.id} className="h-full flex flex-col cursor-pointer transition-colors hover:bg-accent/50">
              <CardHeader className="flex-1">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-primary/10 p-2 flex-shrink-0">
                    <IconComponent className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base">{template.name}</CardTitle>
                    <CardDescription className="min-h-[40px]">{template.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    {template.platforms.map((platform) => (
                      <Badge key={platform} variant="outline" className="text-xs">
                        {platform}
                      </Badge>
                    ))}
                  </div>
                  <Button size="sm" onClick={() => handleUseTemplate(template)}>
                    Use Template
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
