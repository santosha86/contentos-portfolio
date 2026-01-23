/**
 * Typefully API client for SM Automation.
 * Uses Typefully v2 API for scheduling posts to LinkedIn and Twitter/X.
 */

interface SocialSet {
  id: string
  name?: string
  accounts?: Array<{ type: string; username: string }>
}

interface CreateDraftResponse {
  id: string
  share_url?: string
}

interface DraftStatus {
  id: string
  status: 'draft' | 'scheduled' | 'published' | 'publishing' | 'error'
  published_at?: string | null
  x_published_url?: string | null
  linkedin_published_url?: string | null
  x_post_published_at?: string | null
  linkedin_post_published_at?: string | null
}

class TypefullyClient {
  private apiKey: string
  private baseUrl = "https://api.typefully.com/v2"
  private socialSets: SocialSet[] | null = null

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.TYPEFULLY_API_KEY || ""
  }

  private get headers() {
    return {
      "Authorization": `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    }
  }

  async getSocialSets(): Promise<SocialSet[]> {
    if (!this.apiKey) {
      throw new Error("Typefully API key not configured")
    }

    const response = await fetch(`${this.baseUrl}/social-sets`, {
      headers: this.headers,
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`Failed to get social sets: ${response.status} - ${text}`)
    }

    const data = await response.json()
    this.socialSets = data.results || []
    return this.socialSets ?? []
  }

  async getSocialSetId(): Promise<string | null> {
    if (!this.socialSets) {
      await this.getSocialSets()
    }

    if (this.socialSets && this.socialSets.length > 0) {
      return this.socialSets[0].id
    }
    return null
  }

  async createDraft(
    content: string,
    platform: "linkedin" | "x",
    options: {
      publishAt?: string
      isThread?: boolean
    } = {}
  ): Promise<CreateDraftResponse> {
    if (!this.apiKey) {
      throw new Error("Typefully API key not configured")
    }

    const socialSetId = await this.getSocialSetId()
    if (!socialSetId) {
      throw new Error("No social set available. Connect accounts in Typefully first.")
    }

    // Handle threads for Twitter
    let posts: Array<{ text: string }>
    if (platform === "x" && options.isThread && content.includes("---")) {
      posts = content
        .split("---")
        .map(p => p.trim())
        .filter(p => p)
        .map(text => ({ text }))
    } else {
      posts = [{ text: content }]
    }

    // Build payload matching Python implementation
    const payload: any = {
      platforms: {
        [platform]: {
          enabled: true,
          posts,
        },
      },
    }

    // Add scheduling if provided
    if (options.publishAt) {
      payload.publish_at = options.publishAt
    }

    const response = await fetch(`${this.baseUrl}/social-sets/${socialSetId}/drafts`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Failed to create draft: ${response.status} - ${errorText}`)
    }

    return response.json()
  }

  async getDrafts(): Promise<DraftStatus[]> {
    if (!this.apiKey) {
      throw new Error("Typefully API key not configured")
    }

    const socialSetId = await this.getSocialSetId()
    if (!socialSetId) {
      return []
    }

    const response = await fetch(`${this.baseUrl}/social-sets/${socialSetId}/drafts`, {
      headers: this.headers,
    })

    if (!response.ok) {
      throw new Error(`Failed to get drafts: ${response.statusText}`)
    }

    const data = await response.json()
    return data.results || data || []
  }

  async getDraftStatus(draftId: string): Promise<DraftStatus | null> {
    if (!this.apiKey) {
      throw new Error("Typefully API key not configured")
    }

    const socialSetId = await this.getSocialSetId()
    if (!socialSetId) {
      return null
    }

    const response = await fetch(`${this.baseUrl}/social-sets/${socialSetId}/drafts/${draftId}`, {
      headers: this.headers,
    })

    if (!response.ok) {
      if (response.status === 404) {
        return null
      }
      throw new Error(`Failed to get draft status: ${response.statusText}`)
    }

    return response.json()
  }

  async syncPublishedStatus(
    scheduledItems: Array<{ id: string; liTypefullyId?: string; xTypefullyId?: string }>
  ): Promise<Array<{ id: string; status: 'published'; liUrl?: string; xUrl?: string }>> {
    const updates: Array<{ id: string; status: 'published'; liUrl?: string; xUrl?: string }> = []

    for (const item of scheduledItems) {
      let isPublished = false
      let liUrl: string | undefined
      let xUrl: string | undefined

      // Check LinkedIn draft status
      if (item.liTypefullyId) {
        const liStatus = await this.getDraftStatus(item.liTypefullyId)
        if (liStatus?.status === 'published') {
          isPublished = true
          liUrl = liStatus.linkedin_published_url || undefined
        }
      }

      // Check Twitter/X draft status
      if (item.xTypefullyId) {
        const xStatus = await this.getDraftStatus(item.xTypefullyId)
        if (xStatus?.status === 'published') {
          isPublished = true
          xUrl = xStatus.x_published_url || undefined
        }
      }

      if (isPublished) {
        updates.push({
          id: item.id,
          status: 'published',
          liUrl,
          xUrl,
        })
      }
    }

    return updates
  }

  /**
   * Format schedule time to ISO 8601 format
   * @param date - Date object or ISO date string (YYYY-MM-DD)
   * @param hour - Hour in local time (0-23)
   * @param minute - Minute (0-59)
   * @param timezoneOffset - Timezone offset (default IST +05:30)
   */
  static formatScheduleTime(
    date: Date | string,
    hour: number = 10,
    minute: number = 0,
    timezoneOffset: string = "+05:30"
  ): string {
    const dateStr = typeof date === "string"
      ? date
      : date.toISOString().split("T")[0]

    return `${dateStr}T${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}:00${timezoneOffset}`
  }
}

export const typefullyClient = new TypefullyClient()

/**
 * Create a Typefully client for a specific user's API key
 * Use this when a user has their own Typefully account configured
 */
export function createTypefullyClientForUser(apiKey: string): TypefullyClient {
  return new TypefullyClient(apiKey)
}
