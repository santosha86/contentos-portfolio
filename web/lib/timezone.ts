/**
 * Timezone Utilities
 *
 * Helper functions for timezone handling in the application.
 *
 * @see DELIVERY_TRACKER.csv P4B-05
 */

// Common timezones for selection
export const COMMON_TIMEZONES = [
  { value: "America/Los_Angeles", label: "Pacific Time (PT)", offset: "-08:00" },
  { value: "America/Denver", label: "Mountain Time (MT)", offset: "-07:00" },
  { value: "America/Chicago", label: "Central Time (CT)", offset: "-06:00" },
  { value: "America/New_York", label: "Eastern Time (ET)", offset: "-05:00" },
  { value: "Europe/London", label: "London (GMT/BST)", offset: "+00:00" },
  { value: "Europe/Paris", label: "Paris (CET/CEST)", offset: "+01:00" },
  { value: "Europe/Berlin", label: "Berlin (CET/CEST)", offset: "+01:00" },
  { value: "Asia/Dubai", label: "Dubai (GST)", offset: "+04:00" },
  { value: "Asia/Kolkata", label: "India (IST)", offset: "+05:30" },
  { value: "Asia/Singapore", label: "Singapore (SGT)", offset: "+08:00" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)", offset: "+09:00" },
  { value: "Australia/Sydney", label: "Sydney (AEDT/AEST)", offset: "+11:00" },
  { value: "Pacific/Auckland", label: "Auckland (NZDT/NZST)", offset: "+13:00" },
]

export interface TimezoneOption {
  value: string
  label: string
  offset: string
}

/**
 * Get timezone offset string for a timezone ID
 * Returns format like "+05:30" or "-08:00"
 */
export function getTimezoneOffset(timezoneId: string): string {
  const tz = COMMON_TIMEZONES.find((t) => t.value === timezoneId)
  if (tz) return tz.offset

  // For unknown timezones, try to calculate offset using Intl
  try {
    const now = new Date()
    const options: Intl.DateTimeFormatOptions = {
      timeZone: timezoneId,
      timeZoneName: "shortOffset",
    }
    const formatted = new Intl.DateTimeFormat("en-US", options).format(now)
    const match = formatted.match(/GMT([+-]\d{1,2}(?::\d{2})?)/)
    if (match) {
      const offset = match[1]
      // Normalize to +HH:MM format
      if (!offset.includes(":")) {
        const num = parseInt(offset, 10)
        const sign = num >= 0 ? "+" : "-"
        const abs = Math.abs(num)
        return `${sign}${abs.toString().padStart(2, "0")}:00`
      }
      // Ensure leading + or -
      if (!offset.startsWith("+") && !offset.startsWith("-")) {
        return `+${offset}`
      }
      return offset
    }
  } catch {
    // Fall back to UTC
  }

  return "+00:00"
}

/**
 * Get the current time in a specific timezone
 */
export function getCurrentTimeInTimezone(timezoneId: string): string {
  try {
    return new Date().toLocaleTimeString("en-US", {
      timeZone: timezoneId,
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch {
    return new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }
}

/**
 * Validate if a timezone ID is valid
 */
export function isValidTimezone(timezoneId: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: timezoneId })
    return true
  } catch {
    return false
  }
}
