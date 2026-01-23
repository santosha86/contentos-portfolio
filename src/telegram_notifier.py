"""
Telegram notification client for SM Automation.
Sends status updates and alerts via Telegram bot.
"""

import httpx
from loguru import logger
from typing import Optional

from .config import Config


class TelegramNotifier:
    """Send notifications via Telegram bot."""

    BASE_URL = "https://api.telegram.org/bot{token}"

    def __init__(self):
        self.token = Config.TELEGRAM_BOT_TOKEN
        self.chat_id = Config.TELEGRAM_CHAT_ID
        self.base_url = self.BASE_URL.format(token=self.token)

    def send_message(self, message: str, parse_mode: str = "HTML") -> bool:
        """Send a message to the configured chat."""
        if not self.token or not self.chat_id:
            logger.warning("Telegram not configured, skipping notification")
            return False

        try:
            url = f"{self.base_url}/sendMessage"
            payload = {
                "chat_id": self.chat_id,
                "text": message,
                "parse_mode": parse_mode
            }

            with httpx.Client(timeout=30) as client:
                response = client.post(url, json=payload)

            if response.status_code == 200:
                logger.debug("Telegram message sent successfully")
                return True
            else:
                logger.error(f"Telegram API error: {response.status_code} - {response.text}")
                return False

        except Exception as e:
            logger.error(f"Failed to send Telegram message: {e}")
            return False

    def notify_topics_generated(
        self,
        success_count: int,
        days_covered: int,
        date_range: str,
        errors: list[str] = None
    ) -> bool:
        """Send notification about topic generation results."""
        message = f"""📝 <b>TOPIC GENERATION COMPLETE</b>

✅ Topics Created: {success_count}
📅 Days Covered: {days_covered}
📆 Date Range: {date_range}
"""

        if errors:
            message += f"\n⚠️ Errors: {len(errors)}\n"
            for err in errors[:5]:  # Limit to 5 errors
                message += f"  • {err}\n"

        message += """
📋 <b>NEXT STEPS:</b>
1. Open Google Sheets
2. Review topics in Content_Calendar
3. Change Status to 'selected' for topics you want
4. Run Content Generator to create drafts"""

        return self.send_message(message)

    def notify_content_generated(
        self,
        linkedin_count: int,
        twitter_count: int,
        errors: list[str] = None
    ) -> bool:
        """Send notification about content generation results."""
        message = f"""✍️ <b>CONTENT GENERATION COMPLETE</b>

📘 LinkedIn Drafts: {linkedin_count}
🐦 Twitter Drafts: {twitter_count}
"""

        if errors:
            message += f"\n⚠️ Errors: {len(errors)}\n"
            for err in errors[:5]:
                message += f"  • {err}\n"

        message += """
📋 <b>NEXT STEPS:</b>
1. Review drafts in Google Sheets
2. Edit as needed
3. Change Status to 'ready' for posts to publish
4. Run Publisher to schedule on Typefully"""

        return self.send_message(message)

    def notify_published(
        self,
        linkedin_count: int,
        twitter_count: int,
        errors: list[str] = None
    ) -> bool:
        """Send notification about publishing results."""
        message = f"""🚀 <b>CONTENT PUBLISHED</b>

📘 LinkedIn Posts Scheduled: {linkedin_count}
🐦 Twitter Posts Scheduled: {twitter_count}
"""

        if errors:
            message += f"\n⚠️ Errors: {len(errors)}\n"
            for err in errors[:5]:
                message += f"  • {err}\n"

        message += "\n✅ Posts are scheduled on Typefully!"

        return self.send_message(message)

    def notify_error(self, workflow: str, error: str) -> bool:
        """Send error notification."""
        message = f"""❌ <b>WORKFLOW ERROR</b>

🔧 Workflow: {workflow}
⚠️ Error: {error}

Please check the logs for more details."""

        return self.send_message(message)

    def send_daily_summary(
        self,
        topics_generated: int = 0,
        drafts_created: int = 0,
        posts_published: int = 0,
        pending_review: int = 0
    ) -> bool:
        """Send daily status summary."""
        message = f"""📊 <b>DAILY SUMMARY</b>

📝 Topics Generated: {topics_generated}
✍️ Drafts Created: {drafts_created}
🚀 Posts Published: {posts_published}
⏳ Pending Review: {pending_review}
"""

        return self.send_message(message)
