/**
 * API endpoint for syncing published status from Typefully
 * POST /api/sync-status - Checks Typefully for published drafts and updates our records
 */

import { NextResponse } from 'next/server'
import { supabaseDb } from '@/lib/supabase-db'
import { typefullyClient, createTypefullyClientForUser } from '@/lib/typefully'
import { getCurrentUser } from '@/lib/session'

export async function POST() {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    // Get user-specific Typefully API key if available
    const userTypefullyKey = await supabaseDb.getSetting("typefully_api_key", session.user.userId)

    let client = typefullyClient
    if (userTypefullyKey) {
      client = createTypefullyClientForUser(userTypefullyKey)
    } else if (session.user.role !== "admin") {
      return NextResponse.json({
        success: false,
        synced: 0,
        error: "Typefully API key not configured",
      })
    }

    // Get all scheduled content for this user that has Typefully IDs
    const allContent = await supabaseDb.getContentByStatus('scheduled', session.user.userId)

    // Filter to items with Typefully IDs
    const itemsWithTypefullyIds = allContent.filter(
      item => item.liTypefullyId || item.xTypefullyId
    )

    if (itemsWithTypefullyIds.length === 0) {
      return NextResponse.json({
        success: true,
        synced: 0,
        message: 'No scheduled items with Typefully IDs to sync',
      })
    }

    // Get published status from Typefully
    const publishedUpdates = await client.syncPublishedStatus(
      itemsWithTypefullyIds.map(item => ({
        id: item.id,
        liTypefullyId: item.liTypefullyId,
        xTypefullyId: item.xTypefullyId,
      }))
    )

    // Update our records
    let syncedCount = 0
    for (const update of publishedUpdates) {
      const updateData: Record<string, string> = {
        status: 'published',
      }

      if (update.liUrl) {
        updateData.liUrl = update.liUrl
      }
      if (update.xUrl) {
        updateData.xUrl = update.xUrl
      }

      const success = await supabaseDb.updateContent(update.id, updateData)
      if (success) {
        syncedCount++
      }
    }

    return NextResponse.json({
      success: true,
      synced: syncedCount,
      total: itemsWithTypefullyIds.length,
      message: `Synced ${syncedCount} items from Typefully`,
    })
  } catch (error) {
    console.error('Error syncing status:', error)
    return NextResponse.json(
      { error: 'Failed to sync status from Typefully' },
      { status: 500 }
    )
  }
}

// GET endpoint to check sync status without making changes
export async function GET() {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    const scheduledContent = await supabaseDb.getContentByStatus('scheduled', session.user.userId)
    const itemsWithTypefullyIds = scheduledContent.filter(
      item => item.liTypefullyId || item.xTypefullyId
    )

    return NextResponse.json({
      scheduledCount: scheduledContent.length,
      withTypefullyIds: itemsWithTypefullyIds.length,
      items: itemsWithTypefullyIds.map(item => ({
        id: item.id,
        topic: item.topic,
        date: item.date,
        hasLinkedIn: !!item.liTypefullyId,
        hasTwitter: !!item.xTypefullyId,
      })),
    })
  } catch (error) {
    console.error('Error getting sync status:', error)
    return NextResponse.json(
      { error: 'Failed to get sync status' },
      { status: 500 }
    )
  }
}
