"""
Workflow C: LinkedIn Publisher

Publishes LinkedIn drafts to Typefully for posts with status='ready'.

Run: python -m src.linkedin_publisher
"""

from datetime import datetime
from loguru import logger
import sys

from .config import Config
from .sheets_client import SheetsClient
from .typefully_client import TypefullyClient
from .telegram_notifier import TelegramNotifier


def run_linkedin_publisher() -> dict:
    """
    Main workflow: Publish LinkedIn content to Typefully.

    Returns:
        dict with published_count and errors
    """
    logger.info("=" * 50)
    logger.info("WORKFLOW C: LinkedIn Publisher Started")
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
        telegram.notify_error("LinkedIn Publisher", error)
        result["errors"].append(error)
        return result

    # Connect to Google Sheets
    if not sheets.connect():
        error = "Failed to connect to Google Sheets"
        logger.error(error)
        telegram.notify_error("LinkedIn Publisher", error)
        result["errors"].append(error)
        return result

    # Get content ready for publishing
    ready_df = sheets.get_ready_to_publish()

    if ready_df.empty:
        logger.info("No content with status='ready' found")
        telegram.send_message("ℹ️ No LinkedIn posts ready to publish.\n\nMark drafts as 'ready' in Google Sheets to publish.")
        return result

    # Filter for posts that have LinkedIn drafts but no Typefully ID yet
    to_publish = ready_df[
        (ready_df["LI_Draft"].notna()) &
        (ready_df["LI_Draft"] != "") &
        ((ready_df["Typefully_LI_ID"].isna()) | (ready_df["Typefully_LI_ID"] == ""))
    ]

    if to_publish.empty:
        logger.info("All ready posts already have Typefully IDs")
        return result

    logger.info(f"Found {len(to_publish)} LinkedIn posts to publish")

    # Process each post
    for idx, row in to_publish.iterrows():
        post_id = row.get("ID", f"unknown-{idx}")
        li_draft = row.get("LI_Draft", "")
        scheduled_date = row.get("Date", "")

        logger.info(f"Publishing: {post_id}")

        # Create draft on Typefully
        schedule_datetime = None
        if scheduled_date:
            # Schedule for 9 AM on the target date
            try:
                schedule_datetime = f"{scheduled_date}T09:00:00Z"
            except Exception:
                pass

        response = typefully.schedule_linkedin_post(
            content=li_draft,
            schedule_date=schedule_datetime
        )

        if response:
            typefully_id = response.get("id", "")
            typefully_url = response.get("url", "")

            updates = {
                "Typefully_LI_ID": typefully_id,
                "LI_URL": typefully_url,
                "Status": "scheduled",
                "Updated_At": datetime.now().isoformat()
            }

            sheets.update_row(Config.SHEET_CONTENT_CALENDAR, post_id, updates)
            result["published_count"] += 1
            logger.info(f"  ✓ Published to Typefully: {typefully_id}")

        else:
            error = f"Failed to publish LinkedIn post: {post_id}"
            result["errors"].append(error)
            logger.error(f"  ✗ {error}")

    # Send Telegram notification
    if result["published_count"] > 0:
        telegram.send_message(
            f"📘 <b>LinkedIn Posts Scheduled</b>\n\n"
            f"✅ Published: {result['published_count']} posts\n"
            f"📅 Scheduled on Typefully"
        )

    logger.info("=" * 50)
    logger.info(f"WORKFLOW C Complete: {result['published_count']} LinkedIn posts published")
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
        Config.LOGS_DIR / "linkedin_publisher.log",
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
    result = run_linkedin_publisher()

    # Exit with error code if there were failures
    if result["errors"]:
        sys.exit(1)


if __name__ == "__main__":
    main()
