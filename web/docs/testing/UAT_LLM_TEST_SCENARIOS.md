# ContentOS - UAT Test Scenarios for LLM Features

**Project:** ContentOS (SM Automation)
**Version:** 1.0
**Created:** 2026-01-28
**Purpose:** Manual User Acceptance Testing scenarios for AI-powered features

---

## Overview

This document contains manual test scenarios for validating LLM-based features from a user perspective. These tests complement automated tests by focusing on:

1. **Subjective Quality** - Does the output "feel" right?
2. **Context Sensitivity** - Is content appropriate for the persona?
3. **Edge Cases** - Unusual professions, niche industries
4. **User Experience** - Error messages, loading states, fallbacks

---

## Test Execution Guidelines

### Before Testing
- [ ] Use a fresh test account (not production data)
- [ ] Clear browser cache and cookies
- [ ] Note the test environment (staging/production)
- [ ] Record start time for performance tracking

### During Testing
- [ ] Follow steps exactly as written
- [ ] Take screenshots of failures
- [ ] Note any unexpected behavior
- [ ] Record actual vs expected results

### After Testing
- [ ] Complete all Quality Criteria checkboxes
- [ ] Add notes for edge cases discovered
- [ ] Update PASS/FAIL status
- [ ] Log bugs with scenario reference (e.g., "UAT-01")

---

## Test Scenarios

### UAT-01: New User Topic Generation - Profession Relevance

**Priority:** P0 (Critical)
**Estimated Time:** 10 minutes
**Route Tested:** `/api/generate/topics`

#### Scenario
Verify that generated topics are relevant to the user's specific profession, not generic content marketing topics.

#### Preconditions
- [ ] Fresh test account created
- [ ] Access to Topics page

#### Test Data
| Field | Value |
|-------|-------|
| Profession | Data Scientist |
| Industry | AI/ML |
| Experience | 8 years |
| Goals | Establish thought leadership in ML engineering |
| Persona | Thought Leader |
| Pillar | Industry Insights |

#### Steps
1. Login to test account
2. Complete onboarding with test data above
3. Navigate to Topics page
4. Click "Generate Week" button
5. Set: 7 days, 3 topics per day
6. Wait for generation to complete
7. Review all 21 topics

#### Expected Results
- [ ] 21 topics generated successfully
- [ ] Topics reference AI/ML concepts (not generic marketing)
- [ ] Hooks are specific to data science audience
- [ ] No generic topics like "5 Tips for Success"

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Profession-relevant topics | >= 18/21 (85%) | ___ / 21 |
| Contains technical terms | >= 15/21 (70%) | ___ / 21 |
| Unique topics (no duplicates) | 21/21 (100%) | ___ / 21 |
| Hook length adequate (>20 chars) | 21/21 (100%) | ___ / 21 |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

#### Notes
```
[Add observations here]
```

---

### UAT-02: Content Quality Consistency - Voice Match

**Priority:** P0 (Critical)
**Estimated Time:** 15 minutes
**Route Tested:** `/api/generate/content`

#### Scenario
Verify that generated content consistently matches the user's configured voice guidelines.

#### Preconditions
- [ ] User has completed onboarding
- [ ] Voice configured as specified
- [ ] At least 5 topics in calendar

#### Test Data
| Field | Value |
|-------|-------|
| Persona | Builder |
| Voice | Casual, conversational, uses personal anecdotes |
| Platform | LinkedIn |

#### Steps
1. Navigate to Content Calendar
2. Select 5 different topics (varied pillars if possible)
3. For each topic:
   a. Click "Generate Content"
   b. Wait for LinkedIn post generation
   c. Copy post to comparison document
4. Review all 5 posts for voice consistency

#### Expected Results
- [ ] All 5 posts generated successfully
- [ ] Conversational tone used (not corporate speak)
- [ ] Personal pronouns present (I, we, my)
- [ ] Consistent style across all posts

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Posts matching voice | >= 4/5 (80%) | ___ / 5 |
| Conversational tone | >= 4/5 (80%) | ___ / 5 |
| Length compliance (1200-1500) | 5/5 (100%) | ___ / 5 |
| Has hashtags | 5/5 (100%) | ___ / 5 |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-03: Repurposing Accuracy - LinkedIn to Twitter

**Priority:** P1 (High)
**Estimated Time:** 10 minutes
**Route Tested:** `/api/generate/repurpose`

#### Scenario
Verify that repurposing LinkedIn content to Twitter preserves the core message while adapting format.

#### Preconditions
- [ ] Existing LinkedIn post (1200+ characters)
- [ ] Content saved in calendar

#### Steps
1. Navigate to Content Calendar
2. Select a LinkedIn post with 1200+ characters
3. Click "Repurpose to Twitter"
4. Wait for generation
5. Compare original and repurposed versions

#### Expected Results
- [ ] Repurposed content generated
- [ ] Thread created (original too long for single tweet)
- [ ] Each tweet <= 280 characters
- [ ] Core message preserved

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| All tweets <= 280 chars | 100% | [ ] Yes [ ] No |
| Key points preserved | >= 3/5 points | ___ / 5 |
| Thread coherent standalone | Yes | [ ] Yes [ ] No |
| Hashtags adapted (fewer) | Yes | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-04: Repurposing Accuracy - Twitter to LinkedIn

**Priority:** P1 (High)
**Estimated Time:** 10 minutes
**Route Tested:** `/api/generate/repurpose`

#### Scenario
Verify that repurposing Twitter content to LinkedIn expands appropriately.

#### Preconditions
- [ ] Existing Twitter post or thread
- [ ] Content saved in calendar

#### Steps
1. Navigate to Content Calendar
2. Select a Twitter post/thread
3. Click "Repurpose to LinkedIn"
4. Wait for generation
5. Compare original and repurposed versions

#### Expected Results
- [ ] LinkedIn post generated
- [ ] Content expanded (more detail)
- [ ] Professional tone maintained
- [ ] Length appropriate (1200-1500 chars)

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Length compliance | 1200-1500 chars | ___ chars |
| Content expanded | Original expanded | [ ] Yes [ ] No |
| Professional tone | Yes | [ ] Yes [ ] No |
| Context added | Yes | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-05: Voice Learning Effectiveness

**Priority:** P1 (High)
**Estimated Time:** 15 minutes
**Route Tested:** `/api/voice/analyze`

#### Scenario
Verify that voice analysis accurately captures writing style and applies it to new content.

#### Preconditions
- [ ] 3+ sample posts prepared (user's actual writing)
- [ ] Access to Voice settings

#### Test Data
Prepare 3 sample posts with consistent style:
```
Sample 1: [Paste a real post with user's voice]
Sample 2: [Paste another]
Sample 3: [Paste another]
```

#### Steps
1. Navigate to Settings > Voice
2. Add 3 sample posts
3. Click "Analyze Voice"
4. Review generated voice profile
5. Generate new content
6. Compare to original samples

#### Expected Results
- [ ] Voice profile generated
- [ ] Key patterns identified (sentence length, vocabulary)
- [ ] New content "sounds like" samples

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Patterns identified | >= 3 patterns | ___ patterns |
| Tone correctly classified | Yes | [ ] Yes [ ] No |
| New content matches style | Subjective | [ ] Yes [ ] No |
| Vocabulary analysis present | Yes | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-06: Rate Limit Behavior

**Priority:** P0 (Critical)
**Estimated Time:** 10 minutes
**Routes Tested:** All AI routes

#### Scenario
Verify that rate limits trigger appropriately with user-friendly error messages.

#### Preconditions
- [ ] Test account with known rate limit (e.g., 10 calls/day)
- [ ] Counter at 0 (fresh day or reset)

#### Steps
1. Make AI generation calls until limit reached
2. Count each successful call
3. On limit breach, note:
   - Error message displayed
   - HTTP status code
   - Time until reset (if shown)

#### Expected Results
- [ ] Limit triggers at configured threshold
- [ ] Error message is user-friendly (not technical)
- [ ] Reset time communicated

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Limit triggers correctly | At configured # | Triggered at ___ |
| Error message clear | Non-technical | [ ] Yes [ ] No |
| Reset time shown | Yes | [ ] Yes [ ] No |
| No data loss | No partial saves | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-07: Empty/Minimal Profile Handling

**Priority:** P1 (High)
**Estimated Time:** 10 minutes
**Route Tested:** `/api/generate/topics`

#### Scenario
Verify graceful handling when user has minimal profile data.

#### Preconditions
- [ ] New user account
- [ ] Complete only required fields (name, email)

#### Steps
1. Login to minimal account
2. Skip optional profile fields
3. Navigate to Topics page
4. Attempt to generate topics

#### Expected Results
One of:
- [ ] User prompted to complete profile first (preferred)
- [ ] Generic but usable topics generated with note

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Clear guidance provided | Yes | [ ] Yes [ ] No |
| No error/crash | Yes | [ ] Yes [ ] No |
| Usable fallback | If no prompt | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-08: Platform Format Compliance - LinkedIn

**Priority:** P0 (Critical)
**Estimated Time:** 10 minutes
**Route Tested:** `/api/generate/content`

#### Scenario
Verify LinkedIn posts meet platform best practices.

#### Preconditions
- [ ] Topic available for generation
- [ ] LinkedIn selected as platform

#### Steps
1. Generate 3 LinkedIn posts
2. For each, verify compliance

#### Expected Results
- [ ] All posts 1200-1500 characters
- [ ] Professional tone
- [ ] 3-5 hashtags
- [ ] Call-to-action present

#### Quality Criteria
| Criteria | Threshold | Post 1 | Post 2 | Post 3 |
|----------|-----------|--------|--------|--------|
| Length 1200-1500 | 100% | [ ] | [ ] | [ ] |
| Professional tone | 100% | [ ] | [ ] | [ ] |
| 3-5 hashtags | 100% | [ ] | [ ] | [ ] |
| CTA present | 100% | [ ] | [ ] | [ ] |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-09: Platform Format Compliance - Twitter

**Priority:** P0 (Critical)
**Estimated Time:** 10 minutes
**Route Tested:** `/api/generate/content`

#### Scenario
Verify Twitter posts meet platform requirements.

#### Preconditions
- [ ] Topic available for generation
- [ ] Twitter selected as platform

#### Steps
1. Generate 3 Twitter posts (mix of single and threads)
2. For each, verify compliance

#### Expected Results
- [ ] Single tweets <= 280 characters
- [ ] Threads properly numbered (if applicable)
- [ ] Each thread tweet standalone readable

#### Quality Criteria
| Criteria | Threshold | Post 1 | Post 2 | Post 3 |
|----------|-----------|--------|--------|--------|
| All tweets <= 280 | 100% | [ ] | [ ] | [ ] |
| Thread numbered | If thread | [ ] | [ ] | [ ] |
| Standalone readable | 100% | [ ] | [ ] | [ ] |
| 1-3 hashtags | 100% | [ ] | [ ] | [ ] |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-10: Pillar Review Recommendations

**Priority:** P2 (Medium)
**Estimated Time:** 15 minutes
**Route Tested:** `/api/pillars/review`

#### Scenario
Verify AI provides balanced, data-driven pillar recommendations.

#### Preconditions
- [ ] User with skewed content history
- [ ] 20+ posts: heavy on one pillar, light on others

#### Test Data
| Pillar | Posts |
|--------|-------|
| Build in Public | 15 |
| Industry Insights | 3 |
| Lessons Learned | 2 |

#### Steps
1. Navigate to Pillars page
2. Click "Review Strategy"
3. Wait for AI analysis
4. Review recommendations

#### Expected Results
- [ ] Imbalance noted
- [ ] Specific recommendations provided
- [ ] Underused pillars highlighted
- [ ] Actionable suggestions

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Notes imbalance | Yes | [ ] Yes [ ] No |
| Recommendations balanced | Mix of types | [ ] Yes [ ] No |
| Reasoning provided | Yes | [ ] Yes [ ] No |
| Actionable suggestions | Yes | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-11: Trend Analysis Relevance

**Priority:** P2 (Medium)
**Estimated Time:** 10 minutes
**Route Tested:** `/api/generate/trends`

#### Scenario
Verify trend analysis provides industry-relevant suggestions.

#### Preconditions
- [ ] User profile with specific industry
- [ ] At least one pillar configured

#### Steps
1. Navigate to Trends page
2. Click "Analyze Trends"
3. Review generated trends

#### Expected Results
- [ ] Trends aligned with user's industry
- [ ] Urgency classification present
- [ ] Content ideas included

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Industry-relevant | >= 3/5 trends | ___ / 5 |
| Urgency classified | All trends | [ ] Yes [ ] No |
| Content ideas | >= 1 per trend | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-12: Template Generation Quality

**Priority:** P1 (High)
**Estimated Time:** 10 minutes
**Route Tested:** `/api/generate/template`

#### Scenario
Verify generated templates are reusable and platform-appropriate.

#### Preconditions
- [ ] Voice configured
- [ ] Platform selected

#### Steps
1. Navigate to Templates page
2. Generate template for LinkedIn
3. Generate template for Twitter
4. Test template with different topics

#### Expected Results
- [ ] Templates have placeholder fields
- [ ] Templates match platform format
- [ ] Voice guidelines reflected

#### Quality Criteria
| Criteria | Threshold | LinkedIn | Twitter |
|----------|-----------|----------|---------|
| Has {topic} placeholder | Yes | [ ] | [ ] |
| Platform format correct | Yes | [ ] | [ ] |
| Voice reflected | Yes | [ ] | [ ] |
| Reusable | Yes | [ ] | [ ] |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-13: Error Recovery - API Timeout

**Priority:** P1 (High)
**Estimated Time:** 10 minutes
**Routes Tested:** All AI routes

#### Scenario
Verify graceful handling when AI API times out.

#### Preconditions
- [ ] Ability to simulate slow network (throttle)

#### Steps
1. Enable network throttling (slow 3G)
2. Attempt AI generation
3. Wait for timeout
4. Observe error handling

#### Expected Results
- [ ] Timeout detected
- [ ] User-friendly error shown
- [ ] Retry option available
- [ ] No partial/broken data saved

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Error message clear | Yes | [ ] Yes [ ] No |
| Retry option | Yes | [ ] Yes [ ] No |
| No data corruption | Yes | [ ] Yes [ ] No |
| Loading state shown | Yes | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-14: Persona-Based Content Variation

**Priority:** P1 (High)
**Estimated Time:** 20 minutes
**Routes Tested:** `/api/generate/content`

#### Scenario
Verify content differs appropriately based on persona selection.

#### Preconditions
- [ ] 3 test accounts (one per persona)
- [ ] Same topic in each account

#### Test Data
| Account | Persona | Voice |
|---------|---------|-------|
| Test 1 | Builder | Casual, Build-in-public |
| Test 2 | Thought Leader | Authoritative, Analytical |
| Test 3 | Career Professional | Professional, Friendly |

#### Steps
1. Generate content for same topic on all 3 accounts
2. Compare outputs side-by-side

#### Expected Results
- [ ] Builder: Casual tone, personal journey
- [ ] Thought Leader: Authoritative, data-driven
- [ ] Career Pro: Professional, approachable

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Distinct tones | All 3 different | [ ] Yes [ ] No |
| Persona-appropriate | All match persona | [ ] Yes [ ] No |
| Same core message | Recognizable topic | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

### UAT-15: Admin AI Usage Dashboard (Admin Only)

**Priority:** P1 (High)
**Estimated Time:** 10 minutes
**Routes Tested:** Admin dashboard

#### Scenario
Verify admin can view AI usage across users.

#### Preconditions
- [ ] Admin account access
- [ ] Multiple users with AI activity

#### Steps
1. Login as admin
2. Navigate to Admin > AI Usage
3. Review usage data
4. Check cost breakdown

#### Expected Results
- [ ] Usage by user visible
- [ ] Usage by endpoint visible
- [ ] Cost calculations accurate
- [ ] Date range filtering works

#### Quality Criteria
| Criteria | Threshold | Actual |
|----------|-----------|--------|
| Per-user usage | Visible | [ ] Yes [ ] No |
| Per-endpoint breakdown | Visible | [ ] Yes [ ] No |
| Cost displayed | Accurate | [ ] Yes [ ] No |
| Filtering works | Yes | [ ] Yes [ ] No |

#### Status
- [ ] PASS
- [ ] FAIL
- [ ] BLOCKED

---

## Test Summary Template

Use this template to summarize test execution:

```
## UAT Test Execution Summary

**Date:** _______________
**Tester:** _______________
**Environment:** [ ] Staging [ ] Production
**Duration:** _______________

### Results Summary

| Scenario | Status | Notes |
|----------|--------|-------|
| UAT-01 | [ ] P [ ] F [ ] B | |
| UAT-02 | [ ] P [ ] F [ ] B | |
| UAT-03 | [ ] P [ ] F [ ] B | |
| UAT-04 | [ ] P [ ] F [ ] B | |
| UAT-05 | [ ] P [ ] F [ ] B | |
| UAT-06 | [ ] P [ ] F [ ] B | |
| UAT-07 | [ ] P [ ] F [ ] B | |
| UAT-08 | [ ] P [ ] F [ ] B | |
| UAT-09 | [ ] P [ ] F [ ] B | |
| UAT-10 | [ ] P [ ] F [ ] B | |
| UAT-11 | [ ] P [ ] F [ ] B | |
| UAT-12 | [ ] P [ ] F [ ] B | |
| UAT-13 | [ ] P [ ] F [ ] B | |
| UAT-14 | [ ] P [ ] F [ ] B | |
| UAT-15 | [ ] P [ ] F [ ] B | |

**Total:** ___ Pass, ___ Fail, ___ Blocked

### Bugs Found
| Bug ID | Scenario | Description | Severity |
|--------|----------|-------------|----------|
| | | | |

### Recommendations
[Add recommendations here]
```

---

## Appendix: Test Accounts

### Standard Test Accounts

| Email | Password | Persona | Purpose |
|-------|----------|---------|---------|
| `builder-test@contentos.app` | `***REMOVED***` | Builder | UAT-01, UAT-02, UAT-14 |
| `thoughtleader-test@contentos.app` | `***REMOVED***` | Thought Leader | UAT-14 |
| `careerpro-test@contentos.app` | `***REMOVED***` | Career Professional | UAT-14 |
| `minimal-test@contentos.app` | `***REMOVED***` | (none) | UAT-07 |
| `ratelimit-test@contentos.app` | `***REMOVED***` | Builder | UAT-06 |
| `admin@contentos.app` | `***REMOVED***` | Admin | UAT-15 |

### Test Account Setup Checklist

Before UAT testing:
- [ ] All test accounts created
- [ ] Passwords verified working
- [ ] Profiles configured per test requirements
- [ ] Previous test data cleared (if needed)
- [ ] Rate limits reset (if testing UAT-06)

---

**Document Version:** 1.0
**Last Updated:** 2026-01-28
**Next Review:** After Phase 4D implementation
