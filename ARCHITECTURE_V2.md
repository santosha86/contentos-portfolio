# SM Automation V2 — Metadata-Driven Architecture

> **Version:** 2.1
> **Date:** January 11, 2026
> **Status:** Production Ready
> **Previous Version:** V1 was n8n-based (deprecated, files removed)

---

## 1. Overview

A metadata-driven **Python + Streamlit** automation system for LinkedIn & X content creation and publishing. All configuration lives in Google Sheets, enabling zero-code updates to content strategy.

### Technology Stack

| Component | Technology |
|-----------|------------|
| Backend | Python 3.12 |
| UI | Streamlit |
| Content Generation | Claude API (Anthropic) |
| Data Storage | Google Sheets API |
| Publishing | Typefully v2 API |
| Notifications | Telegram Bot API |
| Containerization | Docker + Docker Compose |

### Key Changes from V1

| Aspect | V1 (n8n) | V2 (Python) |
|--------|----------|-------------|
| Platform | n8n workflows | Python + Streamlit |
| Trigger | Daily cron (7AM) | Manual via Streamlit UI |
| Batch size | 1 day at a time | 7 days at once |
| Configuration | Hardcoded in JavaScript | Metadata in Google Sheets + .env |
| Notifications | Slack | Telegram |
| Topic selection | Form with Topic ID entry | Mark status in Sheets |
| Approval flow | 2-step manual | Sheets-based (ready → scheduled) |
| Interaction | n8n UI + Slack + Form | Streamlit + Sheets + Telegram |
| Deployment | n8n server | Docker containers |

---

## 2. Design Principles

1. **Sheets as Control Center** — All configuration and content lives in Google Sheets
2. **Streamlit Dashboard** — Visual UI for triggering workflows and monitoring status
3. **Telegram for Notifications** — Lightweight, mobile-first alerts on completion
4. **Metadata-Driven** — Change pillars, voice, templates in Sheets, not code
5. **Batch Processing** — Generate 7 days of content in one run
6. **Docker-Ready** — Containerized for easy deployment anywhere

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        STREAMLIT DASHBOARD (UI)                              │
│                     http://localhost:8501                                    │
└───────────────────────────────────┬─────────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼─────────────────────────────────────────┐
│                           GOOGLE SHEETS (Control Center)                     │
├─────────────────────────────────────────────────────────────────────────────┤
│  Config_Pillars    │  Config_Schedule   │  Config_Voice    │  Config_Angles │
│  Config_CTAs       │  Content_Calendar  │                  │                │
└───────────────────────────────────┬─────────────────────────────────────────┘
                                    │
         ┌──────────────┬───────────┼───────────┬──────────────┐
         ▼              ▼           ▼           ▼              ▼
  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐
  │ Workflow A │ │ Workflow B │ │ Workflow C │ │ Workflow D │
  │ Topic Gen  │ │ Content Gen│ │ LI Publish │ │ X Publish  │
  └─────┬──────┘ └─────┬──────┘ └─────┬──────┘ └─────┬──────┘
        │              │              │              │
        └──────────────┴──────┬───────┴──────────────┘
                              ▼
                     ┌──────────────┐
                     │   Claude AI  │
                     │  (Generate)  │
                     └──────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
     ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
     │  Telegram    │ │  Typefully   │ │    Docker    │
     │  (Notify)    │ │  v2 API      │ │  (Deploy)    │
     └──────────────┘ └──────────────┘ └──────────────┘
```

---

## 4. Workflow Design

### Workflow A: Topic Generator (`src/topic_generator.py`)

**Purpose:** Generate 21 topic ideas (3 per day × 7 days)

```
┌─────────────────────────────────────────────────────────────────────────┐
│  TRIGGER: Streamlit button "📝 Generate Topics"                         │
├─────────────────────────────────────────────────────────────────────────┤
│  1. Read Config_Schedule → Get pillar/angle for next 7 days             │
│  2. Read Config_Pillars → Get pillar descriptions                       │
│  3. Read Config_Angles → Get angle guidelines                           │
│  4. Read Config_Voice → Get persona & formatting rules                  │
│  5. Read Content_Calendar → Find last date with content                 │
│  6. For each of 7 days (skipping OFF days):                             │
│     a. Build dynamic Claude prompt from metadata                        │
│     b. Call Claude API → Generate 3 topics with hooks                   │
│     c. Append to Content_Calendar (status = "idea")                     │
│  7. Send Telegram summary: "📝 TOPIC GENERATION COMPLETE"               │
├─────────────────────────────────────────────────────────────────────────┤
│  OUTPUT: ~18-21 rows in Content_Calendar with status = "idea"           │
│  USER ACTION: Mark one topic per day as "selected" in Sheets            │
└─────────────────────────────────────────────────────────────────────────┘
```

### Workflow B: Content Generator (`src/content_generator.py`)

**Purpose:** Generate full LinkedIn + X drafts for selected topics

```
┌─────────────────────────────────────────────────────────────────────────┐
│  TRIGGER: Streamlit button "✍️ Generate Content"                        │
├─────────────────────────────────────────────────────────────────────────┤
│  1. Read Config_Voice → Get persona & formatting rules                  │
│  2. Query Content_Calendar WHERE status = "selected"                    │
│  3. For each selected topic:                                            │
│     a. Build dynamic Claude prompt with topic + pillar + voice          │
│     b. Call Claude API → Generate LinkedIn post (180-220 words)         │
│     c. Call Claude API → Generate X thread (5 tweets)                   │
│     d. Update Content_Calendar (status = "draft", drafts stored)        │
│  4. Send Telegram: "✍️ CONTENT GENERATION COMPLETE"                     │
├─────────────────────────────────────────────────────────────────────────┤
│  OUTPUT: LI_Draft + X_Draft populated, status = "draft"                 │
│  USER ACTION: Review drafts, mark as "ready" in Sheets                  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Workflow C: LinkedIn Publisher (`src/linkedin_publisher.py`)

**Purpose:** Schedule LinkedIn content via Typefully v2 API

```
┌─────────────────────────────────────────────────────────────────────────┐
│  TRIGGER: Streamlit button "📘 Publish LinkedIn"                        │
├─────────────────────────────────────────────────────────────────────────┤
│  1. Query Content_Calendar WHERE status = "ready" AND LI_Draft exists   │
│  2. For each ready post:                                                │
│     a. Call Typefully v2 API → Create LinkedIn draft                    │
│     b. Update Content_Calendar:                                         │
│        - status = "scheduled"                                           │
│        - LI_Typefully_ID = response draft ID                            │
│  3. Send Telegram: "📘 LINKEDIN PUBLISHING COMPLETE"                    │
├─────────────────────────────────────────────────────────────────────────┤
│  OUTPUT: Drafts created in Typefully, IDs stored in Sheets              │
│  NOTE: Schedule publish time in Typefully UI                            │
└─────────────────────────────────────────────────────────────────────────┘
```

### Workflow D: Twitter/X Publisher (`src/twitter_publisher.py`)

**Purpose:** Schedule Twitter/X threads via Typefully v2 API

```
┌─────────────────────────────────────────────────────────────────────────┐
│  TRIGGER: Streamlit button "🐦 Publish Twitter"                         │
├─────────────────────────────────────────────────────────────────────────┤
│  1. Query Content_Calendar WHERE status = "ready" AND X_Draft exists    │
│  2. For each ready post:                                                │
│     a. Parse X_Draft (split by --- for threads)                         │
│     b. Call Typefully v2 API → Create X thread/post                     │
│     c. Update Content_Calendar:                                         │
│        - status = "scheduled"                                           │
│        - X_Typefully_ID = response draft ID                             │
│  3. Send Telegram: "🐦 TWITTER PUBLISHING COMPLETE"                     │
├─────────────────────────────────────────────────────────────────────────┤
│  OUTPUT: Threads created in Typefully, IDs stored in Sheets             │
│  NOTE: Schedule publish time in Typefully UI                            │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Google Sheets Schema

### Sheet: `Content_Calendar` (Main Data)

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| ID | String | Unique identifier | `2026-01-15-P1-1` |
| Date | Date | Target publish date | `2026-01-15` |
| Weekday | String | Day of week | `WED` |
| Pillar_ID | String | Reference to Config_Pillars | `P1` |
| Angle_ID | String | Reference to Config_Angles | `deep_dive` |
| Topic | String | Generated topic title | Full topic text |
| Hook | String | Opening line / hook | First line of post |
| Why_This_Works | String | Reasoning for topic | Engagement rationale |
| LI_Draft | String | Full LinkedIn post | 180-220 words |
| X_Draft | String | X thread or single post | Formatted thread |
| X_Content_Type | String | Type of X content | `thread` / `single` |
| Status | String | Current status | See Status Flow below |
| Image_Prompt | String | AI image generation prompt | Description or "none" |
| CTA | String | Call to action used | Selected CTA |
| Typefully_LI_ID | String | Typefully queue ID (LinkedIn) | From API response |
| Typefully_X_ID | String | Typefully queue ID (X) | From API response |
| LI_URL | URL | Published LinkedIn URL | After publishing |
| X_URL | URL | Published X URL | After publishing |
| LI_Impressions | Number | Analytics - impressions | From analytics |
| LI_Engagement | Number | Analytics - engagement | Likes+comments+saves |
| Created_At | DateTime | Row creation timestamp | ISO format |
| Updated_At | DateTime | Last update timestamp | ISO format |

**Status Flow:**
```
idea → selected → draft → ready → scheduled → published
  ↓        ↓         ↓
(ignored) (ignored) (edit in Sheets, then mark ready)
```

### Sheet: `Config_Pillars` (Metadata)

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| Pillar_ID | String | Unique identifier | `P1` |
| Name | String | Short name | `AI/ML Architecture` |
| Description | String | Full description for Claude | System design patterns for ML |
| Example_Topics | String | Sample topics | Model serving, Feature stores |
| Hashtags | String | Hashtags for posts | `#AI #MLOps #Architecture` |

### Sheet: `Config_Schedule` (Metadata)

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| Day | String | Day of week (3-letter) | `SUN`, `MON`, `TUE` |
| Pillar_ID | String | Reference to Config_Pillars | `P1` or `OFF` |
| Angle_ID | String | Reference to Config_Angles | `deep_dive` or `OFF` |

> **Note:** Set Pillar_ID and Angle_ID to `OFF` to skip content generation for that day.

### Sheet: `Config_Voice` (Metadata)

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| Key | String | Configuration key | `profile` |
| Value | String | Configuration value | Full description text |

**Recommended Keys:**
- `profile` — Who you are (background, experience)
- `audience` — Who you write for (target readers)
- `style` — Tone and voice style

### Sheet: `Config_Angles` (Metadata)

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| Angle_ID | String | Unique identifier | `deep_dive` |
| Name | String | Display name | `Deep Dive` |
| Description | String | What this angle is | Technical analysis |
| Guidelines | String | How to write in this angle | Specific instructions |

### Sheet: `Config_CTAs` (Metadata)

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| CTA_ID | String | Unique identifier | `engage` |
| CTA_Text | String | The actual CTA | `What's your experience?` |
| Use_For | String | When to use | `General engagement` |
| Platform | String | Which platform | `Both` / `LinkedIn` / `X` |

---

## 6. Status Definitions

| Status | Meaning | Set By | Next Action |
|--------|---------|--------|-------------|
| `idea` | Topic generated, awaiting review | Workflow A | User marks `selected` in Sheets |
| `selected` | User picked this topic | User (Sheets) | Run Workflow B |
| `draft` | Full content generated | Workflow B | User reviews, marks `ready` |
| `ready` | User approved content | User (Sheets) | Run Workflow C or D |
| `scheduled` | Queued in Typefully | Workflow C/D | Schedule time in Typefully UI |
| `published` | Live on LinkedIn/X | Manual update | Done |

---

## 7. User Interaction Flow

### Weekly Workflow (Total: ~15 minutes)

```
Monday (or any day):
┌────────────────────────────────────────────────────────────┐
│ Step 1: Open Streamlit Dashboard                           │
│ - Run: streamlit run app/streamlit_app.py                  │
│ - Open: http://localhost:8501                              │
└────────────────────────────────────────────────────────────┘
                         ↓
┌────────────────────────────────────────────────────────────┐
│ Step 2: Generate Topics (Workflow A)                       │
│ - Click "📝 Generate Topics" in sidebar                    │
│ - Wait ~2-3 minutes for topics to generate                 │
│ - Receive Telegram: "📝 TOPIC GENERATION COMPLETE"         │
└────────────────────────────────────────────────────────────┘
                         ↓ (~5 min)
┌────────────────────────────────────────────────────────────┐
│ Step 3: Review Topics in Google Sheets                     │
│ - Open Content_Calendar                                    │
│ - For each day, change ONE topic status: idea → selected   │
│ - Leave others as "idea" (ignored)                         │
└────────────────────────────────────────────────────────────┘
                         ↓
┌────────────────────────────────────────────────────────────┐
│ Step 4: Generate Content (Workflow B)                      │
│ - Click "✍️ Generate Content" in sidebar                   │
│ - Wait ~3-5 minutes for drafts to generate                 │
│ - Receive Telegram: "✍️ CONTENT GENERATION COMPLETE"       │
└────────────────────────────────────────────────────────────┘
                         ↓ (~7 min)
┌────────────────────────────────────────────────────────────┐
│ Step 5: Review Drafts in Google Sheets                     │
│ - Read LI_Draft and X_Draft columns                        │
│ - Edit drafts directly in Sheets if needed                 │
│ - Change status: draft → ready                             │
└────────────────────────────────────────────────────────────┘
                         ↓
┌────────────────────────────────────────────────────────────┐
│ Step 6: Publish to Typefully (Workflows C & D)             │
│ - Click "📘 Publish LinkedIn" for LinkedIn posts           │
│ - Click "🐦 Publish Twitter" for X threads                 │
│ - Receive Telegram notifications on completion             │
│ - Open Typefully to schedule publish times                 │
└────────────────────────────────────────────────────────────┘
```

---

## 8. API & Credentials

### Required APIs

| Service | Purpose | Auth Type |
|---------|---------|-----------|
| Claude (Anthropic) | Content generation | API Key (`x-api-key` header) |
| Google Sheets | Data storage & config | Service Account (JSON key) |
| Telegram | Notifications | Bot Token |
| Typefully | Publishing & scheduling | Bearer Token (v2 API) |

### Environment Variables (`.env` file)

```bash
# Google Sheets
GOOGLE_CREDENTIALS_FILE=credentials.json
GOOGLE_SHEET_ID=your_sheet_id_here

# Claude API
CLAUDE_API_KEY=sk-ant-api03-...
CLAUDE_MODEL=claude-sonnet-4-20250514

# Telegram
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id

# Typefully (v2 API)
TYPEFULLY_API_KEY=your_api_key

# App Settings
LOG_LEVEL=INFO
TIMEZONE=Asia/Kolkata
```

### Google Service Account Setup

1. Create project in Google Cloud Console
2. Enable Google Sheets API
3. Create Service Account → Download JSON key
4. Save as `credentials.json` in project root
5. Share Google Sheet with service account email

---

## 9. File Structure

```
sm_automation/
├── .env                            # Environment variables (API keys)
├── credentials.json                # Google Service Account key
├── requirements.txt                # Python dependencies
├── Dockerfile                      # Container build file
├── docker-compose.yml              # Container orchestration
├── ARCHITECTURE_V2.md              # This document (main spec)
├── README_PYTHON.md                # Python setup guide
│
├── app/
│   └── streamlit_app.py            # Streamlit dashboard UI
│
├── src/
│   ├── __init__.py
│   ├── main.py                     # CLI entry point (run workflows from terminal)
│   ├── config.py                   # Configuration management
│   ├── sheets_client.py            # Google Sheets API client
│   ├── claude_client.py            # Anthropic Claude API client
│   ├── telegram_notifier.py        # Telegram Bot notifications
│   ├── typefully_client.py         # Typefully v2 API client
│   ├── topic_generator.py          # Workflow A: Topic Generation
│   ├── content_generator.py        # Workflow B: Content Generation
│   ├── linkedin_publisher.py       # Workflow C: LinkedIn Publishing
│   └── twitter_publisher.py        # Workflow D: Twitter Publishing
│
├── cron/
│   └── scheduler.py                # Optional cron-based scheduling
│
├── logs/                           # Application logs
│
└── data/                           # Legacy templates (reference)
    └── template_*.csv
```

---

## 10. Running the Application

### Local Development
```bash
# Install dependencies
pip install -r requirements.txt

# Run Streamlit dashboard
streamlit run app/streamlit_app.py
```

### CLI Usage (Alternative to Streamlit)
```bash
# Run all workflows in sequence
python -m src.main

# Run individual workflows
python -m src.main topics           # Workflow A: Generate topics
python -m src.main content          # Workflow B: Generate content
python -m src.main publish-linkedin # Workflow C: Publish to LinkedIn
python -m src.main publish-twitter  # Workflow D: Publish to Twitter
python -m src.main publish          # Run both publishers
```

### Docker Deployment
```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f
```

### Server Deployment (VPS/Cloud)
- Deploy Docker containers to any VPS (DigitalOcean, AWS, etc.)
- Use reverse proxy (Nginx/Caddy) for HTTPS
- Configure environment variables via Docker secrets

---

## 11. Future Enhancements

1. **Telegram Commands** — `/generate`, `/publish` commands via bot
2. **Cron Scheduling** — Auto-trigger workflows on schedule
3. **Analytics Pipeline** — Weekly performance analysis
4. **Multi-Account** — Support multiple social media accounts
5. **Typefully Upgrade** — Paid plan for unlimited drafts

---

## 12. Changelog

| Version | Date | Changes |
|---------|------|---------|
| 2.1 | 2026-01-11 | **Python rewrite**: Migrated from n8n to Python + Streamlit. Added Docker support. Split publisher into Workflow C (LinkedIn) and D (Twitter). Updated to Typefully v2 API. |
| 2.0 | 2026-01-10 | Complete redesign: metadata-driven, weekly batch, Telegram |
| 1.1 | 2026-01-10 | Added Typefully integration |
| 1.0 | 2026-01-09 | Initial PRD with daily cron approach |

---

## 13. Quick Start

```bash
# 1. Clone and setup
cd sm_automation
pip install -r requirements.txt

# 2. Configure
cp .env.example .env
# Edit .env with your API keys

# 3. Add credentials.json (Google Service Account)

# 4. Share Google Sheet with service account email

# 5. Run
streamlit run app/streamlit_app.py
```

---

## 14. Known Limitations

1. **Typefully Free Tier** — Limited to 5 drafts. Upgrade required for production use.
2. **Manual Scheduling** — Posts are created as drafts; schedule time must be set in Typefully UI.
3. **No Analytics** — Post performance tracking not yet implemented.
4. **Single Account** — Currently supports one social set per Typefully account.
