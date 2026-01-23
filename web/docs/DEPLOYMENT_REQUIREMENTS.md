# ContentOS - Deployment Requirements

**Version:** 1.0
**Last Updated:** January 2026

---

## 1. System Requirements

### 1.1 Runtime Requirements

| Requirement | Version | Notes |
|------------|---------|-------|
| Node.js | 20.x or 22.x | LTS recommended |
| npm | 10.x+ | Comes with Node.js |
| Docker | 24.x+ | For containerized deployment |
| Docker Compose | 2.x+ | For multi-service orchestration |

### 1.2 Hardware Requirements (Minimum)

| Resource | Development | Production |
|----------|-------------|------------|
| CPU | 1 core | 2 cores |
| RAM | 1 GB | 2 GB |
| Storage | 1 GB | 5 GB |

---

## 2. NPM Dependencies

### 2.1 Production Dependencies

```json
{
  "@anthropic-ai/sdk": "^0.71.2",
  "@radix-ui/react-dialog": "^1.1.4",
  "@radix-ui/react-dropdown-menu": "^2.1.4",
  "@radix-ui/react-label": "^2.1.1",
  "@radix-ui/react-select": "^2.1.4",
  "@radix-ui/react-slot": "^1.1.1",
  "@radix-ui/react-tabs": "^1.1.2",
  "@radix-ui/react-toast": "^1.2.4",
  "@radix-ui/react-tooltip": "^1.1.6",
  "class-variance-authority": "^0.7.1",
  "clsx": "^2.1.1",
  "date-fns": "^4.1.0",
  "googleapis": "^144.0.0",
  "lucide-react": "^0.468.0",
  "next": "14.2.21",
  "next-themes": "^0.4.6",
  "react": "^18.3.1",
  "react-dom": "^18.3.1",
  "tailwind-merge": "^2.6.0",
  "tailwindcss-animate": "^1.0.7",
  "uuid": "^13.0.0"
}
```

### 2.2 Development Dependencies

```json
{
  "@types/node": "^22.10.5",
  "@types/react": "^18.3.18",
  "@types/react-dom": "^18.3.5",
  "@types/uuid": "^10.0.0",
  "autoprefixer": "^10.4.20",
  "eslint": "^8.57.0",
  "eslint-config-next": "14.2.21",
  "postcss": "^8.4.49",
  "tailwindcss": "^3.4.17",
  "typescript": "^5.7.2"
}
```

---

## 3. Environment Variables

### 3.1 Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `GOOGLE_CREDENTIALS_FILE` | Path to Google service account JSON | `./credentials.json` |
| `GOOGLE_SHEET_ID` | Google Sheets spreadsheet ID | `10MH0Mj3_Dss...` |
| `CLAUDE_API_KEY` | Anthropic Claude API key | `sk-ant-api03-...` |
| `TYPEFULLY_API_KEY` | Typefully API key | `wWClmKLCJ73A...` |

### 3.2 Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `TELEGRAM_BOT_TOKEN` | Telegram bot token for notifications | - |
| `TELEGRAM_CHAT_ID` | Telegram chat ID for notifications | - |
| `NEXT_PUBLIC_APP_NAME` | Application name displayed in UI | `ContentOS` |
| `PORT` | Server port | `3000` |

### 3.3 Environment File Template

```bash
# .env.local (copy this to create your environment file)

# Google Sheets (Required)
GOOGLE_CREDENTIALS_FILE=./credentials.json
GOOGLE_SHEET_ID=your-spreadsheet-id

# Claude API (Required)
CLAUDE_API_KEY=sk-ant-api03-your-key

# Typefully (Required)
TYPEFULLY_API_KEY=your-typefully-key

# Telegram Notifications (Optional)
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=

# App Settings
NEXT_PUBLIC_APP_NAME=ContentOS
```

---

## 4. External Service Setup

### 4.1 Google Sheets API

1. Create a Google Cloud Project
2. Enable Google Sheets API
3. Create a Service Account
4. Download credentials JSON
5. Share your spreadsheet with the service account email

**Required Sheets Structure:**
- Sheet 1: `Pillars` (A: id, B: name, C: description, D: keywords, E: targetAudience, F: createdAt)
- Sheet 2: `Content` (A-O columns as per LLD)
- Sheet 3: `Settings` (A: key, B: value, C: updatedAt)

### 4.2 Anthropic Claude API

1. Sign up at https://console.anthropic.com
2. Create an API key
3. Add credits to your account
4. Set `CLAUDE_API_KEY` environment variable

### 4.3 Typefully API

1. Sign up at https://typefully.com
2. Go to Settings > API
3. Generate API key
4. Connect your LinkedIn/Twitter accounts
5. Set `TYPEFULLY_API_KEY` environment variable

---

## 5. Installation Commands

### 5.1 Local Development

```bash
# Clone repository
git clone <repository-url>
cd sm_automation/web

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local
# Edit .env.local with your credentials

# Start development server
npm run dev
```

### 5.2 Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

### 5.3 Docker Deployment

```bash
# Build Docker image
docker build -t contentos .

# Run with Docker
docker run -p 3001:3000 \
  -e GOOGLE_SHEET_ID=your-sheet-id \
  -e CLAUDE_API_KEY=your-key \
  -e TYPEFULLY_API_KEY=your-key \
  -v /path/to/credentials.json:/app/credentials.json \
  contentos

# Or use Docker Compose
docker-compose up -d
```

---

## 6. Port Configuration

| Service | Default Port | Description |
|---------|--------------|-------------|
| Next.js Dev | 3000 | Development server |
| Next.js Prod | 3000 | Production server |
| Docker Mapped | 3001 | External access port |

---

## 7. Health Check Endpoints

| Endpoint | Method | Expected Response |
|----------|--------|-------------------|
| `/api/pillars` | GET | 200 OK with JSON array |
| `/api/content` | GET | 200 OK with JSON array |
| `/api/schedule-post` | GET | 200 OK with connection status |

---

## 8. Deployment Checklist

- [ ] Node.js 20+ installed
- [ ] npm dependencies installed (`npm install`)
- [ ] Google credentials.json file in place
- [ ] Google Sheet created with correct structure
- [ ] Google Sheet shared with service account
- [ ] Claude API key obtained and set
- [ ] Typefully API key obtained and set
- [ ] Typefully social accounts connected
- [ ] Environment variables configured in .env.local
- [ ] Build successful (`npm run build`)
- [ ] Health check endpoints responding

---

## 9. Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| `GOOGLE_SHEETS_ID not found` | Check .env.local has correct variable name |
| `Authentication failed` | Verify credentials.json path and content |
| `Typefully 401 error` | Check API key is valid Bearer token |
| `Claude API error` | Verify API key and account has credits |
| `Port already in use` | Change port or kill existing process |

---

## 10. Document History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | Jan 2026 | Initial deployment requirements |
