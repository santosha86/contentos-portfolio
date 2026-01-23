# ContentOS - User Acceptance Test Scenarios

> **Version:** 1.1
> **Last Updated:** January 17, 2026
> **Purpose:** Manual testing checklist for User Acceptance Testing

---

## Test Environment Setup

Before testing, ensure:
- [ ] Application is running (`npm run dev`)
- [ ] Environment variables are configured (.env.local)
- [ ] Google Sheets API is accessible
- [ ] Claude API key is valid
- [ ] Typefully API key is configured (optional for publishing tests)

---

## Test Suite 1: Topic Generation

### TC1.1: Generate Week of Topics
**Precondition:** No existing topics for the next week

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to Topics page | Page loads with "Topics" heading |
| 2 | Verify "Active" tab is selected | Tab shows current idea count |
| 3 | Click "Generate Week" button | Loading spinner appears |
| 4 | Wait for generation | Success message appears |
| 5 | Verify topics created | Topics appear grouped by day |
| 6 | Check each day has 3 topics | 3 topic cards per weekday |

### TC1.2: 3-Week Limit Enforcement
**Precondition:** Topics exist for 3 weeks ahead

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to Topics page | Page loads |
| 2 | Click "Generate Week" | Generation starts |
| 3 | Verify limit error | Error: "Cannot generate beyond 3 weeks" |

### TC1.3: Auto-Continue from Last Date
**Precondition:** Topics exist for Jan 1-7

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click "Generate Week" | Generation starts |
| 2 | Verify new topics | Topics created for Jan 8-14 |
| 3 | No duplicate dates | Previous topics unchanged |

---

## Test Suite 2: Topic Selection

### TC2.1: Select a Topic
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to Topics > Active tab | Active ideas visible |
| 2 | Find a topic card | Topic with Select button |
| 3 | Click "Select" button | Topic marked as Selected |
| 4 | Check "Selected" tab | Topic appears in Selected list |
| 5 | Verify badge updates | Selected count increases |

### TC2.2: Reject a Topic
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Find an "idea" status topic | Topic with X button |
| 2 | Click X button | Topic removed from list |
| 3 | Verify count | Active count decreases |

### TC2.3: Filter Tabs
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click "Active" tab | Only idea/selected future topics shown |
| 2 | Click "Selected" tab | Only selected future topics shown |
| 3 | Click "Archived" tab | Past and published topics shown |

---

## Test Suite 3: Week Navigation & Calendar View

### TC3.1: Navigate Weeks (List View)
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Note current week displayed | Shows current week range |
| 2 | Click right arrow | Next week displayed |
| 3 | Topics update | Shows next week's topics |
| 4 | Click left arrow | Previous week displayed |

### TC3.2: Calendar View
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click calendar icon | View switches to monthly calendar |
| 2 | Verify 7-column grid | Sun-Sat columns visible |
| 3 | Topics show in cells | Topics appear on correct dates with status badges |
| 4 | Today highlighted | Current date has primary border/background |
| 5 | Navigate months | Left/right arrows change month (1 back, 3 ahead max) |

### TC3.3: Day Detail Modal (Topics Page)
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | In calendar view | Monthly grid visible |
| 2 | Click on a date with topics | Full-screen modal opens |
| 3 | Verify header | Shows full date (weekday, month, day, year) |
| 4 | Verify stats bar | Shows counts (Ideas, Selected) |
| 5 | Verify topic cards | Shows topic, pillar, status, Select/Reject buttons |
| 6 | Click "Select All" | All idea-status topics become selected |
| 7 | Click Close button | Modal closes, returns to calendar |

### TC3.4: Filter Auto-Navigation
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Note current week/month | Current date range visible |
| 2 | Click a filter (e.g., "Selected") | View navigates to week/month with matching content |
| 3 | Verify filter applied | Only matching status items shown |
| 4 | Verify date order | Nearest date with content shown first |

### TC3.5: Theme Filter (Calendar View Only)
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Switch to calendar view | Calendar grid visible |
| 2 | Verify Theme dropdown appears | Shows "All Themes" and pillar options |
| 3 | Select a specific theme | Only topics with that pillar shown |
| 4 | Switch to list view | Theme dropdown disappears |

---

## Test Suite 4: Content Generation

### TC4.1: Generate All Content
**Precondition:** At least 2 topics selected

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Go to Topics > Selected tab | Selected topics visible |
| 2 | Click "Generate All Content" | Button shows generating state |
| 3 | Wait for completion | Success message with count |
| 4 | Auto-redirect | Navigates to Content page |
| 5 | Verify drafts | LinkedIn & Twitter drafts created |

### TC4.2: 3-Week Content Limit
**Precondition:** Topic selected for date >21 days ahead

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Select topic for far future date | Topic selected |
| 2 | Try to generate content | Error: "within next 3 weeks" |

### TC4.3: Individual Content Generation
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Go to Content page | Content list loads |
| 2 | Find "selected" status item | Item without drafts |
| 3 | Click "Generate Content" | Generation starts |
| 4 | Verify drafts | LI + Twitter/X drafts appear |

---

## Test Suite 5: Content Management

### TC5.1: Edit Content
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Find content with drafts | LI/Twitter cards visible |
| 2 | Click "Edit" button | Edit modal opens |
| 3 | Modify LinkedIn draft | Text field editable |
| 4 | Click "Save Changes" | Modal closes, changes saved |

### TC5.2: Mark Content Ready
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Find "draft" status content | Mark Ready button visible |
| 2 | Click "Mark Ready" | Status changes to "ready" |
| 3 | Schedule button appears | Can now schedule post |

### TC5.3: Content Status Filters
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click "All" filter | All non-idea content shown |
| 2 | Click "Selected" filter | Only selected status |
| 3 | Click "Draft" filter | Only draft status |
| 4 | Click "Ready" filter | Only ready status |
| 5 | Click "Scheduled" filter | Only scheduled status |
| 6 | Click "Published" filter | Only published status |

---

## Test Suite 6: Scheduling & Publishing

### TC6.1: Open Schedule Modal
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Find "ready" status content | Schedule button visible |
| 2 | Click "Schedule" button | Modal opens |
| 3 | Verify datetime picker | Default time shown |
| 4 | Platform buttons visible | LinkedIn & Twitter/X options |

### TC6.2: Schedule to LinkedIn
**Precondition:** Typefully API configured

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open schedule modal | Modal visible |
| 2 | Select/adjust time | Time set |
| 3 | Click "LinkedIn" button | Scheduling starts |
| 4 | Verify success | Status changes to "scheduled" |

### TC6.3: Schedule to Twitter/X
**Precondition:** Typefully API configured

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open schedule modal | Modal visible |
| 2 | Click "Twitter/X" button | Scheduling starts |
| 3 | Verify success | Status changes to "scheduled" |

---

## Test Suite 7: Archive Feature

### TC7.1: View Archived Topics
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Go to Topics page | Page loads |
| 2 | Click "Archived" tab | Archived list shown |
| 3 | Verify past dates | Topics with dates < today |

### TC7.2: Archive Labels
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | In Archived view | Topics displayed |
| 2 | Find "idea" status past topic | Shows "Expired" label |
| 3 | Find "selected" status past | Shows "Missed" label |
| 4 | Find "published" status | Shows "Completed" label |

---

## Test Suite 8: Themes (Pillars) Management

### TC8.1: View Themes
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click "Themes" in sidebar | Themes page loads |
| 2 | Verify heading says "Themes" | Not "Pillars" |
| 3 | Theme cards displayed | With name, description |

### TC8.2: Add New Theme
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click "Add Theme" button | Modal opens |
| 2 | Fill ID, Name, Description | Fields accept input |
| 3 | Add example topics | Text saved |
| 4 | Click "Create Pillar" | Theme created |
| 5 | Verify in list | New theme appears |

### TC8.3: Edit Theme
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click edit icon on theme | Edit modal opens |
| 2 | Modify description | Field editable |
| 3 | Save changes | Modal closes |
| 4 | Verify changes | Updated text shown |

### TC8.4: Delete Theme
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click delete icon | Confirmation dialog |
| 2 | Confirm deletion | Theme removed |
| 3 | Verify removal | No longer in list |

---

## Test Suite 9: Settings

### TC9.1: View API Connections
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to Settings | Page loads |
| 2 | Find "API Connections" section | Claude, Sheets, Typefully listed |
| 3 | Status icons visible | Check/X for each |

### TC9.2: Edit Voice Settings
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Find "Voice & Profile" section | Voice fields shown |
| 2 | Click "Edit" button | Fields become editable |
| 3 | Modify a field | Text updated |
| 4 | Click "Save Changes" | Changes persisted |

### TC9.3: Add Voice Field
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | In edit mode | Add field button visible |
| 2 | Enter field name | e.g., "style" |
| 3 | Click "Add Field" | New field added |
| 4 | Enter value and save | Field saved |

### TC9.4: Status Sync from Typefully
**Precondition:** Content scheduled to Typefully and published

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to Settings | Page loads |
| 2 | Find "Status Sync" card | Sync Now button visible |
| 3 | Click "Sync Now" | Loading spinner appears |
| 4 | Wait for completion | Success message shows synced count |
| 5 | Go to Content page | Verify status changed to "published" |

---

## Test Suite 10: Dashboard

### TC10.1: View Dashboard Stats
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to Dashboard (/) | Page loads |
| 2 | Stats cards visible | Ideas, Selected, Drafts counts |
| 3 | Schedule section | Current day highlighted |

### TC10.2: Quick Actions
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | On Dashboard | Page loaded |
| 2 | Click "Generate Topics" | Navigates or starts generation |

---

## Test Suite 11: Calendar Page

### TC11.1: Calendar Page Filters
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to /calendar | Calendar page loads |
| 2 | Verify filter tabs | Active, Draft, Ready, Scheduled, Published, Archived visible |
| 3 | Click "Draft" filter | Only draft-status content shown |
| 4 | Verify auto-navigation | Calendar jumps to month with draft content |

### TC11.2: Channel Filter
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | On Calendar page | Page loaded |
| 2 | Verify Channel dropdown | Shows "All Channels" by default |
| 3 | Select "LinkedIn" | Only items with LinkedIn content shown |
| 4 | Select "Twitter/X" | Only items with Twitter content shown |
| 5 | Select "Both Platforms" | Only items with both channels shown |
| 6 | Select "No Content Yet" | Only items without content shown |

### TC11.3: Day Detail Modal with Channel Filter
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Set Channel filter to "All Channels" | Filter applied |
| 2 | Click a date with content | Modal shows both LinkedIn & Twitter columns |
| 3 | Close modal, set filter to "LinkedIn" | Filter applied |
| 4 | Click same date | Modal shows only LinkedIn column (full width) |
| 5 | Set filter to "Twitter/X" | Filter applied |
| 6 | Click same date | Modal shows only Twitter column (full width) |

### TC11.4: Calendar Bulk Actions
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click date with "selected" status items | Modal opens with stats bar |
| 2 | Verify "Generate All" button | Shows count of selected items |
| 3 | Click date with "draft" status items | Modal opens |
| 4 | Verify "Mark All Ready" button | Shows count of draft items |
| 5 | Click "Mark All Ready" | All drafts change to ready status |

---

## Test Suite 12: Navigation & Responsiveness

### TC12.1: Sidebar Navigation
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click "Dashboard" | / page loads |
| 2 | Click "Topics" | /topics loads |
| 3 | Click "Content" | /content loads |
| 4 | Click "Themes" | /pillars loads |
| 5 | Click "Templates" | /templates loads |
| 6 | Click "Settings" | /settings loads |

### TC12.2: Mobile Responsiveness
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Resize to mobile width | Layout adjusts |
| 2 | Navigation accessible | Menu or nav visible |
| 3 | Content readable | No horizontal scroll |

---

## Bug Report Template

```
**Bug ID:** BUG-XXX
**Test Case:** TCXX.X
**Environment:** Browser, OS
**Steps to Reproduce:**
1. Step 1
2. Step 2

**Expected Result:**
What should happen

**Actual Result:**
What actually happened

**Screenshots:**
[Attach if applicable]

**Severity:** Critical / High / Medium / Low
```

---

## Test Sign-Off

| Tester | Date | Test Suites Completed | Issues Found |
|--------|------|----------------------|--------------|
| | | | |
| | | | |

---

*This document should be updated as new features are added.*
