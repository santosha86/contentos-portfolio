/**
 * ContentScorePreview Component Tests
 */

import React from "react"
import { render, screen } from "@testing-library/react"
import { ContentScorePreview, ContentScoreInline } from "@/components/content-score-preview"

// Mock the algorithm checker
jest.mock("@/lib/agents/algorithm-checker", () => ({
  checkAlgorithmCompliance: jest.fn((content: string, platform: string) => ({
    platform,
    overallScore: 78,
    category: "good",
    checks: [],
    passedCount: 5,
    totalCount: 7,
    criticalIssues: ["Hook could be stronger"],
    suggestions: ["Add more hashtags"],
    hookScore: 70,
    structureScore: 80,
    engagementScore: 75,
  })),
  getQuickScore: jest.fn(() => 78),
}))

// Get the mocked module
const mockAlgorithmChecker = jest.requireMock("@/lib/agents/algorithm-checker")

describe("ContentScorePreview", () => {
  const sampleContent = "This is a sample post about building in public. Here are my learnings from the past week. What do you think?"

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("renders score for valid content", () => {
    render(<ContentScorePreview content={sampleContent} platform="linkedin" />)

    expect(screen.getByText("78")).toBeInTheDocument()
    expect(screen.getByText("good")).toBeInTheDocument()
    expect(screen.getByText("Algorithm Score")).toBeInTheDocument()
  })

  it("shows sub-scores", () => {
    render(<ContentScorePreview content={sampleContent} platform="linkedin" />)

    expect(screen.getByText("70")).toBeInTheDocument() // Hook score
    expect(screen.getByText("80")).toBeInTheDocument() // Structure score
    expect(screen.getByText("75")).toBeInTheDocument() // Engagement score
    expect(screen.getByText("Hook")).toBeInTheDocument()
    expect(screen.getByText("Structure")).toBeInTheDocument()
    expect(screen.getByText("Engagement")).toBeInTheDocument()
  })

  it("shows critical issues", () => {
    render(<ContentScorePreview content={sampleContent} platform="linkedin" />)

    expect(screen.getByText("Issues to Fix")).toBeInTheDocument()
    expect(screen.getByText("Hook could be stronger")).toBeInTheDocument()
  })

  it("shows suggestions", () => {
    render(<ContentScorePreview content={sampleContent} platform="linkedin" />)

    expect(screen.getByText("Suggestions")).toBeInTheDocument()
    expect(screen.getByText("Add more hashtags")).toBeInTheDocument()
  })

  it("shows pass/total count", () => {
    render(<ContentScorePreview content={sampleContent} platform="linkedin" />)

    expect(screen.getByText("5/7 checks passed")).toBeInTheDocument()
  })

  it("renders compact mode correctly", () => {
    render(<ContentScorePreview content={sampleContent} platform="linkedin" compact />)

    expect(screen.getByText("78")).toBeInTheDocument()
    expect(screen.getByText("good")).toBeInTheDocument()
    // Should not show details in compact mode
    expect(screen.queryByText("Algorithm Score")).not.toBeInTheDocument()
  })

  it("hides details when showDetails is false", () => {
    render(<ContentScorePreview content={sampleContent} platform="linkedin" showDetails={false} />)

    // Should show the main score (78) and the sub-score that happens to be 78 too
    const scores = screen.getAllByText("78")
    expect(scores.length).toBeGreaterThan(0)
    expect(screen.queryByText("Issues to Fix")).not.toBeInTheDocument()
    expect(screen.queryByText("Suggestions")).not.toBeInTheDocument()
  })

  it("returns null for short content in compact mode", () => {
    const { container } = render(<ContentScorePreview content="Short" platform="linkedin" compact />)
    expect(container.firstChild).toBeNull()
  })

  it("shows placeholder for short content in normal mode", () => {
    render(<ContentScorePreview content="Short" platform="linkedin" />)
    expect(screen.getByText(/Type more content to see score/)).toBeInTheDocument()
  })
})

describe("ContentScoreInline", () => {
  const sampleContent = "This is a sample post about building in public."

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("renders inline score", () => {
    render(<ContentScoreInline content={sampleContent} platform="linkedin" />)

    expect(screen.getByText("78%")).toBeInTheDocument()
  })

  it("returns null for short content", () => {
    const { container } = render(<ContentScoreInline content="Hi" platform="linkedin" />)
    expect(container.firstChild).toBeNull()
  })

  it("shows colored indicator dot", () => {
    const { container } = render(<ContentScoreInline content={sampleContent} platform="linkedin" />)

    const dot = container.querySelector(".rounded-full")
    expect(dot).toBeInTheDocument()
  })
})

describe("Platform-specific scoring", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("calls checkAlgorithmCompliance with linkedin platform", () => {
    const longContent = "This is a sample post about building in public. Here are my learnings from the past week. What do you think about this approach?"
    render(<ContentScorePreview content={longContent} platform="linkedin" />)

    expect(mockAlgorithmChecker.checkAlgorithmCompliance).toHaveBeenCalledWith(
      longContent,
      "linkedin"
    )
  })

  it("calls checkAlgorithmCompliance with twitter platform", () => {
    const longContent = "This is a sample post about building in public. Here are my learnings from the past week. What do you think about this approach?"
    render(<ContentScorePreview content={longContent} platform="twitter" />)

    expect(mockAlgorithmChecker.checkAlgorithmCompliance).toHaveBeenCalledWith(
      longContent,
      "twitter"
    )
  })
})
