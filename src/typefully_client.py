"""
Typefully API client for SM Automation.
Uses Typefully v2 API for scheduling posts to LinkedIn and Twitter/X.

Scheduling Format:
- publish_at: ISO 8601 datetime with timezone
- Examples:
  - "2026-01-15T04:30:00Z" (UTC)
  - "2026-01-15T10:00:00+05:30" (IST)
  - "now" (publish immediately)
  - "next-free-slot" (next available slot)
"""

import httpx
from loguru import logger
from typing import Optional
from datetime import datetime, timedelta, timezone

from .config import Config


class TypefullyClient:
    """Client for Typefully v2 API interactions."""

    BASE_URL = "https://api.typefully.com/v2"

    def __init__(self):
        self.api_key = Config.TYPEFULLY_API_KEY
        if self.api_key:
            logger.debug(f"Typefully API key loaded: {self.api_key[:8]}...")
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        self._social_sets = None

    def is_configured(self) -> bool:
        """Check if Typefully is configured."""
        return bool(self.api_key)

    def get_social_sets(self) -> list:
        """Get available social sets (connected accounts)."""
        if not self.is_configured():
            return []

        try:
            url = f"{self.BASE_URL}/social-sets"
            with httpx.Client(timeout=30) as client:
                response = client.get(url, headers=self.headers)

            if response.status_code == 200:
                data = response.json()
                self._social_sets = data.get("results", [])
                logger.info(f"Found {len(self._social_sets)} social sets")
                return self._social_sets
            else:
                logger.error(f"Failed to get social sets: {response.status_code} - {response.text}")
                return []

        except Exception as e:
            logger.error(f"Error getting social sets: {e}")
            return []

    def get_social_set_id(self) -> Optional[str]:
        """Get the first available social set ID."""
        if self._social_sets is None:
            self.get_social_sets()

        if self._social_sets and len(self._social_sets) > 0:
            return self._social_sets[0].get("id")
        return None

    def create_draft(
        self,
        content: str,
        platform: str = "x",
        schedule_date: Optional[str] = None
    ) -> Optional[dict]:
        """
        Create a draft on Typefully using v2 API.

        Args:
            content: The post content
            platform: 'x' (Twitter) or 'linkedin'
            schedule_date: ISO format datetime for scheduling

        Returns:
            API response dict or None on failure
        """
        if not self.is_configured():
            logger.warning("Typefully not configured")
            return None

        social_set_id = self.get_social_set_id()
        if not social_set_id:
            logger.error("No social set available. Connect accounts in Typefully first.")
            return None

        try:
            url = f"{self.BASE_URL}/social-sets/{social_set_id}/drafts"

            # Build platform-specific payload
            posts = [{"text": content}]

            payload = {
                "platforms": {
                    platform: {
                        "enabled": True,
                        "posts": posts
                    }
                }
            }

            # Add scheduling if date provided (ISO 8601 format with timezone)
            # Example: "2026-01-15T04:30:00Z" for 10 AM IST
            if schedule_date:
                payload["publish_at"] = schedule_date
                logger.debug(f"Scheduling for: {schedule_date}")

            logger.debug(f"Creating draft on {platform}: {content[:50]}...")

            with httpx.Client(timeout=30) as client:
                response = client.post(url, headers=self.headers, json=payload)

            if response.status_code in [200, 201]:
                result = response.json()
                logger.info(f"Created Typefully draft for {platform}: {result.get('id', 'unknown')}")
                return result
            else:
                logger.error(f"Typefully API error: {response.status_code} - {response.text}")
                return None

        except Exception as e:
            logger.error(f"Failed to create Typefully draft: {e}")
            return None

    def schedule_linkedin_post(
        self,
        content: str,
        schedule_date: Optional[str] = None
    ) -> Optional[dict]:
        """Schedule a LinkedIn post."""
        return self.create_draft(
            content=content,
            platform="linkedin",
            schedule_date=schedule_date
        )

    def schedule_twitter_post(
        self,
        content: str,
        schedule_date: Optional[str] = None,
        is_thread: bool = False
    ) -> Optional[dict]:
        """Schedule a Twitter/X post or thread."""
        # For threads, split content by "---" and create multiple posts
        if is_thread and "---" in content:
            posts_content = [p.strip() for p in content.split("---") if p.strip()]
            return self.create_thread(posts_content, schedule_date)

        return self.create_draft(
            content=content,
            platform="x",
            schedule_date=schedule_date
        )

    def create_thread(
        self,
        posts: list[str],
        schedule_date: Optional[str] = None
    ) -> Optional[dict]:
        """Create a Twitter thread."""
        if not self.is_configured():
            return None

        social_set_id = self.get_social_set_id()
        if not social_set_id:
            logger.error("No social set available")
            return None

        try:
            url = f"{self.BASE_URL}/social-sets/{social_set_id}/drafts"

            # Build thread payload
            thread_posts = [{"text": post} for post in posts]

            payload = {
                "platforms": {
                    "x": {
                        "enabled": True,
                        "posts": thread_posts
                    }
                }
            }

            # Add scheduling if date provided
            if schedule_date:
                payload["publish_at"] = schedule_date
                logger.debug(f"Scheduling thread for: {schedule_date}")

            with httpx.Client(timeout=30) as client:
                response = client.post(url, headers=self.headers, json=payload)

            if response.status_code in [200, 201]:
                result = response.json()
                logger.info(f"Created Twitter thread with {len(posts)} tweets")
                return result
            else:
                logger.error(f"Typefully API error: {response.status_code} - {response.text}")
                return None

        except Exception as e:
            logger.error(f"Failed to create thread: {e}")
            return None

    @staticmethod
    def format_schedule_time(
        hour: int = 10,
        minute: int = 0,
        days_from_now: int = 1,
        timezone_offset: str = "+05:30"  # IST default
    ) -> str:
        """
        Create ISO 8601 schedule time string.

        Args:
            hour: Hour in local time (0-23)
            minute: Minute (0-59)
            days_from_now: Days from today (1 = tomorrow)
            timezone_offset: Timezone offset (default IST +05:30)

        Returns:
            ISO 8601 string like "2026-01-15T10:00:00+05:30"

        Example:
            # Tomorrow 10 AM IST
            schedule = TypefullyClient.format_schedule_time(hour=10, days_from_now=1)
        """
        target_date = datetime.now(timezone.utc).date() + timedelta(days=days_from_now)
        return f"{target_date}T{hour:02d}:{minute:02d}:00{timezone_offset}"

    def get_drafts(self) -> list:
        """Get list of drafts."""
        if not self.is_configured():
            return []

        social_set_id = self.get_social_set_id()
        if not social_set_id:
            return []

        try:
            url = f"{self.BASE_URL}/social-sets/{social_set_id}/drafts"
            with httpx.Client(timeout=30) as client:
                response = client.get(url, headers=self.headers)

            if response.status_code == 200:
                return response.json()
            else:
                logger.error(f"Failed to get drafts: {response.status_code}")
                return []

        except Exception as e:
            logger.error(f"Error getting drafts: {e}")
            return []
