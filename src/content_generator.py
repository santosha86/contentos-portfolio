"""
Workflow B: Content Generator

Generates LinkedIn and Twitter drafts for topics with status='selected'.

Run: python -m src.content_generator
"""

from datetime import datetime
from loguru import logger
import sys

from .config import Config
from .sheets_client import SheetsClient
from .claude_client import ClaudeClient
from .telegram_notifier import TelegramNotifier


def run_content_generator() -> dict:
    """
    Main workflow: Generate content drafts for selected topics.

    Returns:
        dict with linkedin_count, twitter_count, and errors
    """
    logger.info("=" * 50)
    logger.info("WORKFLOW B: Content Generator Started")
    logger.info("=" * 50)

    result = {
        "linkedin_count": 0,
        "twitter_count": 0,
        "errors": []
    }

    # Initialize clients
    sheets = SheetsClient()
    claude = ClaudeClient()
    telegram = TelegramNotifier()

    # Connect to services
    if not sheets.connect():
        error = "Failed to connect to Google Sheets"
        logger.error(error)
        telegram.notify_error("Content Generator", error)
        result["errors"].append(error)
        return result

    if not claude.connect():
        error = "Failed to initialize Claude client"
        logger.error(error)
        telegram.notify_error("Content Generator", error)
        result["errors"].append(error)
        return result

    # Load configurations
    pillars = sheets.read_config_pillars()
    angles = sheets.read_config_angles()
    voice = sheets.read_config_voice()

    # Get topics ready for content generation
    pending_df = sheets.get_pending_topics()

    if pending_df.empty:
        logger.info("No topics with status='selected' found")
        telegram.send_message("ℹ️ No topics selected for content generation.\n\nMark topics as 'selected' in Google Sheets to generate drafts.")
        return result

    logger.info(f"Found {len(pending_df)} topics to process")

    # Process each topic
    for idx, row in pending_df.iterrows():
        topic_id = row.get("ID", f"unknown-{idx}")
        topic = row.get("Topic", "")
        hook = row.get("Hook", "")
        pillar_id = row.get("Pillar_ID", "")
        angle_id = row.get("Angle_ID", "")
        x_content_type = row.get("X_Content_Type", "thread")

        logger.info(f"Processing: {topic_id}")
        logger.info(f"  Topic: {topic[:50]}...")

        # Get pillar and angle info
        pillar = pillars.get(pillar_id, Config.DEFAULT_PILLARS.get(pillar_id, {}))
        angle = angles.get(angle_id, Config.DEFAULT_ANGLES.get(angle_id, {}))

        updates = {"Updated_At": datetime.now().isoformat()}
        topic_errors = []

        # Generate LinkedIn draft
        logger.info("  Generating LinkedIn draft...")
        li_draft = claude.generate_linkedin_draft(
            topic=topic,
            hook=hook,
            pillar_name=pillar.get("name", ""),
            angle_name=angle.get("name", ""),
            voice_profile=voice.get("profile", Config.DEFAULT_VOICE["profile"]),
            voice_audience=voice.get("audience", Config.DEFAULT_VOICE["audience"]),
            voice_style=voice.get("style", Config.DEFAULT_VOICE["style"]),
            hashtags=pillar.get("hashtags", "")
        )

        if li_draft:
            updates["LI_Draft"] = li_draft
            result["linkedin_count"] += 1
            logger.info("  ✓ LinkedIn draft generated")
        else:
            error = f"Failed to generate LinkedIn draft for {topic_id}"
            topic_errors.append(error)
            logger.error(f"  ✗ {error}")

        # Generate Twitter draft
        logger.info(f"  Generating Twitter draft ({x_content_type})...")
        x_draft = claude.generate_twitter_draft(
            topic=topic,
            hook=hook,
            pillar_name=pillar.get("name", ""),
            angle_name=angle.get("name", ""),
            voice_profile=voice.get("profile", Config.DEFAULT_VOICE["profile"]),
            voice_audience=voice.get("audience", Config.DEFAULT_VOICE["audience"]),
            voice_style=voice.get("style", Config.DEFAULT_VOICE["style"]),
            content_type=x_content_type
        )

        if x_draft:
            updates["X_Draft"] = x_draft
            result["twitter_count"] += 1
            logger.info("  ✓ Twitter draft generated")
        else:
            error = f"Failed to generate Twitter draft for {topic_id}"
            topic_errors.append(error)
            logger.error(f"  ✗ {error}")

        # Update status if both drafts generated
        if li_draft and x_draft:
            updates["Status"] = "draft"
        elif topic_errors:
            result["errors"].extend(topic_errors)

        # Save updates to Google Sheets
        if updates:
            sheets.update_row(Config.SHEET_CONTENT_CALENDAR, topic_id, updates)

    # Send Telegram notification
    telegram.notify_content_generated(
        linkedin_count=result["linkedin_count"],
        twitter_count=result["twitter_count"],
        errors=result["errors"]
    )

    logger.info("=" * 50)
    logger.info(f"WORKFLOW B Complete: {result['linkedin_count']} LI, {result['twitter_count']} X drafts")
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
        Config.LOGS_DIR / "content_generator.log",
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
    result = run_content_generator()

    # Exit with error code if there were failures
    if result["errors"]:
        sys.exit(1)


if __name__ == "__main__":
    main()
