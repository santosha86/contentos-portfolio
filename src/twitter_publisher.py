"""
Workflow D: Twitter/X Publisher

Publishes Twitter/X drafts to Typefully for posts with status='ready'.

Run: python -m src.twitter_publisher
"""

from datetime import datetime
from loguru import logger
import sys

from .config import Config
from .sheets_client import SheetsClient
from .typefully_client import TypefullyClient
from .telegram_notifier import TelegramNotifier


def run_twitter_publisher() -> dict:
    """
    Main workflow: Publish Twitter/X content to Typefully.

    Returns:
        dict with published_count and errors
    """
    logger.info("=" * 50)
    logger.info("WORKFLOW D: Twitter/X Publisher Started")
    logger.info("=" * 50)

    result = {
        "published_count": 0,
        "errors": []
    }

    # Initialize clients
    sheets = SheetsClient()
    typefully = TypefullyClient()
    telegram = TelegramNotifier()

    # Check if Typefully is configured
    if not typefully.is_configured():
        error = "Typefully API key not configured"
        logger.error(error)
        telegram.notify_error("Twitter Publisher", error)
        result["errors"].append(error)
        return result

    # Connect to Google Sheets
    if not sheets.connect():
        error = "Failed to connect to Google Sheets"
        logger.error(error)
        telegram.notify_error("Twitter Publisher", error)
        result["errors"].append(error)
        return result

    # Get content ready for publishing
    ready_df = sheets.get_ready_to_publish()

    if ready_df.empty:
        logger.info("No content with status='ready' found")
        telegram.send_message("ℹ️ No Twitter posts ready to publish.\n\nMark drafts as 'ready' in Google Sheets to publish.")
        return result

    # Filter for posts that have Twitter drafts but no Typefully ID yet
    to_publish = ready_df[
        (ready_df["X_Draft"].notna()) &
        (ready_df["X_Draft"] != "") &
        ((ready_df["Typefully_X_ID"].isna()) | (ready_df["Typefully_X_ID"] == ""))
    ]

    if to_publish.empty:
        logger.info("All ready posts already have Typefully IDs")
        return result

    logger.info(f"Found {len(to_publish)} Twitter posts to publish")

    # Process each post
    for idx, row in to_publish.iterrows():
        post_id = row.get("ID", f"unknown-{idx}")
        x_draft = row.get("X_Draft", "")
        x_content_type = row.get("X_Content_Type", "thread")
        scheduled_date = row.get("Date", "")

        logger.info(f"Publishing: {post_id} ({x_content_type})")

        # Create draft on Typefully
        schedule_datetime = None
        if scheduled_date:
            # Schedule for 10 AM on the target date (1 hour after LinkedIn)
            try:
                schedule_datetime = f"{scheduled_date}T10:00:00Z"
            except Exception:
                pass

        is_thread = x_content_type.lower() == "thread"

        response = typefully.schedule_twitter_post(
            content=x_draft,
            schedule_date=schedule_datetime,
            is_thread=is_thread
        )

        if response:
            typefully_id = response.get("id", "")
            typefully_url = response.get("url", "")

            updates = {
                "Typefully_X_ID": typefully_id,
                "X_URL": typefully_url,
                "Updated_At": datetime.now().isoformat()
            }

            # Update status to 'published' if both platforms are done
            current_li_id = row.get("Typefully_LI_ID", "")
            if current_li_id:
                updates["Status"] = "published"

            sheets.update_row(Config.SHEET_CONTENT_CALENDAR, post_id, updates)
            result["published_count"] += 1
            logger.info(f"  ✓ Published to Typefully: {typefully_id}")

        else:
            error = f"Failed to publish Twitter post: {post_id}"
            result["errors"].append(error)
            logger.error(f"  ✗ {error}")

    # Send Telegram notification
    if result["published_count"] > 0:
        telegram.send_message(
            f"🐦 <b>Twitter/X Posts Scheduled</b>\n\n"
            f"✅ Published: {result['published_count']} posts\n"
            f"📅 Scheduled on Typefully"
        )

    logger.info("=" * 50)
    logger.info(f"WORKFLOW D Complete: {result['published_count']} Twitter posts published")
    logger.info("=" * 50)

    return result


def main():
    """CLI entry point."""
    # Configure logging
    logger.remove()
    logger.add(
        sys.stderr,
        level=Config.LOG_LEVEL,
        format="<green>{time:HH:mm:ss}</green> | <level>{level: <8}</level> | {message}"
    )
    logger.add(
        Config.LOGS_DIR / "twitter_publisher.log",
        rotation="1 day",
        retention="7 days",
        level="DEBUG"
    )

    # Validate config
    missing = Config.validate()
    if missing:
        logger.error(f"Missing configuration: {', '.join(missing)}")
        sys.exit(1)

    # Run workflow
    result = run_twitter_publisher()

    # Exit with error code if there were failures
    if result["errors"]:
        sys.exit(1)


if __name__ == "__main__":
    main()
