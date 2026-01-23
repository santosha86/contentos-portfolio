"""
Claude API client for SM Automation.
Handles all interactions with Anthropic's Claude API.
"""

import anthropic
from loguru import logger
from typing import Optional
import json
import re

from .config import Config


class ClaudeClient:
    """Client for Claude API interactions."""

    def __init__(self):
        self.client: Optional[anthropic.Anthropic] = None

    def connect(self) -> bool:
        """Initialize the Anthropic client."""
        try:
            self.client = anthropic.Anthropic(api_key=Config.CLAUDE_API_KEY)
            logger.info("Claude client initialized")
            return True
        except Exception as e:
            logger.error(f"Failed to initialize Claude client: {e}")
            return False

    def generate_topics(
        self,
        pillar_name: str,
        pillar_description: str,
        pillar_examples: str,
        angle_name: str,
        angle_guidelines: str,
        voice_profile: str,
        voice_audience: str,
        voice_style: str,
        date: str,
        weekday: str
    ) -> list[dict]:
        """Generate topic ideas for a specific day."""

        prompt = f"""CONTEXT: You are helping create social media content.

PROFILE: {voice_profile}

AUDIENCE: {voice_audience}

VOICE STYLE: {voice_style}

---

TODAY'S CONTENT REQUIREMENTS:
- Date: {date} ({weekday})
- Pillar: {pillar_name}
- Pillar Description: {pillar_description}
- Example Topics: {pillar_examples}
- Angle: {angle_name}
- Angle Guidelines: {angle_guidelines}

---

TASK: Generate 3 specific post topics for this pillar and angle.

REQUIREMENTS:
1. Each topic must speak to senior AI/ML engineers and architects
2. Include 1 concrete example, tradeoff, or metric in each topic
3. Topics should be specific, not generic
4. Each hook should create curiosity and compel reading
5. Maximum 100 words per topic description

Output ONLY valid JSON array (no markdown, no code blocks):
[
  {{
    "id": 1,
    "topic": "Full topic title here",
    "hook": "Opening line that grabs attention",
    "why_this_works": "Brief explanation of why this resonates"
  }},
  {{
    "id": 2,
    "topic": "Second topic title",
    "hook": "Second hook",
    "why_this_works": "Explanation"
  }},
  {{
    "id": 3,
    "topic": "Third topic title",
    "hook": "Third hook",
    "why_this_works": "Explanation"
  }}
]"""

        try:
            response = self.client.messages.create(
                model=Config.CLAUDE_MODEL,
                max_tokens=1500,
                messages=[{"role": "user", "content": prompt}]
            )

            raw_text = response.content[0].text
            topics = self._parse_json_response(raw_text)

            if topics:
                logger.info(f"Generated {len(topics)} topics for {date}")
                return topics
            else:
                logger.error(f"Failed to parse topics response for {date}")
                return []

        except Exception as e:
            logger.error(f"Claude API error generating topics: {e}")
            return []

    def generate_linkedin_draft(
        self,
        topic: str,
        hook: str,
        pillar_name: str,
        angle_name: str,
        voice_profile: str,
        voice_audience: str,
        voice_style: str,
        hashtags: str = ""
    ) -> Optional[str]:
        """Generate a LinkedIn post draft."""

        prompt = f"""CONTEXT: You are writing a LinkedIn post.

PROFILE: {voice_profile}

AUDIENCE: {voice_audience}

VOICE STYLE: {voice_style}

---

POST REQUIREMENTS:
- Topic: {topic}
- Opening Hook: {hook}
- Content Pillar: {pillar_name}
- Angle: {angle_name}
- Hashtags to include: {hashtags}

---

TASK: Write a compelling LinkedIn post.

REQUIREMENTS:
1. Start with the hook (can modify slightly for flow)
2. Use short paragraphs (1-2 sentences each)
3. Include a specific example, metric, or insight
4. End with a question or call-to-action
5. Add relevant hashtags at the end
6. Total length: 150-250 words
7. Use line breaks for readability

Output ONLY the post text, ready to publish. No explanations or metadata."""

        try:
            response = self.client.messages.create(
                model=Config.CLAUDE_MODEL,
                max_tokens=1000,
                messages=[{"role": "user", "content": prompt}]
            )

            draft = response.content[0].text.strip()
            logger.info(f"Generated LinkedIn draft for: {topic[:50]}...")
            return draft

        except Exception as e:
            logger.error(f"Claude API error generating LinkedIn draft: {e}")
            return None

    def generate_twitter_draft(
        self,
        topic: str,
        hook: str,
        pillar_name: str,
        angle_name: str,
        voice_profile: str,
        voice_audience: str,
        voice_style: str,
        content_type: str = "thread"
    ) -> Optional[str]:
        """Generate a Twitter/X post or thread."""

        if content_type == "thread":
            prompt = f"""CONTEXT: You are writing a Twitter/X thread.

PROFILE: {voice_profile}

AUDIENCE: {voice_audience}

VOICE STYLE: {voice_style}

---

THREAD REQUIREMENTS:
- Topic: {topic}
- Opening Hook: {hook}
- Content Pillar: {pillar_name}
- Angle: {angle_name}

---

TASK: Write a Twitter thread (5-7 tweets).

REQUIREMENTS:
1. Tweet 1: Hook that stops the scroll (under 280 chars)
2. Each tweet under 280 characters
3. Use thread numbering: 1/, 2/, etc.
4. Include specific examples or metrics
5. End with a summary or call-to-action
6. Separate tweets with "---"

Output ONLY the thread, each tweet separated by "---". No explanations."""

        else:  # single tweet
            prompt = f"""CONTEXT: You are writing a single tweet.

PROFILE: {voice_profile}

VOICE STYLE: {voice_style}

---

TWEET REQUIREMENTS:
- Topic: {topic}
- Hook: {hook}

---

TASK: Write a single impactful tweet under 280 characters.

Output ONLY the tweet text. No explanations."""

        try:
            response = self.client.messages.create(
                model=Config.CLAUDE_MODEL,
                max_tokens=1000,
                messages=[{"role": "user", "content": prompt}]
            )

            draft = response.content[0].text.strip()
            logger.info(f"Generated Twitter draft ({content_type}) for: {topic[:50]}...")
            return draft

        except Exception as e:
            logger.error(f"Claude API error generating Twitter draft: {e}")
            return None

    def _parse_json_response(self, text: str) -> list:
        """Parse JSON from Claude's response."""
        try:
            # Clean up response
            text = text.strip()

            # Remove markdown code blocks if present
            if text.startswith("```"):
                text = re.sub(r"```json?\n?", "", text)
                text = re.sub(r"```$", "", text)
                text = text.strip()

            # Find JSON array
            match = re.search(r"\[\s*\{[\s\S]*\}\s*\]", text)
            if match:
                text = match.group(0)

            return json.loads(text)

        except json.JSONDecodeError as e:
            logger.error(f"JSON parse error: {e}")
            logger.debug(f"Raw text: {text[:500]}")
            return []
