# Content Pipeline Skill

Run the full AI content generation pipeline with multi-agent orchestration.

## Usage

```
/content-pipeline [persona] [--topics=N] [--platforms=linkedin,twitter]
```

## Arguments

- `persona`: Optional. One of `builder`, `thought-leader`, `career-professional`. Defaults to user's configured persona.
- `--topics=N`: Number of topics to generate (default: 7 for one week)
- `--platforms`: Target platforms, comma-separated (default: linkedin,twitter)

## When to Use

- Generate a week's worth of content
- Create content for specific themes/pillars
- Run the full 5-agent AI pipeline

## Agent Pipeline

This skill orchestrates 5 specialized AI agents:

```
┌─────────────────┐
│  1. Profile     │  Analyzes user profile & context
│     Agent       │  Output: PersonaContext
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  2. Voice       │  Determines tone & style
│     Agent       │  Output: VoiceSettings
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  3. Strategy    │  Plans content themes & topics
│     Agent       │  Output: TopicPlan[]
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  4. Creator     │  Generates LinkedIn & Twitter drafts
│     Agent       │  Output: ContentDraft[]
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  5. Optimizer   │  Scores & improves content
│     Agent       │  Output: OptimizedContent[]
└─────────────────┘
```

## Instructions for Claude

When `/content-pipeline` is invoked:

### Step 1: Load User Context

```typescript
// Fetch user profile and settings
const profile = await fetch('/api/profile').then(r => r.json())
const voice = await fetch('/api/voice').then(r => r.json())
const pillars = await fetch('/api/pillars').then(r => r.json())
const schedule = await fetch('/api/schedule').then(r => r.json())
```

### Step 2: Run Profile Agent

Analyze the user's:
- Profession and industry
- Target audience
- Content goals
- Unique value proposition

### Step 3: Run Voice Agent

Determine:
- Tone (professional, casual, friendly)
- Style preferences
- Words/phrases to avoid
- Platform-specific adaptations

### Step 4: Run Strategy Agent

Generate topic ideas based on:
- Active pillars/themes
- Weekly schedule rotation
- Trending topics in industry
- Content gaps analysis

### Step 5: Run Creator Agent

For each topic, generate:
- LinkedIn post (1500-2000 chars)
- Twitter/X post (280 chars)
- Hook/opening line
- Call-to-action

### Step 6: Run Optimizer Agent

Score each piece of content on:
- Engagement potential (1-10)
- Clarity (1-10)
- Brand alignment (1-10)
- Platform optimization (1-10)

Suggest improvements for scores below 7.

### Step 7: Save to Database

```typescript
// Save generated content to content_calendar
await fetch('/api/content', {
  method: 'POST',
  body: JSON.stringify({
    topics: generatedTopics,
    status: 'draft'
  })
})
```

## Output

Display summary:
- Number of topics generated
- Number of drafts created
- Average quality score
- Next steps (review drafts, schedule posts)

## Example

```
> /content-pipeline builder --topics=7

Running Content Pipeline for Builder persona...

Step 1/6: Loading profile context...
Step 2/6: Analyzing voice settings...
Step 3/6: Generating topic strategy...
Step 4/6: Creating content drafts...
Step 5/6: Optimizing content quality...
Step 6/6: Saving to database...

✅ Pipeline Complete!

Generated: 7 topics
Drafts: 14 (7 LinkedIn, 7 Twitter)
Avg Score: 8.2/10

Next: Review drafts at /content?status=draft
```
