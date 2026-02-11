/**
 * Onboarding Flow - Types, Constants, and Helpers
 *
 * Defines the 7-step onboarding wizard configuration:
 * 1. Profile - Basic user info
 * 2. Persona - Choose content creator type
 * 3. Themes - Select content pillars
 * 4. Context - Answer persona-specific questions
 * 5. Schedule - Configure posting schedule (optional)
 * 6. Voice - Set tone/style preferences (optional)
 * 7. Complete - Success and redirect
 */

// Onboarding step identifiers (matches URL paths)
export type OnboardingStep =
  | "profile"
  | "persona"
  | "themes"
  | "context"
  | "schedule"
  | "voice"
  | "complete"

// Step configuration with metadata
export interface StepConfig {
  id: OnboardingStep
  title: string
  description: string
  path: string
  optional: boolean
  order: number
}

export const ONBOARDING_STEPS: StepConfig[] = [
  {
    id: "profile",
    title: "Your Profile",
    description: "Tell us about yourself",
    path: "/onboarding/profile",
    optional: false,
    order: 1,
  },
  {
    id: "persona",
    title: "Choose Persona",
    description: "How do you want to show up?",
    path: "/onboarding/persona",
    optional: false,
    order: 2,
  },
  {
    id: "themes",
    title: "Content Themes",
    description: "What will you talk about?",
    path: "/onboarding/themes",
    optional: false,
    order: 3,
  },
  {
    id: "context",
    title: "Your Context",
    description: "Help us understand your expertise",
    path: "/onboarding/context",
    optional: false,
    order: 4,
  },
  {
    id: "schedule",
    title: "Posting Schedule",
    description: "When do you want to post?",
    path: "/onboarding/schedule",
    optional: true,
    order: 5,
  },
  {
    id: "voice",
    title: "Your Voice",
    description: "How should your content sound?",
    path: "/onboarding/voice",
    optional: true,
    order: 6,
  },
  {
    id: "complete",
    title: "All Done!",
    description: "You're ready to create content",
    path: "/onboarding/complete",
    optional: false,
    order: 7,
  },
]

// Persona type identifiers
export type PersonaType = "thought-leader" | "builder" | "career-professional" | "personal-brand"

// Persona definition with metadata and suggestions
export interface PersonaDefinition {
  id: PersonaType
  name: string
  tagline: string
  description: string
  icon: string // lucide-react icon name
  suggestedThemes: string[] // theme template IDs
  contextQuestions: string[] // questions to ask for this persona
}

export const PERSONAS: PersonaDefinition[] = [
  {
    id: "thought-leader",
    name: "Thought Leader",
    tagline: "Industry expert sharing knowledge",
    description:
      "You have deep expertise in your field and want to establish authority by sharing insights, trends, and opinions.",
    icon: "Lightbulb",
    suggestedThemes: ["industry-insights", "trends", "thought-leadership", "how-to"],
    contextQuestions: [
      "What specific area of expertise do you want to be known for?",
      "What unique perspective or contrarian view do you hold in your industry?",
      "What common mistakes do you see people make in your field?",
    ],
  },
  {
    id: "builder",
    name: "Builder",
    tagline: "Building in public, sharing the journey",
    description:
      "You're building a product or company and want to share your journey, learnings, and behind-the-scenes.",
    icon: "Hammer",
    suggestedThemes: ["build-in-public", "product-updates", "founder-journey", "lessons-learned"],
    contextQuestions: [
      "What are you building and what problem does it solve?",
      "Who is your ideal customer or user?",
      "What's the most surprising thing you've learned while building this?",
    ],
  },
  {
    id: "career-professional",
    name: "Career Professional",
    tagline: "Growing your career and network",
    description:
      "You want to grow your professional brand, find new opportunities, and connect with peers in your industry.",
    icon: "Briefcase",
    suggestedThemes: ["career-advice", "industry-news", "personal-stories", "networking"],
    contextQuestions: [
      "What role or industry are you targeting for your next move?",
      "What unique skills or experiences set you apart from others?",
      "What career lessons would you share with your younger self?",
    ],
  },
  {
    id: "personal-brand",
    name: "Personal Brand Builder",
    tagline: "Build your reputation and share expertise",
    description:
      "You want to be known in your field, attract opportunities (jobs, clients, speaking), and share your unique expertise with your audience.",
    icon: "Star",
    suggestedThemes: ["industry-insights", "personal-stories", "how-to", "thought-leadership"],
    contextQuestions: [
      "What do you want to be known for in your industry?",
      "What unique expertise or perspective do you bring?",
      "What topics could you talk about for hours without preparation?",
    ],
  },
]

// Theme-specific context question
export interface ThemeContextQuestion {
  question: string
  placeholder: string
  field: string // for mapping to context storage
}

// Theme template for selection during onboarding
export interface ThemeTemplate {
  id: string
  name: string
  description: string
  suggestedFor: PersonaType[]
  exampleTopics: string
  hashtags: string
  contextQuestions?: ThemeContextQuestion[] // theme-specific questions
}

export const THEME_TEMPLATES: ThemeTemplate[] = [
  {
    id: "industry-insights",
    name: "Industry Insights",
    description: "Deep dives into industry trends and analysis",
    suggestedFor: ["thought-leader", "career-professional", "personal-brand"],
    exampleTopics: "Market trends, Industry analysis, Future predictions",
    hashtags: "#industry #trends #insights",
    contextQuestions: [
      { question: "What specific area of your industry do you focus on?", placeholder: "e.g., AI in healthcare, SaaS pricing, fintech regulations", field: "industry_focus" },
      { question: "What key trends are you tracking?", placeholder: "e.g., AI agents, no-code tools, remote work", field: "trends_tracking" },
      { question: "Who are the thought leaders you admire?", placeholder: "e.g., Naval, Paul Graham, specific industry experts", field: "admired_experts" },
    ],
  },
  {
    id: "how-to",
    name: "How-To Guides",
    description: "Step-by-step tutorials and practical guides",
    suggestedFor: ["thought-leader", "builder"],
    exampleTopics: "Tutorials, Best practices, Tips and tricks",
    hashtags: "#howto #tutorial #tips",
    contextQuestions: [
      { question: "What tools or technologies do you commonly teach?", placeholder: "e.g., React, Python, Figma, specific frameworks", field: "teaching_tools" },
      { question: "Who is your typical learner?", placeholder: "e.g., beginners, mid-level developers, designers", field: "target_learners" },
    ],
  },
  {
    id: "personal-stories",
    name: "Personal Stories",
    description: "Your experiences, failures, and lessons learned",
    suggestedFor: ["career-professional", "builder"],
    exampleTopics: "Career journey, Lessons learned, Personal growth",
    hashtags: "#mystory #lessons #growth",
    contextQuestions: [
      { question: "What pivotal moments shaped your career?", placeholder: "e.g., first job, career pivot, key project", field: "pivotal_moments" },
      { question: "What challenges have you overcome?", placeholder: "e.g., imposter syndrome, layoff, failure", field: "challenges_overcome" },
    ],
  },
  {
    id: "build-in-public",
    name: "Build in Public",
    description: "Share your building journey transparently",
    suggestedFor: ["builder"],
    exampleTopics: "Weekly updates, Metrics, Challenges faced",
    hashtags: "#buildinpublic #indie #startup",
    contextQuestions: [
      { question: "What are you building?", placeholder: "e.g., ContentOS - an AI content automation tool", field: "product_name" },
      { question: "What stage is your product at?", placeholder: "e.g., idea, MVP, launched, scaling", field: "product_stage" },
      { question: "What key metrics do you track?", placeholder: "e.g., MRR, users, DAU, churn rate", field: "key_metrics" },
      { question: "What tech stack are you using?", placeholder: "e.g., Next.js, Python, Claude API", field: "tech_stack" },
    ],
  },
  {
    id: "founder-journey",
    name: "Founder Journey",
    description: "The ups and downs of entrepreneurship",
    suggestedFor: ["builder"],
    exampleTopics: "Startup life, Founder lessons, Team building",
    hashtags: "#founder #entrepreneur #startuplife",
    contextQuestions: [
      { question: "How long have you been building this?", placeholder: "e.g., 6 months, 2 years", field: "building_duration" },
      { question: "Are you solo or have co-founders/team?", placeholder: "e.g., solo founder, 2 co-founders, team of 5", field: "team_structure" },
      { question: "What's your funding situation?", placeholder: "e.g., bootstrapped, raised seed, revenue funded", field: "funding_status" },
    ],
  },
  {
    id: "career-advice",
    name: "Career Advice",
    description: "Tips for professional growth and success",
    suggestedFor: ["career-professional", "thought-leader"],
    exampleTopics: "Career tips, Job search, Skill development",
    hashtags: "#career #jobsearch #professionalgrowth",
    contextQuestions: [
      { question: "What career transitions have you made?", placeholder: "e.g., developer → tech lead → founder", field: "career_transitions" },
      { question: "What key skills have helped your career?", placeholder: "e.g., communication, coding, leadership", field: "key_skills" },
      { question: "What mistakes should others avoid?", placeholder: "e.g., not negotiating salary, staying too long", field: "career_mistakes" },
    ],
  },
  {
    id: "product-updates",
    name: "Product Updates",
    description: "Share what you're shipping and launching",
    suggestedFor: ["builder"],
    exampleTopics: "Feature launches, Product improvements, Roadmap",
    hashtags: "#product #launch #shipping",
    contextQuestions: [
      { question: "What features are you most proud of?", placeholder: "e.g., AI generation, calendar view, integrations", field: "proud_features" },
      { question: "What's on your roadmap?", placeholder: "e.g., mobile app, team features, analytics", field: "roadmap_items" },
    ],
  },
  {
    id: "thought-leadership",
    name: "Thought Leadership",
    description: "Bold opinions and unique perspectives",
    suggestedFor: ["thought-leader"],
    exampleTopics: "Hot takes, Predictions, Industry opinions",
    hashtags: "#thoughtleadership #opinion #perspective",
    contextQuestions: [
      { question: "What contrarian views do you hold?", placeholder: "e.g., AI won't replace developers, remote work is overhyped", field: "contrarian_views" },
      { question: "What predictions would you make for your industry?", placeholder: "e.g., all code will be AI-generated by 2030", field: "industry_predictions" },
    ],
  },
  {
    id: "trends",
    name: "Trends & News",
    description: "Commentary on current events and news",
    suggestedFor: ["thought-leader", "career-professional"],
    exampleTopics: "News analysis, Trend commentary, What's next",
    hashtags: "#news #trends #analysis",
    contextQuestions: [
      { question: "What news sources do you follow?", placeholder: "e.g., Hacker News, TechCrunch, specific newsletters", field: "news_sources" },
      { question: "What topics do you comment on most?", placeholder: "e.g., AI announcements, startup funding, tech layoffs", field: "commentary_topics" },
    ],
  },
  {
    id: "networking",
    name: "Networking",
    description: "Community building and connections",
    suggestedFor: ["career-professional"],
    exampleTopics: "Community tips, Networking strategies, Relationship building",
    hashtags: "#networking #community #connections",
    contextQuestions: [
      { question: "What communities are you part of?", placeholder: "e.g., Indie Hackers, specific Slack groups, meetups", field: "communities" },
      { question: "What networking strategies work for you?", placeholder: "e.g., DMs, coffee chats, events", field: "networking_strategies" },
    ],
  },
  {
    id: "lessons-learned",
    name: "Lessons Learned",
    description: "Mistakes, failures, and what you learned",
    suggestedFor: ["builder", "career-professional"],
    exampleTopics: "Failures, Mistakes to avoid, Retrospectives",
    hashtags: "#lessons #failure #learning",
    contextQuestions: [
      { question: "What's your biggest professional failure?", placeholder: "e.g., failed startup, project that flopped", field: "biggest_failure" },
      { question: "What would you do differently?", placeholder: "e.g., validate earlier, hire slower", field: "do_differently" },
    ],
  },
  {
    id: "industry-news",
    name: "Industry News",
    description: "Keep your audience informed about your industry",
    suggestedFor: ["thought-leader", "career-professional"],
    exampleTopics: "Breaking news, Industry updates, Market changes",
    hashtags: "#industrynews #updates #market",
    contextQuestions: [
      { question: "What segment of industry news do you cover?", placeholder: "e.g., AI/ML news, startup ecosystem, enterprise tech", field: "news_segment" },
      { question: "What's your unique angle on news?", placeholder: "e.g., practical implications, skeptical view", field: "news_angle" },
    ],
  },
]

// Profile data collected during onboarding
export interface OnboardingProfileData {
  profession: string
  industry: string
  experienceYears: number | null
  goals: string
  targetAudience: string
  companyName?: string
  productName?: string
  productDescription?: string
}

// Context answers stored per user
export interface ThemeContextAnswer {
  userId: string
  question: string
  answer: string
  createdAt: string
  updatedAt: string
}

// Voice configuration options
export interface VoiceConfig {
  tone: string
  style: string
  vocabulary: string
  avoid: string
  examples?: string
}

// Default voice configurations by persona
export const DEFAULT_VOICE_BY_PERSONA: Record<PersonaType, Partial<VoiceConfig>> = {
  "thought-leader": {
    tone: "authoritative",
    style: "analytical",
    vocabulary: "Use industry terminology, be precise",
  },
  builder: {
    tone: "casual",
    style: "conversational",
    vocabulary: "Use simple language, be relatable",
  },
  "career-professional": {
    tone: "professional",
    style: "friendly",
    vocabulary: "Balance formal and approachable language",
  },
  "personal-brand": {
    tone: "professional",
    style: "storytelling",
    vocabulary: "Authentic, share experiences, minimal jargon",
  },
}

// Voice tone options
export const VOICE_TONES = [
  { id: "professional", label: "Professional", description: "Formal and polished" },
  { id: "casual", label: "Casual", description: "Relaxed and conversational" },
  { id: "friendly", label: "Friendly", description: "Warm and approachable" },
  { id: "authoritative", label: "Authoritative", description: "Expert and confident" },
  { id: "inspirational", label: "Inspirational", description: "Motivating and uplifting" },
  { id: "humorous", label: "Humorous", description: "Light and entertaining" },
]

// Voice style options
export const VOICE_STYLES = [
  { id: "analytical", label: "Analytical", description: "Data-driven and logical" },
  { id: "storytelling", label: "Storytelling", description: "Narrative and engaging" },
  { id: "conversational", label: "Conversational", description: "Like talking to a friend" },
  { id: "educational", label: "Educational", description: "Teaching and informative" },
  { id: "provocative", label: "Provocative", description: "Challenging and bold" },
]

// Helper Functions

/**
 * Get the next step in the onboarding flow
 */
export function getNextStep(current: OnboardingStep): OnboardingStep | null {
  const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.id === current)
  if (currentIndex === -1 || currentIndex === ONBOARDING_STEPS.length - 1) {
    return null
  }
  return ONBOARDING_STEPS[currentIndex + 1].id
}

/**
 * Get the previous step in the onboarding flow
 */
export function getPreviousStep(current: OnboardingStep): OnboardingStep | null {
  const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.id === current)
  if (currentIndex <= 0) {
    return null
  }
  return ONBOARDING_STEPS[currentIndex - 1].id
}

/**
 * Get the step number (1-indexed) for display
 */
export function getStepNumber(step: OnboardingStep): number {
  const index = ONBOARDING_STEPS.findIndex((s) => s.id === step)
  return index === -1 ? 0 : index + 1
}

/**
 * Check if a step is optional (can be skipped)
 */
export function isStepOptional(step: OnboardingStep): boolean {
  return ONBOARDING_STEPS.find((s) => s.id === step)?.optional ?? false
}

/**
 * Get step configuration by ID
 */
export function getStepConfig(step: OnboardingStep): StepConfig | undefined {
  return ONBOARDING_STEPS.find((s) => s.id === step)
}

/**
 * Get persona definition by ID
 */
export function getPersona(personaId: PersonaType): PersonaDefinition | undefined {
  return PERSONAS.find((p) => p.id === personaId)
}

/**
 * Get suggested themes for a persona
 */
export function getSuggestedThemes(personaId: PersonaType): ThemeTemplate[] {
  return THEME_TEMPLATES.filter((t) => t.suggestedFor.includes(personaId))
}

/**
 * Get all themes (for display with suggestions highlighted)
 */
export function getAllThemes(): ThemeTemplate[] {
  return THEME_TEMPLATES
}

/**
 * Get context questions for a persona
 */
export function getContextQuestions(personaId: PersonaType): string[] {
  const persona = getPersona(personaId)
  return persona?.contextQuestions ?? []
}

/**
 * Get theme-specific context questions
 */
export function getThemeContextQuestions(themeId: string): ThemeContextQuestion[] {
  const theme = THEME_TEMPLATES.find((t) => t.id === themeId)
  return theme?.contextQuestions ?? []
}

/**
 * Get theme template by ID
 */
export function getThemeTemplate(themeId: string): ThemeTemplate | undefined {
  return THEME_TEMPLATES.find((t) => t.id === themeId)
}

/**
 * Check if step is before another step
 */
export function isStepBefore(step: OnboardingStep, target: OnboardingStep): boolean {
  const stepNum = getStepNumber(step)
  const targetNum = getStepNumber(target)
  return stepNum < targetNum
}

/**
 * Validate that all required steps before current are complete
 */
export function validateStepAccess(
  currentStep: OnboardingStep,
  userStep: OnboardingStep
): boolean {
  const currentNum = getStepNumber(currentStep)
  const userNum = getStepNumber(userStep)
  // User can access their current step or any previous step
  return currentNum <= userNum
}
