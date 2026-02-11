/**
 * Timezone Utility Tests
 */

import {
  COMMON_TIMEZONES,
  getTimezoneOffset,
  getCurrentTimeInTimezone,
  isValidTimezone,
} from "@/lib/timezone"

describe("Timezone Utilities", () => {
  describe("COMMON_TIMEZONES", () => {
    it("should have expected common timezones", () => {
      expect(COMMON_TIMEZONES.length).toBeGreaterThan(10)

      // Check some common timezones exist
      const timezoneIds = COMMON_TIMEZONES.map((tz) => tz.value)
      expect(timezoneIds).toContain("America/New_York")
      expect(timezoneIds).toContain("America/Los_Angeles")
      expect(timezoneIds).toContain("Europe/London")
      expect(timezoneIds).toContain("Asia/Kolkata")
      expect(timezoneIds).toContain("Asia/Tokyo")
    })

    it("should have all required fields for each timezone", () => {
      COMMON_TIMEZONES.forEach((tz) => {
        expect(tz).toHaveProperty("value")
        expect(tz).toHaveProperty("label")
        expect(tz).toHaveProperty("offset")
        expect(tz.value).toBeTruthy()
        expect(tz.label).toBeTruthy()
        expect(tz.offset).toMatch(/^[+-]\d{2}:\d{2}$/)
      })
    })
  })

  describe("getTimezoneOffset", () => {
    it("should return correct offset for known timezones", () => {
      expect(getTimezoneOffset("America/New_York")).toBe("-05:00")
      expect(getTimezoneOffset("America/Los_Angeles")).toBe("-08:00")
      expect(getTimezoneOffset("Asia/Kolkata")).toBe("+05:30")
      expect(getTimezoneOffset("Europe/London")).toBe("+00:00")
    })

    it("should return UTC offset for unknown timezones", () => {
      // For truly unknown timezones, should fall back to UTC
      const offset = getTimezoneOffset("Invalid/Timezone")
      expect(offset).toBe("+00:00")
    })

    it("should handle valid but unlisted timezones", () => {
      // This is a valid timezone but might not be in COMMON_TIMEZONES
      const offset = getTimezoneOffset("America/Chicago")
      expect(offset).toMatch(/^[+-]\d{2}:\d{2}$/)
    })
  })

  describe("getCurrentTimeInTimezone", () => {
    it("should return a formatted time string", () => {
      const time = getCurrentTimeInTimezone("America/New_York")
      // Should match format like "10:30 AM" or "22:30"
      expect(time).toMatch(/\d{1,2}:\d{2}/)
    })

    it("should work with different timezones", () => {
      const nyTime = getCurrentTimeInTimezone("America/New_York")
      const tokyoTime = getCurrentTimeInTimezone("Asia/Tokyo")

      expect(nyTime).toBeTruthy()
      expect(tokyoTime).toBeTruthy()
    })

    it("should handle invalid timezone gracefully", () => {
      const time = getCurrentTimeInTimezone("Invalid/Timezone")
      // Should still return some time (falls back to local)
      expect(time).toMatch(/\d{1,2}:\d{2}/)
    })
  })

  describe("isValidTimezone", () => {
    it("should return true for valid timezones", () => {
      expect(isValidTimezone("America/New_York")).toBe(true)
      expect(isValidTimezone("Europe/London")).toBe(true)
      expect(isValidTimezone("Asia/Tokyo")).toBe(true)
      expect(isValidTimezone("UTC")).toBe(true)
    })

    it("should return false for invalid timezones", () => {
      expect(isValidTimezone("Invalid/Timezone")).toBe(false)
      expect(isValidTimezone("Not/Real")).toBe(false)
      expect(isValidTimezone("")).toBe(false)
    })

    it("should validate all COMMON_TIMEZONES entries", () => {
      COMMON_TIMEZONES.forEach((tz) => {
        expect(isValidTimezone(tz.value)).toBe(true)
      })
    })
  })
})
